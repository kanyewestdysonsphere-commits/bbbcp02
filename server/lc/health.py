"""Start-up configuration check and deep health."""
from . import config as C
from .agent import *
from .auth import _b32
from .config import *
from .kb import kb_file
from .store import *


def check_config():
    """(errors, warnings). Errors stop the server at start, with one line each."""
    errs, warns = list(CONFIG_ERRORS), []
    if ENV not in ("dev", "prod"):
        errs.append(f"LC_ENV={ENV!r}: use dev or prod")
    if EFFORT not in ("low", "medium", "high", "xhigh", "max"):
        errs.append(f"LC_EFFORT={EFFORT!r}: use low, medium, high, xhigh or max")
    if not MODEL.startswith("claude-"):
        errs.append(f"LC_MODEL={MODEL!r} is not a Claude model id")
    if TRUST_PROXY not in ("", "cloudflare", "xff"):
        errs.append(f"LC_TRUST_PROXY={TRUST_PROXY!r}: use cloudflare, xff or leave empty")
    if E("LC_ADMIN_KEY") and len(E("LC_ADMIN_KEY")) < 16:
        errs.append("LC_ADMIN_KEY is shorter than 16 characters")
    if C.ADMIN_TOTP:
        try:
            if len(_b32(C.ADMIN_TOTP)) < 10:
                errs.append("LC_ADMIN_TOTP is too short (at least 16 base32 characters)")
        except ValueError:
            errs.append("LC_ADMIN_TOTP is not valid base32 (run: server.py totp-secret)")
    if SMTP_TLS not in ("starttls", "ssl", "none"):
        errs.append(f"LC_SMTP_TLS={SMTP_TLS!r}: use starttls, ssl or none")
    if SMTP_HOST and not re.search(r"@[^@\s>]+\.[^@\s>]+", MAIL_FROM):
        errs.append("LC_MAIL_FROM must contain a sender address when LC_SMTP_HOST is set")
    if PUBLIC_URL and not re.match(r"^https?://[^/\s]+$", PUBLIC_URL):
        errs.append(f"LC_PUBLIC_URL={PUBLIC_URL!r}: scheme and host only, e.g. https://legalconsult.md")
    if not SITE.is_dir():
        errs.append(f"LC_SITE: folder {SITE} not found")
    if not kb_file()["entries"]:
        errs.append(f"LC_KB: no entries could be read from {KB_FILE}")
    if not os.access(DATA, os.W_OK):
        errs.append(f"LC_DATA: {DATA} is not writable")
    if C.PROD:
        if not E("LC_HOSTS"):
            errs.append("LC_ENV=prod needs LC_HOSTS (e.g. legalconsult.md)")
        if not C.ALLOWED_ORIGINS or any(not o.startswith("https://") for o in C.ALLOWED_ORIGINS):
            errs.append("LC_ENV=prod needs LC_ORIGINS with https:// origins only")
        if not C.HSTS:
            errs.append("LC_ENV=prod needs HTTPS: do not set LC_HSTS=0")
        if not PUBLIC_URL.startswith("https://"):
            errs.append("LC_ENV=prod needs LC_PUBLIC_URL=https://… (links in e-mails)")
        if not SMTP_HOST:
            errs.append("LC_ENV=prod needs LC_SMTP_HOST: without it login codes only reach data/outbox/")
        elif SMTP_TLS == "none":
            errs.append("LC_ENV=prod refuses LC_SMTP_TLS=none")
        if HOST not in ("127.0.0.1", "localhost", "::1") and E("LC_CONTAINER") != "1":
            warns.append(f"LC_HOST={HOST}: prod normally binds loopback behind the tunnel")
        if not C.ADMIN_TOTP:
            warns.append("LC_ADMIN_TOTP not set: the consultant logs in with the key alone")
        if not ai_enabled():
            warns.append("ANTHROPIC_API_KEY not set: knowledge-base mode")
    return errs, warns


def health_checks():
    """Deep health: database, knowledge base, disk, mail. No paths, no client data."""
    out = {}
    try:
        with lock:
            db.execute("SELECT 1").fetchone()
            v = db.execute("PRAGMA user_version").fetchone()[0]
        out["db"] = {"ok": v == SCHEMA_VERSION, "schema": v}
    except Exception as e:
        out["db"] = {"ok": False, "error": type(e).__name__}
    n = len(kb_file()["entries"])
    out["kb"] = {"ok": n > 0, "entries": n}
    try:
        st = os.statvfs(DATA)
        free = st.f_bavail * st.f_frsize
        out["disk"] = {"ok": free > 200 * 2 ** 20 and os.access(DATA, os.W_OK), "free_mb": free // 2 ** 20}
    except OSError as e:
        out["disk"] = {"ok": False, "error": type(e).__name__}
    out["mail"] = {"ok": True, "via": "smtp" if SMTP_HOST else "outbox"}
    return out
