"""LegalConsult.md server tests. Stdlib only, knowledge-base mode, no network.

Run from server/:   .venv/bin/python -m unittest discover -s tests -v
Each run uses a fresh temp data dir and a fixed fixture KB, never data/ or kb/fiscal.json.
"""
import http.client, json, os, shutil, socket, sqlite3, sys, tempfile, threading, time, unittest
from pathlib import Path
from types import SimpleNamespace

HERE = Path(__file__).resolve().parent
TMP = tempfile.mkdtemp(prefix="lc-test-")
with socket.socket() as s:
    s.bind(("127.0.0.1", 0))
    PORT = s.getsockname()[1]
os.environ.update(LC_NO_DOTENV="1", LC_DATA=TMP, LC_KB=str(HERE / "fixtures" / "kb.json"), LC_PORT=str(PORT),
                  LC_ENV="dev", LC_ADMIN_TOTP="", LC_SMTP_HOST="",
                  LC_HOST="127.0.0.1", LC_ADMIN_KEY="test-admin-key-0123456789", ANTHROPIC_API_KEY="", LC_DAILY_TOKENS="100000")
sys.path.insert(0, str(HERE.parent))
import server as S  # noqa: E402

ADMIN = "test-admin-key-0123456789"
A = "tokenAAAAAAAAAAAAAAAAAAAA"
B = "tokenBBBBBBBBBBBBBBBBBBBB"
SRV = S.make_server("127.0.0.1", PORT)
threading.Thread(target=SRV.serve_forever, daemon=True).start()


def req(method, path, body=None, token=None, admin=None, headers=None, raw=None):
    h = {"Host": f"127.0.0.1:{PORT}"}
    if token:
        h["X-LC-Token"] = token
    if admin:
        h["X-LC-Admin"] = admin
    data = raw
    if body is not None:
        data = json.dumps(body).encode()
        h["Content-Type"] = "application/json"
    h.update(headers or {})
    c = http.client.HTTPConnection("127.0.0.1", PORT, timeout=10)
    c.putrequest(method, path, skip_host=True, skip_accept_encoding=True)
    for k, v in h.items():
        c.putheader(k, v)
    if data is not None and "Content-Length" not in h:
        c.putheader("Content-Length", str(len(data)))
    c.endheaders(data)
    r = c.getresponse()
    txt = r.read().decode()
    c.close()
    try:
        j = json.loads(txt)
    except ValueError:
        j = txt
    return r.status, j, dict(r.getheaders())


def ask(text, token=A, country="MD", client="firma", **kw):
    return req("POST", "/api/ask", {"messages": [{"role": "user", "text": text}], "country": country, "client": client, **kw}, token=token)


def set_auto(domain, level):
    return req("POST", "/api/admin/auto", {"domain": domain, "level": level}, admin=ADMIN)


class Base(unittest.TestCase):
    def setUp(self):
        S.limiter.reset()
        with S.tx() as c:
            c.execute("DELETE FROM cases")
            c.execute("DELETE FROM settings WHERE key IN ('auto','rules','kb_verified','policy')")
            c.execute("DELETE FROM usage")
            c.execute("DELETE FROM ask_req")
            for t in ("accounts", "sessions", "otp", "messages"):
                c.execute(f"DELETE FROM {t}")
            c.execute("DELETE FROM settings WHERE key='totp_last'")
        with S.K.klock:
            S.K.kdb.execute("DELETE FROM docs")


class TestStaticAndHeaders(Base):
    def test_404_page(self):
        st, body, h = req("GET", "/no-such-page")
        self.assertEqual(st, 404)
        if (S.SITE / "404.html").is_file():
            self.assertIn("text/html", h["Content-Type"])
            self.assertEqual(body, (S.SITE / "404.html").read_text())
        st, j, h = req("GET", "/api/no-such-route")
        self.assertEqual((st, j), (404, {"error": "not found"}))   # the API stays JSON

    def test_index_has_security_headers(self):
        st, body, h = req("GET", "/")
        self.assertEqual(st, 200)
        self.assertIn("script-src 'self'", h["Content-Security-Policy"])
        self.assertIn("frame-ancestors 'none'", h["Content-Security-Policy"])
        self.assertEqual(h["X-Frame-Options"], "DENY")
        self.assertEqual(h["X-Content-Type-Options"], "nosniff")
        self.assertEqual(h["Referrer-Policy"], "no-referrer")
        self.assertEqual(h["Server"], "LC")

    def test_no_dotfiles_no_listing(self):
        self.assertEqual(req("GET", "/.DS_Store")[0], 404)
        self.assertEqual(req("GET", "/assets/")[0], 404)
        self.assertEqual(req("GET", "/assets/.hidden")[0], 404)

    def test_api_config_flag(self):
        st, body, h = req("GET", "/assets/api-config.js")
        self.assertEqual((st, body), (200, "window.LC_API=true;"))

    def test_foreign_host_rejected(self):
        self.assertEqual(req("GET", "/api/health", headers={"Host": "evil.example"})[0], 421)

    def test_other_methods(self):
        self.assertEqual(req("PUT", "/api/cases", raw=b"")[0], 405)
        self.assertEqual(req("OPTIONS", "/api/ask")[0], 405)


class TestBasics(Base):
    def test_health(self):
        st, j, _ = req("GET", "/api/health")
        self.assertEqual(st, 200)
        self.assertEqual(j, {"ok": True, "ai": False, "model": None})

    def test_removed_routes_are_gone(self):
        for p in ("/api/kb", "/api/catalog", "/api/me/reminders", "/api/admin/catalog"):
            self.assertEqual(req("GET", p, token=A, admin=ADMIN)[0], 404, p)
        _, j, _ = ask("Termen TVA12?")
        cid = j["case"]["id"]
        for tail in ("accept", "reminder"):
            self.assertEqual(req("POST", f"/api/cases/{cid}/{tail}", {}, token=A)[0], 404, tail)
        for k in ("offer", "accepted_offer", "parent", "payment", "remind_at", "remind_sent"):
            self.assertNotIn(k, j["case"])
        self.assertNotIn("offer", j["reply"])
        self.assertNotIn("free", j["reply"])
        self.assertFalse(j["case"]["paid"])                               # a question is not a payment

    def test_invented_text_is_gone(self):
        low = S.system_prompt().lower() + S.agent.DRAFT_SYSTEM.lower() + json.dumps(S.agent.REFER, ensure_ascii=False).lower() + S.mail.SIGN.lower()
        for w in ("singur în fața", "ocrotitor", "gratuit", "fără bani", "asistentul fiscal", "oferta", "catalog"):
            self.assertNotIn(w, low, w)

    def test_unknown_route(self):
        self.assertEqual(req("GET", "/api/nothing")[0], 404)
        self.assertEqual(req("POST", "/api/nothing", {}, token=A)[0], 404)


class TestInputAndCSRF(Base):
    def test_token_required(self):
        self.assertEqual(req("GET", "/api/cases")[0], 401)
        self.assertEqual(req("GET", "/api/cases", token="short")[0], 401)
        self.assertEqual(ask("TVA12", token=None)[0], 401)

    def test_json_required(self):
        st, j, _ = req("POST", "/api/ask", token=A, raw=b'{"messages":[]}', headers={"Content-Type": "text/plain"})
        self.assertEqual(st, 415)

    def test_bad_json_and_shapes(self):
        self.assertEqual(req("POST", "/api/ask", token=A, raw=b"{nope", headers={"Content-Type": "application/json"})[0], 400)
        self.assertEqual(req("POST", "/api/ask", [1, 2], token=A)[0], 400)
        self.assertEqual(req("POST", "/api/ask", {"messages": []}, token=A)[0], 400)
        self.assertEqual(req("POST", "/api/ask", {"messages": [{"role": "user", "text": 5}]}, token=A)[0], 400)
        self.assertEqual(req("POST", "/api/ask", {"messages": [{"role": "robot", "text": "x"}]}, token=A)[0], 400)
        self.assertEqual(req("POST", "/api/ask", {"messages": [{"role": "user", "text": "x"}, {"role": "assistant", "text": "y"}]}, token=A)[0], 400)
        self.assertEqual(req("POST", "/api/ask", {"messages": [{"role": "user", "text": "x"}] * 31}, token=A)[0], 400)

    def test_body_limit(self):
        st, _, _ = req("POST", "/api/ask", {"messages": [{"role": "user", "text": "x" * 70_000}]}, token=A)
        self.assertEqual(st, 413)

    def test_cross_origin_post_blocked(self):
        self.assertEqual(req("POST", "/api/ask", {}, token=A, headers={"Origin": "https://evil.example"})[0], 403)
        self.assertEqual(req("POST", "/api/ask", {}, token=A, headers={"Origin": "null"})[0], 403)
        self.assertEqual(req("POST", "/api/ask", {}, token=A, headers={"Sec-Fetch-Site": "cross-site"})[0], 403)
        self.assertEqual(req("POST", "/api/ask", {}, token=A, headers={"Referer": "https://evil.example/x"})[0], 403)

    def test_same_origin_post_allowed(self):
        st, j, _ = req("POST", "/api/ask", {"messages": [{"role": "user", "text": "Termen TVA12?"}], "country": "MD"}, token=A,
                       headers={"Origin": f"http://127.0.0.1:{PORT}", "Sec-Fetch-Site": "same-origin"})
        self.assertEqual(st, 200)

    def test_service_request_validation(self):
        st, j, _ = req("POST", "/api/cases", {"title": "", "question": ""}, token=A)
        self.assertEqual(st, 400)
        self.assertIn("Completați", j["error"])


