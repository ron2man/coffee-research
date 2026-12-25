#!/usr/bin/env node
// One scheduler tick: pick the highest-priority runnable agent, run it once,
// validate its output, apply status changes and log every change. No AI here.
//
//   node engine/scheduler/tick.mjs [--dry-run] [--commit] [--root <dir>] [--niche <id>]
//
// --commit: require the main branch, sync first, then commit and push the files this tick
// wrote. Reader-facing paths (git-policy.json) are never committed here; they need a PR.
// Only one tick runs per checkout at a time (.backoffice/tick.lock).
// --ignore-schedule: run a scheduled agent even if its interval has not passed (manual reruns).
// Rejected agent output is kept in .backoffice/rejected/ for inspection.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { instructionsFor, loadAgents } from '../agents/registry.mjs';
import { contentIndex, wantedGuides } from '../state/content.mjs';
import { openSeeds, settleSeeds } from '../state/seeds.mjs';
import { categoryIds } from '../state/niche.mjs';
import { loadCardsSync, validateCard } from '../state/knowledge.mjs';
import { runChecks } from '../feedback/checks.mjs';
import { addFeedback, openFeedback, readReviewState } from '../feedback/store.mjs';
import { figureIds } from '../state/figures.mjs';
import { applyAssist, assistCandidates, buildAssistInput, checkAssistArtifact, declineAfterFailures, previousFailuresField } from './assist.mjs';
import { listTools } from '../state/tools.mjs';
import { libraryCatalog } from '../library/library.mjs';
import { catalogListing, syncCatalog } from '../catalog/catalog.mjs';
import { processPublishQueue, syncPublished } from '../publish/publish.mjs';
import { autoPullRequests } from '../publish/autopr.mjs';
import { autoFigurePullRequests, autoIllustrationPullRequests, autoSearchPullRequests } from '../publish/figure-prs.mjs';
import { mergeOperatorPullRequests } from '../publish/operator-prs.mjs';
import { autocomplete, collectDemand, demandUsage, reusableDemand } from '../demand/collect.mjs';
import { collectedEvidence, collectedIndex } from '../demand/evidence.mjs';
import { initialFocus, readFocus, reviewDue, reviewFocus, withFocus, writeFocus } from '../focus/focus.mjs';
import { writeDailyDigests } from '../report/report.mjs';
import { readerQueries, writeTrafficSnapshots } from '../report/traffic.mjs';
import { submitSitemap, writeIndexSnapshot } from '../report/indexing.mjs';
import { machineIdentity, schedulerCheck, withScheduler } from './host.mjs';
import { autoApplyProposals } from '../feedback/auto.mjs';
import { autoResume } from '../state/auto-resume.mjs';
import { applyReview, applyTune, buildReviewInput, buildTuneInput, checkTuneArtifact, reviewCandidates, tuneCandidates } from '../feedback/loop.mjs';
import { newItem, transition } from '../state/machine.mjs';
import { defaultNicheId, loadNiche, repoRoot } from '../state/niche.mjs';
import { appendRun, loadItems, readJson, readRuns, saveItem, writeJsonAtomic, writeRunLog, writeTextAtomic } from '../state/store.mjs';
import { assertValid } from '../state/validate.mjs';
import { artifactsForInput } from '../state/artifact-input.mjs';
import { RunnerUnavailableError, runnerFor } from '../runner/index.mjs';
import { assertFresh, commitInternal, commitMessage, fileChangedSince, headCommit, remoteStatus, syncMain } from './git.mjs';
import { LockedError, acquireLock } from './lock.mjs';
import { changedSince, snapshot } from './workspace.mjs';

export const MAX_ATTEMPTS = 2;
export const SEED_WAIT_HOURS = 2;
/** Runs of the daily budget the critic and tuner leave for items (TICK_LOOP_RESERVE changes it). */
export const LOOP_RESERVE = 4;
const hourMs = 3_600_000;

class OutputError extends Error {
  constructor(message) {
    super(message);
    this.name = 'OutputError';
  }
}

/** Repo-relative path of an item file. */
const itemPath = (item) => `data/items/${item.id}.json`;

/**
 * Committed scheduler state: when each scheduled agent last ran. Lives in git (not only in the
 * gitignored run log) so moving the system to another machine keeps the schedule.
 */
export const SCHEDULE_PATH = 'data/scheduler/state.json';

export function readSchedule(root) {
  const path = join(root, SCHEDULE_PATH);
  return existsSync(path) ? readJson(path) : { schemaVersion: 1, agents: {} };
}

function recordScheduledRun(root, agent, at, outcome, written) {
  if (!agent.schedule) return;
  const state = readSchedule(root);
  state.agents[agent.name] = { lastRunAt: at, outcome };
  writeJsonAtomic(join(root, SCHEDULE_PATH), state);
  written.push(SCHEDULE_PATH);
}

/** Last time an agent really ran: the later of the committed state and the local run log. */
function lastRunAt(agent, runs, schedule) {
  const logged = runs.filter((run) => run.agent === agent.name && !run.runnerUnavailable).at(-1)?.timestamp;
  const committed = schedule?.agents?.[agent.name]?.lastRunAt;
  const times = [logged, committed].filter(Boolean).map((t) => Date.parse(t));
  return times.length ? Math.max(...times) : null;
}

/** The real focus review: autocomplete over the network (Node's fetch). */
const defaultFocusReview = (args) => reviewFocus({ ...args, autocomplete: (query) => autocomplete(fetch, query) });

function byAge(a, b) {
  return a.updatedAt.localeCompare(b.updatedAt) || a.id.localeCompare(b.id);
}

/** A queue cap, raised during a sprint or boost when the agent asks for it (`sprintMax`). */
const capFor = (queueCap, loop) => (loop.sprint && queueCap.sprintMax ? queueCap.sprintMax : queueCap.max);

