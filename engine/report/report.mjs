// Reports for the weekly review (no AI). Two parts:
//  - A daily digest of the local run log (.backoffice/runs.jsonl and tick.log are gitignored and live
//    only on the scheduler's machine). The tick commits one file per finished UTC day to
//    data/reports/daily/<date>.json, so anyone with the repository can see runs, failures, ticks and
//    cost without that machine.
//  - The week: what moved through the pipeline (from the items' committed histories), what failed,
//    what it cost, focus changes, prompt proposals and demand sources, from the daily digests and
//    the committed state. `npm run report -- week` prints it; the weekly review reads it.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadItems, readJson, readRuns, writeJsonAtomic } from '../state/store.mjs';
import { listProposals } from '../feedback/store.mjs';
import { readFocus } from '../focus/focus.mjs';
import { TRAFFIC_DIR, readersSummary } from './traffic.mjs';
import { indexSummary } from './indexing.mjs';

export const DAILY_DIR = 'data/reports/daily';
const dayMs = 86_400_000;
const MAX_BACKFILL_DAYS = 14;
const day = (t) => new Date(t).toISOString().slice(0, 10);
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

function tickStarts(root) {
  const path = join(root, '.backoffice', 'tick.log');
  if (!existsSync(path)) return [];
  return [...readFileSync(path, 'utf8').matchAll(/^=== (\S+) tick ===$/gm)].map((m) => m[1]);
}

/** One day's digest from run events and tick starts. Pure. */
export function dailyDigest(date, runs, ticks = []) {
  const events = runs.filter((r) => day(r.timestamp) === date);
  // One agent run can log several events (one per idea created or item decided), each carrying
  // the run's usage. Events of one run share its run log, so each run is counted once.
  const byRun = new Map();
  for (const [index, r] of events.entries()) {
    if (!r.agent || r.runnerUnavailable) continue;
    const key = r.runLog ?? `#${index}`;
    byRun.set(key, [...(byRun.get(key) ?? []), r]);
  }
  const agents = {};
  for (const group of byRun.values()) {
    const r = group[0];
    const a = (agents[r.agent] ??= { runs: 0, failed: 0, minutes: 0, costUsd: 0 });
    a.runs += 1;
    if (group.some((e) => e.status === 'failed')) a.failed += 1;
    a.minutes = round(a.minutes + Math.max(...group.map((e) => e.durationMs ?? 0)) / 60_000, 1);
    a.costUsd = round(a.costUsd + (r.usage?.costUsd ?? 0));
    // Ended without a result (timed out): it used tokens but the CLI gave no price.
    if (r.usage?.partial) a.unpriced = (a.unpriced ?? 0) + 1;
  }
  return {
    schemaVersion: 1,
    date,
    ticks: ticks.filter((t) => t.startsWith(date)).length,
    agents,
    failures: events.filter((e) => e.status === 'failed').map((e) => ({ at: e.timestamp, workflow: e.workflow, agent: e.agent ?? null, itemId: e.itemId ?? null, error: String(e.error ?? '').slice(0, 300) })),
    runnerUnavailable: events.filter((e) => e.runnerUnavailable).length,
    transitions: events.filter((e) => e.to && e.from !== e.to).map((e) => ({ itemId: e.itemId, from: e.from ?? null, to: e.to, by: e.agent ?? e.workflow })),
    focus: events.filter((e) => e.workflow === 'focus-review').map((e) => ({ status: e.status, trigger: e.trigger ?? null, added: e.added ?? [], removed: e.removed ?? [], error: e.error ?? null })),
  };
}

/**
 * Write digests for finished days that have none yet (up to two weeks back, never before the first
 * logged event). Returns the paths written. Called by the tick.
 */
export function writeDailyDigests(root, { now = new Date() } = {}) {
  const runs = readRuns(root);
  if (!runs.length) return [];
  const ticks = tickStarts(root);
  const first = Date.parse(`${day(runs[0].timestamp)}T00:00:00Z`);
  const today = Date.parse(`${day(now)}T00:00:00Z`);
  const written = [];
  for (let t = Math.max(first, today - MAX_BACKFILL_DAYS * dayMs); t < today; t += dayMs) {
    const date = day(t);
    const path = `${DAILY_DIR}/${date}.json`;
    if (existsSync(join(root, path))) continue;
    writeJsonAtomic(join(root, path), dailyDigest(date, runs, ticks));
    written.push(path);
  }
  return written;
}

