// Assist agents work on an item without moving its status. What they add is the agent's
// `assists` (agent.json):
//   tools         the toolsmith builds the interactive tools (pickers / troubleshooters) a brief or
//                 draft asks for, before the writer writes (or rewrites) the post;
//   illustration  the illustrator draws a passed guide its own line drawing before its publishing
//                 pull request opens (engine/state/illustrations.mjs). On idle ticks it also draws
//                 one for a published guide that has no drawing of its own; that reaches readers
//                 through its own PR (engine/state/illustration-retrofit.mjs);
//   search        the retitler rewrites a published guide's search title and description when Google
//                 shows it on positions 4-20 but few click; the change goes out in its own PR
//                 (engine/state/search-refresh.mjs). Idle ticks only.
//   figure        the diagrammer draws a briefed guide's numbered diagram before the writer writes the
//                 first draft, so the text and the judge see it (engine/state/figures.mjs). On idle
//                 ticks it also draws one for a guide published before it existed, from that guide's
//                 claims file; the figure reaches readers through its own PR (engine/state/figure-retrofit.mjs).
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { readJson, saveItem, writeJsonAtomic, writeTextAtomic } from '../state/store.mjs';
import { artifactForInput } from '../state/artifact-input.mjs';
import { listTools, toolProblems, TOOLS_DIR } from '../state/tools.mjs';
import { drawingProblems, exampleIllustrations, ILLUSTRATIONS_DIR, svgRoot, takenIllustrationIds } from '../state/illustrations.mjs';
import { exampleFigures, figureIds, figureMarkers, figureProblems, FIGURES_DIR, styleForInput } from '../state/figures.mjs';
import { anchorProblems, MAX_OPEN_RETROFITS, pendingRetrofits, publishedClaimIds, readPublished, retrofitRequests, RETROFITS_DIR, splitPublished } from '../state/figure-retrofit.mjs';
import { hasOwnImage, illustrationRetrofitRequests, ILLUSTRATION_RETROFITS_DIR, MAX_OPEN_ILLUSTRATION_RETROFITS, pendingIllustrationRetrofits } from '../state/illustration-retrofit.mjs';
import { guideImpressions } from '../report/traffic.mjs';
import { MAX_OPEN_SEARCH_REFRESH, MIN_IMPRESSIONS, pendingSearchRefresh, publishedFields, recentlyRefreshed, SEARCH_REFRESH_DIR, searchRefreshRequests, strikingQueries } from '../state/search-refresh.mjs';
import { marketWords } from '../state/market-text.mjs';
import { SEO_TITLE_MAX, DESCRIPTION_MAX, testingClaims, titleProblems } from '../feedback/checks.mjs';

const kind = (agent) => agent?.assists ?? 'tools';

const read = (root, item, name) => (item.artifacts[name] && existsSync(join(root, item.artifacts[name])) ? readJson(join(root, item.artifacts[name])) : null);

/** Tool ids an item needs that don't exist yet and that the toolsmith hasn't declined. */
export function missingTools(root, item, { agentName = 'toolsmith', existing = new Set(listTools(root).map((t) => t.id)) } = {}) {
  const wanted = new Set([...(read(root, item, 'angle')?.assets ?? []), ...(read(root, item, 'writer')?.tools ?? [])]);
  const declined = new Set((read(root, item, agentName)?.skipped ?? []).map((s) => s.id));
  return [...wanted].filter((id) => !existing.has(id) && !declined.has(id));
}

/** Items in the agent's input status that need its help, oldest first. */
export function assistCandidates({ agent, root, items, niche = null }) {
  if (kind(agent) === 'illustration') return illustrationCandidates({ agent, root, items, niche });
  if (kind(agent) === 'figure') return figureCandidates({ agent, root, items, niche });
  if (kind(agent) === 'search') return searchCandidates({ agent, root, items, niche });
  const existing = new Set(listTools(root).map((t) => t.id));
  return items
    .filter((item) => item.status === agent.inputStatus)
    .map((item) => ({ target: item.id, item, missing: missingTools(root, item, { agentName: agent.name, existing }) }))
    .filter((c) => c.missing.length)
    .sort((a, b) => a.item.updatedAt.localeCompare(b.item.updatedAt));
}

