#!/usr/bin/env python3
"""Build localized MathVoro gaming magazine hubs and add them to sitemap.xml."""
import html
import json
import os
import shutil
import xml.etree.ElementTree as ET
from urllib.parse import urlsplit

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
 "ar": {"mag":"مجلة الألعاب","tag":"أدلة ومقالات موثوقة لعشاق ألعاب الفيديو","intro":"اكتشف أدلة عملية وشروحات ومعلومات عن أشهر ألعاب الفيديو. نراجع المعلومات قبل نشر المقالات ونحرص على تقديم محتوى أصلي مفيد.","games":"أقسام الألعاب","topics":"موضوعات القسم","soon":"نعمل على إعداد المقالات والأدلة لهذا القسم. ستظهر المقالات بعد البحث والتحقق والمراجعة التحريرية.","categories":["أدلة المبتدئين","التحديثات والأخبار","النصائح والاستراتيجيات","الأسرار ومحتوى اللعبة","الأسئلة الشائعة"],"browser":"ألعاب المتصفح","home":"الرئيسية","back":"العودة إلى مجلة الألعاب","language":"اللغة","explore":"استكشف الأقسام","articles_heading":"أحدث المقالات","soon_heading":"المحتوى قيد الإعداد","published_note":"محتوى محرر ومراجع","quality_heading":"محتوى يستحق وقتك","quality_note":"لا ننشر صفحات تجريبية أو مقالات منسوخة. كل دليل يمر بالبحث والتحقق والمراجعة قبل ظهوره هنا.","toc":"فهرس المحتويات","sources":"المصادر والمراجع","related":"مقالات ذات صلة","ad_placeholder":"مساحة إعلانية مستقبلية"},
 "en": {"mag":"Gaming Magazine","tag":"Useful guides for the world of video games","intro":"Explore practical guides, explainers and carefully checked information about popular video games. We publish original content after research and editorial review.","games":"Game hubs","topics":"What this hub will cover","soon":"Guides and articles for this hub are being researched. We will publish them after fact-checking and editorial review.","categories":["Beginner guides","Updates and news","Tips and strategies","Secrets and game content","Questions and answers"],"browser":"Browser games","home":"Home","back":"Back to Gaming Magazine","language":"Language","explore":"Explore game hubs","articles_heading":"Latest articles","soon_heading":"Editorial work in progress","published_note":"Published after review","quality_heading":"Built for useful reading","quality_note":"We do not publish filler pages or copied articles. Every guide appears after research, fact-checking and editorial review.","toc":"Table of contents","sources":"Sources","related":"Related articles","ad_placeholder":"Future ad placement"},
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
_EXTRA_TEXT = {
 "es": ["Explorar secciones", "Últimos artículos", "Contenido en preparación", "Publicado tras revisión", "Lecturas útiles", "No publicamos páginas de relleno ni artículos copiados. Cada guía se investiga, verifica y revisa antes de publicarse.", "Índice", "Fuentes", "Artículos relacionados", "Espacio publicitario futuro"],
 "fr": ["Explorer les rubriques", "Derniers articles", "Contenu en préparation", "Publié après vérification", "Des lectures utiles", "Nous ne publions ni pages de remplissage ni articles copiés. Chaque guide est recherché, vérifié et relu avant publication.", "Sommaire", "Sources", "Articles associés", "Emplacement publicitaire futur"],
 "de": ["Spielbereiche entdecken", "Neueste Artikel", "Inhalt in Vorbereitung", "Nach Prüfung veröffentlicht", "Nützliche Lektüre", "Wir veröffentlichen keine Füllseiten oder kopierten Artikel. Jeder Guide wird recherchiert, geprüft und redaktionell überarbeitet.", "Inhaltsverzeichnis", "Quellen", "Ähnliche Artikel", "Zukünftiger Werbeplatz"],
 "pt-BR": ["Explorar seções", "Artigos recentes", "Conteúdo em preparação", "Publicado após revisão", "Leitura útil", "Não publicamos páginas de preenchimento nem artigos copiados. Cada guia passa por pesquisa, verificação e revisão editorial.", "Índice", "Fontes", "Artigos relacionados", "Espaço publicitário futuro"],
 "tr": ["Oyun bölümlerini keşfet", "Son makaleler", "İçerik hazırlanıyor", "İnceleme sonrası yayımlandı", "Faydalı okumalar", "Dolgu sayfalar veya kopya makaleler yayımlamıyoruz. Her rehber araştırma, doğrulama ve editoryal incelemeden geçer.", "İçindekiler", "Kaynaklar", "İlgili makaleler", "Gelecekteki reklam alanı"],
 "hi": ["गेम अनुभाग देखें", "नवीनतम लेख", "सामग्री तैयार हो रही है", "समीक्षा के बाद प्रकाशित", "उपयोगी जानकारी", "हम भराव पृष्ठ या कॉपी किए गए लेख प्रकाशित नहीं करते। हर गाइड शोध, तथ्य-जाँच और संपादकीय समीक्षा के बाद आता है।", "विषय-सूची", "स्रोत", "संबंधित लेख", "भविष्य का विज्ञापन स्थान"],
 "id": ["Jelajahi kategori game", "Artikel terbaru", "Konten sedang disiapkan", "Diterbitkan setelah ditinjau", "Bacaan yang bermanfaat", "Kami tidak menerbitkan halaman pengisi atau artikel salinan. Setiap panduan melalui riset, verifikasi, dan tinjauan editorial.", "Daftar isi", "Sumber", "Artikel terkait", "Tempat iklan mendatang"],
 "ja": ["ゲーム別に見る", "最新記事", "コンテンツを準備中", "確認後に公開", "役立つ読み物", "埋め合わせのページや転載記事は公開しません。各ガイドは調査、確認、編集レビューを経て公開します。", "目次", "出典", "関連記事", "将来の広告枠"],
 "ko": ["게임 섹션 둘러보기", "최신 글", "콘텐츠 준비 중", "검토 후 게시", "도움이 되는 읽을거리", "채우기용 페이지나 복사한 글은 게시하지 않습니다. 모든 가이드는 조사, 검증, 편집 검토를 거칩니다.", "목차", "출처", "관련 글", "향후 광고 공간"],
 "zh-CN": ["探索游戏专区", "最新文章", "内容准备中", "审核后发布", "值得阅读的内容", "我们不发布填充页面或复制文章。每篇指南都会经过调研、核实和编辑审核。", "目录", "来源", "相关文章", "未来广告位"]
}
for _lang, _values in _EXTRA_TEXT.items():
    _t = TEXT[_lang]
    for _key, _value in zip(("explore", "articles_heading", "soon_heading", "published_note", "quality_heading", "quality_note", "toc", "sources", "related", "ad_placeholder"), _values):
        _t[_key] = _value


