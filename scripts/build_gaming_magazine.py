#!/usr/bin/env python3
"""Build localized MathVoro gaming magazine hubs and add them to sitemap.xml."""
import html
import json
import os
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = json.load(open(os.path.join(ROOT, "scripts", "content", "site.json"), encoding="utf-8"))
BASE = SITE["base"].rstrip("/")
LANGS = [item["code"] for item in SITE["languages"]]
DIRS = {item["code"]: item.get("dir", "ltr") for item in SITE["languages"]}
PATHS = {"ar": "", "pt-BR": "pt"}
GAMES = [
    ("minecraft", "Minecraft", "ماينكرافت", "Minecraft guides, survival tips, seeds, building ideas, add-ons and update explainers.", "أدلة ماينكرافت ونصائح البقاء والبذور وأفكار البناء والإضافات وشرح التحديثات."),
    ("roblox", "Roblox", "روبلوكس", "Roblox experiences, beginner guides, creator tutorials, safety information and practical tips.", "تجارب روبلوكس وأدلة المبتدئين وشروحات صناعة الألعاب ومعلومات السلامة والنصائح العملية."),
    ("fortnite", "Fortnite", "فورتنايت", "Fortnite updates, seasons, modes, challenges, settings and strategies for players.", "تحديثات فورتنايت ومواسمها وأطوارها وتحدياتها وإعداداتها واستراتيجيات اللعب."),
    ("gta", "GTA", "GTA", "Grand Theft Auto guides, missions, maps, characters, gameplay tips and verified franchise news.", "أدلة جراند ثفت أوتو والمهام والخرائط والشخصيات ونصائح اللعب وأخبار السلسلة الموثوقة."),
    ("pubg", "PUBG", "ببجي", "PUBG and PUBG Mobile maps, settings, sensitivity guides, strategies and update explainers.", "خرائط ببجي وببجي موبايل والإعدادات وأدلة الحساسية واستراتيجيات اللعب وشرح التحديثات."),
]
TEXT = {
 "ar": {"mag":"مجلة الألعاب","tag":"أدلة ومقالات موثوقة لعشاق ألعاب الفيديو","intro":"اكتشف أدلة عملية وشروحات ومعلومات عن أشهر ألعاب الفيديو. نراجع المعلومات قبل نشر المقالات ونحرص على تقديم محتوى أصلي مفيد.","games":"أقسام الألعاب","topics":"موضوعات القسم","soon":"نعمل على إعداد المقالات والأدلة لهذا القسم. ستظهر المقالات بعد البحث والتحقق والمراجعة التحريرية.","categories":["أدلة المبتدئين","التحديثات والأخبار","النصائح والاستراتيجيات","الأسرار ومحتوى اللعبة","الأسئلة الشائعة"],"browser":"ألعاب المتصفح","home":"الرئيسية","back":"العودة إلى مجلة الألعاب","language":"اللغة"},
 "en": {"mag":"Gaming Magazine","tag":"Useful guides for the world of video games","intro":"Explore practical guides, explainers and carefully checked information about popular video games. We publish original content after research and editorial review.","games":"Game hubs","topics":"What this hub will cover","soon":"Guides and articles for this hub are being researched. We will publish them after fact-checking and editorial review.","categories":["Beginner guides","Updates and news","Tips and strategies","Secrets and game content","Questions and answers"],"browser":"Browser games","home":"Home","back":"Back to Gaming Magazine","language":"Language"},
 "es": {"mag":"Revista de videojuegos","tag":"Guías útiles para descubrir el mundo de los videojuegos","intro":"Descubre guías prácticas, explicaciones e información revisada sobre videojuegos populares. Publicamos contenido original después de investigar y revisar los datos.","games":"Secciones de juegos","topics":"Temas de esta sección","soon":"Estamos investigando y preparando las guías de esta sección. Publicaremos los artículos después de verificar los datos y revisarlos.","categories":["Guías para principiantes","Novedades y noticias","Consejos y estrategias","Secretos y contenido del juego","Preguntas y respuestas"],"browser":"Juegos de navegador","home":"Inicio","back":"Volver a la revista","language":"Idioma"},
 "fr": {"mag":"Magazine jeux vidéo","tag":"Des guides utiles pour explorer le jeu vidéo","intro":"Découvrez des guides pratiques, des explications et des informations vérifiées sur les jeux populaires. Nos contenus originaux sont recherchés et relus avant publication.","games":"Rubriques de jeux","topics":"Sujets de cette rubrique","soon":"Les guides de cette rubrique sont en préparation. Les articles seront publiés après vérification des faits et relecture.","categories":["Guides pour débutants","Mises à jour et actualités","Conseils et stratégies","Secrets et contenu du jeu","Questions et réponses"],"browser":"Jeux navigateur","home":"Accueil","back":"Retour au magazine","language":"Langue"},
 "de": {"mag":"Gaming-Magazin","tag":"Nützliche Guides rund um Videospiele","intro":"Entdecke praktische Guides, Erklärungen und geprüfte Informationen zu beliebten Videospielen. Unsere Inhalte werden recherchiert und redaktionell geprüft.","games":"Spielbereiche","topics":"Themen dieses Bereichs","soon":"Die Guides für diesen Bereich werden vorbereitet. Artikel erscheinen erst nach Faktenprüfung und redaktioneller Kontrolle.","categories":["Einsteiger-Guides","Updates und Neuigkeiten","Tipps und Strategien","Geheimnisse und Spielinhalte","Fragen und Antworten"],"browser":"Browsergames","home":"Startseite","back":"Zurück zum Magazin","language":"Sprache"},
 "pt-BR": {"mag":"Revista de games","tag":"Guias úteis para explorar o universo dos videogames","intro":"Encontre guias práticos, explicações e informações verificadas sobre jogos populares. Publicamos conteúdo original após pesquisa e revisão editorial.","games":"Seções de jogos","topics":"Temas desta seção","soon":"Os guias desta seção estão sendo preparados. Os artigos serão publicados após verificação e revisão editorial.","categories":["Guias para iniciantes","Atualizações e notícias","Dicas e estratégias","Segredos e conteúdo do jogo","Perguntas e respostas"],"browser":"Jogos de navegador","home":"Início","back":"Voltar à revista","language":"Idioma"},
 "tr": {"mag":"Oyun Dergisi","tag":"Video oyunları dünyası için faydalı rehberler","intro":"Popüler video oyunları hakkında pratik rehberler, açıklamalar ve doğrulanmış bilgiler keşfedin. Özgün içerikler araştırma ve editoryal incelemeden sonra yayımlanır.","games":"Oyun bölümleri","topics":"Bu bölümün konuları","soon":"Bu bölümün rehberleri hazırlanıyor. Makaleler doğrulama ve editoryal incelemeden sonra yayımlanacak.","categories":["Yeni başlayanlar için rehberler","Güncellemeler ve haberler","İpuçları ve stratejiler","Sırlar ve oyun içeriği","Sorular ve cevaplar"],"browser":"Tarayıcı oyunları","home":"Ana sayfa","back":"Dergiye dön","language":"Dil"},
 "hi": {"mag":"गेमिंग पत्रिका","tag":"वीडियो गेम की दुनिया के लिए उपयोगी गाइड","intro":"लोकप्रिय वीडियो गेम पर उपयोगी गाइड, व्याख्याएँ और जाँची गई जानकारी पाएँ। मौलिक सामग्री शोध और संपादकीय समीक्षा के बाद प्रकाशित की जाती है।","games":"गेम अनुभाग","topics":"इस अनुभाग के विषय","soon":"इस अनुभाग के गाइड तैयार किए जा रहे हैं। तथ्य जाँच और संपादकीय समीक्षा के बाद लेख प्रकाशित होंगे।","categories":["शुरुआती गाइड","अपडेट और समाचार","टिप्स और रणनीतियाँ","रहस्य और गेम सामग्री","प्रश्न और उत्तर"],"browser":"ब्राउज़र गेम","home":"होम","back":"पत्रिका पर वापस जाएँ","language":"भाषा"},
 "id": {"mag":"Majalah Gaming","tag":"Panduan bermanfaat untuk dunia video game","intro":"Temukan panduan praktis, penjelasan, dan informasi terverifikasi tentang video game populer. Konten orisinal diterbitkan setelah riset dan tinjauan editorial.","games":"Kategori game","topics":"Topik dalam kategori ini","soon":"Panduan untuk kategori ini sedang disiapkan. Artikel akan diterbitkan setelah pemeriksaan fakta dan tinjauan editorial.","categories":["Panduan pemula","Pembaruan dan berita","Tips dan strategi","Rahasia dan konten game","Pertanyaan dan jawaban"],"browser":"Game browser","home":"Beranda","back":"Kembali ke majalah","language":"Bahasa"},
 "ja": {"mag":"ゲームマガジン","tag":"ビデオゲームを楽しむための実用ガイド","intro":"人気ゲームの実用ガイド、解説、確認済み情報を紹介します。オリジナル記事は調査と編集レビューを経て公開します。","games":"ゲーム別セクション","topics":"このセクションの内容","soon":"このセクションの記事を準備しています。事実確認と編集レビューの後に公開します。","categories":["初心者向けガイド","アップデートとニュース","ヒントと攻略","秘密とゲーム内コンテンツ","よくある質問"],"browser":"ブラウザーゲーム","home":"ホーム","back":"マガジンに戻る","language":"言語"},
 "ko": {"mag":"게임 매거진","tag":"비디오 게임 세계를 위한 실용 가이드","intro":"인기 게임에 관한 실용 가이드와 설명, 검증된 정보를 제공합니다. 독창적인 글은 조사와 편집 검토 후 게시합니다.","games":"게임별 섹션","topics":"이 섹션의 주제","soon":"이 섹션의 가이드를 준비하고 있습니다. 사실 확인과 편집 검토를 마친 후 게시합니다.","categories":["초보자 가이드","업데이트 및 뉴스","팁과 전략","비밀 및 게임 콘텐츠","질문과 답변"],"browser":"브라우저 게임","home":"홈","back":"매거진으로 돌아가기","language":"언어"},
 "zh-CN": {"mag":"游戏杂志","tag":"探索电子游戏世界的实用指南","intro":"了解热门电子游戏的实用指南、详细说明和经过核实的信息。原创文章将在完成调研和编辑审核后发布。","games":"游戏专区","topics":"本专区内容","soon":"我们正在准备本专区的指南和文章。内容经过事实核查和编辑审核后才会发布。","categories":["新手指南","更新与新闻","技巧与策略","秘密与游戏内容","常见问题"],"browser":"网页游戏","home":"首页","back":"返回杂志","language":"语言"},
}
def esc(value):
    return html.escape(str(value), quote=True)
