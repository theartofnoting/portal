#!/usr/bin/env python3
"""
Kiểm thử E2E bằng trình duyệt thật (Google Chrome + Playwright) cho cổng thông tin
thevistaanphu/portal trên cả Desktop (1440x900) và Mobile (390x844).
Đo lường đầy đủ 10 kịch bản (TC-W01..TC-W10): 4 route hash, sơ đồ S-curve lộ trình,
liên kết chéo tới Bộ lọc kiểm chứng 133 dòng, máy tính căn hộ, công cụ HNNCC,
hàm băm SHA-256 trên trình duyệt, đổi ngôn ngữ VI/EN, Dark/Light mode và quét từ cấm/PII.
"""

import hashlib
import os
import re
import signal
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from playwright.sync_api import sync_playwright

PORTAL_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE_URL = "http://127.0.0.1:4173"
ARTIFACT_DIR = os.environ.get("E2E_ARTIFACT_DIR", os.path.join(tempfile.gettempdir(), "thevista-portal-e2e"))
CHROME_PATH = "/usr/bin/google-chrome"


def wait_for_server(url: str, timeout: float = 20.0) -> None:
    deadline = time.time() + timeout
    last_err = None
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1.5) as resp:
                if resp.status == 200:
                    return
        except Exception as exc:
            last_err = exc
        time.sleep(0.3)
    raise RuntimeError(f"Preview server failed to become ready at {url}: {last_err}")


def record_case(results: list, case_id: str, passed: bool, detail: str) -> None:
    tag = "PASS" if passed else "FAIL"
    print(f"[{tag}] {case_id}: {detail}")
    results.append((case_id, passed, detail))


