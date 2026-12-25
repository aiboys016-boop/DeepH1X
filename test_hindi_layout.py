"""Hindi-mode layout check: Devanagari labels must not break layout at any width."""
import os
import sys
import tempfile
from playwright.sync_api import sync_playwright

TMP_DIR = tempfile.gettempdir()
BASE = "http://localhost:3000"
ROUTES = ["/", "/entry", "/h1-register", "/xstock", "/print"]
VIEWPORTS = [(390, 844), (768, 1024), (1440, 900)]
ERR = []

with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in VIEWPORTS:
        ctx = b.new_context(viewport={"width": w, "height": h})
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(f"{BASE}/login", wait_until="domcontentloaded")
        pg.get_by_role("button", name="Login as Demo Pharmacist").click()
        pg.wait_for_selector("h1", timeout=45000)
        pg.get_by_role("button", name="हिंदी").click()
        pg.wait_for_timeout(600)
        for route in ROUTES:
            pg.goto(f"{BASE}{route}", wait_until="domcontentloaded")
            pg.wait_for_selector("h1", timeout=30000)
            pg.wait_for_timeout(1800)
            sw = pg.evaluate("() => document.documentElement.scrollWidth")
            cw = pg.evaluate("() => document.documentElement.clientWidth")
            over = sw > cw + 1
            title = pg.locator("h1").first.inner_text().strip()
            ok = not over and title != ""
            print(f"{'PASS' if ok else 'FAIL'}  {w}px  {route:14s} overflow={over}  h1='{title[:34]}'")
            if not ok:
                ERR.append(f"{w}px {route}")
            pg.screenshot(path=os.path.join(TMP_DIR, f"hi-{w}-{route.strip('/') or 'home'}.png"))
        print(f"{'PASS' if not errs else 'FAIL'}  {w}px  no JS errors ({len(errs)})")
        if errs:
            ERR.append(f"{w}px js:{errs[:2]}")
        ctx.close()
    b.close()

print("\nRESULT:", "ALL PASS" if not ERR else f"FAILED {ERR}")
sys.exit(0 if not ERR else 1)