/** Decide what runs this tick. Pure: no I/O. */
export function planTick({ agents, items, runs, schedule = null, now = new Date(), ignoreSchedule = false, loop = {} }) {
  const skipped = [];
  // A human seed shouldn't wait behind a busy pipeline: after SEED_WAIT_HOURS the seed-taking agent
  // runs first (unless its queue is full).
  const seedAgent = agents.find((agent) => agent.acceptsSeeds);
  if (seedAgent && loop.oldestFreshSeedAt && now.getTime() - Date.parse(loop.oldestFreshSeedAt) >= SEED_WAIT_HOURS * hourMs) {
    const queued = seedAgent.queueCap ? items.filter((item) => seedAgent.queueCap.statuses.includes(item.status)).length : 0;
    if (!seedAgent.queueCap || queued < capFor(seedAgent.queueCap, loop)) return { chosen: { agent: seedAgent, items: [] }, skipped: [{ agent: '*', reason: `a seed has waited over ${SEED_WAIT_HOURS}h` }] };
  }
  // Idle work (an assist candidate marked `idle`, e.g. a figure for an already-published guide)
  // runs only when nothing else can, and like the critic it stops at the loop budget.
  let idle = null;
  for (const agent of agents) {
    if (agent.mode === 'assist') {
      const all = loop.assist?.[agent.name] ?? [];
      const due = all.filter((c) => !c.idle);
      if (due.length) return { chosen: { agent, items: [due[0].item], candidate: due[0] }, skipped };
      if (all.length) {
        idle ??= { agent, candidate: all[0] };
        skipped.push({ agent: agent.name, reason: `only idle work (${all[0].target}); waits until nothing else can run` });
      } else skipped.push({ agent: agent.name, reason: `no items in ${agent.inputStatus} need it` });
      continue;
    }
    if (agent.mode === 'review' || agent.mode === 'tune') {
      const due = (agent.mode === 'review' ? loop.review : loop.tune) ?? [];
      if (!agent.promptPath) skipped.push({ agent: agent.name, reason: 'no prompt.md yet' });
      else if (loop.budgetHeld) skipped.push({ agent: agent.name, reason: loop.budgetHeld });
      else if (!due.length) skipped.push({ agent: agent.name, reason: agent.mode === 'review' ? 'no outputs due for review' : 'no agent has enough open feedback' });
      else return { chosen: { agent, items: [], candidate: due[0] }, skipped };
      continue;
    }
    if (agent.mode === 'generate') {
      if (agent.queueCap) {
        const queued = items.filter((item) => agent.queueCap.statuses.includes(item.status)).length;
        const max = capFor(agent.queueCap, loop);
        if (queued >= max) {
          skipped.push({ agent: agent.name, reason: `queue cap: ${queued} items in ${agent.queueCap.statuses.join('/')} (max ${max}${max !== agent.queueCap.max ? ', sprint' : ''})` });
          continue;
        }
      }
      // A seed nobody has looked at yet (a human's topic hint) brings the daily run forward.
      const freshSeed = (loop.freshSeeds ?? 0) > 0 && agent.acceptsSeeds;
      if (agent.schedule && !ignoreSchedule && !freshSeed) {
        // A run the runner never started (missing CLI, signed out) does not use up the interval.
        const last = lastRunAt(agent, runs, schedule);
        const since = last === null ? Infinity : now.getTime() - last;
        // A sprint has spare runs; an agent may ask for a shorter interval during one.
        const interval = loop.sprint && agent.schedule.sprintMinIntervalHours ? agent.schedule.sprintMinIntervalHours : agent.schedule.minIntervalHours;
        if (since < interval * hourMs) {
          skipped.push({ agent: agent.name, reason: `ran ${(since / hourMs).toFixed(1)}h ago (interval ${interval}h${interval !== agent.schedule.minIntervalHours ? ', sprint' : ''})` });
          continue;
        }
      }
      return { chosen: { agent, items: [] }, skipped };
    }
    const waiting = items.filter((item) => item.status === agent.inputStatus).sort(byAge);
    if (!waiting.length) {
      skipped.push({ agent: agent.name, reason: `no items in ${agent.inputStatus}` });
      continue;
    }
    const batch = agent.mode === 'batch' ? waiting.slice(0, agent.batchSize) : waiting.slice(0, 1);
    return { chosen: { agent, items: batch }, skipped };
  }
  if (idle) {
    if (loop.budgetHeld) skipped.push({ agent: idle.agent.name, reason: `idle work: ${loop.budgetHeld}` });
    else return { chosen: { agent: idle.agent, items: [idle.candidate.item], candidate: idle.candidate }, skipped };
  }
  return { chosen: null, skipped };
}

function loadArtifacts(root, item, names = []) {
  const artifacts = {};
  for (const name of names) {
    const path = item.artifacts[name];
    if (path && existsSync(join(root, path))) artifacts[name] = readJson(join(root, path));
  }
  return artifacts;
}

function knowledgeCardIds(root, niche) {
  try {
    return [...loadCardsSync(join(root, 'knowledge'), categoryIds(niche)).cards.keys()];
  } catch {
    return [];
  }
}

/** Our readers' Google searches for the idea agent; never fails the run (no snapshots: empty). */
function readerQueriesInput(root, niche) {
  try {
    const published = new Set(contentIndex(root).filter((post) => post.status === 'published').map((post) => post.slug));
    return readerQueries(root, niche, { published });
  } catch {
    return [];
  }
}

