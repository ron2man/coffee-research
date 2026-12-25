import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { auditSite } from '../lib/audit.mjs';

const page = ({ title = 'A good page title | Site', desc = 'A description long enough to be useful in a search result, which is about this long.', body = '<h1>Hi</h1>' } = {}) =>
  `<!DOCTYPE html><html><head><title>${title}</title>${desc === null ? '' : `<meta name="description" content="${desc}">`}</head><body>${body}</body></html>`;

test('the audit finds broken links, long titles, weak descriptions, missing h1 and alt, sitemap gaps and index failures', (t) => {
  const dist = mkdtempSync(join(tmpdir(), 'audit-'));
  t.after(() => rmSync(dist, { recursive: true, force: true }));
  const write = (path, html) => { mkdirSync(join(dist, path), { recursive: true }); writeFileSync(join(dist, path, 'index.html'), html); };
  write('', page());
  write('en-us', page({ body: '<h1>Home</h1><a href="/en-us/guides/a/">ok</a><a href="/en-us/missing/">broken</a><img src="/x.png">' }));
  write('en-us/guides/a', page({ title: 'x'.repeat(80), desc: 'short' }));
  write('en-us/guides/b', page({ title: 'A good page title | Site', body: '<p>no heading</p>' }));
  writeFileSync(join(dist, 'sitemap-0.xml'), '<urlset><url><loc>https://s.example/en-us/</loc></url><url><loc>https://s.example/en-us/guides/a/</loc></url><url><loc>https://s.example/en-us/gone/</loc></url></urlset>');
  const report = { pages: [{ url: 'https://s.example/en-us/guides/a/', verdict: 'NEUTRAL', coverage: 'Crawled - currently not indexed' }] };
  const { pages, problems } = auditSite(dist, { siteUrl: 'https://s.example', indexReport: report });
  assert.equal(pages, 4);
  const kinds = (kind) => problems.filter((p) => p.kind === kind).map((p) => p.page);
  assert.deepEqual(kinds('link'), ['/en-us/']);
  assert.deepEqual(kinds('title'), ['/en-us/guides/a/']);
  assert.deepEqual(kinds('description'), ['/en-us/guides/a/']);
  assert.deepEqual(kinds('h1'), ['/en-us/guides/b/']);
  assert.deepEqual(kinds('alt'), ['/en-us/']);
  const dup = problems.filter((p) => p.kind === 'duplicate-title');
  assert.equal(dup.length, 1, 'the US home and guide b share a title in one market; the root page is another market');
  assert.deepEqual([dup[0].page, dup[0].detail.replace('same title as ', '')].sort(), ['/en-us/', '/en-us/guides/b/']);
  assert.deepEqual(kinds('sitemap').sort(), ['/en-us/gone/', '/en-us/guides/b/'], 'the root chooser is left out on purpose');
  assert.deepEqual(kinds('index'), ['/en-us/guides/a/']);
});
