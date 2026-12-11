#!/bin/bash
# weather — terminal weather dashboard, nerd-font icons, one wttr.in call
#
# Usage:
#   weather [location]        full dashboard (default location: Taoyuan)
#   weather --oneline         one-line summary (status bars, herdr panes)
#   weather --loop [minutes]  auto-refresh view (default 30 min)
#   weather --no-cache        bypass the 10-minute file cache
#   weather --color=auto|always|never   (also honors NO_COLOR / TERM=dumb)
#
# Data: single GET https://wttr.in/<loc>?format=j1 (fallback: wttr.is),
# English descriptions. Cached as JSON in $TMPDIR for 10 minutes.
# Requires: curl, jq. BSD date (macOS).
#
# Exit codes:
#   0 = success
#   1 = fetch failure / missing jq
#
# shortcut: wttr.in silently falls back to IP-located weather for an unknown
# place name, so a typo'd location can't be detected; upgrade if wttr.in ever
# exposes a proper "not found" response for ?format=j1.

set -uo pipefail

TTL=600
DEFAULT_LOCATION="Taoyuan"
FETCH_TIMEOUT=10
LOOP_MINUTES=30

# --- Nerd Font glyphs (nf-weather PUA, emitted as octal UTF-8; bash 3.2-safe) ---
G_SUNNY=$(printf '\356\214\215')
G_PARTLY=$(printf '\356\214\202')
G_CLOUDY=$(printf '\356\214\222')
G_FOG=$(printf '\356\214\223')
G_HAZE=$(printf '\356\216\256')
G_RAIN=$(printf '\356\214\230')
G_SHOWERS=$(printf '\356\214\231')
G_SPRINKLE=$(printf '\356\214\233')
G_THUNDER=$(printf '\356\214\235')
G_SNOW=$(printf '\356\214\232')
G_HAIL=$(printf '\356\214\224')
G_DROPLET=$(printf '\356\215\261')
G_WIND=$(printf '\356\215\213')
G_BARO=$(printf '\356\215\262')
G_UMBRELLA=$(printf '\356\215\274')
G_SUNRISE=$(printf '\356\215\214')
G_SUNSET=$(printf '\356\215\215')
G_MOON_NEW=$(printf '\356\216\215')
G_MOON_WAX_CRES=$(printf '\356\216\220')
G_MOON_FIRSTQ=$(printf '\356\216\224')
G_MOON_WAX_GIB=$(printf '\356\216\227')
G_MOON_FULL=$(printf '\356\216\233')
G_MOON_WAN_GIB=$(printf '\356\216\236')
G_MOON_LASTQ=$(printf '\356\216\242')
G_MOON_WAN_CRES=$(printf '\356\216\245')

# --- Args ---
MODE="dashboard"
COLOR_MODE="auto"
LOCATION=""
NO_CACHE=""
NEXT_IS_LOOP=0
while [ $# -gt 0 ]; do
  case "$1" in
  --color=always) COLOR_MODE="always" ;;
  --color=never) COLOR_MODE="never" ;;
  --color=auto) COLOR_MODE="auto" ;;
  --oneline) MODE="oneline" ;;
  --no-cache) NO_CACHE=1 ;;
  --loop)
    MODE="loop"
    NEXT_IS_LOOP=1
    ;;
  --help | -h)
    sed -n '2,17p' "$0" | sed 's/^# \{0,1\}//'
    exit 0
    ;;
  [0-9]*)
    if [ "$NEXT_IS_LOOP" = "1" ]; then
      LOOP_MINUTES=$((10#$1))
      NEXT_IS_LOOP=0
    else
      LOCATION=$1
    fi
    ;;
  --*)
    echo "unknown option: $1" >&2
    exit 1
    ;;
  *)
    LOCATION=$1
    ;;
  esac
  shift
done

# --- Color mode: same policy as check-health.sh (default ON, explicit opt-out;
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
  C_BOLD=$'\033[1m'
  C_DIM=$'\033[2m'
  C_RESET=$'\033[0m'
  C_SUNNY=$'\033[0;33m'
  C_PARTLY=$'\033[0;93m'
  C_THUNDER=$'\033[0;93m'
  C_CLOUDY=$'\033[0;37m'
  C_FOG=$'\033[0;37m'
  C_HAZE=$'\033[0;37m'
  C_SPRINKLE=$'\033[0;36m'
  C_SHOWERS=$'\033[0;34m'
  C_RAIN=$'\033[0;34m'
  C_SNOW=$'\033[0;97m'
  C_HAIL=$'\033[0;97m'
  C_DROPLET=$'\033[0;36m'
  C_WIND=$'\033[0;37m'
  C_BARO=$'\033[0;35m'
  C_SUNRISE=$'\033[0;33m'
  C_SUNSET=$'\033[0;33m'
  C_MOON=$'\033[0;97m'