def esc(value):
    return html.escape(str(value), quote=True)
def lang_path(lang):
    return PATHS.get(lang, lang) + "/" if PATHS.get(lang, lang) else ""
def page_path(lang, slug=None):
    prefix = lang_path(lang)
    return prefix + "gaming/" + (slug + "/" if slug else "")
def page_url(lang, slug=None):
    return BASE + "/" + page_path(lang, slug)
def load_articles():
    path = os.path.join(ROOT, "scripts", "content", "gaming_articles.json")
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def article_for(lang, slug):
    return next((item for item in load_articles() if item.get("lang") == lang and item.get("slug") == slug and item.get("published")), None)


def article_path(lang, slug):
    return page_path(lang, "article/" + slug)


def article_card(article, lang):
    href = "/" + article_path(lang, article["slug"])
    return (f'<a class="article-card" href="{esc(href)}">'
            f'<span class="article-card-media" aria-hidden="true">{esc(article.get("game_short", "M"))}</span>'
            f'<span class="article-card-copy"><span class="article-card-meta">{esc(article.get("category", "Guide"))}</span>'
            f'<strong>{esc(article["title"])}</strong><small>{esc(article.get("summary", ""))}</small></span>'
            '<span class="card-arrow" aria-hidden="true">↗</span></a>')


