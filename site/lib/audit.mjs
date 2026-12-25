// A health check of the built site (site/dist): what a reader or a search engine would trip on.
// Run after a production build: `npm run site:audit` (the operator runs it weekly, docs/operator.md).
//   - internal links to pages that don't exist
//   - titles longer than TITLE_MAX characters (Google cuts them), and duplicate titles in one market
//   - descriptions missing, shorter than DESC_MIN or longer than DESC_MAX characters
//   - pages without an <h1>, images without alt text
//   - built pages missing from the sitemap (except the root market chooser, left out on purpose), and
//     sitemap pages that weren't built
//   - guides Google's latest index check didn't pass (data/reports/index/)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export const TITLE_MAX = 65;
export const DESC_MIN = 70;
export const DESC_MAX = 160;

const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

function htmlFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...htmlFiles(full));
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
}

/** { pages, problems: [{ kind, page, detail }] } for a built site. */
export function auditSite(dist, { siteUrl = '', indexReport = null, notInSitemap = ['/'] } = {}) {
  const pages = new Map();
  for (const file of htmlFiles(dist)) {
    const path = `/${relative(dist, file).replace(/\\/g, '/')}`.replace(/index\.html$/, '');
    pages.set(path, readFileSync(file, 'utf8'));
  }
  const problems = [];
  const add = (kind, page, detail) => problems.push({ kind, page, detail });
  const titlesByMarket = new Map();
  for (const [page, html] of pages) {
    if (page.endsWith('.html')) continue; // 404 and other error pages
    const title = unescape(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1]?.trim() ?? '');
    const desc = unescape(/<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? '');
    const noindex = /<meta name="robots" content="[^"]*noindex/.test(html);
    if (!title) add('title', page, 'no <title>');
    else if (title.length > TITLE_MAX) add('title', page, `${title.length} characters: ${title}`);
    if (!desc) add('description', page, 'no description');
    else if (desc.length < DESC_MIN || desc.length > DESC_MAX) add('description', page, `${desc.length} characters: ${desc}`);
    if (!/<h1[\s>]/.test(html)) add('h1', page, 'no <h1>');
    for (const img of html.match(/<img\b[^>]*>/g) ?? []) if (!/\balt=/.test(img)) add('alt', page, img.slice(0, 80));
    for (const [, href] of html.matchAll(/href="(\/[^"#?]*)/g)) {
      const last = href.split('/').pop();
      if (last.includes('.')) continue; // files
      if (!pages.has(href) && !pages.has(`${href.replace(/\/$/, '')}/`)) add('link', page, `links to ${href}, which isn't built`);
    }
    const market = page.split('/')[1] || 'root';
    if (title && !noindex) {
      const seen = titlesByMarket.get(market) ?? new Map();
      if (seen.has(title)) add('duplicate-title', page, `same title as ${seen.get(title)}`);
      else seen.set(title, page);
      titlesByMarket.set(market, seen);
    }
  }
  // Sitemap: every indexable page in it, nothing in it that isn't built.
  const sitemapFiles = existsSync(dist) ? readdirSync(dist).filter((f) => /^sitemap-\d+\.xml$/.test(f)) : [];
  if (sitemapFiles.length) {
    const listed = new Set(sitemapFiles.flatMap((f) => [...readFileSync(join(dist, f), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(siteUrl, '') || '/')));
    for (const url of listed) if (!pages.has(url)) add('sitemap', url, 'in the sitemap but not built');
    for (const [page, html] of pages) {
      if (page.endsWith('.html') || notInSitemap.includes(page) || /<meta name="robots" content="[^"]*noindex/.test(html)) continue;
      if (!listed.has(page)) add('sitemap', page, 'built but not in the sitemap');
    }
  }
  for (const p of indexReport?.pages ?? []) {
    if (p.verdict && p.verdict !== 'PASS') add('index', p.url.replace(siteUrl, ''), `Google: ${p.verdict}${p.coverage ? ` (${p.coverage})` : ''}`);
  }
  return { pages: pages.size, problems };
}

/** The newest weekly index check, or null. */
export function latestIndexReport(root) {
  const dir = join(root, 'data/reports/index');
  if (!existsSync(dir)) return null;
  const last = readdirSync(dir).filter((f) => f.endsWith('.json')).sort().pop();
  return last ? JSON.parse(readFileSync(join(dir, last), 'utf8')) : null;
}
