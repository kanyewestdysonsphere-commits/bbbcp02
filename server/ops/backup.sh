#!/usr/bin/env bash
# Nightly encrypted backup: case database + owner knowledge base (kb.db) + admin key + hash secret + curated KB file.
#
#   sudo ops/backup.sh            run a backup now (the timer runs it nightly)
#   sudo ops/backup.sh --init     first time only: create the encrypted repository
#
# How: SQLite online-backup API (consistent while the app runs) → integrity check →
# restic (AES-256, encrypted before upload) → S3-compatible EU bucket.
# Retention: KEEP_DAILY / KEEP_WEEKLY / KEEP_MONTHLY (7 / 4 / 6).
SCRIPT_NAME=backup
# shellcheck source=lib.sh
. "$(dirname "$(readlink -f "$0")")/lib.sh"

need_root
need python3 setpriv curl
restic_ready

if [ "${1:-}" = "--init" ]; then
  if restic cat config >/dev/null 2>&1; then
    log "repository already initialised"
  else
    restic init
    log "repository initialised; store the restic password in the company password manager NOW"
  fi
  exit 0
fi

STAGE="$LC_STATE_DIR/backup-stage"

finish() {
  local rc=$?
  rm -rf "$STAGE"
  if [ "$rc" -ne 0 ]; then
    log "FAILED rc=$rc"
    ping_monitor "${HC_BACKUP_URL:-}" fail "backup rc=$rc"
  fi
  exit "$rc"
}
trap finish EXIT

ping_monitor "${HC_BACKUP_URL:-}" start
[ -f "$LC_DATA_DIR/lc.db" ] || die "no database at $LC_DATA_DIR/lc.db"

rm -rf "$STAGE"
install -d -m 700 -o "$LC_UID" -g "$LC_UID" "$STAGE"

# Snapshot as the app uid: SQLite never leaves root-owned -wal/-shm files beside lc.db.
stats="$(as_app python3 -I "$LC_OPS_DIR/sqlite_tool.py" snapshot "$LC_DATA_DIR/lc.db" "$STAGE/lc.db")"
log "snapshot $stats"
# The owner's documents: a second database, kept apart from client data.
if [ -f "$LC_DATA_DIR/kb.db" ]; then
  kbstats="$(as_app python3 -I "$LC_OPS_DIR/sqlite_tool.py" snapshot "$LC_DATA_DIR/kb.db" "$STAGE/kb.db")"
  log "snapshot kb $kbstats"
fi

# Small files beside the database: admin key, hash secret (e-mail/code hashes).
for f in admin_key secret; do
  if [ -f "$LC_DATA_DIR/$f" ]; then cp -p "$LC_DATA_DIR/$f" "$STAGE/$f"; fi
done
if [ -d "$LC_CODE_DIR/server/kb" ]; then
  cp -rp "$LC_CODE_DIR/server/kb" "$STAGE/kb"
fi
printf '{"at":"%s","snapshot":%s}\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$stats" >"$STAGE/manifest.json"
chown -R root:root "$STAGE"

restic backup --host "$LC_BACKUP_HOST" --tag nightly --one-file-system --no-scan --quiet "$STAGE"
log "uploaded"

restic forget --host "$LC_BACKUP_HOST" --tag nightly \
  --keep-daily "${KEEP_DAILY:-7}" --keep-weekly "${KEEP_WEEKLY:-4}" --keep-monthly "${KEEP_MONTHLY:-6}" \
  --prune --quiet
log "retention applied (${KEEP_DAILY:-7}d/${KEEP_WEEKLY:-4}w/${KEEP_MONTHLY:-6}m)"

# Cheap structure check daily; read back 5% of the data on Sundays.
if [ "$(date -u +%u)" = "7" ]; then
  restic check --read-data-subset=5% --quiet
else
  restic check --quiet
fi
log "repository check ok"

ping_monitor "${HC_BACKUP_URL:-}" ok "$stats"
log "done"
