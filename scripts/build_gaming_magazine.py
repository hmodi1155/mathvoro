#!/usr/bin/env python3
"""Legacy Gaming Magazine generator, intentionally disabled.

The magazine is no longer part of MathVoro navigation or the sitemap. The
source is retained for historical reference only; do not regenerate its pages.
"""
import html
import json
import math
import os
import re
import shutil
import xml.etree.ElementTree as ET
from urllib.parse import urlsplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = json.load(open(os.path.join(ROOT, "scripts", "content", "site.json"), encoding="utf-8"))
BASE = SITE["base"].rstrip("/")
LANGS = [item["code"] for item in SITE["languages"]]
DIRS = {item["code"]: item.get("dir", "ltr") for item in SITE["languages"]}
OG_LOCALES = {item["code"]: item["ogLocale"] for item in SITE["languages"]}
PATHS = {"en": "", "es": "es"}

CSS_VER = "5"
JS_VER = "1"

# 9 organized categories: 6 game hubs + 3 editorial sections
CATEGORIES = [
    ("minecraft", "M", "#22c55e"),
    ("roblox", "R", "#ef4444"),
    ("gta", "G", "#f59e0b"),
    ("fortnite", "F", "#38bdf8"),
    ("pubg", "P", "#eab308"),
    ("valorant", "V", "#fb7185"),
    ("news", "N", "#8b5cf6"),
    ("guides-tips", "T", "#14b8a6"),
    ("reviews", "★", "#ec4899"),
]
CAT_COLOR = {slug: color for slug, _, color in CATEGORIES}
CAT_MARK = {slug: mark for slug, mark, _ in CATEGORIES}

CAT_TEXT = {
    "en": {
        "minecraft": ("Minecraft", "Minecraft guides, survival tips, seeds, building ideas, and update explainers."),
        "roblox": ("Roblox", "Roblox experiences, beginner guides, creator tutorials, and safety information."),
        "gta": ("GTA", "Grand Theft Auto guides, missions, maps, characters, and verified franchise news."),
        "fortnite": ("Fortnite", "Fortnite updates, seasons, modes, challenges, settings, and winning strategies."),
        "pubg": ("PUBG", "PUBG and PUBG Mobile maps, settings, sensitivity guides, and survival tactics."),
        "valorant": ("Valorant", "Agent guides, map callouts, crosshair settings, and competitive patch breakdowns."),
        "news": ("Gaming News", "Verified coverage of major patches, new mechanics, and notable game updates."),
        "guides-tips": ("Guides & Tips", "Practical step-by-step walkthroughs, creative builds, and gameplay strategies."),
        "reviews": ("Game Reviews", "In-depth editorial impressions and balanced reviews of notable games and updates."),
    },
    "es": {
        "minecraft": ("Minecraft", "Guías de Minecraft, consejos de supervivencia, semillas, ideas de construcción y novedades."),
        "roblox": ("Roblox", "Experiencias de Roblox, guías para principiantes, tutoriales para creadores y seguridad."),
        "gta": ("GTA", "Guías de Grand Theft Auto, misiones, mapas, personajes y noticias verificadas."),
        "fortnite": ("Fortnite", "Actualizaciones, temporadas, modos, desafíos, ajustes y estrategias de Fortnite."),
        "pubg": ("PUBG", "Mapas de PUBG y PUBG Mobile, ajustes, sensibilidad y estrategias tácticas."),
        "valorant": ("Valorant", "Guías de agentes, mapas, miras y análisis de actualizaciones competitivas."),
        "news": ("Noticias Gaming", "Cobertura verificada de parches importantes, nuevas funciones y novedades."),
        "guides-tips": ("Guías y Consejos", "Guías paso a paso, ideas creativas y consejos prácticos para mejorar tu juego."),
        "reviews": ("Reseñas", "Análisis detallados y reseñas editoriales de juegos y grandes actualizaciones."),
    },
}

