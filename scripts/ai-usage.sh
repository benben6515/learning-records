#!/bin/bash
# ai-usage — terminal dashboard for AI/API quotas, remaining-as-HP bars
#
# Usage:
#   ai-usage                  full dashboard
#   ai-usage --oneline        one-line summary (status bars, herdr panes)
#   ai-usage --loop [minutes] auto-refresh view (default 5 min)
#   ai-usage --color=auto|always|never   (also honors NO_COLOR / TERM=dumb)
#
# Data: single GET https://api.benben.me/usage (no auth, no cache).
# Quota bars show REMAINING share ("HP left"); the TIME PROGRESS section
# shows how much of the year/month/week/day has elapsed.
# Requires: curl, jq. BSD date (macOS).
#
# Exit codes:
#   0 = success
#   1 = fetch failure / missing jq
#
# shortcut: label heuristics (camelCase split; short first word -> caps) may
# misname exotic keys; AI_USAGE_URL env overrides the endpoint for testing.

set -uo pipefail

API_URL="${AI_USAGE_URL:-https://api.benben.me/usage}"
FETCH_TIMEOUT=10
LOOP_MINUTES=5
BAR_W=16
LABEL_W=16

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
      LOOP_MINUTES=$1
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
  C_BOLD=$'\033[1m'
  C_DIM=$'\033[2m'
  C_RESET=$'\033[0m'
else
  C_RED='' C_GREEN='' C_YELLOW='' C_BOLD='' C_DIM='' C_RESET=''
fi

if [ -n "${AI_USAGE_DEBUG:-}" ]; then
  printf "DEBUG: MODE=%s LOOP=%smin URL=%s COLOR=%s\n" \
    "$MODE" "$LOOP_MINUTES" "$API_URL" "$COLOR_MODE" >&2
fi

die() {
  printf "${C_RED}ai-usage: %s${C_RESET}\n" "$1" >&2
  exit 1
}

command -v jq >/dev/null 2>&1 || die "jq is required (brew install jq)"

DATA_FILE=$(mktemp "${TMPDIR:-/tmp}/ai-usage-XXXXXX")
trap 'rm -f "$DATA_FILE"' EXIT

