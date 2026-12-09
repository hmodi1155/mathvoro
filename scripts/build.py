#!/usr/bin/env python3
"""Static multilingual build for MathVoro.

Reads the pristine templates in scripts/templates and the content data in
scripts/content, then writes fully translated, SEO-ready HTML pages for all
twelve languages, plus sitemap.xml, 404.html and robots.txt.
"""
import json, os, re, html, shutil, runpy
from bs4 import BeautifulSoup, NavigableString
from site_config import CSS_VERSION

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "scripts", "content")
TEMPLATES = os.path.join(ROOT, "scripts", "templates")

SITE = json.load(open(os.path.join(CONTENT, "site.json"), encoding="utf-8"))
HOME_STRINGS = json.load(open(os.path.join(CONTENT, "home_strings.json"), encoding="utf-8"))
LANGS = [l["code"] for l in SITE["languages"]]
LANG_INFO = {l["code"]: l for l in SITE["languages"]}
BASE = SITE["base"].rstrip("/")
GUIDE_SLUGS = [
    "how-to-solve-number-puzzles",
    "math-puzzle-strategies",
    "mental-math-practice",
    "brain-training",
    "daily-math-practice",
    "math-brain-teasers",
    "mental-math-tricks",
    "number-puzzle-games-for-kids",
    "logic-puzzles-for-adults",
    "equation-puzzles",
]
GUIDES = {}
for lang in LANGS:
    p = os.path.join(CONTENT, f"guides.{lang}.json")
    GUIDES[lang] = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else None

I18N_VERSION = "37"
APP_VERSION = "72"
SPOT_VERSION = "1"
LANGJS_VERSION = "3"

SKIP_PARENTS = {"script", "style", "noscript", "title"}


def esc(s):
    return html.escape(s, quote=True)


def frag(s):
    return BeautifulSoup(s, "html.parser")


LANG_PATHS = {"pt-BR": "pt"}


def lang_prefix(lang):
    if lang == "ar":
        return ""
    return LANG_PATHS.get(lang, lang) + "/"


def page_file(kind, lang, slug=None):
    prefix = lang_prefix(lang)
    if kind == "home":
        return prefix + "index.html"
    if kind == "guides":
        return prefix + "guides/index.html"
    if kind == "gaming":
        return prefix + "gaming/index.html"
    if kind == "game":
        return prefix + "games/" + slug + ".html"
    if kind == "guide":
        return prefix + "guides/" + slug + ".html"
    if kind in ("about", "contact", "privacy", "terms"):
        name = "privacy-policy.html" if kind == "privacy" else kind + ".html"
        return prefix + name
    raise ValueError(kind)


def url_of(file):
    if file.endswith("index.html"):
        return BASE + "/" + file[: -len("index.html")]
    return BASE + "/" + file


def href(from_file, to_file):
    from_dir = os.path.dirname(from_file) or "."
    if to_file.endswith("index.html"):
        target_dir = to_file[: -len("index.html")] or "."
        rel = os.path.relpath(target_dir, from_dir)
        if rel == ".":
            return "./"
        return rel.replace(os.sep, "/").rstrip("/") + "/"
    return os.path.relpath(to_file, from_dir).replace(os.sep, "/")


def alternate_links(kind, lang, slug=None):
    out = []
    for code in LANGS:
        out.append((code, url_of(page_file(kind, code, slug))))
    out.append(("x-default", url_of(page_file(kind, SITE["xDefaultLang"], slug))))
    return out