export function buildAssistInput({ root, niche, agent, candidate }) {
  if (kind(agent) === 'illustration') return buildIllustrationInput({ root, niche, agent, candidate });
  if (kind(agent) === 'figure') return buildFigureInput({ root, niche, agent, candidate });
  if (kind(agent) === 'search') return buildSearchInput({ root, niche, agent, candidate });
  const { item } = candidate;
  return {
    niche,
    today: new Date().toISOString().slice(0, 10),
    item: { id: item.id, status: item.status },
    missingTools: candidate.missing,
    artifacts: Object.fromEntries((agent.inputArtifacts ?? []).map((name) => [name, artifactForInput(read(root, item, name))]).filter(([, v]) => v)),
    exampleTool: listTools(root)[0] ?? null,
    ...previousFailuresField(item, agent.name),
  };
}

/**
 * Why this agent's earlier output for the item was rejected: the current error (while attempts
 * count up) and the last time the scheduler blocked the item for it (a resume clears the error).
 * Without it a retry repeats the same mistake.
 */
export function previousFailures(item, agentName) {
  const out = [];
  if (item.lastError && item.attempts > 0) out.push(item.lastError);
  const blocked = [...(item.history ?? [])].reverse().find((h) => h.to === 'blocked' && h.by === 'scheduler' && h.reason?.startsWith(`${agentName} failed`));
  if (blocked && !out.some((e) => blocked.reason.includes(e))) out.push(blocked.reason);
  return out.map((e) => e.slice(0, 1500));
}

export const previousFailuresField = (item, agentName) => {
  const failures = previousFailures(item, agentName);
  return failures.length ? { previousFailures: failures } : {};
};

/** Returns a problem string, or null. */
export function checkAssistArtifact(artifact, input, { agent = null, cards, markets }) {
  if (kind(agent) === 'illustration') return checkIllustration(artifact, input);
  if (kind(agent) === 'figure') return checkFigure(artifact, input, { cards, markets });
  if (kind(agent) === 'search') return checkSearch(artifact, input, { cards, markets });
  const asked = new Set(input.missingTools);
  const answered = [...artifact.tools.map((t) => t.id), ...artifact.skipped.map((s) => s.id)];
  const unknown = answered.filter((id) => !asked.has(id));
  if (unknown.length) return `answered tools that weren't asked for: ${unknown.join(', ')}`;
  const unanswered = [...asked].filter((id) => !answered.includes(id));
  if (unanswered.length) return `must build or skip every missing tool (${unanswered.join(', ')})`;
  for (const tool of artifact.tools) {
    const problems = toolProblems(tool, { cards, markets });
    if (problems.length) return `tool ${tool.id}: ${problems.join('; ')}`;
  }
  return null;
}

export function applyAssist({ root, agent, candidate, artifact, written }) {
  if (kind(agent) === 'illustration') return applyIllustration({ root, agent, candidate, artifact, written });
  if (kind(agent) === 'figure') return applyFigure({ root, agent, candidate, artifact, written });
  if (kind(agent) === 'search') return applySearch({ root, agent, candidate, artifact, written });
  for (const tool of artifact.tools) {
    const path = `${TOOLS_DIR}/${tool.id}.json`;
    writeJsonAtomic(join(root, path), tool);
    written.push(path);
  }
  const path = `${agent.artifactDir}/${candidate.item.id}.json`;
  const previous = read(root, candidate.item, agent.name);
  // Keep earlier declines so the same tool isn't asked for again.
  const merged = { tools: [...(previous?.tools ?? []), ...artifact.tools], skipped: [...(previous?.skipped ?? []), ...artifact.skipped] };
  writeJsonAtomic(join(root, path), merged);
  const item = { ...candidate.item, artifacts: { ...candidate.item.artifacts, [agent.name]: path }, updatedAt: new Date().toISOString() };
  saveItem(root, item);
  written.push(path, `data/items/${item.id}.json`);
  return { target: item.id, built: artifact.tools.map((t) => t.id), skipped: artifact.skipped.map((s) => s.id) };
}