def shared_head(title, description, canonical, alternates, robots, schema):
    return (f'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{esc(title)}</title><meta name="description" content="{esc(description)}"><meta name="robots" content="{robots}">'
            f'<link rel="canonical" href="{esc(canonical)}">{alternates}'
            f'<meta property="og:type" content="website"><meta property="og:site_name" content="MathVoro">'
            f'<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(description)}">'
            f'<meta property="og:url" content="{esc(canonical)}"><meta property="og:image" content="{BASE}/assets/og-mathvoro.png">'
            f'<meta name="twitter:card" content="summary_large_image"><link rel="stylesheet" href="/gaming-magazine.css?v=3">'
            f'<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script>')


def site_header(lang, t, slug=None, article_game=None):
    def language_href(code):
        if article_game:
            target = article_path(code, slug) if article_for(code, slug) else page_path(code, article_game)
        else:
            target = page_path(code, slug)
        return '/' + target
    links = ''.join(f'<a href="{esc(language_href(code))}" lang="{esc(code)}">{esc(code)}</a>' for code in LANGS)
    return (f'<header class="topbar"><a class="brand" href="/{lang_path(lang)}"><span class="brand-mark">M</span><span><b>MathVoro</b><small>GAMES · GUIDES · DISCOVERY</small></span></a>'
            f'<nav class="main-nav" aria-label="{esc(t["mag"])}"><a href="/{lang_path(lang)}gaming/">{esc(t["mag"])}</a><a href="/{lang_path(lang)}#games">{esc(t["browser"])}</a></nav>'
            f'<details class="language-picker"><summary>{esc(lang)}</summary><div class="language-links" aria-label="{esc(t["language"])}">{links}</div></details></header>')


def site_footer(lang, t):
    return (f'<footer><div><a href="/{lang_path(lang)}">MathVoro</a><p>{esc(t["intro"])}</p></div>'
            f'<nav><a href="/{lang_path(lang)}about.html">About</a><a href="/{lang_path(lang)}contact.html">Contact</a><a href="/{lang_path(lang)}privacy-policy.html">Privacy</a></nav>'
            '<small>© 2026 MathVoro</small></footer>')


def toc_html(article):
    return '<ol>' + ''.join(f'<li><a href="#{esc(item["id"])}">{esc(item["title"])}</a></li>' for item in article.get("toc", [])) + '</ol>'