def build_head(kind, lang, title, desc, url, jsonld, og_type="website"):
    """Head fragment; relative asset links are injected by the caller."""
    info = LANG_INFO[lang]
    parts = [
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width,initial-scale=1">',
        f'<title>{esc(title)}</title>',
        f'<meta name="description" content="{esc(desc)}">',
        f'<link rel="canonical" href="{esc(url)}">',
    ]
    for code, alt_url in alternate_links(kind, lang, CURRENT_SLUG.get()):
        parts.append(f'<link rel="alternate" hreflang="{code}" href="{esc(alt_url)}">')
    parts += [
        '<meta name="robots" content="index,follow,max-image-preview:large">',
        f'<meta property="og:type" content="{og_type}">',
        f'<meta property="og:site_name" content="MathVoro">',
        f'<meta property="og:title" content="{esc(title)}">',
        f'<meta property="og:description" content="{esc(desc)}">',
        f'<meta property="og:url" content="{esc(url)}">',
        f'<meta property="og:image" content="{BASE}/assets/og-mathvoro.png">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{esc(title)}">',
        f'<meta property="og:locale" content="{info["ogLocale"]}">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{esc(title)}">',
        f'<meta name="twitter:description" content="{esc(desc)}">',
        f'<meta name="twitter:image" content="{BASE}/assets/og-mathvoro.png">',
        f'<link rel="icon" href="__REL__favicon.svg" type="image/svg+xml">',
        f'<link rel="apple-touch-icon" href="__REL__assets/favicon-192.png">',
        f'<link rel="stylesheet" href="__REL__style.css?v={CSS_VERSION}">',
    ]
    for obj in jsonld:
        parts.append('<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False) + "</script>")
    return "\n".join(parts)


class CurrentSlug:
    def __init__(self):
        self.value = None

    def set(self, v):
        self.value = v

    def get(self):
        return self.value


CURRENT_SLUG = CurrentSlug()


def nav_labels(lang):
    return SITE["nav"][lang]


def header_html(lang, out_file):
    nav = nav_labels(lang)
    ui = SITE["guideUi"][lang]
    home = href(out_file, page_file("home", lang))
    guides = href(out_file, page_file("guides", lang))
    gaming = href(out_file, page_file("gaming", lang))
    gaming_labels = {"ar":"مجلة الألعاب","en":"Gaming Magazine","es":"Revista de videojuegos","fr":"Magazine jeux vidéo","de":"Gaming-Magazin","pt-BR":"Revista de games","tr":"Oyun Dergisi","hi":"गेमिंग पत्रिका","id":"Majalah Gaming","ja":"ゲームマガジン","ko":"게임 매거진","zh-CN":"游戏杂志"}
    about = href(out_file, page_file("about", lang))
    privacy = href(out_file, page_file("privacy", lang))
    options = []
    for l in SITE["languages"]:
        sel = " selected" if l["code"] == lang else ""
        options.append(f'<option value="{l["code"]}"{sel}>{esc(l["name"])}</option>')
    return (
        '<header class="site-header">'
        f'<a class="brand" href="{home}"><img class="brand-mark" src="{href(out_file, "assets/mv-mark.svg")}" alt="" width="38" height="38"><span><b>MathVoro</b><small>{esc(ui["brandTagline"])}</small></span></a>'
        f'<nav aria-label="{esc(ui["mainNav"])}">'
        f'<a href="{home}">{esc(nav["play"])}</a>'
        f'<a href="{guides}">{esc(nav["guides"])}</a>'
        f'<a href="{gaming}">{esc(gaming_labels[lang])}</a>'
        f'<a href="{about}">{esc(nav["about"])}</a>'
        f'<a href="{privacy}">{esc(nav["privacy"])}</a>'
        '</nav>'
        f'<select class="lang-btn language-select" id="languageSelect" aria-label="{esc(nav["language"])}">'
        + "".join(options)
        + "</select></header>"
    )


def footer_html(lang, out_file):
    nav = nav_labels(lang)
    ui = SITE["guideUi"][lang]
    links = [
        ("home", nav["play"]),
        ("guides", nav["guides"]),
        ("gaming", {"ar":"مجلة الألعاب","en":"Gaming Magazine","es":"Revista de videojuegos","fr":"Magazine jeux vidéo","de":"Gaming-Magazin","pt-BR":"Revista de games","tr":"Oyun Dergisi","hi":"गेमिंग पत्रिका","id":"Majalah Gaming","ja":"ゲームマガジン","ko":"게임 매거진","zh-CN":"游戏杂志"}[lang]),
        ("about", nav["about"]),
        ("privacy", nav["privacy"]),
        ("terms", nav["terms"]),
        ("contact", nav["contact"]),
    ]
    items = "".join(
        f'<a href="{href(out_file, page_file(kind, lang))}">{esc(label)}</a>' for kind, label in links
    )
    return (
        '<footer>'
        f'<div class="footer-brand"><img class="brand-mark" src="{href(out_file, "assets/mv-mark.svg")}" alt="" width="38" height="38"><b>MathVoro</b><p>{esc(nav["footerTagline"])}</p></div>'
        f'<div class="footer-links">{items}</div>'
        f'<small>© 2026 MathVoro. {esc(ui["rights"])}</small>'
        "</footer>"
    )


def apply_strings(tag, table):
    for el in list(tag.find_all(string=True)):
        if el.parent and el.parent.name in SKIP_PARENTS:
            continue
        raw = str(el)
        key = raw.strip()
        if key and key in table and table[key]:
            el.replace_with(raw.replace(key, table[key]))
    for el in tag.find_all(True):
        for attr in ("aria-label", "title", "placeholder", "alt"):
            v = el.get(attr)
            if v and v.strip() in table and table[v.strip()]:
                el[attr] = table[v.strip()]


def home_faq(lang):
    table = HOME_STRINGS[lang]
    pairs = [
        ("هل اللغز نفسه للجميع؟", "نعم، اللغز اليومي موحّد وحتمي حسب التاريخ، بينما يتيح اللعب الحر جولات إضافية."),
        ("هل يمكنني استخدام لوحة المفاتيح؟", "نعم. اكتب الأرقام والرموز مباشرة، واضغط Enter للإرسال وBackspace للحذف."),
        ("لماذا رُفض تخميني؟", "يجب أن يكون بطول الوضع، وأن يحتوي على مساواة واحدة، وأن تكون المعادلة صحيحة رياضيًا."),
        ("هل تحفظون نتائجي؟", "تُحفظ بعض الإحصاءات على جهازك عبر localStorage. أما الانتصارات والنتائج التي تظهر في لوحة المتصدرين فتُرسل إلى Supabase لحفظها ومزامنتها."),
        ("هل اللعبة مجانية؟", "نعم، MathVoro مجانية للعب على الهاتف والحاسوب."),
    ]
    out = []
    for q, a in pairs:
        out.append({"q": table.get(q, q), "a": table.get(a, a)})
    return out


def jsonld_home(lang, url, title, desc, faq=None):
    if faq is None:
        faq = home_faq(lang)
    return {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebSite",
                "@id": url + "#website",
                "url": url,
                "name": "MathVoro",
                "inLanguage": lang,
                "description": desc,
            },
            {
                "@type": "VideoGame",
                "@id": url + "#game",
                "name": "MathVoro",
                "url": url,
                "applicationCategory": "GameApplication",
                "operatingSystem": "Web browser",
                "genre": "Puzzle",
                "gamePlatform": "Web",
                "inLanguage": lang,
                "description": desc,
                "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
                "publisher": {"@type": "Organization", "name": "MathVoro", "url": BASE + "/"},
            },
            {
                "@type": "FAQPage",
                "mainEntity": [
                    {"@type": "Question", "name": p["q"],
                     "acceptedAnswer": {"@type": "Answer", "text": p["a"]}}
                    for p in faq
                ],
            },
        ],
    }


