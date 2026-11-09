"""Settings: every value is an env var or a line in server/.env (see .env.example)."""
import base64, hashlib, hmac, json, os, re, secrets, signal, smtplib, sqlite3, ssl, struct, sys, threading, time, unicodedata
from collections import deque
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from email.message import EmailMessage
from email.utils import formatdate, make_msgid
from http.cookies import CookieError, SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

ROOT = Path(__file__).resolve().parent.parent


def load_env():
    f = ROOT / ".env"
    if os.environ.get("LC_NO_DOTENV") or not f.exists():
        return
    for line in f.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


load_env()
E = os.environ.get
CONFIG_ERRORS = []   # filled while reading settings; check_config() reports them at start


def env_int(k, d, lo=None, hi=None):
    raw = (E(k) or "").strip()
    if not raw:
        return d
    try:
        v = int(raw)
    except ValueError:
        CONFIG_ERRORS.append(f"{k}={raw!r} is not an integer")
        return d
    if (lo is not None and v < lo) or (hi is not None and v > hi):
        CONFIG_ERRORS.append(f"{k}={v} is outside {lo}..{hi}")
        return d
    return v


ENV = (E("LC_ENV") or "dev").strip().lower()
PROD = ENV == "prod"
SITE = Path(E("LC_SITE") or ROOT.parent / "site")
DATA = Path(E("LC_DATA") or ROOT / "data")
KB_FILE = Path(E("LC_KB") or ROOT / "kb" / "fiscal.json")
MODEL = E("LC_MODEL", "claude-opus-5-5")
EFFORT = E("LC_EFFORT", "high")
HOST = E("LC_HOST", "127.0.0.1")
PORT = env_int("LC_PORT", 8421, 1, 65535)
FALLBACK_BETA = "server-side-fallback-2026-07-01"     # pairs with fallbacks="default"
DAILY_TOKENS = env_int("LC_DAILY_TOKENS", 3_000_000, 0)   # AI budget per UTC day; 0 = no AI calls
AI_DEADLINE = env_int("LC_AI_DEADLINE", 80 if E("LC_ENV") == "prod" else 120, 5, 600)   # seconds per AI answer; prod ≤ 80 stays under Cloudflare's 100 s
AI_CONCURRENCY = env_int("LC_AI_CONCURRENCY", 4, 1, 64)
RETENTION_DAYS = env_int("LC_RETENTION_DAYS", 365, 0)     # cases untouched this long are deleted; 0 = keep
AUDIT_DAYS = env_int("LC_AUDIT_DAYS", 730, 0)
TRUST_PROXY = (E("LC_TRUST_PROXY") or ("cloudflare" if PROD else "")).lower()   # "" | "cloudflare" | "xff"
HSTS = (E("LC_HSTS") or ("1" if PROD else "")) == "1"                            # only behind HTTPS
SECURE_COOKIES = HSTS                                                             # cookies follow HTTPS
PUBLIC_URL = (E("LC_PUBLIC_URL") or "").rstrip("/")       # used in e-mails only, e.g. https://legalconsult.md
MAX_BODY = 64_000
KB_MAX_BODY = 1_000_000                                   # one uploaded knowledge-base document, consultant only
REQ_TTL = env_int("LC_REQ_TTL", 86400, 60)               # seconds a requestId reply is kept for replay
REQ_ID = re.compile(r"^[A-Za-z0-9_-]{1,64}$")
SESSION_DAYS = env_int("LC_SESSION_DAYS", 30, 1, 365)
ADMIN_SESSION_HOURS = env_int("LC_ADMIN_SESSION_HOURS", 12, 1, 168)
OTP_TTL = 600                     # a login code lives 10 minutes
OTP_TRIES = 5                     # wrong guesses per code, then the code is void
OTP_RESEND = 60                   # seconds between two codes for one address
DRAIN = env_int("LC_DRAIN", 20, 0, 600)                  # seconds to finish open requests on shutdown
ADMIN_TOTP = re.sub(r"[\s=]", "", E("LC_ADMIN_TOTP") or "").upper()   # base32; set → consultant needs a 6-digit code
SMTP_HOST = E("LC_SMTP_HOST", "")
SMTP_PORT = env_int("LC_SMTP_PORT", 587, 1, 65535)
SMTP_USER = E("LC_SMTP_USER", "")
SMTP_PASS = E("LC_SMTP_PASS", "")
SMTP_TLS = (E("LC_SMTP_TLS") or "starttls").lower()      # starttls | ssl | none
OWNER_EMAIL = (E("LC_OWNER_EMAIL") or "").strip()         # default address for owner alerts; the cabinet can change it
MAIL_FROM = E("LC_MAIL_FROM", "LegalConsult.md <noreply@legalconsult.md>")

DATA.mkdir(parents=True, exist_ok=True)


def log(ev, **f):
    """One JSON line. Callers pass counts, enum values and ids only — never client text, IPs, tokens or addresses."""
    rec = {"t": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "ev": ev, **f}
    print(json.dumps(rec, ensure_ascii=False), flush=True)


def _hosts():
    """Accepted Host headers. Loopback default blocks DNS rebinding; set LC_HOSTS online."""
    if E("LC_HOSTS"):
        return {h.strip().lower() for h in E("LC_HOSTS").split(",") if h.strip()}
    if HOST in ("127.0.0.1", "localhost", "::1"):
        return {f"127.0.0.1:{PORT}", f"localhost:{PORT}", f"[::1]:{PORT}"}
    return None   # any


ALLOWED_HOSTS = _hosts()
ALLOWED_ORIGINS = {o.strip().rstrip("/").lower() for o in (E("LC_ORIGINS") or "").split(",") if o.strip()}


# ---------------------------------------------------------------- secrets kept in data/
def _secret_file(name, make):
    f = DATA / name
    if not f.exists():
        f.write_text(make())
        f.chmod(0o600)
    return f.read_text().strip()


ADMIN_KEY = E("LC_ADMIN_KEY") or _secret_file("admin_key", lambda: secrets.token_urlsafe(24))
SECRET = (E("LC_SECRET") or _secret_file("secret", lambda: secrets.token_urlsafe(32))).encode()   # e-mail and code hashes


def ai_enabled():
    return bool(E("ANTHROPIC_API_KEY"))


def today():
    return datetime.now(timezone.utc).date().isoformat()


def now_ms():
    return int(time.time() * 1000)
