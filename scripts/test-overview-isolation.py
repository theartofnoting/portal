#!/usr/bin/env python3
"""Proves the public build holds nothing from an overview packet, and that a private page shows it.

  --synthetic                       CI: invented packet, private build in a temporary folder
  --packet FILE --private HTML      local: the real packet and its private page
  --baseline COMMIT                 local: words this release already publishes are not leaks
  --shots DIR                       optional screenshots at 375 and 1440
The public build in dist/ must exist. Exit 0 pass, 1 leak or failure, 2 missing input."""
import argparse
import functools
import hashlib
import html
import http.server
import importlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
import threading
import unicodedata
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.dont_write_bytecode = True
# Same browser choice as the other E2E suite: CI has Google Chrome, not Playwright's own build.
resolve_launch_kwargs = importlib.import_module("test-private-story-e2e").resolve_launch_kwargs

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
MARKER = "PRIVATE-OVERVIEW-PACKET"
ROUTES = ("tong-quan", "bao-cao", "lo-trinh", "hanh-dong", "kiem-chung")
NOT_ON_HOME = {
    "fund share per apartment": r"Tỷ trọng quỹ|mỗi căn hộ gắn với|Share of (both|common) funds|each unit corresponds",
    "consent headline outside upstream data": r"Ký Phiếu|ký Phiếu đồng thuận đề nghị|Sign the Resident Consensus",
}
failed = 0


PII = re.compile(r"(?<![\d.,])0\d{9}(?!\d)|(?<![\d.,])\d{12}(?!\d)|[\w.+-]+@[\w-]+\.\w+|\b(?:Ông|Bà|Mr|Mrs|Ms)\.?\s+[A-ZĐ]\w+")


def priority(approved):
    """The first configured code that is approved, else the first approved issue."""
    order = re.findall(r"'(\w+)'", (ROOT / "src/homeOrder.js").read_text("utf-8").split("freeze(")[1])
    codes = [i["code"] for i in approved]
    return next((c for c in order if c in codes), codes[0])


def squash(text):
    return re.sub(r"\s+", " ", text.replace("**", "")).strip()


def unapproved_copy():
    """Published sentences without editorial approval. None may be shown on the public home."""
    data = lambda name: json.loads((DIST / f"data/{name}.json").read_text("utf-8"))
    found = set()
    def walk(value):
        if isinstance(value, dict):
            for v in value.values():
                walk(v)
        elif isinstance(value, list):
            for v in value:
                walk(v)
        elif isinstance(value, str):
            # Whole strings and each sentence, so a partly shown paragraph is caught too.
            found.update(s for s in map(squash, [value, *re.split(r"(?<=[.;!?])\s", value)]) if len(s) >= 25)
    overview, groups = data("overview-metrics"), data("issue-groups")
    allowed = overview.pop("notice")
    for part in (overview, data("timeline"), data("resident-actions"), groups["groups"]):
        walk(part)
    approved = [i for i in groups["items"] if i["editorialGate"].get("editorialStatus") == "approved" and i["editorialGate"].get("publishApproved") is True]
    walk([i for i in groups["items"] if i not in approved])
    shown = squash(json.dumps([allowed, approved], ensure_ascii=False))
    return approved, {s for s in found if s not in shown}


def check(name, ok, detail=""):
    global failed
    failed += not ok
    print(("PASS " if ok else "FAIL ") + name + (f": {detail}" if detail and not ok else ""))


def plain(raw):
    text = raw.decode("utf-8", "ignore")
    text = re.sub(r"\\u([0-9a-fA-F]{4})", lambda m: chr(int(m[1], 16)), text)
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", html.unescape(text)))


def leaks(raw, forbidden):
    text = plain(raw)
    return [f for f in forbidden if f in text]


def serve(folder):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(folder)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_port}/"


