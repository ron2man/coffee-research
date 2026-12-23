import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { newItem, transition } from '../state/machine.mjs';
import { repoRoot } from '../state/niche.mjs';
import { loadItems, saveItem, writeJsonAtomic } from '../state/store.mjs';
import { parseFrontmatter } from '../../site/lib/markdown.mjs';
import { processPublishQueue, publishProblems, publishedMarkdown, queuePublish, requestPublish, syncPublished } from '../publish/publish.mjs';
import { pushFilesToBranch } from '../scheduler/git.mjs';

const writer = () => JSON.parse(readFileSync(join(repoRoot, 'engine/agents/writer/fixtures/valid.json'), 'utf8')).artifact;

const drawingSvg = () => JSON.parse(readFileSync(join(repoRoot, 'engine/agents/illustrator/fixtures/valid.json'), 'utf8')).artifact.drawing.svg;

function repo(t, { disclosures = true, drawn = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'engine-publish-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = join(dir, 'work');
  const remote = join(dir, 'remote.git');
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  mkdirSync(root);
  for (const d of ['niches', 'knowledge']) cpSync(join(repoRoot, d), join(root, d), { recursive: true });
  if (disclosures) {
    const p = join(root, 'niches/coffee/niche.json');
    const niche = JSON.parse(readFileSync(p, 'utf8'));
    niche.disclosures = { US: 'We may earn a commission.', GB: 'We may earn a commission.' };
    writeFileSync(p, JSON.stringify(niche));
  }
  let item = newItem({ id: 'post-a', niche: 'coffee', by: 'idea' });
  for (const to of ['idea_approved', 'researched', 'briefed', 'drafted', 'passed']) item = transition(item, to, { by: 'test' });
  writeJsonAtomic(join(root, 'content/drafts/post-a.json'), { ...writer(), slug: 'post-a' });
  const artifacts = { writer: 'content/drafts/post-a.json' };
  if (drawn) {
    // The illustrator already drew this guide its own drawing.
    mkdirSync(join(root, 'content/illustrations'), { recursive: true });
    writeFileSync(join(root, 'content/illustrations/post-a-art.svg'), drawingSvg());
    writeJsonAtomic(join(root, 'data/illustrations/post-a.json'), { drawing: { id: 'post-a-art', alt: 'Line drawing of a filter basket.', caption: 'The basket decides.', svg: drawingSvg() } });
    artifacts.illustrator = 'data/illustrations/post-a.json';
  }
  saveItem(root, { ...item, artifacts });
  execFileSync('git', ['init', '--bare', '-q', '-b', 'main', remote]);
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 't@example.test');
  git('config', 'user.name', 'T');
  git('remote', 'add', 'origin', remote);
  git('add', '.');
  git('commit', '-qm', 'Fixture');
  git('push', '-q', 'origin', 'main');
  const remoteGit = (...args) => execFileSync('git', ['--git-dir', remote, ...args], { encoding: 'utf8' }).trim();
  return { root, git, remoteGit };
}

test('the published file carries frontmatter the site can read', () => {
  const md = publishedMarkdown({ ...writer(), slug: 'post-a', title: 'Fix: your {{product:x}}', seoTitle: 'Fix it' }, { publishedAt: '2026-11-23', category: 'machines' });
  const { data, body } = parseFrontmatter(md);
  assert.equal(data.title, 'Fix: your {{product:x}}');
  assert.equal(data.seoTitle, 'Fix it');
  assert.equal(data.slug, 'post-a');
  assert.deepEqual(data.offerIds, []);
  assert.equal(data.disclosure, true);
  assert.match(body, /Start with the basket/);
});

test('disclosure text never blocks publishing, with or without offers', (t) => {
  const { root } = repo(t, { disclosures: false });
  const [item] = loadItems(root).items;
  assert.deepEqual(publishProblems(root, item), []);
  writeJsonAtomic(join(root, 'content/drafts/post-a.json'), { ...writer(), slug: 'post-a', offerIds: ['bambino-plus'] });
  assert.deepEqual(publishProblems(root, item), []);
});

