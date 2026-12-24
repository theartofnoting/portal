#!/usr/bin/env python3
"""
Kiểm thử E2E tích hợp cho Phiên xem riêng Story B+ (VITE_PRIVATE_PREVIEW=1).
Chạy độc lập ngoài cổng phát hành công khai:
  - Khi có tệp thật ngoài Git:
      PRIVATE_INPUT=/abs/path/ownerPreview.json \
      PRIVATE_SHA256=<64hex> \
      E2E_ARTIFACT_DIR=/abs/path/outside-repo/e2e \
      python3 scripts/test-private-story-e2e.py
  - Khi chưa có tệp thật (kiểm thử kỹ thuật bằng dữ liệu tổng hợp trong bộ nhớ tạm ngoài repo):
      python3 scripts/test-private-story-e2e.py
  - CI và `npm run test:private-e2e` luôn dùng --synthetic-only: có PRIVATE_INPUT/PRIVATE_SHA256 thì dừng (mã 2).

Kiểm tra đầy đủ:
  1. Đổi gói liên tiếp (race condition guard) & từ chối gói sai audience / sai SHA-256.
  2. Mở ĐỦ tất cả hồ sơ trong gói qua CẢ HAI màn hình (Báo cáo & Kiểm chứng) trên CẢ Desktop (1440x900)
     LẪN Mobile (375x812) — xóa bộ lọc sạch trước khi chuyển mã ở Kiểm chứng ([P1 #1]).
  3. Kiểm chứng R3, R4, R6 ([P1 #3]): tách độc lập ngày & nút mở nguồn câu hỏi, phản hồi và giao hồ sơ;
     mở hộp <dialog> cho từng chứng cứ và kiểm tra đúng tài liệu/trang; kiểm tra khôi phục cuộn khi đóng hộp nguồn.
  4. Kiểm chứng Sáng/Tối, chế độ tiếng Anh (thông báo ngôn ngữ gốc tiếng Việt), 0 tràn ngang 375 px.
  5. Kiểm chứng khóa xuất CSV, xuất ảnh chia sẻ 4:5, sao chép và in ấn trong phiên xem riêng.
  6. Gỡ gói xem riêng xóa sạch trạng thái, bộ lọc và kết quả tìm kiếm.
"""

import hashlib
import json
import os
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
PRIVATE_PORT = int(os.environ.get("PRIVATE_E2E_PORT", "4179"))
BASE_URL = f"http://127.0.0.1:{PRIVATE_PORT}"
ARTIFACT_DIR = os.environ.get("E2E_ARTIFACT_DIR", "")


def resolve_launch_kwargs() -> dict:
    kwargs = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage"]}
    for cand in (
        os.environ.get("CHROME_PATH"),
        "/usr/bin/google-chrome",
        shutil.which("google-chrome"),
        shutil.which("chromium"),
        shutil.which("chromium-browser"),
    ):
        if cand and os.path.isfile(cand) and os.access(cand, os.X_OK):
            kwargs["executable_path"] = cand
            break
    return kwargs


def wait_for_server(url: str, timeout: float = 20.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1.5) as resp:
                if resp.status == 200:
                    return
        except Exception:
            pass
        time.sleep(0.3)
    raise RuntimeError(f"Private Vite server did not start at {url}")


