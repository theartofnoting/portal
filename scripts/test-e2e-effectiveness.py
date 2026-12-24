#!/usr/bin/env python3
"""
Kiểm thử E2E & Hình học giao diện (Gate 5) bằng trình duyệt thật (Chromium/Chrome + Playwright)
cho cổng thông tin The Vista An Phú trên Desktop (1440x900), Laptop (1280x800), Mobile (390x844)
và Standalone Offline HTML (file://).
Bao gồm:
 - TC-W01..TC-W13: Luồng tương tác đầy đủ trên cả 05 tuyến + Lightbox + 4-part Dossier + [HN09] cross-ref +
   Role pills + Modal Escape lock + Zalo 4:5 PNG + In A4 + SHA-256 + Rich-Text + Anti-Spin/Zero-PII.
 - TC-W15..TC-W18: Hành trình đọc nhanh (D-028), liên kết sâu chỉ cho mã đã duyệt, tìm không dấu, tiến độ 0% và toast.
 - TC-G01..TC-G06: Zero tràn ngang, điều hướng 390px + bottom bar, hình học Serpentine không đè chữ,
   dual self-hosted fonts (Lora + Be Vietnam Pro), bản offline file:// và Architectural Platinum #E5E5E5
   + Heritage Emerald #244C38 + gradients + 4-7 lớp shadow + Obsidian/Gold Dark Mode.
"""

import hashlib
import json
import os
import re
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
from playwright.sync_api import sync_playwright

PORTAL_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE_URL = "http://127.0.0.1:4173"
ARTIFACT_DIR = os.environ.get("E2E_ARTIFACT_DIR", os.path.join(tempfile.gettempdir(), "thevista-portal-e2e"))


def load_policy_rules_from_mjs() -> dict:
    """Dynamically load SSOT policy lists & regex sources from scripts/policy-rules.mjs (0 duplicated hard-codes)."""
    js_snippet = (
        "import * as p from './scripts/policy-rules.mjs';"
        "console.log(JSON.stringify({"
        "FORBIDDEN_PHRASES: p.FORBIDDEN_PHRASES,"
        "GATE_FORBIDDEN_INTERNAL_LABELS: p.GATE_FORBIDDEN_INTERNAL_LABELS,"
        "EDITORIAL_V3_BANNED_PHRASES: p.EDITORIAL_V3_BANNED_PHRASES,"
        "SCAN_EXEMPTIONS: p.SCAN_EXEMPTIONS,"
        "BANK_ACCOUNT_PATTERNS: p.BANK_ACCOUNT_PATTERNS.map(r => r.source),"
        "PHONG_TOA_DEMAND_ONLY_SOURCE: p.PHONG_TOA_DEMAND_ONLY_RE.source,"
        "SELF_REMINDER_META_SOURCE: p.SELF_REMINDER_META_RE.source"
        "}));"
    )
    raw = subprocess.check_output(
        ["node", "--input-type=module", "-e", js_snippet],
        cwd=PORTAL_DIR,
        text=True,
    )
    return json.loads(raw)


def resolve_launch_kwargs() -> tuple[dict, str]:
    kwargs = {
        "headless": True,
        "args": ["--no-sandbox", "--disable-dev-shm-usage"],
    }
    candidates = [
        os.environ.get("CHROME_PATH"),
        "/usr/bin/google-chrome",
        shutil.which("google-chrome"),
        shutil.which("chromium"),
        shutil.which("chromium-browser"),
    ]
    for candidate in candidates:
        if candidate and os.path.isfile(candidate) and os.access(candidate, os.X_OK):
            kwargs["executable_path"] = candidate
            return kwargs, candidate
    return kwargs, "playwright-bundled-chromium"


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


def load_public_items() -> list:
    with open(os.path.join(PORTAL_DIR, "public", "data", "issue-groups.json"), encoding="utf-8") as fh:
        return json.load(fh)["items"]


def is_approved(item: dict) -> bool:
    gate = item.get("editorialGate") or {}
    return (
        gate.get("editorialStatus") == "approved"
        and gate.get("allowPublish") is True
        and gate.get("publishApproved") is True
    )


COVERED_JS = """(el) => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !(hit && el.contains(hit));
}"""


def run_quick_read_journey(browser, attach_listeners, items: list, problems: list, dom_texts: list) -> int:
    """TC-W15: Home -> issue -> evidence in 2 clicks, Back/scroll and layout, on every viewport x theme x language."""
    approved = [it for it in items if is_approved(it)]
    by_code = {it["code"]: it for it in approved}
    runs = 0
    for width, height in ((1440, 900), (375, 812)):
        for theme in ("light", "dark"):
            for lang in ("vi", "en"):
                tag = f"{width}_{theme}_{lang}"
                ctx = browser.new_context(viewport={"width": width, "height": height})
                ctx.add_init_script(f"localStorage.setItem('vista_theme', '{theme}')")
                page = ctx.new_page()
                attach_listeners(page)

                def need(ok, what, tag=tag):
                    if not ok:
                        problems.append(f"{tag}: {what}")

                def no_overflow(where, page=page, need=need):
                    need(page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), f"overflow at {where}")

                page.goto(f"{BASE_URL}/#/tong-quan", wait_until="networkidle")
                page.wait_for_selector('[data-testid="hero-heading"]', timeout=8000)
                if lang == "en":
                    if width >= 960:
                        page.locator("header .lang-seg-btn[data-lang='en']").click()
                    else:
                        page.locator(".mobile-menu-btn").click()
                        page.locator("#mobile-nav-drawer button.ctrl-pill").first.click()
                        page.locator(".mobile-menu-btn").click()
                    page.wait_for_function("() => document.documentElement.lang === 'en'", timeout=5000)
                need(page.evaluate("document.documentElement.getAttribute('data-theme')") == theme, "theme")
                no_overflow("home")
                page.screenshot(path=os.path.join(ARTIFACT_DIR, f"fe02_{tag}_1home.png"))

                codes = page.locator('[data-testid="featured-issues"] [data-issue-open]').evaluate_all(
                    "els => els.map(e => e.dataset.issueOpen)"
                )
                need(len(codes) == min(6, len(approved)) and set(codes) <= set(by_code), f"featured codes {codes}")

                for code in codes:
                    item = by_code[code]
                    opener = page.locator(f'[data-issue-open="{code}"]')
                    opener.evaluate("e => e.scrollIntoView({ block: 'center', behavior: 'instant' })")
                    page.wait_for_timeout(80)
                    y_before = page.evaluate("window.scrollY")
                    # Click 1 opens the issue, click 2 opens its evidence.
                    opener.click()
                    page.wait_for_selector(f'[data-testid="issue-reader"][data-issue-code="{code}"]', timeout=5000)
                    page.wait_for_timeout(80)
                    need(page.evaluate("window.scrollY") == 0, f"{code} does not open at top")
                    need(page.evaluate("window.location.hash") == f"#/bao-cao/{code}", f"{code} hash")
                    copy = item["publicCopy"]
                    title = copy["file1"]["title"] if lang == "vi" else copy["shareCard"]["headlineEn"]
                    summary = copy["shareCard"]["summaryVi" if lang == "vi" else "summaryEn"]
                    need(page.locator(".rx-sheet h1").inner_text().strip() == title, f"{code} title differs from approved copy")
                    need(page.locator('[data-point="unclear"] dd').inner_text().strip() == summary, f"{code} summary differs from approved copy")
                    pending = "Chưa có nội dung được duyệt." if lang == "vi" else "No approved content yet."
                    need(page.locator('[data-point="impact"] dd').inner_text().strip() == pending, f"{code} impact must show pending state")
                    if code == codes[0]:
                        page.screenshot(path=os.path.join(ARTIFACT_DIR, f"fe02_{tag}_2issue.png"))
                    page.locator('[data-disclosure="evidence"]').click()
                    evidence = page.locator("#rx-disclosure").inner_text()
                    need(item["verified" if lang == "vi" else "verifiedEn"] in evidence, f"{code} evidence text")
                    no_overflow(f"{code} evidence")
                    if code == codes[0]:
                        page.screenshot(path=os.path.join(ARTIFACT_DIR, f"fe02_{tag}_3evidence.png"))
                    dom_texts.append(page.locator("body").inner_text())
                    page.locator('[data-disclosure="responses"]').click()
                    need(pending in page.locator("#rx-disclosure").inner_text(), f"{code} responses must show pending state")
                    page.locator('[data-disclosure="tracking"]').click()
                    need(
                        page.locator("#rx-disclosure .rx-petitions li").count() == len(item["activePetitions"]),
                        f"{code} petitions",
                    )
                    dom_texts.append(page.locator("body").inner_text())

                    # Alternate the browser Back button and the in-page one; both return to the same card.
                    if codes.index(code) % 2 == 0:
                        page.go_back()
                    else:
                        page.locator('[data-testid="issue-back"]').click()
                    page.wait_for_selector('[data-testid="featured-issues"]', timeout=5000)
                    page.wait_for_timeout(150)
                    need(abs(page.evaluate("window.scrollY") - y_before) <= 2, f"{code} scroll not restored")
                    need(page.evaluate("document.activeElement?.dataset?.issueOpen") == code, f"{code} focus not restored")
                    runs += 1

                # "Open the full record" lands on that record's row, not just on the tab.
                page.locator(f'[data-issue-open="{codes[-1]}"]').click()
                page.locator('[data-disclosure="evidence"]').click()
                page.locator("#rx-disclosure button").last.click()
                page.wait_for_selector("#sec-verify tr.issue-row", timeout=5000)
                page.wait_for_timeout(900)
                row = page.locator("#sec-verify tr.issue-row", has_text=codes[-1]).first
                need(row.evaluate("e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }"), "full record row not in view")

                page.goto(f"{BASE_URL}/#/bao-cao", wait_until="networkidle")
                page.wait_for_selector('[data-testid="issue-index"]', timeout=5000)
                page.evaluate("window.scrollTo({ top: 0, behavior: 'instant' })")
                need(page.locator("#sec-reports .rx-list [data-issue-open]").count() == len(approved), "index cards")
                no_overflow("index")
                page.screenshot(path=os.path.join(ARTIFACT_DIR, f"fe02_{tag}_4index.png"))
                dom_texts.append(page.locator("body").inner_text())
                ctx.close()
    return runs