ap = argparse.ArgumentParser()
ap.add_argument("--synthetic", action="store_true")
ap.add_argument("--packet", type=Path)
ap.add_argument("--private", type=Path)
ap.add_argument("--baseline", help="released commit; words it already publishes are listed and skipped")
ap.add_argument("--shots", type=Path)
args = ap.parse_args()
tmp = tempfile.TemporaryDirectory()
if args.synthetic:
    args.packet, out = Path(tmp.name) / "packet.json", Path(tmp.name) / "page"
    before = {p: p.stat().st_mtime_ns for p in DIST.rglob("*")}
    subprocess.run(["node", "scripts/overview-fixture.mjs", str(args.packet)], cwd=ROOT, check=True)
    base = ["node", "scripts/build-private-overview.mjs", "--packet", str(args.packet), "--sha256"]
    digest = hashlib.sha256(args.packet.read_bytes()).hexdigest()
    run = lambda *a: subprocess.run([*base, *a], cwd=ROOT, capture_output=True, text=True).returncode
    check("wrong packet digest is refused", run("0" * 64, "--out", str(out)) == 1)
    check("output inside the repository is refused", run(digest, "--out", str(ROOT / "dist")) == 1)
    check("private build succeeds", run(digest, "--out", str(out)) == 0)
    check("private build leaves dist untouched", before == {p: p.stat().st_mtime_ns for p in DIST.rglob("*")})
    listed = lambda: {p: p.read_bytes() for p in out.rglob("*") if p.is_file()}
    first = listed()
    check("second build into a used folder is refused and changes nothing", run(digest, "--out", str(out)) == 1 and first == listed())

    gate = lambda d: subprocess.run(["node", "scripts/check-dist-isolation.mjs", str(d)], cwd=ROOT, capture_output=True, text=True)
    check("release gate accepts the public build", gate(DIST).returncode == 0)
    stripped = Path(tmp.name) / "stripped"
    shutil.copytree(out, stripped)
    for f in stripped.rglob("*"):
        if f.is_file():
            f.write_bytes(f.read_bytes().replace(MARKER.encode(), b"X"))
    result = gate(stripped)
    check("release gate refuses a private build without its marker", result.returncode == 1 and MARKER not in result.stderr, result.stderr)
    candidate = json.dumps({"brief": {"text": "Zephyrquill mẫu giả"}}, ensure_ascii=False)
    def tamper(name, change, expect):
        copy = Path(tmp.name) / "copy"
        shutil.copytree(DIST, copy)
        change(copy)
        result = gate(copy)
        check(f"release gate refuses {name}, no marker", result.returncode == 1 and expect in result.stderr, result.stderr)
        shutil.rmtree(copy)
    def edit_json(d):
        f = d / "data/overview-metrics.json"
        data = json.loads(f.read_text("utf-8"))
        data["hero"]["brief"] = "Zephyrquill"
        f.write_text(json.dumps(data, ensure_ascii=False), "utf-8")
    def append(pattern, text):
        def change(d):
            f = next(d.glob(pattern))
            f.write_bytes(f.read_bytes() + text.encode())
        return change
    tamper("an extra JSON file", lambda d: (d / "data/extra.json").write_text(candidate, "utf-8"), "unknown asset data/extra.json")
    tamper("an extra field in public JSON", edit_json, "unknown field $.hero.brief")
    tamper("an extra file under assets", lambda d: (d / "assets/extra.json").write_text(candidate, "utf-8"), "not produced by this source")
    tamper("text added to the script", append("assets/*.js", '\n"Zephyrquill";'), "differs from a clean rebuild")
    tamper("text added to the offline page", append("thevista-portal-standalone.html", "<!-- Zephyrquill -->"), "differs from a clean rebuild")
    tamper("a link", lambda d: (d / "data/link.json").symlink_to(d / "data/timeline.json"), "not a regular file")
    args.private = out / "thevista-portal-standalone.html"
if not args.packet or not args.private or not args.private.is_file() or not (DIST / "index.html").is_file():
    print("Missing dist/, packet or private page.")
    sys.exit(2)

