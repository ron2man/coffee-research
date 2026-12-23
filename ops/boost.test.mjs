import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_MAX_RUNS, boostPath, boostProblems, boostState, readBoost, startBoost, stopBoost } from './boost.mjs';

const now = new Date('2026-12-23T12:00:00Z');
const at = (min) => new Date(now.getTime() + min * 60_000).toISOString();

test('boost: minutes left, ended, absent', () => {
  assert.deepEqual(boostState(null, { now }), { active: false, minutes: 0, maxRuns: DEFAULT_MAX_RUNS, reason: 'no boost file' });
  const live = boostState({ until: at(90.5), at: at(-30), by: 'ron', reason: 'leftover usage' }, { now });
  assert.equal(live.active, true);
  assert.equal(live.minutes, 90);
  assert.equal(live.maxRuns, 40);
  assert.equal(boostState({ until: at(-1), at: at(-60), by: 'ron', reason: 'x' }, { now }).minutes, 0);
  assert.equal(boostState({ until: at(0.5), at: at(-60), by: 'ron', reason: 'x' }, { now }).minutes, 0, 'under a minute left is over');
  assert.equal(boostState({ until: at(60), at: at(0), by: 'ron', reason: 'x', maxRuns: 60 }, { now }).maxRuns, 60);
});

test('boost: malformed, over-long or future files are ignored', () => {
  const ignored = (b) => { const s = boostState(b, { now }); assert.equal(s.minutes, 0); assert.match(s.reason, /ignored/); };
  ignored({});
  ignored({ until: 'tonight', at: at(0), by: 'ron', reason: 'x' });
  ignored({ until: at(60), at: at(0), by: '', reason: 'x' });
  ignored({ until: at(60), at: at(0), by: 'ron', reason: 'x', extra: 1 });
  ignored({ until: at(60), at: at(0), by: 'ron', reason: 'x', maxRuns: 500 });
  ignored({ until: at(9 * 60), at: at(0), by: 'ron', reason: 'x' });
  ignored({ until: at(120), at: at(60), by: 'ron', reason: 'x' });
  assert.deepEqual(boostProblems({ until: at(60), at: at(0), by: 'ron', reason: 'x' }), []);
});

test('boost: start writes a valid file, stop ends it and keeps the record', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'boost-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.equal(readBoost(root), null);
  startBoost(root, { hours: 3, reason: 'leftover weekly usage', by: 'operator', maxRuns: '60', now });
  const boost = readBoost(root);
  assert.deepEqual(boost, { until: '2026-12-23T15:00:00.000Z', at: now.toISOString(), by: 'operator', reason: 'leftover weekly usage', maxRuns: 60 });
  assert.equal(boostState(boost, { now }).minutes, 180);
  assert.throws(() => startBoost(root, { hours: 9, reason: 'x', by: 'o', now }), /at most 8/);
  assert.throws(() => startBoost(root, { hours: 2, reason: 'x', by: 'o', maxRuns: 200, now }), /maxRuns/);
  stopBoost(root, { by: 'operator', now: new Date(now.getTime() + 600_000) });
  const stopped = readBoost(root);
  assert.equal(stopped.reason, 'stopped: leftover weekly usage');
  assert.equal(boostState(stopped, { now: new Date(now.getTime() + 600_000) }).minutes, 0);
  writeFileSync(boostPath(root), '{nope');
  assert.equal(readBoost(root), 'unreadable');
});

// ops/sprint.sh with a stand-in tick: the lock, and a boost that follows its file.
function sandbox(t, tickBody) {
  const root = mkdtempSync(join(tmpdir(), 'sprint-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'ops'));
  mkdirSync(join(root, '.backoffice'));
  copyFileSync(new URL('./sprint.sh', import.meta.url), join(root, 'ops', 'sprint.sh'));
  copyFileSync(new URL('./boost.mjs', import.meta.url), join(root, 'ops', 'boost.mjs'));
  writeFileSync(join(root, 'ops', 'tick.sh'), `#!/bin/bash\n${tickBody}\nprintf '  "ran": "writer"\\n' >> .backoffice/tick.log\n`);
  return root;
}
const sprint = (root, env = {}) => spawnSync('/bin/bash', [join(root, 'ops', 'sprint.sh'), '5'], { cwd: root, encoding: 'utf8', env: { ...process.env, ...env }, timeout: 30_000 });

test('sprint.sh: a boost stops once its file is stopped, and releases the lock', (t) => {
  // The stand-in tick plays a stop arriving with the sync: the file says stopped after the first tick.
  const root = sandbox(t, `mkdir -p data/scheduler; echo '{"until":"2026-01-01T00:00:00Z","at":"2026-01-01T00:00:00Z","by":"o","reason":"stopped"}' > data/scheduler/boost.json`);
  const result = sprint(root, { TICK_BOOST: '1' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /boost: ticks back to back/);
  assert.match(result.stdout, /boost ended or stopped/);
  assert.match(result.stdout, /boost done: 0 agent runs/);
  assert.equal(existsSync(join(root, '.backoffice', 'sprint.lock')), false);
});

test('sprint.sh: never two at once; a lock left by a dead process is taken over', (t) => {
  const root = sandbox(t, 'touch .backoffice/sprint.stop');
  mkdirSync(join(root, '.backoffice', 'sprint.lock'));
  writeFileSync(join(root, '.backoffice', 'sprint.lock', 'pid'), `${process.pid}\n`);
  const held = sprint(root);
  assert.match(held.stdout, /sprint: not started, another sprint or boost is running/);
  assert.equal(readFileSync(join(root, '.backoffice', 'sprint.lock', 'pid'), 'utf8').trim(), String(process.pid), 'the holder keeps its lock');
  writeFileSync(join(root, '.backoffice', 'sprint.lock', 'pid'), '999999\n');
  const stale = sprint(root);
  assert.match(stale.stdout, /stopped by hand/);
  assert.equal(existsSync(join(root, '.backoffice', 'sprint.lock')), false);
});
