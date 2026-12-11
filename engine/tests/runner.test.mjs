import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAgents } from '../agents/registry.mjs';
import { RunnerUnavailableError, claudeRunner } from '../runner/index.mjs';
import { buildArgs, childEnv, usageFromEvents } from '../runner/claude.mjs';
import { repoRoot } from '../state/niche.mjs';

const bin = fileURLToPath(new URL('./fixtures/fake-claude.mjs', import.meta.url));
const research = loadAgents().find((agent) => agent.name === 'research');
const fixture = JSON.parse(readFileSync(join(repoRoot, 'engine/agents/research/fixtures/valid.json'), 'utf8'));

function setup(t, extraEnv = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'engine-runner-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const promptPath = join(dir, 'prompt.md');
  writeFileSync(promptPath, '# Research agent\n');
  const log = join(dir, 'log.json');
  const env = { PATH: process.env.PATH, ANTHROPIC_API_KEY: 'sk-should-not-leak', FAKE_CLAUDE_LOG: log, FAKE_CLAUDE_OUTPUT: JSON.stringify(fixture), ...extraEnv };
  const agent = { ...research, promptPath };
  const request = { agent, root: dir, instructions: '# Research agent\n', input: { item: { id: 'x' } }, tools: agent.runner.tools, permissions: {} };
  return { runner: claudeRunner({ bin, env }), request, log: () => JSON.parse(readFileSync(log, 'utf8')), dir };
}

test('claude runner: read-only tools, schema, no API key, usage returned', async (t) => {
  const { runner, request, log, dir } = setup(t);
  const { output, usage } = await runner.run(request);
  assert.deepEqual(output, fixture);
  assert.equal(usage.costUsd, 0.12);
  const call = log();
  assert.equal(call.apiKey, null, 'ANTHROPIC_API_KEY is removed from the job environment');
  // macOS tmpdir is a symlink (/var → /private/var); the child reports the resolved path.
  assert.equal(realpathSync(call.cwd), realpathSync(dir));
  const at = (flag) => call.args[call.args.indexOf(flag) + 1];
  assert.equal(at('--tools'), 'WebSearch,WebFetch,Read,Glob,Grep');
  assert.equal(at('--permission-mode'), 'dontAsk');
  assert.equal(at('--append-system-prompt'), '# Research agent\n');
  assert.equal(at('--disallowedTools'), 'mcp__*');
  assert.deepEqual(JSON.parse(at('--json-schema')).properties.artifact.required, ['learned', 'unknowns', 'competitors', 'claimIds']);
  assert.match(call.stdin, /"id":"x"/);
  assert.ok(!call.stdin.includes('\n  "'), 'the input JSON is sent compact, without indentation');
});

test('claude runner refuses API-key auth, signed-out CLI, missing CLI and missing prompt', async (t) => {
  const api = setup(t, { FAKE_CLAUDE_AUTH: 'api_key' });
  await assert.rejects(api.runner.run(api.request), (error) => error instanceof RunnerUnavailableError && /not a subscription/.test(error.message));
  const out = setup(t, { FAKE_CLAUDE_SIGNED_OUT: '1' });
  await assert.rejects(out.runner.run(out.request), /not signed in/);
  const missing = setup(t);
  await assert.rejects(claudeRunner({ bin: '/nonexistent/claude', env: {} }).run(missing.request), RunnerUnavailableError);
  await assert.rejects(missing.runner.run({ ...missing.request, agent: { ...research, promptPath: null } }), /no prompt\.md/);
});

test('claude runner surfaces an error result as a run failure (counts as an attempt)', async (t) => {
  const { runner, request } = setup(t, { FAKE_CLAUDE_ERROR: 'max turns reached' });
  await assert.rejects(runner.run(request), (error) => !(error instanceof RunnerUnavailableError) && /max turns reached/.test(error.message)
    && error.usage.costUsd === 0.12);
});

test('API billing must be opted into explicitly', () => {
  assert.equal(childEnv({ ANTHROPIC_API_KEY: 'k' }).ANTHROPIC_API_KEY, undefined);
  assert.equal(childEnv({ ANTHROPIC_API_KEY: 'k', CLAUDE_RUNNER_ALLOW_API_BILLING: '1' }).ANTHROPIC_API_KEY, 'k');
  assert.ok(buildArgs({ agent: { ...research, promptPath: 'p.md' }, instructions: 'x', tools: [] }).includes(''), 'no tools means --tools ""');
});

test('agent definitions cannot request write tools', () => {
  for (const agent of loadAgents()) {
    assert.ok((agent.runner.tools ?? []).every((tool) => ['Read', 'Grep', 'Glob', 'WebSearch', 'WebFetch'].includes(tool)), agent.name);
  }
});

test('claude runner keeps a trace of searches and fetches, even when the run times out', async (t) => {
  const { runner, request } = setup(t);
  const { trace } = await runner.run(request);
  assert.deepEqual(trace.summary, { searches: 1, fetches: 1, failedFetches: 1, reads: 0, unanswered: 0 });
  assert.equal(trace.calls[1].target, 'https://www.reddit.com/r/x/');
  assert.match(trace.calls[1].note, /403/);

  const hang = setup(t, { FAKE_CLAUDE_HANG: '1' });
  const quick = { ...hang.request, agent: { ...hang.request.agent, runner: { ...hang.request.agent.runner, timeoutMinutes: 0.02 } } };
  await assert.rejects(hang.runner.run(quick), (error) => /timed out/.test(error.message) && error.trace.summary.fetches === 1);
});

test('a run that times out keeps the tokens the stream showed, marked partial and without a price', async (t) => {
  const hang = setup(t, { FAKE_CLAUDE_HANG: '1' });
  const quick = { ...hang.request, agent: { ...hang.request.agent, runner: { ...hang.request.agent.runner, timeoutMinutes: 0.02 } } };
  const error = await hang.runner.run(quick).then(() => null, (e) => e);
  assert.match(error.message, /timed out/);
  assert.equal(error.usage.partial, true);
  assert.equal(error.usage.costUsd, null);
  assert.equal(error.usage.messages, 2);
  assert.deepEqual(error.usage.tokens, { input_tokens: 6, cache_creation_input_tokens: 1200, cache_read_input_tokens: 1000, output_tokens: 55 });
});

test('usage from stream events counts each message once, keeping its highest token counts', () => {
  const event = (id, output) => JSON.stringify({ type: 'assistant', message: { id, usage: { input_tokens: 1, cache_creation_input_tokens: 10, cache_read_input_tokens: 0, output_tokens: output } } });
  const usage = usageFromEvents([event('a', 3), event('a', 40), event('b', 7), 'not json', JSON.stringify({ type: 'user' })]);
  assert.equal(usage.messages, 2);
  assert.deepEqual(usage.tokens, { input_tokens: 2, cache_creation_input_tokens: 20, cache_read_input_tokens: 0, output_tokens: 47 });
  assert.equal(usageFromEvents([]), null);
});