def guide_cards(lang, out_file, exclude=None):
    g = GUIDES[lang]
    cards = []
    for slug in GUIDE_SLUGS:
        if slug == exclude:
            continue
        page = g["pages"][slug]
        link = href(out_file, page_file("guide", lang, slug))
        cards.append(
            f'<a class="guide-card" href="{link}"><h3>{esc(page["h1"])}</h3>'
            f'<p>{esc(page["desc"])}</p><span>{esc(SITE["guideUi"][lang]["read"])} →</span></a>'
        )
    return "".join(cards)


def build_home(lang):
    out_file = page_file("home", lang)
    src = open(os.path.join(TEMPLATES, "index.html"), encoding="utf-8").read()
    soup = BeautifulSoup(src, "html.parser")
    info = LANG_INFO[lang]
    url = url_of(out_file)
    meta = SITE["home"][lang]

    # html lang/dir
    soup.html["lang"] = lang
    soup.html["dir"] = info["dir"]

    # body strings
    table = HOME_STRINGS[lang]
    apply_strings(soup.body, table)

    # The date is rendered client-side with Intl in the active language.
    # Clear the hard-coded Arabic date so static HTML stays language-clean.
    date_el = soup.find(id="modeDate")
    if date_el:
        date_el.string = ""

    # language selector with native names
    sel = soup.find("select", id="languageSelect")
    if sel:
        sel.clear()
        sel["aria-label"] = SITE["nav"][lang]["language"]
        for l in SITE["languages"]:
            opt = soup.new_tag("option", value=l["code"])
            if l["code"] == lang:
                opt["selected"] = "selected"
            opt.string = l["name"]
            sel.append(opt)

    # header and footer
    soup.find("header").replace_with(frag(header_html(lang, out_file)))
    soup.find("footer").replace_with(frag(footer_html(lang, out_file)))

    # guide section: use the existing language block, translated statically
    guide_sec = soup.find("section", id="guide")
    math_sec = soup.find("section", id="math-learning")
    src_block = "ar" if lang != "en" else "en"
    guide_block = guide_sec.find("div", class_=f"lang-{src_block}")
    learning_block = math_sec.find("div", class_=f"lang-{src_block}")
    if lang not in ("ar", "en"):
        apply_strings(guide_block, table)
        apply_strings(learning_block, table)
    guide_inner = "".join(str(c) for c in guide_block.children)
    learning_inner = "".join(str(c) for c in learning_block.children)
    hub = GUIDES[lang]["hub"]
    promo = (
        '<section class="content-wrap guides-promo" id="guides-promo">'
        f'<div class="guides-promo-head"><p class="eyebrow">{esc(SITE["guideUi"][lang]["guidesEyebrow"])}</p><h2>{esc(hub["h1"])}</h2>'
        f'<p>{esc(hub["desc"])}</p></div>'
        f'<div class="guide-card-grid">{guide_cards(lang, out_file)}</div>'
        "</section>"
    )
    new_guide = (
        '<section class="content-wrap" id="guide">'
        f'<div class="guide-block">{guide_inner}</div>'
        f'<div class="guide-block" id="math-learning">{learning_inner}</div>'
        "</section>" + promo
    )
    guide_sec.replace_with(frag(new_guide))

    # Head and JSON-LD are generated after the body so the FAQ structured data
    # uses the exact questions and answers that are visible on the page.
    visible_faq = []
    for detail in soup.find_all("details"):
        summary = detail.find("summary")
        answer = detail.find("p")
        if summary and answer:
            visible_faq.append({"q": summary.get_text(" ", strip=True),
                                "a": answer.get_text(" ", strip=True)})
    CURRENT_SLUG.set(None)
    head = build_head("home", lang, meta["title"], meta["desc"], url,
                      [jsonld_home(lang, url, meta["title"], meta["desc"], visible_faq)])
    rel = href(out_file, "style.css").rsplit("style.css", 1)[0]
    head = head.replace("__REL__", rel)
    soup.head.clear()
    soup.head.append(frag(head))

    # asset versions
    for link in soup.find_all("link", rel="stylesheet"):
        link["href"] = href(out_file, "style.css") + f"?v={CSS_VERSION}"
    for script in soup.find_all("script", src=True):
        name = script["src"].split("?")[0]
        if name.endswith("i18n.js"):
            script["src"] = href(out_file, "i18n.js") + f"?v={I18N_VERSION}"
        elif name.endswith("app.js"):
            script["src"] = href(out_file, "app.js") + f"?v={APP_VERSION}"
        elif name.endswith("spot-flaw.js"):
            script["src"] = href(out_file, "spot-flaw.js") + f"?v={SPOT_VERSION}"

    out_path = os.path.join(ROOT, out_file)
    os.makedirs(os.path.dirname(out_path) or ROOT, exist_ok=True)
    open(out_path, "w", encoding="utf-8").write(str(soup))
    return out_file


