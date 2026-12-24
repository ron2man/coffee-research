import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSiteData } from '../lib/site-data.mjs';
import { HUB_MIN_OWN, hubSections, machineHubs } from '../lib/hubs.mjs';
import { hubPage, postPage } from '../lib/templates.mjs';

const finder = { questions: [{ key: 'model', text: 'Which?', use: 'filter', tagFrom: 'productIds', options: [
  ['a', 'Machine A', { products: ['a1', 'a2'], guides: ['shared-grinder'] }],
  ['b', 'Machine B', { products: ['b1'] }],
  ['other', 'Another'],
] }] };
const cards = new Map([['a1', { card: { category: 'machines' } }], ['b1', { card: { category: 'machines' } }]]);
const post = (slug, productIds, goal, title = 'A title') => ({ slug, productIds, title, description: '', setupTags: { goal: [goal, 'looking'] } });

test('a machine gets a page once three guides are about it; named guides join but do not count', () => {
  const posts = [
    post('a-fix', ['a1'], 'problem'),
    post('a2-fix', ['a2'], 'problem'),
    post('b-upgrade', ['b1', 'a1'], 'upgrade', 'Move up from {{product:a1}}'),
    post('shared-grinder', ['grinder'], 'upgrade'),
    post('b-only', ['b1'], 'better'),
    post('mentions-a-late', ['x', 'y', 'a1'], 'better'),
  ];
  const hubs = machineHubs({ finder, posts, cards });
  assert.deepEqual(hubs.map((h) => h.id), ['a'], 'B has too few guides of its own');
  const a = hubs[0];
  assert.equal(a.own, HUB_MIN_OWN);
  assert.deepEqual(a.guides.map((g) => g.slug), ['a-fix', 'a2-fix', 'b-upgrade', 'shared-grinder'], 'main product, title mention or named; a passing product mention is not enough');
  assert.equal(a.category, 'machines');
  assert.deepEqual(hubSections(a).map((s) => [s.goal, s.guides.length]), [['problem', 2], ['upgrade', 2]]);
});

test('the site builds machine pages, and guides link to them', () => {
  const data = loadSiteData({ mode: 'production' });
  const { site, markets, posts } = data;
  assert.ok(site.hubs.length >= 3, `machine pages: ${site.hubs.map((h) => h.id).join(', ')}`);
  for (const hub of site.hubs) {
    for (const m of markets) assert.ok(site.pages.has(`/${m.locale}/${hub.category}/${hub.id}/`));
    const html = hubPage({ site, market: markets[0], hub });
    assert.match(html, /fix it, upgrade it or keep it/);
    assert.doesNotMatch(html, /\{\{/, 'tokens resolved');
    assert.ok(hub.guides.every((g) => html.includes(`/guides/${g.slug}/`)), `${hub.id} lists all its guides`);
  }
  const hub = site.hubs[0];
  const html = postPage({ site, market: markets[0], post: hub.guides[0], offers: data.offers, now: data.now, posts });
  assert.ok(html.includes(`/${markets[0].locale}/${hub.category}/${hub.id}/`), 'the guide links its machine page');
});
