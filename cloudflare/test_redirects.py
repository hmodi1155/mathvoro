#!/usr/bin/env python3
"""Validate MathVoro's current English/Spanish redirects and sitemap."""
import os
import re
import xml.etree.ElementTree as ET
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORKER_JS = os.path.join(ROOT, "cloudflare", "redirect-worker.js")
ORIGIN = "https://mathvoro.com"

js_src = open(WORKER_JS, encoding="utf-8").read()

def extract_re(const_name):
    match = re.search(rf"const {const_name}\s*=\s*/(.+?)/([a-z]*);", js_src)
    if not match:
        raise RuntimeError(f"Could not find {const_name} in redirect-worker.js")
    flags = re.IGNORECASE if "i" in match.group(2) else 0
    return re.compile(match.group(1), flags)

CRAWLER_FILES_RE = extract_re("CRAWLER_FILES_RE")
GONE_KAKURO_RE = extract_re("GONE_KAKURO_RE")
GONE_EMPTY_GAMING_RE = extract_re("GONE_EMPTY_GAMING_RE")
EN_GAMES_HUB_RE = extract_re("EN_GAMES_HUB_RE")
REMOVED_TO_EN_RE = extract_re("REMOVED_TO_EN_RE")
EMPTY_GAMING_CATEGORY_RE = extract_re("EMPTY_GAMING_CATEGORY_RE")

LEGACY_GAME_REDIRECTS = [
    (re.compile(m.group(1), re.IGNORECASE if "i" in m.group(2) else 0), m.group(3))
    for m in re.finditer(r"\{\s*re:\s*/(.+?)/([a-z]*),\s*target:\s*'([^']+)'\s*\}", js_src)
]

def clean_path(path):
    result = re.sub(r"/{2,}", "/", path or "/")
    if not result.startswith("/"):
        result = "/" + result
    if result.endswith("/index.html"):
        result = result[:-len("index.html")]
    return result

def match_legacy_game_target(pathname):
    for regex, target in LEGACY_GAME_REDIRECTS:
        if regex.match(pathname):
            return target
    return None

def resolve_redirect(url_string):
    parsed = urlparse(url_string)
    pathname = parsed.path or "/"
    query = ("?" + parsed.query) if parsed.query else ""

    if CRAWLER_FILES_RE.match(pathname):
        return 200, None
    if GONE_KAKURO_RE.match(pathname) or GONE_EMPTY_GAMING_RE.match(pathname):
        return 410, None
    legacy_target = match_legacy_game_target(pathname)
    if legacy_target:
        return 301, f"{ORIGIN}{legacy_target}{query}"
    if EN_GAMES_HUB_RE.match(pathname):
        return 301, f"{ORIGIN}/#games"
    match = REMOVED_TO_EN_RE.match(pathname)
    if match:
        cleaned = clean_path(match.group(1) or "/")
        target = match_legacy_game_target(cleaned) or cleaned
        return 301, f"{ORIGIN}{target}{query}"
    if parsed.hostname and parsed.hostname.lower() == "www.mathvoro.com":
        return 301, f"{ORIGIN}{pathname}{query}"
    return 200, None

def target_file(url_string):
    parsed = urlparse(url_string)
    path = parsed.path.lstrip("/")
    if not path or path.endswith("/"):
        path += "index.html"
    return os.path.join(ROOT, path)