def write_page(lang, slug=None):
    t = TEXT[lang]
    game = next((g for g in GAMES if g[0] == slug), None)
    is_hub = game is not None
    published = [a for a in load_articles() if a.get("lang") == lang and a.get("published")]
    game_articles = [a for a in published if a.get("game") == slug] if is_hub else published
    title = (f'{game[1]} Guides & Articles' if lang == 'en' else (f'{game[2]} — {t["topics"]}' if lang == 'ar' else f'{game[1]} — {t["topics"]}')) if is_hub else t['mag']
    title += ' | MathVoro'
    description = (game[3] if lang != 'ar' else game[4]) if is_hub else t['intro']
    canonical = page_url(lang, slug)
    alternates = ''.join(f'<link rel="alternate" hreflang="{code}" href="{page_url(code, slug)}">' for code in LANGS)
    alternates += f'<link rel="alternate" hreflang="x-default" href="{page_url(SITE.get("xDefaultLang", "en"), slug)}">'
    if is_hub:
        label = game[2] if lang == 'ar' else game[1]
        categories = ''.join(f'<li><span class="topic-index">{i:02d}</span><span>{esc(item)}</span></li>' for i, item in enumerate(t['categories'], 1))
        if game_articles:
            article_section = f'<section class="content-section"><div class="section-heading"><div><p class="eyebrow">{esc(t["mag"])}</p><h2>{esc(t["articles_heading"])}</h2></div></div><div class="article-grid">{"".join(article_card(a, lang) for a in game_articles)}</div></section>'
            notice = t['published_note']
            robots = 'index,follow'
        else:
            article_section = f'<section class="editorial-note"><span class="eyebrow">{esc(t["topics"])}</span><h2>{esc(t["soon_heading"])}</h2><p>{esc(t["soon"])}</p></section>'
            notice = t['soon']
            robots = 'noindex,follow'
        content = (f'<nav class="breadcrumbs"><a href="/{lang_path(lang)}gaming/">{esc(t["mag"])}</a><span>/</span><span>{esc(label)}</span></nav>'
                   f'<section class="hero game-hero"><p class="eyebrow">MATHVORO GAMING / {esc(label)}</p><h1>{esc(label)}</h1><p>{esc(description)}</p><div class="notice">{esc(notice)}</div><a class="back-link" href="/{lang_path(lang)}gaming/">← {esc(t["back"])}</a></section>{article_section}'
                   f'<section class="topics"><h2>{esc(t["topics"])}</h2><ol>{categories}</ol></section>')
    else:
        cards = ''.join(f'<a class="game-card" href="/{page_path(lang, g[0])}"><span class="game-mark game-{g[0]}">{esc(g[1][0])}</span><span class="game-copy"><strong>{esc(g[2] if lang == "ar" else g[1])}</strong><small>{esc(g[4] if lang == "ar" else g[3])}</small></span><span class="card-arrow" aria-hidden="true">↗</span></a>' for g in GAMES)
        latest = '' if not published else f'<section class="content-section"><div class="section-heading"><div><p class="eyebrow">LATEST</p><h2>{esc(t["articles_heading"])}</h2></div><span class="count">{len(published):02d}</span></div><div class="article-grid">{"".join(article_card(a, lang) for a in published[:6])}</div></section>'
        content = (f'<section class="hero"><div class="hero-copy"><p class="eyebrow">MATHVORO · GAMING</p><h1>{esc(t["mag"])}</h1><p class="tagline">{esc(t["tag"])}</p><p>{esc(t["intro"])}</p><a class="primary-link" href="#game-hubs">{esc(t["explore"])} ↓</a></div><div class="hero-orbit" aria-hidden="true"><span>⌘</span><span>✦</span><span>◈</span><span>◌</span></div></section>{latest}'
                   f'<section id="game-hubs" class="catalog"><div class="section-heading"><div><p class="eyebrow">EXPLORE</p><h2>{esc(t["games"])}</h2></div><span class="count">05</span></div><div class="game-grid">{cards}</div></section>'
                   f'<section class="editorial-note"><span class="eyebrow">EDITORIAL STANDARD</span><h2>{esc(t["quality_heading"])}</h2><p>{esc(t["quality_note"])}</p></section>')
        robots = 'index,follow'
    schema = {'@context':'https://schema.org','@type':'CollectionPage','name':title,'description':description,'url':canonical,'inLanguage':lang}
    html_doc = f'<!doctype html><html lang="{esc(lang)}" dir="{esc(DIRS.get(lang, "ltr"))}"><head>{shared_head(title, description, canonical, alternates, robots, schema)}</head><body>{site_header(lang, t, slug)}<main>{content}</main>{site_footer(lang, t)}</body></html>'
    target = os.path.join(ROOT, page_path(lang, slug), 'index.html')
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, 'w', encoding='utf-8') as handle:
        handle.write(html_doc)