def build_synthetic_bundle(issue_groups: dict) -> tuple[bytes, str]:
    rights_map = {}
    for g in issue_groups["groups"]:
        short_vi = g["shortVi"].split(".", 1)[-1].strip() if "." in g["shortVi"] else g["shortVi"].strip()
        rights_map[g["id"]] = short_vi

    chosen = []
    seen_rights = set()
    for it in issue_groups["items"]:
        if it["level"] == 1 and it["rightId"] not in seen_rights:
            seen_rights.add(it["rightId"])
            chosen.append(it)
        if len(chosen) == 4:
            break

    stories = []
    for idx, it in enumerate(chosen):
        code = it["code"]
        has_req = idx % 2 == 0
        if not has_req:
            records = [
                {
                    "sourceIndex": 0,
                    "pageLabel": f"Trang {idx + 1}",
                    "dateLabel": "10/11/2026",
                    "text": f"Giải trình kỹ thuật mẫu phục vụ kiểm thử giao diện cho {code}.",
                    "quote": False,
                },
                {
                    "sourceIndex": 0,
                    "pageLabel": f"Trang {idx + 2}",
                    "dateLabel": "15/11/2026",
                    "text": f"Bản ghi số liệu kiểm thử cho {code}.",
                    "quote": False,
                },
                {
                    "sourceIndex": 1,
                    "pageLabel": "Trang 5",
                    "dateLabel": "26/11/2026",
                    "text": f"Diễn biến kiểm thử tiếp theo của {code}.",
                    "quote": False,
                },
                {
                    "sourceIndex": 1,
                    "pageLabel": "Trang 9",
                    "dateLabel": "05/12/2026",
                    "text": f"Yêu cầu tiếp cận hồ sơ khác tách khỏi diễn biến chính của {code}.",
                    "quote": False,
                },
            ]
            sources = [
                {
                    "displayName": f"Văn bản mẫu A ({code})",
                    "docType": "Thông báo",
                    "docDate": "10/11/2026",
                    "note": "Bản đối chiếu kỹ thuật",
                },
                {
                    "displayName": f"Biên bản mẫu B ({code})",
                    "docType": "Biên bản",
                    "docDate": "26/11/2026",
                    "note": "",
                },
            ]
            requests = []
            context_indices = [3]
        else:
            records = [
                {
                    "sourceIndex": 0,
                    "pageLabel": f"Trang {idx + 1}",
                    "dateLabel": "10/11/2026",
                    "text": f"Giải trình kỹ thuật mẫu phục vụ kiểm thử giao diện cho {code}.",
                    "quote": False,
                },
                {
                    "sourceIndex": 0,
                    "pageLabel": f"Trang {idx + 2}",
                    "dateLabel": "15/11/2026",
                    "text": f"Bản ghi số liệu kiểm thử cho {code}.",
                    "quote": False,
                },
                {
                    "sourceIndex": 1,
                    "pageLabel": "Trang 5",
                    "dateLabel": "26/11/2026",
                    "text": f"Diễn biến kiểm thử tiếp theo của {code}.",
                    "quote": False,
                },
                {
                    "sourceIndex": 1,
                    "pageLabel": "Trang 7",
                    "dateLabel": "01/12/2026",
                    "text": f"Trích câu hỏi mẫu phục vụ kiểm thử cho {code}.",
                    "quote": True,
                },
                {
                    "sourceIndex": 2,
                    "pageLabel": "Trang 2",
                    "dateLabel": "08/12/2026",
                    "text": f"Phản hồi bằng văn bản độc lập cho {code}.",
                    "quote": False,
                },
                {
                    "sourceIndex": 2,
                    "pageLabel": "Trang 6",
                    "dateLabel": "12/12/2026",
                    "text": f"Biên bản bàn giao hoặc hẹn xem hồ sơ độc lập cho {code}.",
                    "quote": False,
                },
                {
                    "sourceIndex": 1,
                    "pageLabel": "Trang 9",
                    "dateLabel": "05/12/2026",
                    "text": f"Yêu cầu tiếp cận hồ sơ khác tách khỏi diễn biến chính của {code}.",
                    "quote": False,
                },
            ]
            sources = [
                {
                    "displayName": f"Văn bản mẫu A ({code})",
                    "docType": "Thông báo",
                    "docDate": "10/11/2026",
                    "note": "Bản đối chiếu kỹ thuật",
                },
                {
                    "displayName": f"Thư kiến nghị mẫu B ({code})",
                    "docType": "Kiến nghị",
                    "docDate": "01/12/2026",
                    "note": "",
                },
                {
                    "displayName": f"Công văn phản hồi mẫu C ({code})",
                    "docType": "Công văn",
                    "docDate": "08/12/2026",
                    "note": "Chứng cứ kết quả độc lập",
                },
            ]
            requests = (
                [
                    {
                        "question": f"Ý hỏi mẫu thứ nhất của cư dân tại {code}?",
                        "result": f"Kết quả đã trả lời và giao đủ hồ sơ tại {code}.",
                        "answer": "answered",
                        "delivery": "complete",
                        "recordIndex": 3,
                        "answerRecordIndex": 4,
                        "deliveryRecordIndex": 5,
                    },
                    {
                        "question": f"Ý hỏi mẫu thứ hai chưa xác nhận kết quả tại {code}?",
                        "result": f"Chưa ghi nhận văn bản trả lời cho ý hỏi thứ hai tại {code}.",
                        "answer": "unconfirmed",
                        "delivery": "not_applicable",
                        "recordIndex": 3,
                    },
                ]
                if idx == 0
                else [
                    {
                        "question": f"Ý hỏi mẫu của cư dân tại {code}?",
                        "result": f"Kết quả phản hồi một phần và hẹn xem hồ sơ tại {code}.",
                        "answer": "partial",
                        "delivery": "scheduled",
                        "recordIndex": 3,
                        "answerRecordIndex": 4,
                        "deliveryRecordIndex": 5,
                    }
                ]
            )
            context_indices = [6]

        stories.append(
            {
                "issueCode": code,
                "portalRightId": f"portal.right.{it['rightId']}",
                "portalRightLabel": rights_map[it["rightId"]],
                "topicLabel": f"Nhóm kiểm thử {idx + 1}",
                "short": f"Mẫu {code}",
                "title": f"Hồ sơ kiểm thử tích hợp hai chiều cho mã {code}",
                "lead": f"Câu mở đầu kiểm thử đồng bộ danh sách và màn hình đọc của {code}.",
                "impact": f"Ảnh hưởng đối chiếu kỹ thuật của mã {code}.",
                "explainTitle": "Nội dung văn bản giải trình đã nêu",
                "gap": f"Điểm còn cần đối chiếu chứng từ gốc của {code}.",
                "nextAction": f"Bước đối chiếu tiếp theo cho mã {code}.",
                "docs": [
                    [f"Tài liệu đối chiếu 1 ({code})", f"Câu hỏi kiểm tra thứ nhất cho {code}?"],
                    [f"Tài liệu đối chiếu 2 ({code})", f"Câu hỏi kiểm tra thứ hai cho {code}?"],
                ],
                "figures": [
                    {
                        "label": f"Số liệu kiểm thử {idx + 1}",
                        "valueText": f"{(idx + 1) * 20} triệu đồng",
                        "note": f"Ghi chú phạm vi số liệu của {code}",
                        "recordIndex": 1,
                    }
                ],
                "requests": requests,
                "sources": sources,
                "records": records,
                "events": [0, 2],
                "explained": [0],
                "follow": [2],
                "context": context_indices,
            }
        )

    payload = {
        "schemaVersion": "bplus.private.1",
        "audience": "ownerPreview",
        "asOf": "2026-12-19",
        "stories": stories,
    }
    raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    return raw, hashlib.sha256(raw).hexdigest()


