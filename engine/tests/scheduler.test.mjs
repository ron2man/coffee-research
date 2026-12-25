import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadAgents } from '../agents/registry.mjs';
import { newItem } from '../state/machine.mjs';
import { repoRoot } from '../state/niche.mjs';
import { loadItems, readRuns, saveItem } from '../state/store.mjs';
import { listFeedback } from '../feedback/store.mjs';
import { validateRepo } from '../state/validate-repo.mjs';
import { fakeRunner } from '../runner/index.mjs';
import { SCHEDULE_PATH, planTick, readSchedule, tick } from '../scheduler/tick.mjs';

const allAgents = loadAgents();
// Pipeline agents only; the feedback loop (critic, tuner) has its own tests.
const agents = allAgents.filter((agent) => !['review', 'tune', 'assist'].includes(agent.mode));
const fixture = (name, kind = 'valid') =>
  JSON.parse(readFileSync(join(repoRoot, 'engine/agents', name, 'fixtures', `${kind}.json`), 'utf8'));

function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'engine-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  cpSync(join(repoRoot, 'niches'), join(root, 'niches'), { recursive: true });
  cpSync(join(repoRoot, 'knowledge'), join(root, 'knowledge'), { recursive: true });
  return root;
}

const ideaCard = (id) => ({ ...fixture('idea').items[0], id, question: `Question for ${id}?` });

/** Valid fake outputs for every agent. Override per test. */
function handlers(overrides = {}) {
  return {
    idea: () => ({ items: ['sour-shots', 'grinder-retention', 'descale-light'].map(ideaCard) }),
    'idea-judge': (input) => ({
      decisions: input.items.map(({ item }, index) => ({
        itemId: item.id,
        outcome: index === 0 ? 'advance' : 'reject',
        reason: index === 0 ? 'Best demand evidence' : 'Weaker than the advanced idea',
        artifact: fixture('idea-judge').decisions[0].artifact,
      })),
    }),
    research: () => fixture('research'),
    angle: () => fixture('angle'),
    writer: () => fixture('writer'),
    'post-judge': () => fixture('post-judge'),
    ...overrides,
  };
}

const statuses = (root) => Object.fromEntries(loadItems(root).items.map((item) => [item.id, item.status]));
const later = (hours) => new Date(Date.now() + hours * 3_600_000);

test('simulated items advance idea → passed with one revision loop, and every change is logged', async (t) => {
  const root = sandbox(t);
  let judged = 0;
  const runner = fakeRunner(handlers({
    'post-judge': () => {
      judged += 1;
      if (judged > 1) return fixture('post-judge');
      const review = structuredClone(fixture('post-judge'));
      review.outcome = 'revise';
      review.reason = 'Opening buries the recommendation';
      review.artifact.blockingActions = ['Move the recommendation into the first paragraph'];
      return review;
    },
    writer: (input) => {
      if (judged === 1) assert.ok(input.artifacts['post-judge'], 'revision pass sees the judge review');
      return fixture('writer');
    },
  }));

  const order = [];
  for (let i = 0; i < 10; i += 1) {
    const result = await tick({ root, agents, runner, agents });
    if (!result.ran) break;
    assert.equal(result.error, undefined, result.error);
    order.push(result.ran);
  }
  assert.deepEqual(order, ['idea', 'idea-judge', 'research', 'angle', 'writer', 'post-judge', 'writer', 'post-judge']);
  assert.deepEqual(statuses(root), { 'sour-shots': 'passed', 'grinder-retention': 'rejected', 'descale-light': 'rejected' });

  const item = loadItems(root).items.find((candidate) => candidate.id === 'sour-shots');
  assert.equal(item.revisions, 1);
  assert.deepEqual(item.history.map((entry) => entry.to),
    ['idea', 'idea_approved', 'researched', 'briefed', 'drafted', 'briefed', 'drafted', 'passed']);
  assert.deepEqual(Object.keys(item.artifacts).sort(), ['angle', 'idea', 'idea-judge', 'post-judge', 'research', 'writer']);

  const changes = readRuns(root).filter((run) => run.itemId === 'sour-shots');
  assert.equal(changes.length, 8);
  assert.ok(changes.every((run) => run.status === 'completed' && run.agent && Number.isInteger(run.durationMs)));
  assert.deepEqual(validateRepo(root).errors, []);
});

test('invalid output is rejected, counted, and blocks the item after two failures', async (t) => {
  const root = sandbox(t);
  saveItem(root, newItem({ id: 'sour-shots', niche: 'coffee', status: 'idea_approved', by: 'test' }));
  const runner = fakeRunner(handlers({ research: () => fixture('research', 'invalid') }));

  const first = await tick({ root, agents, runner });
  assert.equal(first.ran, 'research');
  assert.match(first.error, /schema validation/);
  let [item] = loadItems(root).items;
  assert.equal(item.status, 'idea_approved');
  assert.equal(item.attempts, 1);
  assert.match(item.lastError, /schema validation/);

  await tick({ root, agents, runner });
  [item] = loadItems(root).items;
  assert.equal(item.status, 'blocked');
  assert.equal(item.resumeStatus, 'idea_approved');
  assert.match(item.blockedReason, /research failed 2 times/);

  const failures = readRuns(root).filter((run) => run.status === 'failed');
  assert.equal(failures.length, 2);
  assert.equal(failures[1].to, 'blocked');
  // Nothing is written to the research folder for a rejected output.
  assert.equal(item.artifacts.research, undefined);
});

test('a thrown agent error counts as a failure; an unavailable runner does not', async (t) => {
  const root = sandbox(t);
  saveItem(root, newItem({ id: 'sour-shots', niche: 'coffee', status: 'idea_approved', by: 'test' }));
  const crash = await tick({ root, agents, runner: fakeRunner(handlers({ research: () => { throw new Error('tool crashed'); } })) });
  assert.equal(crash.failures[0].attempts, 1);

  const unavailable = await tick({ root, agents, runner: fakeRunner({}) });
  assert.equal(unavailable.runnerUnavailable, true);
  assert.equal(loadItems(root).items[0].attempts, 1);
  assert.equal(readRuns(root).at(-1).runnerUnavailable, true);
});

test('queue cap stops the idea agent at 4 waiting items', () => {
  const items = Array.from({ length: 4 }, (_, i) => newItem({ id: `idea-${i}`, niche: 'coffee', status: i % 2 ? 'idea' : 'idea_approved', by: 'test' }));
  const ideaOnly = agents.filter((agent) => agent.name === 'idea');
  const capped = planTick({ agents: ideaOnly, items, runs: [] });
  assert.equal(capped.chosen, null);
  assert.match(capped.skipped[0].reason, /queue cap: 4/);
  assert.equal(planTick({ agents: ideaOnly, items: items.slice(1), runs: [] }).chosen.agent.name, 'idea');
});

