#!/usr/bin/env bash
# The consultant's admin key (admin.html asks for it).
#   sudo ops/admin-key.sh show     print the current key once (copy it to the password manager)
#   sudo ops/admin-key.sh rotate   make a new key, restart the app, print the new key
# If LC_ADMIN_KEY is set in /etc/legalconsult/app.env, that value wins: change it there.
SCRIPT_NAME=admin-key
# shellcheck source=lib.sh
. "$(dirname "$(readlink -f "$0")")/lib.sh"

need_root
f="$LC_DATA_DIR/admin_key"

if grep -qE '^[[:space:]]*LC_ADMIN_KEY=.+' /etc/legalconsult/app.env 2>/dev/null; then
  die "LC_ADMIN_KEY is set in /etc/legalconsult/app.env; edit it there, then: docker compose ... up -d --force-recreate app"
fi

case "${1:-}" in
  show)
    [ -f "$f" ] || die "no key yet: start the app once"
    cat "$f"; echo
    ;;
  rotate)
    rm -f "$f"
    compose restart app
    for _ in $(seq 1 20); do [ -s "$f" ] && break; sleep 1; done
    [ -s "$f" ] || die "app did not create a new key"
    log "admin key rotated"
    cat "$f"; echo
    ;;
  *) sed -n '2,5p' "$0"; exit 2 ;;
esac
