#!/usr/bin/env python3
"""Generate lightweight HTML redirect stubs (meta refresh 0s + canonical + JS replace)
for all 281 legacy language URLs on GitHub Pages, without adding them to sitemap.xml.
"""
import html
import json
import os
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://mathvoro.com"

# 28 core subpaths that existed in every removed language folder
CORE_SUBPATHS = [
    "",
    "about.html",
    "contact.html",
    "privacy-policy.html",
    "terms.html",
    "games/logic-master.html",
    "games/math-memory.html",
    "games/math-rush.html",
    "games/number-merge.html",
    "games/number-puzzle.html",
    "guides/",
    "guides/brain-training.html",
    "guides/daily-math-practice.html",
    "guides/equation-puzzles.html",
    "guides/how-to-solve-number-puzzles.html",
    "guides/logic-puzzles-for-adults.html",
    "guides/math-brain-teasers.html",
    "guides/math-puzzle-strategies.html",
    "guides/mental-math-practice.html",
    "guides/mental-math-tricks.html",
    "guides/number-puzzle-games-for-kids.html",
    "gaming/",
    "gaming/guides-tips/",
    "gaming/minecraft/",
    "gaming/news/",
    "gaming/article/best-minecraft-seeds/",
    "gaming/article/minecraft-26-4-repeat-trade-key/",
    "gaming/article/minecraft-house-ideas/",
]

EN_TARGET_LANGS = ["en", "fr", "de", "tr", "hi", "id", "ja", "ko", "zh-CN"]
ES_TARGET_LANGS = ["pt"]


def url_to_relfile(url_str):
    path = urlparse(url_str).path.lstrip("/")
    if not path or path.endswith("/"):
        path += "index.html"
    return path


def target_exists(target_url):
    rel = url_to_relfile(target_url)
    return os.path.isfile(os.path.join(ROOT, rel))


def render_stub(target_url, lang="en"):
    esc_url = html.escape(target_url, quote=True)
    js_url = json.dumps(target_url)
    if "#" in target_url:
        js_redirect = f"location.replace({js_url});"
    else:
        js_redirect = f"location.replace({js_url} + location.search + location.hash);"
    return (
        f'<!doctype html>\n'
        f'<html lang="{lang}" dir="ltr">\n'
        f'<head>\n'
        f'<meta charset="utf-8">\n'
        f'<meta name="viewport" content="width=device-width,initial-scale=1">\n'
        f'<meta name="robots" content="noindex,follow">\n'
        f'<meta name="mv-redirect" content="1">\n'
        f'<title>Redirecting — MathVoro</title>\n'
        f'<link rel="canonical" href="{esc_url}">\n'
        f'<meta http-equiv="refresh" content="0;url={esc_url}">\n'
        f'<script>{js_redirect}</script>\n'
        f'</head>\n'
        f'<body>\n'
        f'<p>Redirecting to <a href="{esc_url}">{esc_url}</a>…</p>\n'
        f'</body>\n'
        f'</html>\n'
    )


def build_redirects():
    pairs = []

    # 1. /en/games/ -> /#games
    pairs.append(("en/games/index.html", f"{BASE}/#games", "en"))

    # 2. Removed languages -> exact English root equivalent
    for lang in EN_TARGET_LANGS:
        for sub in CORE_SUBPATHS:
            src_rel = url_to_relfile(f"{BASE}/{lang}/{sub}")
            dst_url = f"{BASE}/{sub}"
            pairs.append((src_rel, dst_url, "en"))

    # 3. Portuguese -> exact Spanish equivalent (/es/*)
    for lang in ES_TARGET_LANGS:
        for sub in CORE_SUBPATHS:
            src_rel = url_to_relfile(f"{BASE}/{lang}/{sub}")
            dst_url = f"{BASE}/es/{sub}"
            pairs.append((src_rel, dst_url, "es"))

    # Verify every single destination exists on disk before writing
    missing = [(src, dst) for src, dst, _ in pairs if not target_exists(dst)]
    if missing:
        raise RuntimeError(f"Missing redirect targets: {missing[:5]}")

    for src_rel, dst_url, dst_lang in pairs:
        out_path = os.path.join(ROOT, src_rel)
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        with open(out_path, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(render_stub(dst_url, dst_lang))

    print(f"Generated {len(pairs)} HTML redirect stubs (all targets verified on disk).")


if __name__ == "__main__":
    build_redirects()
