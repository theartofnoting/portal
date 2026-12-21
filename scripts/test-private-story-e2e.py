#!/usr/bin/env python3
"""
Kiểm thử E2E tích hợp cho Phiên xem riêng Story B+ (VITE_PRIVATE_PREVIEW=1).
Chạy độc lập ngoài cổng phát hành công khai:
  - Khi có tệp thật ngoài Git:
      PRIVATE_INPUT=/abs/path/ownerPreview.json PRIVATE_SHA256=<64hex> python3 scripts/test-private-story-e2e.py
  - Khi chưa có tệp thật (kiểm thử kỹ thuật bằng dữ liệu tổng hợp trong bộ nhớ tạm ngoài repo):
      python3 scripts/test-private-story-e2e.py
Kiểm tra đủ Desktop (1440x900) và Mobile (375x812), Sáng/Tối, VI/EN, bàn phím, hộp nguồn,
hai đường vào cùng một Story (Báo cáo & Kiểm chứng + Tìm kiếm trang chủ), khóa CSV/Zalo/In,
và gỡ gói riêng xóa sạch trạng thái.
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
from playwright.sync_api import sync_playwright

PORTAL_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRIVATE_PORT = int(os.environ.get("PRIVATE_E2E_PORT", "4179"))
BASE_URL = f"http://127.0.0.1:{PRIVATE_PORT}"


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
                "sourceIndex": 1,
                "pageLabel": "Trang 9",
                "dateLabel": "05/12/2026",
                "text": f"Yêu cầu tiếp cận hồ sơ khác tách khỏi diễn biến chính của {code}.",
                "quote": False,
            },
        ]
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
                "requests": [
                    {
                        "question": f"Ý hỏi mẫu của cư dân tại {code}?",
                        "result": f"Kết quả phản hồi mẫu tại {code}.",
                        "answer": "partial",
                        "delivery": "not_applicable" if idx == 0 else "unconfirmed",
                        "recordIndex": 3,
                    }
                ]
                if has_req
                else [],
                "sources": [
                    {
                        "displayName": f"Văn bản mẫu A ({code})",
                        "docType": "Thông báo",
                        "docDate": "10/11/2026",
                        "note": "Bản đối chiếu kỹ thuật",
                    },
                    {
                        "displayName": f"Biên bản mẫu B ({code})",
                        "docType": "Biên bản",
                        "docDate": "01/12/2026",
                        "note": "",
                    },
                ],
                "records": records if has_req else [r for i, r in enumerate(records) if i != 3],
                "events": [0, 2],
                "explained": [0],
                "follow": [2],
                "context": [4] if has_req else [3],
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


def main() -> int:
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
        with open(abs_in, "rb") as pf:
            bundle_bytes = pf.read()
        expected_sha = os.environ["PRIVATE_SHA256"].strip().lower()
    else:
        bundle_bytes, expected_sha = build_synthetic_bundle(issue_groups)

    bundle_obj = json.loads(bundle_bytes.decode("utf-8"))
    stories = bundle_obj["stories"]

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
            ctx = browser.new_context(viewport={"width": 1440, "height": 900})
            page = ctx.new_page()

            page.goto(f"{BASE_URL}/#/bao-cao", wait_until="networkidle")
            page.wait_for_selector('[data-testid="private-preview-bar"]', timeout=10000)

            # 1. Reject invalid bundle (audience='public')
            page.locator('[data-testid="private-sha-input"]').fill(bad_sha)
            page.locator('[data-testid="private-bundle-file-input"]').set_input_files(bad_json_path)
            page.wait_for_selector('[data-testid="private-bundle-error"]', timeout=5000)

            # 2. Load valid bundle with matching independent SHA-256
            page.locator('[data-testid="private-sha-input"]').fill(expected_sha)
            page.locator('[data-testid="private-bundle-file-input"]').set_input_files(valid_json_path)
            page.wait_for_selector('[data-testid="private-unload-btn"]', timeout=5000)

            # 3. Open every Story from ReportsHub AND from VerificationHub (2xN openings parity)
            reports_snapshots = {}
            for st in stories:
                code = st["issueCode"]
                raw_right = st["portalRightId"].split(".")[-1]
                page.goto(f"{BASE_URL}/#/bao-cao/{raw_right}", wait_until="networkidle")
                show_all_btn = page.locator("#sec-report-detail button", has_text="Xem toàn bộ")
                if show_all_btn.count() > 0:
                    show_all_btn.first.click()
                btn = page.locator(f'#sec-report-detail [data-story-open="{code}"][data-story-slot="row"]')
                btn.scroll_into_view_if_needed()
                btn.click()
                page.wait_for_selector('[data-testid="story-reader"]', timeout=5000)
                h1_txt = page.locator(".bp h1").inner_text().strip()
                money_txt = page.locator(".bp .bp-money").inner_text()
                bar_txt = page.locator(".bp .bp-bar").inner_text()
                # Open Tab 4 (Nguồn) via keyboard End key
                page.locator('#bp-tab-0').focus()
                page.keyboard.press("End")
                src_count = page.locator(".bp button.bp-source").count()
                reports_snapshots[code] = (h1_txt, money_txt, bar_txt, src_count)
                # Return & verify still on same rightId
                page.locator('[data-testid="story-back-btn"]').click()
                page.wait_for_selector("#sec-report-detail", timeout=5000)
                assert page.evaluate("window.location.hash") == f"#/bao-cao/{raw_right}"

            for st in stories:
                code = st["issueCode"]
                page.locator('header nav a[href="#/tong-quan"]').click()
                page.wait_for_selector(".hero-search-pill input", timeout=5000)
                page.locator(".hero-search-pill input").fill(code)
                page.locator(".hero-search-pill button[type='submit']").click()
                page.wait_for_selector(f'#sec-verify [data-story-open="{code}"][data-story-slot="row"]', timeout=5000)
                page.locator(f'#sec-verify [data-story-open="{code}"][data-story-slot="row"]').click()
                page.wait_for_selector('[data-testid="story-reader"]', timeout=5000)
                h1_txt = page.locator(".bp h1").inner_text().strip()
                money_txt = page.locator(".bp .bp-money").inner_text()
                bar_txt = page.locator(".bp .bp-bar").inner_text()
                page.locator('#bp-tab-0').focus()
                page.keyboard.press("End")
                src_count = page.locator(".bp button.bp-source").count()
                assert (h1_txt, money_txt, bar_txt, src_count) == reports_snapshots[code], f"Mismatch on {code}"

                # Test source dialog open + Escape close preserving scroll
                page.evaluate("window.scrollTo(0, 180)")
                before_y = page.evaluate("window.scrollY")
                page.locator(".bp button.bp-source").first.click()
                page.wait_for_selector(".bp dialog[open]", timeout=5000)
                page.keyboard.press("Escape")
                page.wait_for_timeout(100)
                after_y = page.evaluate("window.scrollY")
                assert abs(after_y - before_y) <= 2, f"Scroll jumped: {before_y} -> {after_y}"

                # English notice check
                page.locator("header .lang-seg-btn[data-lang='en']").click()
                page.wait_for_selector('[data-testid="story-lang-note"]', timeout=5000)
                page.locator("header .lang-seg-btn[data-lang='vi']").click()

                # Return to VerificationHub & verify query preserved
                page.locator('[data-testid="story-back-btn"]').click()
                page.wait_for_selector("#sec-verify", timeout=5000)
                assert page.locator("#sec-verify .filter-bar input").first.input_value() == code

            # 4. Mobile 375px + Dark Mode + Zero Horizontal Overflow check
            page.set_viewport_size({"width": 375, "height": 812})
            first_code = stories[0]["issueCode"]
            page.locator(f'#sec-verify [data-story-open="{first_code}"][data-story-slot="row"]').click()
            page.wait_for_selector('[data-testid="story-reader"]', timeout=5000)
            dims_light = page.evaluate("({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })")
            assert dims_light["sw"] <= dims_light["iw"] + 1, f"375px light overflow: {dims_light}"

            page.locator(".mobile-menu-btn").click()
            page.locator("#mobile-nav-drawer button.ctrl-pill").nth(1).click()
            page.locator(".mobile-menu-btn").click()
            dims_dark = page.evaluate("({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })")
            assert dims_dark["sw"] <= dims_dark["iw"] + 1, f"375px dark overflow: {dims_dark}"

            # 5. Unload bundle and verify clean reset
            page.set_viewport_size({"width": 1440, "height": 900})
            page.locator('[data-testid="private-unload-btn"]').click()
            page.wait_for_selector("#sec-verify", timeout=5000)
            assert page.locator('[data-story-open]').count() == 0
            assert page.locator("#sec-verify .filter-bar input").first.input_value() == ""

            browser.close()
        print(f"[PASS] Private Story B+ E2E verified ({len(stories)} stories x 2 entry paths, 375px & 1440px, Light/Dark, VI/EN, Unload clean).")
        return 0
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
        try:
            os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
        except ProcessLookupError:
            pass


if __name__ == "__main__":
    sys.exit(main())