else
  C_RED='' C_BOLD='' C_DIM='' C_RESET=''
  C_SUNNY='' C_PARTLY='' C_THUNDER='' C_CLOUDY='' C_FOG='' C_HAZE=''
  C_SPRINKLE='' C_SHOWERS='' C_RAIN='' C_SNOW='' C_HAIL=''
  C_DROPLET='' C_WIND='' C_BARO='' C_SUNRISE='' C_SUNSET='' C_MOON=''
fi

if [ -n "${WEATHER_DEBUG:-}" ]; then
  printf "DEBUG: MODE=%s LOCATION=%s CACHE=%s LOOP=%smin COLOR=%s\n" \
    "$MODE" "${LOCATION:-$DEFAULT_LOCATION}" "${NO_CACHE:-0}" "$LOOP_MINUTES" "${COLOR_MODE:-auto}" >&2
fi

hr() {
  local n=$1 line=''
  while [ ${#line} -lt "$n" ]; do line="${line}─"; done
  printf '%s' "$line"
}

# Map an (already lowercased) WWO weather description to a glyph.
icon_for() {
  local d=$1
  case "$d" in
  *thunder*) echo "${C_THUNDER}${G_THUNDER}${C_RESET}" ;;
  *snow*) echo "${C_SNOW}${G_SNOW}${C_RESET}" ;;
  *sleet* | *hail* | *ice*) echo "${C_HAIL}${G_HAIL}${C_RESET}" ;;
  *drizzle*) echo "${C_SPRINKLE}${G_SPRINKLE}${C_RESET}" ;;
  *shower*) echo "${C_SHOWERS}${G_SHOWERS}${C_RESET}" ;;
  *rain*) echo "${C_RAIN}${G_RAIN}${C_RESET}" ;;
  *haze* | *dust*) echo "${C_HAZE}${G_HAZE}${C_RESET}" ;;
  *fog* | *mist*) echo "${C_FOG}${G_FOG}${C_RESET}" ;;
  *overcast*) echo "${C_CLOUDY}${G_CLOUDY}${C_RESET}" ;;
  *partly*) echo "${C_PARTLY}${G_PARTLY}${C_RESET}" ;;
  *cloud*) echo "${C_CLOUDY}${G_CLOUDY}${C_RESET}" ;;
  *sunny* | *clear*) echo "${C_SUNNY}${G_SUNNY}${C_RESET}" ;;
  *) echo "$G_CLOUDY" ;;
  esac
}

# "06:28 AM" -> "06:28" (24h)
ampm24() {
  printf '%s\n' "$1" | awk '{
    split($1, t, ":"); ap = $2
    h = t[1] + 0
    if (ap == "PM" && h < 12) h += 12
    if (ap == "AM" && h == 12) h = 0
    printf "%02d:%02d\n", h, t[2]
  }'
}

# "300" (WWO 3-hourly time) -> "03h"
hour_label() {
  printf '%s\n' "$1" | awk '{ printf "%02dh\n", int($1 / 100) }'
}

die() {
  printf "${C_RED}weather: %s${C_RESET}\n" "$1" >&2
  exit 1
}

command -v jq >/dev/null 2>&1 || die "jq is required (brew install jq)"

LOCATION=${LOCATION:-$DEFAULT_LOCATION}
CACHE_DIR=${TMPDIR:-/tmp}
CACHE_KEY=$(printf '%s' "$LOCATION" | tr -c '[:alnum:]' '_' | sed 's/_*$//')
CACHE_FILE="$CACHE_DIR/weather-cache-$CACHE_KEY.json"

