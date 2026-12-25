import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadAgents } from '../agents/registry.mjs';
import { newItem, transition } from '../state/machine.mjs';
import { repoRoot } from '../state/niche.mjs';
import { loadItems, saveItem, writeJsonAtomic } from '../state/store.mjs';
import { fakeRunner } from '../runner/index.mjs';
import { tick } from '../scheduler/tick.mjs';
import { splitPublished } from '../state/figure-retrofit.mjs';
import { MAX_OPEN_SEARCH_REFRESH, publishedFields, searchRefreshRequests, setSearchFields } from '../state/search-refresh.mjs';
import { autoSearchPullRequests } from '../publish/figure-prs.mjs';
import { validateRepo } from '../state/validate-repo.mjs';

const GAGGIA = 'gaggia-classic-no-pressure-pump-solenoid-or-blockage';
const retitler = loadAgents().filter((a) => a.name === 'retitler');
const published = readFileSync(join(repoRoot, `content/published/${GAGGIA}.md`), 'utf8');
const good = {
  seoTitle: '{{short:gaggia-classic-e24}} pump runs but no water? Check this first',
  description: 'Pump humming but little or no water from the group? Run one test, then the free fixes in order before you buy a pump.',
  queries: ['gaggia classic no water from group'],
  reason: 'Shown at position 9 for "gaggia classic no water from group" with no clicks; the guide answers it in its first test.',
};

function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'engine-search-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const d of ['niches', 'knowledge']) cpSync(join(repoRoot, d), join(root, d), { recursive: true });
  return root;
}

function publish(root, slug) {
  mkdirSync(join(root, 'content/published'), { recursive: true });
  writeFileSync(join(root, `content/published/${slug}.md`), published.replace(GAGGIA, slug));
  writeJsonAtomic(join(root, `content/drafts/${slug}.json`), { slug });
  let item = newItem({ id: slug, niche: 'coffee', by: 'test' });
  for (const to of ['idea_approved', 'researched', 'briefed', 'drafted', 'passed', 'published']) item = transition(item, to, { by: 'test' });
  saveItem(root, { ...item, artifacts: { writer: `content/drafts/${slug}.json` } });
}

/** A Search Console snapshot: rows of [query, slug, impressions, clicks, position]. */
function traffic(root, rows, date = new Date().toISOString().slice(0, 10)) {
  writeJsonAtomic(join(root, `data/reports/traffic/${date}.json`), { schemaVersion: 1, date, searchConsole: { rows: rows.map(([query, slug, impressions, clicks, position]) => ({ query, page: `https://yourcoffeesetup.com/en-us/guides/${slug}/`, impressions, clicks, position })) } });
}

test('only the search title and description change', () => {
  const out = setSearchFields(published, { seoTitle: 'New title', description: 'New description' });
  const before = splitPublished(published);
  const after = splitPublished(out);
  assert.equal(after.body, before.body);
  assert.equal(publishedFields(out).seoTitle, 'New title');
  assert.equal(publishedFields(out).description, 'New description');
  const changed = after.front.filter((l, i) => l !== before.front[i]);
  assert.ok(changed.every((l) => /^(seoTitle|description):/.test(l)), `changed: ${changed.join(' | ')}`);
});

test('a guide on positions 4-20 gets a new search title on an idle tick, queued for its own PR, and is left alone for a while', async (t) => {
  const root = sandbox(t);
  publish(root, 'guide-a');
  publish(root, 'guide-b');
  publish(root, 'guide-top');
  traffic(root, [
    ['gaggia classic no water from group', 'guide-a', 9, 0, 9.4],
    ['gaggia pump no water', 'guide-a', 3, 0, 14],
    ['gaggia classic solenoid', 'guide-b', 2, 0, 11],
    ['gaggia classic pressure', 'guide-top', 40, 10, 1.5],
  ]);
  let input;
  const run = await tick({ root, agents: retitler, runner: fakeRunner({ retitler: (i) => { input = i; return { artifact: good }; } }) });
  assert.equal(run.error, undefined, run.error);
  assert.equal(run.itemIds[0], 'guide-a', 'guide-b has too few impressions; guide-top already ranks first');
  assert.deepEqual(input.queries.map((q) => q.query), ['gaggia classic no water from group', 'gaggia pump no water']);
  assert.ok(input.guide.body.length > 100);
  const [request] = searchRefreshRequests(root);
  assert.equal(request.status, 'queued');
  assert.equal(request.seoTitle, good.seoTitle);
  assert.ok(request.before.description.length > 20);
  assert.equal(publishedFields(readFileSync(join(root, 'content/published/guide-a.md'), 'utf8')).seoTitle, publishedFields(published).seoTitle, 'main keeps the published file');
  assert.deepEqual(validateRepo(root).errors.filter((e) => /retitler|search/.test(e)), []);
  const again = await tick({ root, agents: retitler, runner: fakeRunner({ retitler: () => { throw new Error('should not run'); } }) });
  assert.equal(again.ran, null, 'not asked again while its PR waits');
  assert.equal(loadItems(root).items.find((i) => i.id === 'guide-a').status, 'published');
});

