# LegalConsult.md — Runbook

How to put the site online, keep it running, and fix it when something breaks.
You do every step yourself, top to bottom, once. After that you only need the sections under **Daily life**.

Marks: **[de verificat]** means a name, price or limit taken from the provider's site that may have changed. Check it on the provider's page when you get there.

---

## 0. The sheet

```
 visitor ──https──▶ Cloudflare (DNS, TLS, WAF, bot filter)
                         │  Tunnel: the server dials OUT to Cloudflare, no open web port
                         ▼
 ┌──────────── VPS (EU, in the company's name) ────────────────────────┐
 │  docker: cloudflared ──internal network──▶ app (server.py + site)   │
 │                                              │                      │
 │  /srv/legalconsult/data   lc.db · admin_key · secret · catalog.json │
 │  /etc/legalconsult        app.env · tunnel.env · ops.env (chmod 600)│
 │  timers: health 5 min · disk 1 h · backup 02:15 · restore drill 1st │
 └──────────────────────────────────────────────────┬──────────────────┘
        │ SSH only over Tailscale (or from one fixed IP) │ restic, encrypted
        ▼                                                ▼
   your computer                           S3 bucket, 2nd EU provider
```

Folders on the server:

| Path | What | Who can read |
|---|---|---|
| `/opt/legalconsult` | the code (release) | everyone on the server, written by root |
| `/opt/legalconsult.prev` | the release before the last update | root |
| `/srv/legalconsult/data` | the database and the app's own secrets | the app (uid 10001) and root |
| `/etc/legalconsult` | env files, restic password | root only |
| `/var/log/legalconsult/ops.log` | one line per backup/health/disk event | root, adm |

What is logged: counts, event names and status codes. No IP addresses, no e-mail addresses, no client text. UFW firewall logging is off. Cloudflare keeps its own edge logs on its side; they are listed in the privacy notice.

---

## 1. Shopping list (all in the company's name, paid by the company card)

Use a role address (for example `ops@legalconsult.md`) for every account, never a personal mailbox. Keep every password, key and recovery code in a **company password manager** vault (1Password / Bitwarden business), never in notes or chat.

| # | What | Why | Roughly |
|---|---|---|---|
| 1 | Domain `legalconsult.md` at an accredited `.md` registrar | the address | ≈ €20–40 / year **[de verificat]** |
| 2 | Cloudflare account (Free plan) + Zero Trust (Free) | DNS, TLS, tunnel, WAF | €0 (Zero Trust may ask for a card) |
| 3 | Hetzner Cloud account, company verification | the server | ≈ €5–8 / month for 2 vCPU · 4 GB **[de verificat]** |
| 4 | Object storage at a **second** EU provider (Scaleway, OVHcloud or Backblaze EU) | backups | ≈ €1 / month at this size **[de verificat]** |
| 5 | EU transactional e-mail (Scaleway TEM, Mailgun EU, Brevo) | login codes, notices; **the server refuses to start in prod without it** | ≈ €0–10 / month **[de verificat]** |
| 6 | Anthropic console: organisation in the company's name, two workspaces `legalconsult-beta` and `legalconsult-prod`, a monthly spend limit on each | the AI | usage |
| 7 | Monitoring with "dead-man's switch" checks: healthchecks.io (EU-hosted plan or self-hosted) or Uptime Kuma | alerts | €0 at this size **[de verificat]** |
| 8 | Tailscale account (company identity) — optional but recommended | SSH without an open port | €0 personal/free tier **[de verificat]** |
| 9 | Company password manager | every secret below | ≈ €4 / user / month **[de verificat]** |