UI = {
    "en": {
        "mag": "Gaming Magazine", "brand_sub": "GAMING MAGAZINE",
        "tag": "Editorial guides, updates, and practical coverage for video game players",
        "intro": "Explore original guides, explainers, and verified coverage across popular video games — researched and edited for clarity.",
        "browser": "Browser Games", "back": "Back to Gaming Magazine", "language": "Language",
        "featured_badge": "FEATURED STORY", "read_article": "Read Article",
        "search_placeholder": "Search articles and guides...", "search_clear": "Clear search",
        "filter_all": "All", "results_tpl": "Showing {shown} of {total} articles",
        "empty_title": "No matching articles", "empty_desc": "Try a different keyword or reset the category filter.", "empty_reset": "Show All Articles",
        "latest_kicker": "LATEST", "latest_heading": "Latest Articles",
        "popular_kicker": "POPULAR", "popular_heading": "Most Read",
        "picks_kicker": "CURATED", "picks_heading": "Editor's Picks",
        "cats_kicker": "CATEGORIES", "cats_heading": "Explore Games & Sections",
        "quality_kicker": "EDITORIAL STANDARD", "quality_heading": "Built for useful reading",
        "quality_note": "We do not publish filler pages or copied articles. Every guide appears after research, fact-checking, and editorial review.",
        "soon_heading": "Editorial work in progress", "soon": "Guides and articles for this section are being researched and will appear here after fact-checking and review.",
        "topics": "What this section covers", "categories": ["Beginner guides", "Updates and news", "Tips and strategies", "Secrets and game content", "Questions and answers"],
        "toc": "Table of Contents", "sources": "Sources & References", "related": "Related Articles",
        "prev_article": "Previous Article", "next_article": "Next Article",
        "by": "By", "published": "Published", "updated": "Updated", "read_time": "{m} min read",
        "articles_count": "{n} articles", "footer_sections": "Sections", "footer_info": "Information",
        "about": "About", "contact": "Contact", "privacy": "Privacy Policy",
    },
    "es": {
        "mag": "Revista Gaming", "brand_sub": "REVISTA GAMING",
        "tag": "Guías editoriales, actualizaciones y análisis prácticos sobre videojuegos",
        "intro": "Descubre guías originales, explicaciones y novedades verificadas sobre los videojuegos más populares.",
        "browser": "Juegos de navegador", "back": "Volver a la revista", "language": "Idioma",
        "featured_badge": "ARTÍCULO DESTACADO", "read_article": "Leer artículo",
        "search_placeholder": "Buscar artículos y guías...", "search_clear": "Limpiar búsqueda",
        "filter_all": "Todos", "results_tpl": "Mostrando {shown} de {total} artículos",
        "empty_title": "No se encontraron artículos", "empty_desc": "Prueba otra palabra clave o restablece el filtro.", "empty_reset": "Ver todos los artículos",
        "latest_kicker": "RECIENTES", "latest_heading": "Últimos Artículos",
        "popular_kicker": "POPULARES", "popular_heading": "Más Leídos",
        "picks_kicker": "SELECCIÓN", "picks_heading": "Selección de los Editores",
        "cats_kicker": "CATEGORÍAS", "cats_heading": "Explorar Juegos y Secciones",
        "quality_kicker": "ESTÁNDAR EDITORIAL", "quality_heading": "Lecturas útiles",
        "quality_note": "No publicamos páginas de relleno ni artículos copiados. Cada guía se investiga y revisa antes de publicarse.",
        "soon_heading": "Contenido en preparación", "soon": "Estamos preparando guías y artículos verificados para esta sección.",
        "topics": "Temas de esta sección", "categories": ["Guías para principiantes", "Novedades y noticias", "Consejos y estrategias", "Secretos y contenido", "Preguntas y respuestas"],
        "toc": "Índice", "sources": "Fuentes", "related": "Artículos Relacionados",
        "prev_article": "Artículo anterior", "next_article": "Siguiente artículo",
        "by": "Por", "published": "Publicado", "updated": "Actualizado", "read_time": "{m} min de lectura",
        "articles_count": "{n} artículos", "footer_sections": "Secciones", "footer_info": "Información",
        "about": "Acerca de", "contact": "Contacto", "privacy": "Privacidad",
    },
}


def esc(value):
    return html.escape(str(value), quote=True)


def lang_path(lang):
    return PATHS.get(lang, lang) + "/" if PATHS.get(lang, lang) else ""


def page_path(lang, slug=None):
    return lang_path(lang) + "gaming/" + (slug + "/" if slug else "")


def page_url(lang, slug=None):
    return BASE + "/" + page_path(lang, slug)


def article_path(lang, slug):
    return page_path(lang, "article/" + slug)


_ARTICLES_CACHE = None


def load_articles():
    global _ARTICLES_CACHE
    if _ARTICLES_CACHE is not None:
        return _ARTICLES_CACHE
    path = os.path.join(ROOT, "scripts", "content", "gaming_articles.json")
    if not os.path.exists(path):
        _ARTICLES_CACHE = []
    else:
        with open(path, encoding="utf-8") as handle:
            _ARTICLES_CACHE = json.load(handle)
    return _ARTICLES_CACHE


def article_for(lang, slug):
    return next((item for item in load_articles() if item.get("lang") == lang and item.get("slug") == slug and item.get("published")), None)


def reading_minutes(article):
    plain = re.sub(r"<[^>]+>", " ", article.get("body_html", ""))
    plain = re.sub(r"\s+", " ", plain).strip()
    lang = article.get("lang", "en")
    if lang in ("ja", "zh-CN", "ko"):
        mins = max(2, math.ceil(len(plain) / 450))
    else:
        words = len(plain.split())
        mins = max(2, math.ceil(words / 200))
    return mins


def article_matches_category(article, cat_slug):
    return article.get("game") == cat_slug or article.get("section") == cat_slug


def article_cover(article):
    return article.get("image") or "/assets/og-mathvoro.png"


def cat_copy(lang, slug):
    return CAT_TEXT.get(lang, CAT_TEXT["en"])[slug]


def article_body_without_broken_images(body_html):
    """Keep clean editorial prose; strip redundant inline <img> only if broken/unwanted."""
    # Preserve existing text-first layout for inline figures inside body while displaying
    # the dedicated hero cover image cleanly above the article.
    cleaned = re.sub(
        r'<figure\b[^>]*>\s*<img\b[^>]*>\s*(?:<figcaption\b[^>]*>.*?</figcaption>\s*)?</figure>',
        '', body_html, flags=re.IGNORECASE | re.DOTALL)
    cleaned = re.sub(r'<img\b[^>]*>', '', cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r'<figure\b[^>]*>\s*</figure>', '', cleaned, flags=re.IGNORECASE)
    return cleaned


