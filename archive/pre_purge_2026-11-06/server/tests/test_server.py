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
shutil.copy(HERE.parent / "catalog.json", Path(TMP) / "catalog.json")   # the admin editor writes this copy, never the real file
os.environ.update(LC_NO_DOTENV="1", LC_DATA=TMP, LC_KB=str(HERE / "fixtures" / "kb.json"), LC_PORT=str(PORT),
                  LC_CATALOG=str(Path(TMP) / "catalog.json"), LC_ENV="dev", LC_ADMIN_TOTP="", LC_SMTP_HOST="",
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


def ask(text, token=A, country="RO", client="firma", **kw):
    return req("POST", "/api/ask", {"messages": [{"role": "user", "text": text}], "country": country, "client": client, **kw}, token=token)


def set_auto(domain, level):
    return req("POST", "/api/admin/auto", {"domain": domain, "level": level}, admin=ADMIN)


class Base(unittest.TestCase):
    def setUp(self):
        S.limiter.reset()
        with S.tx() as c:
            c.execute("DELETE FROM cases")
            c.execute("DELETE FROM settings WHERE key IN ('auto','rules','kb_verified')")
            c.execute("DELETE FROM usage")
            c.execute("DELETE FROM ask_req")
            for t in ("accounts", "sessions", "otp", "offer_stats"):
                c.execute(f"DELETE FROM {t}")
            c.execute("DELETE FROM settings WHERE key='totp_last'")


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

    def test_kb(self):
        st, j, _ = req("GET", "/api/kb")
        self.assertEqual(st, 200)
        self.assertEqual(j["version"], "test-fixture")
        self.assertEqual({"id", "country", "domain", "title", "text", "deadline", "verified", "ref", "url"}, set(j["entries"][0]))

    def test_unknown_route(self):
        self.assertEqual(req("GET", "/api/nothing")[0], 404)
        self.assertEqual(req("POST", "/api/nothing", {}, token=A)[0], 404)


class TestInputAndCSRF(Base):
    def test_token_required(self):
        self.assertEqual(req("GET", "/api/cases")[0], 401)
        self.assertEqual(req("GET", "/api/cases", token="short")[0], 401)
        self.assertEqual(ask("D300", token=None)[0], 401)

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
        st, j, _ = req("POST", "/api/ask", {"messages": [{"role": "user", "text": "Termen D300?"}], "country": "RO"}, token=A,
                       headers={"Origin": f"http://127.0.0.1:{PORT}", "Sec-Fetch-Site": "same-origin"})
        self.assertEqual(st, 200)

    def test_service_request_validation(self):
        st, j, _ = req("POST", "/api/cases", {"title": "", "question": ""}, token=A)
        self.assertEqual(st, 400)
        self.assertIn("Completați", j["error"])


class TestAsk(Base):
    def test_clarify_without_country(self):
        st, j, _ = ask("Cum se plătește TVA?", country="")
        self.assertEqual(st, 200)
        self.assertEqual(j["reply"]["kind"], "clarify")
        self.assertIsNone(j["case"])
        self.assertTrue(j["reply"]["options"])

    def test_answer_with_source_is_released(self):
        st, j, _ = ask("Care e termenul pentru D300?")
        self.assertEqual(st, 200)
        self.assertEqual(j["mode"], "kb")
        self.assertEqual(j["reply"]["kind"], "answer")
        self.assertTrue(j["reply"]["visible"])
        self.assertEqual([s["id"] for s in j["reply"]["sources"]], ["RO-TVA-D300"])
        self.assertEqual(j["case"]["status"], "ai")
        self.assertTrue(j["case"]["ai"])
        self.assertNotIn("owner", j["case"])

    def test_fiscal_control_always_refers(self):
        st, j, _ = ask("Am primit o înștiințare de control fiscal de la ANAF.")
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
        st, j2, _ = req("POST", "/api/ask", {"messages": [{"role": "user", "text": "Detaliu nou"}], "country": "RO", "caseId": cid}, token=A)
        self.assertEqual(j2["mode"], "held")
        self.assertEqual(j2["reply"]["kind"], "held")
        self.assertIn("Detaliu nou", j2["case"]["question"])

    def test_case_id_of_other_owner_opens_new_case(self):
        _, j, _ = ask("Control fiscal la firmă", token=A)
        st, j2, _ = req("POST", "/api/ask", {"messages": [{"role": "user", "text": "Termen D300"}], "country": "RO",
                                            "caseId": j["case"]["id"]}, token=B)
        self.assertNotEqual(j2["case"]["id"], j["case"]["id"])


class TestAutonomy(Base):
    def test_level_1_needs_approval(self):
        self.assertEqual(set_auto("TVA", 1)[1]["auto"]["TVA"], 1)
        _, j, _ = ask("Termen D300?")
        self.assertEqual(j["case"]["status"], "review")
        self.assertFalse(j["reply"]["visible"])
        self.assertEqual(j["case"]["ai"], "")          # hidden from the client until released
        self.assertEqual(j["case"]["sources"], [])

    def test_level_2_consultant_takes_over(self):
        set_auto("TVA", 2)
        _, j, _ = ask("Termen D300?")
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
        ask("Termen D300?", token=A)
        ask("Contribuții pe salarii", token=B, country="MD")
        _, ja, _ = req("GET", "/api/cases", token=A)
        _, jb, _ = req("GET", "/api/cases", token=B)
        self.assertEqual(len(ja["cases"]), 1)
        self.assertEqual(len(jb["cases"]), 1)
        self.assertNotEqual(ja["cases"][0]["id"], jb["cases"][0]["id"])
        self.assertNotIn("rules", ja)

    def test_admin_sees_all(self):
        ask("Termen D300?", token=A)
        ask("Contribuții pe salarii", token=B, country="MD")
        _, j, _ = req("GET", "/api/cases", admin=ADMIN)
        self.assertTrue(j["admin"])
        self.assertEqual(len(j["cases"]), 2)
        self.assertIn("auto", j)

    def test_patch_rules(self):
        _, j, _ = ask("Termen D300?", token=A)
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
        _, j, _ = ask("Termen D300?")
        self.assertIsNone(j["case"]["validated_at"])

    def test_document_draft_hidden_until_validated(self):
        st, j, _ = req("POST", "/api/cases", {"title": "Configurare e-Factura", "question": "SRL nou", "country": "RO",
                                             "client": "firma", "domain": "e-Factura", "contact": "x@example.invalid"}, token=A)
        self.assertEqual(st, 200)
        cid = j["case"]["id"]
        for _ in range(50):
            r = S.get_case(cid)
            if r["status"] == "review":
                break
            time.sleep(0.05)
        self.assertEqual(r["status"], "review")
        self.assertTrue(r["ai"])
        _, jc, _ = req("GET", "/api/cases", token=A)
        self.assertEqual(jc["cases"][0]["ai"], "")
        req("POST", f"/api/cases/{cid}", {"patch": {"status": "validated", "answer": "Gata"}}, admin=ADMIN)
        _, jc, _ = req("GET", "/api/cases", token=A)
        self.assertTrue(jc["cases"][0]["ai"])

    def test_unknown_domain_defaults(self):
        st, j, _ = req("POST", "/api/cases", {"title": "x", "question": "y", "domain": "<script>"}, token=A)
        self.assertEqual(j["case"]["domain"], "Declarații")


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
        st, j, _ = req("POST", "/api/admin/kb/verify", {"id": "RO-TVA-D300", "verified": True}, admin=ADMIN)
        self.assertEqual(st, 200)
        _, k, _ = req("GET", "/api/kb")
        self.assertTrue(next(e for e in k["entries"] if e["id"] == "RO-TVA-D300")["verified"])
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
            codes = [ask("Termen D300?")[0] for _ in range(4)]
        finally:
            S.LIMITS["ask_tok"] = old
        self.assertEqual(codes, [200, 200, 200, 429])
        self.assertEqual(ask("Termen D300?", token=B)[0], 200)   # other token unaffected

    def test_retry_after_header(self):
        old = S.LIMITS["ask_tok"]
        S.LIMITS["ask_tok"] = (1, 3600)
        try:
            ask("Termen D300?")
            st, j, h = ask("Termen D300?")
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
        ask("Termen D300?")
        self.assertFalse(any("127.0.0.1" in k or A in k for k in S.limiter.hits))


class TestIdempotency(Base):
    def ask_rid(self, rid, token=A, text="Termen D300?"):
        return req("POST", "/api/ask", {"messages": [{"role": "user", "text": text}], "country": "RO", "requestId": rid}, token=token)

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
        st, j1, _ = req("POST", "/api/ask", {"messages": [{"role": "user", "text": "TVA?"}], "requestId": "c1"}, token=A)
        st, j2, _ = req("POST", "/api/ask", {"messages": [{"role": "user", "text": "TVA?"}], "requestId": "c1"}, token=A)
        self.assertEqual(j1["reply"]["kind"], "clarify")
        self.assertEqual((j2["reply"], j2["case"]), (j1["reply"], None))

    def test_bad_request_id(self):
        for rid in ("has space", "x" * 65, 12, "é"):
            self.assertEqual(self.ask_rid(rid)[0], 400)

    def test_failed_request_is_not_stored(self):
        orig = S.kb_index
        S.kb_index = lambda: (_ for _ in ()).throw(RuntimeError("boom"))
        try:
            self.assertEqual(self.ask_rid("r-fail")[0], 500)
        finally:
            S.kb_index = orig
        st, j, _ = self.ask_rid("r-fail")
        self.assertEqual(st, 200)
        self.assertNotIn("replay", j)

    def test_erase_drops_stored_replies(self):
        self.ask_rid("r-e")
        req("POST", "/api/me/erase", {"confirm": True}, token=A)
        self.assertEqual(S.q("SELECT COUNT(*) n FROM ask_req WHERE owner=?", (A,))[0]["n"], 0)


class TestPrivacy(Base):
    def test_delete_alias(self):
        ask("Termen D300?", token=A)
        self.assertEqual(req("POST", "/api/me/delete", {"confirm": True}, token=A)[1], {"erased": 1})
        self.assertEqual(req("POST", "/api/me/delete", {"confirm": True})[0], 401)

    def test_export_and_erase(self):
        ask("Termen D300?", token=A)
        ask("Control fiscal", token=A)
        ask("Termen D300?", token=B)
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
        _, j, _ = ask("Termen D300?")
        with S.tx() as c:
            c.execute("UPDATE cases SET updated=0 WHERE id=?", (j["case"]["id"],))
        self.assertEqual(S.purge_expired(), 1)
        self.assertIsNone(S.get_case(j["case"]["id"]))


class TestErrors(Base):
    def test_no_stack_trace(self):
        orig = S.kb_index
        S.kb_index = lambda: (_ for _ in ()).throw(RuntimeError("secret internals"))
        try:
            st, j, _ = ask("Termen D300?")
        finally:
            S.kb_index = orig
        self.assertEqual((st, j), (500, {"error": "internal"}))


# ---------------------------------------------------------------- AI path, with a fake client (no network)
def fake_msg(stop="end_turn", payload=None, cr=0):
    payload = payload or {"kind": "answer", "title": "Termen D300", "domain": "TVA", "country": "RO", "short": "Pe 25.",
                          "steps": ["Depuneți prin SPV."], "sources": ["RO-TVA-D300", "INVENTAT"], "question": "", "options": [],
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
    def run_with(self, msg, text="Termen D300?"):
        fake = FakeClient(msg)
        orig_claude, orig_env = S.claude, os.environ.get("ANTHROPIC_API_KEY")
        S.claude = lambda: fake
        os.environ["ANTHROPIC_API_KEY"] = "test-not-a-key"
        try:
            return ask(text), fake
        finally:
            S.claude = orig_claude
            os.environ["ANTHROPIC_API_KEY"] = orig_env or ""

    def test_request_shape_and_source_filter(self):
        (st, j, _), fake = self.run_with(fake_msg(cr=4000))
        self.assertEqual((st, j["mode"]), (200, "ai"))
        self.assertEqual([s["id"] for s in j["reply"]["sources"]], ["RO-TVA-D300"])   # invented id dropped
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
        p = {"kind": "answer", "title": "x", "domain": "TVA", "country": "RO", "short": "y", "steps": [], "sources": ["RO-TVA-D300"],
             "question": "", "options": [], "note": "", "sensitive": False}
        (st, j, _), _ = self.run_with(fake_msg(payload=p), text="Am control fiscal mâine, ce fac?")
        self.assertEqual(j["case"]["status"], "sens")


# ---------------------------------------------------------------- catalogue, offers, accept, reminders
def wait_status(cid, want="review"):
    for _ in range(100):
        r = S.get_case(cid)
        if r["status"] == want:
            return r
        time.sleep(0.05)
    return S.get_case(cid)


class TestCatalog(Base):
    def test_shape(self):
        st, j, _ = req("GET", "/api/catalog")
        self.assertEqual(st, 200)
        self.assertEqual((j["currency_md"], j["currency_ro"]), ("MDL", "RON"))
        self.assertEqual(set(j), {"currency_md", "currency_ro", "items"})
        for x in j["items"]:
            self.assertEqual(set(x), set(S.ITEM_KEYS))
            self.assertIn(x["country"], ("MD", "RO", "MD+RO"))
            self.assertIn(x["for"], ("firma", "persoana", "ambele"))
            if not x["free"]:
                self.assertEqual((x["price"], x["price_label"]), (None, "[—]"))   # no invented prices
        ids = {x["id"] for x in j["items"] if x["free"]}
        self.assertTrue({"intrebare-ai", "calendar-termene"} <= ids)

    def test_shipped_file_is_valid(self):
        d, errs = S.validate_catalog(json.loads((HERE.parent / "catalog.json").read_text()))
        self.assertEqual(errs, [])
        self.assertTrue(set(v for v in S.OFFER_FOR_KB.values() if v) <= {x["id"] for x in d["items"]})

    def test_item_validation(self):
        good = {"id": "x-1", "title": "T", "country": "MD", "for": "firma", "price_label": "[—]", "price": None,
                "what_you_get": "W", "free": False}
        self.assertIsNone(S.item_error(good))
        for bad in ({"id": "X 1"}, {"country": "EU"}, {"for": "toti"}, {"price": "100"}, {"price": -1}, {"price": True},
                    {"price": 0}, {"free": "no"}, {"title": ""}, {"what_you_get": "a\x00b"}):
            self.assertIsNotNone(S.item_error(dict(good, **bad)), bad)
        d, errs = S.validate_catalog({"items": [good, good, dict(good, id="y-2", country="?")]})
        self.assertEqual([x["id"] for x in d["items"]], ["x-1"])
        self.assertEqual(len(errs), 2)
        self.assertEqual(S.validate_catalog([])[0], None)


class TestOffers(Base):
    def test_answer_fields(self):
        st, j, _ = ask("Care e termenul pentru D300?")
        r = j["reply"]
        self.assertIs(r["free"], True)
        self.assertTrue(r["next_action"])
        self.assertEqual(r["deadline"], "25 a lunii următoare")             # from the KB entry, not invented
        self.assertEqual(r["offer"]["catalog_id"], "declaratie-firma")      # KB-mode mapping
        self.assertEqual(set(r["offer"]), {"catalog_id", "title", "price_label", "why"})
        self.assertEqual(r["offer"]["price_label"], "[—]")
        self.assertNotIn("offer_id", r)
        self.assertEqual(j["case"]["offer"], r["offer"])
        self.assertIsNone(j["case"]["accepted_offer"])
        self.assertEqual(j["case"]["deadline"], "25 a lunii următoare")

    def test_offer_fits_client(self):
        _, j, _ = ask("Care e termenul pentru D300?", client="persoana")   # a firm's filing is not offered to a person
        self.assertIsNone(j["reply"]["offer"])
        _, j, _ = ask("Declarația CET18 a persoanei fizice", country="MD", client="persoana")
        self.assertEqual(j["reply"]["offer"]["catalog_id"], "md-cet18")

    def test_no_offer_on_sensitive(self):
        _, j, _ = ask("Am primit o înștiințare de control fiscal de la ANAF.")
        self.assertTrue(j["reply"]["sensitive"])
        self.assertIsNone(j["reply"]["offer"])
        self.assertIsNone(j["case"]["offer"])
        self.assertIn("consultantul", j["reply"]["next_action"])

    def test_clarify_has_no_offer(self):
        _, j, _ = ask("Cum se plătește TVA?", country="")
        self.assertEqual(j["reply"]["kind"], "clarify")
        self.assertEqual((j["reply"]["offer"], j["reply"]["deadline"], j["reply"]["free"]), (None, "", True))
        self.assertTrue(j["reply"]["next_action"])

    def test_refer_offers_only_consultation(self):
        _, j, _ = ask("Cum înregistrez o marcă comercială la OSIM?")
        self.assertEqual(j["reply"]["kind"], "refer")
        self.assertEqual(j["reply"]["offer"]["catalog_id"], "consultatie")

    def test_held_reply_has_fields(self):
        _, j, _ = ask("Control fiscal anunțat pentru firma mea")
        _, j2, _ = req("POST", "/api/ask", {"messages": [{"role": "user", "text": "Detaliu"}], "country": "RO",
                                           "caseId": j["case"]["id"]}, token=A)
        self.assertEqual((j2["reply"]["offer"], j2["reply"]["free"]), (None, True))

    def test_deadline_only_from_kb_or_user(self):
        res = {"kind": "answer", "sources": ["RO-TVA-D300"], "deadline": "1 ianuarie"}
        self.assertEqual(S.pick_deadline(res, "x"), "25 a lunii următoare")
        self.assertEqual(S.pick_deadline(dict(res, deadline="până pe 3 martie"), "trebuie până pe 3 martie"), "până pe 3 martie")
        self.assertEqual(S.pick_deadline({"kind": "answer", "sources": [], "deadline": "mâine"}, "x"), "")

    def test_conversion_counts(self):
        _, j, _ = ask("Care e termenul pentru D300? secret-text-42")
        req("POST", f"/api/cases/{j['case']['id']}/accept", {"catalog_id": "declaratie-firma"}, token=A)
        st, u, _ = req("GET", "/api/admin/usage", admin=ADMIN)
        self.assertEqual(u["offers"]["items"]["declaratie-firma"], {"shown": 1, "accepted": 1})
        self.assertNotIn("secret-text", json.dumps(u))


class TestAccept(Base):
    def setUp(self):
        super().setUp()
        _, j, _ = ask("Care e termenul pentru D300?")
        self.cid = j["case"]["id"]

    def accept(self, item="declaratie-firma", token=A, **kw):
        return req("POST", f"/api/cases/{self.cid}/accept", {"catalog_id": item}, token=token, **kw)

    def test_accept_creates_linked_service(self):
        st, j, _ = self.accept()
        self.assertEqual(st, 200)
        self.assertEqual(j["case"]["id"], self.cid)
        self.assertEqual(j["case"]["accepted_offer"], "declaratie-firma")
        sv = j["service"]
        self.assertEqual((sv["kind"], sv["parent"], sv["paid"], sv["payment"]), ("document", self.cid, False, "after_confirmation"))
        self.assertEqual(sv["offer"]["catalog_id"], "declaratie-firma")
        self.assertEqual(sv["ai"], "")                                     # draft hidden from the client
        self.assertEqual(wait_status(sv["id"])["status"], "review")       # nou → ai draft → review
        _, adm, _ = req("GET", "/api/cases", admin=ADMIN)
        child = next(c for c in adm["cases"] if c["id"] == sv["id"])
        self.assertEqual(child["parent"], self.cid)                       # the consultant sees the link
        self.assertTrue(child["ai"])

    def test_ownership(self):
        self.assertEqual(self.accept(token=B)[0], 403)
        self.assertEqual(self.accept(token=None, admin=ADMIN)[0], 403)    # owner-only, even for the consultant
        self.assertEqual(self.accept(token=None)[0], 403)
        self.assertEqual(req("POST", "/api/cases/LC-0000-0000/accept", {"catalog_id": "consultatie"}, token=A)[0], 404)

    def test_validation_and_double_click(self):
        self.assertEqual(self.accept("nu-exista")[0], 400)
        self.assertEqual(self.accept("intrebare-ai")[0], 400)             # free items are not accepted
        self.assertEqual(req("POST", f"/api/cases/{self.cid}/accept", {"catalog_id": 5}, token=A)[0], 400)
        st, j1, _ = self.accept()
        st2, j2, _ = self.accept()
        self.assertEqual((st, st2), (200, 200))
        self.assertEqual(j1["service"]["id"], j2["service"]["id"])        # one service case
        self.assertEqual(self.accept("consultatie")[0], 409)
        self.assertEqual(req("POST", f"/api/cases/{j1['service']['id']}/accept", {"catalog_id": "consultatie"}, token=A)[0], 400)


class TestReminders(Base):
    def test_set_list_and_clear(self):
        _, j, _ = ask("Care e termenul pentru D300?")
        cid = j["case"]["id"]
        st, r, _ = req("POST", f"/api/cases/{cid}/reminder", {"date": S.today()}, token=A)
        self.assertEqual((st, r["case"]["remind_at"], r["email"]), (200, S.today(), False))
        self.assertEqual(req("POST", f"/api/cases/{cid}/reminder", {"date": S.today()}, token=B)[0], 403)
        for bad in ("2020-01-01", "2999-01-01", "mâine", "2026-13-01", 5):
            self.assertEqual(req("POST", f"/api/cases/{cid}/reminder", {"date": bad}, token=A)[0], 400, bad)
        _, m, _ = req("GET", "/api/me/reminders", token=A)
        self.assertEqual(m["reminders"], [{"case_id": cid, "title": j["case"]["title"], "date": S.today(),
                                           "deadline": "25 a lunii următoare", "due": True, "sent": False}])
        self.assertEqual(req("GET", "/api/me/reminders", token=B)[1]["reminders"], [])
        self.assertEqual(S.send_due_reminders(), 0)                       # anonymous: shown in the site, not mailed
        req("POST", f"/api/cases/{cid}/reminder", {"date": None}, token=A)
        self.assertEqual(req("GET", "/api/me/reminders", token=A)[1]["reminders"], [])


# ---------------------------------------------------------------- admin catalogue editor
class TestAdminCatalog(Base):
    def setUp(self):
        super().setUp()
        self.backup = Path(S.CATALOG_FILE).read_bytes()

    def tearDown(self):
        Path(S.CATALOG_FILE).write_bytes(self.backup)
        S._cat["mtime"] = None

    def test_requires_admin(self):
        self.assertEqual(req("GET", "/api/admin/catalog", token=A)[0], 401)
        self.assertEqual(req("POST", "/api/admin/catalog", {"id": "md-cet18", "price": 1}, token=A)[0], 401)

    def test_edit_price(self):
        st, j, _ = req("POST", "/api/admin/catalog", {"id": "md-cet18", "price": 300}, admin=ADMIN)
        self.assertEqual(st, 200)
        it = next(x for x in req("GET", "/api/catalog")[1]["items"] if x["id"] == "md-cet18")
        self.assertEqual((it["price"], it["price_label"]), (300, "300 MDL"))
        raw = json.loads(Path(S.CATALOG_FILE).read_text())
        self.assertIn("note", raw)                                        # the rest of the file is kept
        self.assertFalse([f for f in os.listdir(Path(S.CATALOG_FILE).parent) if f.endswith(".tmp")])
        st, j, _ = req("POST", "/api/admin/catalog", {"items": [{"id": "consultatie", "price": 200, "price_label": "200 MDL / 50 RON"},
                                                                 {"id": "md-cet18", "price": None}]}, admin=ADMIN)
        idx = {x["id"]: x for x in j["items"]}
        self.assertEqual(idx["consultatie"]["price_label"], "200 MDL / 50 RON")
        self.assertEqual((idx["md-cet18"]["price"], idx["md-cet18"]["price_label"]), (None, "[—]"))
        self.assertIn("catalog.price", json.dumps(req("GET", "/api/admin/audit", admin=ADMIN)[1]))

    def test_rejects_bad_edits(self):
        for body in ({"id": "md-cet18", "price": "300"}, {"id": "md-cet18", "price": -5}, {"id": "nope", "price": 1},
                     {"id": "consultatie", "price": 100}, {"id": "intrebare-ai", "price": 10},
                     {"id": "md-cet18", "price_label": ""}, {"items": []}):
            self.assertEqual(req("POST", "/api/admin/catalog", body, admin=ADMIN)[0], 400, body)
        self.assertEqual(Path(S.CATALOG_FILE).read_bytes(), self.backup)  # nothing half-written


# ---------------------------------------------------------------- database migrations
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
        self.assertTrue({"validated_at", "offer", "accepted_offer", "parent", "payment", "deadline", "remind_at"} <= cols)
        out = S.row_out(c.execute("SELECT * FROM cases").fetchone())
        self.assertEqual((out["id"], out["offer"], out["accepted_offer"], out["parent"]), ("LC-2611-0101", None, None, None))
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
        ask("Care e termenul pentru D300?", token=A)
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
        _, a, _ = req("POST", "/api/ask", {"messages": [{"role": "user", "text": "Termen D300?"}], "country": "RO", "client": "firma"},
                      headers=cookie)
        cid = a["case"]["id"]
        st, acc, _ = req("POST", f"/api/cases/{cid}/accept", {"catalog_id": "declaratie-firma"}, headers=cookie)
        self.assertEqual(st, 200)
        req("POST", f"/api/cases/{cid}", {"patch": {"status": "validated", "answer": "ok"}}, admin=ADMIN)
        req("POST", f"/api/cases/{cid}/reminder", {"date": S.today()}, headers=cookie)
        self.assertEqual(S.send_due_reminders(), 1)
        self.assertEqual(S.send_due_reminders(), 0)                       # sent once
        names = [f.name for f in outbox()]
        for ev in ("otp", "offer_confirmed", "validated", "reminder"):
            self.assertTrue(any(f"-{ev}-" in n for n in names), ev)
        for f in outbox():
            t = f.read_text()
            self.assertIn("Content-Type: text/plain", t)
            self.assertNotIn("<img", t)
            self.assertNotIn("Termen D300", t)                            # no client text in mail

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
        S.ADMIN_TOTP = self.SECRET

    def tearDown(self):
        S.ADMIN_TOTP = ""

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
        self.assertEqual(set(j["checks"]), {"db", "kb", "catalog", "disk", "mail"})
        self.assertNotIn(TMP, json.dumps(j))

    def test_config_dev_ok(self):
        errs, _ = S.check_config()
        self.assertEqual(errs, [])

    def test_config_prod_needs_settings(self):
        old = (S.PROD, S.HSTS, S.ALLOWED_ORIGINS)
        S.PROD, S.HSTS, S.ALLOWED_ORIGINS = True, True, {"http://x"}
        try:
            errs, _ = S.check_config()
        finally:
            S.PROD, S.HSTS, S.ALLOWED_ORIGINS = old
        text = " ".join(errs)
        for k in ("LC_HOSTS", "LC_ORIGINS", "LC_PUBLIC_URL", "LC_SMTP_HOST"):
            self.assertIn(k, text)


class TestAIOffer(Base):
    run_with = TestAIPath.run_with

    def payload(self, **kw):
        p = {"kind": "answer", "title": "Termen D300", "domain": "TVA", "country": "RO", "short": "Pe 25.",
             "steps": ["Depuneți prin SPV."], "sources": ["RO-TVA-D300"], "question": "", "options": [], "note": "",
             "sensitive": False, "next_action": "Pregătiți jurnalele de vânzări.", "deadline": "1 ianuarie",
             "offer_id": "ro-efactura", "offer_why": "Configurarea cere acces în SPV."}
        p.update(kw)
        return p

    def test_schema_has_new_fields(self):
        (st, j, _), fake = self.run_with(fake_msg(payload=self.payload()))
        sch = fake.calls[0]["output_config"]["format"]["schema"]
        for k in ("next_action", "deadline", "offer_id", "offer_why"):
            self.assertIn(k, sch["required"])
        self.assertIn("", sch["properties"]["offer_id"]["enum"])
        self.assertIn("consultatie", sch["properties"]["offer_id"]["enum"])
        self.assertNotIn("intrebare-ai", sch["properties"]["offer_id"]["enum"])
        self.assertFalse(sch["additionalProperties"])
        self.assertIn("md-cet18", fake.calls[0]["system"][0]["text"])     # catalogue in the cached prefix
        self.assertNotIn("[—]", fake.calls[0]["system"][0]["text"])       # no prices in the prompt
        r = j["reply"]
        self.assertEqual(r["offer"], {"catalog_id": "ro-efactura", "title": S.catalog_index()["ro-efactura"]["title"],
                                      "price_label": "[—]", "why": "Configurarea cere acces în SPV."})
        self.assertEqual(r["next_action"], "Pregătiți jurnalele de vânzări.")
        self.assertEqual(r["deadline"], "25 a lunii următoare")           # invented "1 ianuarie" replaced by the KB
        self.assertNotIn("offer_id", r)

    def test_model_offer_filtered(self):
        (st, j, _), _ = self.run_with(fake_msg(payload=self.payload(offer_id="md-cet18")))   # MD person item for a RO firm
        self.assertIsNone(j["reply"]["offer"])
        (st, j, _), _ = self.run_with(fake_msg(payload=self.payload(offer_id="")))
        self.assertIsNone(j["reply"]["offer"])                            # the free answer is enough
        (st, j, _), _ = self.run_with(fake_msg(payload=self.payload(kind="refer", offer_id="ro-efactura")))
        self.assertIsNone(j["reply"]["offer"])                            # refer: consultation only
        (st, j, _), _ = self.run_with(fake_msg(payload=self.payload(sensitive=True, offer_id="consultatie")))
        self.assertIsNone(j["reply"]["offer"])

    def test_sensitive_text_overrides_model(self):
        (st, j, _), _ = self.run_with(fake_msg(payload=self.payload()), text="Am control fiscal mâine, ce fac?")
        self.assertIsNone(j["reply"]["offer"])
        self.assertNotEqual(j["reply"]["next_action"], "Pregătiți jurnalele de vânzări.")


if __name__ == "__main__":
    unittest.main(verbosity=2)