def lang_path(lang):
    return PATHS.get(lang, lang) + "/" if PATHS.get(lang, lang) else ""
def page_path(lang, slug=None):
    prefix = lang_path(lang)
    return prefix + "gaming/" + (slug + "/" if slug else "")
def page_url(lang, slug=None):
    return BASE + "/" + page_path(lang, slug)
def write_page(lang, slug=None):
    t = TEXT[lang]
    game = next((g for g in GAMES if g[0] == slug), None)
    is_hub = game is not None
    title = (f"{game[1]} Guides & Articles" if lang == "en" else (f"{game[2]} — {t['topics']}" if lang == "ar" else f"{game[1]} — {t['topics']}")) if is_hub else t["mag"]
    title += " | MathVoro"
    description = (game[3] if lang != "ar" else game[4]) if is_hub else t["intro"]
    canonical = page_url(lang, slug)
    alternates = "\n".join(f'<link rel="alternate" hreflang="{esc(code)}" href="{esc(page_url(code, slug))}">' for code in LANGS)
    alternates += f'\n<link rel="alternate" hreflang="x-default" href="{esc(page_url(SITE.get("xDefaultLang", "en"), slug))}">'
    if is_hub:
        cards = ""
        categories = "".join(f'<li><span class="topic-index">{i:02d}</span><span>{esc(label)}</span></li>' for i, label in enumerate(t["categories"], 1))
        content = f'''<nav class="breadcrumbs"><a href="/{lang_path(lang)}gaming/">{esc(t["mag"])}</a><span>/</span><span>{esc(game[1] if lang != "ar" else game[2])}</span></nav>
<section class="hero game-hero"><p class="eyebrow">MATHVORO GAMING</p><h1>{esc(game[1] if lang != "ar" else game[2])}</h1><p>{esc(description)}</p><div class="notice">{esc(t["soon"])}</div><a class="back-link" href="/{lang_path(lang)}gaming/">← {esc(t["back"])}</a></section>
<section class="topics"><h2>{esc(t["topics"])}</h2><ol>{categories}</ol></section>'''
    else:
        for g in GAMES:
            label = g[2] if lang == "ar" else g[1]
            cards += f'<a class="game-card" href="/{page_path(lang, g[0])}"><span class="game-mark">{esc(g[1][0])}</span><span class="game-copy"><strong>{esc(label)}</strong><small>{esc(g[4] if lang == "ar" else g[3])}</small></span><span class="card-arrow" aria-hidden="true">↗</span></a>'
        content = f'''<section class="hero"><p class="eyebrow">MATHVORO · GAMING</p><h1>{esc(t["mag"])}</h1><p class="tagline">{esc(t["tag"])}</p><p>{esc(t["intro"])}</p></section>
<section class="catalog"><div class="section-heading"><div><p class="eyebrow">EXPLORE</p><h2>{esc(t["games"])}</h2></div><span class="count">05</span></div><div class="game-grid">{cards}</div></section>
<section class="editorial-note"><h2>{esc(t["mag"])}</h2><p>{esc(t["intro"])}</p></section>'''
    robots = "noindex,follow" if is_hub else "index,follow"
    schema = {"@context":"https://schema.org","@type":"CollectionPage","name":title,"description":description,"url":canonical,"inLanguage":lang}
    html_doc = f'''<!doctype html>
<html lang="{esc(lang)}" dir="{esc(DIRS.get(lang, "ltr"))}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title><meta name="description" content="{esc(description)}"><meta name="robots" content="{robots}">
<link rel="canonical" href="{esc(canonical)}">{alternates}
<meta property="og:type" content="website"><meta property="og:site_name" content="MathVoro"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(description)}"><meta property="og:url" content="{esc(canonical)}"><meta property="og:image" content="{BASE}/assets/og-mathvoro.png">
<meta name="twitter:card" content="summary_large_image"><link rel="stylesheet" href="/gaming-magazine.css?v=2">
<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script>
</head><body>
<header class="topbar"><a class="brand" href="/{lang_path(lang)}"><span class="brand-mark">M</span><span><b>MathVoro</b><small>GAMES · GUIDES · DISCOVERY</small></span></a>
<nav><a href="/{lang_path(lang)}gaming/">{esc(t["mag"])}</a><a href="/{lang_path(lang)}#games">{esc(t["browser"])}</a></nav>
<div class="language-links" aria-label="{esc(t["language"])}">{''.join(f'<a href="/{page_path(code, slug)}" lang="{esc(code)}">{esc(code)}</a>' for code in LANGS)}</div></header>
<main>{content}</main><footer><a href="/{lang_path(lang)}">{esc(t["home"])}</a><span>© MathVoro</span><span>{esc(t["mag"])}</span></footer>
</body></html>'''
    target = os.path.join(ROOT, page_path(lang, slug), "index.html")
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, "w", encoding="utf-8") as handle:
        handle.write(html_doc)