def render_article_card(article, lang, searchable=False):
    t = UI[lang]
    href = "/" + article_path(lang, article["slug"])
    cat_slug = article.get("game", "minecraft")
    color = CAT_COLOR.get(cat_slug, "#ff4655")
    mins = reading_minutes(article)
    read_lbl = t["read_time"].format(m=mins)
    cover = article_cover(article)
    cats_attr = ",".join(filter(None, [article.get("game"), article.get("section")]))
    search_blob = f'{article["title"]} {article.get("summary", "")} {article.get("category", "")} {article.get("game_name", "")} {cats_attr}'
    extra_cls = " mag-searchable-card" if searchable else ""
    extra_attrs = (
        f' data-mag-slug="{esc(article["slug"])}" data-mag-categories="{esc(cats_attr)}" data-mag-search="{esc(search_blob)}"'
        if searchable else ""
    )
    return (
        f'<a class="article-card{extra_cls}" href="{esc(href)}" style="--cat-color:{color}"{extra_attrs}>'
        f'<div class="article-card-cover"><img src="{esc(cover)}" alt="{esc(article.get("image_alt", article["title"]))}" loading="lazy" decoding="async" width="640" height="360"></div>'
        f'<div class="article-card-body">'
        f'<span class="mag-cat-pill">{esc(article.get("game_name", cat_slug))} · {esc(article.get("category", "Guide"))}</span>'
        f'<h3>{esc(article["title"])}</h3>'
        f'<p>{esc(article.get("summary", ""))}</p>'
        f'<div class="article-card-foot"><time datetime="{esc(article["published"])}">{esc(article["published"])}</time><span>{esc(read_lbl)}</span></div>'
        f'</div></a>'
    )


def shared_head(title, description, canonical, alternates, robots, schema, lang="en", og_type="website", og_image=None, image_alt=None):
    raw_img = og_image or (BASE + "/assets/og-mathvoro.png")
    if raw_img.startswith("/"):
        raw_img = BASE + raw_img
    # Open Graph / Twitter require a raster image (PNG/JPG); fall back from SVG covers to og-mathvoro.png.
    img = BASE + "/assets/og-mathvoro.png" if raw_img.lower().endswith(".svg") else raw_img
    img_alt = image_alt or title
    og_loc = OG_LOCALES.get(lang, "en_US")
    robots_val = "index,follow,max-image-preview:large" if robots == "index,follow" else robots
    return (
        f'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        f'<title>{esc(title)}</title><meta name="description" content="{esc(description)}"><meta name="robots" content="{robots_val}">'
        f'<link rel="canonical" href="{esc(canonical)}">{alternates}'
        f'<meta property="og:type" content="{esc(og_type)}"><meta property="og:site_name" content="MathVoro">'
        f'<meta property="og:locale" content="{esc(og_loc)}">'
        f'<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(description)}">'
        f'<meta property="og:url" content="{esc(canonical)}"><meta property="og:image" content="{esc(img)}">'
        f'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{esc(img_alt)}">'
        f'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{esc(title)}">'
        f'<meta name="twitter:description" content="{esc(description)}"><meta name="twitter:image" content="{esc(img)}"><meta name="twitter:image:alt" content="{esc(img_alt)}">'
        f'<link rel="icon" href="/favicon.svg" type="image/svg+xml">'
        f'<link rel="apple-touch-icon" href="/assets/favicon-192.png">'
        f'<link rel="stylesheet" href="/gaming-magazine.css?v={CSS_VER}">'
        f'<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script>'
        f'<script async src="https://www.googletagmanager.com/gtag/js?id=G-RD1XVSEEF1"></script>'
        f'<script>window.dataLayer=window.dataLayer||[];function gtag(){{window.dataLayer.push(arguments);}}gtag("js",new Date());gtag("config","G-RD1XVSEEF1");</script>'
    )