class TestAsk(Base):
    def test_no_country_question_scope_is_moldova(self):
        st, j, _ = ask("Cum se plătește TVA?", country="")
        self.assertEqual(st, 200)
        self.assertNotEqual(j["reply"]["kind"], "clarify")
        self.assertEqual(j["case"]["country"], "MD")

    def test_answer_with_source_is_released(self):
        st, j, _ = ask("Care e termenul pentru TVA12?")
        self.assertEqual(st, 200)
        self.assertEqual(j["mode"], "kb")
        self.assertEqual(j["reply"]["kind"], "answer")
        self.assertTrue(j["reply"]["visible"])
        self.assertEqual([s["id"] for s in j["reply"]["sources"]], ["MD-TVA12"])
        self.assertEqual(j["case"]["status"], "ai")
        self.assertTrue(j["case"]["ai"])
        self.assertNotIn("owner", j["case"])

    def test_fiscal_control_always_refers(self):
        st, j, _ = ask("Am primit o înștiințare de control fiscal de la SFS.")
        self.assertEqual(j["reply"]["kind"], "refer")
        self.assertFalse(j["reply"]["visible"])
        self.assertEqual(j["case"]["status"], "sens")
        self.assertTrue(j["case"]["sensitive"])
        self.assertEqual(j["case"]["ai"], "")

    def test_sensitive_beats_clarify(self):
        st, j, _ = ask("Executorul mi-a pus poprire pe cont", country="")
        self.assertEqual(j["reply"]["kind"], "refer")
        self.assertEqual(j["case"]["status"], "sens")

    def test_no_source_goes_to_review(self):
        st, j, _ = ask("Cum înregistrez o marcă comercială la OSIM?")
        self.assertIn(j["reply"]["kind"], ("refer", "answer"))
        if j["case"]:
            self.assertIn(j["case"]["status"], ("review", "sens"))

    def test_held_message_on_open_case(self):
        _, j, _ = ask("Control fiscal anunțat pentru firma mea")
        cid = j["case"]["id"]
        st, j2, _ = req("POST", "/api/ask", {"messages": [{"role": "user", "text": "Detaliu nou"}], "country": "MD", "caseId": cid}, token=A)
        self.assertEqual(j2["mode"], "held")
        self.assertEqual(j2["reply"]["kind"], "held")
        self.assertIn("Detaliu nou", j2["case"]["question"])

    def test_case_id_of_other_owner_opens_new_case(self):
        _, j, _ = ask("Control fiscal la firmă", token=A)
        st, j2, _ = req("POST", "/api/ask", {"messages": [{"role": "user", "text": "Termen TVA12"}], "country": "MD",
                                            "caseId": j["case"]["id"]}, token=B)
        self.assertNotEqual(j2["case"]["id"], j["case"]["id"])


class TestAutonomy(Base):
    def test_level_1_needs_approval(self):
        self.assertEqual(set_auto("TVA", 1)[1]["auto"]["TVA"], 1)
        _, j, _ = ask("Termen TVA12?")
        self.assertEqual(j["case"]["status"], "review")
        self.assertFalse(j["reply"]["visible"])
        self.assertEqual(j["case"]["ai"], "")          # hidden from the client until released
        self.assertEqual(j["case"]["sources"], [])

    def test_level_2_consultant_takes_over(self):
        set_auto("TVA", 2)
        _, j, _ = ask("Termen TVA12?")
        self.assertEqual(j["case"]["status"], "sens")

    def test_control_fiscal_is_locked(self):
        st, j, _ = set_auto("Control fiscal", 0)
        self.assertEqual(j["auto"]["Control fiscal"], 2)

    def test_auto_validation(self):
        self.assertEqual(set_auto("TVA", "0")[1]["auto"]["TVA"], 0)   # string ignored, default stays
        self.assertEqual(set_auto("TVA", True)[1]["auto"]["TVA"], 0)  # bool is not a level
        self.assertNotIn("Nope", set_auto("Nope", 1)[1]["auto"])

    def test_auto_requires_admin(self):
        self.assertEqual(req("POST", "/api/admin/auto", {"domain": "TVA", "level": 2}, token=A)[0], 401)


class TestOwnership(Base):
    def test_owner_sees_only_own_cases(self):
        ask("Termen TVA12?", token=A)
        ask("Contribuții pe salarii", token=B, country="MD")
        _, ja, _ = req("GET", "/api/cases", token=A)
        _, jb, _ = req("GET", "/api/cases", token=B)
        self.assertEqual(len(ja["cases"]), 1)
        self.assertEqual(len(jb["cases"]), 1)
        self.assertNotEqual(ja["cases"][0]["id"], jb["cases"][0]["id"])
        self.assertNotIn("rules", ja)

    def test_admin_sees_all(self):
        ask("Termen TVA12?", token=A)
        ask("Contribuții pe salarii", token=B, country="MD")
        _, j, _ = req("GET", "/api/cases", admin=ADMIN)
        self.assertTrue(j["admin"])
        self.assertEqual(len(j["cases"]), 2)
        self.assertIn("auto", j)

    def test_patch_rules(self):
        _, j, _ = ask("Termen TVA12?", token=A)
        cid = j["case"]["id"]
        self.assertEqual(req("POST", f"/api/cases/{cid}", {"patch": {"status": "review"}}, token=B)[0], 403)
        self.assertEqual(req("POST", f"/api/cases/{cid}", {"patch": {"status": "validated"}}, token=A)[0], 403)
        st, j2, _ = req("POST", f"/api/cases/{cid}", {"patch": {"status": "review"}}, token=A)
        self.assertEqual((st, j2["case"]["status"]), (200, "review"))
        self.assertEqual(req("POST", "/api/cases/LC-0000-0000", {"patch": {}}, token=A)[0], 404)

    def test_answer_hidden_until_validated(self):
        _, j, _ = ask("Control fiscal la firmă", token=A)
        cid = j["case"]["id"]
        req("POST", f"/api/cases/{cid}", {"patch": {"status": "taken", "answer": "Ciornă internă"}}, admin=ADMIN)
        _, jc, _ = req("GET", "/api/cases", token=A)
        self.assertEqual(jc["cases"][0]["answer"], "")
        req("POST", f"/api/cases/{cid}", {"patch": {"status": "validated", "answer": "Răspuns final", "corrected": True}}, admin=ADMIN)
        _, jc, _ = req("GET", "/api/cases", token=A)
        self.assertEqual(jc["cases"][0]["answer"], "Răspuns final")
        self.assertEqual(jc["cases"][0]["status"], "validated")
        va = jc["cases"][0]["validated_at"]
        self.assertTrue(isinstance(va, int) and abs(va - S.now_ms()) < 60_000)
        req("POST", f"/api/cases/{cid}", {"patch": {"status": "delivered"}}, admin=ADMIN)
        self.assertEqual(req("GET", "/api/cases", token=A)[1]["cases"][0]["validated_at"], va)   # kept after delivery

    def test_validated_at_empty_before(self):
        _, j, _ = ask("Termen TVA12?")
        self.assertIsNone(j["case"]["validated_at"])

    def test_document_draft_hidden_until_validated(self):
        st, j, _ = req("POST", "/api/cases", {"title": "Configurare e-Factura", "question": "SRL nou", "country": "MD",
                                             "client": "firma", "domain": "e-Factura", "contact": "x@example.invalid"}, token=A)
        self.assertEqual(st, 200)
        cid = j["case"]["id"]
        for _ in range(50):
            r = S.get_case(cid)
            if r["status"] == "review":
                break
            time.sleep(0.05)
        self.assertEqual(r["status"], "review")
        self.assertEqual(r["ai"], "")                                     # KB mode: nothing is drafted
        self.assertIn("Fără AI nu se poate redacta", r["history"])
        req("POST", f"/api/cases/{cid}", {"patch": {"status": "validated", "answer": "Gata"}}, admin=ADMIN)
        _, jc, _ = req("GET", "/api/cases", token=A)
        self.assertEqual(jc["cases"][0]["answer"], "Gata")

    def test_unknown_domain_defaults(self):
        st, j, _ = req("POST", "/api/cases", {"title": "x", "question": "y", "domain": "<script>"}, token=A)
        self.assertEqual(j["case"]["domain"], "Juridic")


