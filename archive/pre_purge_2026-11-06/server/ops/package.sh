#!/usr/bin/env bash
# Build a clean release tarball on the workstation, ready to copy to the VPS.
#
#   bash server/ops/package.sh [OUTPUT_DIR]         (default: current folder)
#   LC_SCAN_EXTRA="word1,word2" bash server/ops/package.sh   extra words that must NOT appear
#
# The tarball holds only what the server needs (server.py, kb, deploy, ops, site), with:
#   - no data, no .env, no .venv, no Finder/macOS metadata (xattrs, ._ files, .DS_Store)
#   - owner/group written as root:root, so no workstation user name travels with it
#   - gzip header without file name or time
#   - a privacy scan: fails if a home path, the local user name, LC_SCAN_EXTRA words,
#     or an e-mail address outside legalconsult.md / example.* appears in any file.
set -Eeuo pipefail
umask 022

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
out_dir="${1:-$PWD}"
mkdir -p "$out_dir"
out_dir="$(cd "$out_dir" && pwd)"
stamp="$(date -u +%Y%m%d-%H%M)"
out="$out_dir/legalconsult-release-$stamp.tar.gz"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
dst="$work/legalconsult"
mkdir -p "$dst/server"

copy() {   # copy SRC_REL (file or folder) into the release
  local rel="$1"
  [ -e "$root/$rel" ] || { echo "missing $rel" >&2; exit 1; }
  mkdir -p "$dst/$(dirname "$rel")"
  rsync -a --no-perms --chmod=Du=rwx,Dgo=rx,Fu=rw,Fgo=r \
    --exclude '.DS_Store' --exclude '._*' --exclude '__pycache__' --exclude '*.pyc' \
    --exclude '.env' --exclude 'local.env' --exclude '.venv' --exclude 'data/' \
    "$root/$rel" "$dst/$(dirname "$rel")/"
}
copy server/server.py
copy server/requirements.txt
copy server/catalog.json
copy server/kb
copy server/deploy
copy server/ops
copy site
chmod 755 "$dst"/server/ops/*.sh "$dst"/server/deploy/entrypoint.sh

# Drop macOS extended attributes (provenance, quarantine, Finder info).
if command -v xattr >/dev/null 2>&1; then xattr -cr "$dst" 2>/dev/null || true; fi

# ---- privacy scan
user="$(id -un)"
mac_home="/Us""ers/"     # split so this file does not match its own scan
pats=("$mac_home" "/home/$user" "$HOME" "$user")
if [ -n "${LC_SCAN_EXTRA:-}" ]; then
  IFS=',' read -r -a extra <<<"$LC_SCAN_EXTRA"
  pats+=("${extra[@]}")
fi
hits=0
for p in "${pats[@]}"; do
  [ -n "$p" ] || continue
  if grep -rIlF -i -- "$p" "$dst" >/dev/null 2>&1; then
    echo "PRIVACY: '$p' found in:" >&2
    grep -rIlF -i -- "$p" "$dst" | sed "s|$work/||" >&2
    hits=1
  fi
done
emails="$(grep -rIhoE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' "$dst" \
  | grep -viE '@(www\.)?legalconsult\.md$|@example\.(com|org|net)$|@anthropic\.com$' | sort -u || true)"
if [ -n "$emails" ]; then
  echo "PRIVACY: e-mail addresses found:" >&2
  echo "$emails" >&2
  hits=1
fi
[ "$hits" -eq 0 ] || { echo "release NOT built. Remove the items above (or adjust the scan) and run again." >&2; exit 1; }

# ---- tar with neutral ownership, no metadata
if tar --version 2>/dev/null | grep -q bsdtar; then
  COPYFILE_DISABLE=1 tar --no-mac-metadata --no-xattrs --no-acls --no-fflags \
    --uid 0 --gid 0 --uname root --gname root -cf - -C "$work" legalconsult | gzip -n -9 >"$out"
else
  tar --owner=0 --group=0 --numeric-owner --no-xattrs --no-acls --sort=name \
    -cf - -C "$work" legalconsult | gzip -n -9 >"$out"
fi

if tar -tvzf "$out" | grep -qiF -- "$user"; then
  rm -f "$out"
  echo "PRIVACY: user name still in tar headers; release removed" >&2
  exit 1
fi

files="$(tar -tzf "$out" | grep -vc '/$')"
sum="$(shasum -a 256 "$out" 2>/dev/null || sha256sum "$out")"
echo "release: $out"
echo "files:   $files"
echo "sha256:  ${sum%% *}"
echo "copy:    scp \"$out\" ops@<server>:/tmp/"
