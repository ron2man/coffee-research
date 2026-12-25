// The weekly sprint: ticks back to back before the usage reset (ops/sprint.sh, npm run schedule -- sprint).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseResult } from '../runner/claude.mjs';
import { RunnerUnavailableError } from '../runner/errors.mjs';
import { repoRoot } from '../state/niche.mjs';
import { sprintMinutes, sprintPlist, sprintUnits } from '../../ops/schedule.mjs';

test('the usage limit is runner-unavailable, so it costs an item no attempt', () => {
  // 2026-12-10 22:37: the writer lost attempt 1 to "You've hit your 5-hour limit".
  const limited = JSON.stringify({ type: 'result', subtype: 'success', is_error: true, result: "You've hit your 5-hour limit · resets 2am (Asia/Jerusalem)" });
  assert.throws(() => parseResult(limited), (error) => error instanceof RunnerUnavailableError && /5-hour limit/.test(error.message));
  const weekly = JSON.stringify({ type: 'result', subtype: 'success', is_error: false, result: 'You have reached your weekly usage limit.' });
  assert.throws(() => parseResult(weekly), RunnerUnavailableError);
  const other = JSON.stringify({ type: 'result', subtype: 'error_max_turns', is_error: true, result: 'max turns' });
  assert.throws(() => parseResult(other), (error) => !(error instanceof RunnerUnavailableError));
  assert.deepEqual(parseResult(JSON.stringify({ result: '{"a":1}' })).output, { a: 1 });
});

test('a sprint runs once a week for the hours before the reset, and is never caught up', () => {
  assert.equal(sprintMinutes('22:00', '01:40'), 220);
  assert.equal(sprintMinutes('16:00', '01:40'), 580);
  assert.throws(() => sprintMinutes('22:00', '22:10'), /at least 30/);
  assert.throws(() => sprintMinutes('9pm', '01:40'), /HH:MM/);
  const { service, timer } = sprintUnits({ day: 'thu', from: '22:00', until: '01:40', dir: '/x/bot' });
  assert.match(timer, /^OnCalendar=Thu \*-\*-\* 22:00:00$/m);
  assert.match(timer, /^Persistent=false$/m, 'a missed sprint must not start after the reset');
  assert.match(service, /^ExecStart=\/bin\/bash \/x\/bot\/ops\/sprint\.sh 220$/m);
  assert.match(service, /^TimeoutStartSec=5h$/m);
  assert.throws(() => sprintUnits({ day: 'thursday', from: '22:00', until: '01:40' }), /--day/);
  assert.match(sprintPlist({ day: 'thu', from: '22:00', until: '01:40' }), /<key>Weekday<\/key><integer>4<\/integer><key>Hour<\/key><integer>22<\/integer>/);
});

test('the weekly sprint has no run cap, even when the env file sets one; a boost keeps its cap', () => {
  const sh = readFileSync(join(repoRoot, 'ops', 'tick.sh'), 'utf8');
  const sprintLine = sh.split('\n').find((l) => l.includes('TICK_MAX_RUNS_PER_DAY=Infinity'));
  assert.ok(sprintLine, 'the sprint sets no cap');
  assert.match(sprintLine, /-z "\$\{TICK_BOOST:-\}"/, 'only the weekly sprint, not a boost');
  assert.ok(sh.indexOf('TICK_MAX_RUNS_PER_DAY=Infinity') > sh.indexOf('. "$CONFIG/env"'), 'set after the env file is read');
  assert.match(sh, /-n "\$\{TICK_BOOST:-\}" \]; then export TICK_MAX_RUNS_PER_DAY="\$\{TICK_BOOST_MAX_RUNS:-40\}"/);
  assert.equal(Number('Infinity'), Infinity, 'the tick reads the value with Number()');
});

test('a boost running when the weekly sprint starts is asked to stop, so the night is not capped', () => {
  const sh = readFileSync(join(repoRoot, 'ops', 'sprint.sh'), 'utf8');
  assert.match(sh, /echo "\$MODE" > "\$LOCK\/mode"/, 'the lock says whether a sprint or a boost holds it');
  assert.match(sh, /\[ "\$MODE" = sprint \].*= boost \].*\n\s+say .*\n\s+touch "\$STOP"/, 'the sprint stops a boost');
});