test('during a sprint the idea agent may keep up to 10 ideas waiting', () => {
  const items = Array.from({ length: 4 }, (_, i) => newItem({ id: `idea-${i}`, niche: 'coffee', status: i % 2 ? 'idea' : 'idea_approved', by: 'test' }));
  const ideaOnly = agents.filter((agent) => agent.name === 'idea');
  assert.equal(planTick({ agents: ideaOnly, items, runs: [], loop: { sprint: true } }).chosen.agent.name, 'idea');
  const ten = Array.from({ length: 10 }, (_, i) => newItem({ id: `idea-${i}`, niche: 'coffee', status: 'idea_approved', by: 'test' }));
  const capped = planTick({ agents: ideaOnly, items: ten, runs: [], loop: { sprint: true } });
  assert.equal(capped.chosen, null);
  assert.match(capped.skipped[0].reason, /queue cap: 10 items .*\(max 10, sprint\)/);
  // A seed that waited still brings the run forward in a sprint while the queue is under the sprint cap.
  const seeded = planTick({ agents: ideaOnly, items, runs: [], now: new Date('2026-12-31T22:00:00Z'), loop: { sprint: true, oldestFreshSeedAt: '2026-12-30T00:00:00Z', freshSeeds: 1 } });
  assert.equal(seeded.chosen.agent.name, 'idea');
});

test('the idea agent respects its daily schedule', () => {
  const ideaOnly = agents.filter((agent) => agent.name === 'idea');
  const runs = [{ timestamp: new Date().toISOString(), agent: 'idea', status: 'completed' }];
  assert.equal(planTick({ agents: ideaOnly, items: [], runs }).chosen, null);
  assert.equal(planTick({ agents: ideaOnly, items: [], runs, now: later(25) }).chosen.agent.name, 'idea');
});

test('the idea agent runs every 3 hours, and every hour during a sprint', () => {
  const ideaOnly = agents.filter((agent) => agent.name === 'idea');
  const at = new Date('2026-12-18T10:00:00Z');
  const runs = [{ timestamp: at.toISOString(), agent: 'idea', status: 'completed' }];
  const after = (hours) => new Date(at.getTime() + hours * 3600 * 1000);
  assert.equal(planTick({ agents: ideaOnly, items: [], runs, now: after(2.5) }).chosen, null);
  assert.equal(planTick({ agents: ideaOnly, items: [], runs, now: after(3.1) }).chosen.agent.name, 'idea');
  const sprintEarly = planTick({ agents: ideaOnly, items: [], runs, now: after(0.5), loop: { sprint: true } });
  assert.equal(sprintEarly.chosen, null);
  assert.match(sprintEarly.skipped[0].reason, /interval 1h, sprint/);
  assert.equal(planTick({ agents: ideaOnly, items: [], runs, now: after(1.1), loop: { sprint: true } }).chosen.agent.name, 'idea');
});

test('an unavailable runner does not use up the schedule interval', () => {
  const ideaOnly = agents.filter((agent) => agent.name === 'idea');
  const runs = [{ timestamp: new Date().toISOString(), agent: 'idea', status: 'failed', runnerUnavailable: true }];
  assert.equal(planTick({ agents: ideaOnly, items: [], runs }).chosen.agent.name, 'idea');
});

test('later pipeline stages run before earlier ones', () => {
  const items = [
    newItem({ id: 'a', niche: 'coffee', status: 'idea', by: 'test' }),
    newItem({ id: 'b', niche: 'coffee', status: 'drafted', by: 'test' }),
  ];
  assert.equal(planTick({ agents, items, runs: [] }).chosen.agent.name, 'post-judge');
});

test('idea judge: extra advances are converted to reject by score; every idea needs a decision', async (t) => {
  const root = sandbox(t);
  const ids = ['a', 'b', 'c', 'd'];
  for (const id of ids) saveItem(root, newItem({ id, niche: 'coffee', by: 'test' }));
  const scored = (total) => {
    const artifact = structuredClone(fixture('idea-judge').decisions[0].artifact);
    for (const entry of Object.values(artifact.scores)) entry.score = 1;
    artifact.scores.demandEvidence.score = total;
    return artifact;
  };
  const scores = { a: 2, b: 5, c: 4, d: 5 };
  const decide = (outcome) => (input) => ({
    decisions: input.items.map(({ item }) => ({ itemId: item.id, outcome, reason: 'r', artifact: scored(scores[item.id]) })),
  });
  const now = new Date();
  const onlyJudge = agents.filter((agent) => agent.name === 'idea-judge');

  const tooMany = await tick({ root, agents, runner: fakeRunner(handlers({ 'idea-judge': decide('advance') })), agents: onlyJudge, now });
  assert.equal(tooMany.error, undefined);
  assert.match(tooMany.warnings[0], /converted to reject: a/);
  assert.deepEqual(statuses(root), { a: 'rejected', b: 'idea_approved', c: 'idea_approved', d: 'idea_approved' });
  const a = loadItems(root).items.find((item) => item.id === 'a');
  assert.match(a.history.at(-1).reason, /Over the advance cap \(3\)/);

  // A judge without an overflow outcome still fails the whole run.
  const strict = onlyJudge.map((agent) => ({ ...agent, maxAdvance: { outcome: 'advance', max: 3 } }));
  const root2 = sandbox(t);
  for (const id of ids) saveItem(root2, newItem({ id, niche: 'coffee', by: 'test' }));
  const failed = await tick({ root: root2, agents, runner: fakeRunner(handlers({ 'idea-judge': decide('advance') })), agents: strict, now });
  assert.match(failed.error, /advanced 4 items \(max 3\)/);

  const partial = await tick({
    root: root2, agents: onlyJudge, now,
    runner: fakeRunner(handlers({ 'idea-judge': (input) => ({ decisions: decide('reject')(input).decisions.slice(1) }) })),
  });
  assert.match(partial.error, /every input item/);
  assert.ok(loadItems(root2).items.every((item) => item.status === 'blocked'));
});

test('a second revise sends the draft to needs_human', async (t) => {
  const root = sandbox(t);
  saveItem(root, { ...newItem({ id: 'sour-shots', niche: 'coffee', status: 'drafted', by: 'test' }), revisions: 1 });
  const revise = { ...fixture('post-judge'), outcome: 'revise', reason: 'Still generic' };
  const result = await tick({ root, agents, runner: fakeRunner(handlers({ 'post-judge': () => revise })) });
  assert.deepEqual(result.results, [{ id: 'sour-shots', outcome: 'revise', to: 'needs_human' }]);
  const [item] = loadItems(root).items;
  assert.equal(item.resumeStatus, 'drafted');
  assert.match(item.blockedReason, /revise limit \(1\) reached/);
});