def guide_body(page, lang):
    parts = []
    for sec in page["sections"]:
        sid = sec.get("id", "")
        parts.append(f'<section id="{esc(sid)}">')
        parts.append(f'<h2>{esc(sec["h2"])}</h2>')
        for p in sec.get("p", []):
            parts.append(f"<p>{esc(p)}</p>")
        if sec.get("list"):
            parts.append("<ul>" + "".join(f"<li>{esc(x)}</li>" for x in sec["list"]) + "</ul>")
        if sec.get("example"):
            ex = sec["example"]
            lines = "".join(f"<li>{esc(x)}</li>" for x in ex["lines"])
            parts.append(
                f'<div class="guide-example"><strong>{esc(ex["title"])}</strong><ul>{lines}</ul></div>'
            )
        parts.append("</section>")
    return "".join(parts)


def build_guide_page(lang, slug):
    out_file = page_file("guide", lang, slug)
    url = url_of(out_file)
    page = GUIDES[lang]["pages"][slug]
    ui = SITE["guideUi"][lang]
    nav = SITE["nav"][lang]
    CURRENT_SLUG.set(slug)
    jsonld = [
        {
            "@context": "https://schema.org",
            "@type": "Article",
            "headline": page["h1"],
            "description": page["desc"],
            "inLanguage": lang,
            "datePublished": SITE["lastmod"],
            "dateModified": SITE["lastmod"],
            "author": {"@type": "Organization", "name": "MathVoro", "url": BASE + "/"},
            "publisher": {
                "@type": "Organization",
                "name": "MathVoro",
                "url": BASE + "/",
                "logo": {"@type": "ImageObject", "url": BASE + "/assets/og-mathvoro.png"},
            },
            "mainEntityOfPage": {"@type": "WebPage", "@id": url},
            "image": BASE + "/assets/og-mathvoro.png",
        },
        {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": nav["home"],
                 "item": url_of(page_file("home", lang))},
                {"@type": "ListItem", "position": 2, "name": nav["guides"],
                 "item": url_of(page_file("guides", lang))},
                {"@type": "ListItem", "position": 3, "name": page["h1"], "item": url},
            ],
        },
    ]
    if page.get("faq"):
        jsonld.append({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
                {"@type": "Question", "name": f["q"],
                 "acceptedAnswer": {"@type": "Answer", "text": f["a"]}}
                for f in page["faq"]
            ],
        })
    head = build_head("guide", lang, page["title"], page["desc"], url, jsonld, og_type="article")
    head = head.replace("__REL__", href(out_file, "style.css").rsplit("style.css", 1)[0])

    toc = "".join(
        f'<li><a href="#{esc(s.get("id", ""))}">{esc(s["h2"])}</a></li>' for s in page["sections"]
    )
    faq = "".join(f'<details><summary>{esc(f["q"])}</summary><p>{esc(f["a"])}</p></details>'
                  for f in page.get("faq", []))
    related = "".join(
        f'<a class="guide-card" href="{href(out_file, page_file("guide", lang, r))}">'
        f'<h3>{esc(GUIDES[lang]["pages"][r]["h1"])}</h3>'
        f'<p>{esc(GUIDES[lang]["pages"][r]["desc"])}</p>'
        f'<span>{esc(ui["read"])} →</span></a>'
        for r in page.get("related", [])
    )
    home_link = href(out_file, page_file("home", lang))
    body = f"""<!doctype html>
<html lang="{lang}" dir="{LANG_INFO[lang]['dir']}">
<head>
{head}
</head>
<body class="guide-page" data-page="guides">
{header_html(lang, out_file)}
<main class="guide-main">
<nav class="breadcrumbs" aria-label="Breadcrumb"><a href="{home_link}">{esc(nav['home'])}</a><span>/</span><a href="{href(out_file, page_file('guides', lang))}">{esc(nav['guides'])}</a><span>/</span><span>{esc(page['h1'])}</span></nav>
<article class="guide-article">
<p class="eyebrow">{esc(page['eyebrow'])}</p>
<h1>{esc(page['h1'])}</h1>
<div class="guide-intro">{''.join(f'<p>{esc(x)}</p>' for x in page['intro'])}</div>
<div class="guide-toc"><strong>{esc(ui['toc'])}</strong><ol>{toc}</ol></div>
<div class="guide-body">{guide_body(page, lang)}</div>
<section class="guide-faq"><h2>{esc(ui['faq'])}</h2>{faq}</section>
<section class="guide-related"><h2>{esc(ui['related'])}</h2><div class="guide-card-grid">{related}</div></section>
<section class="guide-cta"><h2>{esc(page['cta']['h2'])}</h2><p>{esc(page['cta']['p'])}</p><a class="primary" href="{home_link}">{esc(page['cta']['button'])}</a></section>
<p class="guide-updated">{esc(ui['updated'])}: {SITE['lastmod']}</p>
</article>
</main>
{footer_html(lang, out_file)}
<script src="{href(out_file, 'lang.js')}?v={LANGJS_VERSION}" defer></script>
</body>
</html>
"""
    out_path = os.path.join(ROOT, out_file)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    open(out_path, "w", encoding="utf-8").write(body)
    return out_file


