#!/bin/bash
# API Testing Tool - Postman-like curl wrapper

# ============================================
# CONFIGURATION
# ============================================

# 中央設定（PROD_API 等），可被環境變數覆蓋：BASE_URL=http://... ./api.sh
. "$(dirname "${BASH_SOURCE[0]:-$0}")/env.sh"
BASE_URL="${BASE_URL:-$PROD_API}"

# Auth Token：從 .token 讀取（已 gitignore），或 TOKEN 環境變數覆蓋
TOKEN="${TOKEN:-$(cat "$(dirname "${BASH_SOURCE[0]:-$0}")/.token" 2>/dev/null)}"
[ -n "$TOKEN" ] || echo "提醒：找不到 .token，Request 會 401。把 JWT 存進 0-scripts/.token" >&2

# Default headers
CONTENT_TYPE="application/json"

# Output options
VERBOSE=false
SHOW_HEADERS=false

# ============================================
# COLORS
# ============================================
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
# RED='\033[0;31m'
NC='\033[0m' # No Color

# ============================================
# API REQUEST FUNCTION
# ============================================
api_request() {
  local METHOD=$1
  local ENDPOINT=$2
  local DATA=$3
  local CUSTOM_HEADERS=$4

  # Build curl command
  local CURL_CMD="curl -s"

  # Show headers if requested
  if [ "$SHOW_HEADERS" = true ]; then
    CURL_CMD="$CURL_CMD -i"
  fi

  # Verbose mode
  if [ "$VERBOSE" = true ]; then
    CURL_CMD="$CURL_CMD -v"
  fi

  # Method
  CURL_CMD="$CURL_CMD -X $METHOD"

  # Headers
  CURL_CMD="$CURL_CMD -H \"Content-Type: $CONTENT_TYPE\""
  CURL_CMD="$CURL_CMD -H \"Authorization: Bearer $TOKEN\""

  # Custom headers (optional)
  if [ -n "$CUSTOM_HEADERS" ]; then
    CURL_CMD="$CURL_CMD $CUSTOM_HEADERS"
  fi

  # Data (for POST, PUT, PATCH)
  if [ -n "$DATA" ] && [[ "$METHOD" =~ ^(POST|PUT|PATCH)$ ]]; then
    CURL_CMD="$CURL_CMD -d '$DATA'"
  fi

  # URL
  CURL_CMD="$CURL_CMD \"${BASE_URL}${ENDPOINT}\""

  # Print request info
  echo -e "${BLUE}===========================================${NC}"
  echo -e "${GREEN}Request:${NC}"
  echo -e "  Method: ${YELLOW}$METHOD${NC}"
  echo -e "  URL: ${YELLOW}${BASE_URL}${ENDPOINT}${NC}"
  if [ -n "$DATA" ]; then
    echo -e "  Data: ${YELLOW}$DATA${NC}"
  fi
  echo -e "${BLUE}===========================================${NC}"
  echo ""

  # Execute request
  eval "$CURL_CMD"
  echo ""
}

# ============================================
# USAGE
# ============================================
usage() {
  echo "Usage: $0 [options]"
  echo ""
  echo "Options:"
  echo "  -m, --method METHOD    HTTP method (GET, POST, PUT, PATCH, DELETE)"
  echo "  -e, --endpoint PATH    API endpoint path (e.g., /users)"
  echo "  -d, --data DATA        JSON data for request body"
  echo "  -H, --headers HEADERS  Additional headers (in quotes)"
  echo "  -v, --verbose          Enable verbose mode"
  echo "  -i, --include          Include response headers"
  echo "  -h, --help             Show this help message"
  echo ""
  echo "Examples:"
  echo "  $0 -m GET -e /machine/opcuaSwitch"
  echo "  $0 -m POST -e /users -d '{\"name\":\"John\"}'"
  echo "  $0 -m PUT -e /users/1 -d '{\"name\":\"John Updated\"}' -i"
  echo "  $0 -m DELETE -e /users/1"
  echo "  $0 -m GET -e '/users?page=1&limit=20'"
  echo "  $0 -m PATCH -e /users/1 -d '{\"status\":\"active\"}'"
  echo "  $0 -m POST -e /auth/login -d '{\"username\":\"admin\",\"password\":\"123456\"}'"
  echo "  $0 -m GET -e /dashboard/stats -v"
  echo "  $0 -m POST -e /machines -d '{\"name\":\"CNC-001\",\"type\":\"cnc\"}'"
  echo "  $0 -m GET -e /alarms"
  echo "  $0 -m PATCH -e /alarms/1/ack -d '{\"acknowledged\":true}'"
  echo "  $0 -m GET -e /machines/1"
  echo "  $0 -m GET -e '/users?search=admin&page=1&limit=10'"
  echo "  $0 --get-switch"
  echo "  $0 --post-switch"
}

# ============================================
# PRESET REQUESTS (Quick Tests)
# ============================================
run_get_switch() {
  echo -e "${GREEN}Testing GET /machine/opcuaSwitch${NC}"
  api_request "GET" "/machine/opcuaSwitch"
}

run_post_switch() {
  echo -e "${GREEN}Testing POST /machine/opcuaSwitch${NC}"
  api_request "POST" "/machine/opcuaSwitch" '{"enable": true}'
}

# ============================================
# MAIN - Parse Arguments
# ============================================
METHOD=""
ENDPOINT=""
DATA=""
CUSTOM_HEADERS=""

while [[ $# -gt 0 ]]; do
  case $1 in
  -m | --method)
    METHOD="$2"
    shift 2
    ;;
  -e | --endpoint)
    ENDPOINT="$2"
    shift 2
    ;;
  -d | --data)
    DATA="$2"
    shift 2
    ;;
  -H | --headers)
    CUSTOM_HEADERS="$2"
    shift 2
    ;;
  -v | --verbose)
    VERBOSE=true
    shift
    ;;
  -i | --include)
    SHOW_HEADERS=true
    shift
    ;;
  -h | --help)
    usage
    exit 0
    ;;
  --get-switch)
    run_get_switch
    exit 0
    ;;
  --post-switch)
    run_post_switch
    exit 0
    ;;
  *)
    echo "Unknown option: $1"
    usage
    exit 1
    ;;
  esac
done

# If method and endpoint provided, run the request
if [ -n "$METHOD" ] && [ -n "$ENDPOINT" ]; then
  api_request "$METHOD" "$ENDPOINT" "$DATA" "$CUSTOM_HEADERS"
else
  # No arguments - show interactive menu or usage
  usage
fi