def site_header(lang, current_slug=None, article_game=None):
    t = UI[lang]

    def language_href(code):
        if article_game:
            target = article_path(code, current_slug) if article_for(code, current_slug) else page_path(code, article_game)
        else:
            target = page_path(code, current_slug)
        return "/" + target

    lang_links = "".join(f'<a href="{esc(language_href(code))}" lang="{esc(code)}">{esc(code)}</a>' for code in LANGS)
    cat_chips = "".join(
        f'<a class="mag-cat-chip{" is-current" if slug == current_slug or slug == article_game else ""}" '
        f'href="/{page_path(lang, slug)}" style="--cat-color:{color}">'
        f'<span class="mag-cat-chip-dot" aria-hidden="true"></span>{esc(cat_copy(lang, slug)[0])}</a>'
        for slug, _, color in CATEGORIES
    )
    return (
        f'<header class="topbar">'
        f'<div class="topbar-inner">'
        f'<a class="brand" href="/{page_path(lang)}"><span class="brand-mark">M</span><span><b>MathVoro</b><small>{esc(t["brand_sub"])}</small></span></a>'
        f'<nav class="main-nav" aria-label="{esc(t["mag"])}">'
        f'<a class="{"is-active" if not current_slug else ""}" href="/{page_path(lang)}">{esc(t["mag"])}</a>'
        f'<a class="{"is-active" if current_slug == "news" else ""}" href="/{page_path(lang, "news")}">{esc(cat_copy(lang, "news")[0])}</a>'
        f'<a class="{"is-active" if current_slug == "guides-tips" else ""}" href="/{page_path(lang, "guides-tips")}">{esc(cat_copy(lang, "guides-tips")[0])}</a>'
        f'<a class="{"is-active" if current_slug == "reviews" else ""}" href="/{page_path(lang, "reviews")}">{esc(cat_copy(lang, "reviews")[0])}</a>'
        f'</nav>'
        f'<div class="topbar-right">'
        f'<a class="mag-portal-pill" href="/{lang_path(lang)}#games">{esc(t["browser"])} ↗</a>'
        f'<details class="language-picker"><summary>{esc(lang)}</summary><div class="language-links" aria-label="{esc(t["language"])}">{lang_links}</div></details>'
        f'</div></div>'
        f'<nav class="mag-cat-strip" aria-label="{esc(t["cats_heading"])}"><div class="mag-cat-strip-inner">{cat_chips}</div></nav>'
        f'</header>'
    )


def site_footer(lang):
    t = UI[lang]
    cat_links = "".join(
        f'<a href="/{page_path(lang, slug)}">{esc(cat_copy(lang, slug)[0])}</a>'
        for slug, _, _ in CATEGORIES[:6]
    )
    return (
        f'<footer><div class="footer-inner">'
        f'<div><a href="/{lang_path(lang)}"><b>MathVoro · {esc(t["mag"])}</b></a><p>{esc(t["intro"])}</p></div>'
        f'<div class="footer-col"><h3>{esc(t["footer_sections"])}</h3><nav>{cat_links}</nav></div>'
        f'<div class="footer-col"><h3>{esc(t["footer_info"])}</h3><nav>'
        f'<a href="/{lang_path(lang)}#games">{esc(t["browser"])}</a>'
        f'<a href="/{lang_path(lang)}about.html">{esc(t["about"])}</a>'
        f'<a href="/{lang_path(lang)}contact.html">{esc(t["contact"])}</a>'
        f'<a href="/{lang_path(lang)}privacy-policy.html">{esc(t["privacy"])}</a>'
        f'</nav></div></div>'
        f'<div class="footer-copy">© 2026 MathVoro</div></footer>'
        f'<script src="/gaming-magazine.js?v={JS_VER}" defer></script>'
    )


