"""DeepH1X — interaction tests for the three audit fixes:
  1. Prescription photo persistence (Storage upload + prescriptions row + signed URL)
  2. Schedule X repeat-dispensing (Rule 65(11)) and written-order (Rule 65(9)(b)) capture
  3. EN/HI language toggle
"""
import os
import sys
import tempfile
from playwright.sync_api import sync_playwright

TMP_DIR = tempfile.gettempdir()
BASE = "http://localhost:3000"
SHOTS = os.path.join(TMP_DIR, "fix-shots")
os.makedirs(SHOTS, exist_ok=True)
RX_TEST_PATH = os.path.join(TMP_DIR, "rx-test.png")
ERR = []


def log(name, ok, extra=""):
    print(f"{'PASS' if ok else 'FAIL'}  {name}" + (f"  — {extra}" if extra else ""))
    if not ok:
        ERR.append(name)


def login(page):
    page.goto(f"{BASE}/login", wait_until="domcontentloaded")
    page.get_by_role("button", name="Login as Demo Pharmacist").click()
    page.wait_for_url(f"{BASE}/", timeout=45000)
    page.wait_for_selector("h1", timeout=45000)


TOAST_JS = """() => !!document.querySelector('[role="status"]')"""


def toast_text(page, timeout=12000):
    """Read the react-hot-toast toast text (role=status), polling for it."""
    try:
        page.wait_for_function(TOAST_JS, timeout=timeout)
        return page.locator("[role='status']").first.inner_text().strip()
    except Exception:
        return ""


