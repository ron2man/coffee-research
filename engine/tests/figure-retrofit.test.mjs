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
import { planTick, tick } from '../scheduler/tick.mjs';
import { anchorProblems, insertFigure, MAX_OPEN_RETROFITS, retrofitRequests, splitPublished } from '../state/figure-retrofit.mjs';
import { figureMarkers } from '../state/figures.mjs';
import { autoFigurePullRequests } from '../publish/figure-prs.mjs';
import { validateRepo } from '../state/validate-repo.mjs';

const GAGGIA = 'gaggia-classic-no-pressure-pump-solenoid-or-blockage';
const allAgents = loadAgents();
const diagrammer = allAgents.filter((a) => a.name === 'diagrammer');
const figure = JSON.parse(readFileSync(join(repoRoot, 'engine/agents/diagrammer/fixtures/valid.json'), 'utf8')).artifact.figure;
const published = readFileSync(join(repoRoot, `content/published/${GAGGIA}.md`), 'utf8');
const ANCHOR = 'The test that tells you where to look';

function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'engine-retrofit-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const d of ['niches', 'knowledge']) cpSync(join(repoRoot, d), join(root, d), { recursive: true });
  return root;
}

/** A published guide (its file, claims file, draft and item). `body` overrides the guide's text. */
function publish(root, slug, { body = null } = {}) {
  const text = body ? published.replace(/(\n---\n\n)[\s\S]*$/, `$1${body}\n`).replace(GAGGIA, slug) : published.replace(GAGGIA, slug);
  mkdirSync(join(root, 'content/published'), { recursive: true });
  writeFileSync(join(root, `content/published/${slug}.md`), text);
  cpSync(join(repoRoot, `content/published/${GAGGIA}.claims.json`), join(root, `content/published/${slug}.claims.json`));
  writeJsonAtomic(join(root, `content/drafts/${slug}.json`), { slug });
  let item = newItem({ id: slug, niche: 'coffee', by: 'test' });
  for (const to of ['idea_approved', 'researched', 'briefed', 'drafted', 'passed', 'published']) item = transition(item, to, { by: 'test' });
  saveItem(root, { ...item, artifacts: { writer: `content/drafts/${slug}.json` } });
}