def write_magazine_home(lang):
    t = UI[lang]
    published = [a for a in load_articles() if a.get("lang") == lang and a.get("published")]
    published_sorted = sorted(published, key=lambda x: (x.get("published", ""), x.get("popular_rank", 99)), reverse=True)
    popular_sorted = sorted(published, key=lambda x: x.get("popular_rank", 99))
    editors_picks = [a for a in popular_sorted if a.get("editors_pick")] or popular_sorted[:3]

    featured = next((a for a in popular_sorted if a.get("featured")), published_sorted[0] if published_sorted else None)
    if featured:
        f_color = CAT_COLOR.get(featured.get("game", "minecraft"), "#ff4655")
        f_href = "/" + article_path(lang, featured["slug"])
        f_mins = t["read_time"].format(m=reading_minutes(featured))
        hero_html = (
            f'<section class="hub-hero" style="--cat-color:{f_color};margin-bottom:18px"><p class="eyebrow">MATHVORO</p><h1>{esc(t["mag"])}</h1><p>{esc(t["tag"])}</p></section>'
            f'<section class="mag-featured-hero" style="--cat-color:{f_color}">'
            f'<a class="mag-featured-media" href="{esc(f_href)}">'
            f'<img src="{esc(article_cover(featured))}" alt="{esc(featured.get("image_alt", featured["title"]))}" width="800" height="450" decoding="async" fetchpriority="high">'
            f'<span class="mag-featured-tag">{esc(t["featured_badge"])}</span>'
            f'</a>'
            f'<div class="mag-featured-body">'
            f'<span class="mag-cat-pill">{esc(featured.get("game_name", ""))} · {esc(featured.get("category", ""))}</span>'
            f'<h2>{esc(featured["title"])}</h2>'
            f'<p class="mag-deck">{esc(featured["summary"])}</p>'
            f'<div class="mag-meta-line">'
            f'<span>{esc(featured["author"])}</span>'
            f'<time datetime="{esc(featured["published"])}">{esc(featured["published"])}</time>'
            f'<span>{esc(f_mins)}</span>'
            f'</div>'
            f'<a class="mag-cta-btn" href="{esc(f_href)}">{esc(t["read_article"])} <span aria-hidden="true">→</span></a>'
            f'</div></section>'
        )
    else:
        hero_html = f'<section class="hub-hero"><p class="eyebrow">MATHVORO</p><h1>{esc(t["mag"])}</h1><p>{esc(t["intro"])}</p></section>'

    # Search & filter bar
    active_filter_cats = [slug for slug, _, _ in CATEGORIES if any(article_matches_category(a, slug) for a in published)]
    filter_btns = f'<button class="mag-filter-btn is-active" data-mag-filter="all" aria-pressed="true" type="button">{esc(t["filter_all"])}</button>'
    for slug in active_filter_cats:
        filter_btns += f'<button class="mag-filter-btn" data-mag-filter="{esc(slug)}" aria-pressed="false" type="button">{esc(cat_copy(lang, slug)[0])}</button>'

    search_panel = (
        f'<section class="mag-search-panel" aria-label="{esc(t["search_placeholder"])}">'
        f'<div class="mag-search-box" role="search">'
        f'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'
        f'<input id="magSearchInput" type="search" autocomplete="off" placeholder="{esc(t["search_placeholder"])}" aria-label="{esc(t["search_placeholder"])}">'
        f'<button id="magSearchClear" class="mag-search-clear" type="button" aria-label="{esc(t["search_clear"])}" hidden>×</button>'
        f'</div>'
        f'<div class="mag-filter-pills" role="group">{filter_btns}</div>'
        f'<span id="magResultsCount" class="mag-results-count" data-template="{esc(t["results_tpl"])}" aria-live="polite">{esc(t["results_tpl"].format(shown=len(published_sorted), total=len(published_sorted)))}</span>'
        f'</section>'
    )

    # Latest + Most Read split
    latest_cards = "".join(render_article_card(a, lang, searchable=True) for a in published_sorted)
    popular_items = "".join(
        f'<li class="mag-popular-item"><a href="/{article_path(lang, a["slug"])}">'
        f'<span class="mag-rank-num">{idx:02d}</span>'
        f'<div><strong>{esc(a["title"])}</strong>'
        f'<small>{esc(a.get("game_name", ""))} · {esc(t["read_time"].format(m=reading_minutes(a)))}</small></div>'
        f'</a></li>'
        for idx, a in enumerate(popular_sorted[:5], 1)
    )

    latest_section = (
        f'<section class="mag-section"><div class="mag-editorial-split">'
        f'<div><div class="section-heading"><div><p class="eyebrow">{esc(t["latest_kicker"])}</p><h2>{esc(t["latest_heading"])}</h2></div><span class="section-count">{len(published_sorted):02d}</span></div>'
        f'<div class="article-grid">{latest_cards}</div>'
        f'<div id="magEmptyState" class="mag-empty-state" hidden><h3>{esc(t["empty_title"])}</h3><p>{esc(t["empty_desc"])}</p><button id="magResetFilters" class="mag-cta-btn" type="button">{esc(t["empty_reset"])}</button></div>'
        f'</div>'
        f'<aside class="mag-popular-box"><p class="eyebrow">{esc(t["popular_kicker"])}</p><h2>{esc(t["popular_heading"])}</h2><ol class="mag-popular-list">{popular_items}</ol></aside>'
        f'</div></section>'
    )

    # Editor's Picks
    picks_cards = "".join(render_article_card(a, lang, searchable=False) for a in editors_picks[:3])
    picks_section = (
        f'<section class="mag-section"><div class="section-heading"><div><p class="eyebrow">{esc(t["picks_kicker"])}</p><h2>{esc(t["picks_heading"])}</h2></div></div>'
        f'<div class="mag-picks-grid">{picks_cards}</div></section>'
    )

    # 9 Categories Grid
    cat_cards = []
    for slug, mark, color in CATEGORIES:
        label, desc = cat_copy(lang, slug)
        cnt = sum(1 for a in published if article_matches_category(a, slug))
        badge = f'<span class="cat-count-tag">{esc(t["articles_count"].format(n=cnt))}</span>' if cnt else ""
        cat_cards.append(
            f'<a class="game-card" href="/{page_path(lang, slug)}" style="--cat-color:{color}">'
            f'<span class="game-mark" aria-hidden="true">{esc(mark)}</span>'
            f'<span class="game-copy"><strong>{esc(label)} {badge}</strong><small>{esc(desc)}</small></span>'
            f'<span class="card-arrow" aria-hidden="true">↗</span></a>'
        )
    cats_section = (
        f'<section id="game-hubs" class="mag-section"><div class="section-heading"><div><p class="eyebrow">{esc(t["cats_kicker"])}</p><h2>{esc(t["cats_heading"])}</h2></div><span class="section-count">{len(CATEGORIES):02d}</span></div>'
        f'<div class="game-grid">{"".join(cat_cards)}</div></section>'
    )

    quality_section = (
        f'<section class="editorial-note"><p class="eyebrow">{esc(t["quality_kicker"])}</p>'
        f'<h2>{esc(t["quality_heading"])}</h2><p>{esc(t["quality_note"])}</p></section>'
    )

    title = f'{t["mag"]} | MathVoro'
    description = t["intro"]
    canonical = page_url(lang)
    alternates = "".join(f'<link rel="alternate" hreflang="{code}" href="{page_url(code)}">' for code in LANGS)
    alternates += f'<link rel="alternate" hreflang="x-default" href="{page_url(SITE.get("xDefaultLang", "en"))}">'
    home_items = [
        {"@type": "ListItem", "position": idx, "name": a["title"], "url": BASE + "/" + article_path(lang, a["slug"])}
        for idx, a in enumerate(published_sorted, 1)
    ]
    schema = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                "name": title,
                "description": description,
                "url": canonical,
                "inLanguage": lang,
                "mainEntity": {"@type": "ItemList", "itemListElement": home_items},
            },
            {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "MathVoro", "item": BASE + "/" + lang_path(lang)},
                {"@type": "ListItem", "position": 2, "name": t["mag"], "item": canonical},
            ]},
        ],
    }

    html_doc = (
        f'<!doctype html><html lang="{esc(lang)}" dir="{esc(DIRS.get(lang, "ltr"))}">'
        f'<head>{shared_head(title, description, canonical, alternates, "index,follow", schema, lang=lang)}</head>'
        f'<body>{site_header(lang)}<main>{hero_html}{search_panel}{latest_section}{picks_section}{cats_section}{quality_section}</main>{site_footer(lang)}</body></html>'
    )
    target = os.path.join(ROOT, page_path(lang), "index.html")
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, "w", encoding="utf-8", newline="\n") as handle:
        handle.write(html_doc)


