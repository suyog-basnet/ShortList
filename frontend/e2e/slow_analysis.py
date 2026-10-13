"""Regression test: the analysis page must not crash while the AI is still working.
Requires the fake Gemini in 'slow' mode (answers take ~4s) so the page renders while status=processing.
   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 e2e/slow_analysis.py"""
import os, sys, time, urllib.request, json
from playwright.sync_api import sync_playwright, expect

APP = os.environ.get("APP", "http://localhost:5173"); FAKE = os.environ.get("FAKE", "http://localhost:4010")
FX = os.environ.get("FIXTURES", "/tmp/fixtures")
urllib.request.urlopen(urllib.request.Request(f"{FAKE}/__mode", data=json.dumps({"mode": "slow"}).encode(), method="POST"))
email = f"slow{int(time.time())}@example.com"
ok = True
with sync_playwright() as p:
    b = p.chromium.launch(); page = b.new_page(); page.set_default_timeout(20000)
    page.goto(f"{APP}/register"); page.fill("#fullName", "Slow Test"); page.fill("#email", email); page.fill("#password", "correct horse battery")
    page.click("button[type=submit]"); page.wait_for_url("**/dashboard")
    page.goto(f"{APP}/resume/upload"); page.set_input_files("input[type=file]", f"{FX}/resume.pdf")
    page.click("text=Upload & analyze"); page.wait_for_url("**/analysis/*")
    try:
        expect(page.get_by_text("Working on your resume analysis")).to_be_visible(timeout=8000)
        print("  ok   shows the 'working' state while processing (no crash)")
        expect(page.get_by_text("Strengths")).to_be_visible(timeout=20000)
        print("  ok   report appears once the AI finishes")
    except Exception as e:
        ok = False
        body = page.evaluate("document.body.innerText.replace(/\\n+/g,' | ').slice(0,220)")
        print("  FAIL", str(e).splitlines()[0][:120], "\n       page says:", body)
    b.close()
sys.exit(0 if ok else 1)
