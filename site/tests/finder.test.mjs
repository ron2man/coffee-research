import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { finderCoverage, fitsProfile, finderProblems, guideTags, loadFinder, questionVisible } from '../lib/finder.mjs';
import { loadSiteData, repoRoot, siteDir } from '../lib/site-data.mjs';

const finder = loadFinder(repoRoot);

// finder.js runs in the browser; load it with just enough of a page to reach window.YCSFinder.
const context = { window: {}, document: { readyState: 'complete', querySelectorAll: () => [], addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} } };
vm.runInNewContext(readFileSync(join(siteDir, 'public', 'assets', 'finder.js'), 'utf8'), context);
const browser = context.window.YCSFinder;

test('the finder and every guide\'s setup tags are valid', () => {
  const { posts } = loadSiteData({ mode: 'preview' });
  assert.deepEqual(finderProblems(finder, posts), []);
});

test('finder problems: what a broken question or tag looks like', () => {
  const broken = {
    questions: [
      { key: 'brew', text: 'What?', use: 'filter', options: [['espresso', 'E'], ['capsule', 'C']] },
      { key: 'model', text: 'Which?', use: 'sort', showIf: { brew: ['pods'], later: ['x'] }, options: [['a', 'A'], ['a', 'A again']] },
      { key: 'later', text: 'Later', use: 'none', options: [['x', 'X']] },
    ],
  };
  const problems = finderProblems(broken, [{ slug: 'g', setup: { brew: ['kettle'], mood: ['calm'] } }]).join('\n');
  assert.match(problems, /use must be filter, rank or none/);
  assert.match(problems, /showIf "pods" is not an option of "brew"/);
  assert.match(problems, /showIf uses "later", which is not an earlier question/);
  assert.match(problems, /duplicate option values/);
  assert.match(problems, /\(later\): needs at least 2 options/);
  assert.match(problems, /g: setup "brew" has "kettle", not an option of that question/);
  assert.match(problems, /g: setup uses "mood", which is not a finder question/);
});

test('guide tags: products tag the model question, and the model implies its earlier answer', () => {
  assert.deepEqual(guideTags({ productIds: ['barista-express', 'baratza-encore'] }, finder), { model: ['barista-express'], brew: ['espresso'] });
  assert.deepEqual(guideTags({ productIds: ['barista-pro'], setup: { symptom: ['fast-sour'] } }, finder), { symptom: ['fast-sour'], model: ['barista-pro'], brew: ['espresso'], goal: ['problem', 'looking'] }, 'a symptom implies the goal it is asked under (and "just looking" fits it)');
  assert.deepEqual(guideTags({ productIds: ['barista-pro'], setup: { brew: ['b2c'] } }, finder).brew, ['b2c'], 'a guide that says otherwise wins');
  assert.deepEqual(guideTags({ productIds: [] }, finder), {}, 'an untagged guide fits every setup');
});

test('options can name the products and guides that mean them', () => {
  assert.deepEqual(guideTags({ slug: 'x', productIds: ['bambino-plus'] }, finder).model, ['bambino'], 'Bambino Plus means the Bambino option');
  assert.deepEqual(guideTags({ slug: 'x', productIds: ['breville-oracle-jet', 'lelit-bianca'] }, finder).model, ['oracle', 'lelit']);
  const tags = guideTags({ slug: 'gaggia-classic-no-pressure-pump-solenoid-or-blockage', productIds: ['gaggia-classic-e24'] }, finder);
  assert.deepEqual(tags.symptom, ['no-water'], 'a guide named by an option gets that tag');
  assert.deepEqual(tags.goal, ['problem', 'looking'], 'and the answers it is asked under (and "just looking")');
  assert.deepEqual(guideTags({ slug: 'gaggia-classic-no-pressure-pump-solenoid-or-blockage', productIds: [], setup: { symptom: ['other'] } }, finder).symptom, ['other'], 'the guide\'s own setup still wins');
  const broken = { questions: [
    { key: 'brew', text: 'What?', use: 'filter', options: [['espresso', 'E', { products: ['a'] }], ['capsule', 'C', { guides: [] }], ['b2c', 'B', { colour: 'red' }]] },
  ] };
  const problems = finderProblems(broken).join('\n');
  assert.match(problems, /"products" needs tagFrom "productIds"/);
  assert.match(problems, /"guides" must be a non-empty list of ids/);
  assert.match(problems, /may only hold "products", "guides", "all" and "hub"/);
});

// Coverage is reported (npm run finder), never a failing test: a new guide must not turn its own
// publishing PR red because the finder hasn't been updated for it yet.
test('coverage lists guides no filter question places, and named guides that are not published', () => {
  const posts = [
    { slug: 'gaggia-classic-no-pressure-pump-solenoid-or-blockage', productIds: ['gaggia-classic-e24'] },
    { slug: 'new-guide', productIds: ['some-grinder'] },
  ];
  const cover = finderCoverage(finder, posts);
  assert.deepEqual(cover.untagged, ['new-guide']);
  assert.ok(cover.unknown.includes('barista-express-pro-clean-descale-routine'));
  assert.ok(!cover.unknown.includes('gaggia-classic-no-pressure-pump-solenoid-or-blockage'));
});