packet = json.loads(args.packet.read_text("utf-8"))
upstream = plain(subprocess.run(["git", "archive", "--format=tar", args.baseline], cwd=ROOT, capture_output=True, check=True).stdout) if args.baseline else ""
norm = lambda t: plain(t.encode())
texts = {norm(s[lang]) for s in packet["statements"] for lang in ("vi", "en")}
hashes = {s["textHash"][lang] for s in packet["statements"] for lang in ("vi", "en")}
already = sorted(t for t in texts if t in upstream)
forbidden = sorted((texts - set(already)) | hashes | {packet["packetId"], MARKER, hashlib.sha256(args.packet.read_bytes()).hexdigest()})
print(f"{len(packet['statements'])} statements, {len(forbidden)} forbidden strings; already in {args.baseline or 'no baseline'}: {already}")

private_text = plain(args.private.read_bytes())
check("control: the scan finds every text in the private page", all(json.dumps(t, ensure_ascii=False)[1:-1] in private_text or t in private_text for t in texts))
files = [p for p in DIST.rglob("*") if p.is_file()]
hits = {str(p.relative_to(DIST)): h for p in files if (h := leaks(p.read_bytes(), forbidden))}
check(f"public build, {len(files)} files: no packet text, id or hash", not hits, str(hits)[:400])
tracked = subprocess.run(["git", "ls-files", "-z"], cwd=ROOT, capture_output=True, text=True).stdout.split("\0")
hits = {f: h for f in filter(None, tracked) if (ROOT / f).is_file() and (h := [x for x in leaks((ROOT / f).read_bytes(), forbidden) if x != MARKER])}
check("tracked repository files: no packet text, id or hash", args.synthetic or not hits, str(hits)[:400])

