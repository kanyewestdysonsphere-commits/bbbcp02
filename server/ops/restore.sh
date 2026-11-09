#!/usr/bin/env bash
# Restore the case database from the encrypted backup.
#
#   sudo ops/restore.sh --list                  list snapshots (newest last)
#   sudo ops/restore.sh [SNAPSHOT]              restore to a side folder only and check it
#   sudo ops/restore.sh [SNAPSHOT] --live       replace the live database (asks to confirm)
#   options: --with-admin-key  also put back the old admin key
#            --yes             no confirmation prompt (for scripts)
# SNAPSHOT defaults to "latest". The current database is kept in
# $LC_DATA_DIR/pre-restore-<time>/ before anything is replaced.
SCRIPT_NAME=restore
# shellcheck source=lib.sh
. "$(dirname "$(readlink -f "$0")")/lib.sh"

need_root
need python3 setpriv
restic_ready

snap=latest live=0 with_key=0 yes=0
for a in "$@"; do
  case "$a" in
    --list) restic snapshots --host "$LC_BACKUP_HOST"; exit 0 ;;
    --live) live=1 ;;
    --with-admin-key) with_key=1 ;;
    --yes) yes=1 ;;
    -h|--help) sed -n '2,12p' "$0"; exit 0 ;;
    -*) die "unknown option $a" ;;
    *) snap="$a" ;;
  esac
done

ts="$(date -u +%Y%m%dT%H%M%SZ)"
out="$LC_STATE_DIR/restore-$ts"
install -d -m 700 "$out"
restic restore "$snap" --host "$LC_BACKUP_HOST" --target "$out" --quiet
db="$(find "$out" -type f -name lc.db -path '*backup-stage*' | head -n1)"
[ -n "$db" ] || die "no lc.db inside snapshot $snap"
dir="$(dirname "$db")"
stats="$(python3 -I "$LC_OPS_DIR/sqlite_tool.py" verify "$db")"
log "restored $snap to $dir : $stats"
if [ -f "$dir/kb.db" ]; then log "kb $(python3 -I "$LC_OPS_DIR/sqlite_tool.py" check "$dir/kb.db")"; fi
if [ -f "$dir/manifest.json" ]; then log "manifest $(cat "$dir/manifest.json")"; fi

if [ "$live" -eq 0 ]; then
  log "side restore only. Live data untouched. Delete $out when done."
  exit 0
fi

if [ "$yes" -ne 1 ]; then
  printf 'This REPLACES the live database with snapshot %s.\nType RESTORE to continue: ' "$snap"
  read -r answer
  [ "$answer" = "RESTORE" ] || die "cancelled"
fi

log "stopping app"
compose stop app

keep="$LC_DATA_DIR/pre-restore-$ts"
install -d -m 700 -o "$LC_UID" -g "$LC_UID" "$keep"
for f in lc.db lc.db-wal lc.db-shm kb.db kb.db-wal kb.db-shm admin_key secret; do
  if [ -e "$LC_DATA_DIR/$f" ]; then cp -p "$LC_DATA_DIR/$f" "$keep/"; fi
done
rm -f "$LC_DATA_DIR/lc.db" "$LC_DATA_DIR/lc.db-wal" "$LC_DATA_DIR/lc.db-shm"
if [ -f "$dir/kb.db" ]; then
  rm -f "$LC_DATA_DIR/kb.db" "$LC_DATA_DIR/kb.db-wal" "$LC_DATA_DIR/kb.db-shm"
  install -m 600 -o "$LC_UID" -g "$LC_UID" "$dir/kb.db" "$LC_DATA_DIR/kb.db"
fi
install -m 600 -o "$LC_UID" -g "$LC_UID" "$db" "$LC_DATA_DIR/lc.db"
# The hash secret belongs with this database (the hashes match it).
for f in secret; do
  if [ -f "$dir/$f" ]; then install -m 600 -o "$LC_UID" -g "$LC_UID" "$dir/$f" "$LC_DATA_DIR/$f"; fi
done
if [ "$with_key" -eq 1 ] && [ -f "$dir/admin_key" ]; then
  install -m 600 -o "$LC_UID" -g "$LC_UID" "$dir/admin_key" "$LC_DATA_DIR/admin_key"
  log "admin key restored"
fi
log "previous database kept in $keep"

log "starting app"
compose up -d app
for _ in $(seq 1 30); do
  if compose exec -T app python /usr/local/lib/lc/health.py >/dev/null 2>&1; then
    log "app healthy after restore"
    rm -rf "$out"
    exit 0
  fi
  sleep 2
done
die "app not healthy after restore. Roll back: stop app, copy $keep/lc.db back, start app"
