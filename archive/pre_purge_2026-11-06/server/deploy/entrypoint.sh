#!/bin/sh
# Container start: a few container-specific guards, seed the catalogue, then run.
# The full config check is server.py's own (LC_ENV=prod refuses unsafe settings).
set -eu

fail() {
  printf '{"ev":"config_error","msg":"%s"}\n' "$1" >&2
  exit 64
}

case "${LC_HOST:-127.0.0.1}" in
  127.0.0.1|localhost|::1) ;;
  *) [ -n "${LC_HOSTS:-}" ] || fail "LC_HOSTS must be set when LC_HOST is not loopback (otherwise any Host header is accepted)" ;;
esac

data="${LC_DATA:-/data}"
[ -d "$data" ] && [ -w "$data" ] || fail "data folder missing or not writable by uid $(id -u)"

# The live catalogue lives with the data (admin edits prices). First start: copy the seed.
cat_file="${LC_CATALOG:-}"
seed="${LC_CATALOG_SEED:-/app/server/catalog.seed.json}"
if [ -n "$cat_file" ] && [ ! -e "$cat_file" ] && [ -f "$seed" ]; then
  cp "$seed" "$cat_file"
  chmod 600 "$cat_file"
  printf '{"ev":"catalog_seeded"}\n'
fi

exec "$@"