function buildInput(root, niche, agent, chosenItems, allItems) {
  if (agent.mode === 'generate') {
    return {
      niche,
      today: new Date().toISOString().slice(0, 10),
      existingContent: contentIndex(root),
      wantedGuides: wantedGuides(root),
      ...(agent.acceptsSeeds ? { seeds: openSeeds(root).map(({ id, text, note }) => ({ id, text, note })) } : {}),
      ...(agent.readerQueries ? { readerQueries: readerQueriesInput(root, niche) } : {}),
      existing: allItems.map((item) => ({
        id: item.id,
        status: item.status,
        question: loadArtifacts(root, item, [agent.name])[agent.name]?.question ?? null,
      })),
    };
  }
  // Human notes on this item (e.g. a revision request) go straight to the agent they are for.
  const notes = (item) => openFeedback(root, agent.name)
    .filter((entry) => entry.source === 'human' && entry.itemIds.includes(item.id))
    .map((entry) => ({ at: entry.at, note: entry.findings.map((f) => f.problem).join(' ') }));
  const recheck = (item, artifacts) => {
    if (!agent.recheck || !artifacts[agent.recheck.agent]) return undefined;
    const { cards } = loadCardsSync(join(root, 'knowledge'), categoryIds(niche));
    return runChecks(agent.recheck.agent, [{ itemId: item.id, artifact: artifacts[agent.recheck.agent] }], {
      today: new Date().toISOString().slice(0, 10), cards, markets: niche.markets, existingContent: contentIndex(root),
      tools: new Set(listTools(root).map((tool) => tool.id)),
      ...(niche.figures ? { figures: figureIds(root, niche.figures) } : {}),
    });
  };
  // What the demand collector already read for each card's signals (engine/demand/evidence.mjs).
  const index = agent.collectedEvidence ? collectedIndex(root) : null;
  const evidence = (artifacts) => {
    const signals = Object.values(artifacts).flatMap((a) => a?.demand?.signals ?? []);
    return index && signals.length ? { collectedEvidence: collectedEvidence(index, signals) } : {};
  };
  const entries = chosenItems.map((item) => {
    const artifacts = artifactsForInput(loadArtifacts(root, item, agent.inputArtifacts));
    const automatedChecks = recheck(item, artifacts);
    return { item, artifacts, humanNotes: notes(item), ...previousFailuresField(item, agent.name), ...evidence(artifacts), ...(automatedChecks ? { automatedChecks } : {}) };
  });
  const today = new Date().toISOString().slice(0, 10);
  const existingContent = contentIndex(root);
  const wanted = wantedGuides(root);
  const availableTools = listTools(root).map(({ id, title }) => ({ id, title }));
  const library = libraryCatalog(root);
  // The catalog listing is large (every product): only agents that look products up ask for it.
  const catalog = agent.catalog ? catalogListing(root, niche, { cardIds: knowledgeCardIds(root, niche) }) : null;
  const shared = { niche, today, existingContent, wantedGuides: wanted, availableTools, library, ...(catalog ? { catalog } : {}) };
  return agent.mode === 'batch' ? { ...shared, items: entries } : { ...shared, ...entries[0] };
}

function validateArtifact(agent, artifact, label) {
  try {
    assertValid(agent.validateArtifact, artifact, label);
  } catch (error) {
    throw new OutputError(error.message);
  }
}

/** Validate the whole output before touching any file. Returns the decisions to apply. */
function checkOutput(root, agent, output, chosenItems, allItems) {
  try {
    assertValid(agent.validateEnvelope, output, `${agent.name} output`);
  } catch (error) {
    throw new OutputError(error.message);
  }
  if (agent.mode === 'generate') {
    const taken = new Set(allItems.map((item) => item.id));
    const seedIds = new Set(agent.acceptsSeeds ? openSeeds(root).map((seed) => seed.id) : []);
    for (const artifact of output.items) {
      validateArtifact(agent, artifact, `${agent.name} item`);
      if (artifact.seedId && !seedIds.has(artifact.seedId)) throw new OutputError(`${agent.name} item ${artifact.id} cites unknown or closed seed ${artifact.seedId}`);
      if (taken.has(artifact.id)) throw new OutputError(`${agent.name} produced duplicate id ${artifact.id}`);
      taken.add(artifact.id);
    }
    return output.items;
  }
  const decisions = agent.mode === 'batch' ? output.decisions : [{ ...output, itemId: chosenItems[0].id }];
  const expected = new Set(chosenItems.map((item) => item.id));
  const seen = new Set();
  for (const decision of decisions) {
    if (!expected.has(decision.itemId) || seen.has(decision.itemId)) {
      throw new OutputError(`${agent.name} decided on unexpected or repeated item ${decision.itemId}`);
    }
    seen.add(decision.itemId);
    validateArtifact(agent, decision.artifact, `${agent.name} artifact for ${decision.itemId}`);
  }
  if (seen.size !== expected.size) {
    throw new OutputError(`${agent.name} must decide on every input item (${seen.size}/${expected.size})`);
  }
  if (agent.maxAdvance) return capAdvances(agent, decisions);
  return decisions;
}

/** A post can't pass while the writer's blocking checks fail (e.g. a rule added after it was written). */
function enforceRecheck(agent, decisions, input) {
  const blocking = (agent.mode === 'batch' ? [] : input.automatedChecks?.blocking) ?? [];
  if (!blocking.length) return decisions;
  return decisions.map((d) => (d.outcome !== agent.recheck.passOutcome ? d : {
    ...d,
    outcome: agent.recheck.failOutcome,
    reason: `Automated checks still fail, so it can't pass: ${blocking.join('; ')}. Judge's view: ${d.reason}`,
    artifact: { ...d.artifact, blockingActions: [...blocking.map((b) => b.replace(/^[^:]+: /, '')).slice(0, 3 - Math.min(3, d.artifact.blockingActions?.length ?? 0)), ...(d.artifact.blockingActions ?? [])].slice(0, 3) },
  }));
}

function rankScore(artifact, key) {
  if (!key) return 0;
  return Object.values(artifact?.[key] ?? {}).reduce((sum, entry) => sum + (Number(entry?.score) || 0), 0);
}

/**
 * Enforce maxAdvance. Without `overflow` an excess fails the run. With it, the lowest-ranked
 * extra advances (by `rankBy` score, then the agent's own order) become the overflow outcome.
 */
export function capAdvances(agent, decisions) {
  const { outcome, max, overflow, rankBy } = agent.maxAdvance;
  const advanced = decisions.map((d, index) => ({ d, index })).filter(({ d }) => d.outcome === outcome);
  if (advanced.length <= max) return decisions;
  if (!overflow) throw new OutputError(`${agent.name} advanced ${advanced.length} items (max ${max})`);
  const keep = new Set(
    advanced
      .sort((a, b) => rankScore(b.d.artifact, rankBy) - rankScore(a.d.artifact, rankBy) || a.index - b.index)
      .slice(0, max)
      .map(({ d }) => d.itemId),
  );
  return decisions.map((d) => (d.outcome !== outcome || keep.has(d.itemId) ? d : {
    ...d,
    outcome: overflow,
    reason: `Over the ${outcome} cap (${max}); ranked below the kept items. Judge's reason: ${d.reason}`,
    capped: true,
  }));
}

