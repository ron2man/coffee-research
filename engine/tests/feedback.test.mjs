// The feedback loop: checks → critic → tuner → human applies or rejects.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { instructionsFor, loadAgents } from '../agents/registry.mjs';
import { repoRoot } from '../state/niche.mjs';
import { fakeRunner } from '../runner/index.mjs';
import { tick } from '../scheduler/tick.mjs';
import { listFeedback, listProposals, openFeedback, readReviewState } from '../feedback/store.mjs';
import { addHumanNote, applyProposal, diffProposal, rejectProposal } from '../feedback/cli.mjs';
import { runChecks } from '../feedback/checks.mjs';
import { artifactOfRun } from '../feedback/loop.mjs';

const fixture = (name) => JSON.parse(readFileSync(join(repoRoot, 'engine/agents', name, 'fixtures', 'valid.json'), 'utf8'));
// Give the loop agents a prompt so the planner does not skip them.
// Loop agents get a prompt and run ahead of the pipeline here (in production they wait for idle ticks).
const agents = loadAgents().map((agent) => (agent.name === 'critic' ? { ...agent, promptPath: '/dev/null', priority: 25, review: { ...agent.review, minEntries: 3 } }
  : agent.name === 'tuner' ? { ...agent, promptPath: '/dev/null', priority: 24 } : agent))
  .sort((a, b) => b.priority - a.priority || a.name.localeCompare(b.name));
const only = (...names) => agents.filter((agent) => names.includes(agent.name));

function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'engine-feedback-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of ['niches', 'knowledge']) cpSync(join(repoRoot, dir), join(root, dir), { recursive: true });
  return root;
}

const card = (id, signals) => ({ ...fixture('idea').items[0], id, question: `Q ${id}?`, demand: { kind: 'qualitative', signals } });
const signal = (url, date = '2026-10-01') => ({ url, date, note: 'asks this' });

test('idea checks warn on thin, reused, old and same-slug evidence', () => {
  const { warnings } = runChecks('idea', [
    { artifact: card('a', [signal('https://forum.test/1')]) },
    { artifact: card('b', [signal('https://forum.test/1'), signal('https://forum.test/2', '2018-01-01')]) },
  ], { today: '2026-11-21', existingContent: [{ slug: 'a', path: 'content/archive/drafts/a.md' }] });
  assert.ok(warnings.some((w) => /a: qualitative demand rests on 1/.test(w)));
  assert.ok(warnings.some((w) => /b: reuses the signal/.test(w)));
  assert.ok(warnings.some((w) => /older than 24 months/.test(w)));
  assert.ok(warnings.some((w) => /same slug as existing content/.test(w)));
});

