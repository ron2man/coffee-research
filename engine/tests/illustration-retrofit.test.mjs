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
import { hasOwnImage, illustrationRetrofitRequests, MAX_OPEN_ILLUSTRATION_RETROFITS, setIllustration } from '../state/illustration-retrofit.mjs';
import { autoIllustrationPullRequests } from '../publish/figure-prs.mjs';
import { validateRepo } from '../state/validate-repo.mjs';

const GAGGIA = 'gaggia-classic-no-pressure-pump-solenoid-or-blockage';
const illustrator = loadAgents().filter((a) => a.name === 'illustrator');
const fixture = JSON.parse(readFileSync(join(repoRoot, 'engine/agents/illustrator/fixtures/valid.json'), 'utf8')).artifact.drawing;
const drawing = { ...fixture, id: 'retrofit-test-drawing' };
// The Gaggia guide without its own `image` line: what the older guides look like.
const published = readFileSync(join(repoRoot, `content/published/${GAGGIA}.md`), 'utf8').replace(/^image:.*\n/m, '');

function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'engine-drawing-retrofit-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const d of ['niches', 'knowledge']) cpSync(join(repoRoot, d), join(root, d), { recursive: true });
  return root;
}

/** A published guide (its file, draft and item); `image` gives it a drawing of its own. */
function publish(root, slug, { image = null } = {}) {
  let text = published.replace(GAGGIA, slug);
  if (image) text = text.replace(/\nclaimsFile:/, `\nimage: {"illustration":"${image}"}\nclaimsFile:`);
  mkdirSync(join(root, 'content/published'), { recursive: true });
  writeFileSync(join(root, `content/published/${slug}.md`), text);
  writeJsonAtomic(join(root, `content/drafts/${slug}.json`), { slug });
  let item = newItem({ id: slug, niche: 'coffee', by: 'test' });
  for (const to of ['idea_approved', 'researched', 'briefed', 'drafted', 'passed', 'published']) item = transition(item, to, { by: 'test' });
  saveItem(root, { ...item, artifacts: { writer: `content/drafts/${slug}.json` } });
}

test('setting a drawing changes only image and updatedAt', () => {
  assert.equal(hasOwnImage(published), false);
  const out = setIllustration(published, { illustrationId: 'new-one', date: '2026-12-24' });
  assert.equal(hasOwnImage(out), true);
  const before = splitPublished(published);
  const after = splitPublished(out);
  assert.equal(after.body, before.body, 'the words are unchanged');
  assert.ok(after.front.includes('image: {"illustration":"new-one"}'));
  assert.ok(after.front.includes('updatedAt: "2026-12-24"'));
  assert.deepEqual(after.front.filter((l) => !/^(updatedAt|image):/.test(l)), before.front.filter((l) => !l.startsWith('updatedAt:')));
  assert.throws(() => setIllustration(out, { illustrationId: 'again', date: '2026-12-24' }), /already has its own image/);
});