test('the idea agent cannot reuse an existing id', async (t) => {
  const root = sandbox(t);
  saveItem(root, newItem({ id: 'sour-shots', niche: 'coffee', status: 'rejected', by: 'test' }));
  const result = await tick({ root, agents, runner: fakeRunner(handlers()) });
  assert.equal(result.ran, 'idea');
  assert.match(result.error, /duplicate id sour-shots/);
  assert.equal(loadItems(root).items.length, 1);
  assert.equal(readRuns(root).at(-1).status, 'failed');
});

test('a corrupt item file stops the tick instead of being skipped', async (t) => {
  const root = sandbox(t);
  saveItem(root, newItem({ id: 'ok', niche: 'coffee', by: 'test' }));
  const bad = { ...newItem({ id: 'bad', niche: 'coffee', by: 'test' }), status: 'shipped' };
  const { writeJsonAtomic } = await import('../state/store.mjs');
  writeJsonAtomic(join(root, 'data/items/bad.json'), bad);
  await assert.rejects(tick({ root, agents, runner: fakeRunner(handlers()) }), /Item store is invalid/);
});

test('the schedule is kept in a committed state file, so a fresh checkout respects it', async (t) => {
  const root = sandbox(t);
  const result = await tick({ root, agents, runner: fakeRunner(handlers()) });
  assert.equal(result.ran, 'idea');
  assert.ok(result.changedFiles.includes(SCHEDULE_PATH));
  assert.ok(readSchedule(root).agents.idea.lastRunAt);
  // Lose the local run log (new machine): the committed state still holds the interval.
  const onlyIdea = agents.filter((agent) => agent.name === 'idea');
  assert.equal(planTick({ agents: onlyIdea, items: [], runs: [], schedule: readSchedule(root) }).chosen, null);
  assert.equal(planTick({ agents: onlyIdea, items: [], runs: [], schedule: readSchedule(root), now: later(25) }).chosen.agent.name, 'idea');
});

test('rejected output is kept with its usage, and --ignore-schedule allows a manual rerun', async (t) => {
  const root = sandbox(t);
  const runner = { type: 'fake', run: async () => ({ output: { items: [{ id: 'bad' }] }, usage: { costUsd: 0.5 } }) };
  const result = await tick({ root, agents, runner });
  assert.match(result.error, /schema validation/);
  const kept = JSON.parse(readFileSync(join(root, result.rejectedOutput), 'utf8'));
  assert.deepEqual(kept.usage, { costUsd: 0.5 });
  assert.equal(readRuns(root).at(-1).usage.costUsd, 0.5);
  const onlyIdea = agents.filter((agent) => agent.name === 'idea');
  assert.equal(planTick({ agents: onlyIdea, items: [], runs: readRuns(root), schedule: readSchedule(root) }).chosen, null);
  assert.equal(planTick({ agents: onlyIdea, items: [], runs: readRuns(root), schedule: readSchedule(root), ignoreSchedule: true }).chosen.agent.name, 'idea');
});

test('research card changes are validated, cannot drop claims, and make new claims citable', async (t) => {
  const root = sandbox(t);
  saveItem(root, newItem({ id: 'sour-shots', niche: 'coffee', status: 'idea_approved', by: 'test' }));
  const card = (claims) => `# Test Grinder\n\n\`\`\`json\n${JSON.stringify({
    schemaVersion: 1, id: 'test-grinder', name: 'Test Grinder', category: 'grinders', updatedAt: '2026-11-21',
    variants: [{ id: 'us', markets: ['US'] }],
    sources: [{ id: 'manual', url: 'https://example.com/manual', type: 'manufacturer', accessedAt: '2026-11-21' }],
    claims,
  }, null, 2)}\n\`\`\`\n`;
  const claim = (id) => ({ id, statement: `Claim ${id}.`, status: 'supported', verifiedAt: '2026-11-21', evidence: [{ sourceId: 'manual', locator: 'p. 2' }] });
  const output = (claims, claimIds) => ({ ...fixture('research'), artifact: { ...fixture('research').artifact, claimIds,
    cardChanges: [{ path: 'knowledge/grinders/test-grinder.md', content: card(claims), summary: 'New card' }] } });

  const onlyResearch = agents.filter((agent) => agent.name === 'research');
  const ok = await tick({ root, agents: onlyResearch, runner: fakeRunner(handlers({ research: () => output([claim('burr-size'), claim('steps')], ['test-grinder/burr-size']) })) });
  assert.equal(ok.error, undefined, ok.error);
  assert.deepEqual(ok.cardsChanged, ['knowledge/grinders/test-grinder.md']);
  assert.ok(ok.changedFiles.includes('knowledge/grinders/test-grinder.md'));

  // Next item: a change that drops an existing claim is refused, and nothing is written.
  saveItem(root, newItem({ id: 'next', niche: 'coffee', status: 'idea_approved', by: 'test' }));
  const dropped = await tick({ root, agents: onlyResearch, runner: fakeRunner(handlers({ research: () => output([claim('burr-size')], []) })) });
  assert.match(dropped.error, /drops existing claims: steps/);
  assert.match(readFileSync(join(root, 'knowledge/grinders/test-grinder.md'), 'utf8'), /"steps"/);

  const missing = await tick({ root, agents: onlyResearch, runner: fakeRunner(handlers({ research: () => ({ ...fixture('research'), artifact: { ...fixture('research').artifact, claimIds: ['test-grinder/nope'] } }) })) });
  assert.match(missing.error, /claim test-grinder\/nope does not exist/);
  assert.ok(listFeedback(root, 'research').some((entry) => entry.source === 'check'), 'blocking checks are logged as feedback');
});

