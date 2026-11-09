#!/usr/bin/env bash
# Monthly restore drill: restore the latest backup to a scratch folder, prove it opens,
# passes the integrity check, has every table, and is recent. Never touches live data.
SCRIPT_NAME=restore-test
# shellcheck source=lib.sh
. "$(dirname "$(readlink -f "$0")")/lib.sh"

need_root
need python3
restic_ready

MAX_AGE_H="${RESTORE_MAX_AGE_H:-48}"
work="$LC_STATE_DIR/restore-test"

finish() {
  local rc=$?
  rm -rf "$work"
  if [ "$rc" -ne 0 ]; then
    log "FAILED rc=$rc"
    ping_monitor "${HC_RESTORE_URL:-}" fail "restore-test rc=$rc"
  fi
  exit "$rc"
}
trap finish EXIT

ping_monitor "${HC_RESTORE_URL:-}" start
rm -rf "$work"
install -d -m 700 "$work"

age_h="$(restic snapshots --latest 1 --host "$LC_BACKUP_HOST" --json | python3 -I -c '
import json, re, sys
from datetime import datetime, timezone
s = json.load(sys.stdin)
if not s:
    sys.exit("no snapshots")
raw = max(x["time"] for x in s)
t = datetime.fromisoformat(re.sub(r"\.\d+", "", raw).replace("Z", "+00:00"))
print(int((datetime.now(timezone.utc) - t).total_seconds() // 3600))
')"
log "latest snapshot is ${age_h}h old"
[ "$age_h" -le "$MAX_AGE_H" ] || die "latest snapshot older than ${MAX_AGE_H}h"

restic restore latest --host "$LC_BACKUP_HOST" --target "$work" --quiet
db="$(find "$work" -type f -name lc.db -path '*backup-stage*' | head -n1)"
[ -n "$db" ] || die "no lc.db in latest snapshot"
stats="$(python3 -I "$LC_OPS_DIR/sqlite_tool.py" verify "$db")"
log "verify $stats"
kbdb="$(dirname "$db")/kb.db"
if [ -f "$kbdb" ]; then log "verify kb $(python3 -I "$LC_OPS_DIR/sqlite_tool.py" check "$kbdb")"; fi

ping_monitor "${HC_RESTORE_URL:-}" ok "age=${age_h}h $stats"
log "done"