def run_tests() -> int:
    os.makedirs(ARTIFACT_DIR, exist_ok=True)
    if not os.path.isdir(os.path.join(PORTAL_DIR, "dist")):
        raise RuntimeError("Missing portal/dist — run `npm run build` before E2E tests.")

    # Check port 4173 availability
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        if s.connect_ex(("127.0.0.1", 4173)) == 0:
            raise RuntimeError("Port 4173 is already in use; stop existing process before running strictPort preview.")

    vite_bin = os.path.join(PORTAL_DIR, "node_modules", ".bin", "vite")
    proc = subprocess.Popen(
        [vite_bin, "preview", "--host", "127.0.0.1", "--port", "4173", "--strictPort"],
        cwd=PORTAL_DIR,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        start_new_session=True,
    )

    results = []
    console_errors = []
    page_errors = []
    bad_responses = []
    all_tab_texts = []

    try:
        wait_for_server(BASE_URL, timeout=20.0)

        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path=CHROME_PATH,
                headless=True,
                args=["--no-sandbox", "--disable-dev-shm-usage"],
            )

            def attach_listeners(page):
                page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                page.on("pageerror", lambda err: page_errors.append(str(err)))
                page.on(
                    "response",
                    lambda r: bad_responses.append(f"{r.status} {r.url}")
                    if r.status >= 400 and "favicon.ico" not in r.url
                    else None,
                )

            # ------------------------------------------------------------------
            # DESKTOP VIEWPORT (1440x900)
            # ------------------------------------------------------------------
            ctx_desktop = browser.new_context(viewport={"width": 1440, "height": 900})
            page = ctx_desktop.new_page()
            attach_listeners(page)

            # TC-W01: Overview load & 3-Stakeholder quick switcher
            page.goto(f"{BASE_URL}/#/tong-quan", wait_until="networkidle")
            page.wait_for_selector(".hero-title", timeout=10000)
            hero_text = page.locator(".hero-title").inner_text()
            cta_roadmap = page.get_by_role("button", name="Xem Lộ trình & 06 Đơn →").is_visible()
            cta_actions = page.get_by_role("button", name="Đi tới 05 Việc cư dân làm ngay").is_visible()

            tier_titles = []
            tier_btns = page.locator(".stakeholder-tab")
            for idx in range(tier_btns.count()):
                tier_btns.nth(idx).click()
                tier_titles.append(page.locator(".stakeholder-title").inner_text().strip())
            tier_btns.nth(0).click()

            page.screenshot(path=os.path.join(ARTIFACT_DIR, "portal_overview_desktop.png"))
            all_tab_texts.append(page.locator("body").inner_text())

            w01_ok = (
                "57,58 tỷ" in hero_text
                and "22/11/2026" in hero_text
                and cta_roadmap
                and cta_actions
                and len(set(tier_titles)) == 3
            )
            record_case(
                results,
                "TC-W01",
                w01_ok,
                f"Hero rendered ({cta_roadmap}/{cta_actions}), 3 stakeholder views distinct: {len(set(tier_titles))}/3",
            )

            # TC-W02: Interactive Household Calculator
            calc = page.locator(".calc-panel")
            before_calc = calc.locator(".calc-results").inner_text()
            calc.get_by_role("button", name="142.2 m²").click()
            after_area = calc.locator(".calc-results").inner_text()
            calc.locator("select.input-ctrl").select_option("21500")
            after_rate = calc.locator(".calc-results").inner_text()
            w02_ok = (
                before_calc != after_area
                and after_area != after_rate
                and "NaN" not in after_rate
                and "36.7" in after_rate
            )
            record_case(
                results,
                "TC-W02",
                w02_ok,
                "Calculator dynamically updated across 142.2 m² preset & 21.500 đ rate with 0 NaN",
            )

            # TC-W03: All 05 Household Rights tabs (R1..R5)
            right_tabs = page.locator(".right-tab")
            r_count = right_tabs.count()
            r_checks = []
            for idx in range(r_count):
                right_tabs.nth(idx).click()
                detail = page.locator(".right-detail")
                has_teal = detail.locator(".badge-teal").count() == 1
                has_bronze = detail.locator(".badge-bronze").count() == 1
                has_why = "vì sao chủ căn hộ cần quan tâm?" in detail.locator(".why-box").inner_text().lower()
                has_two_cols = detail.locator(".compare-col").count() == 2
                has_callout = len(detail.locator(".action-callout").inner_text().strip()) > 20
                r_checks.append(has_teal and has_bronze and has_why and has_two_cols and has_callout)
            w03_ok = r_count == 5 and all(r_checks)
            record_case(results, "TC-W03", w03_ok, f"{sum(r_checks)}/5 Rights tabs verified with 2-col evidence & badges")

            # TC-W04: Roadmap Tab (#/lo-trinh) & Serpentine S-Curve + 6 Petition Tracker
            page.locator('header a[href="#/lo-trinh"]').click()
            page.wait_for_selector("#sec-roadmap", timeout=10000)
            legend_cnt = page.locator(".roadmap-legend .legend-item").count()
            stage_cnt = page.locator("[data-stage-id^='S']").count()
            goal_cnt = page.locator("[data-stage-id='GOAL']").count()
            here_pins = page.locator(".here-pin")
            pin_cnt = here_pins.count()
            pin_text = here_pins.first.inner_text() if pin_cnt else ""
            s6_has_pin = page.locator("[data-stage-id='S6'] .here-pin").count() == 1
            svg_box = page.locator(".serpentine-svg").bounding_box()
            tracker_cards = page.locator(".tracker-card")
            tracker_cnt = tracker_cards.count()

            page.screenshot(path=os.path.join(ARTIFACT_DIR, "portal_roadmap_desktop.png"), full_page=True)
            all_tab_texts.append(page.locator("body").inner_text())

            w04_ok = (
                legend_cnt == 3
                and stage_cnt == 8
                and goal_cnt == 1
                and pin_cnt == 1
                and s6_has_pin
                and "chúng ta đang ở đây" in pin_text.lower()
                and svg_box is not None
                and svg_box["width"] > 300
                and tracker_cnt == 6
            )
            record_case(
                results,
                "TC-W04",
                w04_ok,
                f"Roadmap legend={legend_cnt}, stages={stage_cnt}+goal={goal_cnt}, pin_on_S6={s6_has_pin}, svg_w={int(svg_box['width']) if svg_box else 0}, tracker={tracker_cnt}",
            )

            # TC-W05: Roadmap Deep-Linking -> Actions & Filtered Verification
            page.locator("[data-stage-id='S6'] button.stage-pill").first.click()
            page.wait_for_selector("#sec-actions", timeout=8000)
            hash_actions = page.evaluate("window.location.hash")

            page.locator('header a[href="#/lo-trinh"]').click()
            page.wait_for_selector("#sec-roadmap", timeout=8000)
            page.locator("[data-petition-id='Don_02_SXD'] button").click()
            page.wait_for_selector("#sec-verify", timeout=8000)
            hash_verify = page.evaluate("window.location.hash")
            details_open = page.locator("#sec-verify details.details-card").get_attribute("open") is not None
            verify_text = page.locator("#sec-verify").inner_text()
            select_vals = page.locator("#sec-verify select").all_inner_texts()
            # Check selected value of petition filter or count banner (93 rows for Don_02_SXD)
            selected_pet = page.evaluate(
                "Array.from(document.querySelectorAll('#sec-verify select')).map(s => s.value)"
            )
            w05_ok = (
                hash_actions == "#/hanh-dong"
                and hash_verify == "#/kiem-chung"
                and details_open
                and "Don_02_SXD" in selected_pet
                and ("93" in verify_text)
            )
            record_case(
                results,
                "TC-W05",
                w05_ok,
                f"Deep links verified (S6->'{hash_actions}', Don_02->'{hash_verify}', open={details_open}, filters={selected_pet})",
            )

            # TC-W06: Action Checklist Persistence & Action 5 HNNCC Simulator Modal
            page.locator('header a[href="#/hanh-dong"]').click()
            page.wait_for_selector("#action-A1", timeout=8000)
            page.locator("#action-A1 .check-box").click()
            page.locator("#action-A2 .check-box").click()
            badge_before = page.locator("#sec-actions .badge-teal").inner_text().strip()
            page.reload(wait_until="networkidle")
            page.wait_for_selector("#sec-actions", timeout=8000)
            badge_after = page.locator("#sec-actions .badge-teal").inner_text().strip()

            all_tab_texts.append(page.locator("body").inner_text())

            # Open Action 5 HNNCC modal
            page.locator("#action-A5 button.btn-primary").click()
            modal = page.locator(".modal-box")
            modal.wait_for(state="visible", timeout=5000)
            modal.locator("select.input-ctrl").select_option("REP_C")
            cap_warn = modal.inner_text()
            modal.get_by_role("button", name="Tôi trực tiếp đi họp").click()
            vote_yes = modal.inner_text()
            modal.get_by_role("button", name="Không đồng ý").click()
            vote_no = modal.inner_text()
            modal.locator("button[aria-label='Close']").click()

            w06_ok = (
                badge_before.startswith("2 / 5")
                and badge_after.startswith("2 / 5")
                and "CẢNH BÁO VƯỢT TRẦN (3/3)" in cap_warn
                and "247 / 750" in vote_yes
                and "246 / 750" in vote_no
            )
            record_case(
                results,
                "TC-W06",
                w06_ok,
                f"Checklist persisted '{badge_after}', cap warning + dual-denominator tally (247 vs 246) confirmed",
            )

            # TC-W07: Verification Explorer Search + Client-Side SHA-256 Verifier
            page.locator('header a[href="#/kiem-chung"]').click()
            page.wait_for_selector("#sec-verify details.details-card", timeout=8000)
            search_input = page.locator("#sec-verify .filter-bar input").first
            search_input.fill("NH04A")
            filtered_text = page.locator("#sec-verify table tbody").inner_text()
            search_input.fill("")
            full_verify_text = page.locator("#sec-verify").inner_text()
            all_tab_texts.append(full_verify_text)

            # Test local browser SHA-256 verification
            probe_bytes = b"The Vista An Phu Portal SHA-256 Client Probe 2026"
            expected_sha = hashlib.sha256(probe_bytes).hexdigest()
            with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tf:
                tf.write(probe_bytes)
                tmp_pdf = tf.name
            try:
                page.locator('#sec-verify input[type="file"]').set_input_files(tmp_pdf)
                sha_found = False
                deadline = time.time() + 8.0
                while time.time() < deadline:
                    if expected_sha in page.locator("#sec-verify").inner_text().lower():
                        sha_found = True
                        break
                    time.sleep(0.1)
            finally:
                if os.path.exists(tmp_pdf):
                    os.unlink(tmp_pdf)

            w07_ok = ("NH04A" in filtered_text) and ("133" in full_verify_text) and sha_found
            record_case(
                results,
                "TC-W07",
                w07_ok,
                f"Search NH04A ok, 133 code explorer ok, WebCrypto SHA-256 verified ({expected_sha[:12]}...)",
            )

            # TC-W08: Bilingual VI/EN & Dark/Light Mode Toggles
            page.locator('header a[href="#/lo-trinh"]').click()
            page.wait_for_selector(".here-pin", timeout=8000)
            lang_btn = page.locator('button[aria-label="Toggle language"]')
            theme_btn = page.locator('button[aria-label="Toggle theme"]')

            lang_btn.click()
            en_pin = page.locator(".here-pin").inner_text().lower()
            en_nav = page.locator("header nav").inner_text()
            lang_btn.click()
            vi_pin = page.locator(".here-pin").inner_text().lower()

            theme_btn.click()
            dark_attr = page.evaluate("document.documentElement.getAttribute('data-theme')")
            theme_btn.click()
            light_attr = page.evaluate("document.documentElement.getAttribute('data-theme')")

            w08_ok = (
                "we are here" in en_pin
                and "Overview" in en_nav
                and "chúng ta đang ở đây" in vi_pin
                and dark_attr == "dark"
                and light_attr == "light"
            )
            record_case(
                results,
                "TC-W08",
                w08_ok,
                f"VI<->EN translated pin & nav cleanly; Dark/Light toggled ({dark_attr}->{light_attr})",
            )
            ctx_desktop.close()

            # ------------------------------------------------------------------
            # MOBILE VIEWPORT (390x844)
            # ------------------------------------------------------------------
            ctx_mobile = browser.new_context(viewport={"width": 390, "height": 844})
            mpage = ctx_mobile.new_page()
            attach_listeners(mpage)

            overflow_issues = []
            for route in ["#/tong-quan", "#/lo-trinh", "#/hanh-dong", "#/kiem-chung"]:
                mpage.goto(f"{BASE_URL}/{route}", wait_until="networkidle")
                mpage.wait_for_timeout(150)
                dims = mpage.evaluate(
                    "({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })"
                )
                if dims["sw"] > dims["iw"] + 1:
                    overflow_issues.append(f"{route}: {dims['sw']}>{dims['iw']}")

            mpage.goto(f"{BASE_URL}/#/lo-trinh", wait_until="networkidle")
            mpage.wait_for_selector("#sec-roadmap", timeout=8000)
            nav_box = mpage.locator(".header-nav").bounding_box()
            nav_link_cnt = mpage.locator(".header-nav .nav-pill").count()
            svg_display = mpage.evaluate(
                "getComputedStyle(document.querySelector('.serpentine-svg')).display"
            )
            mpage.screenshot(path=os.path.join(ARTIFACT_DIR, "portal_roadmap_mobile.png"), full_page=True)
            ctx_mobile.close()

            w09_ok = (
                len(overflow_issues) == 0
                and nav_link_cnt == 4
                and nav_box is not None
                and nav_box["height"] > 20
                and svg_display == "none"
            )
            record_case(
                results,
                "TC-W09",
                w09_ok,
                f"Mobile 390px: 4 nav tabs visible (h={int(nav_box['height']) if nav_box else 0}), svg='{svg_display}', overflow={overflow_issues}",
            )

            # TC-W10: Rendered DOM Banned-Term, Zero-PII & Anti-Contamination Sweep
            combined_dom = "\n".join(all_tab_texts).lower()
            forbidden_substrings = [
                "chưa có xác nhận của ngân hàng",
                "chưa có xác nhận độc lập từ ngân hàng",
                "xác nhận khối tm/chdv không đóng",
                "đấu tranh",
                "cố tình giữ",
                "chiếm đoạt",
                "trốn thuế",
                "thanh tra sở xây dựng",
                "chi cục thuế",
                "thanh tra thuế",
                "khuất tất",
                "lạm quyền",
                "giả mạo",
                "saigon south",
                "phú mỹ hưng",
                "công ty thành công",
                "tnhh thành công",
                "bảo vệ thành công",
                "480 tỷ",
                "342 tỷ",
                "148 tỷ",
                "trần xuân phương",
                "nguyễn hoàng minh triết",
                "nguyễn văn triển",
                "võ thái thanh linh",
                "phạm ngọc trâm",
                "nguyễn vũ hiền",
                "nguyễn thị thịnh",
                "nguyễn đức bon",
                "lawrence",
                "llyod",
            ]
            hits = [p for p in forbidden_substrings if p in combined_dom]
            raw_bank_hits = bool(
                re.search(r"\b001-\d{6}-\d{3}\b|\b11800\d{7}\b|\b007100\d{7}\b", combined_dom)
            )
            phong_toa_bad = bool(
                re.search(r"(?<!không dùng từ )phong tỏa(?:\s*[\"'])?\s*(?:tài khoản|quỹ|chi tiêu)", combined_dom)
            )
            w10_ok = len(hits) == 0 and not raw_bank_hits and not phong_toa_bad
            record_case(
                results,
                "TC-W10",
                w10_ok,
                f"Rendered DOM scan across all 4 tabs: hits={hits}, raw_bank={raw_bank_hits}, phong_toa_bad={phong_toa_bad}",
            )

            browser.close()
    finally:
        try:
            os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
        except ProcessLookupError:
            pass
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            try:
                os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
            except ProcessLookupError:
                pass

    if console_errors or page_errors or bad_responses:
        print(f"RUNTIME ERRORS -> console={console_errors}, page={page_errors}, http={bad_responses}")
        return 1

    failed = [r for r in results if not r[1]]
    print(f"\nE2E SUMMARY: {len(results) - len(failed)}/{len(results)} PASSED, 0 console/page/HTTP errors.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(run_tests())