def maybe_save_screenshot(page, filename: str) -> None:
    if not ARTIFACT_DIR:
        return
    os.makedirs(ARTIFACT_DIR, exist_ok=True)
    page.screenshot(path=os.path.join(ARTIFACT_DIR, filename), full_page=True)


# App.jsx showToast() clears itself after 2500 ms; allow scheduling slack but fail if it lingers.
TOAST_MAX_MS = 3500

# Real hit-test: a target counts as clear only if every sampled point is inside the viewport and
# the topmost element there is the target or its descendant. An ancestor on top (e.g. a ::after overlay) is a failure.
OCCLUSION_JS = """(el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return 'not rendered';
    for (const [fx, fy] of [[0.5, 0.5], [0.15, 0.2], [0.85, 0.2], [0.15, 0.8], [0.85, 0.8]]) {
        const x = r.left + r.width * fx, y = r.top + r.height * fy;
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return `outside viewport at y=${Math.round(y)}`;
        const hit = document.elementFromPoint(x, y);
        if (!hit || !el.contains(hit)) {
            return `covered by ${hit ? hit.tagName + '.' + hit.className : 'nothing'} at y=${Math.round(y)}`;
        }
    }
    return '';
}"""


def assert_clear(page, selector: str, where: str) -> None:
    targets = page.locator(selector)
    assert targets.count() > 0, f"{where}: missing target {selector}"
    for i in range(targets.count()):
        problem = targets.nth(i).evaluate(OCCLUSION_JS)
        assert problem == "", f"{where}: {selector}[{i}] {problem}"


def save_viewport(page, name: str) -> None:
    if ARTIFACT_DIR:
        os.makedirs(ARTIFACT_DIR, exist_ok=True)
        page.screenshot(path=os.path.join(ARTIFACT_DIR, f"viewport_{name}.png"))


def wait_toast_gone(page, where: str) -> None:
    try:
        page.wait_for_selector(".toast", state="detached", timeout=TOAST_MAX_MS)
    except PlaywrightTimeoutError:
        raise AssertionError(f"{where}: toast still on screen after {TOAST_MAX_MS} ms") from None


def scroll_to(page, y_expr: str) -> None:
    page.evaluate(f"window.scrollTo({{ top: {y_expr}, behavior: 'instant' }})")
    page.wait_for_timeout(120)


def check_reading_viewports(page, tag: str) -> None:
    """Stable-state viewport checks (never full-page): text being read and its controls must not be covered."""
    wait_toast_gone(page, tag)

    scroll_to(page, "0")
    save_viewport(page, f"{tag}_1top_stable")
    for selector in ('[data-testid="story-back-btn"]', ".bp h1", ".bp-money .bp-cite"):
        assert_clear(page, selector, f"{tag} top")

    # The Story tab differs by record type: resident questions with their citations, or points to cross-check.
    if page.locator('[data-testid="story-requests-section"]').count() > 0:
        section = '[data-testid="story-request-0"]'
        targets = (f"{section} h3", f"{section} .bp-cite")
    else:
        section = '[data-testid="story-empty-requests-check"]'
        targets = (f"{section} h2", f"{section} h3")
    page.locator(section).evaluate("(el) => el.scrollIntoView({ block: 'center', behavior: 'instant' })")
    page.wait_for_timeout(120)
    save_viewport(page, f"{tag}_2mid_story_stable")
    for selector in targets:
        assert_clear(page, selector, f"{tag} mid story")

    # "Next section" jumps to the tab strip, which must land below the sticky header.
    page.locator(".bp-next button").click()
    page.wait_for_timeout(120)
    save_viewport(page, f"{tag}_2mid_tabs_stable")
    for selector in ("#bp-tab-1", "#bp-content h2", "#bp-content .bp-doc:first-of-type h3"):
        assert_clear(page, selector, f"{tag} mid")
    for selector in (".bp-next button", ".bp-return button"):
        page.locator(selector).evaluate("(el) => el.scrollIntoView({ block: 'center', behavior: 'instant' })")
        assert_clear(page, selector, f"{tag} mid")

    scroll_to(page, "document.documentElement.scrollHeight")
    save_viewport(page, f"{tag}_3bottom_stable")
    for selector in (".footer-copy", "footer button"):
        assert_clear(page, selector, f"{tag} bottom")


