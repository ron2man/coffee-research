import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { indexSummary, urlsToInspect, writeIndexSnapshot } from '../report/indexing.mjs';
import { weekMarkdown, weekReport } from '../report/report.mjs';

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const env = { GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify({ client_email: 'bot@p.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) }) };
const niche = {
  markets: [{ id: 'US', locale: 'en-us', status: 'primary' }, { id: 'GB', locale: 'en-gb', status: 'secondary' }, { id: 'AU', locale: 'en-au', status: 'paused' }],
  reporting: { siteUrl: 'https://example.com', searchConsoleSite: 'sc-domain:example.com', guidePath: '/{locale}/guides/{slug}/', homePath: '/{locale}/' },
};

function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'index-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'content', 'published'), { recursive: true });
  writeFileSync(join(root, 'content', 'published', 'a-guide.md'), '---\ntitle: "A"\n---\n');
  return root;
}

function fakeGoogle({ refuse = false } = {}) {
  const inspected = [];
  const fetchImpl = async (url, options = {}) => {
    if (url.includes('oauth2')) return { ok: true, json: async () => ({ access_token: 't' }) };
    if (url.includes('urlInspection')) {
      if (refuse) return { ok: false, status: 403, json: async () => ({ error: { message: 'no permission' } }) };
      const { inspectionUrl, siteUrl } = JSON.parse(options.body);
      inspected.push([inspectionUrl, siteUrl]);
      const indexed = inspectionUrl.includes('/en-us/guides/');
      return { ok: true, json: async () => ({ inspectionResult: { indexStatusResult: indexed
        ? { verdict: 'PASS', coverageState: 'Submitted and indexed', lastCrawlTime: '2026-11-27T10:00:00Z', googleCanonical: inspectionUrl, userCanonical: inspectionUrl }
        : { verdict: 'NEUTRAL', coverageState: 'Discovered - currently not indexed' } } }) };
    }
    if (url.includes('/sitemaps')) return { ok: true, json: async () => ({ sitemap: [{ path: 'https://example.com/sitemap-index.xml', lastDownloaded: '2026-11-28T03:00:00Z', errors: '0', warnings: '0' }] }) };
    return { ok: false, status: 404, json: async () => ({}) };
  };
  return { inspected, fetchImpl };
}

test('every published guide in every active market, then the homes', (t) => {
  const urls = urlsToInspect(sandbox(t), niche).map((u) => u.url);
  assert.deepEqual(urls, ['https://example.com/en-us/guides/a-guide/', 'https://example.com/en-gb/guides/a-guide/', 'https://example.com/en-us/', 'https://example.com/en-gb/']);
});

test('weekly: inspects, records why a page is not indexed, reads the sitemaps, and waits a week', async (t) => {
  const root = sandbox(t);
  const g = fakeGoogle();
  const now = new Date('2026-11-29T10:00:00Z');
  assert.deepEqual(await writeIndexSnapshot(root, niche, { now, env: {}, fetchImpl: g.fetchImpl }), [], 'no key: nothing');
  assert.deepEqual(await writeIndexSnapshot(root, niche, { now, env, fetchImpl: g.fetchImpl }), ['data/reports/index/2026-11-29.json']);
  assert.equal(g.inspected.length, 4);
  assert.equal(g.inspected[0][1], 'sc-domain:example.com');
  assert.deepEqual(await writeIndexSnapshot(root, niche, { now: new Date('2026-12-03T10:00:00Z'), env, fetchImpl: g.fetchImpl }), [], 'not a week yet');
  const x = indexSummary(root);
  assert.equal(x.indexed, 1);
  assert.equal(x.byCoverage['Discovered - currently not indexed'], 3);
  assert.equal(x.sitemaps[0].lastDownloaded, '2026-11-28T03:00:00Z');
  const md = weekMarkdown(weekReport(root, { to: new Date('2026-11-30T00:00:00Z') }));
  assert.match(md, /## Google index\n- Checked 2026-11-29: 1 of 4 pages indexed/);
  assert.match(md, /en-gb\/guides\/a-guide\/: Discovered - currently not indexed, never crawled/);
  assert.match(md, /Sitemap https:\/\/example\.com\/sitemap-index\.xml: last read 2026-11-28/);
});

test('no access: one refused call stops the run with the reason, and nothing is written', async (t) => {
  const root = sandbox(t);
  await assert.rejects(writeIndexSnapshot(root, niche, { env, fetchImpl: fakeGoogle({ refuse: true }).fetchImpl }), /Search Console refused/);
  assert.equal(indexSummary(root), null);
});

test('after a publish the sitemap is resubmitted; a read-only service account gets a clear message', async () => {
  const { submitSitemap } = await import('../report/indexing.mjs');
  const withSitemap = { ...niche, reporting: { ...niche.reporting, sitemapPath: '/sitemap-index.xml' } };
  const calls = [];
  const fetchFor = (status) => async (url, options = {}) => {
    if (url.includes('oauth2')) return { ok: true, json: async () => ({ access_token: 't' }) };
    calls.push([options.method, url]);
    return status === 204 ? { ok: true, status, json: async () => { throw new Error('empty'); } } : { ok: false, status, json: async () => ({ error: { message: 'User does not have sufficient permission' } }) };
  };
  assert.deepEqual(await submitSitemap(withSitemap, { env, fetchImpl: fetchFor(204) }), { submitted: 'https://example.com/sitemap-index.xml' });
  assert.deepEqual(calls[0], ['PUT', 'https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Aexample.com/sitemaps/https%3A%2F%2Fexample.com%2Fsitemap-index.xml']);
  await assert.rejects(submitSitemap(withSitemap, { env, fetchImpl: fetchFor(403) }), /Full user/);
  assert.ok((await submitSitemap(niche, { env, fetchImpl: fetchFor(204) })).skipped, 'no sitemapPath: nothing to submit');
});