test('the anchor must start exactly one heading or paragraph before the sources section', () => {
  const { body } = splitPublished(published);
  assert.deepEqual(anchorProblems(body, ANCHOR), []);
  assert.deepEqual(anchorProblems(body, '**The wand flows but the group'), []);
  assert.match(anchorProblems(body, 'short').join(), /at least 8 characters/);
  assert.match(anchorProblems(body, 'Nothing in this guide starts like this').join(), /doesn't start any line/);
  assert.match(anchorProblems(body, '**The wand').join(), /starts 2 lines/);
  assert.match(anchorProblems(body, 'How this guide was put together').join(), /before the "How this guide was put together"/);
  assert.match(anchorProblems(`${body}\n{{figure x}}\n`, ANCHOR).join(), /already shows a figure/);
});

test('inserting a figure adds one line after the anchor block and sets updatedAt; nothing else changes', () => {
  const out = insertFigure(published, { anchor: ANCHOR, figureId: 'wand-test', date: '2026-12-24' });
  const before = splitPublished(published);
  const after = splitPublished(out);
  assert.deepEqual(figureMarkers(after.body), ['wand-test']);
  assert.equal(after.body.replace(/\n\{\{figure wand-test\}\}\n/, ''), before.body, 'only the figure line is added');
  assert.match(after.body, /## The test that tells you where to look\n\n\{\{figure wand-test\}\}\n\n/);
  assert.ok(after.front.includes('updatedAt: "2026-12-24"'));
  assert.deepEqual(after.front.filter((l) => !l.startsWith('updatedAt:')), before.front.filter((l) => !l.startsWith('updatedAt:')));
  // A paragraph anchor: the figure goes after the whole paragraph.
  const para = splitPublished(insertFigure(published, { anchor: '**The wand flows but the group', figureId: 'wand-test', date: '2026-12-24' })).body;
  assert.match(para, /the fault is further along\.\n\n\{\{figure wand-test\}\}\n\n\*\*The wand stays dry too/);
  assert.throws(() => insertFigure(out, { anchor: ANCHOR, figureId: 'again', date: '2026-12-24' }), /already shows a figure/);
});

test('published guides get a figure only on idle ticks, most impressions first, from their own claims file', async (t) => {
  const root = sandbox(t);
  publish(root, 'guide-a');
  publish(root, 'guide-b');
  publish(root, 'guide-has-one', { body: `${ANCHOR}\n\n{{figure upper-burr-parts}}\n` });
  // Search Console shows guide-b, so it goes first.
  writeJsonAtomic(join(root, 'data/reports/traffic/2026-12-20.json'), { schemaVersion: 1, date: '2026-12-20', searchConsole: { pages: [{ page: 'https://yourcoffeesetup.com/en-gb/guides/guide-b/', impressions: 9, clicks: 0, position: 12 }] } });
  const now = new Date('2026-12-22T10:00:00Z');

  // Not while other work can run: a briefed item's writer goes first.
  const busy = planTick({ agents: allAgents.filter((a) => ['diagrammer', 'writer'].includes(a.name)), items: [...loadItems(root).items, { ...newItem({ id: 'w', niche: 'coffee', by: 't' }), status: 'briefed' }], runs: [], now, loop: { assist: { diagrammer: [{ target: 'guide-b', idle: true, item: loadItems(root).items[0] }] } } });
  assert.equal(busy.chosen.agent.name, 'writer');
  assert.ok(busy.skipped.some((s) => /idle work/.test(s.reason)));
  // And not past the loop budget.
  const held = planTick({ agents: diagrammer, items: [], runs: [], now, loop: { budgetHeld: 'daily budget: 10 agent runs', assist: { diagrammer: [{ target: 'guide-b', idle: true, item: loadItems(root).items[0] }] } } });
  assert.equal(held.chosen, null);

  let input;
  const uncited = { ...figure, anchor: ANCHOR, key: [{ ...figure.key[0], claimIds: ['bambino-plus/us-cleaning-alert'] }, ...figure.key.slice(1)] };
  const bad = await tick({ root, now, agents: diagrammer, runner: fakeRunner({ diagrammer: (i) => { input = i; return { artifact: { figure: uncited } }; } }) });
  assert.equal(bad.itemIds[0], 'guide-b', 'most impressions first');
  assert.equal(input.retrofit, true);
  assert.equal(input.guide.slug, 'guide-b');
  assert.match(input.guide.body, /## The test that tells you where to look/);
  assert.ok(input.citableClaimIds.includes('gaggia-classic-e24/steam-vs-group-split'), 'citable: the guide\'s claims file');
  assert.match(bad.error, /not one the guide's research or brief cites/);

  const noAnchor = await tick({ root, now, agents: diagrammer, runner: fakeRunner({ diagrammer: () => ({ artifact: { figure } }) }) });
  assert.match(noAnchor.error, /needs `anchor`/);
  assert.equal(loadItems(root).items.find((i) => i.id === 'guide-b').status, 'published', 'never blocked');
});

test('a retrofit figure is written, queued for its own PR, and the guide is not asked again', async (t) => {
  const root = sandbox(t);
  publish(root, 'guide-a');
  publish(root, 'guide-b');
  const good = await tick({ root, agents: diagrammer, runner: fakeRunner({ diagrammer: () => ({ artifact: { figure: { ...figure, anchor: ANCHOR } } }) }) });
  assert.equal(good.error, undefined, good.error);
  assert.deepEqual(good.assist.built, [figure.id]);
  const [request] = retrofitRequests(root);
  assert.equal(request.slug, 'guide-a');
  assert.equal(request.status, 'queued');
  assert.equal(request.anchor, ANCHOR);
  assert.ok(readFileSync(join(root, `content/figures/${figure.id}.svg`), 'utf8').startsWith('<svg'));
  assert.doesNotMatch(readFileSync(join(root, 'content/published/guide-a.md'), 'utf8'), /\{\{figure/, 'main keeps the published file as it is');
  assert.deepEqual(validateRepo(root).errors.filter((e) => /diagrammer|figure/.test(e)), [], 'the record and figure validate');
  // A skip is recorded too, so the guide isn't asked again.
  const skip = await tick({ root, agents: diagrammer, runner: fakeRunner({ diagrammer: () => ({ artifact: { skipped: 'A purchase decision.' } }) }) });
  assert.equal(skip.itemIds[0], 'guide-b');
  const after = await tick({ root, agents: diagrammer, runner: fakeRunner({ diagrammer: () => { throw new Error('should not run'); } }) });
  assert.equal(after.ran, null);
});

test('no new retrofit while MAX_OPEN_RETROFITS figure PRs wait', async (t) => {
  const root = sandbox(t);
  publish(root, 'guide-a');
  for (let n = 0; n < MAX_OPEN_RETROFITS; n += 1) writeJsonAtomic(join(root, `data/figure-retrofits/other-${n}.json`), { slug: `other-${n}`, status: n ? 'open' : 'queued', figureId: 'x', anchor: ANCHOR });
  const result = await tick({ root, agents: diagrammer, runner: fakeRunner({ diagrammer: () => { throw new Error('should not run'); } }) });
  assert.equal(result.ran, null);
  writeJsonAtomic(join(root, 'data/figure-retrofits/other-0.json'), { slug: 'other-0', status: 'merged', figureId: 'x', anchor: ANCHOR });
  const now = await tick({ root, agents: diagrammer, runner: fakeRunner({ diagrammer: () => ({ artifact: { skipped: 'nothing to point at' } }) }) });
  assert.equal(now.ran, 'diagrammer');
});

test('figure PRs: queued opens a branch with the guide and the figure; it merges after the veto window unless held', (t) => {
  const root = sandbox(t);
  publish(root, 'guide-a');
  mkdirSync(join(root, 'content/figures'), { recursive: true });
  writeFileSync(join(root, `content/figures/${figure.id}.svg`), `${figure.svg}\n`);
  writeJsonAtomic(join(root, `content/figures/${figure.id}.json`), { id: figure.id, alt: figure.alt, caption: figure.caption, key: figure.key });
  writeJsonAtomic(join(root, 'data/figure-retrofits/guide-a.json'), { slug: 'guide-a', itemId: 'guide-a', figureId: figure.id, anchor: ANCHOR, status: 'queued', at: '2026-12-22T10:00:00Z' });
  let pushed;
  const calls = [];
  let state = { number: 7, url: 'https://github.com/o/r/pull/7', state: 'OPEN', labels: [], statusCheckRollup: [{ conclusion: 'SUCCESS' }], createdAt: '2026-12-22T10:00:00Z' };
  const gh = (_r, args) => {
    calls.push(args.slice(0, 2).join(' '));
    if (args[0] === 'auth') return { ok: true, out: '', err: '' };
    if (args[1] === 'create') return { ok: true, out: 'https://github.com/o/r/pull/7', err: '' };
    if (args[1] === 'view') return { ok: true, out: JSON.stringify(state), err: '' };
    if (args[1] === 'merge') return { ok: true, out: '', err: '' };
    return { ok: false, out: '', err: 'unexpected' };
  };
  const push = (_r, files, branch) => { pushed = { files, branch }; return 'abc123'; };
  const policy = { autoMerge: true, vetoHours: 24 };
  const opened = autoFigurePullRequests(root, { gh, push, policy, now: new Date('2026-12-22T10:05:00Z') });
  assert.deepEqual(opened.events, ['opened figure PR for guide-a']);
  assert.equal(pushed.branch, 'figure/guide-a');
  assert.deepEqual(Object.keys(pushed.files).sort(), ['content/figures/wand-flows-group-dry.json', 'content/figures/wand-flows-group-dry.svg', 'content/published/guide-a.md'].map((p) => p.replace('wand-flows-group-dry', figure.id)).sort());
  assert.deepEqual(figureMarkers(splitPublished(pushed.files['content/published/guide-a.md']).body), [figure.id]);
  assert.equal(retrofitRequests(root)[0].status, 'open');
  // Inside the veto window: nothing; held: nothing; after: merged with the date recorded.
  assert.deepEqual(autoFigurePullRequests(root, { gh, push, policy, now: new Date('2026-12-22T20:00:00Z') }).events, []);
  state = { ...state, labels: [{ name: 'hold' }] };
  autoFigurePullRequests(root, { gh, push, policy, now: new Date('2026-12-24T10:00:00Z') });
  assert.ok(!calls.includes('pr merge'), 'held');
  state = { ...state, labels: [] };
  const merged = autoFigurePullRequests(root, { gh, push, policy, now: new Date('2026-12-24T10:00:00Z') });
  assert.deepEqual(merged.events, ['merged figure for guide-a after the veto window']);
  const done = retrofitRequests(root)[0];
  assert.equal(done.status, 'merged');
  assert.equal(done.figureAddedAt, '2026-12-24');
  // A request whose guide changed under it fails cleanly instead of pushing.
  writeJsonAtomic(join(root, 'data/figure-retrofits/guide-a.json'), { ...done, status: 'queued', anchor: 'Nothing starts with this anchor text' });
  const failed = autoFigurePullRequests(root, { gh, push, policy, now: new Date('2026-12-24T11:00:00Z') });
  assert.match(failed.events[0], /failed/);
  assert.equal(retrofitRequests(root)[0].status, 'failed');
});