/**
 * An assist agent only adds to an item, so it must never stall it. After repeated failures the
 * tools it couldn't build are declined (as if it had skipped them) and the item moves on: the
 * writer writes that part in prose. The error is kept in `why` and goes to the feedback loop.
 */
export function declineAfterFailures({ root, agentName, agent = null, item, error, attempts }) {
  if (kind(agent) === 'illustration') return declineIllustration({ root, agent, item, error, attempts });
  if (kind(agent) === 'figure') return declineFigure({ root, agent, item, error, attempts });
  if (kind(agent) === 'search') return declineSearch({ root, agent, item, error, attempts });
  const missing = missingTools(root, item, { agentName });
  const path = item.artifacts[agentName] ?? `data/tools/${item.id}.json`;
  const previous = read(root, item, agentName);
  const why = `Not built: ${attempts} attempts failed the scheduler's checks (last: ${error.slice(0, 400)}). Write this part as steps in prose.`;
  writeJsonAtomic(join(root, path), { tools: previous?.tools ?? [], skipped: [...(previous?.skipped ?? []), ...missing.map((id) => ({ id, why }))] });
  return { path, declined: missing, item: { ...item, artifacts: { ...item.artifacts, [agentName]: path } } };
}

// ── Illustration: one drawing per passed guide ────────────────────────────────────────────────

const PUBLISH_REQUESTS = 'data/publish';

/** Passed items with a draft and no drawing decision yet, whose publishing PR isn't open. */
function illustrationCandidates({ agent, root, items, niche }) {
  if (!niche?.illustrations) return [];
  const passed = items
    .filter((item) => item.status === agent.inputStatus && item.artifacts.writer && !item.artifacts[agent.name])
    .filter((item) => !existsSync(join(root, PUBLISH_REQUESTS, `${item.id}.json`)))
    .filter((item) => {
      const draft = read(root, item, 'writer');
      return draft && !existsSync(join(root, 'content/published', `${draft.slug}.md`));
    })
    .map((item) => ({ target: item.id, item }))
    .sort((a, b) => a.item.updatedAt.localeCompare(b.item.updatedAt));
  return [...passed, ...illustrationRetrofitCandidates({ agent, root, items })];
}

/**
 * Published guides without a drawing of their own (no frontmatter `image`) and no drawing decision
 * yet, for idle ticks only. Guides Google already shows come first. None while
 * MAX_OPEN_ILLUSTRATION_RETROFITS drawing PRs are waiting, and never a guide that had a request
 * before (one closed by hand stays closed).
 */
export function illustrationRetrofitCandidates({ agent, root, items, now = new Date() }) {
  if (pendingIllustrationRetrofits(root).length >= MAX_OPEN_ILLUSTRATION_RETROFITS) return [];
  const asked = new Set(illustrationRetrofitRequests(root).map((r) => r.slug));
  const impressions = guideImpressions(root, { now });
  const out = [];
  for (const item of items.filter((i) => i.status === 'published' && i.artifacts.writer && !i.artifacts[agent.name])) {
    const slug = read(root, item, 'writer')?.slug;
    if (!slug || asked.has(slug)) continue;
    const markdown = readPublished(root, slug);
    if (!markdown || hasOwnImage(markdown)) continue;
    out.push({ target: item.id, item, idle: true, retrofit: { slug }, impressions: impressions.get(slug) ?? 0 });
  }
  return out.sort((a, b) => b.impressions - a.impressions || a.retrofit.slug.localeCompare(b.retrofit.slug));
}

function buildIllustrationInput({ root, niche, agent, candidate }) {
  const { item } = candidate;
  const style = niche.illustrations;
  const guide = candidate.retrofit ? publishedGuide(root, candidate.retrofit.slug) : read(root, item, 'writer');
  return {
    today: new Date().toISOString().slice(0, 10),
    item: { id: item.id, status: item.status },
    ...(candidate.retrofit ? { retrofit: true } : {}),
    guide: { slug: guide.slug, title: guide.title, description: guide.description, body: guide.body.slice(0, 6000) },
    artifacts: Object.fromEntries((agent.inputArtifacts ?? []).filter((name) => name !== 'writer').map((name) => [name, read(root, item, name)]).filter(([, v]) => v)),
    style: { ...style, root: svgRoot(style) },
    examples: exampleIllustrations(root, style),
    takenIds: [...takenIllustrationIds(root, style)].sort(),
    ...previousFailuresField(item, agent.name),
  };
}

