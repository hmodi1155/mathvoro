#!/usr/bin/env python3
"""Browser test for the generated site: game, keyboard, language switch, guides."""
import http.server, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8765
LANGS = ["ar", "en", "es", "fr", "de", "pt", "tr", "hi", "id", "ja"]
IGNORE = ("supabase", "Failed to fetch", "net::ERR", "ERR_NAME_NOT_RESOLVED", "favicon")


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, *args):
        pass


def start_server():
    httpd = socketserver.TCPServer(("", PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def clean_errors(errs):
    out = []
    for e in errs:
        if any(x in e for x in IGNORE):
            continue
        out.append(e)
    return out


def path_for(lang, page=""):
    prefix = "" if lang == "ar" else lang + "/"
    return f"/{prefix}{page}"


def main():
    httpd = start_server()
    failures = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path="/usr/bin/chromium",
                                    args=["--no-sandbox", "--disable-dev-shm-usage"])
        ctx = browser.new_context(viewport={"width": 390, "height": 844})

        for lang in LANGS:
            page = ctx.new_page()
            errs = []
            page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errs.append(str(e)))
            page.goto(f"http://localhost:{PORT}{path_for(lang)}", wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(700)
            title = page.title()
            h1 = page.locator("h1").first.inner_text()
            tiles = page.locator(".tile").count()
            keys = page.locator(".key").count()
            overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
            if not title or len(title) < 10:
                failures.append(f"{lang} home: bad title {title!r}")
            if not h1:
                failures.append(f"{lang} home: no h1")
            if tiles < 20 or keys < 10:
                failures.append(f"{lang} home: tiles={tiles} keys={keys}")
            if overflow > 2:
                failures.append(f"{lang} home: horizontal overflow {overflow}px")
            ce = clean_errors(errs)
            if ce:
                failures.append(f"{lang} home: console errors {ce[:3]}")
            # keyboard test on every second language page
            if lang in ("ar", "en", "ja"):
                # Daily mode has five tiles; type a complete five-character equation.
                for ch in ["1", "+", "2", "=", "3"]:
                    page.keyboard.type(ch)
                page.wait_for_timeout(200)
                filled = page.locator(".tile.filled").count()
                if filled < 5:
                    failures.append(f"{lang} home: keyboard filled only {filled} tiles")
            page.close()

        # guide pages
        for lang in LANGS:
            page = ctx.new_page()
            errs = []
            page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errs.append(str(e)))
            url = f"http://localhost:{PORT}{path_for(lang, 'guides/mental-math-practice.html')}"
            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(300)
            h1 = page.locator("h1").first.inner_text()
            canon = page.locator("link[rel=canonical]").get_attribute("href")
            overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
            if not h1 or len(h1) < 5:
                failures.append(f"{lang} guide: bad h1")
            if "/guides/mental-math-practice.html" not in (canon or ""):
                failures.append(f"{lang} guide: bad canonical {canon}")
            if overflow > 2:
                failures.append(f"{lang} guide: overflow {overflow}px")
            ce = clean_errors(errs)
            if ce:
                failures.append(f"{lang} guide: console errors {ce[:3]}")
            page.close()

        # new SEO articles: one page per language and topic
        new_slugs = [
            "math-brain-teasers",
            "mental-math-tricks",
            "number-puzzle-games-for-kids",
            "logic-puzzles-for-adults",
            "equation-puzzles",
        ]
        for lang in LANGS:
            for slug in new_slugs:
                page = ctx.new_page()
                errs = []
                page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
                page.on("pageerror", lambda e: errs.append(str(e)))
                path = path_for(lang, f"guides/{slug}.html")
                page.goto(f"http://localhost:{PORT}{path}", wait_until="networkidle", timeout=30000)
                page.wait_for_timeout(150)
                if page.locator("h1").count() != 1:
                    failures.append(f"{path}: h1 count {page.locator('h1').count()}")
                canon = page.locator("link[rel=canonical]").get_attribute("href") or ""
                if f"/guides/{slug}.html" not in canon:
                    failures.append(f"{path}: bad canonical {canon}")
                ce = clean_errors(errs)
                if ce:
                    failures.append(f"{path}: console errors {ce[:3]}")
                page.close()

        # hubs and legal
        for path in ["/guides/", "/en/guides/", "/en/about.html", "/en/privacy-policy.html", "/en/contact.html", "/en/terms.html"]:
            page = ctx.new_page()
            errs = []
            page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errs.append(str(e)))
            page.goto(f"http://localhost:{PORT}{path}", wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(300)
            if page.locator("h1").count() != 1:
                failures.append(f"{path}: h1 count {page.locator('h1').count()}")
            ce = clean_errors(errs)
            if ce:
                failures.append(f"{path}: console errors {ce[:3]}")
            page.close()

        # language switch navigation
        page = ctx.new_page()
        page.goto(f"http://localhost:{PORT}/en/index.html", wait_until="networkidle", timeout=30000)
        page.select_option("#languageSelect", "es")
        page.wait_for_url("**/es/index.html", timeout=15000)
        if "/es/" not in page.url:
            failures.append("language switch did not navigate to /es/")
        page.close()

        # switch on guide page
        page = ctx.new_page()
        page.goto(f"http://localhost:{PORT}/en/guides/brain-training.html", wait_until="networkidle", timeout=30000)
        page.select_option("#languageSelect", "ar")
        page.wait_for_url("**/guides/brain-training.html", timeout=15000)
        if "/mathvoro/" in page.url:
            failures.append("guide language switch wrong base")
        page.close()

        browser.close()
    httpd.shutdown()

    print(f"failures={len(failures)}")
    for f in failures:
        print("FAIL", f)
    if failures:
        sys.exit(1)


if __name__ == "__main__":
    main()