def main():
    failures = []
    namespace = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    sitemap = ET.parse(os.path.join(ROOT, "sitemap.xml")).getroot()
    urls = [item.findtext("sm:loc", "", namespace) for item in sitemap.findall("sm:url", namespace)]

    # Every sitemap URL must be a live, indexable English or Spanish page.
    for url in urls:
        parsed = urlparse(url)
        path = parsed.path
        if not url.startswith(ORIGIN + "/"):
            failures.append(f"Non-canonical host in sitemap: {url}")
        if parsed.query:
            failures.append(f"Parameterized URL in sitemap: {url}")
        if "//" in path:
            failures.append(f"Double slash in sitemap path: {url}")
        if re.match(r"^/(?:en|ar|de|fr|pt|tr|hi|id|ja|ko|zh-CN|it)(?:/|$)", path):
            failures.append(f"Legacy language URL in sitemap: {url}")
        if EMPTY_GAMING_CATEGORY_RE.match(path):
            failures.append(f"Empty noindex gaming category must not be in sitemap: {url}")
        fpath = target_file(url)
        if not os.path.isfile(fpath):
            failures.append(f"Sitemap target missing from repository: {url}")
        else:
            html = open(fpath, encoding="utf-8").read()
            if re.search(r'<meta[^>]+name=["\']robots["\'][^>]+noindex', html, re.I):
                failures.append(f"Noindex page found in sitemap: {url}")
        status, location = resolve_redirect(url)
        if status != 200:
            failures.append(f"Live sitemap URL redirects unexpectedly: {url} -> ({status}, {location})")

    # Redirects & pass-through cases.
    cases = [
        ("https://mathvoro.com/es/queens-unlimited/", 301, "https://mathvoro.com/es/games/queens-unlimited/"),
        ("https://mathvoro.com/es/queens-unlimited", 301, "https://mathvoro.com/es/games/queens-unlimited/"),
        ("https://mathvoro.com/queens-unlimited/", 301, "https://mathvoro.com/games/queens-unlimited/"),
        ("https://mathvoro.com/tango-unlimited/", 301, "https://mathvoro.com/games/tango-unlimited/"),
        ("https://mathvoro.com/tango-unlimited", 301, "https://mathvoro.com/games/tango-unlimited/"),
        ("https://mathvoro.com/es/tango-unlimited/", 301, "https://mathvoro.com/es/games/tango-unlimited/"),
        ("https://mathvoro.com/strands-unlimited/", 301, "https://mathvoro.com/"),
        ("https://mathvoro.com/strands-unlimited", 301, "https://mathvoro.com/"),
        ("https://mathvoro.com/es/strands-unlimited/", 301, "https://mathvoro.com/es/"),
        ("https://mathvoro.com/crossmath/", 301, "https://mathvoro.com/games/crossmath/"),
        ("https://mathvoro.com/en/", 301, "https://mathvoro.com/"),
        ("https://mathvoro.com/fr/games/math-rush.html?ref=google", 301, "https://mathvoro.com/games/math-rush.html?ref=google"),
        ("https://mathvoro.com/pt/guides/brain-training.html?utm_source=test", 301, "https://mathvoro.com/guides/brain-training.html?utm_source=test"),
        ("https://mathvoro.com/ar/about.html", 301, "https://mathvoro.com/about.html"),
        ("https://mathvoro.com/zh-CN/", 301, "https://mathvoro.com/"),
        ("https://mathvoro.com/en/games", 301, "https://mathvoro.com/#games"),
        ("https://mathvoro.com/es/guides/", 200, None),
        ("https://mathvoro.com/gaming/guides-tips/", 200, None),
        ("https://mathvoro.com/es/gaming/guides-tips/", 200, None),
        ("https://mathvoro.com/gaming/article/minecraft-house-ideas/", 200, None),
        ("https://mathvoro.com/guides/how-to-play-kakuro.html", 410, None),
        ("https://mathvoro.com/es/guides/how-to-play-kakuro.html", 410, None),
        ("https://mathvoro.com/fr/gaming/fortnite/", 410, None),
        ("https://www.mathvoro.com/games/kakuro/", 301, "https://mathvoro.com/games/kakuro/"),
        ("https://mathvoro.com/robots.txt", 200, None),
        ("https://mathvoro.com/ads.txt", 200, None),
        ("https://mathvoro.com/sitemap.xml", 200, None),
    ]
    for source, expected_status, expected_location in cases:
        status, location = resolve_redirect(source)
        if (status, location) != (expected_status, expected_location):
            failures.append(f"Redirect mismatch: {source} -> ({status}, {location}), expected ({expected_status}, {expected_location})")

    # Populated gaming pages must NOT match EMPTY_GAMING_CATEGORY_RE; empty ones MUST match.
    for pop in ["/gaming/", "/gaming/minecraft/", "/gaming/guides-tips/", "/gaming/news/", "/gaming/article/minecraft-house-ideas/", "/es/gaming/guides-tips/"]:
        if EMPTY_GAMING_CATEGORY_RE.match(pop):
            failures.append(f"Populated gaming path wrongly matched noindex regex: {pop}")
    for emp in ["/gaming/reviews/", "/gaming/valorant/", "/gaming/pubg/", "/gaming/fortnite/", "/gaming/roblox/", "/gaming/gta/",
                "/es/gaming/reviews/", "/es/gaming/valorant/", "/es/gaming/pubg/", "/es/gaming/fortnite/", "/es/gaming/roblox/", "/es/gaming/gta/"]:
        if not EMPTY_GAMING_CATEGORY_RE.match(emp):
            failures.append(f"Empty gaming category missed noindex regex: {emp}")

    print(f"Checked sitemap URLs: {len(urls)}")
    print(f"Checked redirect cases: {len(cases)}")
    print(f"Failures: {len(failures)}")
    for failure in failures[:30]:
        print("ERROR:", failure)
    if failures:
        raise SystemExit(1)

if __name__ == "__main__":
    main()
