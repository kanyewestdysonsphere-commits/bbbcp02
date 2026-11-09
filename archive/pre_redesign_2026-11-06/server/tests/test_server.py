"""LegalConsult.md server tests. Stdlib only, knowledge-base mode, no network.

Run from server/:   .venv/bin/python -m unittest discover -s tests -v
Each run uses a fresh temp data dir and a fixed fixture KB, never data/ or kb/fiscal.json.
"""
import http.client, json, os, socket, sys, tempfile, threading, time, unittest
from pathlib import Path
from types import SimpleNamespace

HERE = Path(__file__).resolve().parent
TMP = tempfile.mkdtemp(prefix="lc-test-")
with socket.socket() as s:
    s.bind(("127.0.0.1", 0))
    PORT = s.getsockname()[1]
os.environ.update(LC_NO_DOTENV="1", LC_DATA=TMP, LC_KB=str(HERE / "fixtures" / "kb.json"), LC_PORT=str(PORT),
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


if __name__ == "__main__":
    unittest.main(verbosity=2)