# Fetch (or reuse cache) so $CACHE_FILE always holds valid JSON.
ensure_data() {
  if [ -z "$NO_CACHE" ] && [ -f "$CACHE_FILE" ]; then
    file_age=$(( $(date +%s) - $(stat -f %m "$CACHE_FILE") ))
    if [ "$file_age" -lt "$TTL" ]; then
      [ -n "${WEATHER_DEBUG:-}" ] && echo "DEBUG: cache hit ($CACHE_FILE)" >&2
      return 0
    fi
  fi
  local JSON='' domain
  for domain in wttr.in wttr.is; do
    JSON=$(curl -sf --max-time "$FETCH_TIMEOUT" "https://$domain/$LOCATION?format=j1") && break
    JSON=''
  done
  # Validate: must contain today's forecast (unknown place → fetch "succeeds" but is garbage).
  if [ -z "$JSON" ] || ! printf '%s' "$JSON" | jq -e '.weather[0]' >/dev/null 2>&1; then
    return 1
  fi
  printf '%s' "$JSON" >"$CACHE_FILE"
  [ -n "${WEATHER_DEBUG:-}" ] && echo "DEBUG: fetched fresh -> $CACHE_FILE" >&2
  return 0
}

# Extract everything from the cache file and print. Called per iteration in
# loop mode, so it re-reads fresh JSON each time.
render() {
J=$CACHE_FILE

AREA=$(jq -r '.nearest_area[0].areaName[0].value // empty' "$J")
REGION=$(jq -r '.nearest_area[0].region[0].value // empty' "$J")
CUR=$(jq -r '.current_condition[0] | [.temp_C,.FeelsLikeC,.weatherDesc[0].value,.humidity,.winddir16Point,.windspeedKmph,.uvIndex,.pressure] | join("|")' "$J")
HL=$(jq -r '.weather[0] | [.maxtempC,.mintempC] | join("|")' "$J")
ASTRO=$(jq -r '.weather[0].astronomy[0] | [.sunrise,.sunset,.moonrise,.moonset,.moon_phase,.moon_illumination] | join("|")' "$J")

IFS='|' read -r TEMP FEELS DESC HUM WDIR WSPD UV PRESS <<<"$CUR"
IFS='|' read -r TMAX TMIN <<<"$HL"
IFS='|' read -r SUNRISE SUNSET MOONRISE MOONSET MOONPHASE MOONILLUM <<<"$ASTRO"
LOC_DISP=${AREA:-$LOCATION}
[ -n "$REGION" ] && LOC_DISP="$LOC_DISP, $REGION"
ICON=$(icon_for "$(printf '%s' "$DESC" | tr '[:upper:]' '[:lower:]')")

case "$MOONPHASE" in
"New Moon") G_MOON=$G_MOON_NEW ;;
"Waxing Crescent") G_MOON=$G_MOON_WAX_CRES ;;
"First Quarter") G_MOON=$G_MOON_FIRSTQ ;;
"Waxing Gibbous") G_MOON=$G_MOON_WAX_GIB ;;
"Full Moon") G_MOON=$G_MOON_FULL ;;
"Waning Gibbous") G_MOON=$G_MOON_WAN_GIB ;;
"Last Quarter" | "Third Quarter") G_MOON=$G_MOON_LASTQ ;;
"Waning Crescent") G_MOON=$G_MOON_WAN_CRES ;;
*) G_MOON=$G_MOON_FULL ;;
esac

# --- One-line mode ---
if [ "$MODE" = "oneline" ]; then
  printf '%s %s°C H:%s L:%s %s\n' "$ICON" "$TEMP" "$TMAX" "$TMIN" "$DESC"
  return 0
fi

