#!/usr/bin/env python3
"""Zero-dependency static SEO and technical quality audit for MathVoro."""
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from collections import defaultdict
from html.parser import HTMLParser
from urllib.parse import urljoin, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = json.load(open(os.path.join(ROOT, "scripts", "content", "site.json"), encoding="utf-8"))
BASE = SITE["base"].rstrip("/")
LANGS = [item["code"] for item in SITE["languages"]]
EXPECTED_12_HREFLANGS = set(LANGS + ["x-default"])
ENGLISH_ONLY_HREFLANGS = {"en", "x-default"}
CRAWL_PREFIXES = ("http://", "https://")
ARTICLE_DATA_PATH = os.path.join(ROOT, "scripts", "content", "gaming_articles.json")
try:
    ARTICLE_RECORDS = json.load(open(ARTICLE_DATA_PATH, encoding="utf-8"))
except (OSError, json.JSONDecodeError):
    ARTICLE_RECORDS = []


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.html_attrs = {}
        self.title = ""
        self._in_title = False
        self.metas = []
        self.links = []
        self.headings = []
        self._cur_h = None
        self._cur_h_text = []
        self.imgs = []
        self.anchors = []
        self.scripts = []
        self.jsonlds = []
        self._in_jsonld = False
        self._jsonld_buf = []
        self.visible_text = []
        self._in_body = False
        self._skip = 0
        self.viewport = ""
        self.has_ga = False

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if tag == "html":
            self.html_attrs = d
        elif tag == "title":
            self._in_title = True
        elif tag == "meta":
            self.metas.append(d)
            if (d.get("name") or "").lower() == "viewport":
                self.viewport = d.get("content", "")
        elif tag == "link":
            self.links.append(d)
        elif tag in ("h1", "h2", "h3", "h4", "h5", "h6"):
            self._cur_h = tag
            self._cur_h_text = []
        elif tag == "img":
            self.imgs.append(d)
        elif tag == "a":
            self.anchors.append(d)
        elif tag == "script":
            self.scripts.append(d)
            if (d.get("type") or "").lower() == "application/ld+json":
                self._in_jsonld = True
                self._jsonld_buf = []
            if "googletagmanager.com/gtag/js" in (d.get("src") or ""):
                self.has_ga = True
            self._skip += 1
        elif tag in ("style", "noscript"):
            self._skip += 1
        elif tag == "body":
            self._in_body = True

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        elif tag in ("h1", "h2", "h3", "h4", "h5", "h6") and self._cur_h == tag:
            self.headings.append((tag, " ".join("".join(self._cur_h_text).split())))
            self._cur_h = None
        elif tag == "script":
            if self._in_jsonld:
                self.jsonlds.append("".join(self._jsonld_buf))
                self._in_jsonld = False
            self._skip = max(0, self._skip - 1)
        elif tag in ("style", "noscript"):
            self._skip = max(0, self._skip - 1)
        elif tag == "body":
            self._in_body = False

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self._cur_h:
            self._cur_h_text.append(data)
        if self._in_jsonld:
            self._jsonld_buf.append(data)
        if self._in_body and self._skip == 0 and data:
            self.visible_text.append(data)


def expected_hreflangs_for_path(rel_path):
    norm = rel_path.replace("\\", "/").strip("/")
    parts = norm.split("/") if norm else []
    if norm == "en/games/index.html":
        return ENGLISH_ONLY_HREFLANGS
    if len(parts) == 3 and parts[0] == "games" and parts[2] == "index.html":
        return ENGLISH_ONLY_HREFLANGS
    if "gaming" in parts and "article" in parts:
        article_index = parts.index("article")
        if article_index + 1 < len(parts):
            slug = parts[article_index + 1]
            article_langs = {
                item.get("lang")
                for item in ARTICLE_RECORDS
                if item.get("slug") == slug and item.get("published") and item.get("lang")
            }
            if article_langs:
                return article_langs | {"x-default"}
    return EXPECTED_12_HREFLANGS


def file_for_url(url):
    parsed = urlparse(url)
    if parsed.netloc and parsed.netloc != urlparse(BASE).netloc:
        return None
    path = parsed.path.lstrip("/")
    if not path or path.endswith("/"):
        path += "index.html"
    return os.path.normpath(os.path.join(ROOT, path))