/** A published guide's slug, title, description and body, from its file (what readers see). */
function publishedGuide(root, slug) {
  const { front, body } = splitPublished(readPublished(root, slug));
  const field = (name) => {
    const line = front.find((l) => l.startsWith(`${name}:`));
    if (!line) return '';
    const raw = line.slice(name.length + 1).trim();
    try { return JSON.parse(raw); } catch { return raw; }
  };
  return { slug, title: field('title'), description: field('description'), body };
}

function checkIllustration(artifact, input) {
  if (!artifact.drawing) return null; // skipped, with a reason
  const problems = drawingProblems(artifact.drawing, { style: input.style, taken: new Set(input.takenIds) });
  return problems.length ? `drawing: ${problems.join('; ')}` : null;
}

function applyIllustration({ root, agent, candidate, artifact, written }) {
  const path = `${agent.artifactDir}/${candidate.item.id}.json`;
  const at = new Date().toISOString();
  if (artifact.drawing) {
    const { id, alt, caption, svg } = artifact.drawing;
    const slug = candidate.retrofit?.slug ?? read(root, candidate.item, 'writer')?.slug ?? null;
    writeTextAtomic(join(root, ILLUSTRATIONS_DIR, `${id}.svg`), `${svg.trim()}\n`);
    writeJsonAtomic(join(root, ILLUSTRATIONS_DIR, `${id}.json`), { id, alt, caption, itemId: candidate.item.id, slug, by: agent.name, at });
    writeJsonAtomic(join(root, path), { drawing: { id, alt, caption, svg: svg.trim() } });
    written.push(`${ILLUSTRATIONS_DIR}/${id}.svg`, `${ILLUSTRATIONS_DIR}/${id}.json`);
    if (candidate.retrofit) {
      // A published guide: the drawing goes out in its own PR (the tick's publishing step opens it).
      const request = `${ILLUSTRATION_RETROFITS_DIR}/${candidate.retrofit.slug}.json`;
      writeJsonAtomic(join(root, request), { slug: candidate.retrofit.slug, itemId: candidate.item.id, illustrationId: id, status: 'queued', at });
      written.push(request);
    }
  } else {
    writeJsonAtomic(join(root, path), { skipped: artifact.skipped });
  }
  const item = { ...candidate.item, artifacts: { ...candidate.item.artifacts, [agent.name]: path }, updatedAt: at };
  saveItem(root, item);
  written.push(path, `data/items/${item.id}.json`);
  return { target: item.id, built: artifact.drawing ? [artifact.drawing.id] : [], skipped: artifact.drawing ? [] : ['drawing'] };
}

/** After repeated failures the guide goes on without a drawing of its own (a human adds one). */
function declineIllustration({ root, agent, item, error, attempts }) {
  const path = item.artifacts[agent.name] ?? `${agent.artifactDir}/${item.id}.json`;
  const skipped = `Not drawn: ${attempts} attempts failed the scheduler's checks (last: ${error.slice(0, 400)}).`;
  writeJsonAtomic(join(root, path), { skipped });
  return { path, declined: ['drawing'], item: { ...item, artifacts: { ...item.artifacts, [agent.name]: path } } };
}

/**
 * The drawing an item's guide should carry (frontmatter `image`), from the illustrator's record:
 * { id } when it drew one, { skipped } when it declined, null when it hasn't run.
 */
export function illustrationFor(root, item, agentName = 'illustrator') {
  const record = read(root, item, agentName);
  if (!record) return null;
  if (record.drawing && existsSync(join(root, ILLUSTRATIONS_DIR, `${record.drawing.id}.svg`))) return { id: record.drawing.id };
  return { skipped: record.skipped ?? 'the drawing file is missing' };
}

