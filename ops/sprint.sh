#!/bin/bash
# The weekly sprint: ticks back to back for MINUTES (default 220), to use what is left of the
# subscription's weekly usage before it resets. Installed by `npm run schedule -- sprint install`;
# by hand: bash ops/sprint.sh 120. Stop early: touch .backoffice/sprint.stop
# - Starts a new tick only while time is left, so a tick in progress may run a few minutes past.
# - Raises the daily cap for its own ticks (TICK_SPRINT_MAX_RUNS, default 40; ops/tick.sh).
# - At the usage limit it waits and retries every 15 minutes (a limited run costs nothing:
#   engine/runner/claude.mjs reports it as runner-unavailable).
# - Stops after 3 failed ticks in a row; waits 5 minutes when there is nothing to do.
# Log: .backoffice/sprint.log
set -u
cd "$(dirname "$0")/.." || exit 1
MINUTES="${1:-220}"
END=$(( $(date +%s) + MINUTES * 60 ))
LOG=.backoffice/tick.log; STOP=.backoffice/sprint.stop; OUTLOG=.backoffice/sprint.log
mkdir -p .backoffice; rm -f "$STOP"
export TICK_SPRINT=1
say() { echo "$(date '+%Y-%m-%d %H:%M') $*" | tee -a "$OUTLOG"; }
say "sprint: ticks back to back for $MINUTES minutes"
FAILS=0; RAN_COUNT=0
while [ "$(date +%s)" -lt "$END" ]; do
  [ -e "$STOP" ] && { say "stopped by hand"; break; }
  FROM=$(( $( [ -f "$LOG" ] && wc -c < "$LOG" || echo 0) + 1 ))
  bash ops/tick.sh; CODE=$?
  OUT=$(tail -c +"$FROM" "$LOG" 2>/dev/null)
  RAN=$(sed -n 's/^  "ran": "\(.*\)".*/\1/p' <<<"$OUT" | tail -1)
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
say "sprint done: $RAN_COUNT agent runs"