class TestAdmin(Base):
    def test_check(self):
        self.assertEqual(req("GET", "/api/admin/check", admin=ADMIN)[:2], (200, {"ok": True}))
        self.assertEqual(req("GET", "/api/admin/check", admin="wrong")[:2], (200, {"ok": False}))
        self.assertEqual(req("GET", "/api/admin/check")[:2], (200, {"ok": False}))
        self.assertEqual(req("GET", "/api/admin/audit", admin="wrong")[0], 401)   # real admin routes keep 401

    def test_lockout(self):
        for _ in range(5):
            self.assertEqual(req("GET", "/api/admin/check", admin="wrong")[:2], (200, {"ok": False}))
        st, j, h = req("GET", "/api/admin/check", admin=ADMIN)
        self.assertEqual(st, 429)                           # locked even with the right key
        self.assertGreater(int(h["Retry-After"]), 800)      # ≈ 15 minutes
        st, j, _ = req("GET", "/api/cases", admin=ADMIN, token=A)
        self.assertEqual(st, 200)                           # client routes keep working
        self.assertNotIn("admin", j)

    def test_audit_has_no_client_text(self):
        _, j, _ = ask("Control fiscal secret-phrase-123", token=A)
        cid = j["case"]["id"]
        req("POST", f"/api/cases/{cid}", {"patch": {"status": "validated", "answer": "answer-phrase-456"}}, admin=ADMIN)
        req("POST", "/api/admin/rules", {"text": "rule-phrase-789"}, admin=ADMIN)
        st, a, _ = req("GET", "/api/admin/audit", admin=ADMIN)
        self.assertEqual(st, 200)
        dump = json.dumps(a)
        self.assertIn("case.patch", dump)
        self.assertIn("rule.add", dump)
        for s in ("secret-phrase", "answer-phrase", "rule-phrase"):
            self.assertNotIn(s, dump)
        self.assertEqual(req("GET", "/api/admin/audit", token=A)[0], 401)

    def test_rules(self):
        st, j, _ = req("POST", "/api/admin/rules", {"text": "  Regula unu  "}, admin=ADMIN)
        self.assertEqual(j["rules"][-1]["text"], "Regula unu")
        self.assertIn("Regula unu", S.system_prompt())

    def test_kb_verify_does_not_touch_file(self):
        before = Path(S.KB_FILE).read_bytes()
        st, j, _ = req("POST", "/api/admin/kb/verify", {"id": "MD-TVA12", "verified": True}, admin=ADMIN)
        self.assertEqual(st, 200)
        _, k, _ = req("GET", "/api/admin/kb", admin=ADMIN)
        self.assertTrue(next(e for e in k["entries"] if e["id"] == "MD-TVA12")["verified"])
        self.assertEqual(Path(S.KB_FILE).read_bytes(), before)
        self.assertEqual(req("POST", "/api/admin/kb/verify", {"id": "NOPE", "verified": True}, admin=ADMIN)[0], 404)

    def test_usage(self):
        st, j, _ = req("GET", "/api/admin/usage", admin=ADMIN)
        self.assertEqual(st, 200)
        self.assertEqual(j["budget"], 100000)


class TestRateLimit(Base):
    def test_ask_per_token(self):
        old = S.LIMITS["ask_tok"]
        S.LIMITS["ask_tok"] = (3, 3600)
        try:
            codes = [ask("Termen TVA12?")[0] for _ in range(4)]
        finally:
            S.LIMITS["ask_tok"] = old
        self.assertEqual(codes, [200, 200, 200, 429])
        self.assertEqual(ask("Termen TVA12?", token=B)[0], 200)   # other token unaffected

    def test_retry_after_header(self):
        old = S.LIMITS["ask_tok"]
        S.LIMITS["ask_tok"] = (1, 3600)
        try:
            ask("Termen TVA12?")
            st, j, h = ask("Termen TVA12?")
        finally:
            S.LIMITS["ask_tok"] = old
        self.assertEqual(st, 429)
        self.assertTrue(3500 <= int(h["Retry-After"]) <= 3601)

    def test_per_ip(self):
        old = S.LIMITS["ip"]
        S.LIMITS["ip"] = (5, 60)
        try:
            codes = [req("GET", "/api/health")[0] for _ in range(6)]
        finally:
            S.LIMITS["ip"] = old
        self.assertEqual(codes[-1], 429)
        self.assertEqual(codes[:5], [200] * 5)

    def test_keys_are_hashed(self):
        ask("Termen TVA12?")
        self.assertFalse(any("127.0.0.1" in k or A in k for k in S.limiter.hits))


class TestIdempotency(Base):
    def ask_rid(self, rid, token=A, text="Termen TVA12?"):
        return req("POST", "/api/ask", {"messages": [{"role": "user", "text": text}], "country": "MD", "requestId": rid}, token=token)

    def test_repeat_returns_stored_reply(self):
        st, j1, _ = self.ask_rid("req-1")
        st2, j2, _ = self.ask_rid("req-1")
        self.assertEqual((st, st2), (200, 200))
        self.assertEqual(j1["case"]["id"], j2["case"]["id"])
        self.assertEqual(j1["reply"], j2["reply"])
        self.assertTrue(j2["replay"])
        self.assertNotIn("replay", j1)
        self.assertEqual(len(req("GET", "/api/cases", token=A)[1]["cases"]), 1)

    def test_replay_does_not_spend_rate_limit(self):
        old = S.LIMITS["ask_tok"]
        S.LIMITS["ask_tok"] = (1, 3600)
        try:
            codes = [self.ask_rid("req-x")[0] for _ in range(3)]
        finally:
            S.LIMITS["ask_tok"] = old
        self.assertEqual(codes, [200, 200, 200])

    def test_scoped_per_token(self):
        _, ja, _ = self.ask_rid("same", token=A)
        _, jb, _ = self.ask_rid("same", token=B)
        self.assertNotEqual(ja["case"]["id"], jb["case"]["id"])

    def test_clarify_replay(self):
        real = S.agent.ask_kb
        S.agent.ask_kb = lambda msgs, country: {"kind": "clarify", "title": "", "domain": "Altele", "country": "MD", "short": "", "steps": [],
                                                "sources": [], "question": "Firmă sau persoană?", "options": ["Firmă", "Persoană"], "note": "", "sensitive": False}
        try:
            st, j1, _ = req("POST", "/api/ask", {"messages": [{"role": "user", "text": "TVA?"}], "requestId": "c1"}, token=A)
            st, j2, _ = req("POST", "/api/ask", {"messages": [{"role": "user", "text": "TVA?"}], "requestId": "c1"}, token=A)
        finally:
            S.agent.ask_kb = real
        self.assertEqual(j1["reply"]["kind"], "clarify")
        self.assertEqual((j2["reply"], j2["case"]), (j1["reply"], None))

    def test_bad_request_id(self):
        for rid in ("has space", "x" * 65, 12, "é"):
            self.assertEqual(self.ask_rid(rid)[0], 400)

    def test_failed_request_is_not_stored(self):
        orig = S.K.kb_index
        S.K.kb_index = lambda: (_ for _ in ()).throw(RuntimeError("boom"))
        try:
            self.assertEqual(self.ask_rid("r-fail")[0], 500)
        finally:
            S.K.kb_index = orig
        st, j, _ = self.ask_rid("r-fail")
        self.assertEqual(st, 200)
        self.assertNotIn("replay", j)

    def test_erase_drops_stored_replies(self):
        self.ask_rid("r-e")
        req("POST", "/api/me/erase", {"confirm": True}, token=A)
        self.assertEqual(S.q("SELECT COUNT(*) n FROM ask_req WHERE owner=?", (A,))[0]["n"], 0)


