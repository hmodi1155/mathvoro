#!/usr/bin/env python3
"""Static quality gate for the generated MathVoro production site."""
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from urllib.parse import urljoin, urlparse
from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = json.load(open(os.path.join(ROOT, "scripts", "content", "site.json"), encoding="utf-8"))
BASE = SITE["base"].rstrip("/")
LANGS = [item["code"] for item in SITE["languages"]]
EXPECTED_HREFLANGS = set(LANGS + ["x-default"])
ARTICLE_DATA_PATH = os.path.join(ROOT, "scripts", "content", "gaming_articles.json")
try:
    ARTICLE_RECORDS = json.load(open(ARTICLE_DATA_PATH, encoding="utf-8"))
except (OSError, json.JSONDecodeError):
    ARTICLE_RECORDS = []

ENGLISH_ONLY_HREFLANGS = {"en", "x-default"}

def expected_hreflangs_for_path(path):
    norm = path.replace("\\", "/").strip("/")
    parts = norm.split("/") if norm else []
    if norm == "en/games/index.html":
        return ENGLISH_ONLY_HREFLANGS
    if len(parts) in (2, 3) and parts[0] == "games" and not parts[1].endswith(".html") and (len(parts) == 2 or parts[2] == "index.html"):
        return ENGLISH_ONLY_HREFLANGS
    if "gaming" in parts and "article" in parts:
        article_index = parts.index("article")
        if article_index + 1 < len(parts):
            slug = parts[article_index + 1]
            article_langs = {
                item.get("lang") for item in ARTICLE_RECORDS
                if item.get("slug") == slug and item.get("published") and item.get("lang")
            }
            if article_langs:
                return article_langs | {"x-default"}
    return EXPECTED_HREFLANGS

ARABIC_RE = re.compile(r"[\u0600-\u06FF]")

pages = []
indexable_pages = []
for dirpath, dirs, files in os.walk(ROOT):
    dirs[:] = [d for d in dirs if d not in (".git", "scripts", "node_modules", "assets", "__pycache__", "dist")]
    for filename in files:
        if filename.endswith(".html"):
            pages.append(os.path.relpath(os.path.join(dirpath, filename), ROOT))
pages.sort()

errors, warnings = [], []
titles, descriptions = {}, {}

def err(page, message):
    errors.append(f"{page}: {message}")

def file_for_url(url):
    parsed = urlparse(url)
    if parsed.netloc and parsed.netloc != urlparse(BASE).netloc:
        return None
    path = parsed.path.lstrip("/")
    if not path or path.endswith("/"):
        path += "index.html"
    return os.path.normpath(os.path.join(ROOT, path))

def check_local_url(page, url, what):
    if not url:
        err(page, f"missing {what}")
        return
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or parsed.netloc != urlparse(BASE).netloc:
        err(page, f"{what} not on primary origin: {url!r}")
        return
    target = file_for_url(url)
    if target and not os.path.isfile(target):
        err(page, f"{what} has no generated target: {url!r}")

