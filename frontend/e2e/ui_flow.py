"""Browser E2E: drives the real UI against the real API (+ fake Gemini). Needs playwright + chromium.
   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 e2e/ui_flow.py   (servers must already be running)"""
import json, os, sys, time
from playwright.sync_api import sync_playwright, expect

APP = os.environ.get("APP", "http://localhost:5173")
FX = os.environ.get("FIXTURES", "/tmp/fixtures")
OUT = os.environ.get("SHOTS", "/tmp/shots"); os.makedirs(OUT, exist_ok=True)
email = f"ui{int(time.time())}@example.com"; pw = "correct horse battery"
results = []
PAGE = [None]
def step(name, fn):
    try: fn(); results.append((True, name)); print("  ok  ", name)
    except Exception as e:
        results.append((False, name)); print("  FAIL", name, "->", " | ".join(l.strip() for l in str(e).splitlines()[:6])[:600])
        try: PAGE[0].screenshot(path=f"{OUT}/fail_{len(results)}.png", full_page=True); print("       url:", PAGE[0].url)
        except Exception: pass

with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 1280, "height": 900}); page = ctx.new_page(); PAGE[0] = page
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "401" not in m.text and "Failed to load resource" not in m.text else None)
    page.set_default_timeout(15000)

    def register():
        page.goto(f"{APP}/register")
        page.fill("#fullName", "Jane Doe"); page.fill("#email", email); page.fill("#password", pw)
        page.click("button[type=submit]"); page.wait_for_url("**/dashboard")
        expect(page.get_by_text("Welcome back, Jane Doe")).to_be_visible()
    step("register via form -> dashboard", register)

    def empty_dash():
        expect(page.get_by_text("No resumes yet")).to_be_visible()
        expect(page.get_by_text("Analyze a resume to see your scores")).to_be_visible()
    step("empty dashboard shows empty states (no mock data)", empty_dash)

    def bad_upload():
        page.goto(f"{APP}/resume/upload")
        page.set_input_files("input[type=file]", f"{FX}/fake.pdf")
        page.click("text=Upload & analyze")
        expect(page.get_by_text("not a valid PDF")).to_be_visible()
        page.click("[aria-label='Remove file']")
    step("invalid PDF shows server error message", bad_upload)

    def upload():
        page.set_input_files("input[type=file]", f"{FX}/resume.pdf")
        page.click("text=Upload & analyze"); page.wait_for_url("**/analysis/*")
        expect(page.get_by_text("Strengths")).to_be_visible(); expect(page.get_by_text("Clear formatting")).to_be_visible()
        page.screenshot(path=f"{OUT}/analysis.png", full_page=True)
    step("upload -> analysis processes (polling) -> report renders", upload)

    def rewrite():
        page.click("text=Suggest rewrites"); expect(page.get_by_text("[X%]")).to_be_visible()
    step("rewrite weak bullets", rewrite)

    def ats():
        page.click("text=View ATS report"); page.wait_for_url("**/ats/*")
        expect(page.get_by_text("Strong keywords")).to_be_visible(); expect(page.get_by_text("Certifications").first).to_be_visible()
        page.screenshot(path=f"{OUT}/ats.png", full_page=True)
    step("ATS report via link", ats)

    def comparison():
        page.goto(f"{APP}/job/upload")
        page.fill("#company", "Nimbus Systems"); page.fill("#role", "Backend Intern")
        page.fill("#jd-text", "We need a backend engineer with strong Python, PostgreSQL and Docker experience. " * 2)
        page.click("text=Compare against my resume"); page.wait_for_url("**/comparison/*")
        expect(page.get_by_text("Backend Intern · Nimbus Systems")).to_be_visible()
        expect(page.get_by_role("cell", name="BSc Computer Engineering")).to_be_visible()
        page.screenshot(path=f"{OUT}/comparison.png", full_page=True)
    step("JD paste -> comparison with real role title + category details", comparison)

    def dashboard():
        page.goto(f"{APP}/dashboard")
        expect(page.get_by_text("Avg. ATS score")).to_be_visible(); expect(page.get_by_text("78").first).to_be_visible()
        expect(page.get_by_text("resume.pdf").first).to_be_visible(); expect(page.get_by_text("Latest snapshot")).to_be_visible()
        page.wait_for_timeout(800); page.screenshot(path=f"{OUT}/dashboard.png", full_page=True)
    step("dashboard shows real summary/resume list/trend", dashboard)

    def history():
        page.goto(f"{APP}/history"); expect(page.get_by_text("JD Match", exact=True)).to_be_visible(); expect(page.get_by_text("ATS Score", exact=True)).to_be_visible()
        page.get_by_text("ATS Score", exact=True).click(); page.wait_for_url("**/ats/*")
    step("history lists entries and links to the report", history)

    def interview():
        page.goto(f"{APP}/interview"); page.click("text=Generate questions")
        expect(page.get_by_text("Tell me about your project number 1")).to_be_visible()
    step("interview questions", interview)

    def cover():
        page.goto(f"{APP}/cover-letter"); page.fill("#company", "Nimbus"); page.fill("#role", "Backend Intern")
        page.click("text=Generate cover letter"); expect(page.get_by_text("Dear Hiring Manager")).to_be_visible()
    step("cover letter", cover)

    def career():
        page.goto(f"{APP}/career"); page.click("text=Get advice"); expect(page.get_by_text("Backend engineer, then platform")).to_be_visible()
    step("career advice", career)

    def profile():
        page.goto(f"{APP}/profile"); page.fill("#fullName", "Jane Q Doe"); page.click("text=Save changes")
        expect(page.get_by_text("Saved.")).to_be_visible()
        expect(page.locator("header").get_by_text("Jane Q Doe")).to_be_visible()
    step("profile update reflected in navbar", profile)

    def silent_refresh():
        # Corrupt only the access token: the next API call 401s, must refresh transparently and succeed.
        state = page.evaluate("JSON.parse(localStorage.getItem('shortlist-auth'))")
        state["state"]["accessToken"] = "expired.invalid.token"
        page.evaluate("s => localStorage.setItem('shortlist-auth', JSON.stringify(s))", state)
        page.goto(f"{APP}/dashboard")
        expect(page.get_by_text("Avg. ATS score")).to_be_visible()
        new = page.evaluate("JSON.parse(localStorage.getItem('shortlist-auth'))")["state"]
        assert new["accessToken"] != "expired.invalid.token" and new["refreshToken"] != state["state"]["refreshToken"]
    step("401 -> silent refresh -> request succeeds, tokens rotated", silent_refresh)

    def password():
        page.goto(f"{APP}/settings"); page.fill("#currentPassword", "wrong wrong wrong"); page.fill("#newPassword", "new password 123")
        page.click("text=Update password"); expect(page.get_by_text("Current password is incorrect")).to_be_visible()
    step("wrong current password surfaces API error", password)

    def logout_login():
        page.click("text=Log out"); page.wait_for_url("**/login")
        page.goto(f"{APP}/dashboard"); page.wait_for_url("**/login")
        page.fill("#email", email); page.fill("#password", "bad password!"); page.click("button[type=submit]")
        expect(page.get_by_text("Invalid email or password")).to_be_visible()
        page.fill("#password", pw); page.click("button[type=submit]"); page.wait_for_url("**/dashboard")
        expect(page.get_by_text("Jane Q Doe").first).to_be_visible()
    step("logout, guarded route redirects, bad login error, good login", logout_login)

    def mobile():
        page.set_viewport_size({"width": 390, "height": 800}); page.goto(f"{APP}/dashboard")
        expect(page.get_by_text("Avg. ATS score")).to_be_visible(); page.screenshot(path=f"{OUT}/mobile.png", full_page=True)
        w = page.evaluate("document.documentElement.scrollWidth"); assert w <= 392, f"horizontal overflow {w}"
    step("mobile viewport has no horizontal overflow", mobile)

    def delete_account():
        page.set_viewport_size({"width": 1280, "height": 900}); page.goto(f"{APP}/settings")
        page.get_by_role("button", name="Delete account").click(); page.click("text=Delete permanently"); page.wait_for_url("**/")
        page.goto(f"{APP}/dashboard"); page.wait_for_url("**/login")
    step("delete account -> logged out", delete_account)

    b.close()
if errors: print("  console/page errors:", errors[:5])
failed = [n for ok, n in results if not ok]
print(f"\n{len(results)-len(failed)} passed, {len(failed)} failed"); sys.exit(1 if failed else 0)