class TestPrivacy(Base):
    def test_delete_alias(self):
        ask("Termen TVA12?", token=A)
        self.assertEqual(req("POST", "/api/me/delete", {"confirm": True}, token=A)[1], {"erased": 1})
        self.assertEqual(req("POST", "/api/me/delete", {"confirm": True})[0], 401)

    def test_export_and_erase(self):
        ask("Termen TVA12?", token=A)
        ask("Control fiscal", token=A)
        ask("Termen TVA12?", token=B)
        st, j, h = req("GET", "/api/me/export", token=A)
        self.assertEqual(st, 200)
        self.assertEqual(len(j["cases"]), 2)
        self.assertIn("attachment", h["Content-Disposition"])
        self.assertEqual(req("POST", "/api/me/erase", {}, token=A)[0], 400)
        st, j, _ = req("POST", "/api/me/erase", {"confirm": True}, token=A)
        self.assertEqual((st, j["erased"]), (200, 2))
        self.assertEqual(req("GET", "/api/cases", token=A)[1]["cases"], [])
        self.assertEqual(len(req("GET", "/api/cases", token=B)[1]["cases"]), 1)

    def test_retention(self):
        _, j, _ = ask("Termen TVA12?")
        with S.tx() as c:
            c.execute("UPDATE cases SET updated=0 WHERE id=?", (j["case"]["id"],))
        self.assertEqual(S.purge_expired(), 1)
        self.assertIsNone(S.get_case(j["case"]["id"]))


class TestErrors(Base):
    def test_no_stack_trace(self):
        orig = S.K.kb_index
        S.K.kb_index = lambda: (_ for _ in ()).throw(RuntimeError("secret internals"))
        try:
            st, j, _ = ask("Termen TVA12?")
        finally:
            S.K.kb_index = orig
        self.assertEqual((st, j), (500, {"error": "internal"}))


# ---------------------------------------------------------------- AI path, with a fake client (no network)
def fake_msg(stop="end_turn", payload=None, cr=0):
    payload = payload or {"kind": "answer", "title": "Termen TVA12", "domain": "TVA", "country": "MD", "short": "Pe 25.",
                          "steps": ["Depuneți electronic."], "sources": ["MD-TVA12", "INVENTAT"], "question": "", "options": [],
                          "note": "", "sensitive": False}
    return SimpleNamespace(stop_reason=stop, stop_details=SimpleNamespace(category="cyber") if stop == "refusal" else None,
                           content=[] if stop == "refusal" else [SimpleNamespace(type="text", text=json.dumps(payload))],
                           usage=SimpleNamespace(input_tokens=100, output_tokens=50, cache_creation_input_tokens=0,
                                                 cache_read_input_tokens=cr, iterations=None))


class FakeClient:
    def __init__(self, msg):
        self.calls = []
        outer = self

        class Mgr:
            def __init__(self, **kw):
                outer.calls.append(kw)

            def __enter__(self):
                return _Stream(msg)

            def __exit__(self, *a):
                return False

        self.beta = SimpleNamespace(messages=SimpleNamespace(stream=lambda **kw: Mgr(**kw)))
        self.messages = SimpleNamespace(stream=lambda **kw: Mgr(**kw))


class _Stream:
    def __init__(self, msg):
        self.msg = msg

    def __iter__(self):
        return iter(())

    def get_final_message(self):
        return self.msg


class TestAIPath(Base):
    def run_with(self, msg, text="Termen TVA12?"):
        fake = FakeClient(msg)
        orig_claude, orig_env = S.agent.claude, os.environ.get("ANTHROPIC_API_KEY")
        S.agent.claude = lambda: fake
        os.environ["ANTHROPIC_API_KEY"] = "test-not-a-key"
        try:
            return ask(text), fake
        finally:
            S.agent.claude = orig_claude
            os.environ["ANTHROPIC_API_KEY"] = orig_env or ""

    def test_request_shape_and_source_filter(self):
        (st, j, _), fake = self.run_with(fake_msg(cr=4000))
        self.assertEqual((st, j["mode"]), (200, "ai"))
        self.assertEqual([s["id"] for s in j["reply"]["sources"]], ["MD-TVA12"])   # invented id dropped
        kw = fake.calls[0]
        self.assertEqual(kw["model"], S.MODEL)
        self.assertEqual(kw["betas"], [S.FALLBACK_BETA])
        self.assertEqual(kw["fallbacks"], "default")
        self.assertEqual(kw["thinking"], {"type": "adaptive"})
        self.assertEqual(kw["output_config"]["format"]["type"], "json_schema")
        self.assertEqual(kw["system"][0]["cache_control"], {"type": "ephemeral"})
        self.assertNotIn(S.today(), kw["system"][0]["text"])           # date lives in the user turn, not the cached prefix
        self.assertIn(S.today(), kw["messages"][-1]["content"][-1]["text"])
        u = S.usage_today()
        self.assertEqual((u["calls"], u["cache_read"], u["input"]), (1, 4000, 100))

    def test_refusal_becomes_refer(self):
        (st, j, _), _ = self.run_with(fake_msg("refusal"))
        self.assertEqual(j["reply"]["kind"], "refer")
        self.assertEqual(j["case"]["status"], "sens")
        self.assertEqual(S.usage_today()["refusals"], 1)

    def test_max_tokens_falls_back_to_kb(self):
        (st, j, _), _ = self.run_with(fake_msg("max_tokens"))
        self.assertEqual((st, j["mode"]), (200, "kb"))

    def test_bad_model_json_falls_back_to_kb(self):
        m = fake_msg()
        m.content = [SimpleNamespace(type="text", text="{not json")]
        (st, j, _), _ = self.run_with(m)
        self.assertEqual(j["mode"], "kb")

    def test_budget_guard(self):
        S.record_usage(input=200_000)
        (st, j, _), fake = self.run_with(fake_msg())
        self.assertEqual(j["mode"], "kb")
        self.assertEqual(fake.calls, [])                                # no API call made over budget

    def test_model_cannot_skip_fiscal_control(self):
        p = {"kind": "answer", "title": "x", "domain": "TVA", "country": "MD", "short": "y", "steps": [], "sources": ["MD-TVA12"],
             "question": "", "options": [], "note": "", "sensitive": False}
        (st, j, _), _ = self.run_with(fake_msg(payload=p), text="Am control fiscal mâine, ce fac?")
        self.assertEqual(j["case"]["status"], "sens")


