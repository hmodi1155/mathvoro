#!/usr/bin/env python3
"""Safe browser checks for MathVoro; all Supabase API calls are intercepted and mocked."""
import http.server
import json
import os
import socketserver
import sys
import threading
import time
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8765
LANGS = ["ar", "en", "es", "fr", "de", "pt-BR", "tr", "hi", "id", "ja", "ko", "zh-CN"]
FOLDERS = {"ar": "", "pt-BR": "pt"}
SUPABASE_HOST = "ugnjnsgtssecwgrjnzor.supabase.co"

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)
    def log_message(self, *args):
        pass

class ReuseTCPServer(socketserver.TCPServer):
    allow_reuse_address = True

def start_server():
    server = ReuseTCPServer(("127.0.0.1", PORT), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server

def path_for(lang, page=""):
    folder = FOLDERS.get(lang, lang)
    prefix = f"/{folder}/" if folder else "/"
    return prefix + page

def cors_headers():
    return {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "apikey, authorization, content-type, prefer, range, x-client-info",
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS",
        "Access-Control-Max-Age": "86400",
        "Content-Type": "application/json; charset=utf-8",
    }

def mock_response(route, api_calls):
    request = route.request
    parsed = urlparse(request.url)
    path, method = parsed.path, request.method.upper()
    api_calls.append((method, path))
    headers = cors_headers()
    if method == "OPTIONS":
        route.fulfill(status=204, headers=headers, body="")
        return
    if path == "/auth/v1/signup" or path.startswith("/auth/v1/token"):
        now = int(time.time())
        route.fulfill(status=200, headers=headers, body=json.dumps({
            "access_token": "mock-access-token",
            "token_type": "bearer",
            "expires_in": 3600,
            "refresh_token": "mock-refresh-token",
            "user": {
                "id": "12345678-1234-4234-8234-123456789abc",
                "aud": "authenticated",
                "role": "authenticated",
                "email": "",
                "app_metadata": {"provider": "anonymous", "providers": ["anonymous"]},
                "user_metadata": {},
                "created_at": "2026-12-06T00:00:00Z",
            },
            "expires_at": now + 3600,
        }))
        return
    if path == "/auth/v1/user":
        route.fulfill(status=200, headers=headers, body="{}")
        return
    if path.startswith("/rest/v1/leaderboard_") and "challenges" not in path:
        route.fulfill(status=200, headers=headers, body=json.dumps([{
            "rank": 1, "display_name": "Mock Leader", "points": 120,
            "wins": 3, "avg_attempts": 2.3, "avg_time_seconds": 44,
        }]))
        return
    if path.startswith("/rest/v1/leaderboard_challenges_v1"):
        route.fulfill(status=200, headers=headers, body=json.dumps([{
            "display_name": "Mock Leader", "daily_solved": 2, "genius_solved": 1,
            "quick_solved": 4, "total_points": 75,
        }]))
        return
    if path.startswith("/rest/v1/player_wins") and method == "HEAD":
        headers["Content-Range"] = "*/0"
        route.fulfill(status=200, headers=headers, body="")
        return
    if path.startswith("/rest/v1/rpc/"):
        route.fulfill(status=200, headers=headers, body="true")
        return
    if method in ("POST", "PUT", "PATCH", "DELETE"):
        route.fulfill(status=201, headers=headers, body="{}")
        return
    route.fulfill(status=200, headers=headers, body="[]")

def install_routes(context, api_calls):
    def handler(route):
        parsed = urlparse(route.request.url)
        host = parsed.hostname or ""
        if host == SUPABASE_HOST or host.endswith(".supabase.co"):
            mock_response(route, api_calls)
        elif host == "esm.sh" and "@supabase/supabase-js" in parsed.path:
            route.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*", "Content-Type": "application/javascript"}, body="export function createClient(){return {}};")
        elif host == "cdn.jsdelivr.net" and "supabase-js" in parsed.path:
            route.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*", "Content-Type": "application/javascript"}, body="export function createClient(){return {}};")
        elif host == "www.googletagmanager.com":
            route.fulfill(status=200, headers={"Content-Type": "application/javascript"}, body="window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};")
        elif host == "fonts.googleapis.com":
            route.fulfill(status=200, headers={"Content-Type": "text/css"}, body="")
        elif host == "fonts.gstatic.com":
            route.fulfill(status=200, headers={"Content-Type": "font/woff2"}, body="")
        else:
            route.continue_()
    context.route("**/*", handler)

def main():
    server = start_server()
    failures = []
    api_calls = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox", "--disable-dev-shm-usage"])
        context = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1)
        install_routes(context, api_calls)

        # All 12 home pages at phone width: locale, RTL, core game controls, and overflow.
        for lang in LANGS:
            page = context.new_page()
            errors = []
            page.on("console", lambda msg, sink=errors: sink.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda error, sink=errors: sink.append(str(error)))
            url = f"http://127.0.0.1:{PORT}{path_for(lang)}"
            page.goto(url, wait_until="domcontentloaded", timeout=30000)
            page.wait_for_timeout(350)
            title = page.title()
            h1 = page.locator("h1").first.inner_text()
            actual_lang = page.locator("html").get_attribute("lang")
            direction = page.locator("html").get_attribute("dir")
            tiles, keys = page.locator(".tile").count(), page.locator(".key").count()
            overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
            if not title or len(title) < 10:
                failures.append(f"{lang} home: bad title {title!r}")
            if not h1:
                failures.append(f"{lang} home: no H1")
            if actual_lang != lang:
                failures.append(f"{lang} home: html lang {actual_lang!r}")
            if direction != ("rtl" if lang == "ar" else "ltr"):
                failures.append(f"{lang} home: wrong direction {direction!r}")
            if tiles < 30 or keys < 10:
                failures.append(f"{lang} home: tiles={tiles}, keys={keys}")
            if overflow > 2:
                failures.append(f"{lang} home: horizontal overflow {overflow}px")
            if page.locator("#languageSelect option").count() != 12:
                failures.append(f"{lang} home: language selector does not have 12 options")
            # Main navigation remains visible and separated from the game on mobile.
            if not page.locator(".site-header nav").is_visible():
                failures.append(f"{lang} home: mobile navigation hidden")
            if page.locator(".game-shell").bounding_box() and page.locator(".site-header").bounding_box():
                header_bottom = page.locator(".site-header").bounding_box()["y"] + page.locator(".site-header").bounding_box()["height"]
                game_top = page.locator(".game-shell").bounding_box()["y"]
                if game_top < header_bottom:
                    failures.append(f"{lang} home: header overlaps game")
            errors = [e for e in errors if not any(host in e for host in ("googletagmanager.com", "fonts.googleapis.com", "fonts.gstatic.com"))]
            if errors:
                failures.append(f"{lang} home: browser errors {errors[:3]}")
            page.close()

        # Solve the current Daily puzzle in an isolated browser context. The player save,
        # challenge RPC, and leaderboard writes are all intercepted by the mock route.
        play_page = context.new_page()
        play_errors = []
        play_page.on("console", lambda msg: play_errors.append(msg.text) if msg.type == "error" else None)
        play_page.on("pageerror", lambda error: play_errors.append(str(error)))
        play_page.goto(f"http://127.0.0.1:{PORT}/en/index.html", wait_until="domcontentloaded", timeout=30000)
        play_page.wait_for_timeout(450)
        daily_target = play_page.evaluate("target")
        if not daily_target or len(daily_target) != play_page.locator(".tile").count() // 6:
            failures.append("Daily puzzle target length does not match the board")
        play_page.once("dialog", lambda dialog: dialog.accept("Puzzle Tester"))
        play_page.keyboard.type(daily_target)
        play_page.keyboard.press("Enter")
        try:
            play_page.wait_for_function("JSON.parse(localStorage.getItem('cipherState') || '{}').wins >= 1", timeout=6000)
        except Exception:
            failures.append("Daily puzzle did not persist a local win")
        play_page.wait_for_timeout(900)  # allow mocked async leaderboard/challenge calls to settle
        player_writes = [(method, path) for method, path in api_calls if path.startswith("/rest/v1/player_wins") and method == "POST"]
        if not player_writes:
            failures.append(f"Daily win did not exercise the mocked leaderboard write; calls={api_calls[-12:]}")
        play_page.reload(wait_until="domcontentloaded", timeout=30000)
        play_page.wait_for_timeout(500)
        restored_streak = play_page.locator("#streak").inner_text()
        if restored_streak != "1":
            failures.append(f"Daily win/streak did not survive a page reload (streak={restored_streak})")
        if play_errors:
            failures.append(f"Daily game browser errors {play_errors[:4]}")
        play_page.close()

        # Four game modes, Spot the Flaw, and a mock leaderboard/profile flow.
        page = context.new_page()
        errors = []
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(f"http://127.0.0.1:{PORT}/en/index.html", wait_until="domcontentloaded", timeout=30000)
        page.wait_for_timeout(700)
        if not page.locator(".leader-row").filter(has_text="Mock Leader").count():
            failures.append("English home: mocked leaderboard row did not render")
        for lang in LANGS:
            translated = page.evaluate("(locale) => window.mathvoroTranslate('الوقت: 7 ث', locale)", lang)
            if lang != "ar" and (not translated or translated == "الوقت: 7 ث"):
                failures.append(f"{lang}: dynamic time string did not translate")
        daily_tiles = page.locator(".tile").count()
        page.locator('.tab[data-mode="genius"]').click()
        page.wait_for_timeout(150)
        if page.locator(".tile").count() <= daily_tiles:
            failures.append("Genius mode did not build a longer equation")
        page.locator("#quickPlay").click()
        if "active" not in (page.locator("#quickPlay").get_attribute("class") or ""):
            failures.append("Quick mode did not activate")
        page.locator("#practiceToggle").check()
        if not page.locator("#practiceToggle").is_checked():
            failures.append("Free/practice mode toggle did not activate")
        page.locator("#practiceToggle").uncheck()
        page.locator("#spotFlawMode").click()
        if "spot-flaw-active" not in (page.locator("#gameShell").get_attribute("class") or ""):
            failures.append("Spot the Flaw did not activate")
        if not page.locator("#spotFlawPanel").is_visible():
            failures.append("Spot the Flaw panel is not visible")
        # Deterministic no-error puzzle path validates an actual Spot the Flaw completion.
        page.evaluate("window.mathVoroExitSpotFlaw(); Math.random = () => 0")
        page.locator("#spotFlawMode").click()
        page.locator("#spotFlawNoError").click()
        if not page.locator("#spotFlawSolution").is_visible():
            failures.append("Spot the Flaw answer did not complete and reveal its solution")
        if page.locator("#spotFlawRounds").inner_text() != "1":
            failures.append("Spot the Flaw local round counter did not update")
        # The registration flow is exercised against the local mock only.
        page.once("dialog", lambda dialog: dialog.accept("QA Tester"))
        page.locator("#editProfileName").click()
        page.wait_for_timeout(500)
        if "QA Tester" not in page.locator("#profileName").inner_text():
            failures.append("Mock player profile flow did not save the entered name")
        if not any(path == "/auth/v1/signup" for _, path in api_calls):
            failures.append("Mock profile flow did not exercise anonymous signup")
        if not any(path.startswith("/rest/v1/player_profiles") and method == "POST" for method, path in api_calls):
            failures.append("Mock profile flow did not exercise profile upsert")
        for method, path in api_calls:
            if path.startswith("/rest/v1/") and method in ("POST", "PUT", "PATCH", "DELETE"):
                # These writes are intentionally observed only inside the route mock.
                continue
        errors = [e for e in errors if not any(host in e for host in ("googletagmanager.com", "fonts.googleapis.com", "fonts.gstatic.com"))]
        if errors:
            failures.append(f"game/profile browser errors {errors[:5]}")
        page.close()

        # Desktop checks on Arabic RTL and a representative set of locales.
        for lang in ("ar", "en", "pt-BR", "ko", "zh-CN"):
            page = context.new_page()
            page.set_viewport_size({"width": 1440, "height": 1000})
            page.goto(f"http://127.0.0.1:{PORT}{path_for(lang)}", wait_until="domcontentloaded", timeout=30000)
            page.wait_for_timeout(250)
            overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
            if overflow > 2:
                failures.append(f"{lang} desktop: horizontal overflow {overflow}px")
            if page.locator(".site-header nav").is_visible() is False:
                failures.append(f"{lang} desktop: primary nav hidden")
            page.close()

        # All localized guides, legal pages, and Portuguese /pt/ alias.
        for lang in LANGS:
            page = context.new_page()
            page.goto(f"http://127.0.0.1:{PORT}{path_for(lang, 'guides/mental-math-practice.html')}", wait_until="domcontentloaded", timeout=30000)
            if page.locator("h1").count() != 1:
                failures.append(f"{lang} guide: expected one H1")
            if page.locator("html").get_attribute("lang") != lang:
                failures.append(f"{lang} guide: html lang mismatch")
            if lang == "pt-BR" and not page.url.startswith(f"http://127.0.0.1:{PORT}/pt/"):
                failures.append("Portuguese guide is not routed under /pt/")
            if page.locator("link[rel=canonical]").get_attribute("href") is None:
                failures.append(f"{lang} guide: canonical missing")
            page.close()

        # Route switching, including the pt-BR code/folder mapping and Arabic guide path.
        page = context.new_page()
        page.goto(f"http://127.0.0.1:{PORT}/en/index.html", wait_until="domcontentloaded", timeout=30000)
        page.select_option("#languageSelect", "pt-BR")
        page.wait_for_url("**/pt/index.html", timeout=15000)
        if "/pt/index.html" not in page.url:
            failures.append("language switch did not route pt-BR to /pt/")
        page.close()
        page = context.new_page()
        page.goto(f"http://127.0.0.1:{PORT}/en/guides/brain-training.html", wait_until="domcontentloaded", timeout=30000)
        page.select_option("#languageSelect", "ar")
        page.wait_for_url("**/guides/brain-training.html", timeout=15000)
        if "/mathvoro/" in page.url or not page.url.endswith("/guides/brain-training.html"):
            failures.append("guide language switch to Arabic has a wrong path")
        page.close()

        browser.close()
    server.shutdown()
    server.server_close()

    print(f"languages={len(LANGS)} mocked_supabase_requests={len(api_calls)} failures={len(failures)}")
    for failure in failures:
        print("FAIL", failure)
    if failures:
        sys.exit(1)

if __name__ == "__main__":
    main()
