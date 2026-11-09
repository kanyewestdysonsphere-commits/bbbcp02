#!/usr/bin/env bash
# VPS hardening for Debian 12/13 or Ubuntu 22.04/24.04. Idempotent: safe to run again.
# Run as root on a fresh server, logged in with an SSH key:
#
#   USE_TAILSCALE=1 bash harden.sh                 # SSH only over Tailscale (recommended)
#   SSH_ALLOW_FROM=203.0.113.7/32 bash harden.sh   # SSH only from fixed IP(s), comma-separated
#   SSH_ALLOW_ANY=1 bash harden.sh                 # SSH open to the world (fail2ban only; avoid)
#
# Options (env):
#   ADMIN_USER=ops         login user created for you (key-only, sudo)
#   LC_HOSTNAME=lc-prod-1  neutral machine name (no personal names)
#   SWAP_SIZE=2G           swap file size if the machine has no swap
#   REBOOT_TIME=03:30      UTC time for automatic reboots after security updates
#   TS_AUTHKEY=...         optional Tailscale auth key (otherwise a login link is printed)
#
# What it does: UTC + NTP, unattended security upgrades (with reboot), admin user,
# SSH key-only / no root / no passwords, UFW deny-all inbound except SSH (as chosen),
# UFW logging off, fail2ban, Docker (official repo) with capped logs, swap, sysctl,
# journald capped at 30 days, OS telemetry off, state folders.
# Opens NO web ports: the site is reached only through the Cloudflare Tunnel.

set -Eeuo pipefail
umask 022

ADMIN_USER="${ADMIN_USER:-ops}"
LC_HOSTNAME="${LC_HOSTNAME:-lc-prod-1}"
SWAP_SIZE="${SWAP_SIZE:-2G}"
REBOOT_TIME="${REBOOT_TIME:-03:30}"
USE_TAILSCALE="${USE_TAILSCALE:-0}"
SSH_ALLOW_FROM="${SSH_ALLOW_FROM:-}"
SSH_ALLOW_ANY="${SSH_ALLOW_ANY:-0}"
export DEBIAN_FRONTEND=noninteractive

say() { printf '\n== %s\n' "$*"; }
die() { printf '\nERROR: %s\n' "$*" >&2; exit 1; }

# put_file PATH MODE  (content on stdin); returns 0 if changed, 1 if identical
put_file() {
  local path="$1" mode="$2" tmp
  tmp="$(mktemp)"
  cat >"$tmp"
  if [ -f "$path" ] && cmp -s "$tmp" "$path"; then
    rm -f "$tmp"
    return 1
  fi
  install -D -m "$mode" "$tmp" "$path"
  rm -f "$tmp"
  return 0
}

[ "$(id -u)" -eq 0 ] || die "run as root"
[ -r /etc/os-release ] || die "no /etc/os-release"
# shellcheck disable=SC1091
. /etc/os-release
case "${ID:-}" in
  debian|ubuntu) ;;
  *) die "Debian or Ubuntu only (found ${ID:-unknown})" ;;
esac
CODENAME="${VERSION_CODENAME:-}"
[ -n "$CODENAME" ] || die "unknown release codename"

if [ "$USE_TAILSCALE" != "1" ] && [ -z "$SSH_ALLOW_FROM" ] && [ "$SSH_ALLOW_ANY" != "1" ]; then
  die "choose how SSH is reached: USE_TAILSCALE=1, or SSH_ALLOW_FROM=<ip/cidr>, or SSH_ALLOW_ANY=1"
fi

# ------------------------------------------------------------------ packages
say "packages"
apt-get update -qq
apt-get install -y -qq ca-certificates curl gnupg ufw fail2ban python3 python3-systemd \
  unattended-upgrades apt-listchanges sqlite3 restic logrotate util-linux >/dev/null