def record_case(results: list, case_id: str, passed: bool, detail: str) -> None:
    tag = "PASS" if passed else "FAIL"
    print(f"[{tag}] {case_id}: {detail}")
    results.append((case_id, passed, detail))


def check_serpentine_geometry(page, is_desktop: bool) -> tuple[bool, str]:
    info = page.evaluate("""(isDesktop) => {
        const container = document.querySelector('.serp-timeline');
        if (!container) return { ok: false, reason: 'Missing .serp-timeline' };

        const ids = ['S1','S2','S3','S4','S5','S6','S7','S8','GOAL'];
        const rects = {};
        const circleRects = {};
        const bodyRects = {};
        const headRects = {};

        for (const id of ids) {
            const el = container.querySelector(`[data-stage-id="${id}"]`);
            if (!el) return { ok: false, reason: `Missing stage ${id}` };
            rects[id] = el.getBoundingClientRect();
            const c = el.querySelector('.serp-circle');
            const b = el.querySelector('.serp-body');
            const h = el.querySelector('.serp-node-head');
            if (c) circleRects[id] = c.getBoundingClientRect();
            if (b) bodyRects[id] = b.getBoundingClientRect();
            if (h) headRects[id] = h.getBoundingClientRect();
        }

        if (!isDesktop) {
            for (let i = 0; i < ids.length - 1; i++) {
                const a = rects[ids[i]];
                const b = rects[ids[i + 1]];
                if (a.top >= b.top) {
                    return { ok: false, reason: `Mobile chronological order broken at ${ids[i]} (${a.top}) >= ${ids[i+1]} (${b.top})` };
                }
            }
            return { ok: true, reason: 'Mobile vertical order S1..S8->GOAL strictly top-to-bottom' };
        }

        // Desktop LTR/RTL row ordering
        if (!(circleRects.S1.left < circleRects.S2.left && circleRects.S2.left < circleRects.S3.left)) {
            return { ok: false, reason: 'Row 1 LTR order broken' };
        }
        if (!(circleRects.S6.left < circleRects.S5.left && circleRects.S5.left < circleRects.S4.left)) {
            return { ok: false, reason: 'Row 2 RTL order broken' };
        }
        if (!(circleRects.S7.left < circleRects.S8.left && circleRects.S8.left < rects.GOAL.left)) {
            return { ok: false, reason: 'Row 3 LTR order broken' };
        }

        // Horizontal alignment of circles within each row
        const row1Tops = [circleRects.S1.top, circleRects.S2.top, circleRects.S3.top];
        const row2Tops = [circleRects.S4.top, circleRects.S5.top, circleRects.S6.top];
        const row3Tops = [circleRects.S7.top, circleRects.S8.top];
        if (Math.max(...row1Tops) - Math.min(...row1Tops) > 2) return { ok: false, reason: `Row 1 circles misaligned: ${row1Tops}` };
        if (Math.max(...row2Tops) - Math.min(...row2Tops) > 2) return { ok: false, reason: `Row 2 circles misaligned: ${row2Tops}` };
        if (Math.max(...row3Tops) - Math.min(...row3Tops) > 2) return { ok: false, reason: `Row 3 circles misaligned: ${row3Tops}` };

        // Pin clearance check above S6 and below Row 1
        const pin = container.querySelector('[data-stage-id="S6"] .here-pin');
        if (!pin) return { ok: false, reason: 'Missing .here-pin on S6' };
        const pinRect = pin.getBoundingClientRect();
        const row1MaxBottom = Math.max(rects.S1.bottom, rects.S2.bottom, rects.S3.bottom);
        if (pinRect.bottom > circleRects.S6.top + 1) {
            return { ok: false, reason: `Pin overlaps circle S6: pin.bottom=${pinRect.bottom} > c6.top=${circleRects.S6.top}` };
        }
        if (pinRect.top < row1MaxBottom - 1) {
            return { ok: false, reason: `Pin overlaps Row 1: pin.top=${pinRect.top} < row1MaxBottom=${row1MaxBottom}` };
        }

        // Body text must lie strictly below node-head rail (zero line through text)
        for (const id of ['S1','S2','S3','S4','S5','S6','S7','S8']) {
            if (bodyRects[id].top < headRects[id].bottom - 1) {
                return { ok: false, reason: `Body text intersects rail track on ${id}: body.top=${bodyRects[id].top} < head.bottom=${headRects[id].bottom}` };
            }
        }

        // U-turn gutters must not overlap any node box
        const turnR = container.querySelector('.serp-turn-right')?.getBoundingClientRect();
        const turnL = container.querySelector('.serp-turn-left')?.getBoundingClientRect();
        if (turnR && turnR.left < Math.max(rects.S3.right, rects.S4.right) - 2) {
            return { ok: false, reason: `Right U-turn overlaps Col 3: turnR.left=${turnR.left}` };
        }
        if (turnL && turnL.right > Math.min(rects.S6.left, rects.S7.left) + 2) {
            return { ok: false, reason: `Left U-turn overlaps Col 1: turnL.right=${turnL.right}` };
        }

        // Goal box opaque background and Row 3 dashed rail must stop before Goal box
        const goalBox = container.querySelector('.serp-goal');
        const goalBg = getComputedStyle(goalBox).backgroundColor;
        const m = goalBg.match(/rgba?\\([^)]+\\)/);
        if (!m || (goalBg.startsWith('rgba') && goalBg.endsWith(', 0)'))) {
            return { ok: false, reason: `Goal box background not opaque: ${goalBg}` };
        }
        const rail3 = container.querySelector('.serp-rail-dashed-r3')?.getBoundingClientRect();
        const goalRect = goalBox.getBoundingClientRect();
        if (rail3 && rail3.right > goalRect.left + 2) {
            return { ok: false, reason: `Row 3 rail container crosses into Goal box: rail3.right=${rail3.right} > goal.left=${goalRect.left}` };
        }

        return { ok: true, reason: 'Desktop LTR/RTL rows, circle alignment, pin clearance, non-overlapping rails, and opaque GOAL verified' };
    }""", is_desktop)
    return bool(info.get("ok")), str(info.get("reason"))


def check_header_integrity(page, viewport_name: str) -> tuple[bool, str]:
    res = page.evaluate("""() => {
        const hdr = document.querySelector('.site-header');
        if (!hdr) return { ok: false, reason: 'Missing .site-header' };
        const hdrRect = hdr.getBoundingClientRect();
        const vw = window.innerWidth;
        const items = Array.from(hdr.querySelectorAll('a, button')).filter(el => {
            const st = getComputedStyle(el);
            return st.display !== 'none' && st.visibility !== 'hidden' && el.getBoundingClientRect().width > 0;
        });
        for (const el of items) {
            const r = el.getBoundingClientRect();
            if (r.right > vw + 1 || r.left < -1) {
                return { ok: false, reason: `Clipped header control "${el.innerText.trim()}" (left=${r.left}, right=${r.right}, vw=${vw})` };
            }
            if (el.scrollWidth > el.clientWidth + 2) {
                return { ok: false, reason: `Truncated header text "${el.innerText.trim()}" (scrollW=${el.scrollWidth} > clientW=${el.clientWidth})` };
            }
        }
        if (hdrRect.height > 90) {
            return { ok: false, reason: `Header wrapped too tall: ${hdrRect.height}px` };
        }
        return { ok: true, reason: `Header clean (${items.length} visible controls, h=${Math.round(hdrRect.height)}px)` };
    }""")
    return bool(res.get("ok")), f"{viewport_name}: {res.get('reason')}"


