from pathlib import Path
import base64, json, re, zipfile, xml.etree.ElementTree as ET

ROOT = Path.cwd()
IMPORT = ROOT / ".github/imports/zip-unlimited.zip.b64"
archive = base64.b64decode(IMPORT.read_text().strip(), validate=True)

with zipfile.ZipFile(__import__("io").BytesIO(archive)) as zf:
    expected = {
        "zip-unlimited/index.html",
        "zip-unlimited/es/index.html",
        "zip-unlimited/assets/game.js",
        "zip-unlimited/assets/style.css",
    }
    names = set(zf.namelist())
    missing = expected - names
    if missing:
        raise SystemExit(f"Archive is missing: {sorted(missing)}")
    for name in sorted(expected):
        target = ROOT / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(zf.read(name))

# Keep both language pages at the agreed public URLs while sharing one asset bundle.
en_game = ROOT / "zip-unlimited/index.html"
es_game = ROOT / "es/zip-unlimited/index.html"
en = en_game.read_text(encoding="utf-8")
es = es_game.read_text(encoding="utf-8")
en = en.replace('href="./es/index.html"', 'href="https://mathvoro.com/es/zip-unlimited/"')
es = es.replace('href="../index.html"', 'href="https://mathvoro.com/zip-unlimited/"')
es = es.replace('href="../assets/style.css"', 'href="../../zip-unlimited/assets/style.css"')
es = es.replace('src="../assets/game.js"', 'src="../../zip-unlimited/assets/game.js"')
en_game.write_text(en, encoding="utf-8")
es_game.write_text(es, encoding="utf-8")

