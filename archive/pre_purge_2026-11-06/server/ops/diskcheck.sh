#!/usr/bin/env bash
# Hourly (timer): alert when a disk passes DISK_ALERT_PCT (default 80) used,
# by space or by inodes. Pings HC_DISK_URL ok or fail.
SCRIPT_NAME=disk
# shellcheck source=lib.sh
. "$(dirname "$(readlink -f "$0")")/lib.sh"

need df curl
limit="${DISK_ALERT_PCT:-80}"
problems=()
report=()

# label=path; only the labels leave the server in monitor pings
for item in "root=/" "data=$LC_DATA_DIR" "docker=/var/lib/docker"; do
  label="${item%%=*}" path="${item#*=}"
  [ -e "$path" ] || continue
  used="$(df -P "$path" | awk 'NR==2 {gsub("%","",$5); print $5}')"
  inodes="$(df -Pi "$path" | awk 'NR==2 {gsub("%","",$5); print $5}')"
  case "$inodes" in ''|-|*[!0-9]*) inodes=0 ;; esac
  report+=("$label=${used}%")
  if [ "$used" -ge "$limit" ]; then problems+=("$label space ${used}%"); fi
  if [ "$inodes" -ge "$limit" ]; then problems+=("$label inodes ${inodes}%"); fi
done

if [ "${#problems[@]}" -eq 0 ]; then
  ping_monitor "${HC_DISK_URL:-}" ok "${report[*]}"
  exit 0
fi

msg="${problems[*]}"
log "ALERT $msg (free space: sudo docker system prune -f; journalctl --vacuum-time=14d)"
ping_monitor "${HC_DISK_URL:-}" fail "$msg"
exit 1