server, url = serve(DIST)
with sync_playwright() as p:
    browser = p.chromium.launch(**resolve_launch_kwargs())
    for lang in ("vi", "en"):
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        def speak():
            """The app opens in Vietnamese, so English has to be chosen the way a reader does."""
            page.locator(f"header .lang-seg-btn[data-lang='{lang}']").click()
            page.wait_for_function("l => document.documentElement.lang === l", arg=lang)
        seen, bad = [], []
        def tap(route):
            """Reads every response before the page gets it, so none can be missed."""
            address = route.request.url
            seen.append(address)
            if not address.startswith(url):
                bad.append((address, "request to another host"))
                return route.abort()
            try:
                with urllib.request.urlopen(address.split("#")[0]) as response:
                    status, kind, body = response.status, response.headers.get_content_type(), response.read()
            except urllib.error.HTTPError as error:
                status, kind, body = error.code, "text/plain", error.read()
            bad.extend((address, x) for x in leaks(body, forbidden))
            route.fulfill(status=status, content_type=kind, body=body)
        page.route("**/*", tap)
        for route in ROUTES:
            page.goto("about:blank")
            page.goto(f"{url}#/{route}", wait_until="networkidle")
            speak()
            bad.extend((route, x) for x in leaks(page.content().encode(), forbidden))
        kinds = {Path(u.split("?")[0]).suffix for u in seen}
        check(f"public requests [{lang}], {len(set(seen))} URLs incl. JSON and JS: clean", not bad and {".js", ".json"} <= kinds, str(bad)[:300])
        page.goto("about:blank")
        page.goto(f"{url}#/tong-quan", wait_until="networkidle")
        speak()
        home = page.locator(".rx-home").inner_text()
        approved, unapproved = unapproved_copy()
        hits = [s for s in unapproved if s in squash(home)]
        check(f"public home [{lang}] shows none of {len(unapproved)} unapproved published sentences", len(unapproved) > 1000 and not hits, str(hits)[:300])
        track = page.locator('[data-testid="public-track"] li').evaluate_all("n => n.map(x => x.dataset.state)")
        check(f"public home [{lang}] uses the new layout without a packet", track == ["known", "open", "waiting"])
        codes = page.locator('[data-testid="featured-issues"] [data-issue-open]').evaluate_all("n => n.map(x => [x.dataset.issueOpen, x.textContent])")
        titles = {i["code"]: i["publicCopy"]["file1"]["title"] if lang == "vi" else i["publicCopy"]["shareCard"]["headlineEn"] for i in approved}
        check(f"public home [{lang}] opens with the priority issue", codes[0][0] == priority(approved), str(codes))
        check(f"public home [{lang}] has no personal data", not PII.search(home), str(PII.findall(home)))
        check(f"public home [{lang}] leads with three approved issues, in approved words", len(codes) == 3 and all(titles.get(c) == t for c, t in codes), str(codes))
        for name, pattern in NOT_ON_HOME.items():
            check(f"public home [{lang}] has no {name}", not re.search(pattern, home))
        page.unroute_all(behavior="wait")
        page.close()

    # If the priority issue loses its approval, the next approved issue opens the page.
    revoked = json.loads((DIST / "data/issue-groups.json").read_text("utf-8"))
    lead = priority(unapproved_copy()[0])
    next(i for i in revoked["items"] if i["code"] == lead)["editorialGate"]["publishApproved"] = False
    page = browser.new_page()
    page.route("**/data/issue-groups.json*", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(revoked, ensure_ascii=False)))
    page.goto(f"{url}#/tong-quan", wait_until="networkidle")
    codes = page.locator('[data-testid="featured-issues"] [data-issue-open]').evaluate_all("n => n.map(x => x.dataset.issueOpen)")
    check("a priority issue without approval gives way to approved ones", len(codes) == 3 and lead not in codes, str(codes))
    page.unroute_all(behavior="wait")
    page.close()

    for width, height in ((375, 812), (1440, 900)):
        for lang in ("vi", "en"):
            ctx = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce", permissions=["clipboard-read", "clipboard-write"])
            ctx.add_init_script(f"localStorage.setItem('vista_lang','{lang}')")
            page, errors, tag = ctx.new_page(), [], f"private [{width} {lang}] "
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(args.private.resolve().as_uri())
            page.wait_for_selector('[data-testid="overview-track"]')
            title = next(s[lang] for s in packet["statements"] if s["slot"] == "page.title")
            if page.locator(".rx-home h1").inner_text() != title:
                if width < 700:
                    page.locator(".mobile-menu-btn").click()
                    page.locator(".mobile-drawer-prefs .ctrl-pill").first.click()
                    if page.locator("#mobile-nav-drawer").is_visible():
                        page.locator(".mobile-menu-btn").click()
                else:
                    page.get_by_role("button", name="English" if lang == "en" else "Tiếng Việt").first.click()
            page.wait_for_function("t => document.querySelector('.rx-home h1').textContent === t", arg=title)
            page.locator('[data-testid="home-ledger"] summary').click()
            home = page.locator(".rx-home").inner_text()
            page.locator('[data-testid="home-ledger"] summary').click()
            for name, pattern in NOT_ON_HOME.items():
                check(tag + f"no {name}", not re.search(pattern, home))
            states = page.locator("[data-testid=overview-track] li").evaluate_all("n => n.map(x => x.dataset.state)")
            check(tag + "track is known, open, waiting", states == ["known", "open", "waiting"])
            check(tag + "no sideways scroll", page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            check(tag + "one primary button", page.locator("main .btn-primary").count() == 1)
            if args.shots:
                page.evaluate("scrollTo(0,0)")
                page.screenshot(path=str(args.shots / f"overview_{width}_{lang}.png"), full_page=True)
            page.locator(".rx-ask .btn-primary").click()
            page.wait_for_timeout(200)
            copied = page.evaluate("navigator.clipboard.readText()")
            check(tag + "copies three numbered questions", len(re.findall(r"^\d\. ", copied, re.M)) == 3)
            code = next(s for s in packet["statements"] if s["slot"] == "impact.services.source")["sources"][0]["code"]
            page.locator(".rx-impact button").first.click()
            page.wait_for_timeout(400)
            check(tag + "source link opens its record", code in page.locator("body").inner_text())
            check(tag + "no page errors", not errors, str(errors))
            ctx.close()
    browser.close()
server.shutdown()
print(f"{failed} failed")
sys.exit(1 if failed else 0)