cover = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" role="img" aria-labelledby="t d">
<title id="t">Zip Unlimited</title><desc id="d">A neon number-path puzzle board with a connected route.</desc>
<defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#10152b"/><stop offset="1" stop-color="#25205b"/></linearGradient><linearGradient id="line" x2="1" y2="1"><stop stop-color="#4f46e5"/><stop offset="1" stop-color="#06b6d4"/></linearGradient></defs>
<rect width="640" height="360" rx="28" fill="url(#bg)"/>
<g opacity=".18" stroke="#a5b4fc"><path d="M0 72H640M0 144H640M0 216H640M0 288H640M80 0V360M160 0V360M240 0V360M320 0V360M400 0V360M480 0V360M560 0V360"/></g>
<rect x="180" y="48" width="280" height="264" rx="24" fill="#171f3e" stroke="#6474df" stroke-width="3"/>
<g stroke="#39466f" stroke-width="3"><path d="M236 76V284M292 76V284M348 76V284M404 76V284M208 128H432M208 180H432M208 232H432"/></g>
<path d="M236 102L292 102L348 154L404 154L404 206L348 258L292 258L236 206" fill="none" stroke="url(#line)" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
<g fill="#fff" font-family="system-ui,sans-serif" font-size="22" font-weight="800" text-anchor="middle"><circle cx="236" cy="102" r="21" fill="#4f46e5"/><text x="236" y="110">1</text><circle cx="292" cy="102" r="21" fill="#4f46e5"/><text x="292" y="110">2</text><circle cx="404" cy="154" r="21" fill="#06b6d4"/><text x="404" y="162">3</text><circle cx="236" cy="206" r="21" fill="#06b6d4"/><text x="236" y="214">4</text></g>
<text x="320" y="337" fill="#e0e7ff" font-family="system-ui,sans-serif" font-size="24" font-weight="900" text-anchor="middle" letter-spacing="4">ZIP UNLIMITED</text>
</svg>"""
(ROOT / "zip-unlimited/cover.svg").write_text(cover, encoding="utf-8")

cards = {
    "en": '<li class="gp-item" data-game-slug="zip-unlimited" data-categories="puzzle new" data-new-rank="11" data-search-text="Zip Unlimited number path puzzle connect every number in order fill every cell in one continuous stroke daily puzzle 5x5 6x6 7x7 8x8 logic"><a class="gp-card" href="zip-unlimited/"><span class="gp-card-art"><img src="zip-unlimited/cover.svg" alt="Zip Unlimited number path puzzle game cover" width="320" height="180" loading="lazy" decoding="async"></span><span class="gp-badge-new">NEW</span><span class="gp-card-body"><h3 class="gp-card-title">Zip Unlimited</h3><span class="gp-card-tag">Number Path Puzzle</span><span class="gp-card-desc">Connect every number in order and fill every cell in one continuous path. Play daily or unlimited 5×5 to 8×8 boards.</span></span></a></li>',
    "es": '<li class="gp-item" data-game-slug="zip-unlimited" data-categories="puzzle new" data-new-rank="11" data-search-text="Zip Unlimited puzzle de caminos conecta cada número en orden llena todas las casillas en un solo trazo reto diario tableros 5x5 6x6 7x7 8x8 lógica"><a class="gp-card" href="zip-unlimited/"><span class="gp-card-art"><img src="../zip-unlimited/cover.svg" alt="Portada del puzzle de caminos Zip Unlimited" width="320" height="180" loading="lazy" decoding="async"></span><span class="gp-badge-new">NUEVO</span><span class="gp-card-body"><h3 class="gp-card-title">Zip Unlimited</h3><span class="gp-card-tag">Puzzle de caminos</span><span class="gp-card-desc">Conecta todos los números en orden y llena cada casilla con un solo trazo. Juega el reto diario o tableros ilimitados de 5×5 a 8×8.</span></span></a></li>',
}
for lang, path in [("en", ROOT / "index.html"), ("es", ROOT / "es/index.html")]:
    html = path.read_text(encoding="utf-8")
    old = 'Play 22 free browser games'
    if lang == "en":
        html = html.replace("Play 22 free browser games", "Play 23 free browser games")
        html = html.replace("Discover 22 free browser games", "Discover 23 free browser games")
        html = html.replace('data-cat-count="all">22', 'data-cat-count="all">23')
        html = html.replace('data-cat-count="puzzle">15', 'data-cat-count="puzzle">16')
        html = html.replace('data-cat-count="new">10', 'data-cat-count="new">11')
        html = html.replace("22 games available", "23 games available")
    else:
        html = html.replace("Juega gratis a 22 juegos de navegador", "Juega gratis a 23 juegos de navegador")
        html = html.replace("Descubre 22 juegos gratis", "Descubre 23 juegos gratis")
        html = html.replace('data-cat-count="all">22', 'data-cat-count="all">23')
        html = html.replace('data-cat-count="puzzle">15', 'data-cat-count="puzzle">16')
        html = html.replace('data-cat-count="new">10', 'data-cat-count="new">11')
        html = html.replace("los 22 juegos disponibles", "los 23 juegos disponibles")

    # Append the new card to the catalogue so DOM order and schema positions agree.
    pattern = r'(<ol class="gp-grid gp-grid-catalog" id="allGamesGrid">)(.*?)(</ol>)'
    html, n = re.subn(pattern, lambda m: m.group(1) + m.group(2) + cards[lang] + m.group(3), html, count=1, flags=re.S)
    if n != 1:
        raise SystemExit(f"Could not find {lang} game catalogue")

    # Keep the ItemList structured data in sync with the visible catalogue.
    schema_pattern = r'(<script data-portal-schema="catalog" type="application/ld\+json">)(.*?)(</script>)'
    match = re.search(schema_pattern, html, re.S)
    if not match:
        raise SystemExit(f"Missing {lang} catalogue schema")
    data = json.loads(match.group(2))
    item_list = next(x for x in data["@graph"] if x.get("@type") == "ItemList")
    item_list["numberOfItems"] = 23
    item_list["name"] = "All 23 Browser Games" if lang == "en" else "Los 23 Juegos de Navegador"
    base = "https://mathvoro.com/" if lang == "en" else "https://mathvoro.com/es/"
    item_list["itemListElement"].append({
        "@type": "ListItem", "position": 23, "name": "Zip Unlimited",
        "url": base + "zip-unlimited/"
    })
    replacement = match.group(1) + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + match.group(3)
    html = html[:match.start()] + replacement + html[match.end():]
    path.write_text(html, encoding="utf-8")

# Add the bilingual canonical pair to the sitemap.
sitemap_path = ROOT / "sitemap.xml"
sitemap = sitemap_path.read_text(encoding="utf-8")
if "https://mathvoro.com/zip-unlimited/" not in sitemap:
    entries = """  <url>
    <loc>https://mathvoro.com/zip-unlimited/</loc>
    <lastmod>2026-12-11</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
    <xhtml:link rel="alternate" hreflang="en" href="https://mathvoro.com/zip-unlimited/" />
    <xhtml:link rel="alternate" hreflang="es" href="https://mathvoro.com/es/zip-unlimited/" />
    <xhtml:link rel="alternate" hreflang="x-default" href="https://mathvoro.com/zip-unlimited/" />
  </url>
  <url>
    <loc>https://mathvoro.com/es/zip-unlimited/</loc>
    <lastmod>2026-12-11</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
    <xhtml:link rel="alternate" hreflang="en" href="https://mathvoro.com/zip-unlimited/" />
    <xhtml:link rel="alternate" hreflang="es" href="https://mathvoro.com/es/zip-unlimited/" />
    <xhtml:link rel="alternate" hreflang="x-default" href="https://mathvoro.com/zip-unlimited/" />
  </url>
"""
    sitemap = sitemap.replace("</urlset>", entries + "</urlset>")
    sitemap_path.write_text(sitemap, encoding="utf-8")

# Validate sitemap XML, both page canonicals, shared assets, and catalogue counts.
ET.parse(sitemap_path)
for p in [en_game, es_game]:
    page = p.read_text(encoding="utf-8")
    if "Zip Unlimited" not in page or "rel=\"canonical\"" not in page:
        raise SystemExit(f"Invalid game page: {p}")
if "../../zip-unlimited/assets/game.js" not in es_game.read_text(encoding="utf-8"):
    raise SystemExit("Spanish game JS path was not corrected")
for p in [ROOT / "index.html", ROOT / "es/index.html"]:
    html = p.read_text(encoding="utf-8")
    if 'data-game-slug="zip-unlimited"' not in html or '"numberOfItems":23' not in html:
        raise SystemExit(f"Catalogue update missing from {p}")
if not (ROOT / "zip-unlimited/assets/game.js").is_file() or not (ROOT / "zip-unlimited/assets/style.css").is_file():
    raise SystemExit("Shared game assets were not installed")
print("Zip Unlimited import validation passed.")