def check_jsonld_obj(rel, obj, errors):
    if not isinstance(obj, dict):
        errors.append(f"{rel}: JSON-LD root is not an object")
        return
    if obj.get("@context") != "https://schema.org":
        errors.append(f"{rel}: JSON-LD missing or invalid @context ({obj.get('@context')!r})")
    if "@type" not in obj and "@graph" not in obj:
        errors.append(f"{rel}: JSON-LD without @type/@graph")
    serialized = json.dumps(obj, ensure_ascii=False)
    if "hmodi1155.github.io" in serialized or "mvpreview" in serialized:
        errors.append(f"{rel}: legacy/preview origin in JSON-LD")
    lower = serialized.lower()
    if '"aggregaterating"' in lower or '"review"' in lower:
        errors.append(f"{rel}: disallowed aggregateRating or review in JSON-LD")


def main():
    pages = []
    for dirpath, dirs, files in os.walk(ROOT):
        dirs[:] = [
            d
            for d in dirs
            if d not in (".git", "scripts", "node_modules", "assets", "__pycache__", "dist")
        ]
        for filename in files:
            if filename.endswith(".html"):
                pages.append(
                    os.path.relpath(os.path.join(dirpath, filename), ROOT).replace("\\", "/")
                )
    pages.sort()

    errors = []
    warnings = []
    titles = defaultdict(list)
    descriptions = defaultdict(list)
    indexable_pages = []
    page_canon = {}
    page_hreflangs = {}
    inbound = defaultdict(set)

    for rel in pages:
        raw = open(os.path.join(ROOT, rel), encoding="utf-8").read()
        p = PageParser()
        p.feed(raw)
        metas_name = {(m.get("name") or "").lower(): (m.get("content") or "") for m in p.metas if m.get("name")}
        metas_prop = {(m.get("property") or "").lower(): (m.get("content") or "") for m in p.metas if m.get("property")}

        if rel == "404.html":
            robots = metas_name.get("robots", "").lower()
            if "noindex" not in robots:
                errors.append("404.html: must have noindex")
            for tag_list, attr in ((p.links, "href"), (p.imgs, "src"), (p.scripts, "src")):
                for d in tag_list:
                    val = (d.get(attr) or "").strip()
                    if val and not val.startswith(("/", "http://", "https://", "data:")):
                        errors.append(f"404.html: relative asset URL {val!r} should be root-relative '/'")
            continue

        robots = metas_name.get("robots", "").lower()
        is_noindex = "noindex" in robots
        if not is_noindex:
            indexable_pages.append(rel)

        lang = p.html_attrs.get("lang", "")
        hdir = p.html_attrs.get("dir", "")
        if lang not in LANGS:
            errors.append(f"{rel}: bad html lang {lang!r}")
        if lang == "ar" and hdir != "rtl":
            errors.append(f"{rel}: Arabic page must have dir='rtl' (got {hdir!r})")
        elif lang != "ar" and hdir != "ltr":
            errors.append(f"{rel}: non-Arabic page must have dir='ltr' (got {hdir!r})")

        if "user-scalable=no" in p.viewport.lower() or "maximum-scale=1" in p.viewport.lower():
            errors.append(f"{rel}: viewport restricts zoom ({p.viewport!r})")

        title = " ".join(p.title.split())
        if not title:
            errors.append(f"{rel}: missing title")
        elif not is_noindex:
            titles[title].append(rel)
            if len(title) > 65:
                warnings.append(f"{rel}: title length {len(title)} > 65 ({title!r})")

        desc = metas_name.get("description", "").strip()
        if not desc:
            errors.append(f"{rel}: missing description")
        elif not is_noindex:
            descriptions[desc].append(rel)
            if len(desc) > 165:
                warnings.append(f"{rel}: description length {len(desc)} > 165")

        canons = [l.get("href", "") for l in p.links if "canonical" in (l.get("rel", "").lower().split())]
        if len(canons) != 1:
            errors.append(f"{rel}: canonical count {len(canons)}")
            canonical = ""
        else:
            canonical = canons[0]
            expected_url = BASE + "/" + (rel[: -len("index.html")] if rel.endswith("index.html") else rel)
            if canonical != expected_url:
                errors.append(f"{rel}: canonical {canonical!r} != expected {expected_url!r}")
            if canonical.endswith("index.html"):
                errors.append(f"{rel}: canonical ends with index.html")
            page_canon[rel] = canonical

        if not is_noindex:
            # Open Graph & Twitter checks
            required_og = (
                "og:type",
                "og:site_name",
                "og:title",
                "og:description",
                "og:url",
                "og:image",
                "og:image:width",
                "og:image:height",
                "og:image:alt",
                "og:locale",
            )
            for k in required_og:
                if not metas_prop.get(k):
                    errors.append(f"{rel}: missing {k}")
            if canonical and metas_prop.get("og:url") != canonical:
                errors.append(f"{rel}: og:url {metas_prop.get('og:url')!r} != canonical {canonical!r}")
            og_img = metas_prop.get("og:image", "")
            if og_img.lower().endswith(".svg"):
                errors.append(f"{rel}: og:image uses .svg ({og_img!r}); must be raster")

            for k in ("twitter:card", "twitter:title", "twitter:description", "twitter:image"):
                if not metas_name.get(k):
                    errors.append(f"{rel}: missing {k}")
            tw_img = metas_name.get("twitter:image", "")
            if tw_img.lower().endswith(".svg"):
                errors.append(f"{rel}: twitter:image uses .svg ({tw_img!r}); must be raster")

            # Hreflang cluster checks
            hls = [
                (l.get("hreflang", ""), l.get("href", ""))
                for l in p.links
                if "alternate" in (l.get("rel", "").lower().split()) and l.get("hreflang")
            ]
            expected_hl = expected_hreflangs_for_path(rel)
            codes = [c for c, _ in hls]
            if len(codes) != len(expected_hl) or set(codes) != expected_hl:
                errors.append(f"{rel}: hreflang mismatch {sorted(codes)} != expected {sorted(expected_hl)}")
            page_hreflangs[rel] = hls
            hl_map = dict(hls)
            if "x-default" not in hl_map:
                errors.append(f"{rel}: missing hreflang x-default")
            if canonical and canonical not in hl_map.values():
                errors.append(f"{rel}: missing self-referencing hreflang")
            for code, href in hls:
                tf = file_for_url(href)
                if not tf or not os.path.isfile(tf):
                    errors.append(f"{rel}: hreflang {code} points to missing file {href!r}")

            # Heading hierarchy
            h1s = [h for h in p.headings if h[0] == "h1"]
            if len(h1s) != 1:
                errors.append(f"{rel}: h1 count {len(h1s)}")
            prev_lvl = 0
            for tag, txt in p.headings:
                lvl = int(tag[1])
                if prev_lvl and lvl > prev_lvl + 1:
                    warnings.append(f"{rel}: heading jump h{prev_lvl}->h{lvl} ({txt[:40]!r})")
                    break
                prev_lvl = lvl

            # Images
            for img in p.imgs:
                src = img.get("src", "")
                if "alt" not in img:
                    errors.append(f"{rel}: img missing alt ({src!r})")
                if not img.get("width") or not img.get("height"):
                    errors.append(f"{rel}: img missing width/height ({src!r})")

            # JSON-LD
            if not p.jsonlds:
                errors.append(f"{rel}: missing JSON-LD")
            for idx, block in enumerate(p.jsonlds):
                try:
                    obj = json.loads(block)
                    check_jsonld_obj(rel, obj, errors)
                except Exception as exc:
                    errors.append(f"{rel}: JSON-LD[{idx}] parse error: {exc}")

            # Analytics check (inline G-RD1XVSEEF1, lang.js, or i18n.js)
            has_analytics = (
                "G-RD1XVSEEF1" in raw
                or any("lang.js" in (s.get("src") or "") or "i18n.js" in (s.get("src") or "") for s in p.scripts)
            )
            if not has_analytics:
                errors.append(f"{rel}: missing analytics (GA4 / lang.js / i18n.js)")

            # Literal undefined check in visible body text
            body_text = " ".join(p.visible_text)
            if re.search(r"\bundefined\b", body_text):
                errors.append(f"{rel}: literal 'undefined' found in visible body text")

        if "hmodi1155.github.io" in raw or "mvpreview" in raw:
            errors.append(f"{rel}: legacy/preview origin in HTML")

        # Validate same-origin links and non-canonical index.html anchors
        page_url = urljoin(BASE + "/", rel)
        for a in p.anchors:
            href = (a.get("href") or "").strip()
            if not href or href.startswith(("#", "mailto:", "tel:", "javascript:", "data:")):
                continue
            if "index.html" in href:
                errors.append(f"{rel}: non-canonical anchor href {href!r}")
            resolved = urljoin(page_url, href)
            parsed = urlparse(resolved)
            if parsed.netloc and parsed.netloc != urlparse(BASE).netloc:
                continue
            target = file_for_url(resolved)
            if target:
                if not os.path.isfile(target):
                    errors.append(f"{rel}: broken local anchor {href!r}")
                else:
                    trel = os.path.relpath(target, ROOT).replace("\\", "/")
                    inbound[trel].add(rel)

        for tag_list, attr in ((p.links, "href"), (p.scripts, "src"), (p.imgs, "src")):
            for d in tag_list:
                href = (d.get(attr) or "").strip()
                if not href or href.startswith(("#", "mailto:", "tel:", "javascript:", "data:")):
                    continue
                resolved = urljoin(page_url, href)
                parsed = urlparse(resolved)
                if parsed.netloc and parsed.netloc != urlparse(BASE).netloc:
                    continue
                target = file_for_url(resolved)
                if target and not os.path.isfile(target):
                    errors.append(f"{rel}: broken local asset {href!r}")

    for t, ps in titles.items():
        if len(ps) > 1:
            errors.append(f"duplicate title {t!r} across {ps}")
    for d, ps in descriptions.items():
        if len(ps) > 1:
            errors.append(f"duplicate description {d[:60]!r} across {ps}")

    # Hreflang reciprocity check
    for rel, hls in page_hreflangs.items():
        my_canon = page_canon.get(rel)
        for code, target_url in hls:
            tf = file_for_url(target_url)
            if tf and os.path.isfile(tf):
                trel = os.path.relpath(tf, ROOT).replace("\\", "/")
                if trel in page_hreflangs:
                    turls = {u for _, u in page_hreflangs[trel]}
                    if my_canon and my_canon not in turls:
                        errors.append(f"{rel}: non-reciprocal hreflang {code} -> {trel}")

    # Orphan check (excluding root index)
    for rel in indexable_pages:
        if len(inbound[rel]) == 0:
            errors.append(f"{rel}: orphan indexable page (0 inbound local links)")

    # Robots.txt check
    robots_path = os.path.join(ROOT, "robots.txt")
    if not os.path.isfile(robots_path):
        errors.append("robots.txt: missing")
    else:
        rtxt = open(robots_path, encoding="utf-8").read()
        if f"Sitemap: {BASE}/sitemap.xml" not in rtxt:
            errors.append("robots.txt: missing primary Sitemap directive")
        if "Disallow: /scripts/" not in rtxt or "Allow: /scripts/templates/" not in rtxt:
            errors.append("robots.txt: missing /scripts/ policy")

    # Sitemap check
    sitemap_path = os.path.join(ROOT, "sitemap.xml")
    if not os.path.isfile(sitemap_path):
        errors.append("sitemap.xml: missing")
    else:
        try:
            tree = ET.parse(sitemap_path)
            ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9", "xhtml": "http://www.w3.org/1999/xhtml"}
            urls = tree.getroot().findall("sm:url", ns)
            seen_locs = set()
            for item in urls:
                loc = (item.findtext("sm:loc", "", ns) or "").strip()
                if not loc.startswith(BASE + "/"):
                    errors.append(f"sitemap.xml: non-primary URL {loc!r}")
                if loc in seen_locs:
                    errors.append(f"sitemap.xml: duplicate loc {loc!r}")
                seen_locs.add(loc)
                tf = file_for_url(loc)
                if not tf or not os.path.isfile(tf):
                    errors.append(f"sitemap.xml: missing target file for {loc!r}")
                    continue
                trel = os.path.relpath(tf, ROOT).replace("\\", "/")
                alts = item.findall("xhtml:link", ns)
                codes = [a.get("hreflang", "") for a in alts]
                exp = expected_hreflangs_for_path(trel)
                if len(codes) != len(exp) or set(codes) != exp:
                    errors.append(f"sitemap.xml: {loc} hreflang mismatch {sorted(codes)} != {sorted(exp)}")
                for a in alts:
                    atf = file_for_url(a.get("href", ""))
                    if not atf or not os.path.isfile(atf):
                        errors.append(f"sitemap.xml: broken alternate {a.get('href', '')!r}")
            listed_rel = {
                os.path.relpath(tf, ROOT).replace("\\", "/")
                for u in seen_locs
                if (tf := file_for_url(u)) and os.path.isfile(tf)
            }
            missing = sorted(set(indexable_pages) - listed_rel)
            extra = sorted(listed_rel - set(indexable_pages))
            if missing:
                errors.append(f"sitemap.xml: indexable HTML missing from sitemap ({len(missing)}): {missing[:12]}")
            if extra:
                errors.append(f"sitemap.xml: non-indexable HTML listed in sitemap ({len(extra)}): {extra[:12]}")
        except Exception as exc:
            errors.append(f"sitemap.xml: parse error: {exc}")

    print(f"pages={len(pages)} indexable={len(indexable_pages)} languages={len(LANGS)}")
    print(f"errors={len(errors)} warnings={len(warnings)}")
    for msg in errors[:120]:
        print("ERROR", msg)
    if len(errors) > 120:
        print(f"... ({len(errors) - 120} more errors)")
    for msg in warnings[:60]:
        print("WARN", msg)
    if len(warnings) > 60:
        print(f"... ({len(warnings) - 60} more warnings)")
    if errors:
        sys.exit(1)


if __name__ == "__main__":
    main()