def build_hub(lang):
    out_file = page_file("guides", lang)
    url = url_of(out_file)
    hub = GUIDES[lang]["hub"]
    ui = SITE["guideUi"][lang]
    nav = SITE["nav"][lang]
    CURRENT_SLUG.set(None)
    items = []
    for i, slug in enumerate(GUIDE_SLUGS, 1):
        p = GUIDES[lang]["pages"][slug]
        items.append({"@type": "ListItem", "position": i, "url": url_of(page_file("guide", lang, slug)),
                      "name": p["h1"]})
    jsonld = [
        {"@context": "https://schema.org", "@type": "CollectionPage", "name": hub["h1"], "description": hub["desc"],
         "url": url, "inLanguage": lang, "mainEntity": {"@type": "ItemList", "itemListElement": items}},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": nav["home"], "item": url_of(page_file("home", lang))},
            {"@type": "ListItem", "position": 2, "name": nav["guides"], "item": url},
        ]},
    ]
    if hub.get("faq"):
        jsonld.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": f["q"], "acceptedAnswer": {"@type": "Answer", "text": f["a"]}}
            for f in hub["faq"]]})
    head = build_head("guides", lang, hub["title"], hub["desc"], url, jsonld)
    head = head.replace("__REL__", href(out_file, "style.css").rsplit("style.css", 1)[0])
    sections = []
    for s in hub["sections"]:
        inner = "".join(f"<p>{esc(x)}</p>" for x in s.get("p", []))
        if s.get("list"):
            inner += "<ul>" + "".join(f"<li>{esc(x)}</li>" for x in s["list"]) + "</ul>"
        sections.append(f'<section id="{esc(s.get("id", ""))}"><h2>{esc(s["h2"])}</h2>{inner}</section>')
    faq = "".join(f'<details><summary>{esc(f["q"])}</summary><p>{esc(f["a"])}</p></details>'
                  for f in hub.get("faq", []))
    home_link = href(out_file, page_file("home", lang))
    body = f"""<!doctype html>
<html lang="{lang}" dir="{LANG_INFO[lang]['dir']}">
<head>
{head}
</head>
<body class="guide-page" data-page="guides">
{header_html(lang, out_file)}
<main class="guide-main">
<nav class="breadcrumbs" aria-label="Breadcrumb"><a href="{home_link}">{esc(nav['home'])}</a><span>/</span><span>{esc(nav['guides'])}</span></nav>
<article class="guide-article">
<p class="eyebrow">{esc(ui['guidesEyebrow'])}</p>
<h1>{esc(hub['h1'])}</h1>
<div class="guide-intro">{''.join(f'<p>{esc(x)}</p>' for x in hub['intro'])}</div>
<div class="guide-body">{''.join(sections)}</div>
<section class="guide-related" id="all-guides"><h2>{esc(ui['related'])}</h2><div class="guide-card-grid">{guide_cards(lang, out_file)}</div></section>
<section class="guide-faq"><h2>{esc(ui['faq'])}</h2>{faq}</section>
<section class="guide-cta"><h2>{esc(hub['cta']['h2'])}</h2><p>{esc(hub['cta']['p'])}</p><a class="primary" href="{home_link}">{esc(hub['cta']['button'])}</a></section>
<p class="guide-updated">{esc(ui['updated'])}: {SITE['lastmod']}</p>
</article>
</main>
{footer_html(lang, out_file)}
<script src="{href(out_file, 'lang.js')}?v={LANGJS_VERSION}" defer></script>
</body>
</html>
"""
    out_path = os.path.join(ROOT, out_file)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    open(out_path, "w", encoding="utf-8").write(body)
    return out_file


