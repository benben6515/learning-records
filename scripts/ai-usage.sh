#!/bin/bash
# ai-usage — terminal dashboard for AI/API quotas
#
# Usage:
#   ai-usage                  full dashboard (server-rendered via GET /ai-usage)
#   ai-usage --oneline        one-line summary (client-side from GET /usage JSON)
#   ai-usage --loop [minutes] auto-refresh view (default 5 min)
#   ai-usage --color=auto|always|never
#     (dashboard strips ANSI when color is off; honors NO_COLOR / TERM=dumb)
#
# Data sources:
#   dashboard  https://api.benben.me/ai-usage  (env: AI_USAGE_URL)
#   oneline    https://api.benben.me/usage     (env: AI_USAGE_JSON_URL)
# Requires: curl. jq only for --oneline.
#
# Exit codes:
#   0 = success
#   1 = error (fetch failure / missing jq for --oneline / bad args)
#
# Server renders the dashboard; this script only fetches and displays it.

set -uo pipefail

API_URL="${AI_USAGE_URL:-https://api.benben.me/ai-usage}"
JSON_URL="${AI_USAGE_JSON_URL:-https://api.benben.me/usage}"
FETCH_TIMEOUT=10
LOOP_MINUTES=5

# --- Args ---
MODE="dashboard"
COLOR_MODE="auto"
NEXT_IS_LOOP=0
while [ $# -gt 0 ]; do
  case "$1" in
  --color=always) COLOR_MODE="always" ;;
  --color=never) COLOR_MODE="never" ;;
  --color=auto) COLOR_MODE="auto" ;;
  --oneline) MODE="oneline" ;;
  --loop)
    MODE="loop"
    NEXT_IS_LOOP=1
    ;;
  --help | -h)
    sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'
    exit 0
    ;;
  [0-9]*)
    if [ "$NEXT_IS_LOOP" = "1" ]; then
      LOOP_MINUTES=$((10#$1))
      NEXT_IS_LOOP=0
    else
      echo "unexpected argument: $1" >&2
      exit 1
    fi
    ;;
  --*)
    echo "unknown option: $1" >&2
    exit 1
    ;;
  *)
    echo "unexpected argument: $1" >&2
    exit 1
    ;;
  esac
  shift
done

# --- Color mode: same policy as weather.sh (default ON, explicit opt-out;
# capture layers often make stdout a non-tty even in a real terminal) ---
USE_COLOR=1
if [ -n "${NO_COLOR:-}" ] || [ "${TERM:-}" = "dumb" ]; then
  USE_COLOR=0
fi
case "$COLOR_MODE" in
always) USE_COLOR=1 ;;
never) USE_COLOR=0 ;;
esac
if [ "$USE_COLOR" = "1" ]; then
  C_RED=$'\033[0;31m'
  C_GREEN=$'\033[0;32m'
  C_YELLOW=$'\033[0;33m'
  C_BLUE=$'\033[0;34m'
  C_DIM=$'\033[2m'
  C_RESET=$'\033[0m'
else
  C_RED='' C_GREEN='' C_YELLOW='' C_BLUE='' C_DIM='' C_RESET=''
fi

if [ -n "${AI_USAGE_DEBUG:-}" ]; then
  printf "DEBUG: MODE=%s LOOP=%smin URL=%s JSON_URL=%s COLOR=%s\n" \
    "$MODE" "$LOOP_MINUTES" "$API_URL" "$JSON_URL" "$COLOR_MODE" >&2
fi

die() {
  printf "${C_RED}ai-usage: %s${C_RESET}\n" "$1" >&2
  exit 1
}

DATA_FILE=$(mktemp "${TMPDIR:-/tmp}/ai-usage-XXXXXX")
trap 'rm -f "$DATA_FILE"' EXIT

# Fetch JSON into $DATA_FILE (oneline). No cache: own API, 5-min cadence.
fetch_json() {
  local JSON
  JSON=$(curl -sf --max-time "$FETCH_TIMEOUT" "$JSON_URL") || return 1
  printf '%s' "$JSON" | jq -e 'type == "array"' >/dev/null 2>&1 || return 1
  printf '%s' "$JSON" >"$DATA_FILE"
}