# ---------------------------------------------------------------- knowledge base, policy, requests, drafts
class TestKBAdmin(Base):
    DOC = {"category": "jurisprudenta", "title": "Hotărâre test", "text": "Instanța a reținut termenul de prescripție.", "country": "MD",
           "domain": "Juridic", "source_title": "Dosar test", "source_url": "https://example.invalid/d"}

    def test_requires_admin(self):
        self.assertEqual(req("GET", "/api/admin/kb")[0], 401)
        self.assertEqual(req("POST", "/api/admin/kb", self.DOC)[0], 401)
        self.assertEqual(req("POST", "/api/admin/kb/delete", {"id": "MD-EFACT"}, token=A)[0], 401)

    def test_upload_edit_delete_document(self):
        st, j, _ = req("POST", "/api/admin/kb", self.DOC, admin=ADMIN)
        self.assertEqual(st, 200)
        e = j["entry"]
        self.assertTrue(e["id"].startswith("DOC-"))
        self.assertEqual((e["origin"], e["verified"], e["source"]["title"]), ("owner", False, "Dosar test"))
        self.assertIn(e["id"], S.K.kb_index())
        self.assertIn("prescripție", S.system_prompt())
        req("POST", "/api/admin/kb/verify", {"id": e["id"], "verified": True}, admin=ADMIN)
        self.assertTrue(S.K.kb_index()[e["id"]]["verified"])
        st, j, _ = req("POST", "/api/admin/kb", dict(self.DOC, id=e["id"], text="Alt text."), admin=ADMIN)
        self.assertEqual((st, j["entry"]["text"], j["entry"]["verified"]), (200, "Alt text.", False))   # an edit voids the confirmation
        self.assertEqual(req("GET", f"/api/admin/kb?id={e['id']}", admin=ADMIN)[1]["entry"]["text"], "Alt text.")
        self.assertEqual(req("POST", "/api/admin/kb/delete", {"id": e["id"]}, admin=ADMIN)[0], 200)
        self.assertNotIn(e["id"], S.K.kb_index())
        self.assertEqual(req("POST", "/api/admin/kb/delete", {"id": e["id"]}, admin=ADMIN)[0], 404)

    def test_file_entry_overlay_never_writes_the_file(self):
        before = Path(S.KB_FILE).read_bytes()
        st, j, _ = req("POST", "/api/admin/kb", dict(self.DOC, id="MD-EFACT", category="legislatie", country="MD", domain="e-Factura", text="Text nou."), admin=ADMIN)
        self.assertEqual((st, j["entry"]["text"]), (200, "Text nou."))
        self.assertEqual(sum(e["id"] == "MD-EFACT" for e in S.K.kb()["entries"]), 1)
        self.assertEqual(req("POST", "/api/admin/kb/delete", {"id": "MD-EFACT"}, admin=ADMIN)[0], 200)
        self.assertNotIn("MD-EFACT", S.K.kb_index())
        req("POST", "/api/admin/kb/delete", {"id": "MD-TVA12"}, admin=ADMIN)
        self.assertNotIn("MD-TVA12", S.K.kb_index())
        self.assertEqual(Path(S.KB_FILE).read_bytes(), before)

    def test_validation_and_categories(self):
        _, j, _ = req("GET", "/api/admin/kb", admin=ADMIN)
        self.assertEqual(set(j["categories"]), {"legislatie", "jurisprudenta", "modele", "opinii", "referinta", "instructiuni"})
        self.assertEqual({e["origin"] for e in j["entries"]}, {"file"})
        for bad in ({"category": "x"}, {"title": ""}, {"text": " "}, {"country": "FR"}, {"domain": "<b>"}):
            self.assertEqual(req("POST", "/api/admin/kb", dict(self.DOC, **bad), admin=ADMIN)[0], 400, bad)
        self.assertEqual(req("POST", "/api/admin/kb", dict(self.DOC, id="NOPE"), admin=ADMIN)[0], 404)

    def test_large_upload_and_retrieval(self):
        text = ("Paragraf fără legătură. " * 2000) + "Clauza de arbitraj comercial se aplică. " + ("Alt paragraf. " * 2000)
        st, j, _ = req("POST", "/api/admin/kb", dict(self.DOC, text=text), admin=ADMIN)
        self.assertEqual(st, 200)                                         # over the 64 KB client limit
        kid = j["entry"]["id"]
        self.assertNotIn("arbitraj", S.system_prompt())                   # long documents stay out of the cached prefix
        parts = S.K.kb_excerpts("Ce spune clauza de arbitraj?", "MD")
        self.assertEqual(parts[0][0], kid)
        self.assertIn("arbitraj", parts[0][1])
        self.assertLessEqual(len(parts[0][1]), 6000)
        self.assertEqual(S.K.kb_excerpts("Ce spune clauza de arbitraj?", "XX"), [])

    def test_instructions_go_to_the_prompt_not_to_sources(self):
        req("POST", "/api/admin/kb", dict(self.DOC, category="instructiuni", text="Citați întâi legea."), admin=ADMIN)
        p = S.system_prompt()
        self.assertIn("Instrucțiuni din baza de cunoștințe", p)
        self.assertEqual(p.count("Citați întâi legea."), 1)

    def test_client_text_never_enters_the_kb(self):
        ask("Termen TVA12 pentru Ion Popescu?")
        req("POST", "/api/cases", {"title": "Contract", "question": "Ion Popescu"}, token=A)
        self.assertNotIn("Popescu", json.dumps(S.K.kb(), ensure_ascii=False))
        with S.K.klock:
            self.assertEqual(S.K.kdb.execute("SELECT COUNT(*) FROM docs").fetchone()[0], 0)
        self.assertTrue((Path(TMP) / "kb.db").exists() and (Path(TMP) / "lc.db").exists())

    def test_audit_has_ids_only(self):
        _, j, _ = req("POST", "/api/admin/kb", self.DOC, admin=ADMIN)
        rows = req("GET", "/api/admin/audit", admin=ADMIN)[1]["entries"]
        self.assertEqual((rows[0]["action"], rows[0]["target"]), ("kb.add", j["entry"]["id"]))
        self.assertNotIn("prescripție", json.dumps(rows, ensure_ascii=False))


class TestPolicy(Base):
    def test_requires_admin(self):
        self.assertEqual(req("GET", "/api/admin/policy")[0], 401)
        self.assertEqual(req("POST", "/api/admin/policy", {"style": "x"}, token=A)[0], 401)

    def test_set_reaches_the_prompt(self):
        st, j, _ = req("POST", "/api/admin/policy", {"competence": "Doar TVA.", "limits": "Fără sfaturi penale.", "style": "Foarte scurt."}, admin=ADMIN)
        self.assertEqual(st, 200)
        p = S.system_prompt()
        for t in ("Doar TVA.", "Fără sfaturi penale.", "Foarte scurt."):
            self.assertIn(t, p)
        self.assertEqual(req("GET", "/api/admin/policy", admin=ADMIN)[1]["policy"]["style"], "Foarte scurt.")

    def test_validation(self):
        self.assertEqual(req("POST", "/api/admin/policy", {"style": "  "}, admin=ADMIN)[0], 400)
        self.assertEqual(req("POST", "/api/admin/policy", {"disabled_domains": ["Nimic"]}, admin=ADMIN)[0], 400)

    def test_disabled_domain_goes_to_the_consultant(self):
        req("POST", "/api/admin/policy", {"disabled_domains": ["TVA"]}, admin=ADMIN)
        _, j, _ = ask("Până când depun decontul de TVA TVA12?")
        self.assertEqual(j["case"]["status"], "sens")
        self.assertFalse(j["reply"].get("visible"))


def wait_case(cid, *want):
    for _ in range(100):
        r = S.get_case(cid)
        if r["status"] in want:
            return r
        time.sleep(0.02)
    return S.get_case(cid)