function readDir(root, dir) {
  const full = join(root, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full).filter((n) => n.endsWith('.json')).sort().map((n) => {
    try {
      return { name: n, data: readJson(join(full, n)) };
    } catch {
      return null;
    }
  }).filter(Boolean);
}

const inRange = (iso, from, to) => iso && iso >= from && iso < to;

/**
 * When a demand collection ran: its file name (`2026-12-20T06-06-28-230Z.json`), else `collectedAt`,
 * else noon on its `date`. Several collections run each day, so a date alone would drop the morning
 * ones on the window's last day.
 */
function collectedAt({ name, data }) {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})(?:-(\d{3}))?Z\.json$/.exec(name);
  if (m) return `${m[1]}T${m[2]}:${m[3]}:${m[4]}.${m[5] ?? '000'}Z`;
  return data.collectedAt ?? (data.date ? `${data.date}T12:00:00Z` : null);
}

/** The week ending at `to` (exclusive), from committed files only. */
export function weekReport(root, { to = new Date(), days = 7 } = {}) {
  const end = to.toISOString();
  const start = new Date(to.getTime() - days * dayMs).toISOString();
  const { items } = loadItems(root);

  // Pipeline: every status change in the window, from the items' own histories.
  const moves = items.flatMap((item) => item.history.filter((h) => inRange(h.at, start, end)).map((h) => ({ itemId: item.id, ...h })));
  // Distinct items: a guide that passed, was sent back and passed again counts once.
  const count = (to) => new Set(moves.filter((m) => m.to === to).map((m) => m.itemId)).size;
  const rejected = moves.filter((m) => m.to === 'rejected').map((m) => ({ itemId: m.itemId, from: m.from, by: m.by, reason: m.reason }));
  const revisions = moves.filter((m) => m.from === 'drafted' && m.to === 'briefed').map((m) => ({ itemId: m.itemId, by: m.by, reason: m.reason }));
  const stuck = items.filter((i) => ['needs_human', 'blocked'].includes(i.status)).map((i) => ({ itemId: i.id, status: i.status, since: i.updatedAt, reason: i.blockedReason ?? i.lastError ?? i.history.at(-1)?.reason ?? '' }));
  const queue = Object.fromEntries(['idea', 'idea_approved', 'researched', 'briefed', 'drafted', 'passed'].map((s) => [s, items.filter((i) => i.status === s).length]));

  // Runs, failures and cost: daily digests in the window.
  const digests = readDir(root, DAILY_DIR).map((f) => f.data).filter((d) => d.date >= day(start) && d.date < day(end));
  const agents = {};
  for (const d of digests) {
    for (const [name, a] of Object.entries(d.agents)) {
      const t = (agents[name] ??= { runs: 0, failed: 0, minutes: 0, costUsd: 0 });
      t.runs += a.runs; t.failed += a.failed; t.minutes = round(t.minutes + a.minutes, 1); t.costUsd = round(t.costUsd + a.costUsd);
      if (a.unpriced) t.unpriced = (t.unpriced ?? 0) + a.unpriced;
    }
  }
  const coveredDays = new Set(digests.map((d) => d.date));
  const missingDays = Array.from({ length: days }, (_, i) => day(Date.parse(start) + i * dayMs)).filter((d) => !coveredDays.has(d));

  // Demand collections in the window: which sources worked.
  const demand = readDir(root, 'data/demand').filter((f) => inRange(collectedAt(f), start, end));
  const sources = {};
  for (const { data } of demand) {
    for (const [name, s] of Object.entries(data.sources ?? {})) {
      const t = (sources[name] ??= { ok: 0, failed: 0, skipped: null, error: null });
      t.ok += s.ok ?? 0; t.failed += s.failed ?? 0;
      if (s.skipped) t.skipped = s.skipped;
      if (s.error) t.error = s.error;
    }
  }

  // Readers: the latest `days` traffic snapshots before the end (they lag about three days).
  const traffic = readDir(root, TRAFFIC_DIR).map((f) => f.data).filter((d) => d.date < day(end)).slice(-days);
  const focus = readFocus(root);
  const proposals = listProposals(root);
  return {
    from: start,
    to: end,
    output: {
      ideasCreated: count('idea'),
      ideasApproved: count('idea_approved'),
      researched: count('researched'),
      drafted: count('drafted'),
      passed: count('passed'),
      published: count('published'),
      rejected,
      revisions,
    },
    queue,
    stuck,
    runs: {
      digestDays: digests.length,
      missingDays,
      ticks: digests.reduce((n, d) => n + d.ticks, 0),
      daysWithoutTicks: digests.filter((d) => d.ticks === 0).map((d) => d.date),
      agents,
      costUsd: round(Object.values(agents).reduce((n, a) => n + a.costUsd, 0)),
      failures: digests.flatMap((d) => d.failures),
      runnerUnavailable: digests.reduce((n, d) => n + d.runnerUnavailable, 0),
    },
    focus: focus ? {
      active: focus.active.map((a) => a.productId),
      changes: (focus.history ?? []).filter((h) => inRange(h.at, start, end) && (h.added?.length || h.removed?.length))
        .map((h) => ({ at: h.at, trigger: h.trigger, added: h.added, removed: h.removed.map((r) => r.productId), undone: h.undone ?? null })),
    } : null,
    proposals: {
      opened: proposals.filter((p) => inRange(p.at, start, end)).map((p) => ({ id: p.id, agent: p.agent, status: p.status, summary: p.summary })),
      open: proposals.filter((p) => p.status === 'open').map((p) => p.id),
    },
    demand: { collections: demand.length, sources },
    readers: readersSummary(traffic),
    index: indexSummary(root),
  };
}

