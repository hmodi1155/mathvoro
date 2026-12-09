#!/usr/bin/env python3
"""Build localized MathVoro Gaming Magazine (v5 editorial design) across 12 languages
and 9 categories, and update sitemap.xml with published hubs and articles.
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
PATHS = {"ar": "", "pt-BR": "pt"}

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
    "ar": {
        "minecraft": ("ماينكرافت", "أدلة ماينكرافت ونصائح البقاء والبذور وأفكار البناء وشرح التحديثات."),
        "roblox": ("روبلوكس", "تجارب روبلوكس وأدلة المبتدئين وشروحات صناعة الألعاب ومعلومات السلامة."),
        "gta": ("GTA", "أدلة جراند ثفت أوتو والمهام والخرائط والشخصيات وأخبار السلسلة الموثوقة."),
        "fortnite": ("فورتنايت", "تحديثات فورتنايت ومواسمها وأطوارها وتحدياتها وإعداداتها واستراتيجيات اللعب."),
        "pubg": ("ببجي", "خرائط ببجي وببجي موبايل والإعدادات وأدلة الحساسية واستراتيجيات الفوز."),
        "valorant": ("فالورانت", "أدلة العملاء والخرائط وإعدادات التصويب وتحديثات المواسم التنافسية."),
        "news": ("أخبار الألعاب", "تغطية التحديثات الرئيسية والميزات الجديدة وتغييرات الألعاب الموثقة."),
        "guides-tips": ("الأدلة والنصائح", "أدلة عملية خطوة بخطوة وأفكار إبداعية ونصائح لتحسين أسلوب لعبك."),
        "reviews": ("مراجعات الألعاب", "مراجعات موضوعية وتقييمات تحليلية لتجارب اللعب والتحديثات الكبرى."),
    },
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
    "fr": {
        "minecraft": ("Minecraft", "Guides Minecraft, conseils de survie, graines, idées de construction et mises à jour."),
        "roblox": ("Roblox", "Expériences Roblox, guides débutants, tutoriels créateurs et sécurité."),
        "gta": ("GTA", "Guides Grand Theft Auto, missions, cartes, personnages et actualités vérifiées."),
        "fortnite": ("Fortnite", "Mises à jour, saisons, modes, défis, réglages et stratégies Fortnite."),
        "pubg": ("PUBG", "Cartes PUBG et PUBG Mobile, réglages, sensibilité et tactiques de survie."),
        "valorant": ("Valorant", "Guides d'agents, cartes, réglages de viseur et analyses de patchs."),
        "news": ("Actualités Gaming", "Actualités vérifiées des mises à jour majeures et nouvelles mécaniques."),
        "guides-tips": ("Guides & Astuces", "Guides pratiques étape par étape, constructions créatives et stratégies."),
        "reviews": ("Tests & Critiques", "Tests approfondis et avis éditoriaux sur les jeux et mises à jour majeures."),
    },
    "de": {
        "minecraft": ("Minecraft", "Minecraft-Guides, Überlebenstipps, Seeds, Bauideen und Update-Erklärungen."),
        "roblox": ("Roblox", "Roblox-Erlebnisse, Einsteiger-Guides, Creator-Tutorials und Sicherheitstipps."),
        "gta": ("GTA", "Guides zu Grand Theft Auto, Missionen, Karten, Charakteren und geprüften News."),
        "fortnite": ("Fortnite", "Fortnite-Updates, Saisons, Modi, Herausforderungen, Einstellungen und Strategien."),
        "pubg": ("PUBG", "PUBG- und PUBG-Mobile-Karten, Einstellungen, Sensitivität und Taktiken."),
        "valorant": ("Valorant", "Agenten-Guides, Karten-Tipps, Fadenkreuz-Einstellungen und Patch-Analysen."),
        "news": ("Gaming-News", "Geprüfte Berichte zu großen Updates, neuen Mechaniken und Patch-Notes."),
        "guides-tips": ("Guides & Tipps", "Schritt-für-Schritt-Anleitungen, kreative Bauideen und Spielstrategien."),
        "reviews": ("Spiele-Tests", "Ausführliche redaktionelle Tests und Einschätzungen zu Spielen und Updates."),
    },
    "pt-BR": {
        "minecraft": ("Minecraft", "Guias de Minecraft, dicas de sobrevivência, sementes, ideias de construção e atualizações."),
        "roblox": ("Roblox", "Experiências do Roblox, guias para iniciantes, tutoriais de criação e segurança."),
        "gta": ("GTA", "Guias de Grand Theft Auto, missões, mapas, personagens e notícias verificadas."),
        "fortnite": ("Fortnite", "Atualizações, temporadas, modos, desafios, configurações e estratégias de Fortnite."),
        "pubg": ("PUBG", "Mapas de PUBG e PUBG Mobile, configurações, sensibilidade e táticas."),
        "valorant": ("Valorant", "Guias de agentes, mapas, mira e análises de atualizações competitivas."),
        "news": ("Notícias Gaming", "Cobertura verificada de patches importantes, novos recursos e novidades."),
        "guides-tips": ("Guias e Dicas", "Passo a passo prático, construções criativas e estratégias para evoluir."),
        "reviews": ("Análises", "Análises editoriais equilibradas de jogos e grandes atualizações."),
    },
    "tr": {
        "minecraft": ("Minecraft", "Minecraft rehberleri, hayatta kalma ipuçları, seed'ler, yapı fikirleri ve güncellemeler."),
        "roblox": ("Roblox", "Roblox deneyimleri, başlangıç rehberleri, geliştirici eğitimleri ve güvenlik."),
        "gta": ("GTA", "Grand Theft Auto rehberleri, görevler, haritalar, karakterler ve doğrulanmış haberler."),
        "fortnite": ("Fortnite", "Fortnite güncellemeleri, sezonları, modları, görevleri, ayarları ve stratejileri."),
        "pubg": ("PUBG", "PUBG ve PUBG Mobile haritaları, ayarlar, hassasiyet rehberleri ve taktikler."),
        "valorant": ("Valorant", "Ajan rehberleri, harita taktikleri, nişangah ayarları ve yama analizleri."),
        "news": ("Oyun Haberleri", "Önemli yamalar, yeni özellikler ve doğrulanmış oyun güncellemeleri."),
        "guides-tips": ("Rehberler ve İpuçları", "Adım adım kılavuzlar, yaratıcı fikirler ve pratik oyun stratejileri."),
        "reviews": ("Oyun İncelemeleri", "Oyunlar ve büyük güncellemeler hakkında kapsamlı editoryal incelemeler."),
    },
    "hi": {
        "minecraft": ("Minecraft", "Minecraft गाइड, सर्वाइवल टिप्स, सीड्स, बिल्डिंग आइडिया और अपडेट की जानकारी।"),
        "roblox": ("Roblox", "Roblox अनुभव, शुरुआती गाइड, क्रिएटर ट्यूटोरियल और सुरक्षा जानकारी।"),
        "gta": ("GTA", "Grand Theft Auto गाइड, मिशन, नक्शे, किरदार और सत्यापित खबरें।"),
        "fortnite": ("Fortnite", "Fortnite अपडेट, सीज़न, मोड, चुनौतियाँ, सेटिंग्स और रणनीतियाँ।"),
        "pubg": ("PUBG", "PUBG और PUBG Mobile नक्शे, सेटिंग्स, संवेदनशीलता गाइड और रणनीतियाँ।"),
        "valorant": ("Valorant", "एजेंट गाइड, मैप टिप्स, क्रॉसहेयर सेटिंग्स और पैच विश्लेषण।"),
        "news": ("गेमिंग न्यूज़", "बड़े अपडेट, नई सुविधाओं और सत्यापित गेम समाचारों की जानकारी।"),
        "guides-tips": ("गाइड्स और टिप्स", "आसान चरण-दर-चरण गाइड, रचनात्मक आइडिया और व्यावहारिक सुझाव।"),
        "reviews": ("गेम रिव्यूज़", "लोकप्रिय गेम्स और बड़े अपडेट्स की संतुलित संपादकीय समीक्षाएँ।"),
    },
    "id": {
        "minecraft": ("Minecraft", "Panduan Minecraft, tips bertahan hidup, seed, ide bangunan, dan pembaruan."),
        "roblox": ("Roblox", "Pengalaman Roblox, panduan pemula, tutorial kreator, dan informasi keamanan."),
        "gta": ("GTA", "Panduan Grand Theft Auto, misi, peta, karakter, dan berita terverifikasi."),
        "fortnite": ("Fortnite", "Pembaruan, musim, mode, tantangan, pengaturan, dan strategi Fortnite."),
        "pubg": ("PUBG", "Peta PUBG dan PUBG Mobile, pengaturan, panduan sensitivitas, dan taktik."),
        "valorant": ("Valorant", "Panduan agen, strategi peta, pengaturan crosshair, dan analisis patch."),
        "news": ("Berita Gaming", "Liputan terverifikasi mengenai patch besar, fitur baru, dan pembaruan game."),
        "guides-tips": ("Panduan & Tips", "Panduan langkah demi langkah, ide kreatif, dan strategi bermain."),
        "reviews": ("Ulasan Game", "Ulasan editorial mendalam dan objektif untuk game serta pembaruan besar."),
    },
    "ja": {
        "minecraft": ("Minecraft", "Minecraftの攻略、サバイバルのコツ、シード値、建築アイデア、アップデート解説。"),
        "roblox": ("Roblox", "Robloxの体験、初心者ガイド、クリエイター向け解説、安全情報。"),
        "gta": ("GTA", "グランド・セフト・オートの攻略、ミッション、マップ、確認済みニュース。"),
        "fortnite": ("Fortnite", "Fortniteのアップデート、シーズン、モード、設定、戦略ガイド。"),
        "pubg": ("PUBG", "PUBG・PUBG Mobileのマップ、設定、感度ガイド、立ち回り解説。"),
        "valorant": ("Valorant", "エージェント攻略、マップ解説、クロスヘア設定、パッチ分析。"),
        "news": ("ゲームニュース", "主要アップデートや新機能に関する確認済みのゲームニュース。"),
        "guides-tips": ("攻略・ヒント", "わかりやすい手順ガイド、建築アイデア、実践的なプレイのコツ。"),
        "reviews": ("ゲームレビュー", "注目タイトルや大型アップデートの丁寧な編集レビュー。"),
    },
    "ko": {
        "minecraft": ("Minecraft", "Minecraft 가이드, 생존 팁, 시드, 건축 아이디어 및 업데이트 설명."),
        "roblox": ("Roblox", "Roblox 경험, 초보자 가이드, 제작자 튜토리얼 및 안전 정보."),
        "gta": ("GTA", "Grand Theft Auto 가이드, 미션, 지도, 캐릭터 및 확인된 소식."),
        "fortnite": ("Fortnite", "Fortnite 업데이트, 시즌, 모드, 도전 과제, 설정 및 전략."),
        "pubg": ("PUBG", "PUBG 및 PUBG Mobile 지도, 설정, 감도 가이드 및 생존 전략."),
        "valorant": ("Valorant", "요원 가이드, 맵 공략, 조준선 설정 및 패치 분석."),
        "news": ("게이밍 뉴스", "주요 패치, 신규 기능 및 검증된 게임 업데이트 소식."),
        "guides-tips": ("가이드 및 팁", "단계별 공략, 창의적인 아이디어, 실전 플레이 팁."),
        "reviews": ("게임 리뷰", "주요 게임과 대형 업데이트에 대한 깊이 있는 편집부 리뷰."),
    },
    "zh-CN": {
        "minecraft": ("Minecraft", "Minecraft 攻略、生存技巧、种子、建筑创意与更新说明。"),
        "roblox": ("Roblox", "Roblox 游戏体验、新手指南、创作者教程与安全信息。"),
        "gta": ("GTA", "侠盗猎车手攻略、任务、地图、角色与核实资讯。"),
        "fortnite": ("Fortnite", "Fortnite 更新、赛季、模式、挑战、设置与策略。"),
        "pubg": ("PUBG", "PUBG 与 PUBG Mobile 地图、设置、灵敏度指南与战术技巧。"),
        "valorant": ("Valorant", "特工攻略、地图点位、准星设置与版本更新解析。"),
        "news": ("游戏资讯", "重大版本更新、新机制与经过核实的游戏动态报道。"),
        "guides-tips": ("攻略与技巧", "实用分步指南、创意灵感与提升游戏体验的技巧。"),
        "reviews": ("游戏评测", "客观深入的游戏体验与大型更新编辑评测。"),
    },
}

UI = {
    "ar": {
        "mag": "مجلة الألعاب", "brand_sub": "مجلة الألعاب",
        "tag": "أدلة ومقالات وتقارير موثوقة لعشاق ألعاب الفيديو",
        "intro": "اكتشف أدلة عملية وشروحات وأخبارًا موثقة حول أشهر ألعاب الفيديو. نحرص على تقديم محتوى تحريري أصلي ومفيد.",
        "browser": "ألعاب المتصفح", "back": "العودة إلى مجلة الألعاب", "language": "اللغة",
        "featured_badge": "المقال الرئيسي", "read_article": "اقرأ المقال",
        "search_placeholder": "ابحث في المقالات والأدلة...", "search_clear": "مسح البحث",
        "filter_all": "الكل", "results_tpl": "عرض {shown} من {total} مقالات",
        "empty_title": "لا توجد مقالات مطابقة", "empty_desc": "جرّب كلمة بحث أخرى أو أعد ضبط التصنيف.", "empty_reset": "عرض كل المقالات",
        "latest_kicker": "أحدث المنشورات", "latest_heading": "أحدث المقالات",
        "popular_kicker": "الأكثر قراءة", "popular_heading": "الأكثر قراءة",
        "picks_kicker": "اختيارات التحرير", "picks_heading": "مقالات مختارة من المحررين",
        "cats_kicker": "أقسام المجلة", "cats_heading": "تصفح حسب اللعبة والتصنيف",
        "quality_kicker": "معيار التحرير", "quality_heading": "محتوى يستحق وقتك",
        "quality_note": "لا ننشر صفحات تجريبية أو مقالات منسوخة. كل دليل ومقال يمر بالبحث والتحقق والمراجعة قبل نشره.",
        "soon_heading": "المحتوى قيد الإعداد", "soon": "نعمل على إعداد مقالات وأدلة موثقة لهذا القسم، وستظهر هنا فور اكتمال المراجعة التحريرية.",
        "topics": "موضوعات القسم", "categories": ["أدلة المبتدئين", "التحديثات والأخبار", "النصائح والاستراتيجيات", "الأسرار ومحتوى اللعبة", "الأسئلة الشائعة"],
        "toc": "فهرس المحتويات", "sources": "المصادر والمراجع", "related": "مقالات ذات صلة",
        "prev_article": "المقال السابق", "next_article": "المقال التالي",
        "by": "بقلم", "published": "نُشر في", "updated": "آخر تحديث", "read_time": "{m} دقائق قراءة",
        "articles_count": "{n} مقالات", "footer_sections": "الأقسام", "footer_info": "معلومات",
        "about": "من نحن", "contact": "اتصل بنا", "privacy": "الخصوصية",
    },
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
    "fr": {
        "mag": "Magazine Gaming", "brand_sub": "MAGAZINE GAMING",
        "tag": "Guides éditoriaux, actualités et dossiers pratiques sur les jeux vidéo",
        "intro": "Découvrez des guides originaux, explications et actualités vérifiées sur les jeux vidéo populaires.",
        "browser": "Jeux navigateur", "back": "Retour au magazine", "language": "Langue",
        "featured_badge": "À LA UNE", "read_article": "Lire l'article",
        "search_placeholder": "Rechercher des articles...", "search_clear": "Effacer",
        "filter_all": "Tout", "results_tpl": "{shown} sur {total} articles",
        "empty_title": "Aucun article trouvé", "empty_desc": "Essayez un autre mot-clé ou réinitialisez le filtre.", "empty_reset": "Voir tous les articles",
        "latest_kicker": "RÉCENTS", "latest_heading": "Derniers Articles",
        "popular_kicker": "POPULAIRES", "popular_heading": "Les Plus Lus",
        "picks_kicker": "RÉDACTION", "picks_heading": "Choix de la Rédaction",
        "cats_kicker": "RUBRIQUES", "cats_heading": "Explorer les Jeux et Rubriques",
        "quality_kicker": "EXIGENCE ÉDITORIALE", "quality_heading": "Des lectures utiles",
        "quality_note": "Nous ne publions ni pages de remplissage ni articles copiés. Chaque guide est vérifié et relu.",
        "soon_heading": "Contenu en préparation", "soon": "Les guides et articles de cette rubrique sont en cours de préparation.",
        "topics": "Sujets de cette rubrique", "categories": ["Guides débutants", "Mises à jour et actus", "Conseils et stratégies", "Secrets du jeu", "Questions et réponses"],
        "toc": "Sommaire", "sources": "Sources", "related": "Articles Associés",
        "prev_article": "Article précédent", "next_article": "Article suivant",
        "by": "Par", "published": "Publié", "updated": "Mis à jour", "read_time": "{m} min de lecture",
        "articles_count": "{n} articles", "footer_sections": "Rubriques", "footer_info": "Informations",
        "about": "À propos", "contact": "Contact", "privacy": "Confidentialité",
    },
    "de": {
        "mag": "Gaming-Magazin", "brand_sub": "GAMING-MAGAZIN",
        "tag": "Redaktionelle Guides, Updates und fundierte Artikel rund um Videospiele",
        "intro": "Entdecke recherchierte Guides, Erklärungen und geprüfte Infos zu beliebten Videospielen.",
        "browser": "Browsergames", "back": "Zurück zum Magazin", "language": "Sprache",
        "featured_badge": "TITELSTORY", "read_article": "Artikel lesen",
        "search_placeholder": "Artikel und Guides suchen...", "search_clear": "Suche löschen",
        "filter_all": "Alle", "results_tpl": "{shown} von {total} Artikeln",
        "empty_title": "Keine passenden Artikel", "empty_desc": "Versuche ein anderes Stichwort oder setze den Filter zurück.", "empty_reset": "Alle Artikel anzeigen",
        "latest_kicker": "AKTUELL", "latest_heading": "Neueste Artikel",
        "popular_kicker": "BELIEBT", "popular_heading": "Meistgelesen",
        "picks_kicker": "REDAKTION", "picks_heading": "Tipps der Redaktion",
        "cats_kicker": "KATEGORIEN", "cats_heading": "Spiele & Rubriken entdecken",
        "quality_kicker": "REDAKTIONSSTANDARD", "quality_heading": "Nützliche Lektüre",
        "quality_note": "Wir veröffentlichen keine Füllseiten oder kopierten Artikel. Jeder Guide wird sorgfältig geprüft.",
        "soon_heading": "Inhalt in Vorbereitung", "soon": "Guides und Artikel für diese Rubrik werden derzeit recherchiert und geprüft.",
        "topics": "Themen dieser Rubrik", "categories": ["Einsteiger-Guides", "Updates und News", "Tipps und Strategien", "Geheimnisse", "Häufige Fragen"],
        "toc": "Inhaltsverzeichnis", "sources": "Quellen", "related": "Ähnliche Artikel",
        "prev_article": "Vorheriger Artikel", "next_article": "Nächster Artikel",
        "by": "Von", "published": "Veröffentlicht", "updated": "Aktualisiert", "read_time": "{m} Min. Lesezeit",
        "articles_count": "{n} Artikel", "footer_sections": "Rubriken", "footer_info": "Rechtliches",
        "about": "Über uns", "contact": "Kontakt", "privacy": "Datenschutz",
    },
    "pt-BR": {
        "mag": "Revista de Games", "brand_sub": "REVISTA DE GAMES",
        "tag": "Guias editoriais, atualizações e cobertura prática de videogames",
        "intro": "Explore guias originais, explicações e notícias verificadas sobre os jogos mais populares.",
        "browser": "Jogos de navegador", "back": "Voltar à revista", "language": "Idioma",
        "featured_badge": "DESTAQUE", "read_article": "Ler artigo",
        "search_placeholder": "Buscar artigos e guias...", "search_clear": "Limpar busca",
        "filter_all": "Todos", "results_tpl": "Mostrando {shown} de {total} artigos",
        "empty_title": "Nenhum artigo encontrado", "empty_desc": "Tente outro termo ou redefina o filtro.", "empty_reset": "Ver todos os artigos",
        "latest_kicker": "RECENTES", "latest_heading": "Artigos Recentes",
        "popular_kicker": "POPULARES", "popular_heading": "Mais Lidos",
        "picks_kicker": "CURADORIA", "picks_heading": "Escolhas dos Editores",
        "cats_kicker": "CATEGORIAS", "cats_heading": "Explorar Jogos e Seções",
        "quality_kicker": "PADRÃO EDITORIAL", "quality_heading": "Leitura útil",
        "quality_note": "Não publicamos páginas de preenchimento nem artigos copiados. Cada guia passa por revisão editorial.",
        "soon_heading": "Conteúdo em preparação", "soon": "Os guias e artigos desta seção estão em preparação e serão publicados após revisão.",
        "topics": "Temas desta seção", "categories": ["Guias para iniciantes", "Atualizações e notícias", "Dicas e estratégias", "Segredos do jogo", "Perguntas e respostas"],
        "toc": "Índice", "sources": "Fontes", "related": "Artigos Relacionados",
        "prev_article": "Artigo anterior", "next_article": "Próximo artigo",
        "by": "Por", "published": "Publicado", "updated": "Atualizado", "read_time": "{m} min de leitura",
        "articles_count": "{n} artigos", "footer_sections": "Seções", "footer_info": "Informações",
        "about": "Sobre", "contact": "Contato", "privacy": "Privacidade",
    },
    "tr": {
        "mag": "Oyun Dergisi", "brand_sub": "OYUN DERGİSİ",
        "tag": "Video oyunları için editoryal rehberler, güncellemeler ve pratik içerikler",
        "intro": "Popüler video oyunları hakkında özgün rehberler, açıklamalar ve doğrulanmış haberler keşfedin.",
        "browser": "Tarayıcı Oyunları", "back": "Dergiye dön", "language": "Dil",
        "featured_badge": "ÖNE ÇIKAN", "read_article": "Makaleyi Oku",
        "search_placeholder": "Makale ve rehber ara...", "search_clear": "Temizle",
        "filter_all": "Tümü", "results_tpl": "{total} makaleden {shown} gösteriliyor",
        "empty_title": "Eşleşen makale bulunamadı", "empty_desc": "Başka bir kelime deneyin veya filtreyi sıfırlayın.", "empty_reset": "Tüm Makaleleri Göster",
        "latest_kicker": "YENİ", "latest_heading": "Son Makaleler",
        "popular_kicker": "POPÜLER", "popular_heading": "En Çok Okunanlar",
        "picks_kicker": "EDİTÖR SEÇİMİ", "picks_heading": "Editörün Seçtikleri",
        "cats_kicker": "KATEGORİLER", "cats_heading": "Oyunlar ve Bölümler",
        "quality_kicker": "EDİTORYAL STANDART", "quality_heading": "Faydalı okumalar",
        "quality_note": "Dolgu sayfalar veya kopya makaleler yayımlamıyoruz. Her rehber doğrulama ve incelemeden geçer.",
        "soon_heading": "İçerik hazırlanıyor", "soon": "Bu bölüm için rehber ve makaleler hazırlanıyor; inceleme sonrası yayımlanacak.",
        "topics": "Bu bölümün konuları", "categories": ["Başlangıç rehberleri", "Güncellemeler ve haberler", "İpuçları ve stratejiler", "Oyun sırları", "Sık sorulan sorular"],
        "toc": "İçindekiler", "sources": "Kaynaklar", "related": "İlgili Makaleler",
        "prev_article": "Önceki Makale", "next_article": "Sonraki Makale",
        "by": "Yazar", "published": "Yayımlandı", "updated": "Güncellendi", "read_time": "{m} dk okuma",
        "articles_count": "{n} makale", "footer_sections": "Bölümler", "footer_info": "Bilgi",
        "about": "Hakkında", "contact": "İletişim", "privacy": "Gizlilik",
    },
    "hi": {
        "mag": "गेमिंग पत्रिका", "brand_sub": "गेमिंग पत्रिका",
        "tag": "वीडियो गेम खिलाड़ियों के लिए संपादकीय गाइड, अपडेट और उपयोगी लेख",
        "intro": "लोकप्रिय वीडियो गेम पर मौलिक गाइड, व्याख्याएँ और सत्यापित जानकारी पढ़ें।",
        "browser": "ब्राउज़र गेम्स", "back": "पत्रिका पर वापस जाएँ", "language": "भाषा",
        "featured_badge": "प्रमुख लेख", "read_article": "लेख पढ़ें",
        "search_placeholder": "लेख और गाइड खोजें...", "search_clear": "साफ़ करें",
        "filter_all": "सभी", "results_tpl": "{total} में से {shown} लेख",
        "empty_title": "कोई लेख नहीं मिला", "empty_desc": "कोई अन्य शब्द आज़माएँ या फ़िल्टर रीसेट करें।", "empty_reset": "सभी लेख दिखाएँ",
        "latest_kicker": "नवीनतम", "latest_heading": "नवीनतम लेख",
        "popular_kicker": "लोकप्रिय", "popular_heading": "सबसे ज़्यादा पढ़े गए",
        "picks_kicker": "संपादक की पसंद", "picks_heading": "संपादकों द्वारा चुने गए",
        "cats_kicker": "श्रेणियाँ", "cats_heading": "गेम्स और अनुभाग देखें",
        "quality_kicker": "संपादकीय मानक", "quality_heading": "उपयोगी जानकारी",
        "quality_note": "हम भराव पृष्ठ या कॉपी किए गए लेख प्रकाशित नहीं करते। हर गाइड समीक्षा के बाद प्रकाशित होता है।",
        "soon_heading": "सामग्री तैयार हो रही है", "soon": "इस अनुभाग के लिए गाइड तैयार किए जा रहे हैं और समीक्षा के बाद प्रकाशित होंगे।",
        "topics": "इस अनुभाग के विषय", "categories": ["शुरुआती गाइड", "अपडेट और समाचार", "टिप्स और रणनीतियाँ", "गेम रहस्य", "प्रश्न और उत्तर"],
        "toc": "विषय-सूची", "sources": "स्रोत", "related": "संबंधित लेख",
        "prev_article": "पिछला लेख", "next_article": "अगला लेख",
        "by": "लेखक", "published": "प्रकाशित", "updated": "अपडेट", "read_time": "{m} मिनट पढ़ें",
        "articles_count": "{n} लेख", "footer_sections": "अनुभाग", "footer_info": "जानकारी",
        "about": "हमारे बारे में", "contact": "संपर्क", "privacy": "गोपनीयता",
    },
    "id": {
        "mag": "Majalah Gaming", "brand_sub": "MAJALAH GAMING",
        "tag": "Panduan editorial, pembaruan, dan ulasan praktis seputar dunia game",
        "intro": "Temukan panduan orisinal, penjelasan, dan berita terverifikasi tentang video game populer.",
        "browser": "Game Browser", "back": "Kembali ke Majalah", "language": "Bahasa",
        "featured_badge": "ARTIKEL UTAMA", "read_article": "Baca Artikel",
        "search_placeholder": "Cari artikel dan panduan...", "search_clear": "Hapus",
        "filter_all": "Semua", "results_tpl": "Menampilkan {shown} dari {total} artikel",
        "empty_title": "Artikel tidak ditemukan", "empty_desc": "Coba kata kunci lain atau atur ulang filter.", "empty_reset": "Tampilkan Semua Artikel",
        "latest_kicker": "TERBARU", "latest_heading": "Artikel Terbaru",
        "popular_kicker": "POPULER", "popular_heading": "Paling Banyak Dibaca",
        "picks_kicker": "PILIHAN EDITOR", "picks_heading": "Pilihan Redaksi",
        "cats_kicker": "KATEGORI", "cats_heading": "Jelajahi Game & Bagian",
        "quality_kicker": "STANDAR EDITORIAL", "quality_heading": "Bacaan bermanfaat",
        "quality_note": "Kami tidak menerbitkan halaman pengisi atau artikel salinan. Setiap panduan melalui tinjauan editorial.",
        "soon_heading": "Konten sedang disiapkan", "soon": "Panduan dan artikel untuk bagian ini sedang disiapkan dan akan terbit setelah ditinjau.",
        "topics": "Topik dalam bagian ini", "categories": ["Panduan pemula", "Pembaruan & berita", "Tips & strategi", "Rahasia game", "Tanya jawab"],
        "toc": "Daftar Isi", "sources": "Sumber", "related": "Artikel Terkait",
        "prev_article": "Artikel Sebelumnya", "next_article": "Artikel Berikutnya",
        "by": "Oleh", "published": "Diterbitkan", "updated": "Diperbarui", "read_time": "{m} mnt baca",
        "articles_count": "{n} artikel", "footer_sections": "Bagian", "footer_info": "Informasi",
        "about": "Tentang", "contact": "Kontak", "privacy": "Privasi",
    },
    "ja": {
        "mag": "ゲームマガジン", "brand_sub": "ゲームマガジン",
        "tag": "ビデオゲームのための実用ガイド・最新アップデート・特集記事",
        "intro": "人気ゲームのオリジナル攻略ガイド、解説、確認済みニュースをお届けします。",
        "browser": "ブラウザゲーム", "back": "マガジンに戻る", "language": "言語",
        "featured_badge": "特集記事", "read_article": "記事を読む",
        "search_placeholder": "記事やガイドを検索...", "search_clear": "クリア",
        "filter_all": "すべて", "results_tpl": "{total}件中 {shown}件を表示",
        "empty_title": "該当する記事がありません", "empty_desc": "別のキーワードを試すか、フィルターをリセットしてください。", "empty_reset": "すべての記事を表示",
        "latest_kicker": "最新", "latest_heading": "最新記事",
        "popular_kicker": "人気", "popular_heading": "よく読まれている記事",
        "picks_kicker": "編集部おすすめ", "picks_heading": "編集部の注目記事",
        "cats_kicker": "カテゴリー", "cats_heading": "ゲーム・セクションから探す",
        "quality_kicker": "編集基準", "quality_heading": "役立つ読み物",
        "quality_note": "埋め合わせのページや転載記事は公開しません。各記事は調査と確認を経て掲載しています。",
        "soon_heading": "記事を準備中", "soon": "このセクションのガイドと記事を準備しています。確認後に公開します。",
        "topics": "このセクションの内容", "categories": ["初心者ガイド", "アップデート情報", "攻略とヒント", "ゲームの豆知識", "よくある質問"],
        "toc": "目次", "sources": "出典・参考", "related": "関連記事",
        "prev_article": "前の記事", "next_article": "次の記事",
        "by": "著者", "published": "公開日", "updated": "更新日", "read_time": "読了目安 {m}分",
        "articles_count": "{n}件の記事", "footer_sections": "セクション", "footer_info": "サイト情報",
        "about": "MathVoroについて", "contact": "お問い合わせ", "privacy": "プライバシー",
    },
    "ko": {
        "mag": "게이밍 매거진", "brand_sub": "게이밍 매거진",
        "tag": "비디오 게임 플레이어를 위한 에디토리얼 가이드, 업데이트 및 심층 기사",
        "intro": "인기 게임의 오리지널 공략 가이드, 해설, 검증된 업데이트 소식을 만나보세요.",
        "browser": "브라우저 게임", "back": "매거진으로 돌아가기", "language": "언어",
        "featured_badge": "대표 기사", "read_article": "기사 읽기",
        "search_placeholder": "기사 및 가이드 검색...", "search_clear": "지우기",
        "filter_all": "전체", "results_tpl": "총 {total}개 중 {shown}개 표시",
        "empty_title": "일치하는 기사가 없습니다", "empty_desc": "다른 키워드를 입력하거나 필터를 초기화해 보세요.", "empty_reset": "전체 기사 보기",
        "latest_kicker": "최신", "latest_heading": "최신 기사",
        "popular_kicker": "인기", "popular_heading": "가장 많이 읽은 기사",
        "picks_kicker": "에디터 추천", "picks_heading": "에디터 픽",
        "cats_kicker": "카테고리", "cats_heading": "게임 및 섹션 둘러보기",
        "quality_kicker": "편집 기준", "quality_heading": "도움이 되는 읽을거리",
        "quality_note": "채우기용 페이지나 복사한 글은 게시하지 않습니다. 모든 가이드는 검증 후 게시됩니다.",
        "soon_heading": "콘텐츠 준비 중", "soon": "이 섹션의 가이드와 기사를 준비하고 있으며, 검토 후 게시됩니다.",
        "topics": "이 섹션의 주제", "categories": ["초보자 가이드", "업데이트 및 뉴스", "팁과 전략", "게임 비밀", "자주 묻는 질문"],
        "toc": "목차", "sources": "출처", "related": "관련 기사",
        "prev_article": "이전 기사", "next_article": "다음 기사",
        "by": "작성자", "published": "게시일", "updated": "업데이트", "read_time": "{m}분 소요",
        "articles_count": "기사 {n}개", "footer_sections": "섹션", "footer_info": "정보",
        "about": "소개", "contact": "문의", "privacy": "개인정보",
    },
    "zh-CN": {
        "mag": "游戏杂志", "brand_sub": "游戏杂志",
        "tag": "面向玩家的原创游戏攻略、版本更新与深度报道",
        "intro": "探索热门电子游戏的原创实用指南、机制解析与核实资讯。",
        "browser": "网页游戏", "back": "返回游戏杂志", "language": "语言",
        "featured_badge": "头条推荐", "read_article": "阅读全文",
        "search_placeholder": "搜索文章与攻略...", "search_clear": "清除",
        "filter_all": "全部", "results_tpl": "显示 {shown} / {total} 篇文章",
        "empty_title": "未找到匹配文章", "empty_desc": "请尝试其他关键词或重置分类筛选。", "empty_reset": "显示全部文章",
        "latest_kicker": "最新", "latest_heading": "最新文章",
        "popular_kicker": "热门", "popular_heading": "最多阅读",
        "picks_kicker": "编辑精选", "picks_heading": "编辑推荐文章",
        "cats_kicker": "栏目分类", "cats_heading": "按游戏与栏目浏览",
        "quality_kicker": "编辑标准", "quality_heading": "值得阅读的内容",
        "quality_note": "我们不发布填充页面或复制文章。每篇指南均经过调研与编辑审核后发布。",
        "soon_heading": "内容筹备中", "soon": "本栏目的攻略与文章正在撰写核实中，完成后将在此发布。",
        "topics": "本栏目内容", "categories": ["新手指南", "更新与新闻", "技巧与策略", "游戏秘籍", "常见问题"],
        "toc": "目录", "sources": "参考来源", "related": "相关文章",
        "prev_article": "上一篇", "next_article": "下一篇",
        "by": "作者", "published": "发布日期", "updated": "更新日期", "read_time": "约 {m} 分钟阅读",
        "articles_count": "{n} 篇文章", "footer_sections": "栏目", "footer_info": "网站信息",
        "about": "关于我们", "contact": "联系我们", "privacy": "隐私政策",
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
        f'<a class="mag-portal-pill" href="/{"en/games/" if lang == "en" else lang_path(lang) + "#games"}">{esc(t["browser"])} ↗</a>'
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
        f'<a href="/{"en/games/" if lang == "en" else lang_path(lang) + "#games"}">{esc(t["browser"])}</a>'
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
    build()