# ------------------------------------------------------------------ time, name
say "timezone UTC, NTP, hostname $LC_HOSTNAME"
timedatectl set-timezone UTC
timedatectl set-ntp true || true
if [ "$(hostname)" != "$LC_HOSTNAME" ]; then
  hostnamectl set-hostname "$LC_HOSTNAME"
fi
if ! grep -qE "^127\.0\.1\.1[[:space:]]+$LC_HOSTNAME\$" /etc/hosts; then
  sed -i '/^127\.0\.1\.1[[:space:]]/d' /etc/hosts
  printf '127.0.1.1 %s\n' "$LC_HOSTNAME" >>/etc/hosts
fi
if [ -d /etc/cloud/cloud.cfg.d ]; then
  put_file /etc/cloud/cloud.cfg.d/99-legalconsult.cfg 0644 <<'EOF' || true
# keep the hostname set by harden.sh
preserve_hostname: true
manage_etc_hosts: false
EOF
fi

# ------------------------------------------------------------------ telemetry off
say "OS telemetry off"
for p in popularity-contest ubuntu-report whoopsie apport; do
  if dpkg -s "$p" >/dev/null 2>&1; then apt-get purge -y -qq "$p" >/dev/null; fi
done
if [ -f /etc/default/motd-news ]; then
  sed -i 's/^ENABLED=.*/ENABLED=0/' /etc/default/motd-news
  systemctl disable --now motd-news.timer >/dev/null 2>&1 || true
fi
if command -v pro >/dev/null 2>&1; then
  pro config set apt_news=false >/dev/null 2>&1 || true
fi

# ------------------------------------------------------------------ unattended upgrades
say "unattended security upgrades (reboot at $REBOOT_TIME UTC when required)"
put_file /etc/apt/apt.conf.d/20auto-upgrades 0644 <<'EOF' || true
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
EOF
put_file /etc/apt/apt.conf.d/52legalconsult-unattended 0644 <<EOF || true
Unattended-Upgrade::Origins-Pattern {
        "origin=Docker";
        "origin=Tailscale";
};
Unattended-Upgrade::Remove-Unused-Kernel-Packages "true";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "$REBOOT_TIME";
EOF
systemctl enable --now unattended-upgrades >/dev/null

# ------------------------------------------------------------------ admin user + SSH keys
say "admin user $ADMIN_USER (key-only, sudo)"
if ! id "$ADMIN_USER" >/dev/null 2>&1; then
  useradd --create-home --shell /bin/bash --groups sudo "$ADMIN_USER"
  passwd -l "$ADMIN_USER" >/dev/null
fi
usermod -aG sudo "$ADMIN_USER"
home="$(getent passwd "$ADMIN_USER" | cut -d: -f6)"
install -d -m 700 -o "$ADMIN_USER" -g "$ADMIN_USER" "$home/.ssh"
ak="$home/.ssh/authorized_keys"
if [ ! -s "$ak" ] && [ -s /root/.ssh/authorized_keys ]; then
  cp /root/.ssh/authorized_keys "$ak"
fi
if [ -f "$ak" ]; then chown "$ADMIN_USER:$ADMIN_USER" "$ak"; chmod 600 "$ak"; fi
grep -qE '^(ssh-ed25519|ecdsa-sha2|ssh-rsa|sk-) ' "$ak" 2>/dev/null \
  || die "no SSH public key for $ADMIN_USER (add one to /root/.ssh/authorized_keys first). Stopping before SSH is locked."
put_file "/etc/sudoers.d/90-$ADMIN_USER" 0440 <<EOF || true
$ADMIN_USER ALL=(ALL) NOPASSWD:ALL
EOF
visudo -cf "/etc/sudoers.d/90-$ADMIN_USER" >/dev/null || die "sudoers check failed"