def check_toast_lifecycle(page, tag: str) -> None:
    """Raise a real toast (locked print), capture it while visible, then require it to clear by itself."""
    wait_toast_gone(page, tag)
    scroll_to(page, "document.documentElement.scrollHeight")
    page.locator("footer button", has_text="In A4").click()
    try:
        page.wait_for_selector(".toast", timeout=1000)
    except PlaywrightTimeoutError:
        raise AssertionError(f"{tag}: locked print raised no notice (print lock missing?)") from None
    started = time.monotonic()
    covered = page.evaluate(
        """() => [...document.querySelectorAll('button, a')].filter((el) => {
            const r = el.getBoundingClientRect();
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return hit && hit.closest('.toast');
        }).map((el) => el.innerText.trim())"""
    )
    save_viewport(page, f"{tag}_4toast_visible")
    wait_toast_gone(page, tag)
    elapsed = time.monotonic() - started
    assert_clear(page, "footer button", f"{tag} after toast")
    print(f"[INFO] {tag}: toast cleared after ~{elapsed:.1f}s; controls covered while visible: {covered or 'none'}")


def check_occlusion_negative_controls(page, tag: str) -> None:
    """The detector itself must fail on a fixed overlay and on content scrolled under the sticky header."""

    def must_fail(selector: str, label: str, expected: str) -> None:
        try:
            assert_clear(page, selector, label)
        except AssertionError as err:
            assert expected in str(err), f"{label}: failed for the wrong reason: {err}"
            return
        raise RuntimeError(f"{tag}: negative control not detected: {label}")

    scroll_to(page, "0")
    assert_clear(page, ".bp h1", f"{tag} control baseline")
    page.evaluate(
        """() => {
            const r = document.querySelector('.bp h1').getBoundingClientRect();
            const d = document.createElement('div');
            d.className = 'e2e-overlay';
            d.style.cssText = `position:fixed;z-index:9999;left:0;right:0;top:${r.top}px;height:${r.height}px`;
            document.body.appendChild(d);
        }"""
    )
    must_fail(".bp h1", "overlay", "covered by DIV.e2e-overlay")
    page.evaluate("document.querySelector('.e2e-overlay').remove()")
    scroll_to(page, "document.querySelector('.bp h1').getBoundingClientRect().top + window.scrollY - 5")
    must_fail(".bp h1", "scroll under header", "covered by")
    scroll_to(page, "0")
    assert_clear(page, ".bp h1", f"{tag} control restored")


def viewport_sample(stories: list[dict]) -> dict[str, str]:
    """First story with resident requests and first story without, keyed by issue code."""
    sample = {}
    for kind, wanted in (("req", True), ("noreq", False)):
        code = next((st["issueCode"] for st in stories if bool(st["requests"]) is wanted), None)
        if code:
            sample[code] = kind
    return sample


def run_viewport_checks(page, tag: str, code: str, sample: dict[str, str]) -> None:
    if code not in sample:
        return
    full_tag = f"{tag}_{sample[code]}_{code}"
    check_reading_viewports(page, full_tag)
    if code == next(iter(sample)):
        check_toast_lifecycle(page, full_tag)
        check_occlusion_negative_controls(page, full_tag)
    scroll_to(page, "0")
    page.locator("#bp-tab-0").click()


def reset_verifier_filters(page) -> None:
    reset_btn = page.locator("#sec-verify .filter-bar button", has_text="Xóa lọc")
    if reset_btn.count() > 0 and reset_btn.first.is_visible():
        reset_btn.first.click()
    search_input = page.locator("#sec-verify .filter-bar input").first
    if search_input.input_value() != "":
        search_input.fill("")
    expand_all = page.locator("#sec-verify button", has_text="Xem toàn bộ")
    if expand_all.count() > 0 and expand_all.first.is_visible():
        expand_all.first.click()


