#!/usr/bin/env bash
# One-time (and re-runnable) install of the app's ops pieces on the VPS, after
# harden.sh and after the release is unpacked at /opt/legalconsult.
#
#   sudo /opt/legalconsult/server/ops/install.sh
#
# Creates the env files from templates (never overwrites), installs the systemd timers
# (health 5 min, disk hourly, backup nightly, restore drill monthly) and log rotation.
SCRIPT_NAME=install
# shellcheck source=lib.sh
. "$(dirname "$(readlink -f "$0")")/lib.sh"

need_root
need docker systemctl install

[ -f "$LC_COMPOSE_FILE" ] || die "release not found at $LC_CODE_DIR (expected $LC_COMPOSE_FILE)"

getent group lc >/dev/null || groupadd --system --gid "$LC_UID" lc
id lc >/dev/null 2>&1 || useradd --system --uid "$LC_UID" --gid "$LC_UID" --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin lc
install -d -m 700 -o root -g root /etc/legalconsult
install -d -m 700 -o "$LC_UID" -g "$LC_UID" "$LC_DATA_DIR"
install -d -m 700 -o root -g root "$LC_STATE_DIR"
install -d -m 750 -o root -g adm "$LC_LOG_DIR"

seed() {   # seed TEMPLATE TARGET
  if [ -e "$2" ]; then
    log "keep existing $2"
  else
    install -m 600 -o root -g root "$1" "$2"
    log "created $2 from template: EDIT IT"
  fi
}
seed "$LC_CODE_DIR/server/deploy/.env.prod.example" /etc/legalconsult/app.env
seed "$LC_CODE_DIR/server/deploy/cloudflared/tunnel.env.example" /etc/legalconsult/tunnel.env
seed "$LC_OPS_DIR/ops.env.example" /etc/legalconsult/ops.env
chmod 600 /etc/legalconsult/*.env

if [ ! -e /etc/legalconsult/restic.pass ]; then
  ( umask 077; head -c 48 /dev/urandom | base64 | tr -d '\n=+/' >/etc/legalconsult/restic.pass )
  log "generated /etc/legalconsult/restic.pass: copy it into the company password manager NOW"
fi
chmod 600 /etc/legalconsult/restic.pass

chmod 755 "$LC_OPS_DIR"/*.sh
for u in "$LC_OPS_DIR"/systemd/*.service "$LC_OPS_DIR"/systemd/*.timer; do
  install -m 644 "$u" "/etc/systemd/system/$(basename "$u")"
done
install -m 644 "$LC_OPS_DIR/logrotate/legalconsult" /etc/logrotate.d/legalconsult
systemctl daemon-reload
for t in lc-health lc-disk lc-backup lc-restore-test; do
  systemctl enable --now "$t.timer" >/dev/null
done
log "timers enabled: $(systemctl list-timers 'lc-*' --no-legend | wc -l)"

cat <<EOF

Next (RUNBOOK step 5-7):
  sudo nano /etc/legalconsult/app.env      # API key, hosts
  sudo nano /etc/legalconsult/tunnel.env   # TUNNEL_TOKEN
  sudo nano /etc/legalconsult/ops.env      # backup bucket + monitor URLs
  cd $LC_CODE_DIR && sudo docker compose -f server/deploy/compose.yaml up -d --build
  sudo $LC_OPS_DIR/backup.sh --init && sudo $LC_OPS_DIR/backup.sh
EOF