# ------------------------------------------------------------------ Tailscale (optional)
if [ "$USE_TAILSCALE" = "1" ]; then
  say "Tailscale"
  if ! command -v tailscale >/dev/null 2>&1; then
    curl -fsSL "https://pkgs.tailscale.com/stable/$ID/$CODENAME.noarmor.gpg" -o /usr/share/keyrings/tailscale-archive-keyring.gpg
    curl -fsSL "https://pkgs.tailscale.com/stable/$ID/$CODENAME.tailscale-keyring.list" -o /etc/apt/sources.list.d/tailscale.list
    apt-get update -qq
    apt-get install -y -qq tailscale >/dev/null
  fi
  # No log upload to Tailscale (telemetry off).
  if [ -f /etc/default/tailscaled ] && ! grep -q -- '--no-logs-no-support' /etc/default/tailscaled; then
    sed -i 's/^FLAGS=.*/FLAGS="--no-logs-no-support"/' /etc/default/tailscaled
    grep -q '^FLAGS=' /etc/default/tailscaled || echo 'FLAGS="--no-logs-no-support"' >>/etc/default/tailscaled
    systemctl restart tailscaled
  fi
  systemctl enable --now tailscaled >/dev/null
  if ! tailscale status >/dev/null 2>&1; then
    if [ -n "${TS_AUTHKEY:-}" ]; then
      tailscale up --authkey "$TS_AUTHKEY" --hostname "$LC_HOSTNAME" --ssh=false
    else
      echo "Open the link below in a browser logged into the COMPANY Tailscale account:"
      tailscale up --hostname "$LC_HOSTNAME" --ssh=false
    fi
  fi
  tailscale status >/dev/null 2>&1 || die "Tailscale is not connected; not locking SSH to it"
  echo "Tailscale address: $(tailscale ip -4 2>/dev/null | head -n1)  ← SSH to this from now on"
fi

# ------------------------------------------------------------------ sshd
say "SSH: keys only, no root, no passwords"
# 00- so it wins over cloud-init's 50-cloud-init.conf (first value wins in sshd).
if put_file /etc/ssh/sshd_config.d/00-legalconsult.conf 0644 <<EOF; then ssh_changed=1; else ssh_changed=0; fi
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
AuthenticationMethods publickey
PermitEmptyPasswords no
AllowUsers $ADMIN_USER
MaxAuthTries 3
LoginGraceTime 30
X11Forwarding no
AllowAgentForwarding no
PermitTunnel no
ClientAliveInterval 300
ClientAliveCountMax 2
EOF
grep -qE '^[[:space:]]*Include[[:space:]]+/etc/ssh/sshd_config\.d/' /etc/ssh/sshd_config \
  || sed -i '1i Include /etc/ssh/sshd_config.d/*.conf' /etc/ssh/sshd_config
sshd -t || die "sshd config test failed; nothing reloaded"
if [ "$ssh_changed" = "1" ]; then
  systemctl reload-or-restart ssh 2>/dev/null || systemctl reload-or-restart sshd
fi

