#!/usr/bin/env python3
"""Build localized MathVoro gaming magazine hubs and add them to sitemap.xml."""
import html
import json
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
PATHS = {"ar": "", "pt-BR": "pt"}
GAMES = [
    ("minecraft", "Minecraft", "ماينكرافت", "Minecraft guides, survival tips, seeds, building ideas, add-ons and update explainers.", "أدلة ماينكرافت ونصائح البقاء والبذور وأفكار البناء والإضافات وشرح التحديثات."),
    ("roblox", "Roblox", "روبلوكس", "Roblox experiences, beginner guides, creator tutorials, safety information and practical tips.", "تجارب روبلوكس وأدلة المبتدئين وشروحات صناعة الألعاب ومعلومات السلامة والنصائح العملية."),
    ("fortnite", "Fortnite", "فورتنايت", "Fortnite updates, seasons, modes, challenges, settings and strategies for players.", "تحديثات فورتنايت ومواسمها وأطوارها وتحدياتها وإعداداتها واستراتيجيات اللعب."),
    ("gta", "GTA", "GTA", "Grand Theft Auto guides, missions, maps, characters, gameplay tips and verified franchise news.", "أدلة جراند ثفت أوتو والمهام والخرائط والشخصيات ونصائح اللعب وأخبار السلسلة الموثوقة."),
    ("pubg", "PUBG", "ببجي", "PUBG and PUBG Mobile maps, settings, sensitivity guides, strategies and update explainers.", "خرائط ببجي وببجي موبايل والإعدادات وأدلة الحساسية واستراتيجيات اللعب وشرح التحديثات."),
]
GAME_TEXT = {
 "ar": [("ماينكرافت", "أدلة ماينكرافت ونصائح البقاء والبذور وأفكار البناء والإضافات وشرح التحديثات."), ("روبلوكس", "تجارب روبلوكس وأدلة المبتدئين وشروحات صناعة الألعاب ومعلومات السلامة والنصائح العملية."), ("فورتنايت", "تحديثات فورتنايت ومواسمها وأطوارها وتحدياتها وإعداداتها واستراتيجيات اللعب."), ("GTA", "أدلة جراند ثفت أوتو والمهام والخرائط والشخصيات ونصائح اللعب وأخبار السلسلة الموثوقة."), ("ببجي", "خرائط ببجي وببجي موبايل والإعدادات وأدلة الحساسية واستراتيجيات اللعب وشرح التحديثات.")],
 "en": [("Minecraft", "Minecraft guides, survival tips, seeds, building ideas, add-ons and update explainers."), ("Roblox", "Roblox experiences, beginner guides, creator tutorials, safety information and practical tips."), ("Fortnite", "Fortnite updates, seasons, modes, challenges, settings and strategies for players."), ("GTA", "Grand Theft Auto guides, missions, maps, characters, gameplay tips and verified franchise news."), ("PUBG", "PUBG and PUBG Mobile maps, settings, sensitivity guides, strategies and update explainers.")],
 "es": [("Minecraft", "Guías de Minecraft, consejos de supervivencia, semillas, ideas de construcción, complementos y novedades."), ("Roblox", "Experiencias de Roblox, guías para principiantes, tutoriales para creadores, seguridad y consejos prácticos."), ("Fortnite", "Actualizaciones, temporadas, modos, desafíos, ajustes y estrategias de Fortnite."), ("GTA", "Guías de Grand Theft Auto, misiones, mapas, personajes, consejos y noticias verificadas."), ("PUBG", "Mapas de PUBG y PUBG Mobile, ajustes, sensibilidad, estrategias y explicaciones de novedades.")],
 "fr": [("Minecraft", "Guides Minecraft, conseils de survie, graines, idées de construction, extensions et mises à jour."), ("Roblox", "Expériences Roblox, guides pour débutants, tutoriels de création, sécurité et conseils pratiques."), ("Fortnite", "Mises à jour, saisons, modes, défis, réglages et stratégies de Fortnite."), ("GTA", "Guides Grand Theft Auto, missions, cartes, personnages, conseils de jeu et actualités vérifiées."), ("PUBG", "Cartes de PUBG et PUBG Mobile, réglages, sensibilité, stratégies et explications des mises à jour.")],
 "de": [("Minecraft", "Minecraft-Guides, Überlebenstipps, Seeds, Bauideen, Add-ons und Erklärungen zu Updates."), ("Roblox", "Roblox-Erlebnisse, Einsteiger-Guides, Tutorials für Creator, Sicherheit und praktische Tipps."), ("Fortnite", "Fortnite-Updates, Saisons, Modi, Herausforderungen, Einstellungen und Strategien."), ("GTA", "Guides zu Grand Theft Auto, Missionen, Karten, Charakteren, Spieltipps und geprüften Neuigkeiten."), ("PUBG", "PUBG- und PUBG-Mobile-Karten, Einstellungen, Sensitivität, Strategien und Update-Erklärungen.")],
 "pt-BR": [("Minecraft", "Guias de Minecraft, dicas de sobrevivência, sementes, ideias de construção, add-ons e atualizações."), ("Roblox", "Experiências do Roblox, guias para iniciantes, tutoriais de criação, segurança e dicas práticas."), ("Fortnite", "Atualizações, temporadas, modos, desafios, configurações e estratégias de Fortnite."), ("GTA", "Guias de Grand Theft Auto, missões, mapas, personagens, dicas de jogo e notícias verificadas."), ("PUBG", "Mapas de PUBG e PUBG Mobile, configurações, sensibilidade, estratégias e explicações de atualizações.")],
 "tr": [("Minecraft", "Minecraft rehberleri, hayatta kalma ipuçları, tohumlar, yapı fikirleri, eklentiler ve güncellemeler."), ("Roblox", "Roblox deneyimleri, başlangıç rehberleri, geliştirici eğitimleri, güvenlik bilgileri ve pratik ipuçları."), ("Fortnite", "Fortnite güncellemeleri, sezonları, modları, görevleri, ayarları ve stratejileri."), ("GTA", "Grand Theft Auto rehberleri, görevler, haritalar, karakterler, oyun ipuçları ve doğrulanmış haberler."), ("PUBG", "PUBG ve PUBG Mobile haritaları, ayarlar, hassasiyet rehberleri, stratejiler ve güncelleme açıklamaları.")],
 "hi": [("Minecraft", "Minecraft गाइड, सर्वाइवल टिप्स, सीड्स, बिल्डिंग आइडिया, ऐड-ऑन और अपडेट की जानकारी।"), ("Roblox", "Roblox अनुभव, शुरुआती गाइड, क्रिएटर ट्यूटोरियल, सुरक्षा जानकारी और उपयोगी टिप्स।"), ("Fortnite", "Fortnite अपडेट, सीज़न, मोड, चुनौतियाँ, सेटिंग्स और खिलाड़ियों के लिए रणनीतियाँ।"), ("GTA", "Grand Theft Auto गाइड, मिशन, नक्शे, किरदार, गेमप्ले टिप्स और सत्यापित खबरें।"), ("PUBG", "PUBG और PUBG Mobile नक्शे, सेटिंग्स, संवेदनशीलता गाइड, रणनीतियाँ और अपडेट की जानकारी।")],
 "id": [("Minecraft", "Panduan Minecraft, tips bertahan hidup, seed, ide bangunan, add-on, dan penjelasan pembaruan."), ("Roblox", "Pengalaman Roblox, panduan pemula, tutorial kreator, informasi keamanan, dan tips praktis."), ("Fortnite", "Pembaruan, musim, mode, tantangan, pengaturan, dan strategi Fortnite."), ("GTA", "Panduan Grand Theft Auto, misi, peta, karakter, tips bermain, dan berita terverifikasi."), ("PUBG", "Peta PUBG dan PUBG Mobile, pengaturan, panduan sensitivitas, strategi, dan penjelasan pembaruan.")],
 "ja": [("Minecraft", "Minecraftの攻略、サバイバルのコツ、シード、建築アイデア、アドオン、アップデート解説。"), ("Roblox", "Robloxの体験、初心者ガイド、クリエイター向け解説、安全情報、実用的なヒント。"), ("Fortnite", "Fortniteのアップデート、シーズン、モード、チャレンジ、設定、戦略。"), ("GTA", "グランド・セフト・オートの攻略、ミッション、マップ、キャラクター、プレイのコツ、確認済みニュース。"), ("PUBG", "PUBGとPUBG Mobileのマップ、設定、感度ガイド、戦略、アップデート解説。")],
 "ko": [("Minecraft", "Minecraft 가이드, 생존 팁, 시드, 건축 아이디어, 애드온 및 업데이트 설명."), ("Roblox", "Roblox 경험, 초보자 가이드, 제작자 튜토리얼, 안전 정보 및 실용적인 팁."), ("Fortnite", "Fortnite 업데이트, 시즌, 모드, 도전 과제, 설정 및 전략."), ("GTA", "Grand Theft Auto 가이드, 미션, 지도, 캐릭터, 플레이 팁 및 확인된 소식."), ("PUBG", "PUBG 및 PUBG Mobile 지도, 설정, 감도 가이드, 전략 및 업데이트 설명.")],
 "zh-CN": [("Minecraft", "Minecraft 攻略、生存技巧、种子、建筑创意、附加内容和更新说明。"), ("Roblox", "Roblox 游戏体验、新手指南、创作者教程、安全信息和实用技巧。"), ("Fortnite", "Fortnite 更新、赛季、模式、挑战、设置和玩家策略。"), ("GTA", "侠盗猎车手攻略、任务、地图、角色、玩法技巧和经过核实的系列消息。"), ("PUBG", "PUBG 与 PUBG Mobile 地图、设置、灵敏度指南、策略和更新说明。")],
}