/**
 * Knowledge-card changes returned by an agent (artifact.cardChanges). Validated with the card
 * validator before anything is written. Existing claims may be updated but never dropped.
 */
function prepareCardChanges(root, niche, outputs) {
  const changes = [];
  const categories = categoryIds(niche);
  for (const { itemId, artifact } of outputs) {
    for (const change of artifact.cardChanges ?? []) {
      const match = change.path.match(/^knowledge\/([a-z0-9-]+)\/([a-z0-9-]+)\.md$/);
      if (!match || !categories.includes(match[1])) throw new OutputError(`${itemId}: card path ${change.path} is not knowledge/<category>/<id>.md for a niche category`);
      let card;
      try {
        card = validateCard(change.content, match[1], `${match[2]}.md`);
      } catch (error) {
        throw new OutputError(`${itemId}: invalid card ${change.path}: ${error.message}`);
      }
      const existingPath = join(root, change.path);
      if (existsSync(existingPath)) {
        const before = validateCard(readFileSync(existingPath, 'utf8'), match[1], `${match[2]}.md`);
        const kept = new Set(card.claims.map((claim) => claim.id));
        const dropped = before.claims.filter((claim) => !kept.has(claim.id)).map((claim) => claim.id);
        if (dropped.length) throw new OutputError(`${itemId}: card ${change.path} drops existing claims: ${dropped.join(', ')}`);
      }
      if (changes.some((c) => c.path === change.path)) throw new OutputError(`${itemId}: card ${change.path} changed twice`);
      changes.push({ path: change.path, content: change.content.endsWith('\n') ? change.content : `${change.content}\n`, card, category: match[1] });
    }
  }
  return changes;
}

function cardsWith(root, niche, changes) {
  const { cards } = loadCardsSync(join(root, 'knowledge'), categoryIds(niche));
  for (const change of changes) cards.set(change.card.id, { card: change.card, category: change.category, path: change.path });
  return cards;
}

function applyGenerated(root, niche, agent, artifacts, meta, written) {
  const created = [];
  for (const artifact of artifacts) {
    const path = `${agent.artifactDir}/${artifact.id}.json`;
    writeJsonAtomic(join(root, path), artifact);
    written.push(path, itemPath(artifact));
    const item = newItem({ id: artifact.id, niche: niche.id, by: agent.name, reason: 'generated' });
    item.artifacts[agent.name] = path;
    saveItem(root, item);
    appendRun(root, { ...meta, itemId: item.id, status: 'completed', outcome: 'created', from: null, to: item.status });
    created.push(item.id);
  }
  if (!created.length) appendRun(root, { ...meta, itemId: null, status: 'completed', outcome: 'no-items' });
  return created;
}

function applyDecisions(root, agent, decisions, chosenItems, meta, written) {
  const results = [];
  for (const decision of decisions) {
    let item = chosenItems.find((candidate) => candidate.id === decision.itemId);
    const path = `${agent.artifactDir}/${item.id}.json`;
    writeJsonAtomic(join(root, path), decision.artifact);
    written.push(path, itemPath(item));
    item = { ...item, artifacts: { ...item.artifacts, [agent.name]: path } };
    let to = agent.outcomes[decision.outcome];
    let reason = decision.reason;
    if (agent.loop?.outcome === decision.outcome) {
      if (item.revisions >= agent.loop.limit) {
        to = agent.loop.exceeded;
        reason = `${decision.outcome} limit (${agent.loop.limit}) reached: ${decision.reason}`;
      } else {
        item.revisions += 1;
      }
    }
    const from = item.status;
    item = saveItem(root, transition(item, to, { by: agent.name, reason }));
    appendRun(root, { ...meta, itemId: item.id, status: 'completed', outcome: decision.outcome, from, to });
    results.push({ id: item.id, outcome: decision.outcome, to });
  }
  return results;
}

function recordFailure(root, agent, chosenItems, error, meta, maxAttempts, written) {
  if (!chosenItems.length) {
    appendRun(root, { ...meta, itemId: null, status: 'failed', error: error.message });
    return [];
  }
  return chosenItems.map((original) => {
    let item = { ...original, attempts: original.attempts + 1, lastError: error.message, updatedAt: new Date().toISOString() };
    if (agent.mode === 'assist' && item.attempts >= maxAttempts) {
      // Assist agents never block an item: decline the tools and let the item move on.
      const declined = declineAfterFailures({ root, agentName: agent.name, agent, item, error: error.message, attempts: item.attempts });
      const { lastError, ...rest } = declined.item;
      item = { ...rest, attempts: 0 };
      saveItem(root, item);
      written.push(declined.path, itemPath(item));
      written.push(addFeedback(root, {
        agent: agent.name, source: 'check', itemIds: [item.id],
        findings: [{ severity: 'major', problem: `${item.id}: declined ${declined.declined.join(', ') || 'its tools'} after ${maxAttempts} failed attempts: ${error.message.slice(0, 600)}`, evidence: 'deterministic check (run rejected)', suggestion: 'Fix in the prompt so the agent stops producing this.' }],
      }));
      appendRun(root, { ...meta, itemId: item.id, status: 'failed', error: error.message, attempts: maxAttempts, outcome: 'declined', declined: declined.declined });
      return { id: item.id, attempts: maxAttempts, blocked: false, declined: declined.declined };
    }
    const blocked = item.attempts >= maxAttempts;
    if (blocked) {
      item = transition(item, 'blocked', { by: 'scheduler', reason: `${agent.name} failed ${item.attempts} times: ${error.message}` });
      item.lastError = error.message;
    }
    saveItem(root, item);
    written.push(itemPath(item));
    appendRun(root, {
      ...meta, itemId: item.id, status: 'failed', error: error.message, attempts: item.attempts,
      ...(blocked ? { from: original.status, to: 'blocked' } : {}),
    });
    return { id: item.id, attempts: item.attempts, blocked };
  });
}