for rel in pages:
    raw = open(os.path.join(ROOT, rel), encoding="utf-8").read()
    soup = BeautifulSoup(raw, "html.parser")
    if rel == "404.html":
        robots = soup.find("meta", attrs={"name": "robots"})
        if not robots or "noindex" not in str(robots.get("content", "")):
            err(rel, "404 page must be noindex")
        continue
    if soup.find("meta", attrs={"name": "mv-redirect"}):
        robots = soup.find("meta", attrs={"name": "robots"})
        if not robots or "noindex" not in str(robots.get("content", "")):
            err(rel, "redirect stub must be noindex")
        canon = soup.find("link", rel="canonical")
        chref = str(canon.get("href", "")) if canon else ""
        check_local_url(rel, chref, "redirect canonical")
        if re.match(r"^https?://[^/]+//", chref):
            err(rel, f"double slash in redirect canonical: {chref!r}")
        refresh = soup.find("meta", attrs={"http-equiv": "refresh"})
        if not refresh or chref not in str(refresh.get("content", "")):
            err(rel, "redirect stub missing matching meta refresh")
        continue
    robots_tag = soup.find("meta", attrs={"name": "robots"})
    is_noindex = bool(robots_tag and "noindex" in str(robots_tag.get("content", "")).lower())
    if not is_noindex:
        indexable_pages.append(rel)
    lang = soup.html.get("lang", "") if soup.html else ""
    if lang not in LANGS:
        err(rel, f"bad html lang {lang!r}")
    title = soup.title.get_text(strip=True) if soup.title else ""
    if not title:
        err(rel, "missing title")
    elif not (10 <= len(title) <= 70):
        warnings.append(f"{rel}: title length {len(title)}")
    elif title in titles and not is_noindex:
        err(rel, f"duplicate title with {titles[title]}")
    if title and not is_noindex:
        titles[title] = rel
    desc_tag = soup.find("meta", attrs={"name": "description"})
    desc = str(desc_tag.get("content", "")).strip() if desc_tag else ""
    if not desc:
        err(rel, "missing description")
    elif not (40 <= len(desc) <= 180):
        warnings.append(f"{rel}: description length {len(desc)}")
    elif desc in descriptions and not is_noindex:
        err(rel, f"duplicate description with {descriptions[desc]}")
    if desc and not is_noindex:
        descriptions[desc] = rel

    canonical_tag = soup.find("link", rel="canonical")
    canonical = str(canonical_tag.get("href", "")) if canonical_tag else ""
    check_local_url(rel, canonical, "canonical")
    if canonical.endswith("index.html"):
        err(rel, f"canonical uses index.html: {canonical}")
    og_url_tag = soup.find("meta", property="og:url")
    og_url = og_url_tag.get("content", "") if og_url_tag else ""
    if og_url != canonical:
        err(rel, f"og:url differs from canonical ({og_url!r})")
    if not soup.find("meta", property="og:image"):
        err(rel, "missing og:image")
    if not soup.find("meta", attrs={"name": "twitter:card"}):
        err(rel, "missing twitter card")
    hreflang_links = [tag for tag in soup.find_all("link", rel="alternate") if tag.get("hreflang")]
    hreflangs = [tag.get("hreflang") for tag in hreflang_links]
    expected_hreflangs = expected_hreflangs_for_path(rel)
    if len(hreflangs) != len(expected_hreflangs) or set(hreflangs) != expected_hreflangs:
        err(rel, f"hreflang set/count mismatch: {hreflangs}; expected {sorted(expected_hreflangs)}")
    for tag in hreflang_links:
        check_local_url(rel, tag.get("href", ""), f"hreflang {tag.get('hreflang')}")
    if len(soup.find_all("h1")) != 1:
        err(rel, f"h1 count {len(soup.find_all('h1'))}")

    for script in soup.find_all("script", type="application/ld+json"):
        try:
            data = json.loads(script.string or script.get_text())
            if not isinstance(data, dict) or ("@type" not in data and "@graph" not in data):
                err(rel, "jsonld without @type/@graph")
            if data.get("@context") != "https://schema.org":
                err(rel, "jsonld missing or invalid @context")
            serialized = json.dumps(data, ensure_ascii=False)
            if "hmodi1155.github.io" in serialized or "mvpreview" in serialized:
                err(rel, "legacy or preview origin in JSON-LD")
        except Exception as exc:
            err(rel, f"jsonld parse error: {exc}")

    if "hmodi1155.github.io" in raw or "mvpreview" in raw:
        err(rel, "legacy or preview origin in HTML")

    # Validate generated same-origin links while leaving true external links alone.
    page_url = urljoin(BASE + "/", rel.replace("\\", "/"))
    for tag in soup.find_all(["a", "link", "script", "img"]):
        href = str(tag.get("href") or tag.get("src") or "").strip()
        if not href or href.startswith(("#", "mailto:", "tel:", "javascript:", "data:")):
            continue
        if "//" in href and not re.match(r"^https?://", href):
            err(rel, f"double slash in link/resource {href!r}")
        if re.match(r"^https?://[^/]+//", href):
            err(rel, f"double slash in absolute URL {href!r}")
        resolved = urljoin(page_url, href)
        parsed = urlparse(resolved)
        if parsed.netloc and parsed.netloc != urlparse(BASE).netloc:
            continue
        target = file_for_url(resolved)
        if target and not os.path.isfile(target):
            err(rel, f"broken local link/resource {href!r}")
    if soup.html and soup.html.get("dir") != "ltr":
        err(rel, f"expected dir='ltr', got {soup.html.get('dir')!r}")
    if "supabase" in raw.lower():
        err(rel, "stray supabase reference in HTML")
    for tag in soup.find_all(["script", "style", "noscript"]):
        tag.decompose()
    # Check visible SEO-facing copy, not hidden translation source blocks.
    if lang != "ar":
        h1_text = " ".join(tag.get_text(" ", strip=True) for tag in soup.find_all("h1"))
        if ARABIC_RE.search(h1_text):
            err(rel, f"Arabic text in {lang} H1")

