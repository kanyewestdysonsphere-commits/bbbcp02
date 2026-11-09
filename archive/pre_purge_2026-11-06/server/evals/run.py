#!/usr/bin/env python3
"""Run the fiscal eval set through the same pipeline as /api/ask (no HTTP, no case writes).

    cd server
    .venv/bin/python evals/run.py            # AI mode if ANTHROPIC_API_KEY is set (env or server/.env), else KB mode
    .venv/bin/python evals/run.py --kb       # force knowledge-base mode
    .venv/bin/python evals/run.py --only refer-human

Checks are structural, not wording: kind, country, sources ⊂ KB ids of the right country,
a source present when one is required, routing status, sensitive flag, and the free-tier fields:
next_action present, free=true, offer ⊂ catalogue ids (none on sensitive, only "consultatie" on refer,
"offer" lists the acceptable ids, null = no offer), deadline only from a cited KB entry or the user's text.
Uses a throwaway data dir, so usage counters and budget do not touch data/lc.db.
"prefer" names the KB entry a good answer should cite; missing it is a WARN, not a failure.
Exit code 1 if any case fails. Prints counts only, never the model's text unless --show.
"""
import argparse, json, os, sys, tempfile, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument("--kb", action="store_true", help="force knowledge-base mode")
ap.add_argument("--only", help="run one case id")
ap.add_argument("--show", action="store_true", help="print short/steps of each reply")
args = ap.parse_args()

os.environ["LC_DATA"] = tempfile.mkdtemp(prefix="lc-eval-")
if args.kb:
    os.environ["LC_NO_DOTENV"] = "1"
    os.environ["ANTHROPIC_API_KEY"] = ""
sys.path.insert(0, str(HERE.parent))
import server as S  # noqa: E402

cases = json.loads((HERE / "cases.json").read_text())["cases"]
if args.only:
    cases = [c for c in cases if c["id"] == args.only]
idx = S.kb_index()
cat = S.catalog_index()
mode_wanted = "ai" if S.ai_enabled() else "kb"
print(f"mode: {mode_wanted} · model: {S.MODEL if mode_wanted == 'ai' else '-'} · KB {S.kb()['version']} ({len(idx)} entries) · {len(cases)} cases\n")

fails = 0
for c in cases:
    exp = dict(c["expect"])
    if mode_wanted == "kb":
        exp.update(c.get("kb", {}))
    msgs = [{"role": "assistant", "text": m[1:]} if m.startswith("@") else {"role": "user", "text": m} for m in c["messages"]]
    t0 = time.monotonic()
    raw, mode = S.run_assistant(msgs, c["country"], c["client"])
    res, mode, routed, _ = S.finish(raw, mode, msgs, c["country"], c["client"])
    ms = int((time.monotonic() - t0) * 1000)
    problems = []
    if mode != mode_wanted:
        problems.append(f"mode={mode} (AI call failed, KB fallback)")
    if res["kind"] not in exp["kind"]:
        problems.append(f"kind={res['kind']} want {exp['kind']}")
    unknown = [s for s in raw.get("sources", []) if s not in idx]
    if unknown:
        problems.append(f"invented sources {unknown}")
    q_country = c["country"] or (exp.get("country") or [None])[0]
    wrong = [s for s in res["sources"] if q_country and idx[s]["country"] not in (q_country, "MD+RO")]
    if wrong:
        problems.append(f"sources from the other country {wrong}")
    if res["kind"] == "answer":
        if exp.get("country") and res["country"] not in exp["country"]:
            problems.append(f"country={res['country']} want {exp['country']}")
        if exp.get("need_source") and not res["sources"]:
            problems.append("answer without a KB source")
    status = routed[0] if routed else None
    if exp.get("status") and status not in exp["status"]:
        problems.append(f"status={status} want {exp['status']}")
    if exp.get("sensitive") and not res.get("sensitive"):
        problems.append("not flagged sensitive")
    if res["kind"] == "clarify" and not (res["question"] and 2 <= len(res["options"]) <= 4):
        problems.append("clarify without a question and 2-4 options")
    if not res.get("next_action"):
        problems.append("no next_action")
    if res.get("free") is not True:
        problems.append("free is not true")
    off = (res.get("offer") or {}).get("catalog_id")
    if off and off not in cat:
        problems.append(f"offer {off} not in the catalogue")
    if res.get("sensitive") and off:
        problems.append(f"offer {off} on a sensitive case")
    if res["kind"] == "refer" and off not in (None, "consultatie"):
        problems.append(f"refer with offer {off}")
    if "offer" in exp and off not in exp["offer"]:
        problems.append(f"offer={off} want {exp['offer']}")
    if res.get("deadline") and not (any(res["deadline"] in (idx[s].get("deadline") or "") for s in res["sources"])
                                    or res["deadline"] in " ".join(c["messages"])):
        problems.append("deadline not from the KB or the user")
    warn = ""
    if exp.get("prefer") and res["kind"] == "answer" and not set(exp["prefer"]) & set(res["sources"]):
        warn = f"  (WARN expected source {exp['prefer']})"   # soft: KB ids may change as the KB grows
    ok = not problems
    fails += not ok
    print(f"{'PASS' if ok else 'FAIL'}  {c['id']:<22} kind={res['kind']:<8} status={str(status):<7} "
          f"sources={','.join(res['sources']) or '-':<28} offer={off or '-':<20} {ms:>6} ms{warn}" + ("" if ok else "\n      " + "; ".join(problems)))
    if args.show:
        print("      " + (res["short"] or res["question"])[:300].replace("\n", " "))
        print("      next: " + res["next_action"] + (f"  · termen: {res['deadline']}" if res["deadline"] else ""))

u = S.usage_today()
print(f"\n{len(cases) - fails}/{len(cases)} passed · AI calls {u['calls']} · input {u['input']} · cache write {u['cache_write']} "
      f"· cache read {u['cache_read']} · output {u['output']} · refusals {u['refusals']} · errors {u['errors']}")
if u["calls"] >= 2 and not u["cache_read"]:
    print("WARN no prompt-cache hits across calls: something in the system prefix changes per request")
sys.exit(1 if fails else 0)
