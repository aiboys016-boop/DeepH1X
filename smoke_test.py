"""DeepH1X smoke test: demo login -> all 5 home routes, JS errors + overflow."""
import os
import sys
import tempfile
from playwright.sync_api import sync_playwright

TMP_DIR = tempfile.gettempdir()
BASE = "http://localhost:3000"
results = []

def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS" if ok else "FAIL"), name, detail)

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))

    page.goto(BASE + "/login", wait_until="domcontentloaded")
    page.wait_for_timeout(1500)
    check("login page loads", "DeepH1X" in page.content() or "Sign in" in page.content())
    page.screenshot(path=os.path.join(TMP_DIR, "login.png"))

    # One-tap demo login
    btn = page.locator("button:has-text('Demo')").first
    if btn.count():
        btn.click()
    else:
        print("no demo button found; buttons:", page.locator("button").all_inner_texts())
        check("demo button present", False)
    page.wait_for_timeout(4000)
    check("redirects after demo login", page.url.rstrip("/") in (BASE, BASE + "/"), page.url)
    page.wait_for_timeout(3000)
    page.screenshot(path=os.path.join(TMP_DIR, "dashboard.png"))
    body = page.content()
    check("dashboard shows pharmacy name", "Shree Ganesh" in body)

    for route, needle in [("/entry", "H1"), ("/xstock", "Schedule X"), ("/h1-register", "Register"), ("/print", "Register")]:
        page.goto(BASE + route, wait_until="domcontentloaded")
        page.wait_for_timeout(2500)
        overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
        check(f"{route} loads", needle in page.content(), f"overflow={overflow}")
        page.screenshot(path=os.path.join(TMP_DIR, f"{route.replace('/', '_')}.png"))

    # Mobile 390px entry
    page.set_viewport_size({"width": 390, "height": 844})
    page.goto(BASE + "/entry", wait_until="domcontentloaded")
    page.wait_for_timeout(2500)
    overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    check("entry 390px no horizontal overflow", not overflow)
    page.screenshot(path=os.path.join(TMP_DIR, "entry_390.png"))

    print("JS errors:", len(errors))
    for e in errors[:8]:
        print(" -", e[:200])
    check("no fatal JS errors", len(errors) == 0)
    browser.close()

print("\n%d/%d passed" % (sum(1 for _, ok, _ in results if ok), len(results)))
sys.exit(0 if all(ok for _, ok, _ in results) else 1)