/** The report as Markdown for people. */
export function weekMarkdown(r) {
  const o = r.output;
  const lines = [
    `# Week ${r.from.slice(0, 10)} → ${r.to.slice(0, 10)}`,
    '',
    '## Output',
    `- Ideas: ${o.ideasCreated} created, ${o.ideasApproved} approved by the judge`,
    `- Guides: ${o.researched} researched, ${o.drafted} drafts, ${o.passed} passed the post judge, ${o.published} published`,
    `- Sent back for a rewrite: ${o.revisions.length}`,
    `- Rejected: ${o.rejected.length}`,
    ...o.rejected.map((x) => `  - ${x.itemId} (by ${x.by}, from ${x.from}): ${x.reason}`),
    `- Waiting now: ${Object.entries(r.queue).map(([s, n]) => `${s} ${n}`).join(', ')}`,
    '',
    '## Problems',
    ...(r.stuck.length ? r.stuck.map((s) => `- ${s.itemId} is ${s.status}: ${s.reason}`) : ['- Nothing waiting for a human.']),
    ...(r.runs.failures.length ? r.runs.failures.map((f) => `- ${f.at.slice(0, 16)} ${f.agent ?? f.workflow}${f.itemId ? ` on ${f.itemId}` : ''} failed: ${f.error}`) : ['- No failed runs.']),
    ...(r.runs.runnerUnavailable ? [`- The runner could not start ${r.runs.runnerUnavailable} times.`] : []),
    ...(r.runs.daysWithoutTicks.length ? [`- No tick at all on ${r.runs.daysWithoutTicks.join(', ')}.`] : []),
    ...(r.runs.missingDays.length ? [`- No run digest for ${r.runs.missingDays.join(', ')} (the scheduler's machine didn't commit one).`] : []),
    '',
    '## Runs and cost',
    `- ${r.runs.ticks} ticks; estimated cost $${r.runs.costUsd} at API prices (not the subscription bill)`,
    ...Object.entries(r.runs.agents).map(([name, a]) => `- ${name}: ${a.runs} runs, ${a.failed} failed, ${a.minutes} min, $${a.costUsd}${a.unpriced ? ` + ${a.unpriced} timed out without a price` : ''}`),
    '',
    '## Focus',
    ...(r.focus ? [`- Active: ${r.focus.active.join(', ')}`, ...r.focus.changes.map((c) => `- ${c.at.slice(0, 10)} ${c.trigger}: +${c.added.join(' +') || '-'} -${c.removed.join(' -') || '-'}${c.undone ? ' (undone)' : ''}`)] : ['- No focus state yet.']),
    '',
    '## Prompt proposals',
    ...(r.proposals.opened.length ? r.proposals.opened.map((p) => `- ${p.id} (${p.status}): ${p.summary}`) : ['- None opened this week.']),
    `- Open now: ${r.proposals.open.join(', ') || 'none'}`,
    '',
    '## Readers',
    ...readersMarkdown(r.readers),
    '',
    '## Google index',
    ...indexMarkdown(r.index),
    '',
    '## Demand sources',
    `- ${r.demand.collections} collections`,
    ...Object.entries(r.demand.sources).map(([name, s]) => `- ${name}: ${s.ok} ok, ${s.failed} failed${s.skipped ? `, skipped: ${s.skipped}` : ''}${s.error ? `, last error: ${s.error}` : ''}`),
    '',
  ];
  return lines.join('\n');
}