test('a passed guide waits for its drawing; once the illustrator drew or declined, it can go out', (t) => {
  const { root } = repo(t, { drawn: false });
  const [item] = loadItems(root).items;
  assert.deepEqual(publishProblems(root, item), ['it is waiting for its drawing (the illustrator draws it at a coming tick)']);
  writeJsonAtomic(join(root, 'data/illustrations/post-a.json'), { skipped: 'Not drawn: 2 attempts failed.' });
  const declined = { ...item, artifacts: { ...item.artifacts, illustrator: 'data/illustrations/post-a.json' } };
  saveItem(root, declined);
  assert.deepEqual(publishProblems(root, declined), [], 'a decline never stalls the guide');
  let pushed;
  requestPublish(root, 'post-a', { openPr: () => null, push: (_root, files) => { pushed = files; return 'sha'; } });
  assert.equal(parseFrontmatter(pushed['content/published/post-a.md']).data.image, undefined, 'no image field: the site picks a shared one');
});

test('approve opens a branch with the post on top of main; the item turns published once it is merged', (t) => {
  const { root, git, remoteGit } = repo(t);
  const before = git('rev-parse', 'HEAD');
  const result = requestPublish(root, 'post-a', { by: 'ron', openPr: () => null, now: new Date('2026-11-23T10:00:00Z') });
  assert.equal(result.branch, 'publish/post-a');
  assert.equal(git('rev-parse', 'HEAD'), before, 'working branch untouched');
  assert.deepEqual(remoteGit('show', '--name-only', '--format=', 'publish/post-a').split('\n').sort(),
    ['content/published/post-a.claims.json', 'content/published/post-a.md']);
  assert.deepEqual(parseFrontmatter(remoteGit('show', 'publish/post-a:content/published/post-a.md')).data.image, { illustration: 'post-a-art' }, 'the guide carries its own drawing');
  assert.equal(remoteGit('rev-parse', 'publish/post-a~1'), before);
  // Merge (simulated): the file reaches main, and sync moves the item.
  git('fetch', '-q', 'origin', 'publish/post-a');
  git('merge', '-q', '--ff-only', 'FETCH_HEAD');
  assert.deepEqual(syncPublished(root, loadItems(root).items), ['data/items/post-a.json']);
  assert.equal(loadItems(root).items[0].status, 'published');
  assert.ok(pushFilesToBranch);
});

test('a drawing made in the same tick, not yet on main, goes out on the publishing branch', (t) => {
  const { root, git, remoteGit } = repo(t, { drawn: false });
  // The illustrator drew it this tick: the files exist here but the tick hasn't committed them.
  mkdirSync(join(root, 'content/illustrations'), { recursive: true });
  writeFileSync(join(root, 'content/illustrations/post-a-art.svg'), drawingSvg());
  writeJsonAtomic(join(root, 'content/illustrations/post-a-art.json'), { alt: 'Line drawing of a filter basket.', caption: 'The basket decides.' });
  writeJsonAtomic(join(root, 'data/illustrations/post-a.json'), { drawing: { id: 'post-a-art', alt: 'Line drawing of a filter basket.', caption: 'The basket decides.', svg: drawingSvg() } });
  const item = loadItems(root).items[0];
  saveItem(root, { ...item, artifacts: { ...item.artifacts, illustrator: 'data/illustrations/post-a.json' } });
  assert.equal(git('ls-tree', '--name-only', 'origin/main', 'content/illustrations/'), '', 'main does not have the drawing yet');
  requestPublish(root, 'post-a', { openPr: () => null });
  assert.deepEqual(remoteGit('show', '--name-only', '--format=', 'publish/post-a').split('\n').sort(),
    ['content/illustrations/post-a-art.json', 'content/illustrations/post-a-art.svg', 'content/published/post-a.claims.json', 'content/published/post-a.md']);
  assert.equal(remoteGit('show', 'publish/post-a:content/illustrations/post-a-art.svg'), drawingSvg().trim());
});