test('checks → critic → tuner → apply closes the loop', async (t) => {
  const root = sandbox(t);
  const ideas = () => ({ items: ['a', 'b', 'c'].map((id) => card(id, [signal('https://forum.test/shared')])) });
  const idea = await tick({ root, agents: only('idea', 'critic', 'tuner'), runner: fakeRunner({ idea: ideas }) });
  assert.equal(idea.ran, 'idea');
  assert.ok(idea.warnings.length >= 3, 'deterministic checks ran');
  assert.equal(listFeedback(root, 'idea')[0].source, 'check');

  let criticInput;
  const critic = await tick({
    root, agents: only('idea', 'critic', 'tuner'),
    runner: fakeRunner({ critic: (input) => { criticInput = input; return fixture('critic'); } }),
  });
  assert.equal(critic.ran, 'critic');
  assert.equal(critic.review.target, 'idea');
  assert.equal(criticInput.outputs.length, 3);
  assert.match(criticInput.target.instructions, /# Idea agent/);
  assert.equal(criticInput.openFeedback.length, 1, 'the critic sees the check warnings');
  assert.ok(readReviewState(root).reviewedUntil.idea);

  // Nothing new to review; two open entries → the tuner proposes.
  let tunerInput;
  const tuner = await tick({
    root, agents: only('idea', 'critic', 'tuner'),
    runner: fakeRunner({
      tuner: (input) => {
        tunerInput = input;
        const out = structuredClone(fixture('tuner'));
        out.artifact.addresses = input.feedback.map((entry) => entry.id);
        return out;
      },
    }),
  });
  assert.equal(tuner.ran, 'tuner');
  assert.equal(tunerInput.files.prompt.path, 'engine/agents/idea/prompt.md');
  const [proposal] = listProposals(root);
  assert.equal(proposal.status, 'open');
  assert.match(diffProposal(root, proposal), /Require at least two independent signals/);

  // While a proposal is open the tuner does not run again for that agent.
  const idle = await tick({ root, agents: only('critic', 'tuner'), runner: fakeRunner({}) });
  assert.equal(idle.ran, null);

  const written = applyProposal(root, proposal.id, { by: 'ron' });
  assert.ok(written.includes('engine/agents/idea/prompt.md'));
  assert.match(readFileSync(join(root, 'engine/agents/idea/prompt.md'), 'utf8'), /two independent signals/);
  assert.equal(listProposals(root)[0].status, 'applied');
  assert.deepEqual(openFeedback(root, 'idea'), []);
});

test('the critic and tuner leave the last runs of the daily budget for items', async (t) => {
  const { appendRun } = await import('../state/store.mjs');
  const root = sandbox(t);
  const ideas = () => ({ items: ['a', 'b', 'c'].map((id) => card(id, [signal('https://forum.test/shared')])) });
  await tick({ root, agents: only('idea', 'critic', 'tuner'), runner: fakeRunner({ idea: ideas }) });
  // 1 idea run so far; 7 more make 8 of 12 in the last 24 hours.
  for (let i = 0; i < 7; i += 1) appendRun(root, { agent: 'research', status: 'completed', durationMs: i, runLog: `log-${i}` });
  let called = false;
  const held = await tick({ root, agents: only('idea', 'critic', 'tuner'), maxRunsPerDay: 12, loopReserve: 4, runner: fakeRunner({ critic: () => { called = true; return fixture('critic'); } }) });
  assert.equal(held.ran, null);
  assert.match(held.skipped[0].reason, /critic and tuner stop at 8, keeping 4 for items/);
  assert.equal(called, false);
  // Below the loop's cap (a bigger budget) the critic runs as before.
  const roomy = await tick({ root, agents: only('idea', 'critic', 'tuner'), maxRunsPerDay: 14, loopReserve: 4, runner: fakeRunner({ critic: () => fixture('critic') }) });
  assert.equal(roomy.ran, 'critic');
  // 9 of 12 now: the loop is held, and an item's agent still gets the reserved runs.
  const uncapped = only('idea', 'critic', 'tuner').map((agent) => (agent.name === 'idea' ? { ...agent, queueCap: null } : agent));
  const idea = await tick({ root, agents: uncapped, maxRunsPerDay: 12, loopReserve: 4, ignoreSchedule: true, runner: fakeRunner({ idea: () => ({ items: [] }) }) });
  assert.equal(idea.ran, 'idea');
  assert.match(idea.skipped.find((s) => s.agent === 'critic').reason, /critic and tuner stop at 8/);
});

test('a tuner that cites unknown feedback is rejected; human notes trigger tuning and rejections are remembered', async (t) => {
  const root = sandbox(t);
  addHumanNote(root, 'idea', 'Signals must come from owner communities, not off-topic boards', { by: 'ron' });
  assert.throws(() => addHumanNote(root, 'nope', 'x'), /Unknown pipeline agent/);

  const bad = await tick({ root, agents: only('idea', 'tuner'), runner: fakeRunner({ tuner: () => ({ artifact: { ...fixture('tuner').artifact, addresses: ['made-up'] } }) }) });
  assert.match(bad.error, /unknown feedback ids: made-up/);

  const good = await tick({
    root, agents: only('idea', 'tuner'),
    runner: fakeRunner({ tuner: (input) => ({ artifact: { ...fixture('tuner').artifact, addresses: input.feedback.map((e) => e.id) } }) }),
  });
  assert.equal(good.ran, 'tuner');
  const [proposal] = listProposals(root);
  assert.throws(() => rejectProposal(root, proposal.id, {}), /--reason is required/);
  rejectProposal(root, proposal.id, { reason: 'Too vague', by: 'ron' });
  let seen;
  await tick({ root, agents: only('idea', 'tuner'), runner: fakeRunner({ tuner: (input) => { seen = input; return { artifact: { ...fixture('tuner').artifact, addresses: [] } }; } }) });
  assert.equal(seen.recentlyRejected[0].rejectionReason, 'Too vague');
});

test('proposals may only change prompts and niche guidance', (t) => {
  const root = sandbox(t);
  mkdirSync(join(root, 'data/prompt-proposals'), { recursive: true });
  writeFileSync(join(root, 'data/prompt-proposals/x.json'), JSON.stringify({
    id: 'x', agent: 'idea', status: 'open', summary: 's', addresses: [], notAddressed: [],
    changes: [{ file: 'prompt', path: 'engine/scheduler/tick.mjs', newText: 'x'.repeat(60), why: 'w' }],
  }));
  assert.throws(() => applyProposal(root, 'x'), /may only change prompts/);
});

test('instructions include niche guidance and listed niche files', (t) => {
  const root = sandbox(t);
  mkdirSync(join(root, 'niches/coffee/agents'), { recursive: true });
  writeFileSync(join(root, 'niches/coffee/agents/idea.md'), 'Search the owner forums first.');
  const idea = agents.find((agent) => agent.name === 'idea');
  const text = instructionsFor({ ...idea, nicheFiles: ['style.md'] }, root, 'coffee');
  assert.match(text, /# Idea agent/);
  assert.match(text, /Niche guidance \(coffee\)\n\nSearch the owner forums first/);
  assert.match(text, /Niche file: style.md/);
  assert.throws(() => instructionsFor({ ...idea, nicheFiles: ['missing.md'] }, root, 'coffee'), /niche file missing.md not found/);
});

test('writer checks: product tokens must have cards, untokenised products and missing guides warn', () => {
  const cards = new Map([['machine-a', { card: { claims: [] } }]]);
  const draft = (body, productIds = ['machine-a']) => ({ itemId: 'x', artifact: { title: 'T', description: 'D', body, productIds, claims: [], humanData: [] } });
  const bad = runChecks('writer', [draft('Use the {{product:machine-z}}.')], { cards, existingContent: [] });
  assert.ok(bad.blocking.some((b) => /machine-z.*no knowledge card/.test(b)));
  const plain = runChecks('writer', [draft('Use the Machine A. See {{guide:other-guide|the other guide}}.')], { cards, existingContent: [] });
  assert.ok(plain.warnings.some((w) => /never named with \{\{product:machine-a\}\}/.test(w)));
  assert.ok(plain.warnings.some((w) => /guide other-guide, which doesn't exist yet/.test(w)));
  const short = runChecks('writer', [draft('Use the {{product:machine-a}}, then the {{short:machine-z}}.')], { cards, existingContent: [] });
  assert.ok(short.blocking.some((b) => /\{\{short:machine-z\}\} names a product with no knowledge card/.test(b)));
});

test('writer checks: no market name, market-only brand or price outside the sources section', () => {
  const cards = new Map([['machine-a', { card: { claims: [], variants: [
    { id: 'a-us', markets: ['US'], name: 'Northco Alpha', brand: 'Northco' },
    { id: 'a-gb', markets: ['GB'], name: 'Southco Alpha', brand: 'Southco' },
  ] } }]]);
  const markets = [{ id: 'US', names: ['US', 'American'] }, { id: 'GB', names: ['UK', 'British'] }];
  const draft = (body, extra = {}) => ({ itemId: 'x', artifact: { title: 'Fix your {{product:machine-a}}', description: 'D', body, productIds: ['machine-a'], claims: [], humanData: [], ...extra } });
  const run = (d) => runChecks('writer', [d], { cards, markets, existingContent: [] }).blocking.join('\n');

  const clean = run(draft('Your {{product:machine-a}} is fine. Contact {{brand:machine-a}} support. One edition of the manual says 2 months.\n\n## How this guide was put together\n\n[Northco US manual](https://example.test/m) and the Southco UK guide.'));
  assert.doesNotMatch(clean, /market|brand in only some markets|price/, 'tokens, neutral wording and named sources pass');

  assert.match(run(draft('The Southco guide says descale every 90 days.')), /"Southco" is machine-a's brand in only some markets.*\{\{brand:machine-a\}\}/);
  assert.match(run(draft('The US booklet skips this step.')), /names the US market \("US"/);
  assert.match(run(draft('A British owner reported it.')), /names the GB market \("British"/);
  assert.match(run(draft('Fine.', { description: 'Why the Southco light stays on' })), /"Southco"/, 'title and description count too');
  assert.match(run(draft('A new burr costs about $40.')), /has a price/);
  assert.doesNotMatch(run(draft('Tell us what you checked. Look in the user guide.')), /names the/, 'lower-case "us" and other words are fine');
});

test('writer checks: offered products need knowledge cards', () => {
  const cards = new Map([['machine-a', { card: { claims: [] } }]]);
  const { blocking } = runChecks('writer', [{ itemId: 'x', artifact: { title: 'T', description: 'D', body: 'Fix your {{product:machine-a}}.', productIds: ['machine-a'], offerIds: ['grinder-z'], claims: [] } }], { cards, existingContent: [] });
  assert.ok(blocking.some((b) => /offers grinder-z, which has no knowledge card/.test(b)));
});

test('testing-claim lint: real claims fail, workflow wording and disclaimers pass', async () => {
  const { testingClaims } = await import('../feedback/checks.mjs');
  assert.deepEqual(testingClaims("It's more hands-on per shot."), []);
  assert.deepEqual(testingClaims("We haven't tested either machine, and there was no hands-on testing."), []);
  assert.deepEqual(testingClaims('We did not run our own tests.'), []);
  assert.deepEqual(testingClaims('In our testing it was quiet.'), ['In our testing']);
  assert.deepEqual(testingClaims("We've tested it for a month."), ["We've tested"]);
  assert.deepEqual(testingClaims('Our hands-on review found it loud.'), ['Our hands-on']);
});

test('title rules: measured in the longest market after product names are filled in', async () => {
  const { titleProblems } = await import('../feedback/checks.mjs');
  const cards = new Map([['m', { card: { name: 'M', variants: [{ markets: ['US'], name: 'Brand Machine' }, { markets: ['GB'], name: 'Other Brand the Machine Pro Plus' }] } }]]);
  const markets = [{ id: 'US' }, { id: 'GB' }];
  assert.deepEqual(titleProblems({ title: 'Fix a fast {{product:m}} shot', description: 'd' }, { cards, markets }), []);
  const long = '{{product:m}} still too fast at grind setting 1? Check these in order first';
  const problems = titleProblems({ title: long, description: 'd' }, { cards, markets });
  assert.ok(problems.some((p) => /title is 1\d\d characters|title is \d\d characters with/.test(p)));
  assert.ok(problems.some((p) => /add a seoTitle/.test(p)));
  assert.deepEqual(titleProblems({ title: 'Fast {{product:m}} shots? Check these first', seoTitle: 'Fast {{product:m}} shots: what to check', description: 'd' }, { cards, markets }), []);
});

test('open proposals apply themselves after the veto window unless held, stale or failing the checks', async (t) => {
  const { autoApplyProposals } = await import('../feedback/auto.mjs');
  const { holdProposal } = await import('../feedback/cli.mjs');
  const { sha256 } = await import('../feedback/loop.mjs');
  const { writeProposal } = await import('../feedback/store.mjs');
  const root = sandbox(t);
  const files = ['a', 'b', 'c', 'd', 'e'].map((name) => `niches/coffee/agents/auto-${name}.md`);
  for (const path of files) writeFileSync(join(root, path), 'old text\n');
  const now = new Date('2026-12-05T12:00:00Z');
  const proposal = (name, path, { at = '2026-12-01T00:00:00Z', base = 'old text\n', ...extra } = {}) => writeProposal(root, {
    id: `idea-${name}`, agent: 'idea', status: 'open', at, summary: name, niche: 'coffee', addresses: [], notAddressed: [],
    changes: [{ file: 'niche-guidance', path, newText: `new text ${name}`, why: 'test', baseSha256: sha256(base) }], ...extra,
  });
  proposal('due', files[0]);
  proposal('young', files[1], { at: '2026-12-05T00:00:00Z' });
  proposal('held', files[2]);
  holdProposal(root, 'idea-held', { reason: 'want to read it first' });
  proposal('stale', files[3], { base: 'what the tuner saw\n' });
  proposal('broken', files[4]);
  const check = (r) => ({ ok: !readFileSync(join(r, files[4]), 'utf8').includes('broken'), output: 'engine check failed' });
  const { events, written } = autoApplyProposals(root, { now, check });
  const outcome = Object.fromEntries(events.map((e) => [e.id, e.outcome]));
  assert.deepEqual(outcome, { 'idea-due': 'applied', 'idea-stale': 'stale', 'idea-broken': 'failed-checks' });
  const text = (i) => readFileSync(join(root, files[i]), 'utf8');
  assert.equal(text(0), 'new text due\n');
  assert.equal(text(1), 'old text\n');
  assert.equal(text(2), 'old text\n');
  assert.equal(text(3), 'old text\n');
  assert.equal(text(4), 'old text\n', 'restored after the failed check');
  const status = Object.fromEntries(listProposals(root).map((p) => [p.id, p.status]));
  assert.deepEqual(status, { 'idea-due': 'applied', 'idea-young': 'open', 'idea-held': 'open', 'idea-stale': 'rejected', 'idea-broken': 'rejected' });
  assert.ok(written.includes(files[0]) && !written.includes(files[4]));
  assert.match(listProposals(root).find((p) => p.id === 'idea-broken').rejectionReason, /engine check failed/);
});

test('the critic gets the artifact each run wrote, not the latest one twice', (t) => {
  // 2026-12-07: the post judge's revise and its later pass showed the same (second) review.
  const root = sandbox(t);
  const path = 'data/reviews/x.json';
  const runGit = (args, at) => {
    const result = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.test', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8', env: { ...process.env, ...(at ? { GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: '2026-12-09T00:00:00Z' } : {}) } });
    assert.equal(result.status, 0, result.stderr);
  };
  const commit = (value, at) => {
    writeFileSync(join(root, path), JSON.stringify({ verdict: value }));
    runGit(['add', path]);
    runGit(['commit', '-qm', value], at);
  };
  const entry = (at, to) => ({ at, by: 'post-judge', from: 'drafted', to, reason: to });
  const [first, second, third] = [entry('2026-12-06T06:07:02.364Z', 'briefed'), entry('2026-12-06T11:07:51.122Z', 'briefed'), entry('2026-12-06T15:00:00.500Z', 'passed')];
  const item = { id: 'x', artifacts: { 'post-judge': path }, history: [first, { ...entry('2026-12-06T10:00:00.000Z', 'drafted'), by: 'writer' }, second, third] };
  mkdirSync(join(root, 'data/reviews'), { recursive: true });

  writeFileSync(join(root, path), JSON.stringify({ verdict: 'latest' }));
  assert.deepEqual(artifactOfRun(root, item, 'post-judge', third).artifact, { verdict: 'latest' }, 'works without git');
  assert.equal(artifactOfRun(root, item, 'post-judge', first).artifact, null, 'without history an earlier run has no artifact');

  runGit(['init', '-q']);
  commit('at the cut', '2026-12-06T06:30:00Z'); // the first commit of a shallow clone says nothing about a run
  assert.equal(artifactOfRun(root, item, 'post-judge', first).artifact, null);
  commit('revise', '2026-12-06T06:07:02Z'); // same second as the run; a rebase moved the committer date
  commit('pass', '2026-12-06T15:00:01Z');
  assert.deepEqual(artifactOfRun(root, item, 'post-judge', first).artifact, { verdict: 'revise' });
  assert.deepEqual(artifactOfRun(root, item, 'post-judge', third).artifact, { verdict: 'pass' });
  const lost = artifactOfRun(root, item, 'post-judge', second);
  assert.equal(lost.artifact, null, 'a run whose text was never committed does not borrow another run\'s');
  assert.match(lost.note, /later run replaced/);
});