def build_legal(lang, kind):
    out_file = page_file(kind, lang)
    template = os.path.join(TEMPLATES, out_file)
    if not os.path.exists(template):
        raise FileNotFoundError(template)
    soup = BeautifulSoup(open(template, encoding="utf-8").read(), "html.parser")
    meta = SITE["legal"][kind][lang]
    url = url_of(out_file)
    nav = SITE["nav"][lang]
    CURRENT_SLUG.set(None)
    page_type = {"about": "AboutPage", "contact": "ContactPage"}.get(kind, "WebPage")
    jsonld = [
        {"@context": "https://schema.org", "@type": page_type, "name": meta["title"], "description": meta["desc"], "url": url,
         "inLanguage": lang, "isPartOf": {"@type": "WebSite", "name": "MathVoro", "url": BASE + "/"}},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": nav["home"], "item": url_of(page_file("home", lang))},
            {"@type": "ListItem", "position": 2, "name": meta["title"], "item": url},
        ]},
    ]
    head = build_head(kind, lang, meta["title"], meta["desc"], url, jsonld)
    head = head.replace("__REL__", href(out_file, "style.css").rsplit("style.css", 1)[0])
    soup.html["lang"] = lang
    soup.html["dir"] = LANG_INFO[lang]["dir"]
    soup.head.clear()
    soup.head.append(frag(head))
    soup.find("header").replace_with(frag(header_html(lang, out_file)))
    soup.find("footer").replace_with(frag(footer_html(lang, out_file)))
    eyebrow = soup.find("p", class_="eyebrow")
    if eyebrow:
        eyebrow.string = nav[kind]
    main = soup.find("main")
    if main and not soup.find("nav", class_="breadcrumbs"):
        crumb = (
            f'<nav class="breadcrumbs" aria-label="Breadcrumb"><a href="{href(out_file, page_file("home", lang))}">'
            f'{esc(nav["home"])}</a><span>/</span><span>{esc(meta["title"].split(" — ")[0].split(" | ")[0])}</span></nav>'
        )
        main.insert_before(frag(crumb))
    for script in soup.find_all("script", src=True):
        if "i18n.js" in script["src"]:
            script["src"] = href(out_file, "lang.js") + f"?v={LANGJS_VERSION}"
            script["defer"] = ""
    out_path = os.path.join(ROOT, out_file)
    os.makedirs(os.path.dirname(out_path) or ROOT, exist_ok=True)
    open(out_path, "w", encoding="utf-8").write(str(soup))
    return out_file


