// Readers: a daily snapshot of what GA4 and Search Console saw, committed so the weekly review
// (which runs without the scheduler's secrets) can read it. One file per day,
// data/reports/traffic/<date>.json, for the day `lagDays` ago: Search Console's numbers settle
// after two to three days, GA4's within one.
//
// niche.json reporting: { ga4Property: "<numeric id>", searchConsoleSite: "sc-domain:<domain>",
// lagDays?: 3 }. Needs GOOGLE_SERVICE_ACCOUNT_JSON (a service account with read access to both).
// A failed fetch is retried at most every six hours, and never fails the tick.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { writeJsonAtomic } from '../state/store.mjs';
import { SCOPES, accessToken, googleJson, serviceAccountKey } from './google.mjs';

export const TRAFFIC_DIR = 'data/reports/traffic';
const ATTEMPT = '.backoffice/traffic-attempt.json';
const dayMs = 86_400_000;
const RETRY_HOURS = 6;
const day = (t) => new Date(t).toISOString().slice(0, 10);
const num = (v) => Number(v ?? 0);
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/** GA4 Data API runReport rows as objects keyed by dimension and metric names. */
async function ga4Report(fetchImpl, token, property, date, dimensions, metrics, extra = {}) {
  const data = await googleJson(fetchImpl, token, `https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`, {
    method: 'POST',
    body: { dateRanges: [{ startDate: date, endDate: date }], dimensions: dimensions.map((name) => ({ name })), metrics: metrics.map((name) => ({ name })), limit: 250, ...extra },
  });
  return (data.rows ?? []).map((row) => ({
    ...Object.fromEntries(dimensions.map((name, i) => [name, row.dimensionValues?.[i]?.value ?? ''])),
    ...Object.fromEntries(metrics.map((name, i) => [name, num(row.metricValues?.[i]?.value)])),
  }));
}