def write_article_page(article):
    lang, slug = article['lang'], article['slug']
    t = TEXT[lang]
    canonical = BASE + '/' + article_path(lang, slug)
    alternates = ''.join(f'<link rel="alternate" hreflang="{code}" href="{BASE}/{article_path(code, slug)}">' for code in LANGS if article_for(code, slug))
    schema = {'@context':'https://schema.org','@type':'Article','headline':article['title'],'description':article['summary'],'url':canonical,'datePublished':article['published'],'dateModified':article.get('updated', article['published']),'author':{'@type':'Person','name':article['author']},'inLanguage':lang}
    related = ''.join(f'<li><a href="/{article_path(lang, item["slug"])}">{esc(item["title"])}</a></li>' for item in load_articles() if item.get('lang') == lang and item.get('slug') != slug and item.get('published'))
    sources = ''.join('<li><a href="{}" rel="nofollow noopener">{}</a></li>'.format(esc(item['url']), esc(item['title'])) for item in article.get('sources', []))
    related_section = f'<nav class="article-related"><h2>{esc(t["related"])}</h2><ul>{related}</ul></nav>' if related else ''
    article_html = (f'<article class="gaming-article"><nav class="article-breadcrumbs"><a href="/{lang_path(lang)}gaming/">{esc(t["mag"])}</a><span>/</span><a href="/{page_path(lang, article["game"])}">{esc(article.get("game_name", article["game"]))}</a><span>/</span><span>{esc(article["title"])}</span></nav>'
                    f'<div class="article-layout"><div class="article-main-column"><header class="article-header"><p class="article-kicker">{esc(article.get("game_name", article["game"]))} · {esc(article.get("category", "Guide"))}</p><h1>{esc(article["title"])}</h1><p class="article-deck">{esc(article["summary"])}</p><div class="article-meta"><span>{esc(article["author"])}</span><time datetime="{esc(article["published"])}">{esc(article["published"])}</time><time datetime="{esc(article.get("updated", article["published"]))}">{esc(article.get("updated", article["published"]))}</time></div></header>'
                    f'<figure class="article-feature-image"><img src="{esc(article["image"])}" alt="{esc(article.get("image_alt", article["title"]))}" width="1200" height="675" loading="eager"><figcaption>{esc(article.get("image_caption", ""))}</figcaption></figure><nav class="article-toc" aria-label="{esc(t["toc"])}"><h2>{esc(t["toc"])}</h2>{toc_html(article)}</nav><div class="article-body">{article.get("body_html", "")}</div><section class="article-sources"><h2>{esc(t["sources"])}</h2><ul>{sources}</ul></section>{related_section}'
                    f'</div><aside class="article-sidebar"><div class="ad-slot ad-slot-sidebar"><span class="ad-slot-label">{esc(t["ad_placeholder"])}</span><div class="ad-slot-space" data-ad-placement="article-sidebar"></div></div></aside></div></article>')
    html_doc = f'<!doctype html><html lang="{esc(lang)}" dir="{esc(DIRS.get(lang, "ltr"))}"><head>{shared_head(article["title"] + " | MathVoro", article["summary"], canonical, alternates, "index,follow", schema)}</head><body>{site_header(lang, t, slug, article["game"])}<main>{article_html}</main>{site_footer(lang, t)}</body></html>'
    target = os.path.join(ROOT, article_path(lang, slug), 'index.html')
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, 'w', encoding='utf-8') as handle:
        handle.write(html_doc)


def write_css():
    return

def cleanup_generated_articles():
    published = {(item.get('lang'), item.get('slug')) for item in load_articles() if item.get('published')}
    for lang in LANGS:
        article_root = os.path.join(ROOT, lang_path(lang), 'gaming', 'article')
        if not os.path.isdir(article_root):
            continue
        for entry in os.listdir(article_root):
            if (lang, entry) not in published:
                shutil.rmtree(os.path.join(article_root, entry), ignore_errors=True)

def update_sitemap():
    # Empty game hubs are intentionally noindex until they contain useful articles.
    # Keep the magazine landing pages in sitemap.xml, but exclude noindex game hubs.
    ET.register_namespace("", "http://www.sitemaps.org/schemas/sitemap/0.9")
    ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
    path = os.path.join(ROOT, "sitemap.xml")
    tree = ET.parse(path)
    root = tree.getroot()
    slugs = {game[0] for game in GAMES}
    for entry in list(root.findall(ns + "url")):
        loc = entry.findtext(ns + "loc", "")
        segments = [part for part in urlsplit(loc).path.split("/") if part]
        if "gaming" in segments:
            index = segments.index("gaming")
            if index + 1 < len(segments) and segments[index + 1] in slugs:
                root.remove(entry)
    ET.indent(tree, space="  ")
    tree.write(path, encoding="utf-8", xml_declaration=True)
def build():
    write_css()
    cleanup_generated_articles()
    for lang in LANGS:
        write_page(lang)
        for game in GAMES:
            write_page(lang, game[0])
    for article in load_articles():
        if article.get("published"):
            write_article_page(article)
    update_sitemap()
    print(f"Gaming magazine: generated {len(LANGS)} localized magazine pages and {len(LANGS)*len(GAMES)} game hubs.")
if __name__ == "__main__":
    build()
