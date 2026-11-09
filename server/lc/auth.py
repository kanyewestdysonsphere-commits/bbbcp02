"""Accounts, sessions, login codes, TOTP, rate limits."""
from . import config as C
from .config import *
from .store import *
from .store import _put  # noqa: F401


def mac(s):
    return hmac.new(SECRET, s.encode(), hashlib.sha256).hexdigest()


def sid_hash(sid):
    return hashlib.sha256(sid.encode()).hexdigest()


def account_owner(aid):
    return "a:" + aid


def account_email(owner):
    if not owner or not owner.startswith("a:"):
        return None
    r = q("SELECT email FROM accounts WHERE id=?", (owner[2:],))
    return r[0]["email"] if r else None


def new_session(kind, account, seconds):
    sid = secrets.token_urlsafe(32)
    t = now_ms()
    with tx() as c:
        c.execute("INSERT INTO sessions(sid,kind,account,created,expires) VALUES(?,?,?,?,?)",
                  (sid_hash(sid), kind, account, t, t + seconds * 1000))
    return sid


def session(sid, kind):
    if not sid or len(sid) > 100:
        return None
    r = q("SELECT * FROM sessions WHERE sid=? AND kind=? AND expires > ?", (sid_hash(sid), kind, now_ms()))
    return r[0] if r else None


def cookie(name, value, max_age, same_site="Lax"):
    parts = [f"{name}={value}", "Path=/", "HttpOnly", f"SameSite={same_site}", f"Max-Age={max_age}"]
    if C.SECURE_COOKIES:
        parts.append("Secure")
    return "; ".join(parts)


def merge_token(token, owner):
    """The anonymous browser token's cases (and stored replies) move into the account. Once."""
    with tx() as c:
        n = c.execute("UPDATE cases SET owner=? WHERE owner=?", (owner, token)).rowcount
        c.execute("UPDATE OR IGNORE ask_req SET owner=? WHERE owner=?", (owner, token))
        c.execute("DELETE FROM ask_req WHERE owner=?", (token,))
        c.execute("UPDATE OR IGNORE client_notes SET owner=? WHERE owner=?", (owner, token))
        c.execute("DELETE FROM client_notes WHERE owner=?", (token,))
    return n


def _b32(s):
    return base64.b32decode(s + "=" * (-len(s) % 8), casefold=True)


def totp_now(secret, at=None, step=0):
    """RFC 6238: HMAC-SHA1, 30 s, 6 digits."""
    ctr = int((at if at is not None else time.time()) // 30) + step
    d = hmac.new(_b32(secret), struct.pack(">Q", ctr), hashlib.sha1).digest()
    o = d[-1] & 15
    return ctr, f"{(struct.unpack('>I', d[o:o + 4])[0] & 0x7FFFFFFF) % 1_000_000:06d}"


def totp_check(secret, code, at=None):
    """±1 step of clock drift; a code that has been used once is refused afterwards (replay)."""
    if not (isinstance(code, str) and re.fullmatch(r"\d{6}", code)):
        return False
    last = setting("totp_last", 0)
    for step in (-1, 0, 1):
        ctr, want = totp_now(secret, at, step)
        if ctr > last and hmac.compare_digest(want, code):
            set_setting("totp_last", ctr)
            return True
    return False


# ---------------------------------------------------------------- rate limits (memory only, keys hashed)
_SALT = secrets.token_bytes(32)   # new every start: hashes cannot be linked across restarts


def hkey(*parts):
    return hmac.new(_SALT, "|".join(parts).encode(), hashlib.sha256).hexdigest()[:24]


_rl = threading.local()   # per request: seconds for Retry-After when a limit trips


class Limiter:
    def __init__(self):
        self.hits, self.lock = {}, threading.Lock()

    def allow(self, key, limit, window):
        t = time.monotonic()
        with self.lock:
            d = self.hits.setdefault(key, deque())
            while d and t - d[0] >= window:
                d.popleft()
            if len(d) >= limit:
                _rl.retry = max(1, int(window - (t - d[-limit])) + 1)
                return False
            d.append(t)
            if len(self.hits) > 50_000:
                for k in [k for k, v in self.hits.items() if not v or t - v[-1] > 3600]:
                    del self.hits[k]
            return True

    def retry_after(self, key, window, limit):
        """Seconds until fewer than `limit` hits remain in the window."""
        t = time.monotonic()
        with self.lock:
            d = [x for x in self.hits.get(key, ()) if t - x < window]
            return max(1, int(window - (t - d[-limit])) + 1) if len(d) >= limit else 1

    def count(self, key, window):
        t = time.monotonic()
        with self.lock:
            return sum(1 for x in self.hits.get(key, ()) if t - x < window)

    def reset(self):
        with self.lock:
            self.hits.clear()


limiter = Limiter()
LIMITS = {   # bucket: (requests, seconds)
    "ip": (300, 60),          # every /api call; the site polls every 5 s per tab
    "ask_tok": (40, 3600), "ask_ip": (120, 3600),
    "case_tok": (10, 3600), "case_ip": (30, 3600),
    "me_tok": (20, 3600),
    "msg_tok": (60, 3600), "msg_ip": (200, 3600),  # consultation messages
    "otp_mail": (5, 3600), "otp_ip": (20, 3600),   # login codes sent
    "verify_ip": (30, 3600),                       # login codes checked
}
ADMIN_FAILS = (5, 900)        # 5 wrong keys in 15 min from one IP → locked for 15 min
ADMIN_FAILS_ALL = (200, 3600)  # all IPs together


def allow(bucket, ident):
    n, w = LIMITS[bucket]
    return limiter.allow(hkey(bucket, ident), n, w)