/**
 * Run one tick. `runner` overrides per-agent runners (tests and simulation).
 * Returns a summary; throws only for store/config problems, never for agent failures.
 */
export async function tick({ root = repoRoot, runner, now = new Date(), nicheId, agents = loadAgents(), dryRun = false, maxAttempts = MAX_ATTEMPTS, lock = true, ignoreSchedule = false, demandCollector, catalogSync, focusReview, dailyDigests, trafficSnapshots, indexSnapshots, proposalApplier, sitemapSubmitter, maxRunsPerDay = Number(process.env.TICK_MAX_RUNS_PER_DAY ?? 12), loopReserve = Number(process.env.TICK_LOOP_RESERVE ?? LOOP_RESERVE), sprint = Boolean(process.env.TICK_SPRINT) } = {}) {
  if (lock && !dryRun) {
    let release;
    try {
      release = acquireLock(root);
    } catch (error) {
      if (error instanceof LockedError) return { ran: null, locked: true, error: error.message, changedFiles: [] };
      throw error;
    }
    try {
      return await tick({ root, runner, now, nicheId, agents, dryRun, maxAttempts, lock: false, ignoreSchedule, demandCollector, catalogSync, focusReview, dailyDigests, trafficSnapshots, indexSnapshots, proposalApplier, sitemapSubmitter, maxRunsPerDay, loopReserve, sprint });
    } finally {
      release();
    }
  }
  let niche = loadNiche(nicheId ?? defaultNicheId(root), root);
  // Refresh the product catalog mirror before anything reads it (real runs only; tests pass a runner).
  const syncer = catalogSync === undefined ? (runner ? null : syncCatalog) : catalogSync;
  const catalogResult = !dryRun && syncer ? syncer(root, niche) : null;
  if (catalogResult && !catalogResult.skipped && (!catalogResult.ok || catalogResult.changed)) {
    appendRun(root, { workflow: 'catalog-sync', agent: null, itemId: null, status: catalogResult.ok ? 'completed' : 'failed', ...(catalogResult.ok ? { from: catalogResult.from, to: catalogResult.to } : { error: catalogResult.error }) });
  }
  let { items, errors } = loadItems(root);
  if (errors.length) throw new Error(`Item store is invalid; fix before scheduling:\n${errors.join('\n')}`);
  // Posts merged to main since the last tick: passed → published (deterministic, no agent).
  const publishedFiles = dryRun ? [] : syncPublished(root, items);
  if (publishedFiles.length) {
    ({ items } = loadItems(root));
    for (const path of publishedFiles) appendRun(root, { workflow: 'publish-sync', agent: null, itemId: path.split('/').pop().replace('.json', ''), status: 'completed', outcome: 'published', to: 'published' });
  }
  // A guide went live: ask Google to read the sitemap again now (engine/report/indexing.mjs).
  const submitter = sitemapSubmitter === undefined ? (runner ? null : submitSitemap) : sitemapSubmitter;
  if (publishedFiles.length && submitter) {
    try {
      const sent = await submitter(niche);
      if (sent.submitted) appendRun(root, { workflow: 'sitemap-submit', agent: null, itemId: null, status: 'completed', sitemap: sent.submitted });
    } catch (error) {
      appendRun(root, { workflow: 'sitemap-submit', agent: null, itemId: null, status: 'failed', error: error.message });
    }
  }
  // Blocked items get one automatic retry after a cooling-off period (engine/state/auto-resume.mjs).
  const resumedFiles = [];
  if (!dryRun) {
    const resumed = autoResume(root, items, { now });
    if (resumed.resumed.length) {
      resumedFiles.push(...resumed.written);
      for (const id of resumed.resumed) appendRun(root, { workflow: 'auto-resume', agent: null, itemId: id, status: 'completed', outcome: 'resumed', from: 'blocked' });
      ({ items } = loadItems(root));
    }
  }
  // Focus: the products ideas start from. A deterministic review (weekly, or sooner when the idea
  // queue is empty) retires covered products and adds the best candidate (engine/focus/focus.mjs).
  // Upkeep files committed with this tick: daily run digests (engine/report/report.mjs), focus state.
  const digester = dailyDigests === undefined ? (runner ? null : writeDailyDigests) : dailyDigests;
  const focusFiles = [...resumedFiles, ...(!dryRun && digester ? digester(root, { now }) : [])];
  // Readers: GA4 and Search Console for the day three days ago (engine/report/traffic.mjs).
  const traffic = trafficSnapshots === undefined ? (runner ? null : writeTrafficSnapshots) : trafficSnapshots;
  if (!dryRun && traffic) {
    try {
      focusFiles.push(...(await traffic(root, niche, { now })));
    } catch (error) {
      appendRun(root, { workflow: 'traffic', agent: null, itemId: null, status: 'failed', error: error.message });
    }
  }
  // Is Google indexing the guides? A weekly URL inspection (engine/report/indexing.mjs).
  const inspector = indexSnapshots === undefined ? (runner ? null : writeIndexSnapshot) : indexSnapshots;
  if (!dryRun && inspector) {
    try {
      focusFiles.push(...(await inspector(root, niche, { now })));
    } catch (error) {
      appendRun(root, { workflow: 'index-status', agent: null, itemId: null, status: 'failed', error: error.message });
    }
  }
  // Prompt proposals nobody vetoed within the window apply themselves (engine/feedback/auto.mjs).
  const applier = proposalApplier === undefined ? (runner ? null : autoApplyProposals) : proposalApplier;
  let promptEvents = [];
  if (!dryRun && applier) {
    try {
      const applied = applier(root, { now });
      focusFiles.push(...applied.written);
      promptEvents = applied.events;
      for (const event of applied.events) appendRun(root, { workflow: 'prompt-auto-apply', agent: null, itemId: null, status: event.outcome === 'applied' ? 'completed' : 'failed', proposal: event.id, outcome: event.outcome, ...(event.reason ? { error: event.reason } : {}) });
    } catch (error) {
      appendRun(root, { workflow: 'prompt-auto-apply', agent: null, itemId: null, status: 'failed', error: error.message });
    }
  }
  const digests = focusFiles.length;
  let focusChange = null;
  let focusState = niche.focus ? readFocus(root) ?? initialFocus(niche, now) : null;
  const reviewer = focusReview === undefined ? (runner ? null : defaultFocusReview) : focusReview;
  if (focusState && reviewer && !dryRun) {
    const dry = !items.some((item) => ['idea', 'idea_approved'].includes(item.status));
    const due = reviewDue(focusState, { now, niche, dry });
    if (due.due) {
      try {
        const { cards } = loadCardsSync(join(root, 'knowledge'), categoryIds(niche));
        const reviewed = await reviewer({ root, niche, cards, items, state: focusState, now, trigger: due.trigger });
        focusState = reviewed.state;
        focusChange = reviewed.change;
        focusFiles.push(writeFocus(root, focusState));
        appendRun(root, { workflow: 'focus-review', agent: null, itemId: null, status: 'completed', trigger: due.trigger, added: reviewed.change?.added ?? [], removed: (reviewed.change?.removed ?? []).map((r) => r.productId) });
      } catch (error) {
        appendRun(root, { workflow: 'focus-review', agent: null, itemId: null, status: 'failed', error: error.message });
      }
    }
  }
  niche = withFocus(niche, focusState);
  const focusNote = { ...(resumedFiles.length ? { resumed: resumedFiles.map((p) => p.split('/').pop().replace('.json', '')) } : {}), ...(promptEvents.length ? { prompts: promptEvents } : {}), ...(focusChange ? { focus: { added: focusChange.added, removed: focusChange.removed.map((r) => r.productId), trigger: focusChange.trigger } } : {}), ...(digests ? { digests } : {}) };
  const critic = agents.find((agent) => agent.mode === 'review');
  const tuner = agents.find((agent) => agent.mode === 'tune');
  // Usage budget: each agent run draws on the subscription (about 8% of a usage window), so cap
  // the runs per rolling 24 hours. TICK_MAX_RUNS_PER_DAY changes it.
  const dayAgo = now.getTime() - 24 * hourMs;
  const recent = new Set(readRuns(root).filter((r) => r.agent && !r.runnerUnavailable && Date.parse(r.timestamp) > dayAgo)
    .map((r) => r.runLog ?? `${r.agent}:${r.durationMs}`));
  // The critic and tuner only run on idle ticks, but their runs count against the same rolling 24
  // hours, so an item approved after a quiet stretch used to find the budget spent. They stop
  // `loopReserve` runs early, which keeps that many runs for items.
  const loopCap = Math.max(0, maxRunsPerDay - loopReserve);
  const loop = {
    budgetHeld: recent.size >= loopCap ? `daily budget: ${recent.size} agent runs in the last 24h (the critic and tuner stop at ${loopCap}, keeping ${maxRunsPerDay - loopCap} for items)` : null,
    review: critic ? reviewCandidates({ critic, agents, items, state: readReviewState(root), now }) : [],
    tune: tuner ? tuneCandidates({ tuner, agents, root }) : [],
    freshSeeds: openSeeds(root).filter((seed) => seed.considered === 0).length,
    assist: Object.fromEntries(agents.filter((agent) => agent.mode === 'assist').map((agent) => [agent.name, assistCandidates({ agent, root, items, niche })])),
    sprint,
    oldestFreshSeedAt: openSeeds(root).filter((seed) => seed.considered === 0).map((seed) => seed.at).sort()[0] ?? null,
  };
  const plan = planTick({ agents, items, runs: readRuns(root), schedule: readSchedule(root), now, ignoreSchedule, loop });
  const catalogNote = catalogResult && !catalogResult.skipped ? { catalog: catalogResult } : {};
  if (!plan.chosen) return { ran: null, skipped: plan.skipped, changedFiles: [...publishedFiles, ...focusFiles], ...(publishedFiles.length ? { published: publishedFiles } : {}), ...catalogNote, ...focusNote };
  const { agent, items: chosenItems } = plan.chosen;
  const written = [...publishedFiles, ...focusFiles];
  const summary = { ran: agent.name, itemIds: chosenItems.map((item) => item.id), skipped: plan.skipped, changedFiles: written, ...catalogNote, ...focusNote };
  if (dryRun) return { ...summary, dryRun: true };

  if (recent.size >= maxRunsPerDay) {
    return { ran: null, skipped: [{ agent: agent.name, reason: `daily budget: ${recent.size} agent runs in the last 24h (max ${maxRunsPerDay})` }], changedFiles: written, ...focusNote };
  }

  // Demand data for the idea agent, collected without AI (autocomplete, community search, YouTube). Real runs only.
  const collector = demandCollector === undefined ? (runner ? null : collectDemand) : demandCollector;
  let demandSignals = null;
  if (agent.acceptsSeeds && collector) {
    // Once a day: a later run the same day reuses that collection (no search budget spent) unless
    // the focus or the open seeds changed since.
    const reuse = reusableDemand(root, niche, { seeds: openSeeds(root), today: now.toISOString().slice(0, 10) });
    if (reuse) {
      demandSignals = reuse.data;
      summary.demandReused = reuse.path;
    } else {
      const { cards } = loadCardsSync(join(root, 'knowledge'), categoryIds(niche));
      demandSignals = await collector(niche, { cards, seeds: openSeeds(root), usage: demandUsage(root) });
      const path = `data/demand/${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      writeJsonAtomic(join(root, path), demandSignals);
      written.push(path);
    }
  }

  const started = Date.now();
  const candidate = plan.chosen.candidate;
  const meta = () => ({ workflow: `agent:${agent.name}`, agent: agent.name, durationMs: Date.now() - started });
  let response;
  let request;
  const before = snapshot(root);
  try {
    request = {
      agent,
      root,
      instructions: instructionsFor(agent, root, niche.id),
      input: candidate
        ? ({ review: buildReviewInput, tune: buildTuneInput, assist: buildAssistInput })[agent.mode]({ root, niche, agents, agent, candidate })
        : { ...buildInput(root, niche, agent, chosenItems, items), ...(demandSignals ? { demandSignals } : {}) },
      tools: agent.runner.tools ?? [],
      permissions: agent.runner.permissions ?? {},
    };
    response = await runnerFor(agent, runner).run(request);
  } catch (error) {
    // A run that ended without a result (timed out, crashed) still used tokens: error.usage has
    // what the stream showed (partial, no price) so the run log and the reports don't count it as free.
    let failedRunLog;
    if (!(error instanceof RunnerUnavailableError)) {
      failedRunLog = writeRunLog(root, { agent: agent.name, itemIds: chosenItems.map((i) => i.id), status: 'failed', error: error.message, durationMs: Date.now() - started, usage: error.usage ?? null, trace: error.trace ?? null });
    }
    if (error instanceof RunnerUnavailableError) {
      appendRun(root, { ...meta(), itemId: null, status: 'failed', error: error.message, runnerUnavailable: true });
      return { ...summary, error: error.message, runnerUnavailable: true };
    }
    recordScheduledRun(root, agent, new Date().toISOString(), 'failed', written);
    const failedMeta = { ...meta(), usage: error.usage ?? null, runLog: failedRunLog };
    return { ...summary, error: error.message, failures: recordFailure(root, agent, chosenItems, error, failedMeta, maxAttempts, written) };
  }
  recordScheduledRun(root, agent, new Date().toISOString(), 'completed', written);
  const runLog = writeRunLog(root, {
    agent: agent.name, itemIds: chosenItems.map((i) => i.id), status: 'returned', durationMs: Date.now() - started,
    usage: response.usage ?? null, trace: response.trace ?? null, seedNotes: response.output?.seedNotes ?? undefined,
  });

  let checked;
  let cardChanges = [];
  let checks = { blocking: [], warnings: [] };
  let blockingFindings = [];
  try {
    // Agents only return output. Any file that changed during the run was not written by the tick.
    const strays = changedSince(before, snapshot(root)).filter((path) => !written.includes(path));
    if (strays.length) {
      throw new OutputError(`${agent.name} changed files outside its output (left in place for review; a human may also have edited them during the run): ${strays.join(', ')}`);
    }
    if (candidate) {
      try {
        assertValid(agent.validateEnvelope, response.output, `${agent.name} output`);
      } catch (error) {
        throw new OutputError(error.message);
      }
      validateArtifact(agent, response.output.artifact, `${agent.name} artifact`);
      const problem = agent.mode === 'tune' ? checkTuneArtifact(response.output.artifact, request.input)
        : agent.mode === 'assist' ? checkAssistArtifact(response.output.artifact, request.input, { agent, cards: cardsWith(root, niche, []), markets: niche.markets })
          : null;
      if (problem) throw new OutputError(problem);
      checked = response.output.artifact;
    } else {
      checked = checkOutput(root, agent, response.output, chosenItems, items);
      if (agent.recheck) checked = enforceRecheck(agent, checked, request.input);
      const outputs = agent.mode === 'generate'
        ? checked.map((artifact) => ({ itemId: artifact.id, artifact }))
        : checked.map((d) => ({ itemId: d.itemId, artifact: d.artifact }));
      cardChanges = prepareCardChanges(root, niche, outputs);
      checks = runChecks(agent.name, outputs, {
        today: new Date().toISOString().slice(0, 10),
        cards: cardsWith(root, niche, cardChanges),
        markets: niche.markets,
        tools: new Set(listTools(root).map((tool) => tool.id)),
        ...(niche.figures ? { figures: figureIds(root, niche.figures) } : {}),
        existingContent: contentIndex(root),
      });
      if (checks.blocking.length) {
        blockingFindings = checks.blocking;
        throw new OutputError(`quality checks failed: ${checks.blocking.join('; ')}`);
      }
    }
  } catch (error) {
    if (!(error instanceof OutputError)) throw error;
    if (blockingFindings.length) {
      written.push(addFeedback(root, {
        agent: agent.name, source: 'check', itemIds: chosenItems.map((item) => item.id),
        findings: blockingFindings.map((text) => ({ severity: 'major', problem: text, evidence: 'deterministic check (run rejected)', suggestion: 'Fix in the prompt so the agent stops producing this.' })),
      }));
    }
    // Keep what the agent returned (a real run costs usage) so a human can inspect or reuse it.
    const kept = `.backoffice/rejected/${agent.name}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    writeJsonAtomic(join(root, kept), { agent: agent.name, error: error.message, usage: response.usage ?? null, output: response.output });
    const failureMeta = { ...meta(), usage: response.usage ?? null, rejectedOutput: kept, runLog };
    return { ...summary, error: error.message, rejectedOutput: kept, failures: recordFailure(root, agent, chosenItems, error, failureMeta, maxAttempts, written) };
  }
  const eventMeta = { ...meta(), usage: response.usage ?? null, trace: response.trace?.summary ?? null, runLog };
  if (candidate) {
    const result = agent.mode === 'review' ? applyReview({ root, candidate, artifact: checked, written })
      : agent.mode === 'assist' ? applyAssist({ root, agent, candidate, artifact: checked, written })
        : applyTune({ root, niche, candidate, input: request.input, artifact: checked, written });
    appendRun(root, { ...eventMeta, itemId: null, status: 'completed', outcome: agent.mode, target: candidate.target });
    return { ...summary, [agent.mode]: result };
  }
  for (const change of cardChanges) {
    writeTextAtomic(join(root, change.path), change.content);
    written.push(change.path);
  }
  const warnings = [...checks.warnings];
  const capped = agent.mode === 'generate' ? [] : checked.filter((d) => d.capped).map((d) => d.itemId);
  if (capped.length) warnings.push(`${agent.name} advanced more than allowed; converted to ${agent.maxAdvance.overflow}: ${capped.join(', ')}`);
  if (checks.warnings.length) {
    written.push(addFeedback(root, {
      agent: agent.name, source: 'check',
      itemIds: agent.mode === 'generate' ? checked.map((a) => a.id) : chosenItems.map((item) => item.id),
      findings: checks.warnings.map((text) => ({ severity: 'minor', problem: text, evidence: 'deterministic check', suggestion: 'Address in the prompt if it recurs.' })),
    }));
  }
  const extra = { ...(warnings.length ? { warnings } : {}), ...(cardChanges.length ? { cardsChanged: cardChanges.map((c) => c.path) } : {}) };
  if (agent.mode === 'generate') {
    if (agent.acceptsSeeds) written.push(...settleSeeds(root, request.input.seeds ? openSeeds(root).filter((seed) => request.input.seeds.some((s) => s.id === seed.id)) : [], checked, response.output.seedNotes ?? []));
    return { ...summary, created: applyGenerated(root, niche, agent, checked, eventMeta, written), ...extra };
  }
  return { ...summary, results: applyDecisions(root, agent, checked, chosenItems, eventMeta, written), ...extra };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({
      options: {
        'dry-run': { type: 'boolean' }, commit: { type: 'boolean' },
        root: { type: 'string' }, niche: { type: 'string' },
        'ignore-schedule': { type: 'boolean' },
      },
    });
    const root = values.root ? resolve(values.root) : repoRoot;
    const commit = values.commit && !values['dry-run'];
    // Set on the process a tick restarts after a sync: it runs under its parent's lock.
    const reloaded = process.env.TICK_RELOADED === '1';
    const run = async () => {
      // Never run agents on a stale checkout: --commit syncs first; a plain tick refuses if behind.
      let freshness = null;
      // This process loaded the engine before the sync. If the sync brought new commits (a merged
      // check, a fixed prompt), run the tick again in a fresh process so the new code does the work.
      const before = commit ? headCommit(root) : null;
      if (commit && syncMain(root) && !reloaded) {
        // The wrapper script itself changed (ops/tick.sh, which starts this process): it has to
        // start again too, or this run would use the old one. Exit code 75 asks it to.
        return { reload: true, wrapper: process.env.TICK_SH === '1' && !process.env.TICK_SH_RELOADED && fileChangedSince(root, before, 'ops/tick.sh') };
      }
      else if (values['dry-run']) freshness = remoteStatus(root);
      else freshness = assertFresh(root);
      // Only the scheduler's checkout runs committing ticks (engine/scheduler/host.mjs). Checked after
      // the sync, so a claim made on another machine is seen at once.
      const claimed = [];
      if (commit) {
        const identity = machineIdentity(root);
        const check = schedulerCheck(readSchedule(root), identity);
        if (!check.allowed) return { ran: null, notScheduler: true, reason: check.reason, changedFiles: [] };
        if (check.claim) {
          writeJsonAtomic(join(root, SCHEDULE_PATH), withScheduler(readSchedule(root), identity));
          claimed.push(SCHEDULE_PATH);
        }
      }
      const result = await tick({ root, dryRun: values['dry-run'], nicheId: values.niche, lock: false, ignoreSchedule: values['ignore-schedule'] });
      if (claimed.length) {
        result.changedFiles = [...new Set([...(result.changedFiles ?? []), ...claimed])];
        result.schedulerClaimed = readSchedule(root).scheduler.name;
      }
      // Approvals queued from elsewhere: open their pull requests from this machine (it can push).
      if (commit) {
        const policy = loadNiche(values.niche ?? defaultNicheId(root), root).publishing ?? {};
        const auto = autoPullRequests(root, loadItems(root).items, { policy });
        const queued = processPublishQueue(root);
        const pr = autoPullRequests(root, loadItems(root).items, { policy }); // a PR for what was just pushed
        const operator = mergeOperatorPullRequests(root); // the operations agent's PRs (docs/operator.md)
        const figures = autoFigurePullRequests(root, { policy }); // figures for already-published guides
        const drawings = autoIllustrationPullRequests(root, { policy }); // their own drawings for published guides
        const searchTitles = autoSearchPullRequests(root, { policy }); // search titles for guides on positions 4-20
        const more = [...new Set([...auto.written, ...queued, ...pr.written, ...figures.written, ...drawings.written, ...searchTitles.written])];
        const events = [...auto.events, ...pr.events, ...operator.events, ...figures.events, ...drawings.events, ...searchTitles.events];
        if (events.length) result.publishing = events;
        if (more.length) result.changedFiles = [...(result.changedFiles ?? []), ...more];
      }
      if (freshness?.behind > 0) result.warning = `checkout is ${freshness.behind} commit(s) behind the remote; a real tick here would refuse to run`;
      if (freshness?.unknown) result.warning = `could not check the remote (${freshness.reason}); this checkout may be stale`;
      if (commit && result.changedFiles?.length) result.commit = commitInternal(root, result.changedFiles, commitMessage(result));
      return result;
    };
    let result;
    if (values['dry-run'] || reloaded) result = await run();
    else {
      // The lock covers sync, tick and commit, so two scheduled runs never interleave.
      let release;
      try {
        release = acquireLock(root);
      } catch (error) {
        if (!(error instanceof LockedError)) throw error;
        console.log(JSON.stringify({ ran: null, locked: true, reason: error.message }, null, 2));
        process.exit(0); // not a failure: the other tick is doing the work
      }
      try {
        result = await run();
        if (result.reload && result.wrapper) {
          console.log('ops/tick.sh changed in the sync: exiting so it restarts with the new version');
          process.exitCode = 75; // the lock is released below; the restarted tick takes it again
        } else if (result.reload) {
          const child = spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit', env: { ...process.env, TICK_RELOADED: '1' } });
          process.exitCode = child.status ?? 1;
        }
      } finally {
        release();
      }
    }
    if (!result.reload) {
      console.log(JSON.stringify(result, null, 2));
      if (result.error) process.exitCode = 1;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
