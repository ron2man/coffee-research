// Search titles for published guides that Google already shows but few people click: the guide
// ranks on positions 4-20 for searches it answers (Search Console, data/reports/traffic/), and a
// search title (seoTitle) and description in the searchers' own words can earn the click. On an
// idle tick the retitler writes them from the guide's own content; a deterministic step sets only
// those two frontmatter lines, and the change reaches readers through its own pull request
// (engine/publish/figure-prs.mjs, `autoSearchPullRequests`). Requests: data/search-refresh/<slug>.json.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readJson } from './store.mjs';
import { splitPublished } from './figure-retrofit.mjs';
import { readerQueries } from '../report/traffic.mjs';

export const SEARCH_REFRESH_DIR = 'data/search-refresh';
/** At most this many search-title PRs wait for the veto window at once. */
export const MAX_OPEN_SEARCH_REFRESH = 5;
/** A guide qualifies with at least this many impressions on positions POSITION_MIN-POSITION_MAX. */
export const MIN_IMPRESSIONS = 5;
export const POSITION_MIN = 4;
export const POSITION_MAX = 20;
/** Days before the same guide may be retitled again (so the last change can be measured). */
export const REFRESH_AFTER_DAYS = 45;

export function searchRefreshRequests(root) {
  const dir = join(root, SEARCH_REFRESH_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((n) => n.endsWith('.json')).sort().map((n) => ({ path: `${SEARCH_REFRESH_DIR}/${n}`, ...readJson(join(dir, n)) }));
}

export const pendingSearchRefresh = (root) => searchRefreshRequests(root).filter((r) => ['queued', 'open'].includes(r.status));

/**
 * The searches each published guide is shown for, in striking distance: Map slug →
 * [{ query, market, impressions, clicks, position }], most impressions first.
 */
export function strikingQueries(root, niche, { now = new Date(), published = new Set() } = {}) {
  const out = new Map();
  for (const q of readerQueries(root, niche, { now, published, limit: 1000 })) {
    if (!q.guide || q.position < POSITION_MIN || q.position > POSITION_MAX) continue;
    out.set(q.guide, [...(out.get(q.guide) ?? []), { query: q.query, market: q.market, impressions: q.impressions, clicks: q.clicks, position: Math.round(q.position * 10) / 10 }]);
  }
  for (const list of out.values()) list.sort((a, b) => b.impressions - a.impressions);
  return out;
}

/** True when the guide had a request in the last REFRESH_AFTER_DAYS days (or one is waiting). */
export function recentlyRefreshed(requests, slug, now = new Date()) {
  return requests.some((r) => r.slug === slug && (['queued', 'open'].includes(r.status) || now.getTime() - Date.parse(r.at ?? 0) < REFRESH_AFTER_DAYS * 86_400_000));
}

const field = (front, name) => {
  const line = front.find((l) => l.startsWith(`${name}:`));
  if (!line) return null;
  const raw = line.slice(name.length + 1).trim();
  try { return JSON.parse(raw); } catch { return raw; }
};

/** A published guide's frontmatter fields the retitler needs, and its body. */
export function publishedFields(markdown) {
  const parts = splitPublished(markdown);
  if (!parts) return null;
  const f = (n) => field(parts.front, n);
  return { title: f('title'), seoTitle: f('seoTitle'), description: f('description'), productIds: f('productIds') ?? [], primaryQuery: f('primaryQuery'), relatedQueries: f('relatedQueries') ?? [], body: parts.body };
}

/**
 * The published file with `seoTitle` and `description` replaced (or `seoTitle` added after the
 * title). Nothing else changes, `updatedAt` included: the guide's content didn't change.
 */
export function setSearchFields(markdown, { seoTitle, description }) {
  const parts = splitPublished(markdown);
  if (!parts) throw new Error('not a published guide (no frontmatter)');
  let hasSeo = false;
  const front = parts.front.map((line) => {
    if (line.startsWith('seoTitle:')) { hasSeo = true; return `seoTitle: ${JSON.stringify(seoTitle)}`; }
    if (line.startsWith('description:')) return `description: ${JSON.stringify(description)}`;
    return line;
  });
  if (!hasSeo) front.splice(front.findIndex((l) => l.startsWith('title:')) + 1, 0, `seoTitle: ${JSON.stringify(seoTitle)}`);
  if (!front.some((l) => l.startsWith('description:'))) throw new Error('the guide has no description line');
  return `---\n${front.join('\n')}\n---\n\n${parts.body}`;
}