test('the scheduler rejects other products, market words, testing claims, long titles and made-up queries', async (t) => {
  // A fresh guide each time: two failed attempts would leave the guide's title as it is.
  const bad = async (artifact, pattern) => {
    const root = sandbox(t);
    publish(root, 'guide-a');
    traffic(root, [['gaggia classic no water from group', 'guide-a', 9, 0, 9.4]]);
    const r = await tick({ root, agents: retitler, runner: fakeRunner({ retitler: () => ({ artifact: { ...good, ...artifact } }) }) });
    assert.match(r.error ?? '', pattern);
  };
  await bad({ seoTitle: '{{product:barista-pro}} has no water? Check this first now' }, /isn't one of the guide's productIds/);
  await bad({ description: 'UK owners: pump humming but little or no water from the group? Run one test, then the free fixes in order.' }, /market/);
  await bad({ seoTitle: 'We tested the {{short:gaggia-classic-e24}} with no water from the group head today' }, /title|testing/);
  await bad({ queries: ['something nobody searched'] }, /isn't one of the queries given/);
});

test('no new search title while MAX_OPEN_SEARCH_REFRESH PRs wait', async (t) => {
  const root = sandbox(t);
  publish(root, 'guide-a');
  traffic(root, [['gaggia classic no water from group', 'guide-a', 9, 0, 9.4]]);
  for (let n = 0; n < MAX_OPEN_SEARCH_REFRESH; n += 1) writeJsonAtomic(join(root, `data/search-refresh/other-${n}.json`), { slug: `other-${n}`, status: 'open', at: new Date().toISOString() });
  const held = await tick({ root, agents: retitler, runner: fakeRunner({ retitler: () => { throw new Error('should not run'); } }) });
  assert.equal(held.ran, null);
});

test('search-title PRs: queued opens a branch with only the frontmatter change; merges after the veto window unless held', (t) => {
  const root = sandbox(t);
  publish(root, 'guide-a');
  writeJsonAtomic(join(root, 'data/search-refresh/guide-a.json'), { slug: 'guide-a', itemId: 'guide-a', seoTitle: good.seoTitle, description: good.description, before: { seoTitle: null, description: 'old' }, queries: [{ query: 'q', impressions: 9, clicks: 0, position: 9.4 }], status: 'queued', at: '2026-12-24T10:00:00Z' });
  let pushed;
  const calls = [];
  let state = { number: 9, url: 'https://github.com/o/r/pull/9', state: 'OPEN', labels: [], statusCheckRollup: [{ conclusion: 'SUCCESS' }], createdAt: '2026-12-24T10:00:00Z' };
  const gh = (_r, args) => {
    calls.push(args.slice(0, 2).join(' '));
    if (args[0] === 'auth') return { ok: true, out: '', err: '' };
    if (args[1] === 'create') return { ok: true, out: 'https://github.com/o/r/pull/9', err: '' };
    if (args[1] === 'view') return { ok: true, out: JSON.stringify(state), err: '' };
    if (args[1] === 'merge') return { ok: true, out: '', err: '' };
    return { ok: false, out: '', err: 'unexpected' };
  };
  const push = (_r, files, branch) => { pushed = { files, branch }; return 'abc'; };
  const policy = { autoMerge: true, vetoHours: 24 };
  assert.deepEqual(autoSearchPullRequests(root, { gh, push, policy, now: new Date('2026-12-24T10:05:00Z') }).events, ['opened search title PR for guide-a']);
  assert.equal(pushed.branch, 'search-title/guide-a');
  assert.deepEqual(Object.keys(pushed.files), ['content/published/guide-a.md']);
  assert.equal(publishedFields(pushed.files['content/published/guide-a.md']).seoTitle, good.seoTitle);
  state = { ...state, labels: [{ name: 'hold' }] };
  autoSearchPullRequests(root, { gh, push, policy, now: new Date('2026-12-26T10:00:00Z') });
  assert.ok(!calls.includes('pr merge'), 'held');
  state = { ...state, labels: [] };
  assert.deepEqual(autoSearchPullRequests(root, { gh, push, policy, now: new Date('2026-12-26T10:00:00Z') }).events, ['merged search title for guide-a after the veto window']);
  assert.equal(searchRefreshRequests(root)[0].searchTitleAddedAt, '2026-12-26');
});