test('a published guide without its own drawing gets one on an idle tick, queued for its own PR, and is not asked again', async (t) => {
  const root = sandbox(t);
  publish(root, 'guide-a');
  publish(root, 'guide-b');
  publish(root, 'guide-has-one', { image: 'filter-baskets' });
  let input;
  const good = await tick({ root, agents: illustrator, runner: fakeRunner({ illustrator: (i) => { input = i; return { artifact: { drawing } }; } }) });
  assert.equal(good.error, undefined, good.error);
  assert.equal(good.itemIds[0], 'guide-a');
  assert.equal(input.retrofit, true);
  assert.equal(input.guide.slug, 'guide-a');
  assert.ok(input.guide.title.length > 10, 'title from the published frontmatter');
  assert.match(input.guide.body, /## The test that tells you where to look/);
  const [request] = illustrationRetrofitRequests(root);
  assert.deepEqual([request.slug, request.illustrationId, request.status], ['guide-a', drawing.id, 'queued']);
  assert.ok(readFileSync(join(root, `content/illustrations/${drawing.id}.svg`), 'utf8').startsWith('<svg'));
  assert.equal(hasOwnImage(readFileSync(join(root, 'content/published/guide-a.md'), 'utf8')), false, 'main keeps the published file as it is');
  assert.deepEqual(validateRepo(root).errors.filter((e) => /illustrat|drawing/.test(e)), [], 'the record validates');
  // A skip is recorded too; the guide with its own drawing is never a candidate.
  const skip = await tick({ root, agents: illustrator, runner: fakeRunner({ illustrator: () => ({ artifact: { skipped: 'Needs words to show.' } }) }) });
  assert.equal(skip.itemIds[0], 'guide-b');
  const after = await tick({ root, agents: illustrator, runner: fakeRunner({ illustrator: () => { throw new Error('should not run'); } }) });
  assert.equal(after.ran, null);
  assert.equal(loadItems(root).items.find((i) => i.id === 'guide-a').status, 'published', 'status untouched');
});

test('no new drawing while MAX_OPEN_ILLUSTRATION_RETROFITS drawing PRs wait', async (t) => {
  const root = sandbox(t);
  publish(root, 'guide-a');
  for (let n = 0; n < MAX_OPEN_ILLUSTRATION_RETROFITS; n += 1) writeJsonAtomic(join(root, `data/illustration-retrofits/other-${n}.json`), { slug: `other-${n}`, status: n ? 'open' : 'queued', illustrationId: 'x' });
  const held = await tick({ root, agents: illustrator, runner: fakeRunner({ illustrator: () => { throw new Error('should not run'); } }) });
  assert.equal(held.ran, null);
  writeJsonAtomic(join(root, 'data/illustration-retrofits/other-0.json'), { slug: 'other-0', status: 'merged', illustrationId: 'x' });
  const now = await tick({ root, agents: illustrator, runner: fakeRunner({ illustrator: () => ({ artifact: { skipped: 'nothing to show' } }) }) });
  assert.equal(now.ran, 'illustrator');
});

test('drawing PRs: queued opens a branch with the guide and the drawing; it merges after the veto window unless held', (t) => {
  const root = sandbox(t);
  publish(root, 'guide-a');
  mkdirSync(join(root, 'content/illustrations'), { recursive: true });
  writeFileSync(join(root, `content/illustrations/${drawing.id}.svg`), `${drawing.svg}\n`);
  writeJsonAtomic(join(root, `content/illustrations/${drawing.id}.json`), { id: drawing.id, alt: drawing.alt, caption: drawing.caption });
  writeJsonAtomic(join(root, 'data/illustration-retrofits/guide-a.json'), { slug: 'guide-a', itemId: 'guide-a', illustrationId: drawing.id, status: 'queued', at: '2026-12-24T10:00:00Z' });
  let pushed;
  let created;
  const calls = [];
  let state = { number: 8, url: 'https://github.com/o/r/pull/8', state: 'OPEN', labels: [], statusCheckRollup: [{ conclusion: 'SUCCESS' }], createdAt: '2026-12-24T10:00:00Z' };
  const gh = (_r, args) => {
    calls.push(args.slice(0, 2).join(' '));
    if (args[0] === 'auth') return { ok: true, out: '', err: '' };
    if (args[1] === 'create') { created = args; return { ok: true, out: 'https://github.com/o/r/pull/8', err: '' }; }
    if (args[1] === 'view') return { ok: true, out: JSON.stringify(state), err: '' };
    if (args[1] === 'merge') return { ok: true, out: '', err: '' };
    return { ok: false, out: '', err: 'unexpected' };
  };
  const push = (_r, files, branch) => { pushed = { files, branch }; return 'abc123'; };
  const policy = { autoMerge: true, vetoHours: 24 };
  const opened = autoIllustrationPullRequests(root, { gh, push, policy, now: new Date('2026-12-24T10:05:00Z') });
  assert.deepEqual(opened.events, ['opened drawing PR for guide-a']);
  assert.equal(pushed.branch, 'illustration/guide-a');
  assert.equal(created[created.indexOf('--title') + 1], 'Drawing: guide-a');
  assert.deepEqual(Object.keys(pushed.files).sort(), [`content/illustrations/${drawing.id}.json`, `content/illustrations/${drawing.id}.svg`, 'content/published/guide-a.md'].sort());
  assert.ok(splitPublished(pushed.files['content/published/guide-a.md']).front.includes(`image: {"illustration":"${drawing.id}"}`));
  assert.equal(illustrationRetrofitRequests(root)[0].status, 'open');
  assert.deepEqual(autoIllustrationPullRequests(root, { gh, push, policy, now: new Date('2026-12-24T20:00:00Z') }).events, []);
  state = { ...state, labels: [{ name: 'hold' }] };
  autoIllustrationPullRequests(root, { gh, push, policy, now: new Date('2026-12-26T10:00:00Z') });
  assert.ok(!calls.includes('pr merge'), 'held');
  state = { ...state, labels: [] };
  const merged = autoIllustrationPullRequests(root, { gh, push, policy, now: new Date('2026-12-26T10:00:00Z') });
  assert.deepEqual(merged.events, ['merged drawing for guide-a after the veto window']);
  const done = illustrationRetrofitRequests(root)[0];
  assert.equal(done.status, 'merged');
  assert.equal(done.illustrationAddedAt, '2026-12-26');
});

test('a drawing PR that conflicts with main is rebuilt on main, not merged, and merges once it is clean', (t) => {
  const root = sandbox(t);
  publish(root, 'guide-a');
  mkdirSync(join(root, 'content/illustrations'), { recursive: true });
  writeFileSync(join(root, `content/illustrations/${drawing.id}.svg`), `${drawing.svg}\n`);
  writeJsonAtomic(join(root, `content/illustrations/${drawing.id}.json`), { id: drawing.id, alt: drawing.alt, caption: drawing.caption });
  writeJsonAtomic(join(root, 'data/illustration-retrofits/guide-a.json'), { slug: 'guide-a', itemId: 'guide-a', illustrationId: drawing.id, status: 'open', branch: 'illustration/guide-a', prUrl: 'https://github.com/o/r/pull/8', prOpenedAt: '2026-12-24T10:00:00Z' });
  // A figure PR for the same guide merged first: main's file has a new line and a newer updatedAt.
  const path = join(root, 'content/published/guide-a.md');
  const onMain = readFileSync(path, 'utf8').replace(/^updatedAt: .*$/m, 'updatedAt: "2026-12-23"').replace('## The test that tells you where to look', '## The test that tells you where to look\n\n{{figure some-figure}}');
  writeFileSync(path, onMain);
  const merges = [];
  let pushed = [];
  let state = { number: 8, url: 'https://github.com/o/r/pull/8', state: 'OPEN', labels: [], statusCheckRollup: [{ conclusion: 'SUCCESS' }], createdAt: '2026-12-24T10:00:00Z', mergeable: 'CONFLICTING' };
  const gh = (_r, args) => {
    if (args[0] === 'auth') return { ok: true, out: '', err: '' };
    if (args[1] === 'view') return { ok: true, out: JSON.stringify(state), err: '' };
    if (args[1] === 'merge') { merges.push(args[2]); return { ok: true, out: '', err: '' }; }
    return { ok: false, out: '', err: 'unexpected' };
  };
  const push = (_r, files, branch) => { pushed.push({ files, branch }); return 'def456'; };
  const policy = { autoMerge: true, vetoHours: 24 };
  const rebuilt = autoIllustrationPullRequests(root, { gh, push, policy, now: new Date('2026-12-25T10:00:00Z') });
  assert.deepEqual(rebuilt.events, ['rebuilt drawing branch guide-a on main: it conflicted with main']);
  assert.deepEqual(merges, [], 'a conflicting PR is not merged');
  assert.equal(pushed[0].branch, 'illustration/guide-a');
  const file = splitPublished(pushed[0].files['content/published/guide-a.md']);
  assert.ok(file.front.includes(`image: {"illustration":"${drawing.id}"}`));
  assert.ok(file.front.includes('updatedAt: "2026-12-25"'));
  assert.match(file.body, /\{\{figure some-figure\}\}/, "main's own change is kept");
  const record = illustrationRetrofitRequests(root)[0];
  assert.deepEqual([record.status, record.sha, record.branchRebuiltAt], ['open', 'def456', '2026-12-25T10:00:00.000Z']);
  // Still conflicting an hour later: not rebuilt again before REFRESH_HOURS.
  assert.deepEqual(autoIllustrationPullRequests(root, { gh, push, policy, now: new Date('2026-12-25T11:00:00Z') }).events, []);
  assert.equal(pushed.length, 1);
  // Clean, checks green on the new branch: it merges (the veto window counts from when it opened).
  state = { ...state, mergeable: 'MERGEABLE' };
  const merged = autoIllustrationPullRequests(root, { gh, push, policy, now: new Date('2026-12-25T11:05:00Z') });
  assert.deepEqual(merged.events, ['merged drawing for guide-a after the veto window']);
  assert.deepEqual(merges, ['8']);
});

test('a conflicting drawing PR that cannot be rebuilt stays open with the error recorded', (t) => {
  const root = sandbox(t);
  publish(root, 'guide-a', { image: 'filter-baskets' });
  writeJsonAtomic(join(root, 'data/illustration-retrofits/guide-a.json'), { slug: 'guide-a', itemId: 'guide-a', illustrationId: drawing.id, status: 'open', branch: 'illustration/guide-a' });
  const state = { number: 8, url: 'https://github.com/o/r/pull/8', state: 'OPEN', labels: [], statusCheckRollup: [{ conclusion: 'SUCCESS' }], createdAt: '2026-12-24T10:00:00Z', mergeable: 'CONFLICTING' };
  const gh = (_r, args) => (args[0] === 'auth' || args[1] === 'view' ? { ok: true, out: JSON.stringify(state), err: '' } : { ok: false, out: '', err: 'unexpected' });
  const out = autoIllustrationPullRequests(root, { gh, push: () => { throw new Error('should not push'); }, policy: { autoMerge: true }, now: new Date('2026-12-25T10:00:00Z') });
  assert.match(out.events[0], /could not rebuild conflicting drawing branch guide-a: .*already has its own image/);
  const record = illustrationRetrofitRequests(root)[0];
  assert.equal(record.status, 'open');
  assert.match(record.rebuildError, /already has its own image/);
});