// ── Figure: one numbered diagram per briefed guide, before its first draft ────────────────────

/**
 * Briefed items with a brief, no draft yet and no figure decision. Runs once per guide, before the
 * first draft: a revision keeps the figure the first draft had (or its absence).
 */
function figureCandidates({ agent, root, items, niche }) {
  if (!niche?.figures) return [];
  const briefed = items
    .filter((item) => item.status === agent.inputStatus && item.artifacts.angle && !item.artifacts.writer && !item.artifacts[agent.name])
    .map((item) => ({ target: item.id, item }))
    .sort((a, b) => a.item.updatedAt.localeCompare(b.item.updatedAt));
  return [...briefed, ...retrofitCandidates({ agent, root, items })];
}

/**
 * Published guides with no figure and no figure decision yet, for idle ticks only (`idle: true`:
 * the planner runs them when nothing else can run). Guides Google already shows come first. None
 * while MAX_OPEN_RETROFITS figure PRs are waiting, and never a guide that had a request before
 * (one closed by hand stays closed).
 */
export function retrofitCandidates({ agent, root, items, now = new Date() }) {
  if (pendingRetrofits(root).length >= MAX_OPEN_RETROFITS) return [];
  const asked = new Set(retrofitRequests(root).map((r) => r.slug));
  const impressions = guideImpressions(root, { now });
  const out = [];
  for (const item of items.filter((i) => i.status === 'published' && i.artifacts.writer && !i.artifacts[agent.name])) {
    const slug = read(root, item, 'writer')?.slug;
    if (!slug || asked.has(slug)) continue;
    const parts = splitPublished(readPublished(root, slug) ?? '');
    if (!parts || figureMarkers(parts.body).length) continue;
    if (!publishedClaimIds(root, slug).length) continue;
    out.push({ target: item.id, item, idle: true, retrofit: { slug }, impressions: impressions.get(slug) ?? 0 });
  }
  return out.sort((a, b) => b.impressions - a.impressions || a.retrofit.slug.localeCompare(b.retrofit.slug));
}

/** The claim IDs a guide's figure may cite: those its research and brief cite. */
const citableClaims = (root, item) => [...new Set([...(read(root, item, 'research')?.claimIds ?? []), ...(read(root, item, 'angle')?.claimIds ?? [])])].sort();

function buildFigureInput({ root, niche, agent, candidate }) {
  const { item } = candidate;
  const retrofit = candidate.retrofit
    ? (() => {
      const { front, body } = splitPublished(readPublished(root, candidate.retrofit.slug));
      const title = JSON.parse(front.find((line) => line.startsWith('title:'))?.slice(6).trim() ?? '""');
      return { guide: { slug: candidate.retrofit.slug, title, body } };
    })()
    : null;
  return {
    today: new Date().toISOString().slice(0, 10),
    item: { id: item.id, status: item.status },
    ...(retrofit ? { retrofit: true, ...retrofit } : {}),
    artifacts: Object.fromEntries((agent.inputArtifacts ?? []).map((name) => [name, artifactForInput(read(root, item, name))]).filter(([, v]) => v)),
    // A published guide's figure rests only on what that guide already cites (its claims file).
    citableClaimIds: retrofit ? publishedClaimIds(root, candidate.retrofit.slug) : citableClaims(root, item),
    style: styleForInput(niche.figures),
    examples: exampleFigures(root, niche.figures),
    takenIds: [...figureIds(root, niche.figures)].sort(),
    ...previousFailuresField(item, agent.name),
  };
}

function checkFigure(artifact, input, { cards, markets }) {
  if (!artifact.figure) return null; // skipped, with a reason
  const problems = figureProblems(artifact.figure, { style: input.style, taken: new Set(input.takenIds), citable: new Set(input.citableClaimIds), cards, markets });
  if (input.retrofit) {
    if (!artifact.figure.anchor) problems.push('a published guide needs `anchor`: the heading or first words of the paragraph the figure goes after');
    else problems.push(...anchorProblems(input.guide.body, artifact.figure.anchor));
  }
  return problems.length ? `figure: ${problems.join('; ')}` : null;
}

