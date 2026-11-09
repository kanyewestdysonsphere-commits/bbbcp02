#!/usr/bin/env bash
# Every 5 minutes (timer): is the site answering?
#  1. both containers running
#  2. /api/health answers ok inside the app container
#  3. optional: the public URL answers through Cloudflare (LC_PUBLIC_URL)
# Then pings HC_HEALTH_URL (ok or fail). The monitor alerts when pings stop or fail,
# so a dead server is noticed too.
SCRIPT_NAME=health
# shellcheck source=lib.sh
. "$(dirname "$(readlink -f "$0")")/lib.sh"

need docker curl

problems=()

running="$(compose ps --status running --services 2>/dev/null || true)"
for svc in app cloudflared; do
  grep -qx "$svc" <<<"$running" || problems+=("$svc-not-running")
done

if grep -qx app <<<"$running"; then
  if ! out="$(compose exec -T app python /usr/local/lib/lc/health.py 2>/dev/null)"; then
    problems+=("api-health")
  fi
fi

if [ -n "${LC_PUBLIC_URL:-}" ]; then
  if ! curl -fsS -m 15 -o /dev/null -H 'Accept: application/json' "${LC_PUBLIC_URL%/}/api/health"; then
    problems+=("public-url")
  fi
fi

if [ "${#problems[@]}" -eq 0 ]; then
  ping_monitor "${HC_HEALTH_URL:-}" ok "${out:-ok}"
  [ "${1:-}" = "-v" ] && log "ok ${out:-}"
  exit 0
fi

msg="${problems[*]}"
log "FAIL $msg"
ping_monitor "${HC_HEALTH_URL:-}" fail "$msg"
exit 1
