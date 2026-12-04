#!/usr/bin/env python3
"""Static quality gate for the generated MathVoro site."""
import json, os, re, sys, xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://hmodi1155.github.io/mathvoro"
LANGS = ["ar", "en", "es", "fr", "de", "pt", "tr", "hi", "id", "ja"]
ARABIC_RE = re.compile(r"[\u0600-\u06FF]")

pages = []
for dirpath, dirs, files in os.walk(ROOT):
    dirs[:] = [d for d in dirs if d not in (".git", "scripts", "node_modules", "assets")]
    for f in files:
        if f.endswith(".html"):
            pages.append(os.path.relpath(os.path.join(dirpath, f), ROOT))
pages.sort()

errors = []
warnings = []
titles = {}
descs = {}

def err(page, msg):
    errors.append(f"{page}: {msg}")

for rel in pages:
    raw = open(os.path.join(ROOT, rel), encoding="utf-8").read()
    soup = BeautifulSoup(raw, "html.parser")
    lang = soup.html.get("lang", "")
    if rel == "404.html":
        continue
    if lang not in LANGS:
        err(rel, f"bad html lang {lang!r}")
    title = soup.title.string.strip() if soup.title and soup.title.string else ""
    if not title:
        err(rel, "missing title")
    elif not (10 <= len(title) <= 70):
        warnings.append(f"{rel}: title length {len(title)}")
    desc = soup.find("meta", attrs={"name": "description"})
    desc = desc.get("content", "").strip() if desc else ""
    if not desc:
        err(rel, "missing description")
    elif not (40 <= len(desc) <= 180):
        warnings.append(f"{rel}: description length {len(desc)}")
    if title in titles:
        err(rel, f"duplicate title with {titles[title]}")
    titles[title] = rel
    if desc in descs:
        err(rel, f"duplicate description with {descs[desc]}")
    descs[desc] = rel
    canonical = soup.find("link", rel="canonical")
    canonical = canonical.get("href", "") if canonical else ""
    if not canonical.startswith(BASE + "/"):
        err(rel, f"bad canonical {canonical!r}")
    elif canonical.endswith("index.html"):
        err(rel, f"canonical uses index.html {canonical}")
    hreflangs = [l.get("hreflang") for l in soup.find_all("link", rel="alternate") if l.get("hreflang")]
    if len(hreflangs) != 11 or "x-default" not in hreflangs:
        err(rel, f"hreflang count {len(hreflangs)}")
    if not soup.find("meta", property="og:image"):
        err(rel, "missing og:image")
    if not soup.find("meta", property="og:url"):
        err(rel, "missing og:url")
    if not soup.find("meta", attrs={"name": "twitter:card"}):
        err(rel, "missing twitter card")
    h1s = soup.find_all("h1")
    if len(h1s) != 1:
        err(rel, f"h1 count {len(h1s)}")
    for s in soup.find_all("script", type="application/ld+json"):
        try:
            data = json.loads(s.string or "")
            if "@type" not in data and "@graph" not in data:
                err(rel, "jsonld without @type/@graph")
        except Exception as e:
            err(rel, f"jsonld parse error: {e}")
    # Arabic leakage outside the language selector
    body = soup.find("body")
    if body:
        for tag in body.find_all(["script", "style", "noscript"]):
            tag.decompose()
        for sel in body.find_all("select"):
            sel.decompose()
        text = body.get_text(" ", strip=True)
        if lang != "ar" and ARABIC_RE.search(text):
            sample = ARABIC_RE.findall(text)[:5]
            err(rel, f"Arabic text in {lang} page ({len(ARABIC_RE.findall(text))} chars) {sample}")
    # internal links
    for a in soup.find_all("a", href=True):
        href = a["href"]
        if href.startswith(("http://", "https://", "mailto:", "#", "javascript:")):
            continue
        target = href.split("#")[0].split("?")[0]
        if not target:
            continue
        p = os.path.normpath(os.path.join(os.path.dirname(os.path.join(ROOT, rel)), target))
        if target.endswith("/"):
            p = os.path.join(p, "index.html")
        if not os.path.exists(p):
            err(rel, f"broken link {href}")

# sitemap
tree = ET.parse(os.path.join(ROOT, "sitemap.xml"))
ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9", "xhtml": "http://www.w3.org/1999/xhtml"}
urls = tree.getroot().findall("sm:url", ns)
sitemap_locs = set()
for u in urls:
    loc = u.find("sm:loc", ns).text
    sitemap_locs.add(loc)
    path = urlparse(loc).path.replace("/mathvoro/", "", 1)
    f = path + "index.html" if path.endswith("/") or path == "" else path
    if not os.path.exists(os.path.join(ROOT, f)):
        errors.append(f"sitemap: missing file for {loc}")
    alts = u.findall("xhtml:link", ns)
    if len(alts) != 11:
        errors.append(f"sitemap: {loc} has {len(alts)} alternates")
print(f"pages={len(pages)} sitemap_urls={len(urls)}")
print(f"errors={len(errors)} warnings={len(warnings)}")
for e in errors:
    print("ERROR", e)
for w in warnings[:40]:
    print("WARN", w)
if errors:
    sys.exit(1)