class TestRequests(Base):
    def post(self, kind, title="Contract de chirie", question="Două părți, un apartament.", **kw):
        return req("POST", "/api/cases", {"type": kind, "title": title, "question": question, **kw}, token=A)

    def test_types_and_default_domains(self):
        for kind, dom in S.CASE_TYPES.items():
            st, j, _ = self.post(kind)
            self.assertEqual((st, j["case"]["kind"], j["case"]["domain"]), (200, kind, dom))
        self.assertEqual(self.post("orice")[0], 400)

    def test_sensitive_request_gets_no_ai_work(self):
        _, j, _ = self.post("document", question="Am primit o poprire de la executor.")
        r = wait_case(j["case"]["id"], "sens")
        self.assertEqual((r["status"], r["ai"], bool(r["sensitive"])), ("sens", "", True))

    def test_takeover_domain_gets_no_ai_work(self):
        set_auto("Juridic", 2)
        _, j, _ = self.post("document")
        self.assertEqual(wait_case(j["case"]["id"], "sens")["status"], "sens")

    def test_consultation_waits_for_the_consultant(self):
        _, j, _ = self.post("consultatie")
        time.sleep(0.1)
        self.assertEqual(S.get_case(j["case"]["id"])["status"], "nou")

    def test_consultation_thread(self):
        _, j, _ = self.post("consultatie")
        cid = j["case"]["id"]
        st, j, _ = req("POST", f"/api/cases/{cid}/messages", {"text": "Am o întrebare."}, token=A)
        self.assertEqual(st, 200)
        self.assertEqual([m["author"] for m in j["case"]["messages"]], ["client"])
        st, j, _ = req("POST", f"/api/cases/{cid}/messages", {"text": "Vă răspund."}, admin=ADMIN)
        self.assertEqual((st, j["case"]["status"]), (200, "taken"))
        msgs = req("GET", "/api/cases", token=A)[1]["cases"][0]["messages"]   # a consultant's words reach the client at once
        self.assertEqual([(m["author"], m["text"]) for m in msgs], [("client", "Am o întrebare."), ("consultant", "Vă răspund.")])
        self.assertEqual(req("POST", f"/api/cases/{cid}/messages", {"text": "x"}, token=B)[0], 403)
        self.assertEqual(req("POST", f"/api/cases/{cid}/messages", {"text": "  "}, token=A)[0], 400)
        req("POST", f"/api/cases/{cid}", {"patch": {"status": "delivered"}}, admin=ADMIN)
        self.assertEqual(req("POST", f"/api/cases/{cid}/messages", {"text": "x"}, token=A)[0], 409)
        self.assertNotIn("Vă răspund", json.dumps(req("GET", "/api/admin/audit", admin=ADMIN)[1], ensure_ascii=False))

    def test_messages_only_on_consultations(self):
        _, j, _ = self.post("document")
        self.assertEqual(req("POST", f"/api/cases/{j['case']['id']}/messages", {"text": "x"}, token=A)[0], 400)

    def test_thread_is_erased_and_exported(self):
        _, j, _ = self.post("consultatie")
        cid = j["case"]["id"]
        req("POST", f"/api/cases/{cid}/messages", {"text": "Secret."}, token=A)
        self.assertIn("Secret.", json.dumps(req("GET", "/api/me/export", token=A)[1], ensure_ascii=False))
        req("POST", "/api/me/erase", {"confirm": True}, token=A)
        self.assertEqual(S.q("SELECT COUNT(*) n FROM messages")[0]["n"], 0)

    def test_ask_cannot_overwrite_a_request(self):
        _, j, _ = self.post("document")
        cid = j["case"]["id"]
        wait_case(cid, "review")
        _, a, _ = ask("Termen TVA12?", caseId=cid)
        self.assertNotEqual(a["case"]["id"], cid)


class TestDrafting(Base):
    def run_draft(self, msg, kind="document", question="Două părți, un apartament."):
        fake = FakeClient(msg)
        orig_claude, orig_env = S.agent.claude, os.environ.get("ANTHROPIC_API_KEY")
        S.agent.claude = lambda: fake
        os.environ["ANTHROPIC_API_KEY"] = "test-not-a-key"
        try:
            _, j, _ = req("POST", "/api/cases", {"type": kind, "title": "Contract de chirie", "question": question, "country": "MD"}, token=A)
            return wait_case(j["case"]["id"], "review", "sens"), fake
        finally:
            S.agent.claude = orig_claude
            os.environ["ANTHROPIC_API_KEY"] = orig_env or ""

    def payload(self, **kw):
        return {"title": "Contract de chirie", "draft": "CONTRACT\nChiriaș: [—]", "sources": ["MD-CET18", "INVENTAT"],
                "missing": ["numele chiriașului"], "note": "", "sensitive": False, **kw}

    def test_draft_is_labelled_held_and_uses_its_own_schema(self):
        r, fake = self.run_draft(fake_msg(payload=self.payload()))
        self.assertEqual(r["status"], "review")
        self.assertTrue(r["ai"].startswith("Generat de AI · nevalidat"))
        self.assertIn("CONTRACT", r["ai"])
        self.assertIn("numele chiriașului", r["ai"])
        self.assertEqual(json.loads(r["sources"]), ["MD-CET18"])          # invented id dropped
        kw = fake.calls[0]
        self.assertIn("draft", kw["output_config"]["format"]["schema"]["properties"])
        self.assertIn("proiectul unui document juridic", kw["system"][0]["text"])
        view = req("GET", "/api/cases", token=A)[1]["cases"][0]
        self.assertEqual((view["ai"], view["sources"]), ("", []))         # hidden until validated
        req("POST", f"/api/cases/{r['id']}", {"patch": {"status": "validated", "answer": "Final"}}, admin=ADMIN)
        self.assertIn("CONTRACT", req("GET", "/api/cases", token=A)[1]["cases"][0]["ai"])

    def test_model_flags_sensitive(self):
        r, _ = self.run_draft(fake_msg(payload=self.payload(draft="", sensitive=True)))
        self.assertEqual((r["status"], r["ai"]), ("sens", ""))

    def test_refusal_and_failure_leave_no_draft(self):
        r, _ = self.run_draft(fake_msg("refusal"))
        self.assertEqual((r["status"], r["ai"]), ("sens", ""))
        r, _ = self.run_draft(fake_msg("max_tokens"))
        self.assertEqual((r["status"], r["ai"]), ("review", ""))
        self.assertIn("nu a putut fi generat", r["history"])

    def test_sensitive_text_makes_no_call(self):
        r, fake = self.run_draft(fake_msg(payload=self.payload()), question="Contestație la decizia de impunere.")
        self.assertEqual((r["status"], fake.calls), ("sens", []))

    def test_declaration_request_list(self):
        r, _ = self.run_draft(fake_msg(), kind="declaratie")
        self.assertEqual(r["status"], "review")
        self.assertTrue(r["ai"].startswith("Generat de AI · nevalidat"))


class TestClients(Base):
    def _case(self, token, text="Am nevoie de un contract"):
        return req("POST", "/api/cases", {"type": "document", "title": "Document", "question": text, "contact": "c@example.com"}, token=token)

    def test_needs_admin(self):
        self.assertEqual(req("GET", "/api/admin/clients")[0], 401)
        self.assertEqual(req("POST", "/api/admin/clients", {"id": "x", "note": "y"}, token=A)[0], 401)

    def test_record_gathers_cases_and_hides_the_token(self):
        tok = "clientrecordtoken0001"
        self._case(tok); self._case(tok, "Al doilea")
        _, j, _ = req("GET", "/api/admin/clients", admin=ADMIN)
        c = next(x for x in j["clients"] if x["contact"] == "c@example.com" and x["cases"] == 2)
        self.assertNotIn(tok, json.dumps(j))
        _, d, _ = req("GET", "/api/admin/clients?id=" + c["id"], admin=ADMIN)
        self.assertEqual(len(d["client"]["list"]), 2)

    def test_note_kept_and_erased_with_the_client(self):
        tok = "clientnotetoken000001"
        self._case(tok)
        cid = S.CL.client_id(tok) if hasattr(S, "CL") else __import__("lc.clients").clients.client_id(tok)
        self.assertEqual(req("POST", "/api/admin/clients", {"id": cid, "note": "Sună după ora 18."}, admin=ADMIN)[1]["client"]["note"], "Sună după ora 18.")
        self.assertEqual(req("POST", "/api/admin/clients", {"id": "nimic", "note": "x"}, admin=ADMIN)[0], 404)
        req("POST", "/api/me/erase", {"confirm": True}, token=tok)
        self.assertEqual(S.q("SELECT count(*) n FROM client_notes")[0]["n"], 0)


class TestOwnerAlerts(Base):
    def test_new_case_alerts_without_client_text(self):
        sent = []
        real = S.mailer.send
        S.mailer.send = lambda to, ev, **v: sent.append((to, ev, v))
        try:
            self.assertEqual(req("POST", "/api/admin/policy", {"notify_email": "owner@example.com"}, admin=ADMIN)[0], 200)
            req("POST", "/api/cases", {"type": "document", "title": "Doc", "question": "SECRET client"}, token=A)
            self.assertEqual([s[:2] for s in sent], [("owner@example.com", "owner_case")])
            self.assertNotIn("SECRET", json.dumps(sent))
            sent.clear()
            req("POST", "/api/admin/policy", {"notify_email": ""}, admin=ADMIN)
            req("POST", "/api/cases", {"type": "document", "title": "Doc", "question": "Alta"}, token=A)
            self.assertEqual(sent, [])
        finally:
            S.mailer.send = real

    def test_address_validated(self):
        self.assertEqual(req("POST", "/api/admin/policy", {"notify_email": "nu-e-adresa"}, admin=ADMIN)[0], 400)
        self.assertEqual(req("POST", "/api/admin/policy", {"kb_review_days": -1}, admin=ADMIN)[0], 400)