def game_copy(lang, game):
    values = GAME_TEXT.get(lang, GAME_TEXT["en"])
    return values[next(i for i, item in enumerate(GAMES) if item[0] == game[0])]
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
_ARTICLE_LABELS = {
    "ar": ("بقلم", "تاريخ النشر", "آخر تحديث"), "en": ("By", "Published", "Updated"),
    "es": ("Por", "Publicado", "Actualizado"), "fr": ("Par", "Publié", "Mis à jour"),
    "de": ("Von", "Veröffentlicht", "Aktualisiert"), "pt-BR": ("Por", "Publicado", "Atualizado"),
    "tr": ("Yazar", "Yayımlandı", "Güncellendi"), "hi": ("लेखक", "प्रकाशित", "अपडेट किया गया"),
    "id": ("Oleh", "Diterbitkan", "Diperbarui"), "ja": ("著者", "公開日", "更新日"),
    "ko": ("작성자", "게시일", "업데이트"), "zh-CN": ("作者", "发布日期", "更新日期")
}
for _lang, _labels in _ARTICLE_LABELS.items():
    TEXT[_lang]["by"], TEXT[_lang]["published_label"], TEXT[_lang]["updated_label"] = _labels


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
            f'<span class="article-card-copy"><span class="article-card-meta">{esc(article.get("category", "Guide"))}</span>'
            f'<strong>{esc(article["title"])}</strong><small>{esc(article.get("summary", ""))}</span>'
            '<span class="card-arrow" aria-hidden="true">↗</span></a>')


