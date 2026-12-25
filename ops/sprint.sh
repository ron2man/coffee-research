#!/bin/bash
# The weekly sprint: ticks back to back for MINUTES (default 220), to use what is left of the
# subscription's weekly usage before it resets. Installed by `npm run schedule -- sprint install`;
# by hand: bash ops/sprint.sh 120. Stop early: touch .backoffice/sprint.stop
# Also runs a boost (TICK_BOOST=1, started by ops/tick.sh from data/scheduler/boost.json): the same
# loop, which follows the boost file after every tick, so `npm run boost -- stop --commit` ends it
# and a new `start` extends it.
# - Only one sprint or boost at a time (.backoffice/sprint.lock, holding the process id).
# - Starts a new tick only while time is left, so a tick in progress may run a few minutes past.
# - The weekly sprint's ticks have no run cap; a boost's ticks have its maxRuns (default 40; ops/tick.sh).
# - A boost still running when the weekly sprint starts is asked to stop after its tick in progress
#   (it would hold the night to its cap); the sprint waits up to 20 minutes for it, then takes over.
# - At the usage limit it waits and retries every 15 minutes (a limited run costs nothing:
#   engine/runner/claude.mjs reports it as runner-unavailable).
# - Stops after 3 failed ticks in a row; waits 5 minutes when there is nothing to do.
# Log: .backoffice/sprint.log
set -u
cd "$(dirname "$0")/.." || exit 1
MINUTES="${1:-220}"
END=$(( $(date +%s) + MINUTES * 60 ))
LOG=.backoffice/tick.log; STOP=.backoffice/sprint.stop; OUTLOG=.backoffice/sprint.log; LOCK=.backoffice/sprint.lock
MODE=sprint; [ -n "${TICK_BOOST:-}" ] && MODE=boost
mkdir -p .backoffice
say() { echo "$(date '+%Y-%m-%d %H:%M') $*" | tee -a "$OUTLOG"; }
# mkdir is atomic on every system (macOS has no flock). A lock whose process is gone is stale.
if ! mkdir "$LOCK" 2>/dev/null; then
  OTHER=$(cat "$LOCK/pid" 2>/dev/null || true)
  if [ "$MODE" = sprint ] && [ -n "$OTHER" ] && [ "$(cat "$LOCK/mode" 2>/dev/null)" = boost ] && kill -0 "$OTHER" 2>/dev/null; then
    say "sprint: a boost is running (${OTHER}); asking it to stop after its tick so the sprint runs without a cap"
    touch "$STOP"
    for _ in $(seq 1 40); do kill -0 "$OTHER" 2>/dev/null || break; sleep "${SPRINT_TAKEOVER_POLL:-30}"; done
  fi
  if [ -z "$OTHER" ] || kill -0 "$OTHER" 2>/dev/null; then
    say "$MODE: not started, another sprint or boost is running (${OTHER:-starting})"; exit 0
  fi
  rm -rf "$LOCK"
  mkdir "$LOCK" 2>/dev/null || { say "$MODE: not started, lost the lock to another sprint or boost"; exit 0; }
fi
echo $$ > "$LOCK/pid"
echo "$MODE" > "$LOCK/mode"
trap 'rm -rf "$LOCK"' EXIT
rm -f "$STOP"
export TICK_SPRINT=1
# Minutes left in the boost file (0: none, ended or stopped).
boost_minutes() { local m; m=$(node ops/boost.mjs minutes 2>/dev/null || echo 0); case "$m" in ''|*[!0-9]*) m=0 ;; esac; echo "$m"; }
if [ "$MODE" = boost ]; then
  TICK_BOOST_MAX_RUNS=$(node ops/boost.mjs max-runs 2>/dev/null || echo 40)
  case "$TICK_BOOST_MAX_RUNS" in ''|*[!0-9]*) TICK_BOOST_MAX_RUNS=40 ;; esac
  export TICK_BOOST_MAX_RUNS
fi
say "$MODE: ticks back to back for $MINUTES minutes"
FAILS=0; RAN_COUNT=0
while [ "$(date +%s)" -lt "$END" ]; do
  [ -e "$STOP" ] && { say "stopped by hand"; break; }
  FROM=$(( $( [ -f "$LOG" ] && wc -c < "$LOG" || echo 0) + 1 ))
  bash ops/tick.sh; CODE=$?
  OUT=$(tail -c +"$FROM" "$LOG" 2>/dev/null)
  RAN=$(sed -n 's/^  "ran": "\(.*\)".*/\1/p' <<<"$OUT" | tail -1)
  if [ "$MODE" = boost ]; then
    # Each tick synced main, so the file is current: follow a stop or a new end time.
    LEFT=$(boost_minutes)
    [ "$LEFT" -eq 0 ] && { say "boost ended or stopped (data/scheduler/boost.json)"; break; }
    END=$(( $(date +%s) + LEFT * 60 ))
    # Inside a service with a start timeout (ops/tick.sh sets this), never run past it.
    if [ -n "${TICK_BOOST_HARD_END:-}" ] && [ "$END" -gt "$TICK_BOOST_HARD_END" ]; then END=$TICK_BOOST_HARD_END; fi
  fi
  if grep -qiE 'usage limit|(hit|reached) (your|the) [a-z0-9 -]{0,30}limit' <<<"$OUT"; then
    say "usage limit: $(grep -oiE '(resets|reset) [^"]{0,40}' <<<"$OUT" | head -1 || true); retrying in 15 minutes"
    sleep 900; continue
  fi
  if [ "$CODE" -ne 0 ]; then
    FAILS=$((FAILS + 1))
    say "failed: ${RAN:-tick} ($(sed -n 's/^  "error": "\([^"]\{0,120\}\).*/\1/p' <<<"$OUT" | tail -1))"
    [ "$FAILS" -ge 3 ] && { say "3 failed ticks in a row: stopping"; break; }
    sleep 60; continue
  fi
  FAILS=0
  if [ -n "$RAN" ]; then RAN_COUNT=$((RAN_COUNT + 1)); say "ran $RAN"; else say "nothing to do; next try in 5 minutes"; sleep 300; fi
done
say "$MODE done: $RAN_COUNT agent runs"