function readersMarkdown(r) {
  if (!r) return ['- No traffic snapshots yet (data/reports/traffic/: the scheduler writes one a day once GOOGLE_SERVICE_ACCOUNT_JSON is set; see docs/operations.md).'];
  const lines = [
    `- Days: ${r.days[0]} → ${r.days.at(-1)} (${r.days.length}; snapshots lag about three days)`,
    `- Page views ${r.views}; users ${r.users} (summed per day, so a returning reader counts each day)`,
    `- Sessions by channel: ${Object.entries(r.channels).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${n}`).join(', ') || 'none'}`,
    `- Google Search: ${r.search.impressions} impressions, ${r.search.clicks} clicks`,
    `- Events: ${Object.entries(r.events).filter(([n]) => !['page_view', 'session_start', 'first_visit', 'user_engagement', 'scroll'].includes(n)).map(([n, c]) => `${n} ${c}`).join(', ') || 'none of the site\'s own'}`,
  ];
  if (r.guides.length) {
    lines.push('- Guides (views, users, engaged sessions, seconds of engagement per view, search impressions, clicks):');
    for (const g of r.guides) lines.push(`  - ${g.slug}: ${g.views} views, ${g.users} users, ${g.engagedSessions} engaged, ${g.engagementSecondsPerView}s per view, ${g.impressions} impressions, ${g.clicks} clicks`);
  }
  if (r.queries.length) {
    lines.push('- Top search queries (impressions, clicks, average position):');
    for (const q of r.queries) lines.push(`  - "${q.query}": ${q.impressions}, ${q.clicks}, ${q.position ?? '-'}`);
  }
  for (const e of r.errors.slice(0, 5)) lines.push(`- Fetch problem: ${e}`);
  return lines;
}

function indexMarkdown(x) {
  if (!x) return ['- No index check yet (data/reports/index/: weekly, with the service account; npm run report -- index).'];
  const lines = [
    `- Checked ${x.date}: ${x.indexed} of ${x.pages} pages indexed`,
    `- By state: ${Object.entries(x.byCoverage).map(([state, n]) => `${state} ${n}`).join(', ')}`,
  ];
  for (const p of x.notIndexed.slice(0, 20)) lines.push(`  - ${p.url}: ${p.coverage}${p.lastCrawl ? `, last crawled ${p.lastCrawl.slice(0, 10)}` : ', never crawled'}${p.canonicalMismatch ? ', Google chose another canonical' : ''}`);
  if (Array.isArray(x.sitemaps)) for (const m of x.sitemaps) lines.push(`- Sitemap ${m.path}: last read ${m.lastDownloaded?.slice(0, 10) ?? 'never'}${m.errors ? `, ${m.errors} errors` : ''}${m.warnings ? `, ${m.warnings} warnings` : ''}${m.pending ? ', pending' : ''}`);
  else if (x.sitemaps?.error) lines.push(`- Sitemaps: ${x.sitemaps.error}`);
  return lines;
}