function applyFigure({ root, agent, candidate, artifact, written }) {
  const path = `${agent.artifactDir}/${candidate.item.id}.json`;
  const at = new Date().toISOString();
  if (artifact.figure) {
    const { id, alt, caption, key, svg, anchor } = artifact.figure;
    writeTextAtomic(join(root, FIGURES_DIR, `${id}.svg`), `${svg.trim()}\n`);
    writeJsonAtomic(join(root, FIGURES_DIR, `${id}.json`), { id, alt, caption, key, itemId: candidate.item.id, by: agent.name, at });
    // The record matches the artifact schema (validate checks it); later agents get it without the
    // SVG (artifactForInput).
    writeJsonAtomic(join(root, path), { figure: { id, alt, caption, key, svg: svg.trim(), ...(candidate.retrofit ? { anchor } : {}) } });
    written.push(`${FIGURES_DIR}/${id}.svg`, `${FIGURES_DIR}/${id}.json`);
    if (candidate.retrofit) {
      // A published guide: the figure goes out in its own PR (the tick's publishing step opens it).
      const request = `${RETROFITS_DIR}/${candidate.retrofit.slug}.json`;
      writeJsonAtomic(join(root, request), { slug: candidate.retrofit.slug, itemId: candidate.item.id, figureId: id, anchor, status: 'queued', at });
      written.push(request);
    }
  } else {
    writeJsonAtomic(join(root, path), { skipped: artifact.skipped });
  }
  // A success clears this agent's earlier failure, so the writer isn't shown it as its own.
  const { lastError, ...rest } = candidate.item;
  const item = { ...rest, attempts: 0, artifacts: { ...candidate.item.artifacts, [agent.name]: path }, updatedAt: at };
  saveItem(root, item);
  written.push(path, `data/items/${item.id}.json`);
  return { target: item.id, built: artifact.figure ? [artifact.figure.id] : [], skipped: artifact.figure ? [] : ['figure'] };
}

/** After repeated failures the guide goes on without a figure: the writer writes it in prose. */
function declineFigure({ root, agent, item, error, attempts }) {
  const path = item.artifacts[agent.name] ?? `${agent.artifactDir}/${item.id}.json`;
  const skipped = `Not drawn: ${attempts} attempts failed the scheduler's checks (last: ${error.slice(0, 400)}). Write the guide without a figure.`;
  writeJsonAtomic(join(root, path), { skipped });
  return { path, declined: ['figure'], item: { ...item, artifacts: { ...item.artifacts, [agent.name]: path } } };
}

// ── Search: a published guide's search title and description, from what searchers type ─────────

/**
 * Published guides Google shows on positions 4-20 for at least MIN_IMPRESSIONS impressions in the
 * last 28 days, not retitled recently, for idle ticks only; most impressions first. None while
 * MAX_OPEN_SEARCH_REFRESH search-title PRs are waiting.
 */
export function searchCandidates({ agent, root, items, niche, now = new Date() }) {
  if (pendingSearchRefresh(root).length >= MAX_OPEN_SEARCH_REFRESH) return [];
  const requests = searchRefreshRequests(root);
  const slugs = new Map();
  for (const item of items.filter((i) => i.status === 'published' && i.artifacts.writer)) {
    const slug = read(root, item, 'writer')?.slug;
    if (slug && readPublished(root, slug)) slugs.set(slug, item);
  }
  const striking = strikingQueries(root, niche, { now, published: new Set(slugs.keys()) });
  const out = [];
  for (const [slug, queries] of striking) {
    const impressions = queries.reduce((sum, q) => sum + q.impressions, 0);
    if (impressions < MIN_IMPRESSIONS || recentlyRefreshed(requests, slug, now)) continue;
    out.push({ target: slugs.get(slug).id, item: slugs.get(slug), idle: true, search: { slug, queries: queries.slice(0, 10) }, impressions });
  }
  return out.sort((a, b) => b.impressions - a.impressions || a.search.slug.localeCompare(b.search.slug));
}