class TestKBFreshness(Base):
    def _e(self):
        return req("GET", "/api/admin/kb", admin=ADMIN)[1]

    def test_unconfirmed_is_stale_with_no_date(self):
        j = self._e()
        self.assertEqual(j["stale"], len(j["entries"]))
        self.assertEqual(j["entries"][0]["stale"], "neverificat")
        self.assertEqual(j["entries"][0]["reviewed_at"], "")

    def test_confirmation_clears_edit_restores_interval_expires(self):
        kid = req("POST", "/api/admin/kb", {"category": "legislatie", "title": "Lege", "text": "Text"}, admin=ADMIN)[1]["entry"]["id"]
        one = lambda: next(x for x in self._e()["entries"] if x["id"] == kid)
        req("POST", "/api/admin/kb/verify", {"id": kid, "verified": True}, admin=ADMIN)
        self.assertEqual(one()["stale"], "")
        self.assertEqual(one()["reviewed_at"], S.today())
        marks = S.setting("kb_verified", {}); marks[kid]["at"] = "2020-01-01"; S.set_setting("kb_verified", marks)
        self.assertEqual(one()["stale"], "")                      # no interval set: no expiry invented
        req("POST", "/api/admin/policy", {"kb_review_days": 30}, admin=ADMIN)
        self.assertEqual(one()["stale"], "verificare expirată")
        req("POST", "/api/admin/kb", {"id": kid, "category": "legislatie", "title": "Lege", "text": "Text nou"}, admin=ADMIN)
        self.assertEqual(one()["stale"], "text schimbat")


class TestMoldovaScope(Base):
    def test_romania_is_refused_in_kb_and_ignored_in_requests(self):
        self.assertEqual(req("POST", "/api/admin/kb", {"category": "legislatie", "title": "L", "text": "T", "country": "RO"}, admin=ADMIN)[0], 400)
        _, j, _ = req("POST", "/api/cases", {"type": "document", "title": "D", "question": "Q", "country": "RO"}, token=A)
        self.assertEqual(j["case"]["country"], "MD")
        self.assertNotIn("România", S.system_prompt())

    def test_old_romanian_case_still_loads(self):
        cid = S.create_case(A, kind="question", title="Vechi", question="Q", country="RO", status="ai", ai="x")["id"]
        st, j, _ = req("GET", "/api/cases", token=A)
        self.assertEqual(st, 200)
        self.assertEqual(next(c for c in j["cases"] if c["id"] == cid)["country"], "RO")
        self.assertEqual(req("GET", "/api/cases", admin=ADMIN)[0], 200)


class TestMigration(unittest.TestCase):
    def test_old_database_is_upgraded(self):
        f = Path(tempfile.mkdtemp(prefix="lc-mig-")) / "old.db"
        c = sqlite3.connect(f, isolation_level=None)
        c.executescript("""CREATE TABLE cases(id TEXT PRIMARY KEY, owner TEXT NOT NULL, kind TEXT, domain TEXT, title TEXT,
          question TEXT, ai TEXT DEFAULT '', answer TEXT DEFAULT '', corrected INTEGER DEFAULT 0, status TEXT,
          contact TEXT DEFAULT '', paid INTEGER DEFAULT 0, sensitive INTEGER DEFAULT 0, country TEXT DEFAULT '',
          client TEXT DEFAULT '', sources TEXT DEFAULT '[]', history TEXT DEFAULT '[]', created INTEGER, updated INTEGER);
          CREATE TABLE settings(key TEXT PRIMARY KEY, value TEXT);
          INSERT INTO cases(id,owner,kind,domain,title,question,status,created,updated)
          VALUES('LC-2611-0101','tokenAAAAAAAAAAAAAAAAAAAA','question','TVA','T','Q','ai',1,1);""")
        c.row_factory = sqlite3.Row
        self.assertEqual(S.migrate(c), S.SCHEMA_VERSION)
        self.assertEqual(c.execute("PRAGMA user_version").fetchone()[0], S.SCHEMA_VERSION)
        cols = {r[1] for r in c.execute("PRAGMA table_info(cases)")}
        self.assertTrue({"validated_at", "offer", "accepted_offer", "parent", "payment", "deadline", "remind_at"} <= cols)   # old columns stay
        self.assertTrue(c.execute("SELECT 1 FROM sqlite_master WHERE name='messages'").fetchone())
        out = S.row_out(c.execute("SELECT * FROM cases").fetchone())
        self.assertEqual((out["id"], out["messages"]), ("LC-2611-0101", []))
        self.assertNotIn("offer", out)
        self.assertEqual(S.migrate(c), S.SCHEMA_VERSION)                  # idempotent
        c.execute(f"PRAGMA user_version={S.SCHEMA_VERSION + 1}")
        with self.assertRaises(RuntimeError):                             # a newer database is never touched
            S.migrate(c)
        c.close()


# ---------------------------------------------------------------- accounts: e-mail code login
def outbox():
    d = Path(TMP) / "outbox"
    return sorted(d.iterdir()) if d.exists() else []


def last_code():
    import re
    return re.search(r"\b(\d{6})\b", outbox()[-1].read_text()).group(1)


def sid_of(h):
    return h["Set-Cookie"].split(";")[0]


