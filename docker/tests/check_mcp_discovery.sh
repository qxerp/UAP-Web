#!/bin/sh
# Read-only public OAuth discovery smoke test. Never sends credentials.
set -eu
base=${1:-https://nocode.qxerp.com}
base=${base%/}
for route in /.well-known/oauth-protected-resource /.well-known/oauth-protected-resource/mcp /.well-known/oauth-authorization-server; do
    status=$(curl -sS --max-time 15 -o /dev/null -w '%{http_code}' "$base$route")
    printf '%s %s\n' "$status" "$route"
    test "$status" = 200 || exit 1
done
status=$(curl -sS --max-time 15 -o /dev/null -w '%{http_code}' "$base/mcp")
printf '%s /mcp (unauthenticated; expected 401)\n' "$status"
test "$status" = 401