test('later agents get card changes without the card text; only agents that ask get the catalog', async (t) => {
  const { writeJsonAtomic } = await import('../state/store.mjs');
  const { buildAssistInput } = await import('../scheduler/assist.mjs');
  const { loadNiche } = await import('../state/niche.mjs');
  const root = sandbox(t);
  writeJsonAtomic(join(root, 'catalog/catalog.json'), { schemaVersion: 1, products: [{ id: 'brand-x', brand: 'Brand', name: 'X', category: 'grinders', status: 'current', versions: [] }] });
  saveItem(root, newItem({ id: 'sour-shots', niche: 'coffee', status: 'idea_approved', by: 'test' }));
  const card = `# Test Grinder\n\n\`\`\`json\n${JSON.stringify({
    schemaVersion: 1, id: 'test-grinder', name: 'Test Grinder', category: 'grinders', updatedAt: '2026-11-21',
    variants: [{ id: 'us', markets: ['US'] }],
    sources: [{ id: 'manual', url: 'https://example.com/manual', type: 'manufacturer', accessedAt: '2026-11-21' }],
    claims: [{ id: 'burr-size', statement: 'Claim burr-size.', status: 'supported', verifiedAt: '2026-11-21', evidence: [{ sourceId: 'manual', locator: 'p. 2' }] }],
  }, null, 2)}\n\`\`\`\n`;
  const research = { ...fixture('research'), artifact: { ...fixture('research').artifact, claimIds: ['test-grinder/burr-size'],
    cardChanges: [{ path: 'knowledge/grinders/test-grinder.md', content: card, summary: 'New card' }] } };
  const inputs = {};
  const record = (name, output) => (input) => { inputs[name] = input; return output; };
  const two = agents.filter((agent) => ['research', 'angle'].includes(agent.name));
  const runner = fakeRunner(handlers({ research: record('research', research), angle: record('angle', fixture('angle')) }));

  const first = await tick({ root, agents: two, runner });
  assert.equal(first.ran, 'research', first.error);
  assert.equal(first.error, undefined, first.error);
  assert.equal(inputs.research.catalog.products[0].id, 'brand-x', 'research asks for the catalog');

  await tick({ root, agents: two, runner });
  assert.ok(inputs.angle, 'angle ran on the researched item');
  assert.equal(inputs.angle.catalog, undefined, 'angle does not get the catalog');
  assert.deepEqual(inputs.angle.artifacts.research.cardChanges, [{ path: 'knowledge/grinders/test-grinder.md', summary: 'New card' }]);
  assert.deepEqual(inputs.angle.artifacts.research.claimIds, ['test-grinder/burr-size'], 'the rest of the artifact is unchanged');
  assert.match(readFileSync(join(root, 'data/research/sour-shots.json'), 'utf8'), /Claim burr-size/, 'the stored artifact keeps the card text');

  const toolsmith = allAgents.find((agent) => agent.name === 'toolsmith');
  const [item] = loadItems(root).items;
  const assist = buildAssistInput({ root, niche: loadNiche('coffee', root), agent: toolsmith, candidate: { item, missing: [] } });
  assert.deepEqual(assist.artifacts.research.cardChanges, [{ path: 'knowledge/grinders/test-grinder.md', summary: 'New card' }]);
});

test('writer lint: inline links, invented testing and unsupported claims fail the draft', async (t) => {
  const root = sandbox(t);
  saveItem(root, newItem({ id: 'sour-shots', niche: 'coffee', status: 'briefed', by: 'test' }));
  const filler = ' Start with the basket, then the dose, then the grind.'.repeat(6);
  const draft = (body) => ({ ...fixture('writer'), artifact: { ...fixture('writer').artifact, body: body.replace('{filler}', filler) } });
  const links = 'Get the [a](https://a.test) and [b](https://b.test) or [c](https://c.test).';
  const bad = await tick({ root, agents, runner: fakeRunner(handlers({ writer: () => draft(`${links} In our testing it was great.{filler}`) })) });
  assert.match(bad.error, /3 inline links/);
  assert.match(bad.error, /first-hand testing/);
  const sources = '\n\n## When I\'d choose differently\n\nx\n\n## How this guide was put together\n\n[c](https://c.test) [d](https://d.test) [e](https://e.test)';
  const good = await tick({ root, agents, runner: fakeRunner(handlers({ writer: () => draft(`Get the [a](https://a.test).{filler}${sources}`) })) });
  assert.equal(good.error, undefined, good.error);
});

test('seeds: a fresh seed brings the idea run forward, cards cite it, and unused seeds close after 3 runs', async (t) => {
  const { addSeed, listSeeds } = await import('../state/seeds.mjs');
  const root = sandbox(t);
  const onlyIdea = agents.filter((agent) => agent.name === 'idea');
  const first = await tick({ root, agents: onlyIdea, runner: fakeRunner({ idea: () => ({ items: [] }) }) });
  assert.equal(first.ran, 'idea');
  assert.equal((await tick({ root, agents: onlyIdea, runner: fakeRunner({ idea: () => ({ items: [] }) }) })).ran, null, 'daily interval');

  addSeed(root, { text: 'I have a capsule machine and want better coffee', by: 'ron' });
  addSeed(root, { text: 'Is a lever machine worth it', by: 'ron' });
  const [capsule, lever] = listSeeds(root);
  let seen;
  const withSeed = await tick({
    root, agents: onlyIdea,
    runner: fakeRunner({ idea: (input) => { seen = input.seeds; return { items: [{ ...ideaCard('capsule-upgrade'), seedId: capsule.id }] }; } }),
  });
  assert.equal(withSeed.ran, 'idea', 'a fresh seed overrides the interval');
  assert.equal(seen.length, 2);
  const after = Object.fromEntries(listSeeds(root).map((s) => [s.id, s]));
  assert.equal(after[capsule.id].status, 'used');
  assert.deepEqual(after[capsule.id].itemIds, ['capsule-upgrade']);
  assert.equal(after[lever.id].considered, 1);
  assert.equal(after[lever.id].status, 'open');

  const bad = await tick({ root, agents: onlyIdea, ignoreSchedule: true, runner: fakeRunner({ idea: () => ({ items: [{ ...ideaCard('x'), seedId: 'made-up' }] }) }) });
  assert.match(bad.error, /unknown or closed seed made-up/);
  for (let i = 0; i < 2; i += 1) await tick({ root, agents: onlyIdea, ignoreSchedule: true, runner: fakeRunner({ idea: () => ({ items: [] }) }) });
  assert.equal(listSeeds(root).find((s) => s.id === lever.id).status, 'no-demand');
});

test('the idea agent sees our readers\' searches (readerQueries); none yet is an empty list', async (t) => {
  const root = sandbox(t);
  const onlyIdea = agents.filter((agent) => agent.name === 'idea');
  let seen;
  await tick({ root, agents: onlyIdea, runner: fakeRunner({ idea: (input) => { seen = input.readerQueries; return { items: [] }; } }) });
  assert.deepEqual(seen, [], 'no snapshots yet');
  mkdirSync(join(root, 'data/reports/traffic'), { recursive: true });
  const date = new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 10);
  writeFileSync(join(root, 'data/reports/traffic', `${date}.json`), JSON.stringify({ schemaVersion: 1, date, searchConsole: { pages: [], rows: [{ page: 'https://example.com/en-us/guides/not-published/', query: 'a reader question', clicks: 0, impressions: 3, position: 25 }] } }));
  await tick({ root, agents: onlyIdea, ignoreSchedule: true, runner: fakeRunner({ idea: (input) => { seen = input.readerQueries; return { items: [] }; } }) });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].query, 'a reader question');
  assert.equal(seen[0].market, 'US');
  assert.equal(seen[0].noGuide, true);
});