def build_404():
    lang = "en"
    nf = SITE["notFound"][lang]
    nav = SITE["nav"][lang]
    url = BASE + "/404.html"
    head = [
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width,initial-scale=1">',
        f'<title>{esc(nf["title"])}</title>',
        '<meta name="robots" content="noindex,follow">',
        f'<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
        f'<link rel="apple-touch-icon" href="/assets/favicon-192.png">',
        f'<link rel="stylesheet" href="/style.css?v={CSS_VERSION}">',
    ]
    body = f"""<!doctype html>
<html lang="en" dir="ltr">
<head>
{''.join(head)}
</head>
<body class="guide-page" data-page="notfound">
<header class="site-header"><a class="brand" href="/"><img class="brand-mark" src="/assets/mv-mark.svg" alt="" width="38" height="38"><span><b>MathVoro</b><small>DAILY MATH PUZZLE</small></span></a></header>
<main class="guide-main">
<article class="guide-article">
<p class="eyebrow">404</p>
<h1>{esc(nf['h1'])}</h1>
<p>{esc(nf['p'])}</p>
<div class="guide-cta"><a class="primary" href="/">{esc(nf['play'])}</a> <a class="secondary" href="/en/guides/">{esc(nf['guides'])}</a></div>
</article>
</main>
</body>
</html>
"""
    open(os.path.join(ROOT, "404.html"), "w", encoding="utf-8").write(body)