def write_category_hub(lang, slug):
    t = UI[lang]
    label, description = cat_copy(lang, slug)
    color = CAT_COLOR[slug]
    published = [a for a in load_articles() if a.get("lang") == lang and a.get("published") and article_matches_category(a, slug)]
    published = sorted(published, key=lambda x: (x.get("published", ""), x.get("popular_rank", 99)), reverse=True)

    title = (f'{label} Guides & Articles | MathVoro' if lang == "en" else f'{label} — {t["mag"]} | MathVoro')
    canonical = page_url(lang, slug)
    alternates = "".join(f'<link rel="alternate" hreflang="{code}" href="{page_url(code, slug)}">' for code in LANGS)
    alternates += f'<link rel="alternate" hreflang="x-default" href="{page_url(SITE.get("xDefaultLang", "en"), slug)}">'

    if published:
        robots = "index,follow"
        cards_html = "".join(render_article_card(a, lang) for a in published)
        body_section = (
            f'<section class="mag-section"><div class="section-heading"><div><p class="eyebrow">{esc(t["mag"])}</p><h2>{esc(t["latest_heading"])}</h2></div>'
            f'<span class="section-count">{len(published):02d}</span></div><div class="article-grid">{cards_html}</div></section>'
        )
    else:
        robots = "noindex,follow"
        body_section = f'<section class="editorial-note"><p class="eyebrow">{esc(t["topics"])}</p><h2>{esc(t["soon_heading"])}</h2><p>{esc(t["soon"])}</p></section>'

    topics_li = "".join(f'<li><span class="topic-index">{i:02d}</span><span>{esc(item)}</span></li>' for i, item in enumerate(t["categories"], 1))
    content = (
        f'<nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/{page_path(lang)}">{esc(t["mag"])}</a><span>/</span><span>{esc(label)}</span></nav>'
        f'<section class="hub-hero" style="--cat-color:{color}"><p class="eyebrow">MATHVORO · {esc(label)}</p><h1>{esc(label)}</h1><p>{esc(description)}</p>'
        f'<a class="back-link" href="/{page_path(lang)}">← {esc(t["back"])}</a></section>'
        f'{body_section}'
        f'<section class="topics" style="--cat-color:{color}"><h2>{esc(t["topics"])}</h2><ol>{topics_li}</ol></section>'
    )

    hub_items = [
        {"@type": "ListItem", "position": idx, "name": a["title"], "url": BASE + "/" + article_path(lang, a["slug"])}
        for idx, a in enumerate(published, 1)
    ]
    collection_node = {"@type": "CollectionPage", "name": title, "description": description, "url": canonical, "inLanguage": lang}
    if hub_items:
        collection_node["mainEntity"] = {"@type": "ItemList", "itemListElement": hub_items}
    schema = {
        "@context": "https://schema.org",
        "@graph": [
            collection_node,
            {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "MathVoro", "item": BASE + "/" + lang_path(lang)},
                {"@type": "ListItem", "position": 2, "name": t["mag"], "item": page_url(lang)},
                {"@type": "ListItem", "position": 3, "name": label, "item": canonical},
            ]},
        ],
    }

    html_doc = (
        f'<!doctype html><html lang="{esc(lang)}" dir="{esc(DIRS.get(lang, "ltr"))}">'
        f'<head>{shared_head(title, description, canonical, alternates, robots, schema, lang=lang)}</head>'
        f'<body>{site_header(lang, current_slug=slug)}<main>{content}</main>{site_footer(lang)}</body></html>'
    )
    target = os.path.join(ROOT, page_path(lang, slug), "index.html")
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, "w", encoding="utf-8", newline="\n") as handle:
        handle.write(html_doc)


