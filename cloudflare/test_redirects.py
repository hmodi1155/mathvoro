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

def clean_path(path):
    result = re.sub(r"/{2,}", "/", path or "/")
    if not result.startswith("/"):
        result = "/" + result
    if result.endswith("/index.html"):
        result = result[:-len("index.html")]
    return result

def resolve_redirect(url_string):
    parsed = urlparse(url_string)
    pathname = parsed.path or "/"
    query = ("?" + parsed.query) if parsed.query else ""

    if CRAWLER_FILES_RE.match(pathname):
        return 200, None
    if GONE_KAKURO_RE.match(pathname) or GONE_EMPTY_GAMING_RE.match(pathname):
        return 410, None
    if EN_GAMES_HUB_RE.match(pathname):
        return 301, f"{ORIGIN}/#games"
    match = REMOVED_TO_EN_RE.match(pathname)
    if match:
        target = clean_path(match.group(1) or "/")
        return 301, f"{ORIGIN}{target}{query}"
    if parsed.hostname and parsed.hostname.lower() == "www.mathvoro.com":
        return 301, f"{ORIGIN}{pathname}{query}"
    return 200, None

def target_exists(url_string):
    parsed = urlparse(url_string)
    path = parsed.path.lstrip("/")
    if not path or path.endswith("/"):
        path += "index.html"
    return os.path.isfile(os.path.join(ROOT, path))

def main():
    failures = []
    namespace = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    sitemap = ET.parse(os.path.join(ROOT, "sitemap.xml")).getroot()
    urls = [item.findtext("sm:loc", "", namespace) for item in sitemap.findall("sm:url", namespace)]

    # Every sitemap URL must be an existing English or Spanish page.
    for url in urls:
        path = urlparse(url).path
        if not url.startswith(ORIGIN + "/"):
            failures.append(f"Non-canonical host in sitemap: {url}")
        if "//" in path:
            failures.append(f"Double slash in sitemap path: {url}")
        if "/gaming/" in path:
            failures.append(f"Gaming URL must not be in sitemap: {url}")
        if re.match(r"^/(?:en|ar|de|fr|pt|tr|hi|id|ja|ko|zh-CN|it)(?:/|$)", path):
            failures.append(f"Legacy language URL in sitemap: {url}")
        if not target_exists(url):
            failures.append(f"Sitemap target missing from repository: {url}")
        status, location = resolve_redirect(url)
        if status != 200:
            failures.append(f"Live sitemap URL redirects unexpectedly: {url} -> ({status}, {location})")

    # Legacy language paths redirect to the English equivalent, preserving query strings.
    cases = [
        ("https://mathvoro.com/en/", 301, "https://mathvoro.com/"),
        ("https://mathvoro.com/fr/games/math-rush.html?ref=google", 301, "https://mathvoro.com/games/math-rush.html?ref=google"),
        ("https://mathvoro.com/pt/guides/brain-training.html?utm_source=test", 301, "https://mathvoro.com/guides/brain-training.html?utm_source=test"),
        ("https://mathvoro.com/ar/about.html", 301, "https://mathvoro.com/about.html"),
        ("https://mathvoro.com/zh-CN/", 301, "https://mathvoro.com/"),
        ("https://mathvoro.com/en/games", 301, "https://mathvoro.com/#games"),
        ("https://mathvoro.com/es/guides/", 200, None),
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

    # Retained Gaming Magazine pages must be noindex, follow and hidden from nav/footer.
    if "X-Robots-Tag" not in js_src or "noindex, follow" not in js_src:
        failures.append("Missing noindex, follow response header for /gaming/ pages")
    if "new HTMLRewriter()" not in js_src or 'a[href*="gaming/"]' not in js_src:
        failures.append("Missing global Gaming Magazine navigation/footer cleanup")
    if "build_gaming_magazine.py" in open(os.path.join(ROOT, "scripts", "build.py"), encoding="utf-8").read():
        failures.append("Core build still invokes Gaming Magazine generator")

    print(f"Checked sitemap URLs: {len(urls)}")
    print(f"Checked redirect cases: {len(cases)}")
    print(f"Failures: {len(failures)}")
    for failure in failures[:30]:
        print("ERROR:", failure)
    if failures:
        raise SystemExit(1)

if __name__ == "__main__":
    main()