test("the diagrammer's figure a post uses goes out on the publishing branch", (t) => {
  const { root, remoteGit } = repo(t);
  const figure = JSON.parse(readFileSync(join(repoRoot, 'engine/agents/diagrammer/fixtures/valid.json'), 'utf8')).artifact.figure;
  mkdirSync(join(root, 'content/figures'), { recursive: true });
  writeFileSync(join(root, `content/figures/${figure.id}.svg`), `${figure.svg}\n`);
  writeJsonAtomic(join(root, `content/figures/${figure.id}.json`), { id: figure.id, alt: figure.alt, caption: figure.caption, key: figure.key });
  writeJsonAtomic(join(root, 'content/figures/unused-figure.json'), { id: 'unused-figure', alt: figure.alt, caption: figure.caption, key: figure.key });
  writeFileSync(join(root, 'content/figures/unused-figure.svg'), `${figure.svg}\n`);
  const [head, ...tail] = writer().body.split('\n\n');
  writeJsonAtomic(join(root, 'content/drafts/post-a.json'), { ...writer(), slug: 'post-a', body: [head, `{{figure ${figure.id}}}`, ...tail].join('\n\n') });
  assert.deepEqual(publishProblems(root, loadItems(root).items[0]), []);
  requestPublish(root, 'post-a', { openPr: () => null });
  const files = remoteGit('show', '--name-only', '--format=', 'publish/post-a').split('\n');
  assert.ok(files.includes(`content/figures/${figure.id}.svg`) && files.includes(`content/figures/${figure.id}.json`), files.join(', '));
  assert.ok(!files.some((f) => f.includes('unused-figure')), 'only the figures the post shows');
});