/** One day's snapshot. Each source reports its own error, so one failing doesn't lose the other. */
export async function trafficSnapshot({ key, reporting, date, fetchImpl = fetch }) {
  const out = { schemaVersion: 1, date, ga4: null, searchConsole: null, errors: {} };
  if (reporting.ga4Property) {
    try {
      const token = await accessToken(key, { scopes: [SCOPES.analyticsRead], fetchImpl });
      const property = String(reporting.ga4Property).replace(/^properties\//, '');
      const [pages, channels, events] = await Promise.all([
        ga4Report(fetchImpl, token, property, date, ['pagePath'], ['screenPageViews', 'activeUsers', 'engagedSessions', 'userEngagementDuration']),
        ga4Report(fetchImpl, token, property, date, ['sessionDefaultChannelGroup'], ['sessions', 'activeUsers']),
        ga4Report(fetchImpl, token, property, date, ['eventName'], ['eventCount']),
      ]);
      out.ga4 = {
        pages: pages.map((p) => ({ path: p.pagePath, views: p.screenPageViews, users: p.activeUsers, engagedSessions: p.engagedSessions, engagementSeconds: round(p.userEngagementDuration, 0) })),
        channels: channels.map((c) => ({ channel: c.sessionDefaultChannelGroup, sessions: c.sessions, users: c.activeUsers })),
        events: Object.fromEntries(events.map((e) => [e.eventName, e.eventCount])),
      };
    } catch (error) {
      out.errors.ga4 = error.status === 403 ? `GA4 refused (${error.message}): the service account needs Viewer or higher on the property, and the Google Analytics Data API enabled in its project` : error.message;
    }
  }
  if (reporting.searchConsoleSite) {
    try {
      const token = await accessToken(key, { scopes: [SCOPES.searchConsoleRead], fetchImpl });
      const site = encodeURIComponent(reporting.searchConsoleSite);
      const query = (dimensions) => googleJson(fetchImpl, token, `https://www.googleapis.com/webmasters/v3/sites/${site}/searchAnalytics/query`, {
        method: 'POST',
        body: { startDate: date, endDate: date, dimensions, rowLimit: 500 },
      });
      // Google leaves rare (anonymized) queries out of any table grouped by query, but keeps them
      // in a table grouped by page. On a new site most clicks come from rare queries, so totals and
      // per-guide clicks come from `pages`; `rows` only names the queries Google shows.
      const [byPage, byQuery] = await Promise.all([query(['page']), query(['page', 'query'])]);
      out.searchConsole = {
        pages: (byPage.rows ?? []).map((r) => ({ page: r.keys[0], clicks: num(r.clicks), impressions: num(r.impressions), position: round(num(r.position), 1) })),
        rows: (byQuery.rows ?? []).map((r) => ({ page: r.keys[0], query: r.keys[1], clicks: num(r.clicks), impressions: num(r.impressions), position: round(num(r.position), 1) })),
      };
    } catch (error) {
      out.errors.searchConsole = error.status === 403 ? `Search Console refused (${error.message}): add the service account as a user of the property, and enable the Search Console API in its project` : error.message;
    }
  }
  if (!Object.keys(out.errors).length) delete out.errors;
  return out;
}

/** A snapshot written before Search Console totals by page were kept: fetch that day again. */
function beforePageTotals(path) {
  try {
    const sc = JSON.parse(readFileSync(path, 'utf8')).searchConsole;
    return Boolean(sc?.rows && !sc.pages);
  } catch {
    return false;
  }
}

/**
 * Called by the tick: write the snapshot for the day `lagDays` ago if it's missing (and the
 * previous missing days, up to `backfillDays`). A day saved before Search Console totals by page
 * were kept counts as missing. Returns the paths written. Does nothing without a key or
 * a reporting config.
 */
export async function writeTrafficSnapshots(root, niche, { now = new Date(), env = process.env, fetchImpl = fetch, backfillDays = 7, force = false } = {}) {
  const reporting = niche.reporting;
  const key = serviceAccountKey(env);
  if (!reporting || !key || (!reporting.ga4Property && !reporting.searchConsoleSite)) return [];
  const attemptPath = join(root, ATTEMPT);
  if (existsSync(attemptPath)) {
    try {
      const last = JSON.parse(readFileSync(attemptPath, 'utf8'));
      if (!force && last.failed && now.getTime() - Date.parse(last.at) < RETRY_HOURS * 3_600_000) return [];
    } catch { /* unreadable: try again */ }
  }
  const lag = reporting.lagDays ?? 3;
  const latest = Date.parse(`${day(now.getTime() - lag * dayMs)}T00:00:00Z`);
  const written = [];
  let failed = false;
  for (let t = latest - (backfillDays - 1) * dayMs; t <= latest; t += dayMs) {
    const date = day(t);
    const path = `${TRAFFIC_DIR}/${date}.json`;
    if (existsSync(join(root, path)) && !beforePageTotals(join(root, path))) continue;
    const snapshot = await trafficSnapshot({ key, reporting, date, fetchImpl });
    if (snapshot.errors && !snapshot.ga4 && !snapshot.searchConsole) {
      failed = true;
      writeJsonAtomic(attemptPath, { at: now.toISOString(), failed: true, errors: snapshot.errors });
      break;
    }
    writeJsonAtomic(join(root, path), snapshot);
    written.push(path);
  }
  if (!failed) writeJsonAtomic(attemptPath, { at: now.toISOString(), failed: false });
  return written;
}

const guideOf = (pathOrUrl) => String(pathOrUrl).replace(/^https?:\/\/[^/]+/, '').match(/^\/[a-z]{2}-[a-z]{2}\/guides\/([a-z0-9-]+)\/?$/)?.[1] ?? null;

/** The readers part of the weekly report, from the snapshots in the window. */
export function readersSummary(snapshots) {
  if (!snapshots.length) return null;
  const guides = {};
  const channels = {};
  const events = {};
  const queries = {};
  let views = 0;
  let users = 0;
  let clicks = 0;
  let impressions = 0;
  const errors = [];
  for (const s of snapshots) {
    if (s.errors) errors.push(...Object.entries(s.errors).map(([k, v]) => `${s.date} ${k}: ${v}`));
    for (const p of s.ga4?.pages ?? []) {
      views += p.views;
      users += p.users;
      const slug = guideOf(p.path);
      if (!slug) continue;
      const g = (guides[slug] ??= { views: 0, users: 0, engagedSessions: 0, engagementSeconds: 0, clicks: 0, impressions: 0 });
      g.views += p.views; g.users += p.users; g.engagedSessions += p.engagedSessions; g.engagementSeconds += p.engagementSeconds;
    }
    for (const c of s.ga4?.channels ?? []) channels[c.channel] = (channels[c.channel] ?? 0) + c.sessions;
    for (const [name, count] of Object.entries(s.ga4?.events ?? {})) events[name] = (events[name] ?? 0) + count;
    // Totals per page include rare queries Google hides from the query table; older snapshots have only rows.
    const pageTotals = s.searchConsole?.pages ?? s.searchConsole?.rows ?? [];
    for (const r of pageTotals) {
      clicks += r.clicks;
      impressions += r.impressions;
      const slug = guideOf(r.page);
      if (slug) {
        const g = (guides[slug] ??= { views: 0, users: 0, engagedSessions: 0, engagementSeconds: 0, clicks: 0, impressions: 0 });
        g.clicks += r.clicks; g.impressions += r.impressions;
      }
    }
    for (const r of s.searchConsole?.rows ?? []) {
      const q = (queries[r.query] ??= { clicks: 0, impressions: 0, positionSum: 0, n: 0 });
      q.clicks += r.clicks; q.impressions += r.impressions; q.positionSum += r.position * r.impressions; q.n += r.impressions;
    }
  }
  return {
    days: snapshots.map((s) => s.date),
    views,
    users,
    channels,
    events,
    search: { clicks, impressions },
    guides: Object.entries(guides).map(([slug, g]) => ({ slug, ...g, engagementSecondsPerView: g.views ? Math.round(g.engagementSeconds / g.views) : 0 })).sort((a, b) => b.views - a.views || b.impressions - a.impressions),
    queries: Object.entries(queries).map(([query, q]) => ({ query, clicks: q.clicks, impressions: q.impressions, position: q.n ? round(q.positionSum / q.n, 1) : null })).sort((a, b) => b.impressions - a.impressions).slice(0, 15),
    errors,
  };
}

// Our readers' own Google searches, for the idea agent: the queries that showed the site in the
// last `days` days of snapshots, without AI. A query whose best position is past
// `noGuidePosition`, or that showed a page that isn't a published guide, is marked `noGuide`: the
// site doesn't answer it yet. It is demand, not a poster; the agent's counting rules don't change.
export const READER_QUERIES = { days: 28, limit: 40, noGuidePosition: 20 };
const OPERATOR = /(^|\s)-?(site|inurl|intitle|intext|allintitle|allinurl|related|cache|filetype):/i;

/**
 * readerQueries(root, niche, { now, published }): [{ query, market, impressions, clicks, position,
 * bestPosition, guide, page, noGuide }], most impressions first. `published` is the set of
 * published guide slugs. No snapshots, or unreadable ones, give an empty list.
 */
export function readerQueries(root, niche, { now = new Date(), published = new Set(), days = READER_QUERIES.days, limit = READER_QUERIES.limit, noGuidePosition = READER_QUERIES.noGuidePosition } = {}) {
  const dir = join(root, TRAFFIC_DIR);
  if (!existsSync(dir)) return [];
  const from = day(new Date(now).getTime() - days * dayMs);
  const to = day(now);
  const byLocale = new Map((niche?.markets ?? []).map((m) => [String(m.locale ?? '').toLowerCase(), m.id]));
  const marketOf = (page) => byLocale.get(String(page).replace(/^https?:\/\/[^/]+/, '').match(/^\/([a-z]{2}-[a-z]{2})\//)?.[1]) ?? null;
  const agg = new Map();
  for (const name of readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort()) {
    const date = name.slice(0, 10);
    if (date < from || date > to) continue;
    let snapshot;
    try { snapshot = JSON.parse(readFileSync(join(dir, name), 'utf8')); } catch { continue; }
    for (const r of snapshot?.searchConsole?.rows ?? []) {
      // Search-operator queries (site:, inurl:, ...) come from tools, not readers.
      if (!r?.query || OPERATOR.test(r.query)) continue;
      const market = marketOf(r.page);
      const key = `${r.query}\u0000${market ?? ''}`;
      const q = agg.get(key) ?? { query: r.query, market, impressions: 0, clicks: 0, positionSum: 0, bestPosition: null, pages: new Map() };
      const impressions = num(r.impressions);
      q.impressions += impressions;
      q.clicks += num(r.clicks);
      q.positionSum += num(r.position) * impressions;
      if (q.bestPosition === null || num(r.position) < q.bestPosition) q.bestPosition = num(r.position);
      q.pages.set(r.page, (q.pages.get(r.page) ?? 0) + impressions);
      agg.set(key, q);
    }
  }
  return [...agg.values()].map((q) => {
    const page = [...q.pages.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    const slug = page ? guideOf(page) : null;
    const guide = slug && published.has(slug) ? slug : null;
    return {
      query: q.query,
      market: q.market,
      impressions: q.impressions,
      clicks: q.clicks,
      position: q.impressions ? round(q.positionSum / q.impressions, 1) : null,
      bestPosition: q.bestPosition,
      guide,
      page: page ? page.replace(/^https?:\/\/[^/]+/, '') : null,
      noGuide: !guide || q.bestPosition === null || q.bestPosition > noGuidePosition,
    };
  }).sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks || a.query.localeCompare(b.query)).slice(0, limit);
}

/**
 * guideImpressions(root, { now, days }): Map slug → Google Search impressions over the last `days`
 * days of snapshots, summed across markets (Search Console totals by page, else query rows).
 * No snapshots, or unreadable ones, give an empty map.
 */
export function guideImpressions(root, { now = new Date(), days = READER_QUERIES.days } = {}) {
  const out = new Map();
  const dir = join(root, TRAFFIC_DIR);
  if (!existsSync(dir)) return out;
  const from = day(new Date(now).getTime() - days * dayMs);
  const to = day(now);
  for (const name of readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort()) {
    const date = name.slice(0, 10);
    if (date < from || date > to) continue;
    let snapshot;
    try { snapshot = JSON.parse(readFileSync(join(dir, name), 'utf8')); } catch { continue; }
    const sc = snapshot?.searchConsole ?? {};
    const rows = Array.isArray(sc.pages) && sc.pages.length ? sc.pages : (sc.rows ?? []);
    for (const r of rows) {
      const slug = r?.page ? guideOf(r.page) : null;
      if (slug) out.set(slug, (out.get(slug) ?? 0) + num(r.impressions));
    }
  }
  return out;
}