# Robots must point to the same primary sitemap.
robots_path = os.path.join(ROOT, "robots.txt")
if not os.path.isfile(robots_path):
    err("robots.txt", "missing robots.txt")
else:
    robots = open(robots_path, encoding="utf-8").read()
    if f"Sitemap: {BASE}/sitemap.xml" not in robots:
        err("robots.txt", "sitemap directive does not use the primary domain")
    if "hmodi1155.github.io" in robots or "mvpreview" in robots:
        err("robots.txt", "legacy or preview origin in robots.txt")
    if "Mediapartners-Google" not in robots or "Disallow: /scripts/" not in robots:
        err("robots.txt", "AdSense Mediapartners-Google or /scripts/ disallow missing")

# Source templates can be fetched only to honor their explicit noindex directive.
source_templates = os.path.join(ROOT, "scripts", "templates")
for dirpath, _, filenames in os.walk(source_templates):
    for filename in filenames:
        if not filename.endswith(".html"):
            continue
        rel = os.path.relpath(os.path.join(dirpath, filename), ROOT)
        template = BeautifulSoup(open(os.path.join(dirpath, filename), encoding="utf-8").read(), "html.parser")
        robots_tag = template.find("meta", attrs={"name": "robots"})
        if not robots_tag or "noindex" not in str(robots_tag.get("content", "")):
            err(rel, "source template must be noindex")

# Sitemap must list every indexable generated page on the primary domain.
sitemap_path = os.path.join(ROOT, "sitemap.xml")
if not os.path.isfile(sitemap_path):
    err("sitemap.xml", "missing sitemap")
else:
    try:
        tree = ET.parse(sitemap_path)
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9", "xhtml": "http://www.w3.org/1999/xhtml"}
        urls = tree.getroot().findall("sm:url", ns)
        sitemap_locs = set()
        for item in urls:
            loc_el = item.find("sm:loc", ns)
            loc = loc_el.text if loc_el is not None and loc_el.text else ""
            if not loc.startswith(BASE + "/"):
                err("sitemap.xml", f"non-primary URL {loc!r}")
            sitemap_locs.add(loc)
            target = file_for_url(loc)
            if target and not os.path.isfile(target):
                err("sitemap.xml", f"missing file for {loc}")
            alts = item.findall("xhtml:link", ns)
            codes = [alt.get("hreflang") for alt in alts]
            expected_sitemap_hreflangs = expected_hreflangs_for_path(urlparse(loc).path.lstrip("/"))
            if len(codes) != len(expected_sitemap_hreflangs) or set(codes) != expected_sitemap_hreflangs:
                err("sitemap.xml", f"{loc} hreflang set/count mismatch: {codes}; expected {sorted(expected_sitemap_hreflangs)}")
            for alt in alts:
                check_local_url("sitemap.xml", alt.get("href", ""), f"alternate {alt.get('hreflang')}")
        expected_pages = set(indexable_pages)
        listed_paths = {os.path.relpath(target, ROOT) for url in sitemap_locs if (target := file_for_url(url)) is not None}
        missing_sitemap = sorted(expected_pages - listed_paths)
        extra_sitemap = sorted(listed_paths - expected_pages)
        if missing_sitemap:
            err("sitemap.xml", f"indexable HTML missing from sitemap: {missing_sitemap[:12]}")
        if extra_sitemap:
            err("sitemap.xml", f"sitemap points to non-indexable HTML: {extra_sitemap[:12]}")
    except Exception as exc:
        err("sitemap.xml", f"parse error: {exc}")

print(f"pages={len(pages)} languages={len(LANGS)} hreflangs={len(EXPECTED_HREFLANGS)}")
print(f"errors={len(errors)} warnings={len(warnings)}")
for message in errors[:200]:
    print("ERROR", message)
for message in warnings[:40]:
    print("WARN", message)
if errors:
    sys.exit(1)