test('a post that names a figure nobody drew cannot go out', (t) => {
  const { root } = repo(t);
  const [head, ...tail] = writer().body.split('\n\n');
  writeJsonAtomic(join(root, 'content/drafts/post-a.json'), { ...writer(), slug: 'post-a', body: [head, '{{figure made-up}}', ...tail].join('\n\n') });
  assert.match(publishProblems(root, loadItems(root).items[0]).join(), /uses figure made-up, which doesn't exist/);
});

test('a queued approval is turned into a pull request by the next tick that can push', (t) => {
  const { root, remoteGit } = repo(t);
  queuePublish(root, 'post-a', { by: 'assistant' });
  assert.equal(JSON.parse(readFileSync(join(root, 'data/publish/post-a.json'), 'utf8')).status, 'queued');
  const written = processPublishQueue(root, { openPr: () => null });
  assert.deepEqual(written, ['data/publish/post-a.json']);
  assert.equal(JSON.parse(readFileSync(join(root, 'data/publish/post-a.json'), 'utf8')).status, 'open');
  assert.ok(remoteGit('rev-parse', 'publish/post-a'));
  assert.deepEqual(processPublishQueue(root, { openPr: () => null }), [], 'only once');
});

test('with gh signed in, passed posts get a publishing PR automatically; merging stays human', async (t) => {
  const { autoPullRequests } = await import('../publish/autopr.mjs');
  const { root } = repo(t);
  const calls = [];
  let prOpen = false;
  const gh = (_root, args) => {
    calls.push(args.join(' '));
    if (args[0] === 'auth') return { ok: true, out: '' };
    if (args[1] === 'view') return prOpen ? { ok: true, out: JSON.stringify({ url: 'https://github.com/o/r/pull/7', state: 'OPEN' }) } : { ok: false, out: '', err: 'no pull requests found' };
    if (args[1] === 'create') { prOpen = true; return { ok: true, out: 'https://github.com/o/r/pull/7' }; }
    return { ok: false, out: '' };
  };
  const first = autoPullRequests(root, loadItems(root).items, { gh });
  assert.deepEqual(first.events, ['queued post-a']);
  processPublishQueue(root, { openPr: () => null });
  const second = autoPullRequests(root, loadItems(root).items, { gh });
  assert.deepEqual(second.events, ['opened PR for post-a']);
  assert.equal(JSON.parse(readFileSync(join(root, 'data/publish/post-a.json'), 'utf8')).prUrl, 'https://github.com/o/r/pull/7');
  assert.ok(!calls.some((c) => c.startsWith('pr merge')), 'never merges');
  assert.deepEqual(autoPullRequests(root, loadItems(root).items, { gh: () => ({ ok: false }) }).events, [], 'nothing without gh');
});

test('auto-merge after the veto window, unless held or checks are red', async (t) => {
  const { autoPullRequests, holdPublish } = await import('../publish/autopr.mjs');
  const { root } = repo(t);
  requestPublish(root, 'post-a', { openPr: () => null });
  let pr = { number: 7, url: 'https://github.com/o/r/pull/7', state: 'OPEN', labels: [], createdAt: '2026-11-24T00:00:00Z', statusCheckRollup: [{ conclusion: 'SUCCESS' }] };
  const merges = [];
  const gh = (_r, args) => {
    if (args[0] === 'auth') return { ok: true, out: '' };
    if (args[1] === 'view') return { ok: true, out: JSON.stringify(pr) };
    if (args[1] === 'merge') { merges.push(args[2]); return { ok: true, out: '' }; }
    if (args[0] === 'label') return { ok: true, out: '' };
    if (args[1] === 'edit') { pr = { ...pr, labels: [{ name: 'hold' }] }; return { ok: true, out: '' }; }
    return { ok: false, out: '', err: '' };
  };
  const policy = { autoMerge: true, vetoHours: 24 };
  autoPullRequests(root, loadItems(root).items, { gh, policy, now: new Date('2026-11-24T20:00:00Z') });
  assert.deepEqual(merges, [], 'not before 24 hours');
  pr = { ...pr, statusCheckRollup: [{ conclusion: 'FAILURE' }] };
  autoPullRequests(root, loadItems(root).items, { gh, policy, now: new Date('2026-11-25T01:00:00Z') });
  assert.deepEqual(merges, [], 'not with red checks');
  pr = { ...pr, statusCheckRollup: [{ conclusion: 'SUCCESS' }] };
  holdPublish(root, 'post-a', { gh });
  autoPullRequests(root, loadItems(root).items, { gh, policy, now: new Date('2026-11-25T01:00:00Z') });
  assert.deepEqual(merges, [], 'not when held');
  pr = { ...pr, labels: [] };
  const done = autoPullRequests(root, loadItems(root).items, { gh, policy, now: new Date('2026-11-25T01:00:00Z') });
  assert.deepEqual(merges, ['7']);
  assert.deepEqual(done.events, ['merged post-a after the veto window']);
  assert.equal(JSON.parse(readFileSync(join(root, 'data/publish/post-a.json'), 'utf8')).status, 'merged');
  // Without autoMerge, nothing merges.
  merges.length = 0;
  writeJsonAtomic(join(root, 'data/publish/post-a.json'), { itemId: 'post-a', slug: 'post-a', status: 'open', branch: 'publish/post-a' });
  autoPullRequests(root, loadItems(root).items, { gh, policy: {}, now: new Date('2026-11-26T00:00:00Z') });
  assert.deepEqual(merges, []);
});

test('a red publishing PR gets its branch updated from main, at most every few hours and never when held', async (t) => {
  const { autoPullRequests, REFRESH_HOURS } = await import('../publish/autopr.mjs');
  const { root } = repo(t);
  requestPublish(root, 'post-a', { openPr: () => null });
  let pr = { number: 7, url: 'https://github.com/o/r/pull/7', state: 'OPEN', labels: [], createdAt: '2026-12-02T00:00:00Z', statusCheckRollup: [{ conclusion: 'SUCCESS' }, { conclusion: 'FAILURE' }] };
  const updates = [];
  const merges = [];
  const gh = (_r, args) => {
    if (args[0] === 'auth') return { ok: true, out: '' };
    if (args[1] === 'view') return { ok: true, out: JSON.stringify(pr) };
    if (args[0] === 'api' && args[3]?.endsWith('/update-branch')) { updates.push(args[3].split('/').at(-2)); return { ok: true, out: '' }; }
    if (args[1] === 'merge') { merges.push(args[2]); return { ok: true, out: '' }; }
    return { ok: false, out: '', err: '' };
  };
  const policy = { autoMerge: true, vetoHours: 24 };
  const run = (at) => autoPullRequests(root, loadItems(root).items, { gh, policy, now: new Date(at) });
  const first = run('2026-12-02T08:00:00Z');
  assert.deepEqual(updates, ['7']);
  assert.deepEqual(first.events, ["updated post-a's branch from main to re-run its red checks"]);
  assert.equal(JSON.parse(readFileSync(join(root, 'data/publish/post-a.json'), 'utf8')).branchRefreshedAt, '2026-12-02T08:00:00.000Z');
  run('2026-12-02T09:00:00Z');
  assert.deepEqual(updates, ['7'], `not again within ${REFRESH_HOURS} hours`);
  pr = { ...pr, statusCheckRollup: [{ conclusion: '', status: 'IN_PROGRESS' }] };
  run('2026-12-02T20:00:00Z');
  assert.deepEqual(updates, ['7'], 'not while checks are pending');
  pr = { ...pr, labels: [{ name: 'hold' }], statusCheckRollup: [{ conclusion: 'FAILURE' }] };
  run('2026-12-02T20:00:00Z');
  assert.deepEqual(updates, ['7'], 'not when held');
  pr = { ...pr, labels: [], statusCheckRollup: [{ conclusion: 'SUCCESS' }] };
  run('2026-12-03T01:00:00Z');
  assert.deepEqual(updates, ['7'], 'not when green');
  assert.deepEqual(merges, ['7'], 'green after the refresh: merges after the veto window as before');
});

test('a failed branch refresh says why, so the tick commit shows it', async (t) => {
  const { autoPullRequests } = await import('../publish/autopr.mjs');
  const { root } = repo(t);
  requestPublish(root, 'post-a', { openPr: () => null });
  const pr = { number: 7, url: 'https://github.com/o/r/pull/7', state: 'OPEN', labels: [], createdAt: '2026-12-02T00:00:00Z', statusCheckRollup: [{ conclusion: 'FAILURE' }] };
  const calls = [];
  const gh = (_r, args) => {
    calls.push(args);
    if (args[0] === 'auth') return { ok: true, out: '' };
    if (args[1] === 'view') return { ok: true, out: JSON.stringify(pr) };
    if (args[0] === 'api') return { ok: false, out: '', err: 'gh: Merge conflict (HTTP 422)\nmore detail' };
    return { ok: false, out: '', err: '' };
  };
  const result = autoPullRequests(root, loadItems(root).items, { gh, policy: { autoMerge: true, vetoHours: 24 }, now: new Date('2026-12-02T08:00:00Z') });
  assert.deepEqual(calls.find((a) => a[0] === 'api'), ['api', '-X', 'PUT', 'repos/{owner}/{repo}/pulls/7/update-branch']);
  assert.deepEqual(result.events, ["could not update post-a's branch from main: gh: Merge conflict (HTTP 422)"]);
  assert.equal(JSON.parse(readFileSync(join(root, 'data/publish/post-a.json'), 'utf8')).branchRefreshedAt, '2026-12-02T08:00:00.000Z', 'still waits REFRESH_HOURS before the next try');
});

test('operator PRs merge after the veto window with green checks, never when held or touching the site', async () => {
  const { mergeOperatorPullRequests } = await import('../publish/operator-prs.mjs');
  const now = new Date('2026-12-03T12:00:00Z');
  const ok = [{ conclusion: 'SUCCESS' }];
  const prs = [
    { number: 1, labels: [{ name: 'operator' }], statusCheckRollup: ok, createdAt: '2026-12-02T00:00:00Z', files: [{ path: 'engine/x.mjs' }] },
    { number: 2, labels: [{ name: 'operator' }], statusCheckRollup: ok, createdAt: '2026-12-03T06:00:00Z', files: [{ path: 'engine/x.mjs' }] },
    { number: 3, labels: [{ name: 'operator' }, { name: 'hold' }], statusCheckRollup: ok, createdAt: '2026-12-01T00:00:00Z', files: [] },
    { number: 4, labels: [{ name: 'operator' }], statusCheckRollup: ok, createdAt: '2026-12-01T00:00:00Z', files: [{ path: 'site/src/x.astro' }] },
    { number: 5, labels: [{ name: 'operator' }], statusCheckRollup: [{ conclusion: 'FAILURE' }], createdAt: '2026-12-01T00:00:00Z', files: [] },
  ];
  const merged = [];
  const gh = (root, args) => {
    if (args[0] === 'pr' && args[1] === 'list') return { ok: true, out: JSON.stringify(prs) };
    if (args[0] === 'pr' && args[1] === 'merge') { merged.push(Number(args[2])); return { ok: true, out: '' }; }
    return { ok: true, out: '' };
  };
  const { events } = mergeOperatorPullRequests('/tmp', { gh, now });
  assert.deepEqual(merged, [1]);
  assert.equal(events.length, 1);
});