def verify_story_request_traces(page, st: dict) -> None:
    records = st["records"]
    sources = st["sources"]
    reqs = st["requests"]
    if not reqs:
        empty_sec = page.locator('[data-testid="story-empty-requests-check"]')
        assert empty_sec.is_visible(), f"{st['issueCode']}: missing empty-requests check section"
        return

    for q_idx, req in enumerate(reqs):
        card = page.locator(f'[data-testid="story-request-{q_idx}"]')
        assert card.is_visible(), f"{st['issueCode']}: missing request card {q_idx}"

        q_rec = records[req["recordIndex"]]
        q_trace = card.locator('[data-testid="story-request-question-trace"]')
        assert q_rec["dateLabel"] in q_trace.inner_text(), f"{st['issueCode']}: missing question date"

        # Click question citation -> verify exact source in dialog -> close with Escape
        q_trace.locator('[data-cite-role="question"]').click()
        page.wait_for_selector(".bp dialog[open]", timeout=5000)
        dlg_title = page.locator("#bp-source-title").inner_text().strip()
        assert dlg_title == sources[q_rec["sourceIndex"]]["displayName"]
        page.keyboard.press("Escape")
        page.wait_for_timeout(80)

        ans_row = card.locator('[data-testid="story-outcome-answer"]')
        assert ans_row.is_visible()
        if req["answer"] != "unconfirmed":
            ans_rec = records[req["answerRecordIndex"]]
            assert ans_rec["dateLabel"] in ans_row.inner_text(), f"{st['issueCode']}: missing answer date"
            ans_row.locator('[data-cite-role="answer"]').click()
            page.wait_for_selector(".bp dialog[open]", timeout=5000)
            assert page.locator("#bp-source-title").inner_text().strip() == sources[ans_rec["sourceIndex"]]["displayName"]
            assert ans_rec["pageLabel"] in page.locator(".bp dialog .bp-entry-active").inner_text()
            page.keyboard.press("Escape")
            page.wait_for_timeout(80)
        else:
            assert ans_row.locator('[data-cite-role="answer"]').count() == 0
            assert "Phản hồi ·" not in ans_row.inner_text()

        del_row = card.locator('[data-testid="story-outcome-delivery"]')
        if req["delivery"] == "not_applicable":
            assert del_row.count() == 0
        elif req["delivery"] != "unconfirmed":
            assert del_row.is_visible()
            del_rec = records[req["deliveryRecordIndex"]]
            assert del_rec["dateLabel"] in del_row.inner_text(), f"{st['issueCode']}: missing delivery date"
            del_row.locator('[data-cite-role="delivery"]').click()
            page.wait_for_selector(".bp dialog[open]", timeout=5000)
            assert page.locator("#bp-source-title").inner_text().strip() == sources[del_rec["sourceIndex"]]["displayName"]
            assert del_rec["pageLabel"] in page.locator(".bp dialog .bp-entry-active").inner_text()
            page.keyboard.press("Escape")
            page.wait_for_timeout(80)
        else:
            assert del_row.is_visible()
            assert del_row.locator('[data-cite-role="delivery"]').count() == 0
            assert "Hồ sơ ·" not in del_row.inner_text()


