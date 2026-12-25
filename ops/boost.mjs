#!/usr/bin/env node
// A boost: ticks back to back on the scheduler's machine until a set time, started from anywhere by
// committing data/scheduler/boost.json to main. After each hourly tick (which syncs main first),
// ops/tick.sh asks this file how many minutes are left and, if any, starts ops/sprint.sh as a boost.
//
//   npm run boost -- start --hours 3 --reason "..." [--max-runs 60] [--commit]
//   npm run boost -- stop [--commit]              the running boost stops after its current tick
//   npm run boost -- status
//   node ops/boost.mjs minutes                     whole minutes left (0 when none), for ops/tick.sh
//   node ops/boost.mjs max-runs                    the boost's cap on agent runs per rolling 24 hours
//
// Absent, expired, invalid or over-long files mean no boost. Who may start one: docs/operator.md.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { userInfo } from 'node:os';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const MAX_HOURS = 8;
export const DEFAULT_MAX_RUNS = 40; // a boost's cap unless its file sets maxRuns (the weekly sprint has none)
export const MAX_RUNS_LIMIT = 80;
const KEYS = new Set(['until', 'at', 'by', 'reason', 'maxRuns']);

export const boostPath = (dir = root) => join(dir, 'data', 'scheduler', 'boost.json');

/** Problems with a boost record, empty when it is well formed. */
export function boostProblems(boost) {
  if (!boost || typeof boost !== 'object' || Array.isArray(boost)) return ['not a JSON object'];
  const problems = [];
  for (const key of Object.keys(boost)) if (!KEYS.has(key)) problems.push(`unknown field ${key}`);
  for (const key of ['until', 'at']) {
    if (typeof boost[key] !== 'string' || !Number.isFinite(Date.parse(boost[key]))) problems.push(`${key} must be an ISO time`);
  }
  for (const key of ['by', 'reason']) {
    if (typeof boost[key] !== 'string' || !boost[key].trim()) problems.push(`${key} must be a non-empty string`);
  }
  if (boost.maxRuns !== undefined && !(Number.isInteger(boost.maxRuns) && boost.maxRuns >= 1 && boost.maxRuns <= MAX_RUNS_LIMIT)) {
    problems.push(`maxRuns must be a whole number from 1 to ${MAX_RUNS_LIMIT}`);
  }
  if (!problems.length && Date.parse(boost.until) - Date.parse(boost.at) > MAX_HOURS * 3_600_000) {
    problems.push(`until is more than ${MAX_HOURS} hours after at`);
  }
  return problems;
}

/** What a boost record means now: { active, minutes, maxRuns, reason }. */
export function boostState(boost, { now = new Date() } = {}) {
  if (boost === null || boost === undefined) return { active: false, minutes: 0, maxRuns: DEFAULT_MAX_RUNS, reason: 'no boost file' };
  const problems = boostProblems(boost);
  if (problems.length) return { active: false, minutes: 0, maxRuns: DEFAULT_MAX_RUNS, reason: `ignored: ${problems.join('; ')}` };
  const t = now.getTime();
  if (Date.parse(boost.at) - t > 10 * 60_000) return { active: false, minutes: 0, maxRuns: DEFAULT_MAX_RUNS, reason: 'ignored: at is in the future' };
  const left = Date.parse(boost.until) - t;
  const maxRuns = boost.maxRuns ?? DEFAULT_MAX_RUNS;
  if (left < 60_000) return { active: false, minutes: 0, maxRuns, reason: `ended ${boost.until}` };
  // Never more than the cap from now, even if a clock was off when the file was written.
  const minutes = Math.min(Math.floor(left / 60_000), MAX_HOURS * 60);
  return { active: true, minutes, maxRuns, reason: `boost until ${boost.until} (${boost.reason}, by ${boost.by})` };
}

export function readBoost(dir = root) {
  const path = boostPath(dir);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return 'unreadable';
  }
}

function write(dir, boost) {
  const path = boostPath(dir);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(boost, null, 2)}\n`);
  return path;
}

export function startBoost(dir, { hours, reason, by, maxRuns, now = new Date() }) {
  if (!(Number(hours) > 0 && Number(hours) <= MAX_HOURS)) throw new Error(`--hours must be more than 0 and at most ${MAX_HOURS}`);
  const boost = {
    until: new Date(now.getTime() + Math.round(Number(hours) * 3_600_000)).toISOString(),
    at: now.toISOString(),
    by,
    reason: reason ?? '',
    ...(maxRuns === undefined ? {} : { maxRuns: Number(maxRuns) }),
  };
  const problems = boostProblems(boost);
  if (problems.length) throw new Error(problems.join('; '));
  return write(dir, boost);
}

/** Ends a boost: the record stays, with until = now, so status still shows the last one. */
export function stopBoost(dir, { by, now = new Date() }) {
  const previous = readBoost(dir);
  const reason = previous && typeof previous === 'object' && typeof previous.reason === 'string' && previous.reason.trim()
    ? `stopped: ${previous.reason}`.slice(0, 300) : 'stopped';
  return write(dir, { until: now.toISOString(), at: now.toISOString(), by, reason });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command] = process.argv.slice(2);
  if (command === 'minutes' || command === 'max-runs') {
    // Read by ops/tick.sh and ops/sprint.sh: never fails, prints 0 / the default on any problem.
    let state;
    try { const raw = readBoost(root); state = boostState(raw === 'unreadable' ? {} : raw); } catch { state = { minutes: 0, maxRuns: DEFAULT_MAX_RUNS }; }
    console.log(command === 'minutes' ? state.minutes : state.maxRuns);
  } else {
    try {
      const { values, positionals } = parseArgs({
        allowPositionals: true,
        options: { hours: { type: 'string' }, reason: { type: 'string' }, 'max-runs': { type: 'string' }, commit: { type: 'boolean' }, root: { type: 'string' } },
      });
      const dir = values.root ? resolve(values.root) : root;
      const by = process.env.USER ?? userInfo().username;
      if (positionals[0] === 'status') {
        const raw = readBoost(dir);
        const state = boostState(raw === 'unreadable' ? {} : raw);
        console.log(state.active ? `${state.reason}: ${state.minutes} minutes left, up to ${state.maxRuns} agent runs per 24h` : `No boost (${state.reason})`);
      } else if (positionals[0] === 'start' || positionals[0] === 'stop') {
        if (positionals[0] === 'start' && !values.reason) throw new Error('start needs --reason "..."');
        const { withLock } = await import('../engine/scheduler/lock.mjs');
        const { commitInternal, syncMain } = await import('../engine/scheduler/git.mjs');
        const path = await withLock(dir, async () => {
          if (values.commit) syncMain(dir);
          const written = positionals[0] === 'start'
            ? startBoost(dir, { hours: values.hours, reason: values.reason, by, maxRuns: values['max-runs'] })
            : stopBoost(dir, { by });
          const boost = JSON.parse(readFileSync(written, 'utf8'));
          if (values.commit) commitInternal(dir, [written], positionals[0] === 'start' ? `boost(start): until ${boost.until}` : 'boost(stop)');
          return written;
        }, { label: `boost ${positionals[0]}` });
        const state = boostState(JSON.parse(readFileSync(path, 'utf8')));
        console.log(`Wrote ${path}: ${state.active ? `${state.minutes} minutes, up to ${state.maxRuns} agent runs per 24h` : 'no boost'}${values.commit ? ' (committed; the scheduler starts it after its next hourly tick)' : ''}`);
      } else {
        throw new Error('Usage: npm run boost -- start --hours N --reason "..." [--max-runs N] [--commit] | stop [--commit] | status');
      }
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