test('the reported case: a Barista Pro owner thinking of upgrading gets only upgrade guides for that machine', () => {
  const { posts } = loadSiteData({ mode: 'production' });
  const profile = { brew: 'espresso', model: 'barista-pro', beans: 'medium', drink: 'straight', goal: 'upgrade' };
  const fit = posts.filter((p) => fitsProfile(guideTags(p, finder), profile, finder));
  for (const p of fit) {
    const tags = guideTags(p, finder);
    assert.ok(!tags.goal || tags.goal.includes('upgrade'), `${p.slug} is not an upgrade guide`);
    assert.ok(!tags.model || tags.model.includes('barista-pro'), `${p.slug} is for another machine`);
  }
  assert.ok(!fit.some((p) => p.slug === 'mid-range-grinder-pricier-upgrade-worth-it'), 'a guide for separate-grinder owners is not for a built-in grinder');
});

test('an option marked all fits every guide the question tags, implied tags included', () => {
  const tags = guideTags({ slug: 'gaggia-classic-no-pressure-pump-solenoid-or-blockage', productIds: ['gaggia-classic-e24'] }, finder);
  assert.deepEqual(tags.goal, ['problem', 'looking']);
  assert.ok(fitsProfile(tags, { goal: 'looking' }, finder));
  assert.ok(!fitsProfile(tags, { goal: 'upgrade' }, finder));
  assert.match(finderProblems({ questions: [{ key: 'goal', text: 'Why?', use: 'filter', options: [['a', 'A', { all: false }], ['b', 'B', { all: true, guides: ['x'] }]] }] }).join('\n'), /"all" must be true and alone/);
});

test('the browser filters and asks exactly as the build expects, for every answer combination', () => {
  const { posts } = loadSiteData({ mode: 'preview' });
  const filters = finder.questions.filter((q) => q.use === 'filter');
  const filterKeys = filters.map((q) => q.key);
  // Every combination of filter answers, unanswered included.
  const combos = filters.reduce((all, q) => all.flatMap((c) => [c, ...q.options.map(([v]) => ({ ...c, [q.key]: v }))]), [{}]);
  for (const post of posts) {
    for (const answers of combos) {
      assert.equal(browser.fits(post.setupTags, answers, filterKeys), fitsProfile(post.setupTags, answers, finder), `${post.slug} ${JSON.stringify(answers)}`);
    }
  }
  for (const q of finder.questions) {
    const deps = Object.keys(q.showIf ?? {}).map((k) => finder.questions.find((x) => x.key === k));
    const depCombos = deps.reduce((all, d) => all.flatMap((c) => [c, ...d.options.map(([v]) => ({ ...c, [d.key]: v }))]), [{}]);
    for (const answers of depCombos) assert.equal(browser.visible(q, answers), questionVisible(q, answers), `${q.key} ${JSON.stringify(answers)}`);
  }
});

test('question order: branches, skips and the end', () => {
  const Q = finder.questions;
  const next = (answers, after, skipped = {}) => browser.nextFrom(Q, Q.findIndex((q) => q.key === after), answers, skipped);
  assert.equal(next({ brew: 'espresso' }, 'brew'), 'model');
  assert.equal(next({ brew: 'capsule' }, 'brew'), 'pods');
  assert.equal(next({ brew: 'espresso', model: 'barista-express' }, 'model'), 'beans', 'a built-in grinder: no grinder question');
  assert.equal(next({ brew: 'espresso', model: 'bambino' }, 'model'), 'grinder');
  assert.equal(next({}, 'brew', { brew: true }), 'drink', 'skipping the machine skips everything that depends on it');
  assert.equal(next({ brew: 'capsule', pods: 'nespresso-original', drink: 'milk', goal: 'problem' }, 'goal'), null, 'no symptom question for capsules: done');
  assert.equal(next({ brew: 'espresso', goal: 'problem' }, 'goal'), 'symptom');
});

test('ranking: a guide that matches more of the rank answers comes first', () => {
  const rank = finder.questions.filter((q) => q.use === 'rank').map((q) => q.key);
  const sour = { symptom: ['fast-sour'], goal: ['problem'] };
  const light = { symptom: ['maintenance-light'], goal: ['problem'] };
  assert.ok(browser.rankScore(sour, { goal: 'problem', symptom: 'fast-sour' }, rank) > browser.rankScore(light, { goal: 'problem', symptom: 'fast-sour' }, rank));
  assert.equal(browser.rankScore({}, { goal: 'problem' }, rank), 0);
});