Hetzner checks an ID at sign-up (the administrator's document). That ID is seen by Hetzner, not published.

---

## 2. Prepare your computer (once)

1. Make an SSH key **with a neutral label** (the default label would contain your computer's user name):

   ```
   ssh-keygen -t ed25519 -C "lc-ops" -f ~/.ssh/lc_ops
   ```
   Give it a passphrase; store the passphrase in the password manager.
2. Show the public half (you paste it into Hetzner in step 3):

   ```
   cat ~/.ssh/lc_ops.pub
   ```
3. If you use Tailscale: install the Tailscale app on your computer and log in with the **company** account.

---

## 3. Buy the server (Hetzner Cloud)

1. Hetzner Cloud console → **New project** `legalconsult`.
2. **Add Server**:
   - Location: **Falkenstein** or **Nuremberg** (DE) or **Helsinki** (FI).
   - Image: **Debian 13** (or Debian 12 / Ubuntu 24.04).
   - Type: shared vCPU, **2 vCPU · 4 GB RAM · 40 GB disk** (the smallest x86 type with 4 GB) **[de verificat: plan names change]**.
   - Networking: public IPv4 + IPv6 (needed to reach Cloudflare; nothing listens on them).
   - SSH key: paste `lc_ops.pub`, name it `lc-ops`.
   - Name: `lc-prod-1`. No personal names anywhere.
   - Backups (Hetzner's own): optional; our own encrypted backups run anyway.
3. **Firewalls** → Create firewall `lc-fw`:
   - With Tailscale: **no inbound rules at all**.
   - With a fixed IP: one inbound rule, TCP 22, source = your fixed IP.
   - Apply it to `lc-prod-1`. (This is a second wall in front of the server's own firewall.)
4. Write down the server's IPv4 address.

---

## 4. Harden the server

1. Copy the release to the server and log in (first and last time as root):

   On your computer, in the project folder:
   ```
   bash server/ops/package.sh .
   scp -i ~/.ssh/lc_ops legalconsult-release-*.tar.gz root@<IPv4>:/root/
   ssh -i ~/.ssh/lc_ops root@<IPv4>
   ```
   `package.sh` refuses to build if it finds a home-folder path, your computer's user name or an outside e-mail address in any file. Add other words to block, for one run: `LC_SCAN_EXTRA="word1,word2" bash server/ops/package.sh .`

2. On the server, unpack and run the hardening (choose ONE line):

   ```
   mkdir -p /opt && tar -xzf /root/legalconsult-release-*.tar.gz -C /opt --no-same-owner
   USE_TAILSCALE=1 bash /opt/legalconsult/server/ops/harden.sh
   # or:  SSH_ALLOW_FROM=<your.fixed.ip>/32 bash /opt/legalconsult/server/ops/harden.sh
   ```
   With Tailscale it prints a login link: open it in the browser where the **company** Tailscale account is logged in. At the end it prints the server's Tailscale address (`100.x.y.z`).

3. **Keep this window open.** In a new window, check the new login works:

   ```
   ssh -i ~/.ssh/lc_ops ops@100.x.y.z      # Tailscale
   ssh -i ~/.ssh/lc_ops ops@<IPv4>         # fixed-IP variant
   ```
   Only when it works, close the root window. Root login and passwords are now off.

   Optional shortcut in `~/.ssh/config` on your computer:
   ```
   Host lc
     HostName 100.x.y.z
     User ops
     IdentityFile ~/.ssh/lc_ops
   ```
   From now on: `ssh lc`.

What `harden.sh` did: UTC clock, automatic security updates (with a reboot at 03:30 UTC when needed), user `ops` (key only, sudo), SSH keys only and no root, firewall closed except SSH as chosen, fail2ban, Docker, 2 GB swap, kernel settings, logs capped at 30 days, OS telemetry off. Running it again is safe.

**Locked out?** Hetzner console → server → *Rescue* → *Reset root password*, then *Console* (the web screen) and log in as root there. SSH rules do not apply to that screen.

---

## 5. Install the app's pieces

```
sudo /opt/legalconsult/server/ops/install.sh
```
It creates `/etc/legalconsult/app.env`, `tunnel.env`, `ops.env` from templates (only if missing), generates the backup password `/etc/legalconsult/restic.pass`, and turns on the four timers.

**Now copy the backup password into the password manager:**
```
sudo cat /etc/legalconsult/restic.pass
```
Without it, no backup can ever be opened.

---

## 6. Domain and Cloudflare

### 6.1 Domain → Cloudflare
1. Cloudflare dashboard (company account) → **Add a domain** → `legalconsult.md` → Free plan.
2. Cloudflare shows two nameservers (`xxx.ns.cloudflare.com`). At the `.md` registrar, replace the domain's nameservers with these two.
3. Wait until Cloudflare says the domain is **Active** (minutes to 24 h).
4. Registrar: turn on WHOIS privacy if offered; contacts are the company and the role address. DNSSEC: enable it in Cloudflare (DNS → Settings), then paste the DS record at the registrar if it supports DNSSEC.

### 6.2 Create the tunnel and its token
1. Cloudflare **Zero Trust** (one.dash.cloudflare.com) → **Networks → Tunnels → Create a tunnel** → type **Cloudflared** → name `lc-prod` → Save. **[de verificat: menu names move]**
2. On "Install and run a connector" choose **Docker**. The command shown contains `--token eyJ...`. Copy only the long `eyJ...` string. Do not run the command.
3. On the server:
   ```
   sudo nano /etc/legalconsult/tunnel.env
   ```
   → `TUNNEL_TOKEN=eyJ...` → save (Ctrl+O, Enter, Ctrl+X).
4. Back in the dashboard → **Next → Public hostnames**:
   - Subdomain: *(empty)* · Domain: `legalconsult.md` · Service type **HTTP** · URL `app:8421`.
   - Add a second: Subdomain `www` · same domain · HTTP · `app:8421`.
   - Save. Cloudflare creates the DNS records itself.

(Prefer the routes in a file? See `server/deploy/cloudflared/config.yml.example`.)

### 6.3 Cloudflare settings to turn ON
| Where | Setting |
|---|---|
| SSL/TLS → Overview | Mode **Full (strict)** |
| SSL/TLS → Edge Certificates | **Always Use HTTPS** on · **Minimum TLS 1.2** · **TLS 1.3** on · **Automatic HTTPS Rewrites** on |
| Security → Bots | **Bot Fight Mode** on |
| Security → Settings | **Browser Integrity Check** on · Security level Medium |
| Rules → Redirect Rules | `www.legalconsult.md/*` → `https://legalconsult.md/${1}`, 301 |
| DNS → Settings | **DNSSEC** on |

### 6.4 Cloudflare settings to turn OFF (no beacons, no injected scripts)
| Where | Setting |
|---|---|
| Analytics & Logs → Web Analytics | site **disabled**; "automatic setup" off (no RUM beacon) |
| Zaraz | off / not configured |
| Speed → Optimization | **Rocket Loader** off · Cloudflare Fonts off |
| Scrape Shield | **Email Address Obfuscation** off · Hotlink protection may stay on |

The site's Content-Security-Policy blocks injected scripts anyway; turning these off keeps them from even being sent.

### 6.5 Firewall rules (Security → WAF)
Free plan: 5 custom rules and 1 rate-limiting rule **[de verificat]**. Use the expression editor and paste:

**Custom rule 1 — Block odd methods** → action *Block*
```
not http.request.method in {"GET" "HEAD" "POST"}
```
**Custom rule 2 — Deep health stays internal** → *Block*
```
(http.request.uri.path eq "/api/health" and http.request.uri.query contains "deep")
```
**Custom rule 3 — Scanner noise** → *Block*
```
(http.request.uri.path contains "/wp-" or http.request.uri.path contains ".php" or starts_with(http.request.uri.path, "/.") or http.request.uri.path contains "/cgi-bin")
```
**Custom rule 4 — Admin from outside MD/RO gets a challenge** (optional; remove if the consultant travels) → *Managed Challenge*
```
((http.request.uri.path eq "/admin.html" or starts_with(http.request.uri.path, "/api/admin/")) and not ip.geoip.country in {"MD" "RO"})
```
**Rate-limiting rule — logins and questions** → counting by IP · 10 requests per 10 seconds · action *Block* for 10 seconds **[de verificat: free-plan limits]**
```
(http.request.method eq "POST" and (starts_with(http.request.uri.path, "/api/auth/") or http.request.uri.path eq "/api/admin/login" or http.request.uri.path eq "/api/ask"))
```
The app has its own per-address and per-account limits behind this; the edge rule only stops floods before they reach the server.

Optional, stronger: **Zero Trust → Access → Applications → Self-hosted** on `legalconsult.md/admin.html` and `legalconsult.md/api/admin`, policy "emails = the consultant's role address", login by one-time PIN. Then the admin page is not even visible to others.

---

## 7. Fill the settings and start

### 7.1 app.env
```
sudo nano /etc/legalconsult/app.env
```
Every line is explained in the file. Must fill:
- `ANTHROPIC_API_KEY` — from the **prod** workspace (beta server: the beta workspace).
- `LC_SMTP_HOST`, `LC_SMTP_USER`, `LC_SMTP_PASS` — from the mail provider. Port 587 + `starttls`. Add the provider's SPF / DKIM / DMARC records in Cloudflare DNS first, and verify the domain at the provider.
- Leave `LC_HOSTS`, `LC_ORIGINS`, `LC_PUBLIC_URL` as they are unless the domain differs.

### 7.2 ops.env (backups and alerts)
1. Backup bucket at the second provider: create a **private** bucket in an EU region (e.g. `lc-backup-<random>`), and an access key **limited to that bucket**.
2. Monitoring: create four checks, alerting to the role mailbox:

   | Check | Period | Grace |
   |---|---|---|
   | `lc-health` | 5 min | 10 min |
   | `lc-backup` | 1 day | 2 h |
   | `lc-restore` | 31 days | 1 day |
   | `lc-disk` | 1 h | 2 h |
3. ```
   sudo nano /etc/legalconsult/ops.env
   ```
   Fill `RESTIC_REPOSITORY`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`, and the four `HC_*_URL` ping URLs. For Uptime Kuma push monitors also set `HC_STYLE=kuma`.

### 7.3 Start
```
cd /opt/legalconsult
sudo docker compose -f server/deploy/compose.yaml up -d --build
sudo docker compose -f server/deploy/compose.yaml ps
```
Both `app` (healthy) and `cloudflared` should be *running*. If `app` restarts in a loop, read why:
```
sudo docker compose -f server/deploy/compose.yaml logs --tail 40 app
```
Lines starting `config error:` say exactly which setting is wrong. Fix it in `app.env`, then `sudo /opt/legalconsult/server/ops/update.sh --restart`.

Open `https://legalconsult.md` in a browser. Then:
```
sudo /opt/legalconsult/server/ops/healthcheck.sh -v
```
→ `ok {"ok": true, ...}` and the `lc-health` check turns green.

### 7.4 First backup
```
sudo /opt/legalconsult/server/ops/backup.sh --init
sudo /opt/legalconsult/server/ops/backup.sh
sudo /opt/legalconsult/server/ops/restore-test.sh
```
All three end with `done` (or "initialised"); `lc-backup` and `lc-restore` turn green.

---

## 8. First admin login

1. Second factor (do this before the first login):
   ```
   cd /opt/legalconsult
   sudo docker compose -f server/deploy/compose.yaml run --rm --no-deps app python /app/server/server.py totp-secret
   ```
   It prints a `LC_ADMIN_TOTP=...` line and an `otpauth://` line. Put the `otpauth://` line into the consultant's authenticator app (most apps accept it pasted, or make a QR from it **offline**). Put the `LC_ADMIN_TOTP=...` line into `app.env`, then:
   ```
   sudo /opt/legalconsult/server/ops/update.sh --restart
   ```
2. The admin key:
   ```
   sudo /opt/legalconsult/server/ops/admin-key.sh show
   ```
   Copy it into the password manager (shared with the consultant only).
3. Open `https://legalconsult.md/admin.html`, paste the key and the 6-digit code.

---

## Daily life

### Update the code
On your computer, in the project folder:
```
bash server/ops/package.sh .
scp legalconsult-release-*.tar.gz lc:/tmp/
```
On the server:
```
sudo /opt/legalconsult/server/ops/update.sh /tmp/legalconsult-release-YYYYMMDD-HHMM.tar.gz
```
It backs up first, swaps the code, rebuilds, waits for health, and **rolls back by itself** if the new version is unhealthy. Manual way back: `sudo /opt/legalconsult/server/ops/update.sh --rollback`.

The live price catalogue lives with the data (`/srv/legalconsult/data/catalog.json`) because the admin page edits prices. A new release does **not** overwrite it. To take a new catalogue from a release on purpose (prices you set in admin are lost):
```
sudo install -m 600 -o 10001 -g 10001 /opt/legalconsult/server/catalog.json /srv/legalconsult/data/catalog.json
```

Monthly: bump versions in `server/deploy/requirements.lock` and the `cloudflared` tag in `compose.yaml` on your computer, run the tests, then update as above.

### After editing app.env
```
sudo /opt/legalconsult/server/ops/update.sh --restart
```

### Rotate keys
| Secret | How often | How |
|---|---|---|
| Anthropic API key | every 90 days, and when anyone with access leaves | console → workspace → new key → `app.env` → `update.sh --restart` → delete the old key in the console |
| Admin key | when the consultant changes, or once a year | `sudo ops/admin-key.sh rotate` → new key printed → password manager |
| Admin TOTP | when the phone is lost or the consultant changes | `totp-secret` (section 8) → `app.env` → `--restart` |
| SMTP password | yearly | provider → new credential → `app.env` → `--restart` |
| Tunnel token | if it may have leaked | Zero Trust → Tunnels → `lc-prod` → *Refresh/rotate token* **[de verificat]** (or create tunnel `lc-prod-2`, move the hostnames, delete the old) → `tunnel.env` → `--restart` |
| Bucket access key | yearly | provider → new key → `ops.env` → delete the old key |
| Backup password | only if leaked | `sudo bash -c 'set -a; . /etc/legalconsult/ops.env; restic key add; restic key list'` → write the new password into `restic.pass` and the password manager → `restic key remove <old id>` the same way |
| SSH key | if the computer is lost | new key (section 2) → add to `/home/ops/.ssh/authorized_keys` → remove the old line |

### Restore a backup
- See what exists: `sudo /opt/legalconsult/server/ops/restore.sh --list`
- Open a backup on the side, without touching the live site (to look at it): `sudo /opt/legalconsult/server/ops/restore.sh` (or a snapshot id instead of latest)
- **Replace the live database** (asks you to type RESTORE; the current files are kept in `/srv/legalconsult/data/pre-restore-<time>/`):
  ```
  sudo /opt/legalconsult/server/ops/restore.sh latest --live
  ```
  Add `--with-admin-key` to also bring back the old admin key.

**The whole server is gone:** buy a new one (section 3), harden (4), install (5), copy `app.env`, `tunnel.env`, `ops.env` and `restic.pass` back from the password manager into `/etc/legalconsult/` (chmod 600), then:
```
sudo /opt/legalconsult/server/ops/restore.sh latest --live --with-admin-key --yes
```
The tunnel reconnects by itself: Cloudflare does not care which machine holds the token.

### If the API key leaks
(Seen in a screenshot, a chat, a commit, a shared file — anything outside `app.env`.)
1. **Now:** Anthropic console → the workspace → API keys → **disable/delete** the key. This alone stops the damage.
2. Make a new key in the same workspace → `sudo nano /etc/legalconsult/app.env` → `sudo /opt/legalconsult/server/ops/update.sh --restart`. Until then the site keeps answering from the knowledge base.
3. Console → Usage: look for spend that is not ours since the leak. Lower the workspace's monthly limit if needed.
4. Find where it leaked and remove it there (history included).
5. If the key leaked **from the server itself**, treat the server as compromised: rotate every secret in the table above, build a new server and restore (above), then delete the old server.

### Alerts
| Alert | Usually means | Do |
|---|---|---|
| `lc-health` down | app or tunnel stopped, or a deep check failed | `ssh lc` → `sudo /opt/legalconsult/server/ops/healthcheck.sh -v` → `sudo docker compose -f /opt/legalconsult/server/deploy/compose.yaml logs --tail 50` |
| `lc-backup` late / failed | bucket key, network, or disk | `sudo journalctl -u lc-backup -n 50` |
| `lc-restore` failed | backup older than 48 h or unreadable | run `backup.sh`, then `restore-test.sh`, read the error |
| `lc-disk` | disk above 80 % | `sudo docker system prune -f` · `sudo journalctl --vacuum-time=14d` · bigger disk at Hetzner |

---

## Launch checklist

- [ ] **Privacy page** (`confidentialitate.html`) and **terms** (`termeni.html`) reviewed and signed off by a lawyer (RO GDPR + MD Law 195/2024). They name the company (name, IDNO/CUI, legal address), and list the processors: Hetzner (hosting, DE/FI), Cloudflare (network), Anthropic (AI, **outside the EU**, DPA/SCCs), the mail provider, the backup provider. They state that erased data disappears from backups within 6 months.
- [ ] DPAs accepted with each processor above, in the company's name.
- [ ] **Prices set** in admin → catalogue (no `[—]` left on items you sell).
- [ ] **Knowledge base checked by the consultant**: every entry confirmed in admin.
- [ ] Retention (`LC_RETENTION_DAYS`) agreed with the consultant.
- [ ] Anthropic: prod key in `app.env`, monthly spend limit set, `LC_DAILY_TOKENS` set.
- [ ] Admin TOTP on; admin key in the password manager; optional Cloudflare Access on admin.
- [ ] Mail: SPF, DKIM, DMARC pass (send a login code to a test mailbox, check the headers).
- [ ] **Test client end to end** on the live site, from a phone: ask a question → get an answer → log in with the e-mail code → request a paid act → consultant validates in admin → the client gets the e-mail → client exports the data → client erases the data.
- [ ] One manual restore done (`restore.sh` side mode) and `restore-test.sh` green.
- [ ] All four monitor checks green; one alert tested (stop the app for 15 min: `sudo docker compose -f /opt/legalconsult/server/deploy/compose.yaml stop app`, wait for the alert, start it again).
- [ ] Cloudflare settings from 6.3–6.5 done; Web Analytics off.
- [ ] Search engines: the server currently sends `X-Robots-Tag: noindex` on every page. Decide before launch (it is a code change).

---

## Appendix A — Test the container on your own computer (needs Docker Desktop)

In the project folder:
```
cp server/deploy/local.env.example server/deploy/local.env
mkdir -p /tmp/lc-test-data
LC_APP_ENV=server/deploy/local.env LC_DATA_DIR=/tmp/lc-test-data \
  docker compose -f server/deploy/compose.yaml -f server/deploy/compose.local.yaml up --build app
```
Then open `http://127.0.0.1:8421` and `http://127.0.0.1:8421/api/health?deep=1`. Stop with Ctrl+C. On Linux the test folder must belong to uid 10001 (`sudo chown 10001:10001 /tmp/lc-test-data`); Docker Desktop on a Mac handles that itself.

## Appendix B — Without Docker

`server/deploy/systemd/lc.service` runs `server.py` directly under a locked-down systemd unit (instructions at the top of the file). The tunnel then runs on the host (`cloudflared service install <token>`, public hostname → `http://127.0.0.1:8421`). The ops scripts assume Docker for health checks and restarts; with this variant, use `systemctl status lc` and `systemctl restart lc` instead.

## Appendix C — Cron instead of timers

`server/ops/crontab.example`. Timers are the default and need nothing.
