#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Open the app in headless Chrome via CDP and assert no JS exceptions / load errors."""
import json, os, subprocess, sys, time, shutil, tempfile, urllib.request
try:
    import websocket
except Exception as e:
    print("SKIP: websocket-client not installed:", e)
    sys.exit(0)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
if not os.path.exists(CHROME):
    print("SKIP: local Chrome not found")
    sys.exit(0)

def main():
    url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8765/ChocolateFactoryPro.html"
    port = 9351
    prof = tempfile.mkdtemp(prefix="ganachti_smoke_")
    p = subprocess.Popen([CHROME, "--headless=new", "--disable-gpu", "--no-first-run",
        "--no-default-browser-check", f"--remote-debugging-port={port}",
        f"--user-data-dir={prof}", "about:blank"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    base = f"http://127.0.0.1:{port}"
    try:
        for _ in range(80):
            try:
                urllib.request.urlopen(base + "/json/version", timeout=1).read(); break
            except Exception:
                time.sleep(.25)
        tab = next(x for x in json.loads(urllib.request.urlopen(base + "/json/list", timeout=3).read()) if x["type"] == "page")
        ws = websocket.create_connection(tab["webSocketDebuggerUrl"], timeout=10, suppress_origin=True)
        i = [0]; errors = []
        def cmd(m, pp=None):
            i[0] += 1; mid = i[0]
            ws.send(json.dumps({"id": mid, "method": m, "params": pp or {}}))
            while True:
                z = json.loads(ws.recv())
                if z.get("method") == "Runtime.exceptionThrown":
                    d = z["params"]["exceptionDetails"]
                    errors.append(str(d.get("text")) + " | " + str(d.get("exception", {}).get("description", ""))[:250])
                if z.get("id") == mid:
                    return z
        def ev(expr):
            r = cmd("Runtime.evaluate", {"expression": expr, "returnByValue": True})
            if "error" in r: return None
            return r.get("result", {}).get("result", {}).get("value")
        cmd("Runtime.enable"); cmd("Page.enable")
        cmd("Page.navigate", {"url": url})
        checks = {}
        for _ in range(20):
            time.sleep(1)
            checks = {
                "title": ev("document.title"),
                "bodyLen": ev("document.body && document.body.innerText.length"),
                "loadError": ev("!!document.body && document.body.innerText.includes('تعذر تحميل البيانات')"),
                "state": ev("typeof STATE"),
            }
            if (checks.get("state") == "object") and (checks.get("bodyLen") or 0) > 200:
                break
        ws.close()
        print(json.dumps(checks, ensure_ascii=False))
        print("jsErrors", len(errors))
        for e in errors[:10]: print("ERR:", e)
        ok = checks["state"] == "object" and not checks["loadError"] and (checks["bodyLen"] or 0) > 200 and not errors
        print("BROWSER_SMOKE_OK" if ok else "BROWSER_SMOKE_FAIL")
        sys.exit(0 if ok else 1)
    finally:
        p.terminate()
        try: p.wait(timeout=5)
        except Exception: p.kill()
        shutil.rmtree(prof, ignore_errors=True)

if __name__ == "__main__":
    main()
