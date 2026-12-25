"""Browser test: rejected sync writes are shown to the pharmacist and can be acknowledged."""
import json
from playwright.sync_api import sync_playwright

BASE = "http://localhost:3000"
REJ_KEY = "deeph1x-sync-rejections"
results = []


def log(name, ok, detail=""):
    results.append(ok)
    print(("PASS " if ok else "FAIL ") + name + (f" — {detail}" if detail else ""))


with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    pg = ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))

    pg.goto(f"{BASE}/login", wait_until="domcontentloaded")
    pg.get_by_role("button", name="Login as Demo Pharmacist").click()
    pg.wait_for_selector("h1", timeout=45000)
    pg.wait_for_timeout(1500)

    # 1) No rejections -> no banner
    pg.goto(f"{BASE}/entry", wait_until="domcontentloaded")
    pg.wait_for_selector("#brand", timeout=30000)
    log("no banner when nothing rejected", pg.locator("[data-testid='sync-rejections']").count() == 0)

    # 2) A server rejection (as persisted by the sync connector) -> banner appears
    rej = [{"table": "x_entries", "op": "PUT", "id": "abc", "code": "23514", "at": "2026-12-24T00:00:00Z"}]
    pg.evaluate("([k, v]) => localStorage.setItem(k, v)", [REJ_KEY, json.dumps(rej)])
    pg.goto(f"{BASE}/entry", wait_until="domcontentloaded")
    pg.wait_for_selector("[data-testid='sync-rejections']", timeout=30000)
    text = pg.locator("[data-testid='sync-rejections']").inner_text()
    log("banner shows rejected X entry", "Schedule X entry: 1" in text and "23514" in text, text[:120].replace("\n", " | "))

    # 3) Survives reload until acknowledged
    pg.reload(wait_until="domcontentloaded")
    pg.wait_for_selector("[data-testid='sync-rejections']", timeout=30000)
    log("banner persists across reload", True)

    # 4) Acknowledge clears it
    pg.get_by_role("button", name="Samajh gaya").click()
    pg.wait_for_timeout(500)
    log("acknowledge clears banner", pg.locator("[data-testid='sync-rejections']").count() == 0)
    log("localStorage cleared", pg.evaluate("(k) => localStorage.getItem(k)", REJ_KEY) in ("[]", None))

    log("no JavaScript errors", not errors, "; ".join(errors[:2]))
    b.close()

print("\nRESULT:", "ALL PASS" if all(results) else f"{results.count(False)} FAILED")