hr() {
  local n=$1 line=''
  while [ ${#line} -lt "$n" ]; do line="${line}─"; done
  printf '%s' "$line"
}

# Fetch fresh JSON into $DATA_FILE. No cache: own API, 5-min cadence.
fetch_data() {
  local JSON
  JSON=$(curl -sf --max-time "$FETCH_TIMEOUT" "$API_URL") || return 1
  printf '%s' "$JSON" | jq -e 'type == "array"' >/dev/null 2>&1 || return 1
  printf '%s' "$JSON" >"$DATA_FILE"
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
  if $mode == "flat" then
    .[] | (.name // "?") as $name |
    (if .configured == false then "CFG\u001f\($name)\u001f0\u001f"
     else "CFG\u001f\($name)\u001f1\u001f\(.level // "")" end),
    (if .configured == false then empty
     elif (.windows | type) == "array" then
       .windows[] |
       "USE\u001f\($name)\u001f\(.name // "window")\u001f\(rpct)\u001f\(.used // "")\u001f\(.remaining // "")\u001f\(.total // "")\u001f\(.unit // "")\u001f\(.resetAt // "")"
     else
       to_entries[] | select(.value | isu) |
       "USE\u001f\($name)\u001f\(.key)\u001f\(.value | rpct)\u001f\(.value.used // "")\u001f\(.value.remaining // "")\u001f\(.value.total // "")\u001f\(.value.unit // "")\u001f\(.value.resetAt // "")"
     end)
  else
    .[] | (.name // "?") as $name |
    ([us[] | rpct | select(. >= 0)] | min) as $mp |
    ([us[] | select((.unit // "") == "USD") | .remaining][0]) as $usd |
    (if .configured == false then "\($name)\tnotcfg"
     elif $mp != null then "\($name)\tPCT\t\($mp)"
     elif $usd != null then "\($name)\tUSD\t\($usd)"
     else empty end)
  end
'

flatten() { jq -r --arg mode flat "$JQ_PROG" "$DATA_FILE"; }
summary() { jq -r --arg mode oneline "$JQ_PROG" "$DATA_FILE"; }

# "mcpMonthly" -> "MCP monthly", "hour" -> "Hour", "rolling" -> "Rolling".
labelize() {
  printf '%s' "$1" | sed -E 's/([a-z0-9])([A-Z])/\1 \2/g' | awk '{
    n = split($0, w, " ")
    for (i = 2; i <= n; i++) w[i] = tolower(w[i])
    if (length(w[1]) <= 3) w[1] = toupper(w[1])
    else w[1] = toupper(substr(w[1], 1, 1)) substr(w[1], 2)
    out = w[1]
    for (i = 2; i <= n; i++) out = out " " w[i]
    print out
  }'
}

# "$1" resetAt ISO (UTC, Z suffix) -> "resets 12-20 20:52 · in 10d 17h"
reset_line() {
  local iso=${1%%.*} r_epoch r_local secs m h label
  r_epoch=$(date -j -u -f "%Y-%m-%dT%H:%M:%S" "$iso" "+%s" 2>/dev/null) || {
    printf 'resets %s' "$iso"
    return
  }
  r_local=$(date -r "$r_epoch" "+%m-%d %H:%M")
  secs=$((r_epoch - $(date +%s)))
  if [ "$secs" -lt 60 ]; then
    label="soon"
  else
    m=$((secs / 60))
    h=$((m / 60))
    m=$((m % 60))
    if [ "$h" -ge 24 ]; then label="$((h / 24))d $((h % 24))h"; elif [ "$h" -gt 0 ]; then label="${h}h ${m}m"; else label="${m}m"; fi
  fi
  printf 'resets %s · in %s' "$r_local" "$label"
}

# $1 = remaining percent -> solid/empty cells (plain, uncolored)
bar_of() {
  local pct=$1 n fill='' empty='' i
  n=$(((pct * BAR_W + 50) / 100))
  [ "$n" -lt 0 ] && n=0
  [ "$n" -gt "$BAR_W" ] && n=$BAR_W
  i=$n
  while [ "$i" -gt 0 ]; do fill="${fill}█"; i=$((i - 1)); done
  i=$((BAR_W - n))
  while [ "$i" -gt 0 ]; do empty="${empty}░"; i=$((i - 1)); done
  printf '%s' "$fill$empty"
}

color_for() { # remaining pct
  if [ "$1" -gt 50 ]; then printf '%s' "$C_GREEN"
  elif [ "$1" -ge 20 ]; then printf '%s' "$C_YELLOW"
  else printf '%s' "$C_RED"
  fi
}

colored_bar() { # $1 = remaining pct
  local c
  c=$(color_for "$1")
  printf '%s%s%s' "$c" "$(bar_of "$1")" "$C_RESET"
}

epoch_of() { date -j -f "%Y-%m-%d %H:%M:%S" "$1 00:00:00" "+%s"; }

print_section() {
  printf "${C_BOLD}▌ %s${C_RESET}" "$1"
  [ -n "${2:-}" ] && printf "  ${C_DIM}%s${C_RESET}" "$2"
  printf '\n'
  printf "${C_DIM}%s${C_RESET}\n" "$(hr 56)"
}

# --- TIME PROGRESS: how much of year/month/week/day has elapsed ---
print_time_progress() {
  local now y0 y1 m0 m1 d0 d1 w0 w1 pct lbl
  now=$(date +%s)
  y0=$(epoch_of "$(date +%Y)-01-01")
  y1=$(epoch_of "$(( $(date +%Y) + 1 ))-01-01")
  m0=$(epoch_of "$(date +%Y-%m-01)")
  m1=$(date -j -v1d -v+1m -v0H -v0M -v0S -f "%Y-%m-%d" "$(date +%Y-%m-01)" "+%s")
  d0=$(epoch_of "$(date +%Y-%m-%d)")
  d1=$((d0 + 86400))
  w0=$(date -j -v-$(( ($(date +%w) + 6) % 7 ))d -v0H -v0M -v0S "+%s")
  w1=$((w0 + 604800))
  print_section "TIME PROGRESS"
  for spec in \
    "Year [ $(date +%Y) ]|$y0|$y1" \
    "Month [ $(date +%b). ]|$m0|$m1" \
    "Week [ $(date +%a). ]|$w0|$w1" \
    "Day [ $(date +%-d) ]|$d0|$d1"; do
    IFS='|' read -r lbl start end <<<"$spec"
    pct=$(( (now - start) * 100 / (end - start) ))
    [ "$pct" -lt 0 ] && pct=0
    [ "$pct" -gt 100 ] && pct=100
    printf "  %-${LABEL_W}s %4s [%s]\n" "$lbl" "${pct}%" "$(bar_of "$pct")"
  done
}

# Absolute numbers shown right of the bar (dim, no leading spaces).
abs_text() { # $1=used $2=remaining $3=total $4=unit
  local rem=$2 abs=""
  if [ -n "$3" ]; then
    [ -z "$rem" ] && rem=$(($3 - ${1:-0}))
    abs="${rem}/${3}"
    [ -n "$4" ] && abs="$abs $4"
  elif [ "$4" = "USD" ]; then
    abs=$(printf '$%.2f left' "${rem:-0}")
  elif [ -n "$4" ] && [ -n "$rem" ]; then
    abs="$rem $4 left"
  fi
  [ -n "$abs" ] && printf '%s' "${C_DIM}$abs${C_RESET}"
  return 0
}

render() {
  local tag pname f3 f4 f5 f6 f7 f8 f9 label rpct used rem total unit resetAt
  printf '%s\n' ""
  printf "${C_BOLD}ai-usage${C_RESET}  ${C_DIM}•${C_RESET}  ${C_BOLD}%s${C_RESET}" "$(date '+%Y-%m-%d %H:%M')"
  if [ "$MODE" = "loop" ]; then
    printf "  ${C_DIM}•  refresh %smin${C_RESET}" "$LOOP_MINUTES"
  fi
  printf '\n\n'

  print_time_progress
  echo ""

  # \x1f separator: not IFS-whitespace, so empty fields survive `read`.
  while IFS=$'\x1f' read -r tag pname f3 f4 f5 f6 f7 f8 f9; do
    [ -z "$tag" ] && continue
    if [ "$tag" = "CFG" ]; then
      echo ""
      if [ "$f3" = "0" ]; then
        print_section "$pname"
        printf "  ${C_RED}not configured${C_RESET}\n"
      else
        print_section "$pname" "$f4"
      fi
    else
      label=$(labelize "$f3")
      rpct=$f4
      used=$f5
      rem=$f6
      total=$f7
      unit=$f8
      resetAt=$f9
      if [ "$rpct" -lt 0 ]; then
        # No percentage (USD balance etc.): text only, no bar.
        printf "  %-${LABEL_W}s %s\n" "$label" "$(abs_text "$used" "$rem" "$total" "$unit")"
      else
        printf "  %-${LABEL_W}s %4s [%s]  %s\n" \
          "$label" "${rpct}%" "$(colored_bar "$rpct")" \
          "$(abs_text "$used" "$rem" "$total" "$unit")"
      fi
      if [ -n "$resetAt" ]; then
        printf "  %-${LABEL_W}s %4s ${C_DIM}%s${C_RESET}\n" '' '' "$(reset_line "$resetAt")"
      fi
    fi
  done <<EOF
$(flatten)
EOF
  return 0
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
    if fetch_data; then
      out=$(render) || out="${C_RED}ai-usage: render error${C_RESET}"
    else
      out="${C_RED}ai-usage: fetch failed, retrying in $LOOP_MINUTES min${C_RESET}"
    fi
    clear
    printf '%s\n' "$out"
    sleep $((LOOP_MINUTES * 60))
  done
fi

fetch_data || die "could not fetch usage from $API_URL"
if [ "$MODE" = "oneline" ]; then
  print_oneline
else
  render
fi
exit 0