def article_body_without_images(body_html):
    """Remove article image figures and standalone images without changing prose or links."""
    cleaned = re.sub(
        r'<figure\b[^>]*>\s*<img\b[^>]*>\s*(?:<figcaption\b[^>]*>.*?</figcaption>\s*)?</figure>',
        '', body_html, flags=re.IGNORECASE | re.DOTALL)
    cleaned = re.sub(r'<img\b[^>]*>', '', cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r'<figure\b[^>]*>\s*</figure>', '', cleaned, flags=re.IGNORECASE)
    return cleaned


def shared_head(title, description, canonical, alternates, robots, schema):
    return (f'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{esc(title)}</title><meta name="description" content="{esc(description)}"><meta name="robots" content="{robots}">'
            f'<link rel="canonical" href="{esc(canonical)}">{alternates}'
            f'<meta property="og:type" content="website"><meta property="og:site_name" content="MathVoro">'
            f'<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(description)}">'
            f'<meta property="og:url" content="{esc(canonical)}"><meta property="og:image" content="{BASE}/assets/og-mathvoro.png">'
            f'<meta name="twitter:card" content="summary_large_image"><link rel="stylesheet" href="/gaming-magazine.css?v=4">'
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
    game_label, game_description = game_copy(lang, game) if is_hub else (None, None)
    published = [a for a in load_articles() if a.get("lang") == lang and a.get("published")]
    game_articles = [a for a in published if a.get("game") == slug] if is_hub else published
    title = (f'{game_label} Guides & Articles' if lang == 'en' else f'{game_label} — {t["topics"]}') if is_hub else t['mag']
    title += ' | MathVoro'
    description = game_description if is_hub else t['intro']
    canonical = page_url(lang, slug)
    alternates = ''.join(f'<link rel="alternate" hreflang="{code}" href="{page_url(code, slug)}">' for code in LANGS)
    alternates += f'<link rel="alternate" hreflang="x-default" href="{page_url(SITE.get("xDefaultLang", "en"), slug)}">'
    if is_hub:
        label = game_label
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
        cards = ''.join(f'<a class="game-card" href="/{page_path(lang, g[0])}"><span class="game-mark game-{g[0]}">{esc(card_label[0])}</span><span class="game-copy"><strong>{esc(card_label)}</strong><small>{esc(card_description)}</small></span><span class="card-arrow" aria-hidden="true">↗</span></a>' for g in GAMES for card_label, card_description in [game_copy(lang, g)])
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
    available_langs = [code for code in LANGS if article_for(code, slug)]
    alternates = ''.join(f'<link rel="alternate" hreflang="{code}" href="{BASE}/{article_path(code, slug)}">' for code in available_langs)
    default_lang = SITE.get("xDefaultLang", "en")
    default_article_lang = default_lang if article_for(default_lang, slug) else (available_langs[0] if available_langs else lang)
    alternates += f'<link rel="alternate" hreflang="x-default" href="{BASE}/{article_path(default_article_lang, slug)}">'
    schema = {'@context':'https://schema.org','@type':'Article','headline':article['title'],'description':article['summary'],'url':canonical,'image':BASE + '/assets/og-mathvoro.png','datePublished':article['published'],'dateModified':article.get('updated', article['published']),'author':{'@type':'Organization','name':article['author']},'inLanguage':lang}
    related = ''.join(f'<li><a href="/{article_path(lang, item["slug"])}">{esc(item["title"])}</a></li>' for item in load_articles() if item.get('lang') == lang and item.get('slug') != slug and item.get('published'))
    sources = ''.join('<li><a href="{}" rel="nofollow noopener">{}</a></li>'.format(esc(item['url']), esc(item['title'])) for item in article.get('sources', []))
    related_section = f'<nav class="article-related"><h2>{esc(t["related"])}</h2><ul>{related}</ul></nav>' if related else ''
    body_html = article_body_without_images(article.get("body_html", ""))
    article_html = (f'<article class="gaming-article"><nav class="article-breadcrumbs"><a href="/{lang_path(lang)}gaming/">{esc(t["mag"])}</a><span>/</span><a href="/{page_path(lang, article["game"])}">{esc(article.get("game_name", article["game"]))}</a><span>/</span><span>{esc(article["title"])}</span></nav>'
                    f'<div class="article-layout"><div class="article-main-column"><header class="article-header"><p class="article-kicker">{esc(article.get("game_name", article["game"]))} · {esc(article.get("category", "Guide"))}</p><h1>{esc(article["title"])}</h1><p class="article-deck">{esc(article["summary"])}</p><div class="article-meta"><span>{esc(t["by"])}: {esc(article["author"])}</span><time datetime="{esc(article["published"])}">{esc(t["published_label"])}: {esc(article["published"])}</time><time datetime="{esc(article.get("updated", article["published"]))}">{esc(t["updated_label"])}: {esc(article.get("updated", article["published"]))}</time></div></header>'
                    f'<nav class="article-toc" aria-label="{esc(t["toc"])}"><h2>{esc(t["toc"])}</h2>{toc_html(article)}</nav><div class="article-body">{body_html}</div><section class="article-sources"><h2>{esc(t["sources"])}</h2><ul>{sources}</ul></section>{related_section}'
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
    # Published article pages are added with alternates only for real translations.
    ET.register_namespace("", "http://www.sitemaps.org/schemas/sitemap/0.9")
    ET.register_namespace("xhtml", "http://www.w3.org/1999/xhtml")
    ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
    xns = "{http://www.w3.org/1999/xhtml}"
    path = os.path.join(ROOT, "sitemap.xml")
    tree = ET.parse(path)
    root = tree.getroot()
    slugs = {game[0] for game in GAMES}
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
    # Index only game hubs that actually contain at least one published article.
    for game_slug in slugs:
        for lang in LANGS:
            if not any(item.get("game") == game_slug and item.get("lang") == lang for item in articles):
                continue
            loc = page_url(lang, game_slug)
            entry = ET.SubElement(root, ns + "url")
            ET.SubElement(entry, ns + "loc").text = loc
            ET.SubElement(entry, ns + "lastmod").text = max(item.get("updated", item["published"]) for item in articles if item.get("game") == game_slug and item.get("lang") == lang)
            ET.SubElement(entry, ns + "changefreq").text = "weekly"
            ET.SubElement(entry, ns + "priority").text = "0.7"
            for code in LANGS:
                ET.SubElement(entry, xns + "link", {"rel": "alternate", "hreflang": code, "href": page_url(code, game_slug)})
            ET.SubElement(entry, xns + "link", {"rel": "alternate", "hreflang": "x-default", "href": page_url(SITE.get("xDefaultLang", "en"), game_slug)})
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