def write_article_page(article):
    lang, slug = article["lang"], article["slug"]
    t = UI[lang]
    game_slug = article.get("game", "minecraft")
    color = CAT_COLOR.get(game_slug, "#ff4655")
    canonical = BASE + "/" + article_path(lang, slug)
    available_langs = [code for code in LANGS if article_for(code, slug)]
    alternates = "".join(f'<link rel="alternate" hreflang="{code}" href="{BASE}/{article_path(code, slug)}">' for code in available_langs)
    default_lang = SITE.get("xDefaultLang", "en")
    default_article_lang = default_lang if article_for(default_lang, slug) else (available_langs[0] if available_langs else lang)
    alternates += f'<link rel="alternate" hreflang="x-default" href="{BASE}/{article_path(default_article_lang, slug)}">'

    cover = article_cover(article)
    cover_abs = BASE + cover if cover.startswith("/") else cover
    mins = reading_minutes(article)
    read_lbl = t["read_time"].format(m=mins)

    schema = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Article",
                "headline": article["title"],
                "description": article["summary"],
                "url": canonical,
                "mainEntityOfPage": {"@type": "WebPage", "@id": canonical},
                "image": cover_abs,
                "datePublished": article["published"],
                "dateModified": article.get("updated", article["published"]),
                "author": {"@type": "Organization", "name": article["author"], "url": BASE + "/"},
                "publisher": {
                    "@type": "Organization",
                    "name": "MathVoro",
                    "url": BASE + "/",
                    "logo": {"@type": "ImageObject", "url": BASE + "/assets/favicon-192.png"},
                },
                "inLanguage": lang,
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "MathVoro", "item": BASE + "/" + lang_path(lang)},
                    {"@type": "ListItem", "position": 2, "name": t["mag"], "item": page_url(lang)},
                    {"@type": "ListItem", "position": 3, "name": article.get("game_name", game_slug), "item": page_url(lang, game_slug)},
                    {"@type": "ListItem", "position": 4, "name": article["title"], "item": canonical},
                ],
            },
        ],
    }

    # Sibling articles for prev/next & related
    siblings = [a for a in load_articles() if a.get("lang") == lang and a.get("published")]
    siblings = sorted(siblings, key=lambda x: x.get("popular_rank", 99))
    idx = next((i for i, a in enumerate(siblings) if a["slug"] == slug), 0)
    pager_cards = []
    if len(siblings) > 1:
        prev_art = siblings[(idx - 1) % len(siblings)]
        next_art = siblings[(idx + 1) % len(siblings)]
        if prev_art["slug"] != slug:
            pager_cards.append(f'<a class="pager-card" href="/{article_path(lang, prev_art["slug"])}"><span>← {esc(t["prev_article"])}</span><strong>{esc(prev_art["title"])}</strong></a>')
        if next_art["slug"] != slug and next_art["slug"] != prev_art["slug"]:
            pager_cards.append(f'<a class="pager-card" href="/{article_path(lang, next_art["slug"])}"><span>{esc(t["next_article"])} →</span><strong>{esc(next_art["title"])}</strong></a>')
    pager_html = f'<nav class="article-pager" aria-label="{esc(t["related"])}">{"".join(pager_cards)}</nav>' if pager_cards else ""

    related_list = [a for a in siblings if a["slug"] != slug]
    related_html = (
        f'<section class="article-related"><h2>{esc(t["related"])}</h2>'
        f'<div class="article-grid">{"".join(render_article_card(a, lang) for a in related_list[:2])}</div></section>'
        if related_list else ""
    )

    sources_li = "".join(f'<li><a href="{esc(item["url"])}" rel="nofollow noopener" target="_blank">{esc(item["title"])}</a></li>' for item in article.get("sources", []))
    sources_html = f'<section class="article-sources"><h2>{esc(t["sources"])}</h2><ul>{sources_li}</ul></section>' if sources_li else ""

    toc_items = article.get("toc", [])
    toc_html = (
        f'<nav class="article-toc" aria-label="{esc(t["toc"])}"><h2>{esc(t["toc"])}</h2><ol>'
        + "".join(f'<li><a href="#{esc(item["id"])}">{esc(item["title"])}</a></li>' for item in toc_items)
        + "</ol></nav>"
        if toc_items else ""
    )

    body_html = article_body_without_broken_images(article.get("body_html", ""))
    article_html = (
        f'<article class="gaming-article" style="--cat-color:{color}">'
        f'<nav class="article-breadcrumbs" aria-label="Breadcrumb"><a href="/{page_path(lang)}">{esc(t["mag"])}</a><span>/</span>'
        f'<a href="/{page_path(lang, game_slug)}">{esc(article.get("game_name", game_slug))}</a><span>/</span><span>{esc(article["title"])}</span></nav>'
        f'<header class="article-header">'
        f'<p class="article-kicker">{esc(article.get("game_name", game_slug))} · {esc(article.get("category", "Guide"))}</p>'
        f'<h1>{esc(article["title"])}</h1>'
        f'<p class="article-deck">{esc(article["summary"])}</p>'
        f'<div class="article-meta">'
        f'<span>{esc(t["by"])}: {esc(article["author"])}</span>'
        f'<time datetime="{esc(article["published"])}">{esc(t["published"])}: {esc(article["published"])}</time>'
        f'<time datetime="{esc(article.get("updated", article["published"]))}">{esc(t["updated"])}: {esc(article.get("updated", article["published"]))}</time>'
        f'<span>{esc(read_lbl)}</span>'
        f'</div></header>'
        f'<figure class="article-cover-figure"><img src="{esc(cover)}" alt="{esc(article.get("image_alt", article["title"]))}" width="1200" height="675" decoding="async" fetchpriority="high">'
        f'<figcaption>{esc(article.get("image_caption", article["title"]))}</figcaption></figure>'
        f'<div class="article-layout">'
        f'<div class="article-main-column"><div class="article-body">{body_html}</div>{pager_html}{sources_html}{related_html}</div>'
        f'<aside class="article-sidebar">{toc_html}</aside>'
        f'</div></article>'
    )

    html_doc = (
        f'<!doctype html><html lang="{esc(lang)}" dir="{esc(DIRS.get(lang, "ltr"))}">'
        f'<head>{shared_head(article["title"] + " | MathVoro", article["summary"], canonical, alternates, "index,follow", schema, lang=lang, og_type="article", og_image=cover, image_alt=article.get("image_alt", article["title"]))}</head>'
        f'<body><div id="magReadProgress" class="mag-read-progress" aria-hidden="true"></div>'
        f'{site_header(lang, current_slug=slug, article_game=game_slug)}<main>{article_html}</main>{site_footer(lang)}</body></html>'
    )
    target = os.path.join(ROOT, article_path(lang, slug), "index.html")
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, "w", encoding="utf-8", newline="\n") as handle:
        handle.write(html_doc)