with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    js_errors = []
    page.on("pageerror", lambda e: js_errors.append(str(e)))

    login(page)

    # ---------------- 3. EN/HI toggle ----------------
    page.goto(f"{BASE}/entry", wait_until="domcontentloaded")
    page.wait_for_selector("text=New H1 Entry", timeout=30000)
    log("EN default: title is 'New H1 Entry'", page.locator("h1").first.inner_text().strip() == "New H1 Entry")

    page.get_by_role("button", name="हिंदी").click()
    page.wait_for_timeout(700)
    hi_title = page.locator("h1").first.inner_text().strip()
    log("HI toggle: entry title switches to Hindi", hi_title == "नई H1 एंट्री", hi_title)

    hi_nav = page.locator("a[href='/xstock']").first.inner_text().strip()
    log("HI toggle: sidebar label switches", hi_nav == "अनुसूची X स्टॉक", hi_nav)

    page.screenshot(path=f"{SHOTS}/hi-entry.png", full_page=False)

    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector("h1", timeout=30000)
    page.wait_for_timeout(1200)
    log("HI persists across reload", page.locator("h1").first.inner_text().strip() == "नई H1 एंट्री")

    page.get_by_role("button", name="EN", exact=True).click()
    page.wait_for_timeout(600)
    log("EN toggle restores English", page.locator("h1").first.inner_text().strip() == "New H1 Entry")

    # ---------------- 1. Prescription photo ----------------
    page.goto(f"{BASE}/entry", wait_until="domcontentloaded")
    page.wait_for_selector("#brand", timeout=30000)
    page.wait_for_timeout(1500)

    # tiny valid PNG
    png = bytes.fromhex(
        "89504e470d0a1a0a0000000d4948445200000010000000100806000000"
        "1ff3ff610000001c4944415478da63f8cfc0f01f8a1906130c0000c0"
        "0e04b6e0b93ad80000000049454e44ae426082"
    )
    open(RX_TEST_PATH, "wb").write(png)

    page.fill("#brand", "Pregabalin 75 mg ")
    page.wait_for_timeout(400)
    page.fill("#qty", "2")
    page.fill("#prescriber", "Dr. A. K. Sharma")
    page.fill("#paddr", "12 Civil Lines, Bareilly")
    page.fill("#patient", "Photo Test Patient")
    page.fill("#pataddr", "Prem Nagar, Bareilly")
    page.fill("#mfr", "Sun Pharma")
    page.fill("#batch", "PT-9911")
    page.fill("#expiry", "2027-09")

    page.set_input_files("input[type='file']", RX_TEST_PATH)
    page.wait_for_timeout(600)
    log("Photo selected shows filename", "rx-test.png" in page.locator("body").inner_text())

    page.get_by_role("button", name="Save Entry").click()
    saved_toast = toast_text(page)
    saved_ok = "saved" in saved_toast.lower()
    if not saved_ok:
        # fallback: the register must show the new patient row
        page.goto(f"{BASE}/h1-register", wait_until="domcontentloaded")
        page.wait_for_selector("table", timeout=30000)
        page.wait_for_timeout(2500)
        saved_ok = "Photo Test Patient" in page.locator("body").inner_text()
        page.goto(f"{BASE}/entry", wait_until="domcontentloaded")
        page.wait_for_selector("#brand", timeout=30000)
    log("Entry with photo saved", saved_ok, saved_toast or "verified via register row")
    page.screenshot(path=f"{SHOTS}/entry-saved.png")

    # verify on the register page that the photo opens (signed URL popup)
    page.goto(f"{BASE}/h1-register", wait_until="domcontentloaded")
    page.wait_for_selector("table", timeout=30000)
    page.wait_for_timeout(1500)
    rows = page.locator("tbody tr")
    first_rx_btn = page.locator("[data-testid='rx-photo']").first
    # the register re-reads its data asynchronously — wait for the photo link
    try:
        page.wait_for_function(
            "() => document.querySelector(\"[data-testid='rx-photo']\")?.getAttribute('aria-label') === 'View prescription photo'",
            timeout=20000,
        )
        photo_ok = True
    except Exception:
        photo_ok = False
    log("Newest register row shows an uploadable photo", photo_ok, first_rx_btn.get_attribute("aria-label") or "")
    # find the row for the newest entry (sorted desc by serial) -> first button
    try:
        with ctx.expect_page(timeout=15000) as new_page_info:
            first_rx_btn.click()
        popup = new_page_info.value
        popup.wait_for_load_state("domcontentloaded", timeout=20000)
        url = popup.url
        ok = "supabase.co/storage/v1/object/sign/prescriptions/" in url or "token=" in url
        log("Photo button opens a signed Storage URL", ok, url[:110])
        popup.close()
    except Exception as e:
        body = page.locator("body").inner_text()
        log("Photo button opens a signed Storage URL", False, f"{type(e).__name__}: {body[-200:]}")
    page.screenshot(path=f"{SHOTS}/register-photo.png")

    # ---------------- 2. Schedule X flags ----------------
    page.goto(f"{BASE}/xstock", wait_until="domcontentloaded")
    page.wait_for_selector("#xEntryForm", timeout=30000)
    page.wait_for_timeout(1500)

    def fill_x(date, qty, patient, rx):
        page.fill("#xDate", date)
        page.fill("#xDrug", "Ketamine HCl 50 mg/ml")
        page.fill("#xMfr", "Zydus Cadila")
        page.fill("#xQtySup", str(qty))
        page.fill("#xPatient", patient)
        page.fill("#xPatAddr", "Civil Lines, Bareilly")
        if page.locator("#xRx").count():
            page.fill("#xRx", rx)
        page.fill("#xBatch", "KT-4410")
        page.fill("#xBill", "B-9901")
        page.fill("#xBillDate", date)

    def submit_x():
        page.get_by_role("button", name="Record Entry").click()
        page.wait_for_timeout(2500)

    # reset scroll to form top
    page.get_by_role("button", name="Supplied (Sale) — (iv)").click()
    page.wait_for_timeout(300)

    # (a) repeat dispensed WITHOUT prescriber authorisation -> must be blocked
    fill_x("2026-12-20", 1, "Repeat Block Patient", "Rx-9001")
    page.get_by_text("Repeat dispensing hai").click()
    page.wait_for_timeout(300)
    log(
        "Inline warning shown when repeat not authorised",
        page.get_by_text("repeat authorisation mandatory hai").count() > 0,
    )
    submit_x()
    blocked = toast_text(page)
    log("Rule 65(11) blocks unauthorised repeat", "65(11)" in blocked, blocked)
    page.screenshot(path=f"{SHOTS}/x-repeat-blocked.png")

    # (b) authorise repeat -> saves
    page.get_by_text("Prescriber ne repeat authorise kiya hai").click()
    page.wait_for_timeout(300)
    submit_x()
    ok_toast = toast_text(page)
    log("Repeat authorised saves", "saved" in ok_toast.lower() or "recorded" in ok_toast.lower(), ok_toast)

    # (c) written order without reference -> blocked
    page.get_by_role("button", name="Institution — Written Order (65(9)(b))").click()
    page.wait_for_timeout(400)
    fill_x("2026-12-20", 1, "District Hospital Bareilly", "")
    submit_x()
    wo_blocked = toast_text(page)
    log("Rule 65(9)(b) blocks missing order ref", "65(9)(b)" in wo_blocked, wo_blocked)

    # (d) written order with reference -> saves
    page.fill("#xWoRef", "WO-2026-118")
    submit_x()
    wo_ok = toast_text(page)
    log("Written order with ref saves", "saved" in wo_ok.lower() or "recorded" in wo_ok.lower(), wo_ok)
    page.wait_for_timeout(1200)
    body = page.locator("body").inner_text()
    log("Ledger shows Written Order badge", "Written Order (65(9)(b))" in body)
    log("Ledger shows Repeat badge", "Repeat (65(11))" in body)
    page.screenshot(path=f"{SHOTS}/x-ledger-flags.png", full_page=True)

    log("No JavaScript errors", len(js_errors) == 0, "; ".join(js_errors[:3]))

    browser.close()

print("\nRESULT:", "ALL PASS" if not ERR else f"{len(ERR)} FAILED -> {ERR}")
sys.exit(0 if not ERR else 1)