def write_css():
    css = r""":root{--bg:#f5f7f6;--surface:#fff;--ink:#152720;--muted:#63736c;--line:#dfe8e3;--green:#167c59;--mint:#e6f5ee;--shadow:0 18px 55px #173c2b0d}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.7 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}.topbar{min-height:78px;max-width:1180px;margin:auto;padding:12px 24px;display:flex;align-items:center;gap:26px;border-bottom:1px solid var(--line)}.brand{display:flex;align-items:center;gap:11px;text-decoration:none;color:inherit;margin-right:auto}.brand-mark{display:grid;place-items:center;width:40px;height:40px;border-radius:13px;background:#143f30;color:#d4f5e4;font-weight:900;font-size:22px}.brand b,.brand small{display:block}.brand b{font-size:17px;line-height:1.2}.brand small{font-size:9px;letter-spacing:1.4px;color:var(--muted)}nav{display:flex;gap:22px}nav a,.back-link,footer a{color:var(--green);text-decoration:none;font-weight:650}.language-links{display:flex;gap:6px;flex-wrap:wrap;max-width:190px}.language-links a{font-size:10px;color:var(--muted);text-decoration:none;border:1px solid var(--line);padding:2px 5px;border-radius:6px}main{max-width:1120px;margin:auto;padding:0 24px 80px}.hero{padding:76px 0 48px;max-width:790px}.eyebrow{display:block;color:var(--green);font-size:11px;font-weight:800;letter-spacing:1.7px;margin:0 0 13px}.hero h1{font-size:clamp(38px,6vw,66px);letter-spacing:-2px;line-height:1.08;margin:0 0 16px}.tagline{font-size:22px;color:var(--ink)!important;font-weight:650}.hero p{color:var(--muted);font-size:17px;max-width:740px}.catalog{padding:24px 0 48px}.section-heading{display:flex;align-items:end;justify-content:space-between;margin-bottom:20px}.section-heading h2,.topics h2,.editorial-note h2{font-size:30px;line-height:1.2;margin:0}.count{font-size:12px;color:var(--muted)}.game-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.game-card{display:flex;align-items:center;gap:15px;min-height:112px;padding:19px;border:1px solid var(--line);border-radius:18px;background:var(--surface);box-shadow:var(--shadow);color:inherit;text-decoration:none;transition:transform .18s,border-color .18s}.game-card:hover{transform:translateY(-3px);border-color:#a6d6bf}.game-mark{width:48px;height:48px;flex:0 0 48px;border-radius:14px;display:grid;place-items:center;background:var(--mint);color:var(--green);font-size:21px;font-weight:900}.game-copy{min-width:0}.game-copy strong,.game-copy small{display:block}.game-copy strong{font-size:18px}.game-copy small{margin-top:4px;color:var(--muted);font-size:12px;line-height:1.45}.card-arrow{margin-inline-start:auto;color:var(--green)}.editorial-note{padding:28px;border:1px solid var(--line);border-radius:18px;background:var(--mint)}.editorial-note p{color:var(--muted);max-width:760px}.breadcrumbs{padding-top:30px;display:flex;gap:10px;color:var(--muted);font-size:13px}.breadcrumbs a{color:var(--green);text-decoration:none}.game-hero{padding:45px 0 28px}.notice{padding:18px 20px;margin:22px 0;border-left:3px solid var(--green);background:var(--mint);border-radius:0 12px 12px 0;color:var(--muted)}.topics{max-width:760px;padding:28px;border:1px solid var(--line);border-radius:18px;background:var(--surface)}.topics ol{list-style:none;padding:0;margin:20px 0 0}.topics li{display:flex;gap:16px;align-items:center;padding:13px 0;border-bottom:1px solid var(--line);font-weight:650}.topics li:last-child{border:0}.topic-index{font-size:12px;color:var(--green);font-weight:850}footer{max-width:1120px;margin:auto;padding:25px 24px 40px;border-top:1px solid var(--line);display:flex;justify-content:space-between;color:var(--muted);font-size:12px}html[dir=rtl] body{font-family:Tahoma,Arial,sans-serif}html[dir=rtl] .brand{margin-right:0;margin-left:auto}html[dir=rtl] .notice{border-left:0;border-right:3px solid var(--green);border-radius:12px 0 0 12px}@media(max-width:760px){.topbar{padding:12px 18px;gap:12px;flex-wrap:wrap}.topbar nav{order:3;width:100%;justify-content:space-between}.language-links{max-width:100%;order:4}.hero{padding:52px 0 32px}.hero h1{letter-spacing:-1px}main{padding:0 18px 56px}.game-grid{grid-template-columns:1fr}.game-card{min-height:100px}.section-heading h2,.topics h2,.editorial-note h2{font-size:25px}footer{padding:20px 18px 30px;gap:12px;flex-wrap:wrap}}@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}"""
    with open(os.path.join(ROOT, "gaming-magazine.css"), "w", encoding="utf-8") as handle:
        handle.write(css)
