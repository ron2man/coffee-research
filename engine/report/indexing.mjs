// Is Google indexing the guides? Once a week (and on demand) the tick asks Search Console's URL
// Inspection API about every published guide in every market, plus the market homes, and reads
// the sitemaps Search Console knows. The answer is committed (data/reports/index/<date>.json) and
// the weekly report shows it: indexed, or why not ("Discovered – currently not indexed", a
// canonical Google chose elsewhere, robots, a fetch error).
//
// niche.json reporting: siteUrl, searchConsoleSite, and the page paths (`guidePath`, `homePath`,
// with {locale} and {slug}). Quota is 2,000 inspections a day per property; a site this size uses
// a few dozen a week.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readJson, writeJsonAtomic } from '../state/store.mjs';
import { SCOPES, accessToken, googleJson, serviceAccountKey } from './google.mjs';

export const INDEX_DIR = 'data/reports/index';
const dayMs = 86_400_000;
const MAX_URLS = 200;

/** The URLs to inspect: every published guide in every market, then the market homes. */
export function urlsToInspect(root, niche) {
  const r = niche.reporting ?? {};
  if (!r.siteUrl) return [];
  const locales = niche.markets.filter((m) => m.status !== 'paused' && m.locale).map((m) => m.locale);
  const dir = join(root, 'content', 'published');
  const slugs = existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.md')).map((n) => n.slice(0, -3)).sort() : [];
  const base = r.siteUrl.replace(/\/$/, '');
  const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, k) => values[k]);
  const guides = slugs.flatMap((slug) => locales.map((locale) => ({ url: base + fill(r.guidePath ?? '/{locale}/{slug}/', { locale, slug }), slug, locale })));
  const homes = r.homePath ? locales.map((locale) => ({ url: base + fill(r.homePath, { locale }), slug: null, locale })) : [];
  return [...guides, ...homes].slice(0, MAX_URLS);
}

/** Inspect the URLs and read the sitemaps. Never throws for one URL: its error is recorded. */
export async function indexSnapshot({ key, niche, urls, fetchImpl = fetch, now = new Date() }) {
  const site = niche.reporting.searchConsoleSite;
  const token = await accessToken(key, { scopes: [SCOPES.searchConsoleRead], fetchImpl });
  const pages = [];
  for (const page of urls) {
    try {
      const data = await googleJson(fetchImpl, token, 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', { method: 'POST', body: { inspectionUrl: page.url, siteUrl: site } });
      const s = data.inspectionResult?.indexStatusResult ?? {};
      pages.push({
        ...page,
        verdict: s.verdict ?? null,
        coverage: s.coverageState ?? null,
        indexing: s.indexingState ?? null,
        fetch: s.pageFetchState ?? null,
        robots: s.robotsTxtState ?? null,
        lastCrawl: s.lastCrawlTime ?? null,
        googleCanonical: s.googleCanonical ?? null,
        ...(s.googleCanonical && s.userCanonical && s.googleCanonical !== s.userCanonical ? { canonicalMismatch: true } : {}),
      });
    } catch (error) {
      pages.push({ ...page, error: error.status === 403 ? `Search Console refused (${error.message})` : error.message });
      if (error.status === 403 || error.status === 429) break; // no access or quota: the rest would fail the same way
    }
  }
  let sitemaps = null;
  try {
    const data = await googleJson(fetchImpl, token, `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/sitemaps`);
    sitemaps = (data.sitemap ?? []).map((m) => ({ path: m.path, lastSubmitted: m.lastSubmitted ?? null, lastDownloaded: m.lastDownloaded ?? null, pending: Boolean(m.isPending), errors: Number(m.errors ?? 0), warnings: Number(m.warnings ?? 0) }));
  } catch (error) {
    sitemaps = { error: error.message };
  }
  return { schemaVersion: 1, date: now.toISOString().slice(0, 10), pages, sitemaps };
}

const latestFile = (root) => {
  const dir = join(root, INDEX_DIR);
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir).filter((n) => n.endsWith('.json')).sort();
  return files.length ? files.at(-1) : null;
};

/** Called by the tick: a snapshot when the last is a week old (or there's none, or `force`). */
export async function writeIndexSnapshot(root, niche, { now = new Date(), env = process.env, fetchImpl = fetch, force = false, everyDays = 7 } = {}) {
  const key = serviceAccountKey(env);
  if (!key || !niche.reporting?.searchConsoleSite) return [];
  const latest = latestFile(root);
  if (!force && latest && now.getTime() - Date.parse(`${latest.slice(0, 10)}T00:00:00Z`) < everyDays * dayMs) return [];
  const urls = urlsToInspect(root, niche);
  if (!urls.length) return [];
  const snapshot = await indexSnapshot({ key, niche, urls, fetchImpl, now });
  if (snapshot.pages.every((p) => p.error)) throw new Error(`index status: ${snapshot.pages[0]?.error ?? 'no pages'}`);
  const path = `${INDEX_DIR}/${snapshot.date}.json`;
  writeJsonAtomic(join(root, path), snapshot);
  return [path];
}

/** The latest snapshot as a summary for the weekly report, or null. */
export function indexSummary(root) {
  const latest = latestFile(root);
  if (!latest) return null;
  const s = readJson(join(root, INDEX_DIR, latest));
  const indexed = s.pages.filter((p) => p.verdict === 'PASS');
  const byCoverage = {};
  for (const p of s.pages) byCoverage[p.coverage ?? p.error ?? 'unknown'] = (byCoverage[p.coverage ?? p.error ?? 'unknown'] ?? 0) + 1;
  return {
    date: s.date,
    pages: s.pages.length,
    indexed: indexed.length,
    byCoverage,
    notIndexed: s.pages.filter((p) => p.verdict !== 'PASS').map((p) => ({ url: p.url, coverage: p.coverage ?? p.error ?? 'unknown', lastCrawl: p.lastCrawl, canonicalMismatch: Boolean(p.canonicalMismatch) })),
    sitemaps: s.sitemaps,
  };
}

/**
 * Tell Search Console the sitemap changed (a guide was just published), so Google reads it soon
 * instead of on its own schedule. Needs the service account as a Full user on the property (the
 * read-only reports work with Restricted). Returns { submitted } or { skipped }; throws on refusal.
 */
export async function submitSitemap(niche, { env = process.env, fetchImpl = fetch } = {}) {
  const r = niche.reporting ?? {};
  const key = serviceAccountKey(env);
  if (!key || !r.searchConsoleSite || !r.siteUrl || !r.sitemapPath) return { skipped: 'no service account key, Search Console site or sitemapPath' };
  const sitemap = r.siteUrl.replace(/\/$/, '') + r.sitemapPath;
  const token = await accessToken(key, { scopes: [SCOPES.searchConsoleWrite], fetchImpl });
  try {
    await googleJson(fetchImpl, token, `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(r.searchConsoleSite)}/sitemaps/${encodeURIComponent(sitemap)}`, { method: 'PUT' });
  } catch (error) {
    if (error.status === 403) throw new Error(`Search Console refused the sitemap submission: make the service account a Full user on ${r.searchConsoleSite} (${error.message})`);
    throw error;
  }
  return { submitted: sitemap };
}
