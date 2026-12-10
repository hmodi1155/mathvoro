#!/usr/bin/env python3
"""Verify all 353 legacy URLs (281 x 301 + 72 x 410) and all 62 live sitemap URLs
against the exact rules in cloudflare/redirect-worker.js.
"""
import os
import re
import sys
import xml.etree.ElementTree as ET
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORKER_JS = os.path.join(ROOT, "cloudflare", "redirect-worker.js")
ORIGIN = "https://mathvoro.com"

# Extract exact regex literals from redirect-worker.js so tests stay 100% in sync with JS.
js_src = open(WORKER_JS, encoding="utf-8").read()

def extract_re(const_name):
    m = re.search(rf"const {const_name}\s*=\s*/(.+?)/([a-z]*);", js_src)
    if not m:
        raise RuntimeError(f"Could not find {const_name} in redirect-worker.js")
    flags = re.IGNORECASE if "i" in m.group(2) else 0
    return re.compile(m.group(1), flags)

GONE_KAKURO_RE = extract_re("GONE_KAKURO_RE")
GONE_EMPTY_GAMING_RE = extract_re("GONE_EMPTY_GAMING_RE")
EN_GAMES_HUB_RE = extract_re("EN_GAMES_HUB_RE")
PT_PREFIX_RE = extract_re("PT_PREFIX_RE")
REMOVED_TO_EN_RE = extract_re("REMOVED_TO_EN_RE")

def clean_path(path):
    p = re.sub(r"/{2,}", "/", path or "/")
    if not p.startswith("/"):
        p = "/" + p
    if p.endswith("/index.html"):
        p = p[: -len("index.html")]
    return p

def resolve_redirect(url_str):
    parsed = urlparse(url_str)
    pathname = parsed.path or "/"
    search = ("?" + parsed.query) if parsed.query else ""

    if GONE_KAKURO_RE.match(pathname) or GONE_EMPTY_GAMING_RE.match(pathname):
        return 410, None

    if EN_GAMES_HUB_RE.match(pathname):
        return 301, f"{ORIGIN}/#games"

    m = PT_PREFIX_RE.match(pathname)
    if m:
        sub = m.group(1) or "/"
        target_path = clean_path("/es" + (sub if sub.startswith("/") else "/" + sub))
        return 301, f"{ORIGIN}{target_path}{search}"

    m = REMOVED_TO_EN_RE.match(pathname)
    if m:
        sub = m.group(1) or "/"
        target_path = clean_path(sub)
        return 301, f"{ORIGIN}{target_path}{search}"

    return 200, None

def target_exists_in_repo(target_url):
    parsed = urlparse(target_url)
    path = parsed.path.lstrip("/")
    if not path or path.endswith("/"):
        path += "index.html"
    return os.path.isfile(os.path.join(ROOT, path))

def main():
    audit_path = r"C:\Users\mish0\.gemini\antigravity\brain\0b59029d-af87-4668-aca5-4fcf341fa6c4\pre_deploy_audit_report.md"
    if not os.path.isfile(audit_path):
        print("Audit report not found, skipping report cross-check.")
        sys.exit(1)

    report = open(audit_path, encoding="utf-8").read()
    urls_410 = re.findall(r"^\|\s*`[^`]+`\s*\|\s*`(https://mathvoro\.com/[^`]*)`\s*\|\s*410 Gone", report, re.M)
    urls_301 = re.findall(r"^\|\s*`[^`]+`\s*\|\s*`(https://mathvoro\.com/[^`]*)`\s*\|\s*`(https://mathvoro\.com/[^`]*)`\s*\|\s*301", report, re.M)

    failures = []

    # 1. Test all 72 410 URLs
    for u in urls_410:
        status, loc = resolve_redirect(u)
        if status != 410 or loc is not None:
            failures.append(f"410 FAIL: {u} -> got ({status}, {loc})")

    # 2. Test all 281 301 URLs (exact destination, target exists on disk, no redirect loop, no //)
    for src, expected_dst in urls_301:
        status, loc = resolve_redirect(src)
        if status != 301 or loc != expected_dst:
            failures.append(f"301 FAIL: {src} -> got ({status}, {loc}), expected (301, {expected_dst})")
            continue
        if re.search(r"https://mathvoro\.com//", loc):
            failures.append(f"DOUBLE SLASH FAIL: {src} -> {loc}")
        if not target_exists_in_repo(loc):
            failures.append(f"TARGET MISSING ON DISK: {src} -> {loc}")
        # Ensure zero redirect loops: feeding target back must return 200 pass-through
        loop_status, loop_loc = resolve_redirect(loc)
        if loop_status != 200:
            failures.append(f"LOOP FAIL: {src} -> {loc} -> ({loop_status}, {loop_loc})")

    # 3. Test all 62 live sitemap URLs (must pass through with 200)
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    live_urls = [
        el.findtext("sm:loc", "", ns)
        for el in ET.parse(os.path.join(ROOT, "sitemap.xml")).getroot().findall("sm:url", ns)
    ]
    for u in live_urls:
        status, loc = resolve_redirect(u)
        if status != 200:
            failures.append(f"LIVE URL BROKEN: {u} -> ({status}, {loc})")

    # 4. Also test query-string preservation & edge cases
    edge_cases = [
        ("https://mathvoro.com/fr/games/math-rush.html?ref=google", 301, "https://mathvoro.com/games/math-rush.html?ref=google"),
        ("https://mathvoro.com/pt/guides/brain-training.html?utm_source=test", 301, "https://mathvoro.com/es/guides/brain-training.html?utm_source=test"),
        ("https://mathvoro.com/en/games", 301, "https://mathvoro.com/#games"),
        ("https://mathvoro.com/ar/about.html", 301, "https://mathvoro.com/about.html"),
        ("https://mathvoro.com/guides/how-to-play-kakuro.html", 410, None),
        ("https://mathvoro.com/es/guides/how-to-play-kakuro.html", 410, None),
        ("https://mathvoro.com/fr/gaming/fortnite/", 410, None),
    ]
    for src, exp_status, exp_loc in edge_cases:
        st, loc = resolve_redirect(src)
        if st != exp_status or loc != exp_loc:
            failures.append(f"EDGE CASE FAIL: {src} -> ({st}, {loc}), expected ({exp_status}, {exp_loc})")

    print(f"Tested 301 URLs: {len(urls_301)}")
    print(f"Tested 410 URLs: {len(urls_410)}")
    print(f"Tested live sitemap URLs: {len(live_urls)}")
    print(f"Tested edge cases: {len(edge_cases)}")
    print(f"Total failures: {len(failures)}")
    for f in failures[:30]:
        print("  ERROR:", f)
    if failures:
        sys.exit(1)

if __name__ == "__main__":
    main()
