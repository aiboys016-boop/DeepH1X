"""Offline photo queue: capture with the cloud blocked, verify durable local
staging (survives reload), then drain the queue on reconnect."""
import os
import sys
import tempfile
from playwright.sync_api import sync_playwright

TMP_DIR = tempfile.gettempdir()
RX_OFFLINE_PATH = os.path.join(TMP_DIR, "rx-offline.png")
BASE = "http://localhost:3000"
CLOUD = "**dnovayqxgahdkdgdmdny.supabase.co/**"
ERR = []


def log(name, ok, extra=""):
    print(f"{'PASS' if ok else 'FAIL'}  {name}" + (f"  — {extra}" if extra else ""))
    if not ok:
        ERR.append(name)


def body(page):
    return page.locator("body").inner_text()


with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1440, "height": 1000})
    page = ctx.new_page()
    js = []
    page.on("pageerror", lambda e: js.append(str(e)))

    page.goto(f"{BASE}/login", wait_until="domcontentloaded")
    page.get_by_role("button", name="Login as Demo Pharmacist").click()
    page.wait_for_selector("h1", timeout=45000)

    # --- block the cloud: this is what "no internet for Supabase" looks like ---
    ctx.route(CLOUD, lambda route: route.abort())

    page.goto(f"{BASE}/entry", wait_until="domcontentloaded")
    page.wait_for_selector("#brand", timeout=30000)
    page.wait_for_timeout(1800)

    png = bytes.fromhex(
        "89504e470d0a1a0a0000000d4948445200000010000000100806000000"
        "1ff3ff610000001c4944415478da63f8cfc0f01f8a1906130c0000c0"
        "0e04b6e0b93ad80000000049454e44ae426082"
    )
    open(RX_OFFLINE_PATH, "wb").write(png)

    page.fill("#brand", "Pregabalin 75 mg ")
    page.wait_for_timeout(300)
    page.fill("#qty", "3")
    page.fill("#prescriber", "Dr. Offline Test")
    page.fill("#paddr", "Civil Lines, Bareilly")
    page.fill("#patient", "Offline Photo Patient")
    page.fill("#pataddr", "Prem Nagar, Bareilly")
    page.fill("#mfr", "Sun Pharma")
    page.fill("#batch", "OF-1234")
    page.fill("#expiry", "2027-10")
    page.set_input_files("input[type='file']", RX_OFFLINE_PATH)
    page.wait_for_timeout(500)
    page.get_by_role("button", name="Save Entry").click()
    page.wait_for_timeout(6000)

    text = body(page)
    log(
        "Entry saves while photo upload is impossible",
        "entry save" in text.lower() or "queue" in text.lower(),
        [l for l in text.splitlines() if "queue" in l.lower() or "pending" in l.lower()][:2],
    )

    # --- register: pending banner + per-row state ---
    page.goto(f"{BASE}/h1-register", wait_until="domcontentloaded")
    page.wait_for_selector("table", timeout=30000)
    page.wait_for_timeout(2500)
    reg = body(page)
    log("Pending banner shown in register", "local queue mein hain" in reg)
    log("Row shows 'Photo pending'", "Photo pending" in reg)
    log("Row shows the offline patient", "Offline Photo Patient" in reg)
    page.screenshot(path=os.path.join(TMP_DIR, "queue-pending.png"), full_page=True)

    # --- durability: reload keeps the queued photo (IndexedDB) ---
    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector("table", timeout=30000)
    page.wait_for_timeout(2800)
    log("Queue survives a reload", "local queue mein hain" in body(page))

    # --- reconnect and drain ---
    ctx.unroute(CLOUD)
    page.get_by_role("button", name="Retry now").click()
    toast_msg = ""
    try:
        page.wait_for_function(
            "() => !!document.querySelector('[role=\"status\"]')", timeout=20000
        )
        toast_msg = page.locator("[role='status']").first.inner_text().strip()
    except Exception:
        pass
    log("Retry drains the queue", "upload ho gai" in toast_msg or "upload ho gayi" in toast_msg or "upload ho gayin" in toast_msg, toast_msg)
    page.wait_for_timeout(4000)
    page.wait_for_timeout(1500)
    after = body(page)
    log("Banner cleared after upload", "local queue mein hain" not in after)
    log("Row back to Synced", "Photo pending" not in after)

    # --- and the stored file really opens ---
    try:
        with ctx.expect_page(timeout=20000) as info:
            page.locator("[data-testid='rx-photo']").first.click()
        popup = info.value
        popup.wait_for_load_state("domcontentloaded", timeout=20000)
        ok = "object/sign/prescriptions/" in popup.url
        log("Photo opens via signed URL after retry", ok, popup.url[:110])
        popup.close()
    except Exception as e:
        log("Photo opens via signed URL after retry", False, type(e).__name__)

    # --- scenario 2: automatic drain on the browser "online" event ---
    ctx.route(CLOUD, lambda route: route.abort())
    page.goto(f"{BASE}/entry", wait_until="domcontentloaded")
    page.wait_for_selector("#brand", timeout=30000)
    page.wait_for_timeout(1500)
    page.fill("#brand", "Alprazolam 0.5 mg ")
    page.wait_for_timeout(300)
    page.fill("#qty", "4")
    page.fill("#prescriber", "Dr. Auto Retry")
    page.fill("#paddr", "Civil Lines, Bareilly")
    page.fill("#patient", "Auto Retry Patient")
    page.fill("#pataddr", "Bareilly")
    page.fill("#mfr", "Sun Pharma")
    page.fill("#batch", "AR-5555")
    page.fill("#expiry", "2027-11")
    page.set_input_files("input[type='file']", RX_OFFLINE_PATH)
    page.wait_for_timeout(400)
    page.get_by_role("button", name="Save Entry").click()
    page.wait_for_timeout(6000)

    page.goto(f"{BASE}/h1-register", wait_until="domcontentloaded")
    page.wait_for_selector("table", timeout=30000)
    page.wait_for_timeout(2500)
    log("Second capture queued offline", "local queue mein hain" in body(page))

    # reconnect and let the app notice by itself (no manual retry click)
    ctx.unroute(CLOUD)
    page.evaluate("window.dispatchEvent(new Event('online'))")
    page.wait_for_timeout(8000)
    log("Auto-drain on 'online' event", "local queue mein hain" not in body(page))

    log("No JavaScript errors", len(js) == 0, "; ".join(js[:3]))
    page.screenshot(path=os.path.join(TMP_DIR, "queue-drained.png"), full_page=True)
    b.close()

print("\nRESULT:", "ALL PASS" if not ERR else f"{len(ERR)} FAILED -> {ERR}")
sys.exit(0 if not ERR else 1)