def update_sitemap():
    ET.register_namespace("", "http://www.sitemaps.org/schemas/sitemap/0.9")
    ET.register_namespace("xhtml", "http://www.w3.org/1999/xhtml")
    ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
    xns = "{http://www.w3.org/1999/xhtml}"
    path = os.path.join(ROOT, "sitemap.xml")
    tree = ET.parse(path)
    root = tree.getroot()
    known = {node.findtext(ns+"loc") for node in root.findall(ns+"url")}
    for slug, *_ in [("",)]:
        pass
    for game in GAMES:
        for lang in LANGS:
            loc = page_url(lang, game[0])
            if loc in known:
                continue
            entry = ET.SubElement(root, ns+"url")
            ET.SubElement(entry, ns+"loc").text = loc
            ET.SubElement(entry, ns+"lastmod").text = SITE.get("lastmod", "2026-12-08")
            ET.SubElement(entry, ns+"changefreq").text = "weekly"
            ET.SubElement(entry, ns+"priority").text = "0.6"
            for code in LANGS:
                ET.SubElement(entry, xns+"link", {"rel":"alternate","hreflang":code,"href":page_url(code, game[0])})
            ET.SubElement(entry, xns+"link", {"rel":"alternate","hreflang":"x-default","href":page_url(SITE.get("xDefaultLang","en"), game[0])})
    ET.indent(tree, space="  ")
    tree.write(path, encoding="utf-8", xml_declaration=True)
def build():
    write_css()
    for lang in LANGS:
        write_page(lang)
        for game in GAMES:
            write_page(lang, game[0])
    update_sitemap()
    print(f"Gaming magazine: generated {len(LANGS)} localized magazine pages and {len(LANGS)*len(GAMES)} game hubs.")
if __name__ == "__main__":
    build()
