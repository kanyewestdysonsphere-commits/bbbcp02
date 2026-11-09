#!/usr/bin/env bash
# Shared helpers for the ops scripts. Sourced, not run.
# Settings come from /etc/legalconsult/ops.env (chmod 600); see ops.env.example.
# shellcheck disable=SC2034  # variables are used by the scripts that source this file

set -Eeuo pipefail
umask 077

LC_OPS_ENV="${LC_OPS_ENV:-/etc/legalconsult/ops.env}"
if [ -r "$LC_OPS_ENV" ]; then
  set -a
  # shellcheck disable=SC1090
  . "$LC_OPS_ENV"
  set +a
fi

LC_CODE_DIR="${LC_CODE_DIR:-/opt/legalconsult}"
LC_DATA_DIR="${LC_DATA_DIR:-/srv/legalconsult/data}"
LC_STATE_DIR="${LC_STATE_DIR:-/var/lib/legalconsult}"
LC_LOG_DIR="${LC_LOG_DIR:-/var/log/legalconsult}"
LC_UID="${LC_UID:-10001}"
LC_BACKUP_HOST="${LC_BACKUP_HOST:-lc}"          # fixed restic host name, not the machine's
LC_OPS_DIR="$LC_CODE_DIR/server/ops"
LC_COMPOSE_FILE="$LC_CODE_DIR/server/deploy/compose.yaml"
SCRIPT_NAME="${SCRIPT_NAME:-$(basename "$0" .sh)}"

log() {
  local line
  line="$(date -u +%Y-%m-%dT%H:%M:%SZ) $SCRIPT_NAME $*"
  printf '%s\n' "$line"
  if [ -d "$LC_LOG_DIR" ] && [ -w "$LC_LOG_DIR" ]; then
    printf '%s\n' "$line" >>"$LC_LOG_DIR/ops.log" 2>/dev/null || true
  fi
}

die() {
  log "ERROR $*"
  exit 1
}

need() {
  local c
  for c in "$@"; do
    command -v "$c" >/dev/null 2>&1 || die "missing command: $c"
  done
}

need_root() {
  [ "$(id -u)" -eq 0 ] || die "run as root (sudo)"
}

compose() {
  docker compose -f "$LC_COMPOSE_FILE" "$@"
}

# ping_monitor URL ok|fail|start [message]
# HC_STYLE=healthchecks (default; healthchecks.io or self-hosted Healthchecks)
#         =kuma         (Uptime Kuma push monitor URL, without query string)
ping_monitor() {
  local url="${1:-}" state="$2" msg="${3:-}" full
  [ -n "$url" ] || return 0
  case "${HC_STYLE:-healthchecks}" in
    kuma)
      [ "$state" = "start" ] && return 0
      local st=up
      [ "$state" = "fail" ] && st=down
      full="$url?status=$st&msg=$(printf '%s' "${msg:-$state}" | tr -c 'A-Za-z0-9._-' '_')"
      ;;
    *)
      case "$state" in
        ok) full="$url" ;;
        fail) full="$url/fail" ;;
        start) full="$url/start" ;;
      esac
      ;;
  esac
  if [ -n "$msg" ] && [ "${HC_STYLE:-healthchecks}" != "kuma" ]; then
    curl -fsS -m 10 --retry 3 -o /dev/null --data-raw "$msg" "$full" || log "monitor ping failed ($state)"
  else
    curl -fsS -m 10 --retry 3 -o /dev/null "$full" || log "monitor ping failed ($state)"
  fi
}

restic_ready() {
  need restic
  : "${RESTIC_REPOSITORY:?RESTIC_REPOSITORY not set in $LC_OPS_ENV}"
  if [ -z "${RESTIC_PASSWORD:-}" ] && [ -z "${RESTIC_PASSWORD_FILE:-}" ]; then
    die "set RESTIC_PASSWORD_FILE (preferred) or RESTIC_PASSWORD in $LC_OPS_ENV"
  fi
  export RESTIC_REPOSITORY RESTIC_PASSWORD RESTIC_PASSWORD_FILE AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_DEFAULT_REGION
}

# Run a command as the app's uid, so SQLite side files (-wal/-shm) stay owned by the app.
as_app() {
  setpriv --reuid="$LC_UID" --regid="$LC_UID" --clear-groups -- "$@"
}
