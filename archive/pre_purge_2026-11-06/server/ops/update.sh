#!/usr/bin/env bash
# Put a new release live, with a backup first and automatic rollback if it is unhealthy.
#
#   sudo /opt/legalconsult/server/ops/update.sh /root/legalconsult-release-YYYYMMDD.tar.gz
#   sudo /opt/legalconsult/server/ops/update.sh --rollback     back to the previous release
#   sudo /opt/legalconsult/server/ops/update.sh --restart      re-read env files (after editing app.env)
#
# The release tarball comes from ops/package.sh on the workstation (top folder: legalconsult/).
SCRIPT_NAME=update
# shellcheck source=lib.sh
. "$(dirname "$(readlink -f "$0")")/lib.sh"

need_root
need docker tar

PREV="$LC_CODE_DIR.prev"
NEW="$LC_CODE_DIR.new"

wait_healthy() {
  local _
  for _ in $(seq 1 45); do
    if compose exec -T app python /usr/local/lib/lc/health.py >/dev/null 2>&1; then return 0; fi
    sleep 2
  done
  return 1
}

up() {
  compose up -d --build --remove-orphans
}

case "${1:-}" in
  --restart)
    compose up -d --force-recreate
    if wait_healthy; then log "restarted, healthy"; else die "not healthy after restart: sudo docker compose -f $LC_COMPOSE_FILE logs --tail 50 app"; fi
    exit 0
    ;;
  --rollback)
    [ -d "$PREV" ] || die "no previous release at $PREV"
    rm -rf "$NEW"
    mv "$LC_CODE_DIR" "$NEW"
    mv "$PREV" "$LC_CODE_DIR"
    mv "$NEW" "$PREV"
    if docker image inspect legalconsult-app:previous >/dev/null 2>&1; then
      docker tag legalconsult-app:previous legalconsult-app:current
      compose up -d --remove-orphans
    else
      up
    fi
    if wait_healthy; then log "rolled back, healthy"; else die "rolled back but not healthy"; fi
    exit 0
    ;;
  ""|-h|--help)
    sed -n '2,9p' "$0"; exit 2 ;;
esac

tarball="$1"
[ -f "$tarball" ] || die "no file $tarball"

if [ -n "${RESTIC_REPOSITORY:-}" ]; then
  log "backup before update"
  "$LC_OPS_DIR/backup.sh"
else
  log "WARNING: backups not configured (ops.env); updating without a fresh backup"
fi

rm -rf "$NEW"
install -d -m 755 "$NEW"
tar -xzf "$tarball" -C "$NEW" --no-same-owner
[ -f "$NEW/legalconsult/server/deploy/compose.yaml" ] || die "tarball does not look like a release"
chown -R root:root "$NEW"

if docker image inspect legalconsult-app:current >/dev/null 2>&1; then
  docker tag legalconsult-app:current legalconsult-app:previous
fi

rm -rf "$PREV"
mv "$LC_CODE_DIR" "$PREV"
mv "$NEW/legalconsult" "$LC_CODE_DIR"
rm -rf "$NEW"
chmod 755 "$LC_OPS_DIR"/*.sh

log "building and starting"
if up && wait_healthy; then
  log "update live and healthy (previous release kept in $PREV)"
  # refresh timers/logrotate in case the release changed them
  "$LC_OPS_DIR/install.sh" >/dev/null
  exit 0
fi

log "unhealthy: rolling back"
"$PREV/server/ops/update.sh" --rollback || true
die "update failed and was rolled back; check: sudo docker compose -f $LC_COMPOSE_FILE logs --tail 80 app"