def build_sitemap():
    entries = []
    kinds = [("home", None, "daily", "1.0"), ("guides", None, "weekly", "0.8"), ("gaming", None, "weekly", "0.8")]
    for slug in GUIDE_SLUGS:
        kinds.append(("guide", slug, "monthly", "0.7"))
    for slug in ("number-puzzle", "math-rush", "number-merge", "logic-master", "math-memory"):
        kinds.append(("game", slug, "monthly", "0.7"))
    for kind in ("about", "contact", "privacy", "terms"):
        kinds.append((kind, None, "yearly", "0.4"))
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for kind, slug, freq, prio in kinds:
        for lang in LANGS:
            f = page_file(kind, lang, slug)
            u = url_of(f)
            lines.append("  <url>")
            lines.append(f"    <loc>{esc(u)}</loc>")
            lines.append(f"    <lastmod>{SITE['lastmod']}</lastmod>")
            lines.append(f"    <changefreq>{freq}</changefreq>")
            lines.append(f"    <priority>{prio}</priority>")
            for code, alt in alternate_links(kind, lang, slug):
                lines.append(f'    <xhtml:link rel="alternate" hreflang="{code}" href="{esc(alt)}" />')
            lines.append("  </url>")
    # Standalone English-only game page (not generated by build_games.py).
    standalone_url = BASE + "/games/2048-adventure/"
    lines.extend([
        "  <url>",
        f"    <loc>{esc(standalone_url)}</loc>",
        f"    <lastmod>{SITE['lastmod']}</lastmod>",
        "    <changefreq>weekly</changefreq>",
        "    <priority>0.8</priority>",
        f'    <xhtml:link rel="alternate" hreflang="en" href="{esc(standalone_url)}" />',
        f'    <xhtml:link rel="alternate" hreflang="x-default" href="{esc(standalone_url)}" />',
        "  </url>",
    ])
    lines.append("</urlset>")
    open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8").write("\n".join(lines) + "\n")


def build_robots():
    open(os.path.join(ROOT, "robots.txt"), "w", encoding="utf-8").write(
        "User-agent: *\nAllow: /\nDisallow: /scripts/\nAllow: /scripts/templates/\n\nSitemap: " + BASE + "/sitemap.xml\n"
    )


def main():
    written = []
    # Regenerate the five browser games in every locale before sitemap creation.
    runpy.run_path(os.path.join(ROOT, "scripts", "build_games.py"), run_name="__main__")
    for lang in LANGS:
        written.append(build_home(lang))
    for lang in LANGS:
        written.append(build_hub(lang))
        for slug in GUIDE_SLUGS:
            written.append(build_guide_page(lang, slug))
        for kind in ("about", "contact", "privacy", "terms"):
            written.append(build_legal(lang, kind))
    build_404()
    build_sitemap()
    build_robots()
    # Add the gaming magazine after the core site build so generated home pages,
    # legal pages, and existing browser games remain untouched.
    runpy.run_path(os.path.join(ROOT, "scripts", "build_gaming_magazine.py"), run_name="__main__")
    print(f"built {len(written)} core pages + gaming magazine + 404 + sitemap + robots")


if __name__ == "__main__":
    main()
