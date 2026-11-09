"""HTTP: the site, the API, one error boundary."""
from . import agent, clients as CL, config as C, kb as K
from .agent import *
from .auth import *
from .auth import _rl
from .config import *
from .health import health_checks
from .mail import mailer
from .store import *
from .store import _put


CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
       "font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; "
       "frame-ancestors 'none'; manifest-src 'self'")

_active = [0]                 # requests in flight, for the graceful shutdown
_active_lock = threading.Lock()


class HTTPError(Exception):
    def __init__(self, code, msg):
        super().__init__(msg)
        self.code, self.msg = code, msg


def notify_owner(event, case, **v):
    """Alert the owner (PDF §4, notifications). Case number and type only: never client text."""
    to = policy().get("notify_email")
    if to:
        mailer.send(to, event, case=case, where=f": {PUBLIC_URL}/admin.html" if PUBLIC_URL else "", **v)


class Handler(SimpleHTTPRequestHandler):
    server_version = "LC"
    sys_version = ""
    timeout = 30                       # slow clients are cut off
    protocol_version = "HTTP/1.0"

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(SITE), **kw)

    def log_message(self, fmt, *args):   # stdlib access log off: it prints IPs and paths
        pass

    def log_error(self, fmt, *args):
        pass

    def version_string(self):
        return "LC"

    def end_headers(self):
        h = self.send_header
        h("Content-Security-Policy", CSP)
        h("Referrer-Policy", "no-referrer")
        h("X-Content-Type-Options", "nosniff")
        h("X-Frame-Options", "DENY")
        h("X-Robots-Tag", "noindex, nofollow")
        h("Cross-Origin-Opener-Policy", "same-origin")
        h("Cross-Origin-Resource-Policy", "same-origin")
        h("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()")
        if C.HSTS:
            h("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
        p = urlparse(self.path).path
        if p.startswith("/api/") or p.endswith(".html") or p in ("/", "") or p.endswith("api-config.js"):
            h("Cache-Control", "no-store")
        super().end_headers()

    # ---- helpers
    def json(self, obj, code=200, headers=None, cookies=()):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        headers = dict(headers or {})
        if code == 429 and "Retry-After" not in headers:
            headers["Retry-After"] = str(getattr(_rl, "retry", None) or 60)
        for k, v in headers.items():
            self.send_header(k, v)
        for c in cookies:
            self.send_header("Set-Cookie", c)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(b)

    def send_error(self, code, message=None, explain=None):
        """Short plain errors, no server details. Unknown pages get site/404.html."""
        try:
            b, ctype = f"{code}\n".encode(), "text/plain; charset=utf-8"
            if code == 404 and not urlparse(self.path).path.startswith("/api/") and (SITE / "404.html").is_file():
                b, ctype = (SITE / "404.html").read_bytes(), "text/html; charset=utf-8"
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(b)))
            self.send_header("Connection", "close")
            self.end_headers()
            if self.command != "HEAD" and code >= 200 and code not in (204, 304):
                self.wfile.write(b)
        except OSError:
            pass

    def ip(self):
        if TRUST_PROXY == "cloudflare" and self.headers.get("CF-Connecting-IP"):
            return self.headers["CF-Connecting-IP"].strip()
        if TRUST_PROXY == "xff" and self.headers.get("X-Forwarded-For"):
            return self.headers["X-Forwarded-For"].split(",")[-1].strip()
        return self.client_address[0]

    def body(self, limit=MAX_BODY):
        if not (self.headers.get("Content-Type", "").split(";")[0].strip().lower() == "application/json"):
            raise HTTPError(415, "json")
        if self.headers.get("Transfer-Encoding"):
            raise HTTPError(411, "length")
        try:
            n = int(self.headers.get("Content-Length", ""))
        except ValueError:
            raise HTTPError(411, "length")
        if n < 0 or n > limit:
            raise HTTPError(413, "too large")
        try:
            b = json.loads(self.rfile.read(n) or b"{}")
        except (ValueError, UnicodeDecodeError):
            raise HTTPError(400, "bad request")
        if not isinstance(b, dict):
            raise HTTPError(400, "bad request")
        return b

    def token(self):
        t = self.headers.get("X-LC-Token", "")
        return t if TOKEN_RE.match(t) else None

    def cookie_val(self, name):
        try:
            c = SimpleCookie(self.headers.get("Cookie", ""))
        except CookieError:
            return None
        return c[name].value if name in c else None

    def account(self):
        """The logged-in account id, or None. Cached per request."""
        if not hasattr(self, "_acct"):
            s = session(self.cookie_val("lc_sid"), "client")
            self._acct = s["account"] if s else None
        return self._acct

    def owner(self):
        """Who owns the cases of this request: the e-mail account if logged in, else the anonymous browser token."""
        a = self.account()
        return account_owner(a) if a else self.token()

    def host_ok(self):
        return ALLOWED_HOSTS is None or self.headers.get("Host", "").lower() in ALLOWED_HOSTS

    def origin_ok(self):
        """Same-origin POSTs only. Browsers send Origin (and Sec-Fetch-Site) on fetch POST;
        a client with neither is not a browser, so CSRF does not apply to it."""
        host = self.headers.get("Host", "").lower()
        allowed = C.ALLOWED_ORIGINS or {f"http://{host}", f"https://{host}"}
        o = self.headers.get("Origin")
        if o is not None:
            return o.rstrip("/").lower() in allowed
        sfs = self.headers.get("Sec-Fetch-Site")
        if sfs and sfs.lower() not in ("same-origin", "none"):
            return False
        ref = self.headers.get("Referer")
        if ref:
            u = urlparse(ref)
            return f"{u.scheme}://{u.netloc}".lower() in allowed
        return True

    def _admin_locked(self):
        ipk = hkey("adm", self.ip())
        if limiter.count(ipk, ADMIN_FAILS[1]) >= ADMIN_FAILS[0] or limiter.count("adm_all", ADMIN_FAILS_ALL[1]) >= ADMIN_FAILS_ALL[0]:
            _rl.retry = max(limiter.retry_after(ipk, ADMIN_FAILS[1], ADMIN_FAILS[0]),
                            limiter.retry_after("adm_all", ADMIN_FAILS_ALL[1], ADMIN_FAILS_ALL[0]))
            return True
        return False

    def _admin_fail(self):
        ipk = hkey("adm", self.ip())
        limiter.allow(ipk, 10 ** 6, ADMIN_FAILS[1])
        limiter.allow("adm_all", 10 ** 6, ADMIN_FAILS_ALL[1])
        log("admin_fail")
        if limiter.count(ipk, ADMIN_FAILS[1]) >= ADMIN_FAILS[0]:
            log("admin_lockout")

    def admin(self):
        """True / False. An admin session cookie (key + TOTP login) always works; the X-LC-Admin header
        works alone only while LC_ADMIN_TOTP is unset. Wrong keys count toward a lockout per IP (hashed) and overall."""
        self._totp_needed = False
        if session(self.cookie_val("lc_adm"), "admin"):
            return True
        k = self.headers.get("X-LC-Admin", "")
        if not k:
            return False
        if self._admin_locked():
            if urlparse(self.path).path.startswith("/api/admin/"):
                raise HTTPError(429, "admin_locked")
            return False   # locked: the key is not even compared; client routes keep working
        if secrets.compare_digest(k.encode(), ADMIN_KEY.encode()):
            if C.ADMIN_TOTP:
                self._totp_needed = True
                return False
            return True
        self._admin_fail()
        return False

    # ---- dispatch with one error boundary: clients get a short code, never a trace
    def _guard(self, fn):
        _rl.retry = None
        with _active_lock:
            _active[0] += 1
        try:
            if not self.host_ok():
                raise HTTPError(421, "host")
            fn()
        except HTTPError as e:
            msg = {"admin_locked": "Prea multe încercări. Reveniți peste 15 minute."}.get(e.msg, e.msg)
            self.json({"error": msg}, e.code)
        except (BrokenPipeError, ConnectionResetError, TimeoutError):
            pass
        except Exception as e:
            log("error", type=type(e).__name__, method=self.command, route=self.route_name())
            try:
                self.json({"error": "internal"}, 500)
            except OSError:
                pass
        finally:
            with _active_lock:
                _active[0] -= 1

    def route_name(self):
        p = urlparse(self.path).path
        return re.sub(r"LC-\d{4}-\d{4}", "<id>", p) if p.startswith("/api/") else "static"

    def do_GET(self):
        self._guard(self._get)

    def do_HEAD(self):
        self._guard(self._head)

    def do_POST(self):
        self._guard(self._post)

    def _method_not_allowed(self):
        def deny():
            raise HTTPError(405, "method")
        self._guard(deny)

    do_PUT = do_DELETE = do_PATCH = do_OPTIONS = do_TRACE = do_CONNECT = _method_not_allowed

    # ---- static files: no directory listings, no dotfiles
    def list_directory(self, path):
        self.send_error(404)
        return None

    def _static_ok(self, p):
        parts = [x for x in unquote(p).split("/") if x]
        return not any(x.startswith(".") for x in parts)

    def _head(self):
        p = urlparse(self.path).path
        if p.startswith("/api/") or not self._static_ok(p):
            return self.send_error(404)
        f = self.send_head()
        if f:
            f.close()

    def _get(self):
        u = urlparse(self.path)
        p = u.path
        if p == "/assets/api-config.js":
            b = b"window.LC_API=true;"
            self.send_response(200)
            self.send_header("Content-Type", "text/javascript; charset=utf-8")
            self.send_header("Content-Length", str(len(b)))
            self.end_headers()
            self.wfile.write(b)
            return
        if not p.startswith("/api/"):
            if not self._static_ok(p):
                return self.send_error(404)
            return super().do_GET()
        if not allow("ip", self.ip()):
            raise HTTPError(429, "Prea multe cereri. Încercați peste un minut.")
        if p == "/api/health":
            out = {"ok": True, "ai": ai_enabled(), "model": MODEL if ai_enabled() else None}
            if parse_qs(u.query).get("deep") == ["1"] and self.client_address[0] in ("127.0.0.1", "::1"):   # deep checks: loopback only
                out["checks"] = checks = health_checks()
                out["ok"] = all(v.get("ok") for v in checks.values())
                return self.json(out, 200 if out["ok"] else 503)
            return self.json(out)
        if p == "/api/me":
            email = account_email(self.owner())
            r = q("SELECT created FROM accounts WHERE email=?", (email,)) if email else []
            return self.json({"account": {"email": email, "since": r[0]["created"]} if email else None,
                              "anonymous": not email, "login": True})
        admin = self.admin()
        owner = self.owner()
        if p == "/api/cases":
            if admin:
                rows = q("SELECT * FROM cases ORDER BY created DESC")
                return self.json({"cases": [row_out(r) for r in rows], "rules": setting("rules", []),
                                  "auto": autonomy(), "domains": DOMAIN_NAMES, "admin": True, "payments_online": False})
            if not owner:
                return self.json({"error": "token"}, 401)
            rows = q("SELECT * FROM cases WHERE owner=? ORDER BY created DESC", (owner,))
            return self.json({"cases": [owner_view(row_out(r)) for r in rows]})
        if p == "/api/me/export":
            if not owner:
                return self.json({"error": "token"}, 401)
            if not allow("me_tok", owner):
                raise HTTPError(429, "Prea multe cereri. Încercați mai târziu.")
            rows = q("SELECT * FROM cases WHERE owner=? ORDER BY created", (owner,))
            return self.json({"exported": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                              "service": "LegalConsult.md", "retention_days": RETENTION_DAYS,
                              "account": account_email(owner),
                              "note": "Toate solicitările legate de acest cont sau browser. Răspunsurile AI nevalidate apar după validare.",
                              "cases": [owner_view(row_out(r)) for r in rows]},
                             headers={"Content-Disposition": 'attachment; filename="legalconsult-date.json"'})
        if p == "/api/admin/check":
            out = {"ok": admin}   # wrong key: 200 {ok:false}, still counted toward the lockout
            if self._totp_needed:
                out["totp"] = True   # right key, second factor missing: POST /api/admin/login {key, code}
            return self.json(out)
        if not p.startswith("/api/admin/"):
            return self.json({"error": "not found"}, 404)
        if not admin:
            return self.json({"error": "admin"}, 401)
        if p == "/api/admin/audit":
            rows = q("SELECT at,action,target,detail FROM audit ORDER BY n DESC LIMIT 500")
            return self.json({"entries": [dict(r) for r in rows]})
        if p == "/api/admin/usage":
            u = usage_today()
            return self.json({"today": u, "spent": spent(u), "budget": DAILY_TOKENS, "retention_days": RETENTION_DAYS,
                              "ai": ai_enabled(), "model": MODEL, "effort": EFFORT})
        if p == "/api/admin/kb":
            kid = parse_qs(u.query).get("id", [None])[0]
            d = K.kb()
            if kid:
                e = next((x for x in d["entries"] if x["id"] == kid), None)
                return self.json({"entry": e}) if e else self.json({"error": "not found"}, 404)
            return self.json({"version": d["version"], "stale": sum(bool(x["stale"]) for x in d["entries"]), "categories": K.CATEGORIES, "domains": DOMAIN_NAMES, "entries": [
                {k: x.get(k) for k in ("id", "category", "country", "domain", "title", "deadline", "verified", "origin", "reviewed_at", "stale")} |
                {"ref": (x.get("source") or {}).get("title", ""), "url": (x.get("source") or {}).get("url", ""),
                 "preview": (x.get("text") or "")[:400], "length": len(x.get("text") or "")} for x in d["entries"]]})
        if p == "/api/admin/policy":
            return self.json({"policy": policy(), "domains": DOMAIN_NAMES})
        if p == "/api/admin/clients":
            cid = parse_qs(u.query).get("id", [None])[0]
            if cid:
                r = CL.client(cid)
                return self.json({"client": r}) if r else self.json({"error": "not found"}, 404)
            return self.json({"clients": CL.clients()})
        self.json({"error": "not found"}, 404)

    def _post(self):
        p = urlparse(self.path).path
        if not p.startswith("/api/"):
            raise HTTPError(405, "method")
        if not self.origin_ok():
            raise HTTPError(403, "origin")
        if not allow("ip", self.ip()):
            raise HTTPError(429, "Prea multe cereri. Încercați peste un minut.")
        kb_route = p.startswith("/api/admin/kb")
        if kb_route and not self.admin():   # documents are large: the consultant is checked before the body is read
            return self.json({"error": "admin"}, 401)
        b = self.body(KB_MAX_BODY if kb_route else MAX_BODY)

        if p.startswith("/api/auth/"):
            return self._auth(p, b)
        if p == "/api/admin/login":
            return self._admin_login(b)
        if p == "/api/admin/logout":
            s = self.cookie_val("lc_adm")
            if s:
                with tx() as c:
                    c.execute("DELETE FROM sessions WHERE sid=? AND kind='admin'", (sid_hash(s),))
            return self.json({"ok": True}, cookies=[cookie("lc_adm", "", 0, "Strict")])

        owner = self.owner()
        admin = True if kb_route else self.admin()

        if p == "/api/ask":
            return self._ask(b, owner)

        if p == "/api/cases":
            if not owner:
                return self.json({"error": "token"}, 401)
            if not (allow("case_tok", owner) and allow("case_ip", self.ip())):
                raise HTTPError(429, "Prea multe solicitări într-o oră. Încercați mai târziu.")
            kind = b.get("type", "document")
            if kind not in CASE_TYPES:
                return self.json({"error": "Tip de solicitare necunoscut."}, 400)
            title, question = clean(b.get("title"), 120), clean(b.get("question"), 6000)
            if not title or not question:
                return self.json({"error": "Completați serviciul și descrierea."}, 400)
            country = COUNTRY
            client = b.get("client") if b.get("client") in ("firma", "persoana") else ""
            domain = b.get("domain") if b.get("domain") in DOMAIN_NAMES else CASE_TYPES[kind]
            c = create_case(owner, kind=kind, domain=domain, title=title, question=question, contact=clean(b.get("contact"), 120),
                            country=country, client=client, paid=0, sensitive=bool(SENSITIVE.search(title + "\n" + question)),
                            note="Solicitare primită")
            threading.Thread(target=work_on_case, args=(c["id"],), daemon=True).start()
            notify_owner("owner_case", c["id"], kind=kind)
            return self.json({"case": owner_view(row_out(c))})

        if p in ("/api/me/erase", "/api/me/delete"):
            if not owner:
                return self.json({"error": "token"}, 401)
            if not allow("me_tok", owner):
                raise HTTPError(429, "Prea multe cereri. Încercați mai târziu.")
            if b.get("confirm") is not True:
                return self.json({"error": "confirm"}, 400)
            aid = self.account()
            with tx() as c:
                n = erase_owner(c, owner)
                c.execute("DELETE FROM ask_req WHERE owner=?", (owner,))
                if aid:   # the account goes too: address, sessions, pending codes
                    r = c.execute("SELECT email FROM accounts WHERE id=?", (aid,)).fetchone()
                    if r:
                        c.execute("DELETE FROM otp WHERE email_h=?", (mac(r["email"]),))
                    c.execute("DELETE FROM sessions WHERE account=?", (aid,))
                    c.execute("DELETE FROM accounts WHERE id=?", (aid,))
            log("client_erase", cases=n, account=bool(aid))
            return self.json({"erased": n}, cookies=[cookie("lc_sid", "", 0)] if aid else ())

        m = re.fullmatch(r"/api/cases/(LC-\d{4}-\d{4})(/messages)?", p)
        if m:
            if m.group(2):
                return self._message(m.group(1), b, owner, admin)
            return self._patch(m.group(1), b, owner, admin)

        if p.startswith("/api/admin/"):
            if not admin:
                return self.json({"error": "admin"}, 401)
            if p == "/api/admin/rules":
                text = clean(b.get("text"), 300)
                if text:
                    with tx() as c:
                        r = c.execute("SELECT value FROM settings WHERE key='rules'").fetchone()
                        rules = (json.loads(r["value"]) if r else []) + [{"text": text, "at": now_ms()}]
                        _put(c, "rules", rules[-100:])
                    audit("rule.add", "", f"len={len(text)}")
                return self.json({"rules": setting("rules", [])})
            if p == "/api/admin/auto":
                d, lvl = b.get("domain"), b.get("level")
                if d in DOMAIN_NAMES and type(lvl) is int and lvl in (0, 1, 2) and d not in LOCKED:
                    with tx() as c:
                        r = c.execute("SELECT value FROM settings WHERE key='auto'").fetchone()
                        a = json.loads(r["value"]) if r else {}
                        a[d] = lvl
                        _put(c, "auto", a)
                    audit("auto.set", d, f"level={lvl}")
                return self.json({"auto": autonomy()})
            if p == "/api/admin/kb/verify":
                idx = K.kb_index()
                kid = b.get("id")
                if not isinstance(kid, str) or kid not in idx:
                    return self.json({"error": "not found"}, 404)
                v = bool(b.get("verified"))
                with tx() as c:
                    r = c.execute("SELECT value FROM settings WHERE key='kb_verified'").fetchone()
                    marks = json.loads(r["value"]) if r else {}
                    marks[kid] = {"v": v, "h": K._entry_hash(idx[kid]), "at": today()}
                    _put(c, "kb_verified", marks)
                audit("kb.verify", kid, f"verified={v}")
                return self.json({"ok": True})
            if p == "/api/admin/kb":
                err = K.kb_error(b)
                if err:
                    return self.json({"error": err}, 400)
                new = b.get("id") is None
                kid = K.kb_save(b)
                if not kid:
                    return self.json({"error": "not found"}, 404)
                audit("kb.add" if new else "kb.edit", kid, f"category={b['category']}")
                return self.json({"entry": K.kb_index()[kid]})
            if p == "/api/admin/kb/delete":
                if not K.kb_delete(b.get("id")):
                    return self.json({"error": "not found"}, 404)
                audit("kb.delete", b["id"])
                return self.json({"ok": True})
            if p == "/api/admin/clients":
                if not CL.set_note(b.get("id"), b.get("note")):
                    return self.json({"error": "not found"}, 404)
                audit("client.note", b["id"])
                return self.json({"client": CL.client(b["id"])})
            if p == "/api/admin/policy":
                cur = policy()
                if "notify_email" in b:
                    v = clean(b["notify_email"], 254).lower()
                    if v and not EMAIL_RE.match(v):
                        return self.json({"error": "Adresa de e-mail nu este validă."}, 400)
                    cur["notify_email"] = v
                if "kb_review_days" in b:
                    v = b["kb_review_days"]
                    if type(v) is not int or not 0 <= v <= 3650:
                        return self.json({"error": "Intervalul: între 0 și 3650 de zile."}, 400)
                    cur["kb_review_days"] = v
                for k in ("competence", "limits", "style"):
                    if k in b:
                        v = clean(b[k], 2000)
                        if not v:
                            return self.json({"error": "Câmpul nu poate fi gol."}, 400)
                        cur[k] = v
                if "disabled_domains" in b:
                    d = b["disabled_domains"]
                    if not (isinstance(d, list) and all(x in DOMAIN_NAMES for x in d)):
                        return self.json({"error": "Domeniu necunoscut."}, 400)
                    cur["disabled_domains"] = sorted(set(d))
                set_setting("policy", cur)
                audit("policy.set", "", f"off={len(cur['disabled_domains'])}")
                return self.json({"policy": cur})
        self.json({"error": "not found"}, 404)

    # ---- login by e-mail code (optional; anonymous use keeps working)
    def _auth(self, p, b):
        if p == "/api/auth/logout":
            s = self.cookie_val("lc_sid")
            if s:
                with tx() as c:
                    c.execute("DELETE FROM sessions WHERE sid=? AND kind='client'", (sid_hash(s),))
            log("logout")
            return self.json({"ok": True}, cookies=[cookie("lc_sid", "", 0)])
        email = clean(b.get("email"), 254).lower()
        if not EMAIL_RE.match(email):
            return self.json({"error": "Adresa de e-mail nu pare corectă."}, 400)
        eh = mac(email)
        if p == "/api/auth/start":
            r = q("SELECT sent FROM otp WHERE email_h=?", (eh,))
            if r and now_ms() - r[0]["sent"] < OTP_RESEND * 1000:
                _rl.retry = OTP_RESEND - (now_ms() - r[0]["sent"]) // 1000
                return self.json({"error": "Un cod a fost trimis deja. Așteptați un minut."}, 429)
            if not (allow("otp_ip", self.ip()) and allow("otp_mail", eh)):
                return self.json({"error": "Prea multe coduri cerute. Încercați mai târziu."}, 429)
            code = f"{secrets.randbelow(1_000_000):06d}"
            t = now_ms()
            with tx() as c:
                c.execute("INSERT OR REPLACE INTO otp(email_h,code_h,sent,expires,tries) VALUES(?,?,?,?,0)",
                          (eh, mac(eh + "|" + code), t, t + OTP_TTL * 1000))
            mailer.send(email, "otp", code=code)
            log("otp_sent")
            return self.json({"ok": True, "expires_in": OTP_TTL})   # same reply for new and known addresses
        if p == "/api/auth/verify":
            if not allow("verify_ip", self.ip()):
                return self.json({"error": "Prea multe încercări. Încercați mai târziu."}, 429)
            code = b.get("code") if isinstance(b.get("code"), str) else ""
            code = re.sub(r"\s", "", code)
            with tx() as c:
                r = c.execute("SELECT * FROM otp WHERE email_h=?", (eh,)).fetchone()
                ok = bool(r and r["expires"] > now_ms() and r["tries"] < OTP_TRIES and re.fullmatch(r"\d{6}", code)
                          and hmac.compare_digest(r["code_h"], mac(eh + "|" + code)))
                if r and not ok:
                    c.execute("UPDATE otp SET tries=tries+1 WHERE email_h=?", (eh,))
                if ok:
                    c.execute("DELETE FROM otp WHERE email_h=?", (eh,))
                    a = c.execute("SELECT id FROM accounts WHERE email=?", (email,)).fetchone()
                    aid = a["id"] if a else secrets.token_hex(8)
                    if a:
                        c.execute("UPDATE accounts SET last_login=? WHERE id=?", (now_ms(), aid))
                    else:
                        c.execute("INSERT INTO accounts(id,email,created,last_login) VALUES(?,?,?,?)", (aid, email, now_ms(), now_ms()))
            if not ok:
                log("otp_fail")
                return self.json({"error": "Codul nu este corect sau a expirat."}, 400)
            sid = new_session("client", aid, SESSION_DAYS * 86400)
            t = self.token()
            merged = merge_token(t, account_owner(aid)) if t else 0
            log("login", merged=merged, new=not a)
            return self.json({"account": {"email": email}, "merged": merged},
                             cookies=[cookie("lc_sid", sid, SESSION_DAYS * 86400)])
        return self.json({"error": "not found"}, 404)

    def _admin_login(self, b):
        """Admin key (+ TOTP code when LC_ADMIN_TOTP is set) → admin session cookie."""
        if self._admin_locked():
            raise HTTPError(429, "admin_locked")
        k = b.get("key") if isinstance(b.get("key"), str) else ""
        ok = bool(k) and secrets.compare_digest(k.encode(), ADMIN_KEY.encode())
        if ok and C.ADMIN_TOTP:
            ok = totp_check(C.ADMIN_TOTP, b.get("code"))
        if not ok:
            self._admin_fail()
            return self.json({"error": "admin"}, 401)
        sid = new_session("admin", None, ADMIN_SESSION_HOURS * 3600)
        audit("admin.login", "", f"totp={int(bool(C.ADMIN_TOTP))}")
        return self.json({"ok": True, "totp": bool(C.ADMIN_TOTP)},
                         cookies=[cookie("lc_adm", sid, ADMIN_SESSION_HOURS * 3600, "Strict")])

    # ---- questions
    def _ask(self, b, t):
        """requestId (optional): a repeat from the same owner replays the stored reply, no second case."""
        if not t:
            return self.json({"error": "token"}, 401)
        rid = b.get("requestId")
        if rid is None or rid == "":
            return self._ask_once(b, t)
        if not (isinstance(rid, str) and REQ_ID.match(rid)):
            return self.json({"error": "bad request"}, 400)
        deadline = time.monotonic() + AI_DEADLINE + 15
        while True:
            with tx() as c:
                r = c.execute("SELECT at, resp FROM ask_req WHERE owner=? AND rid=?", (t, rid)).fetchone()
                fresh = r and (r["at"] >= now_ms() - REQ_TTL * 1000 if r["resp"]
                               else r["at"] >= now_ms() - (AI_DEADLINE + 30) * 1000)   # a stuck pending row expires
                if not fresh:
                    c.execute("INSERT OR REPLACE INTO ask_req(owner,rid,at,resp) VALUES(?,?,?,NULL)", (t, rid, now_ms()))
                    break
                if r["resp"]:
                    stored = json.loads(r["resp"])
                    cid = stored.pop("case_id", None)
                    row = get_case(cid) if cid else None
                    stored["case"] = owner_view(row_out(row)) if row else None
                    stored["replay"] = True
                    return self.json(stored)
            if time.monotonic() > deadline:   # the first request is still running (or died): ask again later
                _rl.retry = 5
                return self.json({"error": "Întrebarea se procesează. Încercați peste câteva secunde."}, 429)
            time.sleep(0.25)
        obj, code = None, 500
        try:
            obj, code = self._ask_once(b, t, out=True)
        finally:
            with tx() as c:
                if code == 200:
                    keep = {k: v for k, v in obj.items() if k != "case"}
                    keep["case_id"] = (obj.get("case") or {}).get("id")
                    c.execute("UPDATE ask_req SET resp=?, at=? WHERE owner=? AND rid=?",
                              (json.dumps(keep, ensure_ascii=False), now_ms(), t, rid))
                else:
                    c.execute("DELETE FROM ask_req WHERE owner=? AND rid=?", (t, rid))
        return self.json(obj, code)

    def _ask_once(self, b, t, out=False):
        """The question itself. out=True returns (payload, code) instead of writing the response."""
        send = (lambda o, code=200: (o, code)) if out else self.json
        if not (allow("ask_tok", t) and allow("ask_ip", self.ip())):
            return send({"error": "Prea multe întrebări într-o oră. Încercați mai târziu."}, 429)
        msgs = b.get("messages")
        if (not isinstance(msgs, list) or not 1 <= len(msgs) <= 30 or
                not all(isinstance(m, dict) and m.get("role") in ("user", "assistant") and isinstance(m.get("text"), str) for m in msgs) or
                sum(len(m["text"]) for m in msgs) > 60_000):
            return send({"error": "bad request"}, 400)
        if msgs[-1]["role"] != "user" or not clean(msgs[-1]["text"], 4000):
            return send({"error": "bad request"}, 400)
        country = COUNTRY
        client = b.get("client") if b.get("client") in ("firma", "persoana") else ""
        cid = b.get("caseId")
        if cid is not None and not (isinstance(cid, str) and CASE_ID.match(cid)):
            cid = None
        prior = get_case(cid) if cid else None
        if prior and (prior["owner"] != t or prior["kind"] != "question" or prior["status"] in ("review", "validated", "delivered", "rejected")):
            prior = None   # a case already at the consultant stays as it is; a new question opens a new case
        if prior and prior["status"] in ("taken", "sens"):
            last = clean(msgs[-1]["text"], 4000)
            c = update_case(prior["id"], {}, "Mesaj nou de la beneficiar",
                            fn=lambda r: {"question": (r["question"] + "\n" + last)[:20000]})
            return send({"reply": {"kind": "held", "short": "Am transmis mesajul consultantului.",
                                   "next_action": "Consultantul vă răspunde aici.", "deadline": ""},
                         "case": owner_view(row_out(c)), "mode": "held"})
        try:
            res, mode, routed, user_text = answer(msgs, country, client)
        except ValueError:
            return send({"error": "bad request"}, 400)
        idx = K.kb_index()
        if res["kind"] == "clarify" and not prior:
            return send({"reply": res, "case": None, "mode": mode})
        if routed is None:   # clarify on an open case: keep the case, refresh nothing but the question
            routed = ("ai" if prior["status"] == "ai" else prior["status"], False, "Clarificare cerută")
        status, visible, note = routed
        ai_text = plain(res, idx) if res["kind"] == "answer" else ""
        fields = dict(domain=res["domain"], title=res.get("title") or "Întrebare", ai=ai_text,
                      sources=res["sources"], sensitive=bool(res.get("sensitive")),
                      country=country, client=client)
        if prior:
            if res["kind"] == "clarify":
                c = update_case(prior["id"], {"question": user_text[:20000]}, note)
            else:
                c = update_case(prior["id"], dict(fields, status=status, question=user_text[:20000]), note + " · actualizat")
        else:
            c = create_case(t, kind="question", question=user_text, status=status, note=note, **fields)
        if res["kind"] != "clarify" and status != "ai" and (not prior or prior["status"] == "ai"):
            notify_owner("owner_case", c["id"], kind="întrebare")
        res["visible"] = visible
        res["sources"] = sources_out(res["sources"], idx)
        return send({"reply": res, "case": owner_view(row_out(c)), "mode": mode})

    # ---- a consultation runs as a thread between the client and the consultant (brief §1: „inclusiv de durată”)
    def _message(self, cid, b, owner, admin):
        r = get_case(cid)
        if not r:
            return self.json({"error": "not found"}, 404)
        mine = bool(owner) and r["owner"] == owner
        if not (admin or mine):
            return self.json({"error": "forbidden"}, 403)
        if r["kind"] != "consultatie":
            return self.json({"error": "Mesajele sunt doar pentru consultații."}, 400)
        text = clean(b.get("text"), 6000)
        if not text:
            return self.json({"error": "Scrieți mesajul."}, 400)
        if r["status"] in ("delivered", "rejected"):
            return self.json({"error": "Consultația este închisă."}, 409)
        if admin:
            add_message(cid, "consultant", text)
            c = update_case(cid, {"status": "taken"} if r["status"] == "nou" else {}, "Mesaj de la consultant")
            audit("case.message", cid, "author=consultant")
            email = account_email(r["owner"])
            if email:
                mailer.send(email, "message", case=cid)
            return self.json({"case": row_out(c)})
        if not (allow("msg_tok", owner) and allow("msg_ip", self.ip())):
            raise HTTPError(429, "Prea multe mesaje într-o oră. Încercați mai târziu.")
        add_message(cid, "client", text)
        notify_owner("owner_message", cid)
        return self.json({"case": owner_view(row_out(update_case(cid, {}, "Mesaj de la beneficiar")))})

    def _patch(self, cid, b, t, admin):
        r = get_case(cid)
        if not r:
            return self.json({"error": "not found"}, 404)
        patch = b.get("patch") if isinstance(b.get("patch"), dict) else {}
        note = clean(b.get("note"), 200)
        if admin:
            fix = {}
            if patch.get("status") in STATUSES:
                fix["status"] = patch["status"]
            if isinstance(patch.get("answer"), str):
                fix["answer"] = CTRL.sub("", patch["answer"])[:20000]
            for k in ("corrected", "paid"):
                if k in patch:
                    fix[k] = bool(patch[k])
            out = row_out(update_case(r["id"], fix, note))
            detail = ";".join(filter(None, [
                f"status={r['status']}>{fix['status']}" if "status" in fix else "",
                "answer" if "answer" in fix else "", *(f"{k}={int(fix[k])}" for k in ("corrected", "paid") if k in fix)]))
            audit("case.patch", r["id"], detail)
            if fix.get("status") == "validated" and r["status"] != "validated":
                email = account_email(r["owner"])
                if email:
                    mailer.send(email, "validated", case=r["id"])
            return self.json({"case": out})
        if t and r["owner"] == t and patch.get("status") == "review" and r["status"] == "ai":
            out = row_out(update_case(r["id"], {"status": "review"}, "Verificare cerută"))
            notify_owner("owner_case", r["id"], kind="verificare cerută")
            return self.json({"case": owner_view(out)})
        return self.json({"error": "forbidden"}, 403)