class TestAuth(Base):
    def setUp(self):
        super().setUp()
        S.mailer.sync = True
        for f in outbox():
            f.unlink()

    def login(self, email="ana@example.invalid", token=A):
        self.assertEqual(req("POST", "/api/auth/start", {"email": email})[0], 200)
        return req("POST", "/api/auth/verify", {"email": email, "code": last_code()}, token=token)

    def test_login_merges_cases_and_sets_cookie(self):
        ask("Care e termenul pentru TVA12?", token=A)
        st, j, h = self.login()
        self.assertEqual((st, j["merged"], j["account"]["email"]), (200, 1, "ana@example.invalid"))
        ck = h["Set-Cookie"]
        for part in ("HttpOnly", "SameSite=Lax", "Path=/", "Max-Age="):
            self.assertIn(part, ck)
        self.assertNotIn("Secure", ck)                                    # dev over http; Secure when LC_HSTS=1
        cookie = {"Cookie": sid_of(h)}
        _, me, _ = req("GET", "/api/me", headers=cookie)
        self.assertEqual(me["account"]["email"], "ana@example.invalid")
        self.assertEqual(len(req("GET", "/api/cases", headers=cookie)[1]["cases"]), 1)   # no token needed
        self.assertEqual(req("GET", "/api/cases", token=A)[1]["cases"], [])               # moved out of the token
        st, j, _ = ask("Contribuții pe salarii", token=B, country="MD")
        self.assertEqual(req("GET", "/api/me", token=A)[1]["account"], None)
        req("POST", "/api/auth/logout", {}, headers=cookie)
        self.assertEqual(req("GET", "/api/me", headers=cookie)[1]["account"], None)

    def test_code_is_hashed_single_use_and_limited(self):
        req("POST", "/api/auth/start", {"email": "Ana@Example.invalid "})
        code = last_code()
        self.assertFalse(S.q("SELECT 1 FROM otp WHERE code_h LIKE ?", (f"%{code}%",)))
        self.assertNotIn("ana@example", json.dumps([dict(r) for r in S.q("SELECT * FROM otp")]))
        self.assertEqual(req("POST", "/api/auth/start", {"email": "ana@example.invalid"})[0], 429)   # resend cooldown
        wrong = "000000" if code != "000000" else "111111"
        for _ in range(S.OTP_TRIES):
            self.assertEqual(req("POST", "/api/auth/verify", {"email": "ana@example.invalid", "code": wrong})[0], 400)
        self.assertEqual(req("POST", "/api/auth/verify", {"email": "ana@example.invalid", "code": code})[0], 400)  # void after 5

    def test_code_expires_and_is_single_use(self):
        req("POST", "/api/auth/start", {"email": "ion@example.invalid"})
        code = last_code()
        with S.tx() as c:
            c.execute("UPDATE otp SET expires=0")
        self.assertEqual(req("POST", "/api/auth/verify", {"email": "ion@example.invalid", "code": code})[0], 400)
        with S.tx() as c:
            c.execute("DELETE FROM otp")
        st, _, _ = self.login("ion@example.invalid")
        self.assertEqual(st, 200)
        self.assertEqual(req("POST", "/api/auth/verify", {"email": "ion@example.invalid", "code": last_code()})[0], 400)

    def test_bad_email_and_rate_limit(self):
        for e in ("", "nope", "a@b", "x@y.z\r\nBcc: v@w.com", 5):
            self.assertEqual(req("POST", "/api/auth/start", {"email": e})[0], 400, e)
        old = S.LIMITS["otp_ip"]
        S.LIMITS["otp_ip"] = (2, 3600)
        try:
            codes = [req("POST", "/api/auth/start", {"email": f"u{i}@example.invalid"})[0] for i in range(3)]
        finally:
            S.LIMITS["otp_ip"] = old
        self.assertEqual(codes, [200, 200, 429])

    def test_mail_events_and_no_tracking(self):
        st, j, h = self.login()
        cookie = {"Cookie": sid_of(h)}
        _, a, _ = req("POST", "/api/ask", {"messages": [{"role": "user", "text": "Termen TVA12?"}], "country": "MD", "client": "firma"},
                      headers=cookie)
        cid = a["case"]["id"]
        req("POST", f"/api/cases/{cid}", {"patch": {"status": "validated", "answer": "ok"}}, admin=ADMIN)
        _, c2, _ = req("POST", "/api/cases", {"type": "consultatie", "title": "Consultație", "question": "Detalii private"}, headers=cookie)
        req("POST", f"/api/cases/{c2['case']['id']}/messages", {"text": "Răspuns privat"}, admin=ADMIN)
        names = [f.name for f in outbox()]
        for ev in ("otp", "validated", "message"):
            self.assertTrue(any(f"-{ev}-" in n for n in names), ev)
        for f in outbox():
            t = f.read_text()
            self.assertIn("Content-Type: text/plain", t)
            self.assertNotIn("<img", t)
            self.assertNotIn("Termen TVA12", t)                            # no client text in mail
            self.assertNotIn("privat", t)

    def test_erase_removes_account(self):
        st, j, h = self.login()
        cookie = {"Cookie": sid_of(h)}
        st, e, h2 = req("POST", "/api/me/erase", {"confirm": True}, headers=cookie)
        self.assertEqual(st, 200)
        self.assertIn("Max-Age=0", h2["Set-Cookie"])
        self.assertEqual(S.q("SELECT COUNT(*) n FROM accounts")[0]["n"], 0)
        self.assertEqual(req("GET", "/api/me", headers=cookie)[1]["account"], None)


# ---------------------------------------------------------------- consultant TOTP
class TestAdminTOTP(Base):
    SECRET = "JBSWY3DPEHPK3PXPJBSWY3DP"

    def setUp(self):
        super().setUp()
        S.C.ADMIN_TOTP = self.SECRET

    def tearDown(self):
        S.C.ADMIN_TOTP = ""

    def test_rfc6238_vector(self):
        secret = __import__("base64").b32encode(b"12345678901234567890").decode()
        self.assertEqual(S.totp_now(secret, at=59)[1], "287082")          # RFC 6238 SHA-1 vector, last 6 digits

    def test_key_alone_is_not_enough(self):
        self.assertEqual(req("GET", "/api/admin/check", admin=ADMIN)[1], {"ok": False, "totp": True})
        self.assertEqual(req("GET", "/api/admin/audit", admin=ADMIN)[0], 401)
        code = S.totp_now(self.SECRET)[1]
        self.assertEqual(req("POST", "/api/admin/login", {"key": ADMIN, "code": "000000" if code != "000000" else "111111"})[0], 401)
        st, j, h = req("POST", "/api/admin/login", {"key": ADMIN, "code": code})
        self.assertEqual((st, j["ok"]), (200, True))
        self.assertIn("SameSite=Strict", h["Set-Cookie"])
        cookie = {"Cookie": sid_of(h)}
        self.assertEqual(req("GET", "/api/admin/audit", headers=cookie)[0], 200)
        self.assertEqual(req("GET", "/api/admin/check", headers=cookie)[1], {"ok": True})
        self.assertEqual(req("POST", "/api/admin/login", {"key": ADMIN, "code": code})[0], 401)   # a code works once
        req("POST", "/api/admin/logout", {}, headers=cookie)
        self.assertEqual(req("GET", "/api/admin/audit", headers=cookie)[0], 401)

    def test_wrong_key_with_code(self):
        self.assertEqual(req("POST", "/api/admin/login", {"key": "wrong", "code": S.totp_now(self.SECRET)[1]})[0], 401)


# ---------------------------------------------------------------- ops: health, config
class TestOps(Base):
    def test_deep_health(self):
        st, j, _ = req("GET", "/api/health?deep=1")
        self.assertEqual(st, 200)
        self.assertTrue(j["ok"])
        self.assertEqual(j["checks"]["db"], {"ok": True, "schema": S.SCHEMA_VERSION})
        self.assertEqual(set(j["checks"]), {"db", "kb", "disk", "mail"})
        self.assertNotIn(TMP, json.dumps(j))

    def test_config_dev_ok(self):
        errs, _ = S.check_config()
        self.assertEqual(errs, [])

    def test_config_prod_needs_settings(self):
        old = (S.C.PROD, S.C.HSTS, S.C.ALLOWED_ORIGINS)
        S.C.PROD, S.C.HSTS, S.C.ALLOWED_ORIGINS = True, True, {"http://x"}
        try:
            errs, _ = S.check_config()
        finally:
            S.C.PROD, S.C.HSTS, S.C.ALLOWED_ORIGINS = old
        text = " ".join(errs)
        for k in ("LC_HOSTS", "LC_ORIGINS", "LC_PUBLIC_URL", "LC_SMTP_HOST"):
            self.assertIn(k, text)


class TestAIFields(Base):
    run_with = TestAIPath.run_with

    def payload(self, **kw):
        p = {"kind": "answer", "title": "Termen TVA12", "domain": "TVA", "country": "MD", "short": "Pe 25.",
             "steps": ["Depuneți electronic."], "sources": ["MD-TVA12"], "question": "", "options": [], "note": "",
             "sensitive": False, "next_action": "Pregătiți jurnalele de vânzări.", "deadline": "1 ianuarie"}
        p.update(kw)
        return p

    def test_schema_and_prompt(self):
        (st, j, _), fake = self.run_with(fake_msg(payload=self.payload()))
        sch = fake.calls[0]["output_config"]["format"]["schema"]
        self.assertIn("next_action", sch["required"])
        self.assertNotIn("offer_id", sch["properties"])
        self.assertFalse(sch["additionalProperties"])
        self.assertEqual(len(fake.calls[0]["system"]), 2)
        self.assertIn("Competență:", fake.calls[0]["system"][1]["text"])
        r = j["reply"]
        self.assertEqual(r["next_action"], "Pregătiți jurnalele de vânzări.")
        self.assertEqual(r["deadline"], "25 a lunii următoare")           # invented "1 ianuarie" replaced by the KB

    def test_long_document_fragments_ride_in_the_last_turn(self):
        text = ("Paragraf fără legătură. " * 300) + "Termen TVA12 explicat pe larg."
        req("POST", "/api/admin/kb", {"category": "referinta", "title": "Ghid lung", "text": text, "country": "MD"}, admin=ADMIN)
        (st, j, _), fake = self.run_with(fake_msg(payload=self.payload()))
        self.assertNotIn("explicat pe larg", fake.calls[0]["system"][0]["text"])
        self.assertIn("explicat pe larg", fake.calls[0]["messages"][-1]["content"][-1]["text"])

    def test_sensitive_text_overrides_model(self):
        (st, j, _), _ = self.run_with(fake_msg(payload=self.payload()), text="Am control fiscal mâine, ce fac?")
        self.assertNotEqual(j["reply"]["next_action"], "Pregătiți jurnalele de vânzări.")


if __name__ == "__main__":
    unittest.main(verbosity=2)