def cleanup_generated_articles():
    published = {(item.get("lang"), item.get("slug")) for item in load_articles() if item.get("published")}
    for lang in LANGS:
        article_root = os.path.join(ROOT, lang_path(lang), "gaming", "article")
        if not os.path.isdir(article_root):
            continue
        for entry in os.listdir(article_root):
            if (lang, entry) not in published:
                shutil.rmtree(os.path.join(article_root, entry), ignore_errors=True)


def update_sitemap():
    ET.register_namespace("", "http://www.sitemaps.org/schemas/sitemap/0.9")
    ET.register_namespace("xhtml", "http://www.w3.org/1999/xhtml")
    ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
    xns = "{http://www.w3.org/1999/xhtml}"
    path = os.path.join(ROOT, "sitemap.xml")
    tree = ET.parse(path)
    root = tree.getroot()
    slugs = {slug for slug, _, _ in CATEGORIES}
    articles = [item for item in load_articles() if item.get("published")]
    article_urls = {BASE + "/" + article_path(item["lang"], item["slug"]) for item in articles}

    for entry in list(root.findall(ns + "url")):
        loc = entry.findtext(ns + "loc", "")
        segments = [part for part in urlsplit(loc).path.split("/") if part]
        if "gaming" in segments:
            index = segments.index("gaming")
            if index + 1 < len(segments) and segments[index + 1] in slugs:
                root.remove(entry)
                continue
        if loc in article_urls:
            root.remove(entry)

    # Index only category hubs that contain at least one published article.
    for cat_slug in [s for s, _, _ in CATEGORIES]:
        for lang in LANGS:
            matched = [a for a in articles if a.get("lang") == lang and article_matches_category(a, cat_slug)]
            if not matched:
                continue
            loc = page_url(lang, cat_slug)
            entry = ET.SubElement(root, ns + "url")
            ET.SubElement(entry, ns + "loc").text = loc
            ET.SubElement(entry, ns + "lastmod").text = max(a.get("updated", a["published"]) for a in matched)
            ET.SubElement(entry, ns + "changefreq").text = "weekly"
            ET.SubElement(entry, ns + "priority").text = "0.7"
            for code in LANGS:
                ET.SubElement(entry, xns + "link", {"rel": "alternate", "hreflang": code, "href": page_url(code, cat_slug)})
            ET.SubElement(entry, xns + "link", {"rel": "alternate", "hreflang": "x-default", "href": page_url(SITE.get("xDefaultLang", "en"), cat_slug)})

    for article in articles:
        slug = article["slug"]
        lang = article["lang"]
        loc = BASE + "/" + article_path(lang, slug)
        entry = ET.SubElement(root, ns + "url")
        ET.SubElement(entry, ns + "loc").text = loc
        ET.SubElement(entry, ns + "lastmod").text = article.get("updated", article["published"])
        ET.SubElement(entry, ns + "changefreq").text = "monthly"
        ET.SubElement(entry, ns + "priority").text = "0.7"
        available_langs = [code for code in LANGS if article_for(code, slug)]
        for code in available_langs:
            ET.SubElement(entry, xns + "link", {"rel": "alternate", "hreflang": code, "href": BASE + "/" + article_path(code, slug)})
        default_lang = SITE.get("xDefaultLang", "en")
        default_article_lang = default_lang if article_for(default_lang, slug) else available_langs[0]
        ET.SubElement(entry, xns + "link", {"rel": "alternate", "hreflang": "x-default", "href": BASE + "/" + article_path(default_article_lang, slug)})

    ET.indent(tree, space="  ")
    tree.write(path, encoding="utf-8", xml_declaration=True)


def build():
    cleanup_generated_articles()
    for lang in LANGS:
        write_magazine_home(lang)
        for slug, _, _ in CATEGORIES:
            write_category_hub(lang, slug)
    for article in load_articles():
        if article.get("published"):
            write_article_page(article)
    update_sitemap()
    print(f"Gaming magazine: generated {len(LANGS)} magazine homes, {len(LANGS)*len(CATEGORIES)} category hubs, and {len(load_articles())} localized articles.")


if __name__ == "__main__":
    print("Gaming Magazine generation is disabled; sitemap and pages were not changed.")