test('a seed that waited 2 hours jumps the queue; wanted guide links reach the agents', async (t) => {
  const { addSeed } = await import('../state/seeds.mjs');
  const { writeJsonAtomic } = await import('../state/store.mjs');
  const root = sandbox(t);
  saveItem(root, newItem({ id: 'busy', niche: 'coffee', status: 'idea_approved', by: 'test' }));
  addSeed(root, { text: 'Which grinder for my machine?', at: new Date(Date.now() - 3 * 3_600_000).toISOString() });
  writeJsonAtomic(join(root, 'content/drafts/a.json'), { ...fixture('writer').artifact, slug: 'a', body: 'Then see {{guide:grinder-for-x|our grinder guide}}.' });
  let input;
  const result = await tick({ root, agents, runner: fakeRunner(handlers({ idea: (i) => { input = i; return { items: [] }; } })) });
  assert.equal(result.ran, 'idea', 'the seed beats research on the busy item');
  assert.deepEqual(input.wantedGuides, [{ slug: 'grinder-for-x', linkTexts: ['our grinder guide'], linkedFrom: ['a'] }]);
});

test('the post judge sees the writer checks re-run, and a draft that still fails them cannot pass', async (t) => {
  const { writeJsonAtomic } = await import('../state/store.mjs');
  const root = sandbox(t);
  const longTitle = 'This title is far too long for a search result and keeps going on and on until it is past seventy';
  writeJsonAtomic(join(root, 'content/drafts/x.json'), { ...fixture('writer').artifact, title: longTitle });
  saveItem(root, { ...newItem({ id: 'x', niche: 'coffee', status: 'drafted', by: 'test' }), artifacts: { writer: 'content/drafts/x.json' } });
  let input;
  const result = await tick({ root, agents, runner: fakeRunner(handlers({ 'post-judge': (i) => { input = i; return fixture('post-judge'); } })) });
  assert.ok(input.automatedChecks.blocking.some((b) => /title is \d+ characters/.test(b)));
  assert.deepEqual(result.results, [{ id: 'x', outcome: 'revise', to: 'briefed' }]);
  const review = JSON.parse(readFileSync(join(root, 'data/reviews/x.json'), 'utf8'));
  assert.ok(review.blockingActions.some((a) => /title is/.test(a)));
});