# Fetch the server-rendered dashboard. Strip ANSI SGR when color is off.
fetch_dashboard() {
  local BODY
  BODY=$(curl -sf --max-time "$FETCH_TIMEOUT" "$API_URL") || return 1
  if [ "$USE_COLOR" = "0" ]; then
    printf '%s\n' "$BODY" | sed -E $'s/\x1B\\[[0-9;]*[mK]//g'
  else
    printf '%s\n' "$BODY"
  fi
}

# Remaining percent following the web UI's fallback chain.
# -1 = not percentage-able (e.g. USD balance without total).
JQ_PROG='
  def isu: type == "object"
    and ((.resetAt | type) == "string"
      or (.unit | type) == "string"
      or any([.used, .total, .remaining, .usedPercent, .remainingPercent][];
             . != null and type == "number"));
  def rpct:
    if .remainingPercent != null then .remainingPercent
    elif .usedPercent != null then 100 - .usedPercent
    elif ((.total // 0) != 0) then (.remaining // (.total - (.used // 0))) / .total * 100
    elif .unit != null and .total == null
      and .usedPercent == null and .remainingPercent == null then null
    elif .remaining != null then (if .remaining > 0 then 100 else 0 end)
    else null end
    | (if . == null then -1 else round end);
  def us:
    if .configured == false then []
    elif (.windows | type) == "array" then .windows
    else [to_entries[] | select(.value | isu) | .value]
    end;
  .[] | (.name // "?") as $name |
  ([us[] | rpct | select(. >= 0)] | min) as $mp |
  ([us[] | select((.unit // "") == "USD") | .remaining][0]) as $usd |
  (if .configured == false then "\($name)\tnotcfg"
   elif $mp != null then "\($name)\tPCT\t\($mp)"
   elif $usd != null then "\($name)\tUSD\t\($usd)"
   else empty end)
'

summary() { jq -r "$JQ_PROG" "$DATA_FILE"; }

color_for() { # remaining pct
  if [ "$1" -ge 75 ]; then printf '%s' "$C_GREEN"
  elif [ "$1" -ge 50 ]; then printf '%s' "$C_BLUE"
  elif [ "$1" -ge 25 ]; then printf '%s' "$C_YELLOW"
  else printf '%s' "$C_RED"
  fi
}

print_oneline() {
  local name kind val part="" out=""
  while IFS=$'\t' read -r name kind val; do
    [ -z "$name" ] && continue
    if [ "$kind" = "USD" ]; then
      part=$(printf '%s %s$%.2f%s' "$name" "$C_DIM" "$val" "$C_RESET")
    elif [ "$kind" = "notcfg" ]; then
      part=$(printf '%s %sn/a%s' "$name" "$C_DIM" "$C_RESET")
    elif [ "$kind" = "none" ]; then
      continue
    else
      part=$(printf '%s %s%s%%%s' "$name" "$(color_for "$val")" "$val" "$C_RESET")
    fi
    [ -n "$out" ] && out="$out · "
    out="$out$part"
  done <<EOF
$(summary)
EOF
  printf 'ai-usage · %s\n' "$out"
}

if [ "$MODE" = "loop" ]; then
  while true; do
    if out=$(fetch_dashboard); then
      :
    else
      out="${C_RED}ai-usage: fetch failed, retrying in $LOOP_MINUTES min${C_RESET}"
    fi
    clear
    printf '%s\n' "$out"
    sleep $((LOOP_MINUTES * 60))
  done
fi

if [ "$MODE" = "oneline" ]; then
  command -v jq >/dev/null 2>&1 || die "jq is required (brew install jq)"
  fetch_json || die "could not fetch usage from $JSON_URL"
  print_oneline
else
  fetch_dashboard || die "could not fetch usage from $API_URL"
fi
exit 0