function buildSearchInput({ root, agent, candidate }) {
  const fields = publishedFields(readPublished(root, candidate.search.slug));
  return {
    today: new Date().toISOString().slice(0, 10),
    item: { id: candidate.item.id, status: candidate.item.status },
    guide: { slug: candidate.search.slug, ...fields, body: fields.body.slice(0, 8000) },
    queries: candidate.search.queries,
    limits: { seoTitle: SEO_TITLE_MAX, description: DESCRIPTION_MAX },
    ...previousFailuresField(candidate.item, agent.name),
  };
}

function checkSearch(artifact, input, { cards, markets }) {
  if (artifact.skipped) return null;
  const problems = [...titleProblems({ title: input.guide.title, seoTitle: artifact.seoTitle, description: artifact.description }, { cards, markets })];
  const allowed = new Set(input.guide.productIds ?? []);
  for (const [field, text] of [['seoTitle', artifact.seoTitle], ['description', artifact.description]]) {
    for (const [, id] of String(text).matchAll(/\{\{(?:product|short|model|brand):([a-z0-9-]+)\}\}/g)) if (!allowed.has(id)) problems.push(`${field} names ${id}, which isn't one of the guide's productIds`);
    for (const w of marketWords(text, { cards, productIds: [...allowed], markets })) problems.push(`${field} names the ${w.marketId ?? 'a'} market ("${w.word}")`);
    if (testingClaims(text).length) problems.push(`${field} claims first-hand testing`);
  }
  const asked = new Set((input.queries ?? []).map((q) => q.query));
  for (const q of artifact.queries ?? []) if (!asked.has(q)) problems.push(`"${q}" isn't one of the queries given; copy them exactly`);
  if (artifact.seoTitle === input.guide.seoTitle && artifact.description === input.guide.description) problems.push('nothing changed: return skipped instead');
  return problems.length ? `search title: ${problems.join('; ')}` : null;
}

function applySearch({ root, agent, candidate, artifact, written }) {
  const path = `${agent.artifactDir}/${candidate.item.id}.json`;
  const at = new Date().toISOString();
  // The record matches the artifact schema (validate checks it); the request below keeps the rest.
  writeJsonAtomic(join(root, path), artifact);
  written.push(path);
  // A skip is recorded as a request too, so the guide isn't asked again for REFRESH_AFTER_DAYS.
  const request = `${SEARCH_REFRESH_DIR}/${candidate.search.slug}.json`;
  const current = publishedFields(readPublished(root, candidate.search.slug));
  writeJsonAtomic(join(root, request), artifact.skipped
    ? { slug: candidate.search.slug, itemId: candidate.item.id, status: 'skipped', reason: artifact.skipped, at }
    : { slug: candidate.search.slug, itemId: candidate.item.id, seoTitle: artifact.seoTitle, description: artifact.description, before: { seoTitle: current.seoTitle, description: current.description }, queries: candidate.search.queries, status: 'queued', at });
  written.push(request);
  const { lastError, ...rest } = candidate.item;
  const item = { ...rest, attempts: 0, artifacts: { ...candidate.item.artifacts, [agent.name]: path }, updatedAt: at };
  saveItem(root, item);
  written.push(`data/items/${item.id}.json`);
  return { target: item.id, built: artifact.skipped ? [] : [candidate.search.slug], skipped: artifact.skipped ? ['search title'] : [] };
}

/** After repeated failures the guide keeps its title; recorded so it isn't asked again soon. */
function declineSearch({ root, agent, item, error, attempts }) {
  const path = item.artifacts[agent.name] ?? `${agent.artifactDir}/${item.id}.json`;
  const slug = read(root, item, 'writer')?.slug;
  if (slug) writeJsonAtomic(join(root, `${SEARCH_REFRESH_DIR}/${slug}.json`), { slug, itemId: item.id, status: 'skipped', reason: `Not changed: ${attempts} attempts failed the scheduler's checks (last: ${error.slice(0, 300)}).`, at: new Date().toISOString() });
  writeJsonAtomic(join(root, path), { skipped: `Not changed after ${attempts} failed attempts.` });
  return { path, declined: ['search title'], item: { ...item, artifacts: { ...item.artifacts, [agent.name]: path } } };
}