def run_two_path_suite(page, stories: list[dict], viewport_tag: str, is_mobile: bool) -> None:
    reports_snapshots = {}
    sample = viewport_sample(stories)

    # Path 1: ReportsHub -> Story -> Back for EVERY story
    for st in stories:
        code = st["issueCode"]
        raw_right = st["portalRightId"].split(".")[-1]
        fig0 = st["figures"][0]

        page.goto(f"{BASE_URL}/#/bao-cao/{raw_right}", wait_until="networkidle")
        page.wait_for_selector("#sec-report-detail", timeout=8000)
        show_all_btn = page.locator("#sec-report-detail button", has_text="Xem toàn bộ")
        if show_all_btn.count() > 0 and show_all_btn.first.is_visible():
            show_all_btn.first.click()

        row = page.locator(f'#sec-report-detail tr[data-story-row="{code}"]')
        row_txt = row.inner_text()
        assert fig0["valueText"] in row_txt and fig0["note"] in row_txt, f"{viewport_tag} Reports row figure mismatch on {code}"

        btn = page.locator(f'#sec-report-detail [data-story-open="{code}"][data-story-slot="row"]')
        btn.scroll_into_view_if_needed()
        btn.click()
        page.wait_for_selector('[data-testid="story-reader"]', timeout=5000)

        dims = page.evaluate("({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })")
        assert dims["sw"] <= dims["iw"] + 1, f"{viewport_tag} overflow on {code}: {dims}"

        h1_txt = page.locator(".bp h1").inner_text().strip()
        money_txt = page.locator(".bp .bp-money").inner_text()
        # Navigation chrome is route-specific; compare only the dossier identity/review metadata.
        bar_txt = page.locator(".bp .bp-bar-meta").inner_text()
        assert "Quay lại Báo cáo phản ánh" in page.locator('[data-testid="story-back-btn"]').inner_text()
        assert h1_txt == st["title"]
        assert fig0["note"] in money_txt, f"{viewport_tag} money note mismatch on {code}"

        verify_story_request_traces(page, st)
        maybe_save_screenshot(page, f"{viewport_tag}_reports_story_{code}.png")
        run_viewport_checks(page, f"{viewport_tag}_reports", code, sample)

        page.locator("#bp-tab-0").focus()
        page.keyboard.press("End")
        src_count = page.locator(".bp button.bp-source").count()
        assert src_count == len(st["sources"])
        reports_snapshots[code] = (h1_txt, money_txt, bar_txt, src_count)

        page.locator('[data-testid="story-back-btn"]').click()
        page.wait_for_selector("#sec-report-detail", timeout=5000)
        assert page.evaluate("window.location.hash") == f"#/bao-cao/{raw_right}"

    # Path 2: VerificationHub -> Search / Filter -> Story -> Back -> Reset for EVERY story
    for idx, st in enumerate(stories):
        code = st["issueCode"]
        fig0 = st["figures"][0]

        if not is_mobile and idx == 0:
            # Verify the homepage search entry path on the first story
            page.goto(f"{BASE_URL}/#/tong-quan", wait_until="networkidle")
            page.wait_for_selector(".rx-search-input", timeout=5000)
            # Quick reads are off in a private session, so every result must lead to the full record.
            assert page.locator("[data-issue-open]").count() == 0, "quick-read cards shown in a private session"
            with open(os.path.join(PORTAL_DIR, "public", "data", "issue-groups.json"), encoding="utf-8") as fh:
                approved = [it["code"] for it in json.load(fh)["items"] if (it.get("editorialGate") or {}).get("publishApproved") is True]
            for open_code in [*approved[:1], code]:
                page.goto(f"{BASE_URL}/#/tong-quan", wait_until="networkidle")
                page.locator(".rx-search-input").fill(open_code)
                page.locator(f'[data-result-code="{open_code}"]').click()
                page.wait_for_selector(f'#sec-verify tr[data-story-row="{open_code}"], #sec-verify tr.issue-row', timeout=5000)
                assert page.evaluate("window.location.hash") == "#/kiem-chung", f"search result {open_code} did not open the full record"
        else:
            page.goto(f"{BASE_URL}/#/kiem-chung", wait_until="networkidle")
            page.wait_for_selector("#sec-verify .filter-bar input", timeout=5000)
            reset_verifier_filters(page)
            page.locator("#sec-verify .filter-bar input").first.fill(code)

        btn = page.locator(f'#sec-verify [data-story-open="{code}"][data-story-slot="row"]')
        btn.wait_for(state="visible", timeout=5000)
        v_row_txt = page.locator(f'#sec-verify tr[data-story-row="{code}"]').inner_text()
        assert fig0["valueText"] in v_row_txt and fig0["note"] in v_row_txt

        btn.scroll_into_view_if_needed()
        btn.click()
        page.wait_for_selector('[data-testid="story-reader"]', timeout=5000)

        dims = page.evaluate("({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })")
        assert dims["sw"] <= dims["iw"] + 1, f"{viewport_tag} verify->story overflow on {code}: {dims}"

        h1_txt = page.locator(".bp h1").inner_text().strip()
        money_txt = page.locator(".bp .bp-money").inner_text()
        bar_txt = page.locator(".bp .bp-bar-meta").inner_text()
        assert "Quay lại Kho tra cứu" in page.locator('[data-testid="story-back-btn"]').inner_text()
        run_viewport_checks(page, f"{viewport_tag}_verify", code, sample)
        page.locator("#bp-tab-0").focus()
        page.keyboard.press("End")
        src_count = page.locator(".bp button.bp-source").count()
        assert (h1_txt, money_txt, bar_txt, src_count) == reports_snapshots[code], f"{viewport_tag} parity mismatch on {code}"

        # Scroll + source dialog Escape restoration
        page.evaluate("window.scrollTo(0, 160)")
        first_source = page.locator(".bp button.bp-source").first
        # Playwright scrolls off-screen targets before clicking; settle that first so only app-caused jumps count.
        first_source.scroll_into_view_if_needed()
        page.wait_for_timeout(100)
        before_y = page.evaluate("window.scrollY")
        first_source.click()
        page.wait_for_selector(".bp dialog[open]", timeout=5000)
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)
        after_y = page.evaluate("window.scrollY")
        assert abs(after_y - before_y) <= 2, f"Scroll jumped on {code}: {before_y} -> {after_y}"

        # Return to VerificationHub & verify query preserved
        page.locator('[data-testid="story-back-btn"]').click()
        page.wait_for_selector("#sec-verify", timeout=5000)
        assert page.locator("#sec-verify .filter-bar input").first.input_value() == code

    # Explicitly reset filter after loop and verify first story is immediately visible & clickable ([P1 #1] guard)
    reset_verifier_filters(page)
    first_code = stories[0]["issueCode"]
    first_btn = page.locator(f'#sec-verify [data-story-open="{first_code}"][data-story-slot="row"]')
    first_btn.scroll_into_view_if_needed()
    assert first_btn.is_visible(), f"{viewport_tag}: first story {first_code} must be visible after clearing filter"