def run_tests() -> int:
    os.makedirs(ARTIFACT_DIR, exist_ok=True)
    if not os.path.isdir(os.path.join(PORTAL_DIR, "dist")):
        raise RuntimeError("Missing portal/dist — run `npm run build` before E2E tests.")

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
        launch_kwargs, browser_desc = resolve_launch_kwargs()
        print(f"[INFO] Launching Chromium browser: {browser_desc}")

        with sync_playwright() as p:
            browser = p.chromium.launch(**launch_kwargs)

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
            # 1. DESKTOP VIEWPORT (1440x900) - CALM LIGHT MODE DEFAULT + E2E
            # ------------------------------------------------------------------
            ctx_desktop = browser.new_context(viewport={"width": 1440, "height": 900})
            page = ctx_desktop.new_page()
            attach_listeners(page)

            public_items = load_public_items()
            approved_codes = [it["code"] for it in public_items if is_approved(it)]

            # TC-W01: Overview (D-028, D-029): brief first, then approved issues, 5 topics, search, and the aggregate figures kept in a disclosure
            page.goto(f"{BASE_URL}/#/tong-quan", wait_until="networkidle")
            page.wait_for_selector('[data-testid="hero-heading"]', timeout=10000)
            default_theme_attr = page.evaluate("document.documentElement.getAttribute('data-theme')")
            brand_badge_cnt = page.locator("header .brand .brand-mark").count()
            hero_heading_vis = page.locator('[data-testid="hero-heading"]').is_visible()
            search_vis = page.locator(".rx-search-input").is_visible()
            cta_actions = page.locator("main .btn-primary").count() == 1
            featured = page.locator('[data-testid="featured-issues"] [data-issue-open]').evaluate_all(
                "els => els.map(e => e.dataset.issueOpen)"
            )
            topic_cnt = page.locator('[data-testid="topic-list"] li').count()
            ledger = page.locator('[data-testid="home-ledger"]')
            ledger_closed = ledger.get_attribute("open") is None
            # D-029: the overview (situation, balances, three columns, current step) precedes the issue list.
            brief_ok = page.evaluate("""() => {
                const top = (id) => document.querySelector(`[data-testid="${id}"]`)?.getBoundingClientRect().top ?? NaN;
                const order = ['overview-brief', 'overview-points', 'featured-issues'].map(top);
                const columns = [...document.querySelectorAll('[data-testid="overview-points"] section')];
                return document.querySelector('h1').textContent.trim() === 'Tổng quan'
                    && order[0] < order[1] && order[1] < order[2]
                    && columns.length === 3 && columns.every((c) => c.querySelectorAll('li').length > 0)
                    && document.querySelectorAll('[data-testid="overview-funds"] li').length === 2
                    && document.querySelectorAll('[data-testid="overview-steps"] [aria-current="step"]').length === 1;
            }""")
            ledger.locator("summary").click()
            hero_text = ledger.inner_text()
            index_cnt = page.locator(".index-list .index-row").count()

            tier_titles = []
            tier_btns = page.locator(".stakeholder-tab")
            for idx in range(tier_btns.count()):
                tier_btns.nth(idx).click()
                tier_titles.append(page.locator(".stakeholder-title").inner_text().strip())
            tier_btns.nth(0).click()

            # Capture Light-mode baseline styles before toggling theme
            light_styles = page.evaluate("""() => {
                const bodySt = getComputedStyle(document.body);
                const ctaEl = document.querySelector('main .btn-primary');
                const ctaSt = getComputedStyle(ctaEl);
                const dirEl = document.querySelector('.rx-card');
                const dirShadow = dirEl ? getComputedStyle(dirEl).boxShadow : '';
                return {
                    bodyBg: bodySt.backgroundColor,
                    bodyImage: bodySt.backgroundImage,
                    ctaBg: ctaSt.backgroundColor,
                    ctaImage: ctaSt.backgroundImage,
                    dirShadow,
                };
            }""")

            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(80)
            page.screenshot(path=os.path.join(ARTIFACT_DIR, "desktop_light_overview.png"), full_page=True)
            all_tab_texts.append(page.locator("body").inner_text())

            w01_ok = (
                default_theme_attr == "light"
                and brand_badge_cnt == 0
                and hero_heading_vis
                and "57,58 tỷ" in hero_text
                and "22/11/2026" in hero_text
                and "PHẢI MINH BẠCH" not in hero_text
                and search_vis
                and cta_actions
                and len(featured) == min(6, len(approved_codes))
                and brief_ok
                and set(featured) <= set(approved_codes)
                and topic_cnt == 5
                and ledger_closed
                and index_cnt == 4
                and len(set(tier_titles)) == 3
            )
            record_case(
                results,
                "TC-W01",
                w01_ok,
                f"Overview Platinum-Emerald default ({default_theme_attr}), brandBadges={brand_badge_cnt}, search={search_vis}, featured={featured} (approved only), topics={topic_cnt}, index={index_cnt}, 3 stakeholder views distinct",
            )

            # TC-W02: Interactive Household Calculator
            calc = page.locator(".calc-panel")
            before_calc = calc.locator(".calc-results").inner_text()
            calc.get_by_role("button", name="142.2 m²").click()
            after_area = calc.locator(".calc-results").inner_text()
            calc.locator('[data-testid="calc-more"] summary').click()
            calc.locator("select.input-ctrl").select_option("21500")
            after_rate = calc.locator(".calc-results").inner_text()
            w02_ok = (
                before_calc != after_area
                and after_area != after_rate
                and "NaN" not in after_rate
                and "36.7" in after_rate
                and "Phí quản lý trong 3 năm" in after_rate
                and "Góp quỹ" not in after_rate
            )
            record_case(
                results,
                "TC-W02",
                w02_ok,
                "Calculator dynamically updated across 142.2 m² preset & 21.500 đ rate with 0 NaN",
            )

            # TC-W03: Reports index (#/bao-cao) lists approved quick reads; topic report keeps the 5-page Lightbox
            page.locator('header nav a[href="#/bao-cao"]').click()
            page.wait_for_selector("#sec-reports", timeout=10000)
            index_cards = page.locator("#sec-reports .rx-list [data-issue-open]").count()
            topic_chips = page.locator("#sec-reports [data-topic-id]").count()
            modes = page.locator("#sec-reports .rx-modes button")
            modes_ok = modes.count() == 2 and modes.first.get_attribute("aria-pressed") == "true"
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(80)
            page.screenshot(path=os.path.join(ARTIFACT_DIR, "desktop_light_reports.png"), full_page=True)
            all_tab_texts.append(page.locator("body").inner_text())

            page.locator("#sec-reports [data-topic-id='R1']").click()
            r1_ok = page.locator("#sec-reports .rx-list [data-issue-open]").count() == sum(
                1 for it in public_items if is_approved(it) and it["rightId"] == "R1"
            )
            page.locator('[data-testid="open-topic-report"]').click()
            page.wait_for_selector("#sec-report-detail", timeout=8000)

            # Open Lightbox on R1
            page.locator("#sec-report-detail .strip-card-btn").first.click()
            lightbox = page.locator("[data-testid='card-lightbox']")
            lightbox.wait_for(state="visible", timeout=5000)

            # Capture card-face Porcelain gradient & 7-layer shadow for TC-G06
            light_styles.update(page.evaluate("""() => {
                const el = document.querySelector("[data-testid='card-lightbox'] .card-face");
                if (!el) return {};
                const st = getComputedStyle(el);
                return { cardBg: st.backgroundColor, cardImage: st.backgroundImage, cardShadow: st.boxShadow };
            }"""))
            story_segs = lightbox.locator(".lightbox-story-bar .story-seg").count()
            story_filled_1 = lightbox.locator(".lightbox-story-bar .story-seg.filled").count()
            counter_1 = lightbox.locator("[data-testid='lightbox-counter']").inner_text().strip()
            page.screenshot(path=os.path.join(ARTIFACT_DIR, "desktop_light_lightbox.png"))
            lightbox.locator("button[aria-label='Thẻ tiếp theo']").click()
            counter_2 = lightbox.locator("[data-testid='lightbox-counter']").inner_text().strip()
            lightbox.locator(".lightbox-dot").nth(4).click()
            counter_5 = lightbox.locator("[data-testid='lightbox-counter']").inner_text().strip()
            story_filled_5 = lightbox.locator(".lightbox-story-bar .story-seg.filled").count()
            page.keyboard.press("Escape")
            lightbox.wait_for(state="hidden", timeout=5000)

            w03_ok = (
                index_cards == len(approved_codes)
                and topic_chips == 5
                and modes_ok
                and r1_ok
                and story_segs == 5
                and story_filled_1 == 1
                and story_filled_5 == 5
                and counter_1 == "1 / 5"
                and counter_2 == "2 / 5"
                and counter_5 == "5 / 5"
            )
            record_case(
                results,
                "TC-W03",
                w03_ok,
                f"Reports index: {index_cards} approved quick reads, {topic_chips} topics, 2 modes={modes_ok}, {story_segs}-seg story bar ({story_filled_1}->{story_filled_5}), Lightbox {counter_1} -> {counter_2} -> {counter_5} & closed on Esc",
            )

            # TC-W04: Full Report Detail (#/bao-cao/R1)
            page.wait_for_selector("#sec-report-detail", timeout=8000)
            strip_cnt = page.locator("#sec-report-detail .strip-card-btn").count()
            compare_cnt = page.locator("#sec-report-detail .compare-col").count()
            page.locator("#sec-report-detail .row-expand-btn").first.click()
            dossier_cnt = page.locator("#sec-report-detail .dossier-box").count()
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(80)
            page.screenshot(path=os.path.join(ARTIFACT_DIR, "desktop_light_report_r1.png"), full_page=True)
            all_tab_texts.append(page.locator("body").inner_text())

            w04_ok = strip_cnt == 5 and compare_cnt == 2 and dossier_cnt == 4
            record_case(
                results,
                "TC-W04",
                w04_ok,
                f"Full Report R1: {strip_cnt} quick-view cards, {compare_cnt}-col evidence comparison, 4-part inline dossier expanded",
            )

            # TC-W05: Serpentine Roadmap (#/lo-trinh), 75% Goal-Gradient Progress & 6 Petition Tracker
            page.locator('header nav a[href="#/lo-trinh"]').click()
            page.wait_for_selector("#sec-roadmap", timeout=10000)
            roadmap_prog = page.locator("#sec-roadmap [data-testid='roadmap-progress']")
            prog_vis = roadmap_prog.is_visible()
            prog_txt = roadmap_prog.inner_text() if prog_vis else ""
            legend_cnt = page.locator("#sec-roadmap .roadmap-legend .legend-item").count()
            stage_cnt = page.locator("#sec-roadmap [data-stage-id^='S']").count()
            goal_cnt = page.locator("#sec-roadmap [data-stage-id='GOAL']").count()
            s6_pin = page.locator("#sec-roadmap [data-stage-id='S6'] .here-pin")
            pin_text = s6_pin.inner_text() if s6_pin.count() else ""
            tracker_cnt = page.locator("#sec-roadmap .tracker-card").count()
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(80)
            page.screenshot(path=os.path.join(ARTIFACT_DIR, "desktop_light_roadmap.png"), full_page=True)
            all_tab_texts.append(page.locator("body").inner_text())

            geom_1440_ok, geom_1440_msg = check_serpentine_geometry(page, is_desktop=True)

            w05_ok = (
                prog_vis
                and "75%" in prog_txt
                and legend_cnt == 3
                and stage_cnt == 8
                and goal_cnt == 1
                and s6_pin.count() == 1
                and "chúng ta đang ở đây" in pin_text.lower()
                and tracker_cnt == 6
            )
            record_case(
                results,
                "TC-W05",
                w05_ok,
                f"Roadmap: 75%GoalGradient={prog_vis}, legend={legend_cnt}, stages={stage_cnt}+goal={goal_cnt}, pin_on_S6={s6_pin.count()==1}, tracker={tracker_cnt}",
            )

            # TC-W06: Deep-Linking (S6 -> Actions, S2 -> Report R2, Don_02 -> Verifier 93 rows)
            page.locator("#sec-roadmap [data-stage-id='S6'] button.serp-pill").first.click()
            page.wait_for_selector("#sec-actions", timeout=8000)
            hash_actions = page.evaluate("window.location.hash")

            page.locator('header nav a[href="#/lo-trinh"]').click()
            page.wait_for_selector("#sec-roadmap", timeout=8000)
            page.locator("#sec-roadmap [data-stage-id='S2'] button.serp-pill").first.click()
            page.wait_for_selector("#sec-report-detail", timeout=8000)
            hash_r2 = page.evaluate("window.location.hash")

            page.locator('header nav a[href="#/lo-trinh"]').click()
            page.wait_for_selector("#sec-roadmap", timeout=8000)
            page.locator("#sec-roadmap [data-petition-id='Don_02_SXD'] button").click()
            page.wait_for_selector("#sec-verify", timeout=8000)
            hash_verify = page.evaluate("window.location.hash")
            don02_pressed = page.locator("#sec-verify [data-petition-chip='Don_02_SXD']").get_attribute("aria-pressed")
            don02_ctx_vis = page.locator("#sec-verify [data-testid='channel-context']").is_visible()
            don02_row_cnt = page.locator("#sec-verify table tbody tr").count()
            verify_text = page.locator("#sec-verify").inner_text()

            w06_ok = (
                hash_actions == "#/hanh-dong"
                and hash_r2 == "#/bao-cao/R2"
                and hash_verify == "#/kiem-chung"
                and don02_pressed == "true"
                and don02_ctx_vis
                and don02_row_cnt == 93
                and "93" in verify_text
            )
            record_case(
                results,
                "TC-W06",
                w06_ok,
                f"Deep-links: S6->'{hash_actions}', S2->'{hash_r2}', Don_02->'{hash_verify}' (pressed={don02_pressed}, ctx={don02_ctx_vis}, rows={don02_row_cnt})",
            )

            # TC-W07: Actions Checklist Persistence, Fitts >=44px, Von Restorff A2 CTA, Peak-End 5/5 & HNNCC Simulator
            page.locator('header nav a[href="#/hanh-dong"]').click()
            page.wait_for_selector("#action-A1", timeout=8000)
            a1_hit = page.locator("#action-A1 .check-box-hit")
            hit_box = a1_hit.bounding_box()
            fitts_hit_ok = bool(hit_box and hit_box["width"] >= 44 and hit_box["height"] >= 44)
            prim_cnt = page.locator("#sec-actions .action-list .action-cta.btn-primary").count()
            a2_prim = page.locator("#action-A2 .action-cta.btn-primary").count() == 1
            von_restorff_ok = (prim_cnt == 1 and a2_prim)

            a1_hit.click()
            page.locator("#action-A2 .check-box-hit").click()
            badge_before = page.locator("#sec-actions .progress-card .badge-teal").first.inner_text().strip()
            page.reload(wait_until="networkidle")
            page.wait_for_selector("#sec-actions", timeout=8000)
            badge_after = page.locator("#sec-actions .progress-card .badge-teal").first.inner_text().strip()

            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(80)
            page.screenshot(path=os.path.join(ARTIFACT_DIR, "desktop_light_actions.png"), full_page=True)
            all_tab_texts.append(page.locator("body").inner_text())

            # Test Peak-End appreciation banner when all 5 actions are marked done, then restore A3..A5
            for aid in ("A3", "A4", "A5"):
                page.locator(f"#action-{aid} .check-box-hit").click()
            peak_end_vis = page.locator("#sec-actions [data-testid='actions-peak-end']").is_visible()
            for aid in ("A3", "A4", "A5"):
                page.locator(f"#action-{aid} .check-box-hit").click()

            page.locator("#action-A5 button.action-cta").click()
            modal = page.locator(".modal-box")
            modal.wait_for(state="visible", timeout=5000)
            modal.locator("select.input-ctrl").select_option("REP_C")
            cap_warn = modal.locator('[data-testid="proxy-cap-warning"]').inner_text()
            modal.get_by_role("button", name="Tôi trực tiếp đi họp").click()
            vote_yes = modal.inner_text()
            modal.get_by_role("button", name="Không đồng ý").click()
            vote_no = modal.inner_text()
            modal.locator("button[aria-label='Close']").click()

            w07_ok = (
                fitts_hit_ok
                and von_restorff_ok
                and badge_before.startswith("2 / 5")
                and badge_after.startswith("2 / 5")
                and peak_end_vis
                and "(3/3)" in cap_warn
                and "247 / 750" in vote_yes
                and "246 / 750" in vote_no
            )
            record_case(
                results,
                "TC-W07",
                w07_ok,
                f"Actions: fitts>=44={fitts_hit_ok}, vonRestorff={von_restorff_ok}, persisted '{badge_after}', peakEnd5/5={peak_end_vis}, HNNCC cap & tally verified",
            )

            # TC-W08: Verification Hub (#/kiem-chung) - Hick filter simplicity, channel chips, search & SHA-256 banner
            page.locator('header nav a[href="#/kiem-chung"]').click()
            page.wait_for_selector("#sec-verify", timeout=8000)
            outer_details_cnt = page.locator("#sec-verify > details").count()
            filter_selects_cnt = page.locator("#sec-verify .filter-bar select").count()
            adv_hidden_init = page.locator("#sec-verify .adv-filters-panel").count() == 0
            chip_cnt = page.locator("#sec-verify .channel-chip").count()
            page.locator("#sec-verify [data-petition-chip='Don_01_Phuong']").click()
            ctx_banner_vis = page.locator("#sec-verify [data-testid='channel-context']").is_visible()
            page.locator("#sec-verify .channel-chip").first.click()

            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(80)
            page.screenshot(path=os.path.join(ARTIFACT_DIR, "desktop_light_verify.png"), full_page=True)

            search_input = page.locator("#sec-verify .filter-bar input").first
            search_input.fill("NH04A")
            filtered_text = page.locator("#sec-verify table tbody").inner_text()
            page.locator("#sec-verify .row-expand-btn").first.click()
            verify_dossier_cnt = page.locator("#sec-verify .dossier-box").count()
            search_input.fill("")
            full_verify_text = page.locator("#sec-verify").inner_text()
            all_tab_texts.append(full_verify_text)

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
                sha_banner_vis = page.locator("#sec-verify [data-testid='sha-trust-banner']").is_visible()
            finally:
                if os.path.exists(tmp_pdf):
                    os.unlink(tmp_pdf)

            w08_ok = (
                outer_details_cnt == 0
                and filter_selects_cnt == 0
                and adv_hidden_init
                and chip_cnt == 8
                and ctx_banner_vis
                and "NH04A" in filtered_text
                and verify_dossier_cnt == 4
                and "133" in full_verify_text
                and sha_found
                and sha_banner_vis
            )
            record_case(
                results,
                "TC-W08",
                w08_ok,
                f"Verify Hub: 0 outer details, 0 dup selects, advHidden={adv_hidden_init}, {chip_cnt} chips, NH04A dossier=4 boxes, WebCrypto SHA-256 banner={sha_banner_vis} ({expected_sha[:12]}...)",
            )
            # TC-W11: Dual Self-Hosted Fonts (Lora + Be Vietnam Pro) & Rich-Text Hygiene
            page.goto(f"{BASE_URL}/#/bao-cao/R4", wait_until="networkidle")
            page.wait_for_selector("#sec-report-detail .report-callout-teal", timeout=8000)
            w11_fonts = page.evaluate("""async () => {
                await document.fonts.ready;
                const loaded = Array.from(document.fonts)
                    .filter(f => f.status === 'loaded')
                    .map(f => f.family.replace(/["']/g, ''));
                const brandFont = getComputedStyle(document.querySelector('.brand')).fontFamily;
                const bodyFont = getComputedStyle(document.body).fontFamily;
                return { loaded, brandFont, bodyFont };
            }""")
            r4_callout = page.locator("#sec-report-detail .report-callout-teal").inner_text()

            page.locator('header nav a[href="#/hanh-dong"]').click()
            page.wait_for_selector("#sec-actions", timeout=8000)
            faq_cards = page.locator("#sec-actions details.details-card")
            for idx in range(faq_cards.count()):
                card = faq_cards.nth(idx)
                if card.get_attribute("open") is None:
                    card.locator("summary").click()
            actions_full_text = page.locator("#sec-actions").inner_text()
            all_tab_texts.append(actions_full_text)

            w11_fonts_ok = (
                any("be vietnam pro" in f.lower() for f in w11_fonts["loaded"])
                and any("lora" in f.lower() for f in w11_fonts["loaded"])
                and "lora" in w11_fonts["brandFont"].lower()
                and "be vietnam pro" in w11_fonts["bodyFont"].lower()
                and "georgia" not in w11_fonts["brandFont"].lower()
                and "georgia" not in w11_fonts["bodyFont"].lower()
            )
            w11_richtext_ok = (
                "**" not in r4_callout
                and "*(1)*" not in r4_callout
                and "**" not in actions_full_text
                and "*(i)*" not in actions_full_text
                and "[HN09](#hn09)" not in actions_full_text
            )
            w11_ok = w11_fonts_ok and w11_richtext_ok
            record_case(
                results,
                "TC-W11",
                w11_ok,
                f"Typography & RichText: Lora+BeVietnamPro={w11_fonts_ok}, 0 raw markdown leaks={w11_richtext_ok}",
            )

            # TC-W12: 4-Part Dossier, [HN09] Cross-Ref, Channel Chips, Role Pills & 4-PDF Manifest
            page.locator('header nav a[href="#/kiem-chung"]').click()
            page.wait_for_selector("#sec-verify .filter-bar input", timeout=8000)
            v_search = page.locator("#sec-verify .filter-bar input").first
            v_search.fill("HN02")
            page.locator("#sec-verify .inline-code-link", has_text="HN09").first.click()
            dossier = page.locator("#sec-verify .dossier-panel")
            dossier.wait_for(state="visible", timeout=5000)
            quadrant_ok = all(
                dossier.locator(f".{cls}").count() == 1
                for cls in ["dossier-teal", "dossier-bronze", "dossier-navy", "dossier-slate"]
            )
            hn09_expanded = "HN09" in page.locator("#sec-verify tr.issue-row.expanded").inner_text()

            v_search.fill("")
            page.locator("#sec-verify [data-petition-chip='Don_01_Phuong']").click()
            page.locator("#sec-verify .role-pills").wait_for(state="visible", timeout=5000)
            page.locator("#sec-verify .role-pills button.role-pill", has_text="Nội dung kiến nghị chính").click()
            don1_role1_cnt = page.locator("#sec-verify table tbody tr.issue-row").count()

            page.locator("#sec-verify [data-petition-chip='INTERNAL']").click()
            internal_cnt = page.locator("#sec-verify table tbody tr.issue-row").count()
            pdf_manifest_cnt = page.locator("#sec-verify .doc-manifest .doc-row").count()

            page.locator("#sec-verify button", has_text="Xóa lọc").first.click()
            reset_cnt = page.locator("#sec-verify table tbody tr.issue-row").count()

            w12_ok = (
                quadrant_ok
                and hn09_expanded
                and don1_role1_cnt == 11
                and internal_cnt == 20
                and pdf_manifest_cnt == 4
                and reset_cnt == 133
            )
            record_case(
                results,
                "TC-W12",
                w12_ok,
                f"4-Part Dossier={quadrant_ok}, [HN09] jump={hn09_expanded}, Don01_R1={don1_role1_cnt}, Internal={internal_cnt}, PDFs={pdf_manifest_cnt}, Reset={reset_cnt}",
            )

            # TC-W13: Modal Escape/Scroll Lock, A4 Consent Sheet DOM & Zalo 4:5 PNG Export
            page.locator('header nav a[href="#/hanh-dong"]').click()
            page.wait_for_selector("#action-A2", timeout=8000)
            page.locator("#action-A2 button.action-cta").click()
            a2_modal = page.locator(".modal-box")
            a2_modal.wait_for(state="visible", timeout=5000)
            overflow_locked = page.evaluate("document.body.style.overflow")
            page.keyboard.press("Escape")
            a2_modal.wait_for(state="hidden", timeout=5000)
            overflow_restored = page.evaluate("document.body.style.overflow")

            consent_rows = page.locator(".print-consent-sheet .print-sign-table tbody tr").count()
            consent_privacy_text = page.evaluate(
                "document.querySelector('[data-testid=\"consent-privacy-note\"]')?.textContent || ''"
            )

            # Verify all 10 Zalo 4:5 PNG cards (R1..R5 x VI/EN)
            zalo_checked = 0
            zalo_failures = []
            keep_zalo_names = {"TheVista_R1_vi.png", "TheVista_R1_en.png", "TheVista_R2_vi.png"}
            issue_groups_path = os.path.join(PORTAL_DIR, "public", "data", "issue-groups.json")
            with open(issue_groups_path, "r", encoding="utf-8") as igf:
                ig_data = json.load(igf)
            rights_by_id = {g["id"]: g for g in ig_data.get("groups", [])}

            for z_lang in ("vi", "en"):
                page.locator(f"header .lang-seg-btn[data-lang='{z_lang}']").click()
                page.wait_for_function("l => document.documentElement.lang === l", arg=z_lang, timeout=5000)
                for rid in ("R1", "R2", "R3", "R4", "R5"):
                    page.goto(f"{BASE_URL}/#/bao-cao/{rid}", wait_until="networkidle")
                    page.wait_for_selector("#sec-report-detail .report-header", timeout=8000)
                    hdr_text = page.locator("#sec-report-detail .report-header").inner_text()
                    card_obj = rights_by_id.get(rid, {})
                    card_check_blob = " ".join(
                        str(card_obj.get(k, "") or "")
                        for k in (
                            "titleVi", "titleEn", "zaloHighlightVi", "zaloHighlightEn",
                            "summaryVi", "summaryEn", "calloutVi", "calloutEn",
                            "impactVi", "impactEn"
                        )
                    ) + " " + json.dumps(card_obj.get("zaloCard") or {}, ensure_ascii=False) + " " + hdr_text
                    for leak in ("CQ01", "CQ06", "D146", "Vai trò", "Định tuyến"):
                        if leak.lower() in card_check_blob.lower():
                            zalo_failures.append(f"{rid}_{z_lang}:leak={leak}")

                    page.evaluate("window.__vistaZaloCardRenderMeta = null")
                    with page.expect_download(timeout=8000) as dl_info:
                        page.locator("#sec-report-detail button", has_text="Zalo").first.click()
                    dl = dl_info.value
                    expected_fn = f"TheVista_{rid}_{z_lang}.png"
                    if dl.suggested_filename != expected_fn:
                        zalo_failures.append(f"{rid}_{z_lang}:filename={dl.suggested_filename}")
                    save_target = (
                        os.path.join(ARTIFACT_DIR, expected_fn)
                        if expected_fn in keep_zalo_names
                        else os.path.join(tempfile.gettempdir(), f"e2e_{expected_fn}")
                    )
                    dl.save_as(save_target)
                    sz = os.path.getsize(save_target) if os.path.isfile(save_target) else 0
                    if sz <= 10000:
                        zalo_failures.append(f"{rid}_{z_lang}:size={sz}")
                    if expected_fn not in keep_zalo_names and os.path.isfile(save_target):
                        os.unlink(save_target)

                    rmeta = page.evaluate("window.__vistaZaloCardRenderMeta")
                    if (
                        not isinstance(rmeta, dict)
                        or rmeta.get("rightId") != rid
                        or rmeta.get("lang") != z_lang
                        or rmeta.get("truncated") is not False
                    ):
                        zalo_failures.append(f"{rid}_{z_lang}:meta={rmeta}")
                    zalo_checked += 1

            page.locator("header .lang-seg-btn[data-lang='vi']").click()
            page.wait_for_function("l => document.documentElement.lang === l", arg="vi", timeout=5000)

            w13_ok = (
                overflow_locked == "hidden"
                and overflow_restored != "hidden"
                and consent_rows == 10
                and "CCCD" in consent_privacy_text
                and zalo_checked == 10
                and len(zalo_failures) == 0
            )
            record_case(
                results,
                "TC-W13",
                w13_ok,
                f"Modal Esc/scroll-lock ok, A4 rows={consent_rows}, Zalo 10/10 VI+EN checked (failures={zalo_failures})",
            )

            # TC-W09: Bilingual VI/EN & Light <-> Dark Mode Toggles + Dark Mode Captures
            page.locator('header nav a[href="#/lo-trinh"]').click()
            page.wait_for_selector(".here-pin", timeout=8000)
            en_btn = page.locator('header button[data-lang="en"]')
            vi_btn = page.locator('header button[data-lang="vi"]')
            theme_btn = page.locator('header button[aria-label="Toggle theme"]')

            en_btn.click()
            en_pin = page.locator("#sec-roadmap .here-pin").inner_text().lower()
            en_nav = page.locator("header nav").inner_text()
            vi_btn.click()
            vi_pin = page.locator("#sec-roadmap .here-pin").inner_text().lower()

            theme_btn.click()
            page.wait_for_timeout(300)
            dark_attr = page.evaluate("document.documentElement.getAttribute('data-theme')")
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(80)
            page.screenshot(path=os.path.join(ARTIFACT_DIR, "desktop_dark_roadmap.png"), full_page=True)

            page.locator('header nav a[href="#/tong-quan"]').click()
            page.wait_for_selector('[data-testid="hero-heading"]', timeout=8000)
            page.wait_for_timeout(200)
            dark_styles = page.evaluate("""() => {
                const bodyBg = getComputedStyle(document.body).backgroundColor;
                const ctaEl = document.querySelector('main .btn-primary');
                const ctaBg = ctaEl ? getComputedStyle(ctaEl).backgroundColor : '';
                return { bodyBg, ctaBg };
            }""")
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(80)
            page.screenshot(path=os.path.join(ARTIFACT_DIR, "desktop_dark_overview.png"), full_page=True)

            page.locator('header nav a[href="#/bao-cao"]').click()
            page.wait_for_selector("#sec-reports", timeout=8000)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(80)
            page.screenshot(path=os.path.join(ARTIFACT_DIR, "desktop_dark_reports.png"), full_page=True)

            theme_btn.click()
            page.wait_for_timeout(250)
            light_attr_back = page.evaluate("document.documentElement.getAttribute('data-theme')")

            w09_ok = (
                "we are here" in en_pin
                and "Issue Reports" in en_nav
                and "chúng ta đang ở đây" in vi_pin
                and dark_attr == "dark"
                and light_attr_back == "light"
            )
            record_case(
                results,
                "TC-W09",
                w09_ok,
                f"VI<->EN translated pin/nav cleanly; Theme toggled light -> {dark_attr} -> {light_attr_back}",
            )

            # ------------------------------------------------------------------
            # 2. GEOMETRY & OVERFLOW AUDITS ON 1440px AND 1280px
            # ------------------------------------------------------------------
            overflow_issues = []
            header_checks = []
            for route in ["#/tong-quan", "#/bao-cao", "#/bao-cao/R1", "#/lo-trinh", "#/hanh-dong", "#/kiem-chung"]:
                page.goto(f"{BASE_URL}/{route}", wait_until="networkidle")
                page.wait_for_timeout(120)
                dims = page.evaluate("({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })")
                if dims["sw"] > dims["iw"] + 1:
                    overflow_issues.append(f"1440:{route} {dims['sw']}>{dims['iw']}")
            h1440_ok, h1440_msg = check_header_integrity(page, "1440px")
            header_checks.append((h1440_ok, h1440_msg))

            # Switch to Laptop 1280x800
            page.set_viewport_size({"width": 1280, "height": 800})
            for route in ["#/tong-quan", "#/bao-cao", "#/lo-trinh", "#/hanh-dong", "#/kiem-chung"]:
                page.goto(f"{BASE_URL}/{route}", wait_until="networkidle")
                page.wait_for_timeout(120)
                dims = page.evaluate("({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })")
                if dims["sw"] > dims["iw"] + 1:
                    overflow_issues.append(f"1280:{route} {dims['sw']}>{dims['iw']}")
            h1280_ok, h1280_msg = check_header_integrity(page, "1280px")
            header_checks.append((h1280_ok, h1280_msg))

            page.goto(f"{BASE_URL}/#/lo-trinh", wait_until="networkidle")
            page.wait_for_selector(".serp-timeline", timeout=8000)
            geom_1280_ok, geom_1280_msg = check_serpentine_geometry(page, is_desktop=True)

            # TC-G04: Font & Runtime Check on desktop
            font_info = page.evaluate("""async () => {
                await document.fonts.ready;
                const loaded = Array.from(document.fonts).filter(f => f.status === 'loaded').map(f => f.family);
                const bodyFont = getComputedStyle(document.body).fontFamily;
                const headingEl = document.querySelector('.brand, h1');
                const headingFont = headingEl ? getComputedStyle(headingEl).fontFamily : '';
                return { loaded: Array.from(new Set(loaded)), bodyFont, headingFont };
            }""")
            ctx_desktop.close()

            # ------------------------------------------------------------------
            # 3. RESPONSIVE VIEWPORTS (320/360/390/430/768px, VI & EN)
            # ------------------------------------------------------------------
            bottom_bar_issues = []
            dossier_issues = []
            pilot_codes = ("PB02", "BT08", "NH04", "TH01", "TH03", "TH05")
            mob_bottom_bar_vis = False
            mob_320_bar_vis = False
            hmob_ok, hmob_msg = False, "not run"
            drawer_links, drawer_prefs = 0, 0
            geom_mob_ok, geom_mob_msg = False, "not run"

            def switch_vp_lang(vp_page, target_lang):
                cur = vp_page.evaluate("document.documentElement.lang")
                if cur == target_lang:
                    return
                seg = vp_page.locator(f"header .lang-seg-btn[data-lang='{target_lang}']")
                if seg.is_visible():
                    seg.click()
                else:
                    vp_page.locator(".mobile-menu-btn").click()
                    vp_page.wait_for_selector("#mobile-nav-drawer", timeout=5000)
                    vp_page.locator("#mobile-nav-drawer button.ctrl-pill").first.click()
                    vp_page.wait_for_function("l => document.documentElement.lang === l", arg=target_lang, timeout=5000)
                    if vp_page.locator("#mobile-nav-drawer").is_visible():
                        vp_page.locator(".mobile-menu-btn").click()
                        vp_page.wait_for_timeout(100)
                vp_page.wait_for_function("l => document.documentElement.lang === l", arg=target_lang, timeout=5000)

            for vw in (320, 360, 390, 430, 768):
                vh = 844 if vw < 768 else 1024
                ctx_vp = browser.new_context(viewport={"width": vw, "height": vh})
                mpage = ctx_vp.new_page()
                attach_listeners(mpage)

                for rlang in ("vi", "en"):
                    mpage.goto(f"{BASE_URL}/#/tong-quan", wait_until="networkidle")
                    mpage.wait_for_selector('[data-testid="hero-heading"]', timeout=8000)
                    switch_vp_lang(mpage, rlang)

                    for route in ["#/tong-quan", "#/bao-cao", "#/bao-cao/R1", "#/lo-trinh", "#/hanh-dong", "#/kiem-chung"]:
                        mpage.goto(f"{BASE_URL}/{route}", wait_until="networkidle")
                        mpage.wait_for_timeout(140)
                        dims = mpage.evaluate("({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })")
                        if dims["sw"] > dims["iw"] + 1:
                            overflow_issues.append(f"{vw}:{rlang}:{route} {dims['sw']}>{dims['iw']}")

                        bar_bad = mpage.evaluate("""() => {
                            const bar = document.querySelector('.mobile-bottom-bar');
                            if (!bar) return [];
                            const st = getComputedStyle(bar);
                            if (st.display === 'none' || st.visibility === 'hidden') return [];
                            const winW = window.innerWidth;
                            const probs = [];
                            for (const el of bar.querySelectorAll('button, a')) {
                                const r = el.getBoundingClientRect();
                                if (r.width <= 0 || r.height < 43 || r.right > winW + 1 || r.left < -1) {
                                    probs.push(`${el.innerText.trim()}[w=${Math.round(r.width)},h=${Math.round(r.height)},r=${Math.round(r.right)}/${winW}]`);
                                }
                            }
                            return probs;
                        }""")
                        if bar_bad:
                            bottom_bar_issues.append(f"{vw}:{rlang}:{route}:{bar_bad}")

                        if vw == 320 and rlang == "vi" and route == "#/hanh-dong":
                            mob_320_bar_vis = mpage.locator(".mobile-bottom-bar").is_visible()
                            mpage.screenshot(path=os.path.join(ARTIFACT_DIR, "mobile_320_vi_actions.png"), full_page=True)

                    if vw in (320, 390):
                        for pcode in pilot_codes:
                            mpage.goto(f"{BASE_URL}/#/kiem-chung", wait_until="networkidle")
                            mpage.wait_for_selector("#sec-verify .filter-bar input", timeout=8000)
                            mpage.locator("#sec-verify .filter-bar input").first.fill(pcode)
                            mpage.wait_for_timeout(120)
                            row_btn = mpage.locator("#sec-verify .row-expand-btn").first
                            row_btn.click()
                            mpage.wait_for_selector("#sec-verify .dossier-panel", timeout=5000)
                            mpage.wait_for_timeout(80)

                            row_text = mpage.locator("#sec-verify table tbody tr.issue-row").first.inner_text()
                            if "D146" in row_text or "Vai trò" in row_text or "Định tuyến" in row_text:
                                dossier_issues.append(f"{vw}:{rlang}:{pcode}:row_leak")
                            if rlang == "en" and pcode == "PB02":
                                low_row = row_text.lower()
                                if ("commercial" not in low_row and "2%" not in low_row) or "khối thương mại" in low_row:
                                    dossier_issues.append(f"{vw}:{rlang}:PB02:en_title_missing:{row_text[:60]}")

                            box_bad = mpage.evaluate("""() => {
                                const winW = window.innerWidth;
                                const probs = [];
                                for (const el of document.querySelectorAll('#sec-verify .dossier-panel, #sec-verify .dossier-box')) {
                                    const r = el.getBoundingClientRect();
                                    if (r.right > winW + 1 || r.left < -1) {
                                        probs.push(`rect(${Math.round(r.left)}..${Math.round(r.right)})>${winW}`);
                                    }
                                    if (el.scrollWidth > el.clientWidth + 2) {
                                        probs.push(`scrollW(${el.scrollWidth})>clientW(${el.clientWidth})`);
                                    }
                                }
                                return probs;
                            }""")
                            if box_bad:
                                dossier_issues.append(f"{vw}:{rlang}:{pcode}:{box_bad}")

                            if vw == 320 and rlang == "en" and pcode == "PB02":
                                mpage.screenshot(path=os.path.join(ARTIFACT_DIR, "mobile_320_en_dossier.png"), full_page=True)

                if vw == 390:
                    switch_vp_lang(mpage, "vi")
                    mpage.goto(f"{BASE_URL}/#/tong-quan", wait_until="networkidle")
                    mpage.wait_for_selector('[data-testid="hero-heading"]', timeout=8000)
                    hmob_ok, hmob_msg = check_header_integrity(mpage, "390px")
                    header_checks.append((hmob_ok, hmob_msg))
                    mob_bottom_bar_vis = mpage.locator(".mobile-bottom-bar").is_visible()
                    mpage.screenshot(path=os.path.join(ARTIFACT_DIR, "mobile_light_overview.png"), full_page=True)

                    mpage.locator(".mobile-menu-btn").click()
                    mpage.wait_for_selector("#mobile-nav-drawer", timeout=5000)
                    drawer_links = mpage.locator("#mobile-nav-drawer .mobile-drawer-link").count()
                    drawer_prefs = mpage.locator("#mobile-nav-drawer .ctrl-pill").count()
                    mpage.screenshot(path=os.path.join(ARTIFACT_DIR, "mobile_light_menu.png"))
                    mpage.locator("#mobile-nav-drawer a[href='#/bao-cao']").click()
                    mpage.wait_for_selector("#sec-reports", timeout=8000)
                    mpage.screenshot(path=os.path.join(ARTIFACT_DIR, "mobile_light_reports.png"), full_page=True)

                    mpage.goto(f"{BASE_URL}/#/lo-trinh", wait_until="networkidle")
                    mpage.wait_for_selector("#sec-roadmap", timeout=8000)
                    geom_mob_ok, geom_mob_msg = check_serpentine_geometry(mpage, is_desktop=False)
                    mpage.screenshot(path=os.path.join(ARTIFACT_DIR, "mobile_light_roadmap.png"), full_page=True)

                ctx_vp.close()

            # TC-W15: Quick-read journey on 1440/375 x light/dark x VI/EN
            journey_problems = []
            journey_runs = run_quick_read_journey(browser, attach_listeners, public_items, journey_problems, all_tab_texts)
            w15_ok = not journey_problems and journey_runs == 8 * min(6, len(approved_codes))
            record_case(
                results,
                "TC-W15",
                w15_ok,
                f"Quick-read journey: {journey_runs} runs, evidence in 2 clicks, Back/scroll/focus restored, problems={journey_problems}",
            )

            # TC-W16: Deep links open approved codes only; everything else falls back without echoing the code
            ctx_link = browser.new_context(viewport={"width": 375, "height": 812})
            lpage = ctx_link.new_page()
            attach_listeners(lpage)
            link_problems = []
            for code in approved_codes:
                lpage.goto("about:blank")
                lpage.goto(f"{BASE_URL}/#/bao-cao/{code}", wait_until="networkidle")
                if lpage.locator(f'[data-testid="issue-reader"][data-issue-code="{code}"]').count() != 1:
                    link_problems.append(f"{code} did not open")
                lpage.locator('[data-testid="issue-back"]').click()
                lpage.wait_for_selector('[data-testid="issue-index"]', timeout=5000)
            legacy_codes = [it["code"] for it in public_items if not is_approved(it)]
            closed_notices = set()
            for code in legacy_codes + ["ZZ99", "R9", "%3Cb%3E"]:
                lpage.goto("about:blank")
                lpage.goto(f"{BASE_URL}/#/bao-cao/{code}", wait_until="load")
                try:
                    lpage.wait_for_function("() => window.location.hash === '#/bao-cao'", timeout=5000)
                    lpage.wait_for_selector('[data-testid="link-closed"]', timeout=5000)
                    closed_notices.add(lpage.locator('[data-testid="link-closed"]').inner_text())
                except PlaywrightTimeoutError:
                    link_problems.append(f"{code} not closed")
                if code in legacy_codes and (lpage.locator('[data-testid="issue-reader"]').count() or code in lpage.title()):
                    link_problems.append(f"{code} leaked")
                if len(link_problems) >= 3:
                    break  # Already failed; do not wait out a timeout for every remaining code.
            w16_ok = not link_problems and len(closed_notices) == 1
            record_case(
                results,
                "TC-W16",
                w16_ok,
                f"Deep links: {len(approved_codes)} approved open, {len(legacy_codes)} unapproved + unknown closed with one generic notice, problems={link_problems}",
            )

            # TC-W17: Search with and without diacritics gives the same records in both modes
            search_problems = []
            lpage.goto(f"{BASE_URL}/#/tong-quan", wait_until="networkidle")
            home_input = lpage.locator(".rx-search-input")
            for accented, plain in (("tượng gấu", "tuong gau"), ("thang máy", "thang may"), ("kinh phí bảo trì", "kinh phi bao tri")):
                found = []
                for term in (accented, plain):
                    home_input.fill(term)
                    lpage.wait_for_timeout(120)
                    found.append((
                        lpage.locator('[data-testid="search-count"]').inner_text(),
                        lpage.locator("[data-result-code]").evaluate_all("els => els.map(e => e.dataset.resultCode)"),
                    ))
                if found[0] != found[1] or not found[0][1]:
                    search_problems.append(f"home:{plain}")
            home_input.fill("zzzz qqqq")
            if lpage.locator("[data-result-code]").count() != 0:
                search_problems.append("home:no-match")
            lpage.goto(f"{BASE_URL}/#/kiem-chung", wait_until="networkidle")
            deep_input = lpage.locator("#sec-verify .filter-bar input").first
            deep_counts = []
            for term in ("tượng gấu", "tuong gau"):
                deep_input.fill(term)
                lpage.wait_for_timeout(120)
                deep_counts.append(lpage.locator("#sec-verify tr.issue-row").count())
            if deep_counts[0] != deep_counts[1] or deep_counts[0] == 0:
                search_problems.append(f"deep:{deep_counts}")
            record_case(results, "TC-W17", not search_problems, f"Diacritic-free search equals accented search, deep={deep_counts}, problems={search_problems}")

            # TC-W18: Progress starts at 0% and follows real marks; the notice never covers or blocks controls on mobile
            lpage.goto(f"{BASE_URL}/#/hanh-dong", wait_until="networkidle")
            lpage.wait_for_selector("#action-A2", timeout=5000)
            bar_width = "document.querySelector('.progress-card .progress-fill').style.width"
            pct_start = lpage.evaluate(bar_width)
            progress_text = lpage.locator(".progress-card").inner_text()
            lpage.locator("#action-A2 .check-box-hit").click()
            pct_one = lpage.evaluate(bar_width)
            lpage.locator("#action-A2 .check-box-hit").click()
            pct_back = lpage.evaluate(bar_width)
            lpage.locator("#action-A3 button.action-cta").click()
            lpage.wait_for_selector(".modal-box", timeout=5000)
            lpage.locator(".modal-box button", has_text="Sao chép").first.click()
            lpage.wait_for_selector(".toast", timeout=2000)
            toast_passive = lpage.evaluate("getComputedStyle(document.querySelector('.toast')).pointerEvents") == "none"
            lpage.keyboard.press("Escape")
            lpage.evaluate("window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })")
            toast_there = lpage.locator(".toast").count() == 1
            covered = [
                btn.inner_text() for btn in lpage.locator("footer button, .mobile-bottom-bar button, .mobile-bottom-bar a").all()
                if btn.is_visible() and btn.evaluate(COVERED_JS)
            ]
            lpage.wait_for_selector(".toast", state="detached", timeout=3500)
            w18_ok = (pct_start, pct_one, pct_back) == ("0%", "20%", "0%") and "bước 0" not in progress_text and toast_passive and toast_there and not covered
            record_case(
                results,
                "TC-W18",
                w18_ok,
                f"Progress {pct_start}->{pct_one}->{pct_back}; toast passive={toast_passive}, measured while visible={toast_there}, covered controls={covered}",
            )
            ctx_link.close()

            # TC-W10: Rendered DOM Banned-Term, Zero-PII & Anti-Contamination Sweep (100% loaded dynamically from policy-rules.mjs)
            policy_rules = load_policy_rules_from_mjs()
            combined_dom_raw = "\n".join(all_tab_texts)
            combined_dom = combined_dom_raw.lower()
            for old_ex, new_ex in policy_rules["SCAN_EXEMPTIONS"]:
                combined_dom = combined_dom.replace(old_ex.lower(), new_ex.lower())

            dynamic_banned = list(
                dict.fromkeys(
                    policy_rules["FORBIDDEN_PHRASES"]
                    + policy_rules["GATE_FORBIDDEN_INTERNAL_LABELS"]
                    + ["kênh đơn", "khóa chống ủy quyền khống"]
                )
            )
            hits = [p for p in dynamic_banned if p in combined_dom]
            raw_bank_hits = any(
                bool(re.search(pat, combined_dom))
                for pat in policy_rules["BANK_ACCOUNT_PATTERNS"]
            )
            phong_toa_bad = bool(
                re.search(policy_rules["PHONG_TOA_DEMAND_ONLY_SOURCE"], combined_dom_raw, re.I)
            )
            pending_v3_dom_hits = [
                p for p in policy_rules["EDITORIAL_V3_BANNED_PHRASES"]
                if p not in ("kênh đơn", "khóa chống ủy quyền khống") and p in combined_dom
            ]
            w10_ok = len(hits) == 0 and not raw_bank_hits and not phong_toa_bad
            record_case(
                results,
                "TC-W10",
                w10_ok,
                f"Rendered DOM dynamic scan ({len(dynamic_banned)} rules from policy-rules.mjs): hits={hits}, raw_bank={raw_bank_hits}, phong_toa_bad={phong_toa_bad}, pendingG04Json={pending_v3_dom_hits}",
            )

            # Record TC-G01..TC-G04
            g01_ok = len(overflow_issues) == 0 and len(dossier_issues) == 0
            record_case(
                results,
                "TC-G01",
                g01_ok,
                f"Zero overflow & dossier clipping across 1440/1280/768/430/390/360/320 VI+EN (overflow={overflow_issues}, dossier={dossier_issues})",
            )

            g02_ok = (
                all(ok for ok, _ in header_checks)
                and len(bottom_bar_issues) == 0
                and mob_320_bar_vis
                and drawer_links == 5
                and drawer_prefs == 2
                and mob_bottom_bar_vis
            )
            record_case(
                results,
                "TC-G02",
                g02_ok,
                f"Header, drawer & bottom bar integrity across 320-1440px: {[msg for _, msg in header_checks]}, bottom_bar_320={mob_320_bar_vis}, bar_issues={bottom_bar_issues}, drawer={drawer_links} links/{drawer_prefs} prefs",
            )

            g03_ok = geom_1440_ok and geom_1280_ok and geom_mob_ok
            record_case(
                results,
                "TC-G03",
                g03_ok,
                f"Serpentine geometry: 1440=[{geom_1440_msg}]; 1280=[{geom_1280_msg}]; mobile=[{geom_mob_msg}]",
            )

            loaded_fonts = font_info.get("loaded", [])
            has_be_vietnam = any("Be Vietnam Pro" in fam for fam in loaded_fonts)
            has_lora = any("Lora" in fam for fam in loaded_fonts)
            no_georgia = (
                "georgia" not in font_info.get("bodyFont", "").lower()
                and "georgia" not in font_info.get("headingFont", "").lower()
            )
            g04_ok = has_be_vietnam and has_lora and no_georgia
            record_case(
                results,
                "TC-G04",
                g04_ok,
                f"Self-hosted fonts loaded={loaded_fonts}, body='{font_info.get('bodyFont')}', heading='{font_info.get('headingFont')}', noGeorgia={no_georgia}",
            )

            # TC-G05: Offline Standalone HTML check via file://
            standalone_path = os.path.join(PORTAL_DIR, "dist", "thevista-portal-standalone.html")
            if os.path.isfile(standalone_path):
                ctx_off = browser.new_context(viewport={"width": 1280, "height": 800})
                opage = ctx_off.new_page()
                off_errors = []
                opage.on("pageerror", lambda err: off_errors.append(str(err)))
                opage.on("console", lambda m: off_errors.append(m.text) if m.type == "error" else None)
                opage.goto(f"file://{standalone_path}#/kiem-chung", wait_until="load")
                opage.wait_for_selector("#sec-verify", timeout=10000)
                off_txt = opage.locator("#sec-verify").inner_text()
                g05_ok = ("133" in off_txt) and len(off_errors) == 0
                record_case(
                    results,
                    "TC-G05",
                    g05_ok,
                    f"Offline standalone file:// loaded 133 codes cleanly with {len(off_errors)} errors",
                )
                ctx_off.close()
            else:
                record_case(
                    results,
                    "TC-G05",
                    False,
                    "Missing dist/thevista-portal-standalone.html — run npm run build:standalone first",
                )

            # TC-G06: Locked Baseline Contract Guard (Architectural Platinum #E5E5E5 & Heritage Emerald Light + Gradients + 4-7 Layer Shadows + Obsidian/Gold Dark)
            has_layered_card_shadow = light_styles.get("cardShadow", "").count("rgba") >= 5
            has_layered_dir_shadow = light_styles.get("dirShadow", "").count("rgba") >= 4
            g06_ok = (
                default_theme_attr == "light"
                and light_styles.get("bodyBg") == "rgb(229, 229, 229)"
                and "gradient" in light_styles.get("bodyImage", "")
                and light_styles.get("ctaBg") == "rgb(36, 76, 56)"
                and "linear-gradient" in light_styles.get("ctaImage", "")
                and light_styles.get("cardBg") == "rgb(249, 249, 248)"
                and "linear-gradient" in light_styles.get("cardImage", "")
                and has_layered_card_shadow
                and has_layered_dir_shadow
                and dark_styles.get("bodyBg") == "rgb(11, 12, 15)"
                and dark_styles.get("ctaBg") == "rgb(242, 196, 55)"
            )
            record_case(
                results,
                "TC-G06",
                g06_ok,
                f"Locked baseline contract: light={light_styles}, dark={dark_styles}, layeredCard5+={has_layered_card_shadow}, layeredDir4+={has_layered_dir_shadow}",
            )

            # ------------------------------------------------------------------
            # TC-W14: Offline Standalone HTML Playback (file://)
            # ------------------------------------------------------------------
            standalone_path = os.path.join(PORTAL_DIR, "dist", "thevista-portal-standalone.html")
            if not os.path.isfile(standalone_path):
                record_case(
                    results,
                    "TC-W14",
                    False,
                    "Missing dist/thevista-portal-standalone.html — run `npm run build:standalone` first",
                )
            else:
                ctx_standalone = browser.new_context(viewport={"width": 1440, "height": 900})
                spage = ctx_standalone.new_page()
                attach_listeners(spage)

                spage.goto(f"file://{standalone_path}#/tong-quan", wait_until="load")
                spage.wait_for_selector('[data-testid="home-ledger"]', timeout=10000)
                has_bundle = spage.evaluate("Boolean(window.__PORTAL_BUNDLE__)")
                spage.locator('[data-testid="home-ledger"] summary').click()
                s_hero = spage.locator('[data-testid="home-ledger"]').inner_text()
                s_fonts = spage.evaluate("""async () => {
                    await document.fonts.ready;
                    return Array.from(document.fonts)
                        .filter(f => f.status === 'loaded')
                        .map(f => f.family.replace(/["']/g, ''));
                }""")
                s_font_ok = (
                    any("be vietnam pro" in f.lower() for f in s_fonts)
                    and any("lora" in f.lower() for f in s_fonts)
                )

                spage.locator('header a[href="#/kiem-chung"]').click()
                spage.wait_for_selector("#sec-verify table tbody tr.issue-row", timeout=8000)
                s_init_rows = spage.locator("#sec-verify table tbody tr.issue-row").count()
                expand_btn = spage.locator("#sec-verify button", has_text="Xem toàn bộ 133 dòng")
                if expand_btn.count() > 0:
                    expand_btn.first.click()
                s_rows = spage.locator("#sec-verify table tbody tr.issue-row").count()
                spage.screenshot(path=os.path.join(ARTIFACT_DIR, "portal_standalone_desktop.png"))
                ctx_standalone.close()

                w14_ok = has_bundle and ("57,58 tỷ" in s_hero) and s_font_ok and s_init_rows == 25 and s_rows == 133
                record_case(
                    results,
                    "TC-W14",
                    w14_ok,
                    f"Standalone file:// bundle={has_bundle}, Lora+BeVietnamPro={s_font_ok}, initRows={s_init_rows}->expanded={s_rows}",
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