# --- Hourly: next 8 three-hour blocks across today + tomorrow ---
NOW_BUCKET=$(( 10#$(date +%H) / 3 * 3 * 100 ))
HOURLY=$(jq -r --argjson bucket "$NOW_BUCKET" '
  [ (.weather[0].hourly[] | select((.time | tonumber) >= $bucket)),
    (.weather[1].hourly[]) ]
  | .[:8]
  | .[] | [.time, .tempC, .weatherDesc[0].value] | join("|")' "$J")

# --- Forecast: 3 days, one compact line each ---
FORECAST=$(jq -r '.weather[] | [
  .date,
  .maxtempC, .mintempC,
  ([.hourly[] | select(.time == "1200")][0].weatherDesc[0].value) // "—",
  ([.hourly[].precipMM | tonumber] | add)
] | join("|")' "$J")

  print_dashboard
}

print_section() {
  printf "${C_BOLD}▌ %s${C_RESET}\n" "$1"
  printf "${C_DIM}%s${C_RESET}\n" "$(hr 44)"
}

# Visible width of a string that may contain ANSI codes / multibyte chars.
dispw() {
  python3 -c 'import sys, re; print(len(re.sub(r"\033\[[0-9;]*m", "", sys.stdin.read())))'
}

# Print left and right content side by side; left column fixed width.
padline() {
  local left=$1 right=$2 w pad
  w=$(printf '%s' "$left" | dispw)
  pad=$((30 - w))
  [ "$pad" -lt 2 ] && pad=2
  printf '%s%*s%s\n' "$left" "$pad" '' "$right"
}

print_dashboard() {
  echo ""
  printf "${C_BOLD}weather${C_RESET}  ${C_DIM}•${C_RESET}  ${C_BOLD}%s${C_RESET}  ${C_DIM}•  %s${C_RESET}\n" \
    "$LOC_DISP" "$(date '+%Y-%m-%d %H:%M')"
  echo ""

  print_section "CURRENT"
  printf "  %s ${C_BOLD}%s${C_RESET}  ${C_BOLD}+%s°C${C_RESET}  ${C_DIM}(feels %s°)${C_RESET}  ${C_BOLD}H:%s° L:%s°${C_RESET}\n" \
    "$ICON" "$DESC" "$TEMP" "$FEELS" "$TMAX" "$TMIN"
  printf "  ${C_DIM}%s %s%%   %s %s %s km/h   UV %s   %s %s hPa${C_RESET}\n" \
    "${C_DROPLET}${G_DROPLET}${C_RESET}${C_DIM}" "$HUM" \
    "${C_WIND}${G_WIND}${C_RESET}${C_DIM}" "$WDIR" "$WSPD" "$UV" \
    "${C_BARO}${G_BARO}${C_RESET}${C_DIM}" "$PRESS"
  echo ""

  print_section "HOURLY  (next 24h)"
  n=0
  while IFS='|' read -r htime htemp hdesc; do
    [ -z "$htime" ] && continue
    printf '%s' "  ${C_DIM}$(hour_label "$htime")${C_RESET} $(icon_for "$(printf '%s' "$hdesc" | tr '[:upper:]' '[:lower:]')") ${C_BOLD}${htemp}°${C_RESET}"
    n=$((n + 1))
    [ $((n % 4)) -eq 0 ] && printf '\n'
  done <<<"$HOURLY"
  [ $((n % 4)) -ne 0 ] && printf '\n'
  echo ""

  # --- SUN & MOON (left column) + FORECAST (right column), side by side ---
  L1="${C_SUNRISE}${G_SUNRISE}${C_RESET} $(ampm24 "$SUNRISE")  ${C_SUNSET}${G_SUNSET}${C_RESET} $(ampm24 "$SUNSET")"
  L2="${C_DIM}moon↑${C_RESET} $(ampm24 "$MOONRISE")  ${C_DIM}moon↓${C_RESET} $(ampm24 "$MOONSET")"
  L3="${C_MOON}${G_MOON}${C_RESET} $MOONPHASE ${C_DIM}($MOONILLUM%)${C_RESET}"

  RIGHT=()
  while IFS='|' read -r fdate fmax fmin fdesc fprecip; do
    [ -z "$fdate" ] && continue
    wd=$(date -j -f "%Y-%m-%d" "$fdate" "+%a" 2>/dev/null || echo "$fdate")
    ficon=$(icon_for "$(printf '%s' "$fdesc" | tr '[:upper:]' '[:lower:]')")
    precip=$(awk -v p="$fprecip" 'BEGIN{printf "%.1f", p}')
    RIGHT+=("${C_BOLD}${wd}${C_RESET} ${ficon} ${C_DIM}${fmin}°–${fmax}° ${precip}mm${C_RESET}")
  done <<<"$FORECAST"

  padline "${C_BOLD}▌ SUN & MOON${C_RESET}" "${C_BOLD}▌ FORECAST  (3 days)${C_RESET}"
  padline "${C_DIM}$(hr 28)${C_RESET}" "${C_DIM}$(hr 22)${C_RESET}"
  padline " $L1" " ${RIGHT[0]:-}"
  padline " $L2" " ${RIGHT[1]:-}"
  padline " $L3" " ${RIGHT[2]:-}"
  echo ""
}

if [ "$MODE" = "loop" ]; then
  while true; do
    if ensure_data; then
      out=$(render) || out="${C_RED}render error${C_RESET}"
    else
      out="${C_RED}weather: fetch failed, retrying in $LOOP_MINUTES min${C_RESET}"
    fi
    clear
    printf '%s\n' "$out"
    sleep $((LOOP_MINUTES * 60))
  done
fi

ensure_data || die "could not fetch weather for '$LOCATION'"
render
exit 0
