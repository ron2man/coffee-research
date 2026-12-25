#!/bin/bash
# One scheduled tick: run from launchd (macOS) or cron. Commits internal changes to main.
# Logs to .backoffice/tick.log in the checkout this script lives in.
set -u
SCRIPT="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
cd "$(dirname "$0")/.." || exit 1
# launchd starts jobs with a minimal PATH: add the usual install locations for node, claude and bws.
export PATH="$HOME/.local/bin:$HOME/.claude/local:$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$HOME/.nvm/versions/node/$(ls "$HOME/.nvm/versions/node" 2>/dev/null | tail -1)/bin:/usr/bin:/bin:$PATH"
CONFIG="$HOME/.config/yourcoffeesetup"
# Secrets (search API keys, later affiliate IDs), never in the repo. Two sources:
#  - Bitwarden Secrets Manager: $CONFIG/bws holds BWS_ACCESS_TOKEN (a machine account's token) and
#    BWS_PROJECT_ID. `bws run` fetches the project's secrets and starts the tick with them as
#    environment variables (secret name = variable name, e.g. TAVILY_API_KEY). Nothing is stored.
#  - $CONFIG/env: KEY=value lines. Loaded first, so bws values win where both have a key, and the
#    tick still has these if Bitwarden can't be reached.
if [ -f "$CONFIG/env" ]; then set -a; . "$CONFIG/env"; set +a; fi
# The weekly sprint (ops/sprint.sh) runs ticks back to back before the usage reset with no run cap,
# whatever the env file says: the week's leftover usage is lost at the reset, so only the usage
# window stops it (the project lead's call, 2026-12-25).
if [ -n "${TICK_SPRINT:-}" ] && [ -z "${TICK_BOOST:-}" ]; then export TICK_MAX_RUNS_PER_DAY=Infinity; fi
# A boost (data/scheduler/boost.json) keeps a cap: its own, or the default 40.
if [ -n "${TICK_SPRINT:-}" ] && [ -n "${TICK_BOOST:-}" ]; then export TICK_MAX_RUNS_PER_DAY="${TICK_BOOST_MAX_RUNS:-40}"; fi
# Read without exporting: only bws itself gets the token, never the tick or the agents.
BWS_ACCESS_TOKEN="" BWS_PROJECT_ID=""
if [ -f "$CONFIG/bws" ]; then . "$CONFIG/bws"; fi
mkdir -p .backoffice
{
  # A restarted run (see the end) is marked, so it isn't counted as a second tick.
  echo "=== $(date -u +%Y-%m-%dT%H:%M:%SZ) tick${TICK_SH_RELOADED:+ (restarted with the new ops/tick.sh)} ==="
  WRAP=()
  if [ -n "$BWS_ACCESS_TOKEN" ] && [ -n "$BWS_PROJECT_ID" ]; then
    if ! command -v bws >/dev/null 2>&1; then
      echo "secrets: bws not found on PATH; using $CONFIG/env only"
    elif BWS_ACCESS_TOKEN="$BWS_ACCESS_TOKEN" bws project get "$BWS_PROJECT_ID" >/dev/null 2>&1; then
      echo "secrets: Bitwarden project $BWS_PROJECT_ID"
      WRAP=(env "BWS_ACCESS_TOKEN=$BWS_ACCESS_TOKEN" bws run --project-id "$BWS_PROJECT_ID" --)
    else
      echo "secrets: Bitwarden not reachable or token refused; using $CONFIG/env only"
    fi
  fi
  # ${WRAP[@]+...}: an empty array is fine under set -u in macOS's bash 3.2 too.
  # Keep the Mac awake while the tick runs: a run that sleeps mid-way loses its network and times out.
  export TICK_SH=1
  if command -v caffeinate >/dev/null 2>&1; then
    caffeinate -is ${WRAP[@]+"${WRAP[@]}"} node engine/scheduler/tick.mjs --commit "$@"
  else
    ${WRAP[@]+"${WRAP[@]}"} node engine/scheduler/tick.mjs --commit "$@"
  fi
  STATUS=$?
  # GA4 settings from code (site/analytics.json): registers new custom dimensions after a change,
  # with the same secrets. Quiet and quick when nothing changed; never fails the tick.
  if [ "$STATUS" = 0 ]; then
    ${WRAP[@]+"${WRAP[@]}"} node ops/analytics.mjs sync --if-changed || echo "analytics: sync failed (npm run analytics -- check)"
  fi
  echo "=== exit $STATUS ==="
} >> .backoffice/tick.log 2>&1
# Exit 75: the tick's sync brought a new version of this script. Start again with it (once), so a
# change here takes effect in the same run rather than the next one.
if [ "$STATUS" = 75 ] && [ -z "${TICK_SH_RELOADED:-}" ]; then
  exec env TICK_SH_RELOADED=1 /bin/bash "$SCRIPT" "$@"
fi
# A boost: data/scheduler/boost.json on main (`npm run boost -- start`, synced by the tick above)
# asks for ticks back to back until a set time. Not from inside a sprint or boost (those call this
# script for each tick); ops/sprint.sh itself refuses to run while another sprint or boost holds
# .backoffice/sprint.lock. Under systemd the boost gets its own transient unit, because this
# service has a start timeout and would kill a long boost; elsewhere (launchd, cron) it takes over
# this process.
if [ "$STATUS" = 0 ] && [ -z "${TICK_SPRINT:-}" ]; then
  BOOST_MINUTES=$(node ops/boost.mjs minutes 2>/dev/null || echo 0)
  case "$BOOST_MINUTES" in ''|*[!0-9]*) BOOST_MINUTES=0 ;; esac
  if [ "$BOOST_MINUTES" -gt 0 ] && [ -d .backoffice/sprint.lock ] && kill -0 "$(cat .backoffice/sprint.lock/pid 2>/dev/null || echo 0)" 2>/dev/null; then
    BOOST_MINUTES=0 # a sprint or boost is already running; it reads the boost file itself
  fi
  if [ "$BOOST_MINUTES" -gt 0 ]; then
    UNIT="$(basename "$PWD" | tr -c 'A-Za-z0-9\n-' '-')-boost"
    if [ -n "${INVOCATION_ID:-}" ] && command -v systemd-run >/dev/null 2>&1 \
      && systemd-run --user --quiet --collect --unit="$UNIT" --working-directory="$PWD" \
        --setenv=PATH="$PATH" --setenv=TICK_BOOST=1 /bin/bash "$PWD/ops/sprint.sh" "$BOOST_MINUTES" >/dev/null 2>&1; then
      echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) boost: started $UNIT for $BOOST_MINUTES minutes (systemctl --user status $UNIT)" >> .backoffice/tick.log
    else
      # Under systemd without systemd-run, stay inside the 3-hour start timeout; the next hourly
      # tick carries on with what is left.
      if [ -n "${INVOCATION_ID:-}" ] && [ "$BOOST_MINUTES" -gt 170 ]; then BOOST_MINUTES=170; fi
      echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) boost: running ticks back to back for $BOOST_MINUTES minutes in this process" >> .backoffice/tick.log
      HARD_END=""; [ -n "${INVOCATION_ID:-}" ] && HARD_END=$(( $(date +%s) + BOOST_MINUTES * 60 ))
      exec env TICK_BOOST=1 TICK_BOOST_HARD_END="$HARD_END" /bin/bash ops/sprint.sh "$BOOST_MINUTES"
    fi
  fi
fi
exit "$STATUS"