test('toolsmith builds missing tools for briefed items before the writer, and the writer may only use built tools', async (t) => {
  const { writeJsonAtomic } = await import('../state/store.mjs');
  const root = sandbox(t);
  const brief = { ...fixture('angle').artifact, assets: ['fast-shot-check'] };
  writeJsonAtomic(join(root, 'data/briefs/x.json'), brief);
  saveItem(root, { ...newItem({ id: 'x', niche: 'coffee', status: 'briefed', by: 'test' }), artifacts: { angle: 'data/briefs/x.json' } });
  const withSmith = allAgents.filter((a) => ['toolsmith', 'writer'].includes(a.name)).map((a) => ({ ...a, promptPath: a.promptPath ?? '/dev/null' }));
  const tool = { ...fixture('toolsmith').artifact.tools[0], id: 'fast-shot-check' };
  let input;
  const bad = await tick({ root, agents: withSmith, runner: fakeRunner({ toolsmith: (i) => { input = i; return { artifact: { tools: [{ ...tool, default: 'nope' }], skipped: [] } }; } }) });
  assert.equal(bad.ran, 'toolsmith');
  assert.deepEqual(input.missingTools, ['fast-shot-check']);
  assert.match(bad.error, /default "nope" is not a result/);
  assert.equal(input.previousFailures, undefined, 'first attempt: nothing to fix');
  let retryInput;
  const good = await tick({ root, agents: withSmith, runner: fakeRunner({ toolsmith: (i) => { retryInput = i; return { artifact: { tools: [tool], skipped: [] } }; } }) });
  assert.match(retryInput.previousFailures[0], /default "nope" is not a result/, 'the retry is told why the last output failed');
  assert.deepEqual(good.assist, { target: 'x', built: ['fast-shot-check'], skipped: [] });
  assert.equal(loadItems(root).items[0].status, 'briefed', 'status unchanged');
  // Now the writer runs; naming a tool that doesn't exist fails the lint.
  const draft = (body, tools) => ({ ...fixture('writer'), artifact: { ...fixture('writer').artifact, body: `${body} ${'Start with the basket. '.repeat(10)}`, tools } });
  const missing = await tick({ root, agents: withSmith, runner: fakeRunner({ writer: (i) => { input = i; return draft('Use it:\n\n{{tool other-tool}}\n\nThen', ['other-tool']); } }) });
  assert.ok(input.availableTools.some((x) => x.id === 'fast-shot-check'));
  assert.match(missing.error, /uses tool other-tool, which doesn't exist/);
});

test('toolsmith never blocks an item: after the last failed attempt the tools are declined and the writer goes on', async (t) => {
  const { writeJsonAtomic } = await import('../state/store.mjs');
  const root = sandbox(t);
  writeJsonAtomic(join(root, 'data/briefs/x.json'), { ...fixture('angle').artifact, assets: ['fast-shot-check'] });
  saveItem(root, { ...newItem({ id: 'x', niche: 'coffee', status: 'briefed', by: 'test' }), artifacts: { angle: 'data/briefs/x.json' } });
  const withSmith = allAgents.filter((a) => ['toolsmith', 'writer'].includes(a.name)).map((a) => ({ ...a, promptPath: a.promptPath ?? '/dev/null' }));
  const tool = { ...fixture('toolsmith').artifact.tools[0], id: 'fast-shot-check', title: 'x'.repeat(81) };
  const smith = fakeRunner({ toolsmith: () => ({ artifact: { tools: [tool], skipped: [] } }) });
  const first = await tick({ root, agents: withSmith, runner: smith });
  assert.equal(first.failures[0].blocked, false);
  const second = await tick({ root, agents: withSmith, runner: smith });
  assert.deepEqual(second.failures[0].declined, ['fast-shot-check']);
  const item = loadItems(root).items[0];
  assert.equal(item.status, 'briefed', 'not blocked');
  assert.equal(item.attempts, 0);
  assert.equal(item.lastError, undefined);
  const declined = JSON.parse(readFileSync(join(root, item.artifacts.toolsmith), 'utf8'));
  assert.deepEqual(declined.skipped.map((s) => s.id), ['fast-shot-check']);
  assert.match(declined.skipped[0].why, /prose/);
  assert.ok(listFeedback(root, 'toolsmith').some((e) => /declined fast-shot-check/.test(e.findings[0].problem)), 'the tuner hears about it');
  // Next tick: nothing is missing any more, so the writer runs and sees the skip.
  let input;
  const next = await tick({ root, agents: withSmith, runner: fakeRunner({ writer: (i) => { input = i; return fixture('writer'); } }) });
  assert.equal(next.ran, 'writer');
  assert.equal(input.artifacts.toolsmith.skipped[0].id, 'fast-shot-check');
});

test('illustrator draws a passed guide its own drawing, without moving the item; a bad drawing is retried, then declined', async (t) => {
  const { writeJsonAtomic } = await import('../state/store.mjs');
  const root = sandbox(t);
  writeJsonAtomic(join(root, 'content/drafts/x.json'), { ...fixture('writer').artifact, slug: 'x-guide' });
  saveItem(root, { ...newItem({ id: 'x', niche: 'coffee', status: 'passed', by: 'test' }), artifacts: { writer: 'content/drafts/x.json' } });
  const illustrator = allAgents.filter((a) => a.name === 'illustrator');
  const drawing = fixture('illustrator').artifact.drawing;
  let input;
  const bad = await tick({ root, agents: illustrator, runner: fakeRunner({ illustrator: (i) => { input = i; return { artifact: { drawing: { ...drawing, svg: drawing.svg.replace('<path', '<text>Hi</text><path') } } }; } }) });
  assert.equal(bad.ran, 'illustrator');
  assert.match(bad.error, /<text> is not allowed/);
  assert.equal(input.guide.slug, 'x-guide');
  assert.match(input.style.root, /^<svg xmlns=/);
  const good = await tick({ root, agents: illustrator, runner: fakeRunner({ illustrator: () => ({ artifact: { drawing } }) }) });
  assert.deepEqual(good.assist, { target: 'x', built: [drawing.id], skipped: [] });
  assert.ok(good.changedFiles.includes(`content/illustrations/${drawing.id}.svg`));
  assert.equal(readFileSync(join(root, `content/illustrations/${drawing.id}.svg`), 'utf8').trim(), drawing.svg.trim());
  const item = loadItems(root).items[0];
  assert.equal(item.status, 'passed', 'status unchanged');
  assert.equal(item.artifacts.illustrator, 'data/illustrations/x.json');
  const next = await tick({ root, agents: illustrator, runner: fakeRunner({}) });
  assert.equal(next.ran, null, 'one drawing per guide');

  // Another guide: an id already taken is rejected; two failures decline without blocking.
  writeJsonAtomic(join(root, 'content/drafts/y.json'), { ...fixture('writer').artifact, slug: 'y-guide' });
  saveItem(root, { ...newItem({ id: 'y', niche: 'coffee', status: 'passed', by: 'test' }), artifacts: { writer: 'content/drafts/y.json' } });
  const again = fakeRunner({ illustrator: (i) => { input = i; return { artifact: { drawing } }; } });
  const first = await tick({ root, agents: illustrator, runner: again });
  assert.ok(input.takenIds.includes(drawing.id));
  assert.match(first.error, /already used by another drawing/);
  const second = await tick({ root, agents: illustrator, runner: again });
  assert.deepEqual(second.failures[0].declined, ['drawing']);
  const y = loadItems(root).items.find((i) => i.id === 'y');
  assert.equal(y.status, 'passed', 'not blocked');
  assert.match(JSON.parse(readFileSync(join(root, y.artifacts.illustrator), 'utf8')).skipped, /2 attempts failed/);
});

test('diagrammer draws a briefed guide its figure before the first draft; the writer gets it; failures decline without blocking', async (t) => {
  const { writeJsonAtomic } = await import('../state/store.mjs');
  const root = sandbox(t);
  const figure = fixture('diagrammer').artifact.figure;
  const claimIds = figure.key.flatMap((line) => line.claimIds);
  const briefed = (id) => {
    for (const name of ['idea', 'research', 'angle']) {
      const artifact = name === 'idea' ? ideaCard(id) : { ...fixture(name).artifact, claimIds };
      writeJsonAtomic(join(root, `data/${name}-${id}.json`), artifact);
    }
    saveItem(root, { ...newItem({ id, niche: 'coffee', status: 'briefed', by: 'test' }), artifacts: { idea: `data/idea-${id}.json`, research: `data/research-${id}.json`, angle: `data/angle-${id}.json` } });
  };
  briefed('x');
  const pair = allAgents.filter((a) => ['diagrammer', 'writer'].includes(a.name));
  let input;
  const uncited = { ...figure, key: [{ ...figure.key[0], claimIds: ['bambino-plus/us-cleaning-alert'] }, ...figure.key.slice(1)] };
  const bad = await tick({ root, agents: pair, runner: fakeRunner({ diagrammer: (i) => { input = i; return { artifact: { figure: uncited } }; } }) });
  assert.equal(bad.ran, 'diagrammer', 'runs before the writer');
  assert.match(bad.error, /not one the guide's research or brief cites/);
  assert.deepEqual(input.citableClaimIds, [...new Set(claimIds)].sort());
  assert.match(input.style.root, /viewBox="0 0 480 H"/);
  const good = await tick({ root, agents: pair, runner: fakeRunner({ diagrammer: () => ({ artifact: { figure } }) }) });
  assert.deepEqual(good.assist, { target: 'x', built: [figure.id], skipped: [] });
  assert.equal(readFileSync(join(root, `content/figures/${figure.id}.svg`), 'utf8').trim(), figure.svg.trim());
  assert.deepEqual(JSON.parse(readFileSync(join(root, `content/figures/${figure.id}.json`), 'utf8')).key, figure.key);
  let x = loadItems(root).items.find((i) => i.id === 'x');
  assert.equal(x.status, 'briefed', 'status unchanged');
  assert.equal(x.attempts, 0);
  assert.equal(x.lastError, undefined, "the diagrammer's failure isn't shown to the writer");
  const record = JSON.parse(readFileSync(join(root, x.artifacts.diagrammer), 'utf8'));
  assert.ok(allAgents.find((a) => a.name === 'diagrammer').validateArtifact(record), 'the record matches the artifact schema (npm run validate)');
  let writerInput;
  const draft = fixture('writer');
  const [head, ...tail] = draft.artifact.body.split('\n\n');
  const body = [head, `{{figure ${figure.id}}}`, ...tail].join('\n\n');
  const written = await tick({ root, agents: pair, runner: fakeRunner({ writer: (i) => { writerInput = i; return { ...draft, artifact: { ...draft.artifact, body } }; } }) });
  assert.equal(written.ran, 'writer');
  assert.equal(written.error, undefined, written.error);
  assert.equal(writerInput.artifacts.diagrammer.figure.id, figure.id);
  assert.equal(writerInput.artifacts.diagrammer.figure.svg, undefined, 'later agents get the figure without its SVG');
  x = loadItems(root).items.find((i) => i.id === 'x');
  assert.equal(x.status, 'drafted');

  // Two failures decline the figure; the item is not blocked and the writer goes on without one.
  briefed('y');
  const twice = fakeRunner({ diagrammer: () => ({ artifact: { figure: { ...figure, id: 'another-figure', svg: figure.svg.replace('>1<', '>Wand<') } } }), writer: (i) => { writerInput = i; return draft; } });
  const first = await tick({ root, agents: pair, runner: twice });
  assert.match(first.error, /exactly the numbers 1, 2, 3/);
  const second = await tick({ root, agents: pair, runner: twice });
  assert.deepEqual(second.failures[0].declined, ['figure']);
  const y = loadItems(root).items.find((i) => i.id === 'y');
  assert.equal(y.status, 'briefed', 'not blocked');
  const next = await tick({ root, agents: pair, runner: twice });
  assert.equal(next.ran, 'writer');
  assert.match(writerInput.artifacts.diagrammer.skipped, /2 attempts failed/);

  // A guide that already has a draft (a revision) keeps what its first draft had.
  briefed('z');
  const z = loadItems(root).items.find((i) => i.id === 'z');
  writeJsonAtomic(join(root, 'content/drafts/z.json'), draft.artifact);
  saveItem(root, { ...z, artifacts: { ...z.artifacts, writer: 'content/drafts/z.json' } });
  const revision = await tick({ root, agents: pair, runner: fakeRunner({ writer: () => draft }) });
  assert.equal(revision.ran, 'writer');
});

test('the idea judge gets what the demand collector read for each signal', async (t) => {
  const { writeJsonAtomic } = await import('../state/store.mjs');
  const root = sandbox(t);
  const card = { ...ideaCard('slow-flow'), demand: { kind: 'qualitative', signals: [
    { url: 'https://www.youtube.com/watch?v=abc123&lc=Ugx1', date: '2026-10-10', note: 'No water after a reset.' },
    { url: 'https://example.org/thread/1', date: '2026-09-01', note: 'Not collected.' },
  ] } };
  writeJsonAtomic(join(root, 'data/ideas/slow-flow.json'), card);
  saveItem(root, { ...newItem({ id: 'slow-flow', niche: 'coffee', status: 'idea', by: 'test' }), artifacts: { idea: 'data/ideas/slow-flow.json' } });
  const comments = Array.from({ length: 20 }, (_, i) => ({ text: `comment ${i}`, date: '2025-01-01', likes: 0 }));
  comments.push({ text: 'Mine does not dispense water at all after resetting', date: '2026-10-10', likes: 0, author: '@dryshots', url: 'https://www.youtube.com/watch?v=abc123&lc=Ugx1' });
  writeJsonAtomic(join(root, 'data/demand/2026-11-30T04-06-19-310Z.json'), {
    date: '2026-11-30', youtube: [{ q: 'q', videos: [{ title: 'Reset video', url: 'https://youtube.com/watch?v=abc123&t=5', date: '2023-10-30', channel: 'C', questions: comments }] }],
  });
  const judge = allAgents.filter((a) => a.name === 'idea-judge');
  let input;
  await tick({ root, agents: judge, runner: fakeRunner(handlers({ 'idea-judge': (i) => { input = i; return handlers()['idea-judge'](i); } })) });
  const evidence = input.items[0].collectedEvidence;
  assert.equal(evidence.found.length, 1);
  assert.equal(evidence.found[0].source, 'youtube');
  assert.equal(evidence.found[0].comments[0].date, '2026-10-10', 'the cited comment comes first, whatever the cap');
  assert.equal(evidence.found[0].comments[0].author, '@dryshots', 'with its commenter, when collected');
  assert.equal(evidence.found[0].comments[0].url, 'https://www.youtube.com/watch?v=abc123&lc=Ugx1');
  assert.equal(evidence.found[0].comments[1].author, undefined, 'older collections have no names');
  assert.ok(evidence.found[0].comments.length <= 12);
  assert.deepEqual(evidence.notCollected, ['https://example.org/thread/1']);
});

test('previous failures: the current error, and the last block for this agent after a resume', async () => {
  const { previousFailures } = await import('../scheduler/assist.mjs');
  const history = [{ at: 't', from: 'briefed', to: 'blocked', by: 'scheduler', reason: 'toolsmith failed 2 times: names the US market' }, { at: 't2', from: 'blocked', to: 'briefed', by: 'ron', reason: 'resume' }];
  assert.deepEqual(previousFailures({ attempts: 0, history }, 'toolsmith'), ['toolsmith failed 2 times: names the US market']);
  assert.deepEqual(previousFailures({ attempts: 0, history }, 'writer'), []);
  assert.deepEqual(previousFailures({ attempts: 1, lastError: 'bad default', history: [] }, 'writer'), ['bad default']);
});

test('each run leaves a log with its trace; seed notes say why a seed did not become a card', async (t) => {
  const { addSeed, listSeeds } = await import('../state/seeds.mjs');
  const { readRunLogs } = await import('../state/store.mjs');
  const root = sandbox(t);
  addSeed(root, { text: 'Which grinder for my machine?' });
  const [seed] = listSeeds(root);
  const trace = { calls: [{ tool: 'WebFetch', target: 'https://www.reddit.com/r/x/', ok: false, note: '403' }], summary: { searches: 0, fetches: 1, failedFetches: 1, reads: 0, unanswered: 0 } };
  const runner = { type: 'fake', run: async () => ({ output: { items: [], seedNotes: [{ seedId: seed.id, why: 'Reddit returned 403; found nothing elsewhere' }] }, usage: null, trace }) };
  await tick({ root, agents: agents.filter((a) => a.name === 'idea'), runner });
  const [log] = readRunLogs(root);
  assert.equal(log.agent, 'idea');
  assert.equal(log.trace.summary.failedFetches, 1);
  assert.match(listSeeds(root)[0].attempts[0].why, /Reddit returned 403/);
  const failing = { type: 'fake', run: async () => { const e = new Error('claude -p timed out after 30 minutes'); e.trace = trace; throw e; } };
  await tick({ root, agents: agents.filter((a) => a.name === 'idea'), runner: failing, ignoreSchedule: true });
  assert.equal(readRunLogs(root)[0].status, 'failed');
});

test('daily budget: no agent run once the cap is reached in the last 24 hours', async (t) => {
  const { appendRun } = await import('../state/store.mjs');
  const root = sandbox(t);
  saveItem(root, newItem({ id: 'x', niche: 'coffee', status: 'idea_approved', by: 'test' }));
  for (let i = 0; i < 3; i += 1) appendRun(root, { agent: 'research', status: 'completed', durationMs: i, runLog: `log-${i}` });
  let called = false;
  const result = await tick({ root, agents, maxRunsPerDay: 3, runner: fakeRunner(handlers({ research: () => { called = true; return fixture('research'); } })) });
  assert.equal(result.ran, null);
  assert.match(result.skipped[0].reason, /daily budget: 3 agent runs/);
  assert.equal(called, false);
});

test('the weekly sprint\'s TICK_MAX_RUNS_PER_DAY=Infinity runs an agent however many runs the last 24 hours had', async (t) => {
  const { appendRun } = await import('../state/store.mjs');
  const root = sandbox(t);
  saveItem(root, newItem({ id: 'x', niche: 'coffee', status: 'idea_approved', by: 'test' }));
  for (let i = 0; i < 60; i += 1) appendRun(root, { agent: 'research', status: 'completed', durationMs: i, runLog: `log-${i}` });
  const result = await tick({ root, agents, sprint: true, maxRunsPerDay: Number('Infinity'), runner: fakeRunner(handlers({ research: () => fixture('research') })) });
  assert.equal(result.error, undefined, result.error);
  assert.equal(result.ran, 'research');
});

test('demand signals are collected for the idea agent and saved', async (t) => {
  const root = sandbox(t);
  let input;
  const collector = async () => ({ date: '2026-11-23', queries: [{ q: 'x', suggestions: ['x sour'] }], reddit: [], sources: {} });
  const result = await tick({ root, agents: agents.filter((a) => a.name === 'idea'), demandCollector: collector, runner: fakeRunner({ idea: (i) => { input = i; return { items: [] }; } }) });
  assert.deepEqual(input.demandSignals.queries[0].suggestions, ['x sour']);
  assert.ok(result.changedFiles.some((p) => p.startsWith('data/demand/')));
  assert.equal(input.niche.focus.products[0], 'barista-express');
});

test('a second idea run the same day reuses that day\'s demand data unless the focus changed', async (t) => {
  const root = sandbox(t);
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  let collected = 0;
  const products = JSON.parse(readFileSync(join(root, 'niches/coffee/niche.json'), 'utf8')).focus.products;
  const collector = async (niche) => {
    collected += 1;
    const queries = [...niche.focus.products.map((id) => ({ q: id, source: `focus:${id}`, suggestions: [] })), ...(niche.focus.journeys ?? []).map((j) => ({ q: j.id, source: `journey:${j.id}`, suggestions: [] }))];
    return { date: today, queries, sources: {} };
  };
  const idea = agents.filter((a) => a.name === 'idea');
  const run = () => tick({ root, now, agents: idea, ignoreSchedule: true, demandCollector: collector, focusReview: null, runner: fakeRunner({ idea: () => ({ items: [] }) }) });
  await run();
  const second = await run();
  assert.equal(collected, 1, 'collected once');
  assert.match(second.demandReused, /^data\/demand\//);
  assert.ok(!second.changedFiles.some((p) => p.startsWith('data/demand/')), 'nothing new saved');
  const niche = JSON.parse(readFileSync(join(root, 'niches/coffee/niche.json'), 'utf8'));
  niche.focus.products = [...products, 'sage-dual-boiler'];
  writeFileSync(join(root, 'niches/coffee/niche.json'), JSON.stringify(niche, null, 2));
  await run();
  assert.equal(collected, 2, 'a new focus product means a new collection');
});

test('a blocked item gets one automatic retry after 24 hours; blocked again right after it, it waits', async () => {
  const { autoResumeDue, AUTO_RESUME_BY } = await import('../state/auto-resume.mjs');
  const block = (at, by = 'scheduler') => ({ at, from: 'researched', to: 'blocked', by, reason: 'angle failed 2 times: timeout' });
  const item = { status: 'blocked', resumeStatus: 'researched', history: [block('2026-12-01T00:00:00Z')] };
  assert.equal(autoResumeDue(item, { now: new Date('2026-12-01T20:00:00Z') }), false, 'too soon');
  assert.equal(autoResumeDue(item, { now: new Date('2026-12-02T01:00:00Z') }), true);
  const retried = { ...item, history: [...item.history, { at: '2026-12-02T01:00:00Z', from: 'blocked', to: 'researched', by: AUTO_RESUME_BY }, block('2026-12-02T03:00:00Z')] };
  assert.equal(autoResumeDue(retried, { now: new Date('2026-12-04T00:00:00Z') }), false, 'one automatic retry only');
  assert.equal(autoResumeDue({ ...item, history: [block('2026-12-01T00:00:00Z', 'human:ron')] }, { now: new Date('2026-12-05T00:00:00Z') }), false, 'a human block stays');
  assert.equal(autoResumeDue({ ...item, status: 'needs_human' }, { now: new Date('2026-12-05T00:00:00Z') }), false, 'parked items stay');
});

test('the tick resumes a due blocked item and logs it', async (t) => {
  const root = sandbox(t);
  const old = new Date(Date.now() - 30 * 3_600_000).toISOString();
  const item = newItem({ id: 'stuck', niche: 'coffee', status: 'researched', by: 'test' });
  saveItem(root, { ...item, status: 'blocked', resumeStatus: 'researched', blockedReason: 'angle failed 2 times', attempts: 2, lastError: 'timeout', history: [...item.history, { at: old, from: 'researched', to: 'blocked', by: 'scheduler', reason: 'angle failed 2 times' }] });
  const result = await tick({ root, agents: [], runner: fakeRunner({}) });
  assert.deepEqual(result.resumed, ['stuck']);
  assert.equal(loadItems(root).items[0].status, 'researched');
  assert.ok(readRuns(root).some((r) => r.workflow === 'auto-resume' && r.itemId === 'stuck'));
});

test('on an idle tick the tuner uses open findings before the critic makes more', () => {
  // The critic always has new outputs to review, so ranked first it took every idle run under the
  // loop budget (6 critic runs and no tuner run on 2026-12-07). The tuner stops itself: an open
  // proposal blocks its target for 48 hours, then the critic gets the idle ticks.
  const loopAgents = allAgents.filter((agent) => ['review', 'tune'].includes(agent.mode));
  const loop = { review: [{ target: 'writer', entries: [], oldest: '2026-12-07T00:00:00Z' }], tune: [{ target: 'idea', open: [] }] };
  assert.equal(planTick({ agents: loopAgents, items: [], runs: [], loop }).chosen.agent.name, 'tuner');
  assert.equal(planTick({ agents: loopAgents, items: [], runs: [], loop: { ...loop, tune: [] } }).chosen.agent.name, 'critic');
  assert.match(planTick({ agents: loopAgents, items: [], runs: [], loop: { ...loop, budgetHeld: 'daily budget' } }).skipped[0].reason, /daily budget/);
});
