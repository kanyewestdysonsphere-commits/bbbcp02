"""Container health probe: GET /api/health?deep=1 on the local port, with an allowed Host header.
Deep = database, knowledge base, catalogue, disk, mail config (server.py health_checks()).
Exit 0 = healthy. Prints one JSON line: check names and ok flags only.
Used by the Docker HEALTHCHECK and by ops/healthcheck.sh through `docker compose exec`."""
import json
import os
import sys
import urllib.error
import urllib.request

port = os.environ.get("LC_PORT", "8421")
host = (os.environ.get("LC_HOSTS") or f"127.0.0.1:{port}").split(",")[0].strip()
req = urllib.request.Request(f"http://127.0.0.1:{port}/api/health?deep=1", headers={"Host": host})
try:
    try:
        with urllib.request.urlopen(req, timeout=5) as r:
            body = json.load(r)
    except urllib.error.HTTPError as e:   # 503 = a deep check failed; the body says which
        body = json.load(e)
    checks = {k: bool(v.get("ok")) for k, v in (body.get("checks") or {}).items()}
    ok = body.get("ok") is True
    print(json.dumps({"ok": ok, "ai": bool(body.get("ai")), "checks": checks}))
    sys.exit(0 if ok else 1)
except Exception as e:  # noqa: BLE001 - any failure means unhealthy
    print(json.dumps({"ok": False, "error": type(e).__name__}))
    sys.exit(1)