# ------------------------------------------------------------------ firewall
say "UFW: deny all inbound, SSH only as chosen"
ufw --force reset >/dev/null
rm -f /etc/ufw/*.rules.20* 2>/dev/null || true
ufw default deny incoming >/dev/null
ufw default allow outgoing >/dev/null
ufw default deny routed >/dev/null
if [ "$USE_TAILSCALE" = "1" ]; then
  ufw allow in on tailscale0 to any port 22 proto tcp comment 'ssh via tailscale' >/dev/null
fi
if [ -n "$SSH_ALLOW_FROM" ]; then
  IFS=',' read -r -a cidrs <<<"$SSH_ALLOW_FROM"
  for c in "${cidrs[@]}"; do
    c="$(echo "$c" | tr -d '[:space:]')"
    if [ -n "$c" ]; then ufw allow from "$c" to any port 22 proto tcp comment 'ssh allow-list' >/dev/null; fi
  done
fi
if [ "$SSH_ALLOW_ANY" = "1" ]; then
  ufw limit 22/tcp comment 'ssh (rate-limited)' >/dev/null
fi
ufw logging off >/dev/null          # no IP addresses in kernel logs
ufw --force enable >/dev/null
ufw status verbose

# ------------------------------------------------------------------ fail2ban
say "fail2ban (sshd)"
put_file /etc/fail2ban/jail.d/legalconsult.local 0644 <<'EOF' || true
[DEFAULT]
bantime  = 1h
findtime = 10m
maxretry = 5
backend  = systemd

[sshd]
enabled = true
port    = ssh
EOF
systemctl enable fail2ban >/dev/null
systemctl restart fail2ban

# ------------------------------------------------------------------ Docker
say "Docker (official repository)"
if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL "https://download.docker.com/linux/$ID/gpg" -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  printf 'deb [arch=%s signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/%s %s stable\n' \
    "$(dpkg --print-architecture)" "$ID" "$CODENAME" >/etc/apt/sources.list.d/docker.list
  apt-get update -qq
  apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin >/dev/null
fi
if put_file /etc/docker/daemon.json 0644 <<'EOF'; then docker_changed=1; else docker_changed=0; fi
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "5" },
  "live-restore": true,
  "no-new-privileges": true,
  "userland-proxy": false,
  "icc": false
}
EOF
systemctl enable docker >/dev/null
if [ "$docker_changed" = "1" ]; then systemctl restart docker; fi
docker compose version >/dev/null || die "docker compose plugin missing"
# Note: Docker-published ports bypass UFW. compose.yaml publishes none, keep it so.

# ------------------------------------------------------------------ swap
say "swap $SWAP_SIZE"
if [ -z "$(swapon --show --noheadings)" ]; then
  if [ ! -f /swapfile ]; then
    fallocate -l "$SWAP_SIZE" /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
    chmod 600 /swapfile
    mkswap /swapfile >/dev/null
  fi
  swapon /swapfile
fi
grep -qE '^/swapfile[[:space:]]' /etc/fstab || echo '/swapfile none swap sw 0 0' >>/etc/fstab

# ------------------------------------------------------------------ kernel settings
say "sysctl"
put_file /etc/sysctl.d/90-legalconsult.conf 0644 <<'EOF' || true
vm.swappiness = 10
kernel.kptr_restrict = 2
kernel.dmesg_restrict = 1
kernel.unprivileged_bpf_disabled = 1
fs.protected_hardlinks = 1
fs.protected_symlinks = 1
net.ipv4.tcp_syncookies = 1
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.all.accept_source_route = 0
net.ipv6.conf.all.accept_redirects = 0
net.ipv6.conf.default.accept_redirects = 0
EOF
sysctl --system >/dev/null

# ------------------------------------------------------------------ journald
say "journald: max 300 MB, 30 days"
if put_file /etc/systemd/journald.conf.d/legalconsult.conf 0644 <<'EOF'; then systemctl restart systemd-journald; fi
[Journal]
SystemMaxUse=300M
MaxRetentionSec=30day
EOF

# ------------------------------------------------------------------ folders for the app
say "folders"
getent group lc >/dev/null || groupadd --system --gid 10001 lc
id lc >/dev/null 2>&1 || useradd --system --uid 10001 --gid 10001 --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin lc
install -d -m 700 -o root -g root /etc/legalconsult
install -d -m 755 -o root -g root /srv/legalconsult
install -d -m 700 -o 10001 -g 10001 /srv/legalconsult/data
install -d -m 700 -o root -g root /var/lib/legalconsult
install -d -m 750 -o root -g adm /var/log/legalconsult

say "done"
cat <<EOF
Next:
  1. Open a NEW terminal and check you can log in:  ssh $ADMIN_USER@<address>
     (keep this session open until that works)
  2. Root login and passwords are now off.
  3. Continue with RUNBOOK step 4 (copy the release, run ops/install.sh).
EOF