def main() -> int:
    synthetic_only = "--synthetic-only" in sys.argv[1:] or os.environ.get("GITHUB_ACTIONS") == "true"
    if synthetic_only and (os.environ.get("PRIVATE_INPUT") or os.environ.get("PRIVATE_SHA256")):
        print("Synthetic-only run refuses PRIVATE_INPUT/PRIVATE_SHA256 (fail-closed).", file=sys.stderr)
        return 2

    vite_bin = os.path.join(PORTAL_DIR, "node_modules", ".bin", "vite")
    if not os.path.isfile(vite_bin):
        print("Missing node_modules/.bin/vite — run `npm ci` first.", file=sys.stderr)
        return 2

    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        if sock.connect_ex(("127.0.0.1", PRIVATE_PORT)) == 0:
            raise RuntimeError(f"Port {PRIVATE_PORT} already in use.")

    with open(os.path.join(PORTAL_DIR, "public", "data", "issue-groups.json"), "r", encoding="utf-8") as f:
        issue_groups = json.load(f)

    private_input = os.environ.get("PRIVATE_INPUT")
    if private_input:
        abs_in = os.path.abspath(private_input)
        if os.path.commonpath([PORTAL_DIR, abs_in]) == PORTAL_DIR:
            raise RuntimeError("PRIVATE_INPUT must reside outside the portal repository.")
        if ARTIFACT_DIR and os.path.commonpath([PORTAL_DIR, os.path.abspath(ARTIFACT_DIR)]) == PORTAL_DIR:
            raise RuntimeError("E2E_ARTIFACT_DIR for private data must reside outside the portal repository.")
        with open(abs_in, "rb") as pf:
            bundle_bytes = pf.read()
        expected_sha = os.environ["PRIVATE_SHA256"].strip().lower()
    else:
        bundle_bytes, expected_sha = build_synthetic_bundle(issue_groups)

    bundle_obj = json.loads(bundle_bytes.decode("utf-8"))
    stories = bundle_obj["stories"]
    assert len(stories) >= 1, "Bundle must contain at least 1 story"
    if not private_input:
        assert len(viewport_sample(stories)) == 2, "Synthetic bundle must cover stories with and without requests"
    print(f"[INFO] Data source: {'private input' if private_input else 'synthetic fixtures'}")

    tmp_dir = tempfile.mkdtemp(prefix="vista-priv-e2e-")
    valid_json_path = os.path.join(tmp_dir, "bundle.json")
    bad_json_path = os.path.join(tmp_dir, "bad_group.json")
    with open(valid_json_path, "wb") as vf:
        vf.write(bundle_bytes)

    bad_obj = json.loads(bundle_bytes.decode("utf-8"))
    bad_obj["audience"] = "public"
    bad_bytes = json.dumps(bad_obj, ensure_ascii=False).encode("utf-8")
    bad_sha = hashlib.sha256(bad_bytes).hexdigest()
    with open(bad_json_path, "wb") as bf:
        bf.write(bad_bytes)

    env = os.environ.copy()
    env["VITE_PRIVATE_PREVIEW"] = "1"
    proc = subprocess.Popen(
        [vite_bin, "--host", "127.0.0.1", "--port", str(PRIVATE_PORT), "--strictPort"],
        cwd=PORTAL_DIR,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        env=env,
        start_new_session=True,
    )

    try:
        wait_for_server(BASE_URL)
        with sync_playwright() as p:
            browser = p.chromium.launch(**resolve_launch_kwargs())
            ctx = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
            page = ctx.new_page()
            downloads = []
            page.on("download", lambda dl: downloads.append(dl.suggested_filename))
            runtime_errors = []
            page.on("console", lambda msg: runtime_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: runtime_errors.append(str(err)))

            page.goto(f"{BASE_URL}/#/bao-cao", wait_until="networkidle")
            page.wait_for_selector('[data-testid="private-preview-bar"]', timeout=10000)

            # 1. Reject invalid bundle (audience='public')
            page.locator('[data-testid="private-sha-input"]').fill(bad_sha)
            page.locator('[data-testid="private-bundle-file-input"]').set_input_files(bad_json_path)
            page.wait_for_selector('[data-testid="private-bundle-error"]', timeout=5000)

            # 2. Consecutive bundle selection race check ([P1 #2]): bad load immediately superseded by valid load
            page.locator('[data-testid="private-bundle-file-input"]').set_input_files(bad_json_path)
            page.locator('[data-testid="private-sha-input"]').fill(expected_sha)
            page.locator('[data-testid="private-bundle-file-input"]').set_input_files(valid_json_path)
            page.wait_for_selector('[data-testid="private-unload-btn"]', timeout=5000)
            assert page.locator('[data-testid="private-bundle-error"]').count() == 0

            # 3. Desktop (1440x900) full 2-screen suite across ALL stories
            run_two_path_suite(page, stories, "desktop_1440", is_mobile=False)

            # English provenance notice check on first story
            first_code = stories[0]["issueCode"]
            page.locator(f'#sec-verify [data-story-open="{first_code}"][data-story-slot="row"]').click()
            page.wait_for_selector('[data-testid="story-reader"]', timeout=5000)
            page.locator("header .lang-seg-btn[data-lang='en']").click()
            page.wait_for_selector('[data-testid="story-lang-note"]', timeout=5000)
            page.locator("header .lang-seg-btn[data-lang='vi']").click()
            page.locator('[data-testid="story-back-btn"]').click()
            page.wait_for_selector("#sec-verify", timeout=5000)

            # 4. Verify CSV, Zalo 4:5 PNG, Copy, and Print locks during private preview
            # Function form: a bare assignment evaluates to the stub itself, which Playwright would then invoke.
            page.evaluate(
                """() => {
                    window.__vistaPrintCount = 0;
                    window.__vistaCopyCount = 0;
                    window.print = () => { window.__vistaPrintCount += 1; };
                    Object.defineProperty(navigator, "clipboard", {
                        configurable: true,
                        value: { writeText: async () => { window.__vistaCopyCount += 1; } }
                    });
                }"""
            )
            assert page.evaluate("document.documentElement.getAttribute('data-private-session')") == "true"

            csv_btn = page.locator('[data-testid="verify-export-csv-btn"]')
            assert csv_btn.get_attribute("aria-disabled") == "true"
            # aria-disabled fails Playwright actionability; force the click to prove the handler itself blocks export.
            csv_btn.click(force=True)
            page.wait_for_timeout(200)
            assert len(downloads) == 0, f"CSV export must be blocked in private session, got {downloads}"

            first_right = stories[0]["portalRightId"].split(".")[-1]
            page.goto(f"{BASE_URL}/#/bao-cao/{first_right}", wait_until="networkidle")
            page.evaluate("window.__vistaZaloCardRenderMeta = null")
            page.locator("#sec-report-detail button", has_text="Zalo").first.click()
            page.wait_for_timeout(200)
            assert len(downloads) == 0 and page.evaluate("window.__vistaZaloCardRenderMeta") is None

            page.goto(f"{BASE_URL}/#/hanh-dong", wait_until="networkidle")
            with open(os.path.join(PORTAL_DIR, "public", "data", "resident-actions.json"), encoding="utf-8") as af:
                action_ids = [a["id"] for a in json.load(af)["actions"] if a.get("modalType")]
            print_clicks = copy_clicks = 0
            for action_id in action_ids:
                page.locator(f"#action-{action_id} button.action-cta").click()
                page.wait_for_selector(".modal-box", timeout=5000)
                for copy_btn in page.locator(".modal-box button", has_text="Sao chép").all():
                    copy_btn.click()
                    copy_clicks += 1
                print_btn = page.locator(".modal-box button", has_text="In / Lưu PDF")
                if print_btn.count() > 0:
                    print_btn.first.click()  # closes the modal, then triggers print after 40 ms
                    print_clicks += 1
                    page.wait_for_timeout(150)
                else:
                    page.keyboard.press("Escape")
                page.wait_for_selector(".modal-box", state="detached", timeout=5000)
            assert print_clicks >= 1 and copy_clicks >= 1, "print/copy locks were not exercised"
            assert page.evaluate("window.__vistaPrintCount") == 0, "window.print must be blocked in private session"
            assert page.evaluate("window.__vistaCopyCount") == 0, "clipboard copy must be blocked in private session"

            # 5. Mobile (375x812) full 2-screen suite across ALL stories + Dark Mode check ([P1 #1] verified)
            page.set_viewport_size({"width": 375, "height": 812})
            run_two_path_suite(page, stories, "mobile_375", is_mobile=True)

            page.locator(f'#sec-verify [data-story-open="{first_code}"][data-story-slot="row"]').click()
            page.wait_for_selector('[data-testid="story-reader"]', timeout=5000)
            page.locator(".mobile-menu-btn").click()
            page.locator("#mobile-nav-drawer button.ctrl-pill").nth(1).click()
            page.locator(".mobile-menu-btn").click()
            dims_dark = page.evaluate("({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })")
            assert dims_dark["sw"] <= dims_dark["iw"] + 1, f"375px dark overflow: {dims_dark}"
            maybe_save_screenshot(page, f"mobile_375_dark_{first_code}.png")

            # 6. Unload bundle and verify clean reset
            page.set_viewport_size({"width": 1440, "height": 900})
            page.locator('[data-testid="private-unload-btn"]').click()
            page.wait_for_selector("#sec-verify", timeout=5000)
            assert page.locator("[data-story-open]").count() == 0
            assert page.locator("#sec-verify .filter-bar input").first.input_value() == ""

            assert not runtime_errors, f"Console/page errors: {runtime_errors[:5]}"
            browser.close()
        print(
            f"[PASS] Private Story B+ E2E verified ({len(stories)} stories x 2 screens x Desktop 1440px & Mobile 375px, "
            "R3/R4/R6 traces, async race guard, CSV/Zalo/Copy/Print locks, Unload clean)."
        )
        return 0
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
        try:
            os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
        except ProcessLookupError:
            pass


if __name__ == "__main__":
    sys.exit(main())
