#!/usr/bin/env python3
"""Refresh localized MathVoro v2 home portals after build.py without replacing the legacy game.

The source of truth is the templates plus home_strings.json and site.json. This step
replaces the homepage header, v2 portal (hero, featured games, discovery bar, Math Games
and Other Games categories, daily challenge banner, editorial strip), multi-column footer,
portal.js inclusion, and structured data on every run. It never edits the actual daily game,
Spot the Flaw, profile, rewards, progress hub, or live leaderboard components.
"""
import json
import os
import re

from build_games import (
    BASE, ROOT, LANGS, PATHS, NAMES, GAME_TEXT, PORTAL_TEXT, SITE, pfx, page_file, url, esc, rel,
)
from site_config import CSS_VERSION

PORTAL_JS_VERSION = '1'

MATH_SLUGS = ['math-rush', 'math-memory', 'number-puzzle', 'number-merge', '2048-adventure']
OTHER_SLUGS = ['logic-master']
FEATURED_SLUGS = ['math-rush', '2048-adventure', 'logic-master']
HERO_TILE_SLUGS = ['math-rush', '2048-adventure', 'logic-master', 'number-merge']

ACCENTS = {
    'math-rush': '#f472d0',
    'math-memory': '#67e8f9',
    'number-puzzle': '#38bdf8',
    'number-merge': '#a78bfa',
    '2048-adventure': '#fbbf24',
    'logic-master': '#34d399',
}

GAME_SVGS = {
    'math-rush': '''<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
  <linearGradient id="mr-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3b1254"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
  <linearGradient id="mr-bolt" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f472d0"/><stop offset="100%" stop-color="#8b5cf6"/></linearGradient>
</defs>
<rect width="320" height="180" fill="url(#mr-bg)"/>
<circle cx="255" cy="36" r="56" fill="#f472d0" fill-opacity="0.18"/>
<circle cx="62" cy="146" r="48" fill="#22d3ee" fill-opacity="0.14"/>
<rect x="26" y="34" width="66" height="52" rx="12" fill="#1e1b4b" stroke="#f472d0" stroke-opacity="0.55"/>
<text x="59" y="68" text-anchor="middle" fill="#fbcfe8" font-family="system-ui,sans-serif" font-size="26" font-weight="800">7×8</text>
<rect x="224" y="96" width="70" height="52" rx="12" fill="#172554" stroke="#22d3ee" stroke-opacity="0.55"/>
<text x="259" y="130" text-anchor="middle" fill="#a5f3fc" font-family="system-ui,sans-serif" font-size="26" font-weight="800">=56</text>
<path d="M174 26L128 96h34l-14 58 48-72h-34l12-56z" fill="url(#mr-bolt)" stroke="#ffffff" stroke-opacity="0.35" stroke-width="2" stroke-linejoin="round"/>
</svg>''',

    'math-memory': '''<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
  <linearGradient id="mm-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0e3a52"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
  <linearGradient id="mm-c1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#22d3ee"/><stop offset="100%" stop-color="#3b82f6"/></linearGradient>
</defs>
<rect width="320" height="180" fill="url(#mm-bg)"/>
<circle cx="80" cy="40" r="54" fill="#67e8f9" fill-opacity="0.16"/>
<g transform="rotate(-7 110 92)">
  <rect x="64" y="38" width="84" height="106" rx="14" fill="#132242" stroke="#67e8f9" stroke-width="2"/>
  <text x="106" y="99" text-anchor="middle" fill="#ecfeff" font-family="system-ui,sans-serif" font-size="25" font-weight="800">9+6</text>
</g>
<g transform="rotate(7 210 92)">
  <rect x="170" y="38" width="84" height="106" rx="14" fill="url(#mm-c1)" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2"/>
  <text x="212" y="102" text-anchor="middle" fill="#082f49" font-family="system-ui,sans-serif" font-size="34" font-weight="900">15</text>
</g>
<circle cx="160" cy="90" r="14" fill="#0f172a" stroke="#67e8f9" stroke-width="2.5"/>
<path d="M154 90h12M160 84v12" stroke="#67e8f9" stroke-width="2.5" stroke-linecap="round"/>
</svg>''',

    'number-puzzle': '''<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
  <linearGradient id="np-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f294a"/><stop offset="100%" stop-color="#0b1124"/></linearGradient>
  <linearGradient id="np-t" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#6366f1"/></linearGradient>
</defs>
<rect width="320" height="180" fill="url(#np-bg)"/>
<rect x="88" y="20" width="144" height="140" rx="18" fill="#0f172a" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="2"/>
<g font-family="system-ui,sans-serif" font-size="20" font-weight="800" text-anchor="middle">
  <rect x="100" y="32" width="36" height="34" rx="8" fill="#1e3a5f"/><text x="118" y="56" fill="#e0f2fe">1</text>
  <rect x="142" y="32" width="36" height="34" rx="8" fill="#1e3a5f"/><text x="160" y="56" fill="#e0f2fe">2</text>
  <rect x="184" y="32" width="36" height="34" rx="8" fill="#1e3a5f"/><text x="202" y="56" fill="#e0f2fe">3</text>
  <rect x="100" y="73" width="36" height="34" rx="8" fill="#1e3a5f"/><text x="118" y="97" fill="#e0f2fe">4</text>
  <rect x="142" y="73" width="36" height="34" rx="8" fill="url(#np-t)"/><text x="160" y="97" fill="#ffffff">5</text>
  <rect x="184" y="73" width="36" height="34" rx="8" fill="#1e3a5f"/><text x="202" y="97" fill="#e0f2fe">6</text>
  <rect x="100" y="114" width="36" height="34" rx="8" fill="#1e3a5f"/><text x="118" y="138" fill="#e0f2fe">7</text>
  <rect x="142" y="114" width="36" height="34" rx="8" fill="#1e3a5f"/><text x="160" y="138" fill="#e0f2fe">8</text>
  <rect x="184" y="114" width="36" height="34" rx="8" fill="none" stroke="#22d3ee" stroke-dasharray="4 3" stroke-opacity="0.7"/>
</g>
</svg>''',

    'number-merge': '''<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
  <linearGradient id="nm-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2e1a5e"/><stop offset="100%" stop-color="#0d1328"/></linearGradient>
  <linearGradient id="nm-hi" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#c084fc"/><stop offset="100%" stop-color="#7c3aed"/></linearGradient>
</defs>
<rect width="320" height="180" fill="url(#nm-bg)"/>
<circle cx="242" cy="90" r="64" fill="#a855f7" fill-opacity="0.2"/>
<g font-family="system-ui,sans-serif" font-weight="900" text-anchor="middle">
  <rect x="30" y="60" width="56" height="56" rx="14" fill="#1e294b" stroke="#8b5cf6" stroke-opacity="0.6"/>
  <text x="58" y="97" fill="#ddd6fe" font-size="24">16</text>
  <path d="M96 88h18m-6-6l6 6-6 6" fill="none" stroke="#c084fc" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="122" y="54" width="66" height="68" rx="16" fill="#312e81" stroke="#a78bfa" stroke-width="1.5"/>
  <text x="155" y="98" fill="#ede9fe" font-size="28">32</text>
  <path d="M196 88h18m-6-6l6 6-6 6" fill="none" stroke="#22d3ee" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="220" y="46" width="76" height="84" rx="18" fill="url(#nm-hi)" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2"/>
  <text x="258" y="99" fill="#ffffff" font-size="32">64</text>
</g>
</svg>''',

    '2048-adventure': '''<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
  <linearGradient id="a2-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#422006"/><stop offset="55%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#0b1124"/></linearGradient>
  <linearGradient id="a2-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="55%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#ea580c"/></linearGradient>
</defs>
<rect width="320" height="180" fill="url(#a2-bg)"/>
<circle cx="160" cy="90" r="70" fill="#fbbf24" fill-opacity="0.18"/>
<rect x="36" y="64" width="54" height="54" rx="12" fill="#27274a" stroke="#fbbf24" stroke-opacity="0.35"/>
<text x="63" y="98" text-anchor="middle" fill="#fde68a" font-family="system-ui,sans-serif" font-size="18" font-weight="800">512</text>
<rect x="230" y="64" width="54" height="54" rx="12" fill="#312e59" stroke="#fb923c" stroke-opacity="0.45"/>
<text x="257" y="98" text-anchor="middle" fill="#fed7aa" font-family="system-ui,sans-serif" font-size="17" font-weight="800">1024</text>
<rect x="104" y="34" width="112" height="112" rx="22" fill="url(#a2-gold)" stroke="#fef08a" stroke-width="2.5"/>
<text x="160" y="102" text-anchor="middle" fill="#1c1917" font-family="system-ui,sans-serif" font-size="34" font-weight="900">2048</text>
</svg>''',

    'logic-master': '''<svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
  <linearGradient id="lm-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#14332a"/><stop offset="55%" stop-color="#1f2937"/><stop offset="100%" stop-color="#0b1124"/></linearGradient>
  <linearGradient id="lm-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#34d399"/></linearGradient>
</defs>
<rect width="320" height="180" fill="url(#lm-bg)"/>
<path d="M58 90h204" stroke="#fbbf24" stroke-opacity="0.45" stroke-width="3" stroke-dasharray="6 6"/>
<circle cx="58" cy="90" r="24" fill="#1e293b" stroke="#34d399" stroke-width="2.5"/>
<text x="58" y="97" text-anchor="middle" fill="#a7f3d0" font-family="system-ui,sans-serif" font-size="20" font-weight="800">2</text>
<rect x="108" y="66" width="48" height="48" rx="12" fill="#1e293b" stroke="#fbbf24" stroke-width="2.5"/>
<text x="132" y="97" text-anchor="middle" fill="#fde68a" font-family="system-ui,sans-serif" font-size="20" font-weight="800">6</text>
<polygon points="200,62 226,90 200,118 174,90" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5"/>
<text x="200" y="97" text-anchor="middle" fill="#bae6fd" font-family="system-ui,sans-serif" font-size="18" font-weight="800">12</text>
<circle cx="266" cy="90" r="26" fill="url(#lm-gold)"/>
<text x="266" y="100" text-anchor="middle" fill="#0f172a" font-family="system-ui,sans-serif" font-size="28" font-weight="900">?</text>
</svg>'''
}

LOCALE_COPY = {
    'en': {
        'brandSub': 'ONLINE GAMING PLATFORM',
        'navGames': 'Games', 'navMath': 'Math Games', 'navOther': 'Other Games',
        'navDaily': 'Daily Puzzle', 'navGuides': 'Guides', 'navMagazine': 'Gaming Magazine',
        'navAbout': 'About', 'navPrivacy': 'Privacy', 'navTerms': 'Terms', 'navContact': 'Contact',
        'menuLabel': 'Open navigation menu',
        'searchPlaceholder': 'Search games...', 'searchLabel': 'Search games', 'clearSearch': 'Clear search',
        'heroBadge': 'FREE BROWSER GAMING PLATFORM',
        'heroTitle': 'Play Smart Games. Sharpen Your Mind.',
        'heroSub': 'Welcome to MathVoro — a curated collection of free math games, logic puzzles, and daily brain challenges built for instant play on mobile and desktop.',
        'ctaPlay': 'Play Games', 'ctaExplore': 'Explore Games',
        'factGames': 'Free Games', 'factStages': 'Stages', 'factLangs': 'Languages', 'factTouch': 'Instant Play',
        'featuredEyebrow': 'FEATURED SPOTLIGHT', 'featuredTitle': 'Featured Games',
        'featuredDesc': 'Jump straight into our most popular math and logic games — no downloads required.',
        'discoverEyebrow': 'GAME DISCOVERY', 'discoverTitle': 'Explore More Games',
        'filterAll': 'All Games', 'filterMath': 'Math Games', 'filterOther': 'Other Games',
        'viewAll': 'View All Games', 'resultsTpl': 'Showing {shown} of {total} games',
        'emptyTitle': 'No games match your search',
        'emptyDesc': 'Try a different keyword or reset the category filter to view all games.',
        'emptyReset': 'Show All Games',
        'mathTitle': 'Math Games',
        'mathDesc': 'Fast arithmetic, equation memory, sliding numbers, strategic merging, and 2048.',
        'mathBadge': 'Math Games',
        'otherTitle': 'Other Games',
        'otherDesc': 'Logic, brain, puzzle, pattern reasoning, and upcoming entertainment games.',
        'otherBadge': 'Other Games',
        'playNow': 'Play Now',
        'game2048Name': '2048 Adventure', 'game2048Genre': 'Tile merging', 'game2048Stages': 'Free puzzle',
        'game2048Desc': 'Merge matching number tiles, reach 2048, and push forward toward the 4096 milestone.',
        'edEyebrow': 'GUIDES & MAGAZINE', 'edGuidesTitle': 'Math & Puzzle Strategy Guides',
        'edGuidesDesc': 'Step-by-step solving methods, mental math routines, and brain-training guides written for everyday players.',
        'edGuidesCta': 'Explore Guides',
        'edMagTitle': 'MathVoro Gaming Magazine',
        'edMagDesc': 'Researched explainers, building ideas, and practical gaming articles across popular titles.',
        'edMagCta': 'Read Gaming Magazine',
        'footerAbout': 'MathVoro is a free browser gaming platform combining math games, logic puzzles, daily equation challenges, and original strategy guides in 12 languages.',
        'footerColPlatform': 'Platform', 'footerColLegal': 'Information', 'footerColLangs': 'Languages',
        'copyright': '© 2026 MathVoro. All rights reserved.',
        'seoTitle': 'Free Online Math Games & Logic Puzzles | MathVoro',
        'seoDesc': 'Play 6 free online math games and logic puzzles on MathVoro: Math Rush, Math Memory, Number Puzzle, Number Merge, 2048 Adventure, and Logic Master.'
    },
    'ar': {
        'brandSub': 'منصة ألعاب عبر الإنترنت',
        'navGames': 'الألعاب', 'navMath': 'ألعاب الرياضيات', 'navOther': 'ألعاب أخرى',
        'navDaily': 'اللغز اليومي', 'navGuides': 'الأدلة', 'navMagazine': 'مجلة الألعاب',
        'navAbout': 'من نحن', 'navPrivacy': 'الخصوصية', 'navTerms': 'الشروط', 'navContact': 'اتصل بنا',
        'menuLabel': 'فتح قائمة التنقل',
        'searchPlaceholder': 'ابحث عن لعبة...', 'searchLabel': 'ابحث عن الألعاب', 'clearSearch': 'مسح البحث',
        'heroBadge': 'منصة ألعاب متصفح مجانية',
        'heroTitle': 'العب بذكاء. طوّر مهاراتك كل يوم.',
        'heroSub': 'مرحبًا بك في MathVoro — منصة متكاملة لألعاب الرياضيات المجانية وألغاز المنطق والتحديات اليومية، جاهزة للعب الفوري على الهاتف والكمبيوتر.',
        'ctaPlay': 'العب الألعاب', 'ctaExplore': 'استكشف الألعاب',
        'factGames': 'ألعاب مجانية', 'factStages': 'مرحلة', 'factLangs': 'لغة', 'factTouch': 'لعب فوري',
        'featuredEyebrow': 'ألعاب مختارة', 'featuredTitle': 'الألعاب المميزة',
        'featuredDesc': 'ابدأ فورًا بأبرز ألعاب الرياضيات والمنطق على المنصة دون الحاجة إلى تحميل.',
        'discoverEyebrow': 'اكتشاف الألعاب', 'discoverTitle': 'استكشف المزيد من الألعاب',
        'filterAll': 'كل الألعاب', 'filterMath': 'ألعاب الرياضيات', 'filterOther': 'ألعاب أخرى',
        'viewAll': 'عرض كل الألعاب', 'resultsTpl': 'عرض {shown} من {total} ألعاب',
        'emptyTitle': 'لا توجد ألعاب تطابق بحثك',
        'emptyDesc': 'جرّب كلمة بحث أخرى أو أعد ضبط الفلتر لعرض جميع الألعاب المتاحة.',
        'emptyReset': 'عرض كل الألعاب',
        'mathTitle': 'ألعاب الرياضيات',
        'mathDesc': 'الحساب السريع، ذاكرة المعادلات، ألغاز الأرقام، دمج الأرقام و2048.',
        'mathBadge': 'ألعاب الرياضيات',
        'otherTitle': 'ألعاب أخرى',
        'otherDesc': 'ألعاب المنطق والتفكير والأنماط والألغاز والألعاب الترفيهية الحالية والقادمة.',
        'otherBadge': 'ألعاب أخرى',
        'playNow': 'العب الآن',
        'game2048Name': '2048 Adventure', 'game2048Genre': 'دمج البلاطات', 'game2048Stages': 'لغز مجاني',
        'game2048Desc': 'ادمج البلاطات المتشابهة، وصل إلى 2048، ثم تحدَّ نفسك للوصول إلى 4096.',
        'edEyebrow': 'الأدلة والمجلة', 'edGuidesTitle': 'أدلة استراتيجيات الرياضيات والألغاز',
        'edGuidesDesc': 'طرق حل عملية وتمارين حساب ذهني وخطط تدريب يومية مكتوبة بعناية.',
        'edGuidesCta': 'تصفح الأدلة',
        'edMagTitle': 'مجلة الألعاب من MathVoro',
        'edMagDesc': 'مقالات وأفكار وشروحات عملية حول أشهر ألعاب الفيديو.',
        'edMagCta': 'اقرأ مجلة الألعاب',
        'footerAbout': 'MathVoro منصة ألعاب مجانية عبر المتصفح تجمع بين ألعاب الرياضيات وألغاز المنطق والتحديات اليومية والأدلة التعليمية بـ 12 لغة.',
        'footerColPlatform': 'المنصة', 'footerColLegal': 'معلومات', 'footerColLangs': 'اللغات',
        'copyright': '© 2026 MathVoro. جميع الحقوق محفوظة.',
        'seoTitle': 'ألعاب رياضيات وألغاز منطق مجانية عبر الإنترنت | MathVoro',
        'seoDesc': 'العب 6 ألعاب رياضيات ومنطق مجانية على MathVoro: سباق الحساب، ذاكرة الرياضيات، لغز الأرقام، دمج الأرقام، 2048 وسيد المنطق.'
    },
    'es': {
        'brandSub': 'PLATAFORMA DE JUEGOS ONLINE',
        'navGames': 'Juegos', 'navMath': 'Juegos de Matemáticas', 'navOther': 'Otros Juegos',
        'navDaily': 'Reto Diario', 'navGuides': 'Guías', 'navMagazine': 'Revista Gaming',
        'navAbout': 'Acerca de', 'navPrivacy': 'Privacidad', 'navTerms': 'Términos', 'navContact': 'Contacto',
        'menuLabel': 'Abrir menú de navegación',
        'searchPlaceholder': 'Buscar juegos...', 'searchLabel': 'Buscar juegos', 'clearSearch': 'Limpiar búsqueda',
        'heroBadge': 'PLATAFORMA DE JUEGOS GRATIS',
        'heroTitle': 'Juega con Ingenio. Entrena tu Mente.',
        'heroSub': 'Descubre MathVoro: una colección de juegos gratis de matemáticas, lógica y retos diarios listos para jugar al instante en móvil y ordenador.',
        'ctaPlay': 'Jugar ahora', 'ctaExplore': 'Explorar juegos',
        'factGames': 'Juegos gratis', 'factStages': 'Etapas', 'factLangs': 'Idiomas', 'factTouch': 'Juego instantáneo',
        'featuredEyebrow': 'DESTACADOS', 'featuredTitle': 'Juegos Destacados',
        'featuredDesc': 'Empieza al instante con nuestros juegos favoritos de matemáticas y lógica sin descargas.',
        'discoverEyebrow': 'DESCUBRIR JUEGOS', 'discoverTitle': 'Explora Más Juegos',
        'filterAll': 'Todos los juegos', 'filterMath': 'Juegos de Matemáticas', 'filterOther': 'Otros Juegos',
        'viewAll': 'Ver todos los juegos', 'resultsTpl': 'Mostrando {shown} de {total} juegos',
        'emptyTitle': 'No se encontraron juegos',
        'emptyDesc': 'Prueba con otra palabra clave o restablece los filtros para ver todo el catálogo.',
        'emptyReset': 'Ver todos los juegos',
        'mathTitle': 'Juegos de Matemáticas',
        'mathDesc': 'Cálculo rápido, memoria matemática, rompecabezas numéricos, fusión y 2048.',
        'mathBadge': 'Matemáticas',
        'otherTitle': 'Otros Juegos',
        'otherDesc': 'Juegos de lógica, ingenio, patrones, memoria y entretenimiento actuales y futuros.',
        'otherBadge': 'Otros Juegos',
        'playNow': 'Jugar ahora',
        'game2048Name': '2048 Adventure', 'game2048Genre': 'Fusión de fichas', 'game2048Stages': 'Juego gratis',
        'game2048Desc': 'Combina fichas iguales, alcanza 2048 y supérate llegando al hito de 4096.',
        'edEyebrow': 'GUÍAS Y REVISTA', 'edGuidesTitle': 'Guías de Estrategia y Cálculo',
        'edGuidesDesc': 'Métodos paso a paso, rutinas de cálculo mental y guías prácticas para mejorar cada día.',
        'edGuidesCta': 'Ver guías',
        'edMagTitle': 'Revista Gaming de MathVoro',
        'edMagDesc': 'Artículos revisados, ideas creativas y guías prácticas sobre videojuegos populares.',
        'edMagCta': 'Leer revista',
        'footerAbout': 'MathVoro es una plataforma gratuita de juegos en navegador con juegos de matemáticas, lógica, retos diarios y guías en 12 idiomas.',
        'footerColPlatform': 'Plataforma', 'footerColLegal': 'Información', 'footerColLangs': 'Idiomas',
        'copyright': '© 2026 MathVoro. Todos los derechos reservados.',
        'seoTitle': 'Juegos de Matemáticas y Lógica Gratis Online | MathVoro',
        'seoDesc': 'Juega gratis a 6 juegos de matemáticas y lógica en MathVoro: Carrera matemática, Memoria matemática, Rompecabezas numérico, Fusión numérica, 2048 y Maestro de lógica.'
    },
    'fr': {
        'brandSub': 'PLATEFORME DE JEUX EN LIGNE',
        'navGames': 'Jeux', 'navMath': 'Jeux de Maths', 'navOther': 'Autres Jeux',
        'navDaily': 'Défi du jour', 'navGuides': 'Guides', 'navMagazine': 'Magazine Gaming',
        'navAbout': 'À propos', 'navPrivacy': 'Confidentialité', 'navTerms': 'Conditions', 'navContact': 'Contact',
        'menuLabel': 'Ouvrir le menu',
        'searchPlaceholder': 'Rechercher un jeu...', 'searchLabel': 'Rechercher un jeu', 'clearSearch': 'Effacer la recherche',
        'heroBadge': 'PLATEFORME DE JEUX GRATUITS',
        'heroTitle': 'Jouez Malin. Affûtez Votre Esprit.',
        'heroSub': 'Découvrez MathVoro : une sélection de jeux gratuits de mathématiques, puzzles de logique et défis quotidiens jouables immédiatement sur mobile et ordinateur.',
        'ctaPlay': 'Jouer aux jeux', 'ctaExplore': 'Explorer les jeux',
        'factGames': 'Jeux gratuits', 'factStages': 'Niveaux', 'factLangs': 'Langues', 'factTouch': 'Jeu instantané',
        'featuredEyebrow': 'À LA UNE', 'featuredTitle': 'Jeux en Vedette',
        'featuredDesc': 'Lancez directement nos jeux phares de mathématiques et de logique, sans téléchargement.',
        'discoverEyebrow': 'DÉCOUVERTE', 'discoverTitle': 'Explorer Plus de Jeux',
        'filterAll': 'Tous les jeux', 'filterMath': 'Jeux de Maths', 'filterOther': 'Autres Jeux',
        'viewAll': 'Voir tous les jeux', 'resultsTpl': '{shown} sur {total} jeux affichés',
        'emptyTitle': 'Aucun jeu ne correspond à votre recherche',
        'emptyDesc': 'Essayez un autre mot-clé ou réinitialisez le filtre pour afficher tous les jeux.',
        'emptyReset': 'Afficher tous les jeux',
        'mathTitle': 'Jeux de Maths',
        'mathDesc': 'Calcul rapide, mémoire mathématique, puzzles de nombres, fusion stratégique et 2048.',
        'mathBadge': 'Jeux de Maths',
        'otherTitle': 'Autres Jeux',
        'otherDesc': 'Jeux de logique, réflexion, suites, mémoire et divertissement actuels et à venir.',
        'otherBadge': 'Autres Jeux',
        'playNow': 'Jouer',
        'game2048Name': '2048 Adventure', 'game2048Genre': 'Fusion de tuiles', 'game2048Stages': 'Puzzle gratuit',
        'game2048Desc': 'Fusionnez les tuiles identiques, atteignez 2048 et visez ensuite le palier 4096.',
        'edEyebrow': 'GUIDES ET MAGAZINE', 'edGuidesTitle': 'Guides de Stratégie & Calcul',
        'edGuidesDesc': 'Méthodes étape par étape, exercices de calcul mental et astuces pour progresser.',
        'edGuidesCta': 'Explorer les guides',
        'edMagTitle': 'Magazine Gaming MathVoro',
        'edMagDesc': 'Articles pratiques, guides détaillés et inspirations autour des jeux vidéo populaires.',
        'edMagCta': 'Lire le magazine',
        'footerAbout': 'MathVoro est une plateforme gratuite de jeux par navigateur réunissant jeux de maths, logique, défis quotidiens et guides dans 12 langues.',
        'footerColPlatform': 'Plateforme', 'footerColLegal': 'Informations', 'footerColLangs': 'Langues',
        'copyright': '© 2026 MathVoro. Tous droits réservés.',
        'seoTitle': 'Jeux de Maths et Puzzles de Logique Gratuits | MathVoro',
        'seoDesc': 'Jouez gratuitement à 6 jeux de mathématiques et de logique sur MathVoro : Course de calcul, Mémoire mathématique, Puzzle numérique, Fusion numérique, 2048 et Maître de logique.'
    },
    'de': {
        'brandSub': 'ONLINE-SPIELEPLATTFORM',
        'navGames': 'Spiele', 'navMath': 'Mathe-Spiele', 'navOther': 'Weitere Spiele',
        'navDaily': 'Tagesrätsel', 'navGuides': 'Ratgeber', 'navMagazine': 'Gaming-Magazin',
        'navAbout': 'Über uns', 'navPrivacy': 'Datenschutz', 'navTerms': 'Bedingungen', 'navContact': 'Kontakt',
        'menuLabel': 'Navigationsmenü öffnen',
        'searchPlaceholder': 'Spiele suchen...', 'searchLabel': 'Spiele suchen', 'clearSearch': 'Suche löschen',
        'heroBadge': 'KOSTENLOSE BROWSER-SPIELEPLATTFORM',
        'heroTitle': 'Clever spielen. Den Kopf schärfen.',
        'heroSub': 'Willkommen bei MathVoro — deiner Plattform für kostenlose Mathe-Spiele, Logikrätsel und tägliche Gleichungs-Challenges auf Mobilgeräten und Desktop.',
        'ctaPlay': 'Spiele starten', 'ctaExplore': 'Spiele entdecken',
        'factGames': 'Gratis-Spiele', 'factStages': 'Stufen', 'factLangs': 'Sprachen', 'factTouch': 'Sofort spielbar',
        'featuredEyebrow': 'HIGHLIGHTS', 'featuredTitle': 'Empfohlene Spiele',
        'featuredDesc': 'Starte direkt in unsere beliebtesten Mathe- und Logikspiele — ganz ohne Download.',
        'discoverEyebrow': 'SPIELE ENTDECKEN', 'discoverTitle': 'Weitere Spiele entdecken',
        'filterAll': 'Alle Spiele', 'filterMath': 'Mathe-Spiele', 'filterOther': 'Weitere Spiele',
        'viewAll': 'Alle Spiele anzeigen', 'resultsTpl': '{shown} von {total} Spielen',
        'emptyTitle': 'Keine passenden Spiele gefunden',
        'emptyDesc': 'Versuche einen anderen Suchbegriff oder setze den Filter zurück.',
        'emptyReset': 'Alle Spiele anzeigen',
        'mathTitle': 'Mathe-Spiele',
        'mathDesc': 'Schnelles Kopfrechnen, Mathe-Memory, Zahlenpuzzles, Zahlenfusion und 2048.',
        'mathBadge': 'Mathe-Spiele',
        'otherTitle': 'Weitere Spiele',
        'otherDesc': 'Logik-, Denk-, Muster-, Gedächtnis- und Unterhaltungsspiele — heute und in Zukunft.',
        'otherBadge': 'Weitere Spiele',
        'playNow': 'Jetzt spielen',
        'game2048Name': '2048 Adventure', 'game2048Genre': 'Zahlenfusion', 'game2048Stages': 'Gratis-Puzzle',
        'game2048Desc': 'Verbinde gleiche Steine, erreiche 2048 und stelle dich der 4096-Herausforderung.',
        'edEyebrow': 'RATGEBER & MAGAZIN', 'edGuidesTitle': 'Strategie- & Kopfrechen-Ratgeber',
        'edGuidesDesc': 'Schritt-für-Schritt-Methoden, Rechentricks und tägliche Denkroutinen.',
        'edGuidesCta': 'Ratgeber lesen',
        'edMagTitle': 'MathVoro Gaming-Magazin',
        'edMagDesc': 'Recherchierte Guides, Bauideen und hilfreiche Artikel zu beliebten Videospielen.',
        'edMagCta': 'Magazin öffnen',
        'footerAbout': 'MathVoro ist eine kostenlose Browser-Spieleplattform für Mathe-Spiele, Logikrätsel, tägliche Challenges und Ratgeber in 12 Sprachen.',
        'footerColPlatform': 'Plattform', 'footerColLegal': 'Rechtliches', 'footerColLangs': 'Sprachen',
        'copyright': '© 2026 MathVoro. Alle Rechte vorbehalten.',
        'seoTitle': 'Kostenlose Online-Mathe-Spiele & Logikrätsel | MathVoro',
        'seoDesc': 'Spiele 6 kostenlose Mathe- und Logikspiele auf MathVoro: Rechenrennen, Mathe-Memory, Zahlenpuzzle, Zahlenfusion, 2048 Adventure und Logikmeister.'
    },
    'pt-BR': {
        'brandSub': 'PLATAFORMA DE JOGOS ONLINE',
        'navGames': 'Jogos', 'navMath': 'Jogos de Matemática', 'navOther': 'Outros Jogos',
        'navDaily': 'Desafio Diário', 'navGuides': 'Guias', 'navMagazine': 'Revista Gaming',
        'navAbout': 'Sobre', 'navPrivacy': 'Privacidade', 'navTerms': 'Termos', 'navContact': 'Contato',
        'menuLabel': 'Abrir menu de navegação',
        'searchPlaceholder': 'Buscar jogos...', 'searchLabel': 'Buscar jogos', 'clearSearch': 'Limpar busca',
        'heroBadge': 'PLATAFORMA GRATUITA DE JOGOS',
        'heroTitle': 'Jogue com Inteligência. Afie sua Mente.',
        'heroSub': 'Conheça o MathVoro — uma seleção de jogos grátis de matemática, quebra-cabeças de lógica e desafios diários para jogar direto no celular ou computador.',
        'ctaPlay': 'Jogar agora', 'ctaExplore': 'Explorar jogos',
        'factGames': 'Jogos grátis', 'factStages': 'Etapas', 'factLangs': 'Idiomas', 'factTouch': 'Jogo imediato',
        'featuredEyebrow': 'DESTAQUES', 'featuredTitle': 'Jogos em Destaque',
        'featuredDesc': 'Comece agora pelos nossos jogos mais populares de matemática e lógica, sem baixar nada.',
        'discoverEyebrow': 'DESCOBRIR JOGOS', 'discoverTitle': 'Explore Mais Jogos',
        'filterAll': 'Todos os jogos', 'filterMath': 'Jogos de Matemática', 'filterOther': 'Outros Jogos',
        'viewAll': 'Ver todos os jogos', 'resultsTpl': 'Mostrando {shown} de {total} jogos',
        'emptyTitle': 'Nenhum jogo encontrado',
        'emptyDesc': 'Tente outro termo de busca ou redefina os filtros para ver todos os jogos.',
        'emptyReset': 'Mostrar todos os jogos',
        'mathTitle': 'Jogos de Matemática',
        'mathDesc': 'Cálculo rápido, memória matemática, quebra-cabeças numéricos, fusão e 2048.',
        'mathBadge': 'Matemática',
        'otherTitle': 'Outros Jogos',
        'otherDesc': 'Jogos de lógica, raciocínio, padrões, memória e entretenimento atuais e futuros.',
        'otherBadge': 'Outros Jogos',
        'playNow': 'Jogar agora',
        'game2048Name': '2048 Adventure', 'game2048Genre': 'Fusão de peças', 'game2048Stages': 'Puzzle grátis',
        'game2048Desc': 'Combine peças iguais, alcance 2048 e continue para conquistar o marco de 4096.',
        'edEyebrow': 'GUIAS E REVISTA', 'edGuidesTitle': 'Guias de Estratégia e Cálculo',
        'edGuidesDesc': 'Métodos práticos, rotinas de cálculo mental e guias para evoluir todos os dias.',
        'edGuidesCta': 'Explorar guias',
        'edMagTitle': 'Revista Gaming MathVoro',
        'edMagDesc': 'Artigos originais, ideias criativas e guias práticos sobre games populares.',
        'edMagCta': 'Ler revista',
        'footerAbout': 'MathVoro é uma plataforma gratuita de jogos no navegador com jogos de matemática, lógica, desafios diários e guias em 12 idiomas.',
        'footerColPlatform': 'Plataforma', 'footerColLegal': 'Informações', 'footerColLangs': 'Idiomas',
        'copyright': '© 2026 MathVoro. Todos os direitos reservados.',
        'seoTitle': 'Jogos de Matemática e Lógica Grátis Online | MathVoro',
        'seoDesc': 'Jogue 6 jogos grátis de matemática e lógica no MathVoro: Corrida matemática, Memória matemática, Quebra-cabeça numérico, Fusão numérica, 2048 e Mestre da lógica.'
    },
    'tr': {
        'brandSub': 'ÇEVRİMİÇİ OYUN PLATFORMU',
        'navGames': 'Oyunlar', 'navMath': 'Matematik Oyunları', 'navOther': 'Diğer Oyunlar',
        'navDaily': 'Günlük Bulmaca', 'navGuides': 'Rehberler', 'navMagazine': 'Oyun Dergisi',
        'navAbout': 'Hakkında', 'navPrivacy': 'Gizlilik', 'navTerms': 'Koşullar', 'navContact': 'İletişim',
        'menuLabel': 'Gezinme menüsünü aç',
        'searchPlaceholder': 'Oyun ara...', 'searchLabel': 'Oyun ara', 'clearSearch': 'Aramayı temizle',
        'heroBadge': 'ÜCRETSİZ TARAYICI OYUN PLATFORMU',
        'heroTitle': 'Akıllı Oyunlar Oyna. Zihnini Güçlendir.',
        'heroSub': 'MathVoro’ya hoş geldin — mobil ve masaüstünde anında oynayabileceğin ücretsiz matematik oyunları, mantık bulmacaları ve günlük meydan okumalar.',
        'ctaPlay': 'Oyunları Oyna', 'ctaExplore': 'Oyunları Keşfet',
        'factGames': 'Ücretsiz Oyun', 'factStages': 'Aşama', 'factLangs': 'Dil', 'factTouch': 'Anında Oyna',
        'featuredEyebrow': 'ÖNE ÇIKANLAR', 'featuredTitle': 'Öne Çıkan Oyunlar',
        'featuredDesc': 'İndirme gerektirmeden en sevilen matematik ve mantık oyunlarına hemen başla.',
        'discoverEyebrow': 'OYUN KEŞFİ', 'discoverTitle': 'Daha Fazla Oyun Keşfet',
        'filterAll': 'Tüm Oyunlar', 'filterMath': 'Matematik Oyunları', 'filterOther': 'Diğer Oyunlar',
        'viewAll': 'Tüm Oyunları Gör', 'resultsTpl': '{total} oyundan {shown} tanesi gösteriliyor',
        'emptyTitle': 'Aramanızla eşleşen oyun bulunamadı',
        'emptyDesc': 'Başka bir anahtar kelime deneyin veya tüm oyunları görmek için filtreyi sıfırlayın.',
        'emptyReset': 'Tüm Oyunları Göster',
        'mathTitle': 'Matematik Oyunları',
        'mathDesc': 'Hızlı işlem, matematik hafızası, sayı bulmacası, sayı birleştirme ve 2048.',
        'mathBadge': 'Matematik',
        'otherTitle': 'Diğer Oyunlar',
        'otherDesc': 'Mantık, zeka, örüntü, hafıza ve eğlence oyunları — mevcut ve yakında eklenecekler.',
        'otherBadge': 'Diğer Oyunlar',
        'playNow': 'Şimdi Oyna',
        'game2048Name': '2048 Adventure', 'game2048Genre': 'Taş birleştirme', 'game2048Stages': 'Ücretsiz bulmaca',
        'game2048Desc': 'Eşleşen taşları birleştir, 2048’e ulaş ve 4096 hedefine doğru devam et.',
        'edEyebrow': 'REHBERLER VE DERGİ', 'edGuidesTitle': 'Strateji ve Zihinsel Matematik Rehberleri',
        'edGuidesDesc': 'Adım adım çözüm yöntemleri, hızlı hesap teknikleri ve günlük egzersiz planları.',
        'edGuidesCta': 'Rehberleri İncele',
        'edMagTitle': 'MathVoro Oyun Dergisi',
        'edMagDesc': 'Popüler oyunlar hakkında araştırmaya dayalı rehberler, fikirler ve makaleler.',
        'edMagCta': 'Dergiyi Oku',
        'footerAbout': 'MathVoro, 12 dilde ücretsiz matematik oyunları, mantık bulmacaları, günlük denklem meydan okumaları ve strateji rehberleri sunan bir tarayıcı oyun platformudur.',
        'footerColPlatform': 'Platform', 'footerColLegal': 'Bilgi', 'footerColLangs': 'Diller',
        'copyright': '© 2026 MathVoro. Tüm hakları saklıdır.',
        'seoTitle': 'Ücretsiz Online Matematik ve Mantık Oyunları | MathVoro',
        'seoDesc': 'MathVoro’da 6 ücretsiz matematik ve mantık oyunu oyna: Matematik Yarışı, Matematik Hafızası, Sayı Bulmacası, Sayı Birleştirme, 2048 Adventure ve Mantık Ustası.'
    },
    'hi': {
        'brandSub': 'ऑनलाइन गेमिंग प्लेटफ़ॉर्म',
        'navGames': 'गेम्स', 'navMath': 'गणित गेम्स', 'navOther': 'अन्य गेम्स',
        'navDaily': 'दैनिक पहेली', 'navGuides': 'गाइड्स', 'navMagazine': 'गेमिंग मैगज़ीन',
        'navAbout': 'हमारे बारे में', 'navPrivacy': 'गोपनीयता', 'navTerms': 'शर्तें', 'navContact': 'संपर्क',
        'menuLabel': 'नेविगेशन मेनू खोलें',
        'searchPlaceholder': 'गेम खोजें...', 'searchLabel': 'गेम खोजें', 'clearSearch': 'खोज साफ़ करें',
        'heroBadge': 'मुफ़्त ब्राउज़र गेमिंग प्लेटफ़ॉर्म',
        'heroTitle': 'स्मार्ट गेम खेलें। दिमाग तेज़ करें।',
        'heroSub': 'MathVoro में आपका स्वागत है — मोबाइल और डेस्कटॉप पर तुरंत खेलने के लिए मुफ़्त गणित गेम, तर्क पहेलियाँ और दैनिक दिमागी चुनौतियाँ।',
        'ctaPlay': 'गेम्स खेलें', 'ctaExplore': 'गेम्स देखें',
        'factGames': 'मुफ़्त गेम्स', 'factStages': 'चरण', 'factLangs': 'भाषाएँ', 'factTouch': 'तुरंत खेलें',
        'featuredEyebrow': 'विशेष चयन', 'featuredTitle': 'प्रमुख गेम्स',
        'featuredDesc': 'बिना किसी डाउनलोड के हमारे सबसे लोकप्रिय गणित और तर्क गेम्स तुरंत खेलें।',
        'discoverEyebrow': 'गेम खोजें', 'discoverTitle': 'और गेम्स एक्सप्लोर करें',
        'filterAll': 'सभी गेम्स', 'filterMath': 'गणित गेम्स', 'filterOther': 'अन्य गेम्स',
        'viewAll': 'सभी गेम्स देखें', 'resultsTpl': '{total} में से {shown} गेम्स',
        'emptyTitle': 'आपकी खोज से कोई गेम नहीं मिला',
        'emptyDesc': 'कोई अन्य शब्द आज़माएँ या सभी गेम्स देखने के लिए फ़िल्टर रीसेट करें।',
        'emptyReset': 'सभी गेम्स दिखाएँ',
        'mathTitle': 'गणित गेम्स',
        'mathDesc': 'तेज़ गणना, गणित स्मृति, संख्या पहेली, संख्या मिलान और 2048।',
        'mathBadge': 'गणित गेम्स',
        'otherTitle': 'अन्य गेम्स',
        'otherDesc': 'तर्क, दिमागी कसरत, पैटर्न, स्मृति और मनोरंजन गेम्स — वर्तमान और आगामी।',
        'otherBadge': 'अन्य गेम्स',
        'playNow': 'अभी खेलें',
        'game2048Name': '2048 Adventure', 'game2048Genre': 'टाइल मिलान', 'game2048Stages': 'मुफ़्त पहेली',
        'game2048Desc': 'समान संख्या टाइलों को मिलाएँ, 2048 तक पहुँचें और 4096 का लक्ष्य पार करें।',
        'edEyebrow': 'गाइड्स और मैगज़ीन', 'edGuidesTitle': 'गणित और पहेली रणनीति गाइड्स',
        'edGuidesDesc': 'आसान चरण-दर-चरण तरीके, मानसिक गणित अभ्यास और रोज़ाना के टिप्स।',
        'edGuidesCta': 'गाइड्स पढ़ें',
        'edMagTitle': 'MathVoro गेमिंग मैगज़ीन',
        'edMagDesc': 'लोकप्रिय वीडियो गेम्स पर उपयोगी गाइड्स, विचार और शोधित लेख।',
        'edMagCta': 'मैगज़ीन पढ़ें',
        'footerAbout': 'MathVoro एक मुफ़्त ब्राउज़र गेमिंग प्लेटफ़ॉर्म है जो 12 भाषाओं में गणित गेम, तर्क पहेलियाँ, दैनिक चुनौतियाँ और गाइड्स प्रदान करता है।',
        'footerColPlatform': 'प्लेटफ़ॉर्म', 'footerColLegal': 'जानकारी', 'footerColLangs': 'भाषाएँ',
        'copyright': '© 2026 MathVoro. सर्वाधिकार सुरक्षित।',
        'seoTitle': 'मुफ़्त ऑनलाइन गणित गेम्स और तर्क पहेलियाँ | MathVoro',
        'seoDesc': 'MathVoro पर 6 मुफ़्त गणित और तर्क गेम्स खेलें: गणित दौड़, गणित स्मृति, संख्या पहेली, संख्या मिलान, 2048 Adventure और तर्क मास्टर।'
    },
    'id': {
        'brandSub': 'PLATFORM GAME ONLINE',
        'navGames': 'Game', 'navMath': 'Game Matematika', 'navOther': 'Game Lainnya',
        'navDaily': 'Teka-teki Harian', 'navGuides': 'Panduan', 'navMagazine': 'Majalah Gaming',
        'navAbout': 'Tentang', 'navPrivacy': 'Privasi', 'navTerms': 'Ketentuan', 'navContact': 'Kontak',
        'menuLabel': 'Buka menu navigasi',
        'searchPlaceholder': 'Cari game...', 'searchLabel': 'Cari game', 'clearSearch': 'Hapus pencarian',
        'heroBadge': 'PLATFORM GAME BROWSER GRATIS',
        'heroTitle': 'Main Game Cerdas. Asah Pikiranmu.',
        'heroSub': 'Selamat datang di MathVoro — koleksi game matematika gratis, teka-teki logika, dan tantangan harian yang langsung siap dimainkan di ponsel dan komputer.',
        'ctaPlay': 'Mainkan Game', 'ctaExplore': 'Jelajahi Game',
        'factGames': 'Game Gratis', 'factStages': 'Tahap', 'factLangs': 'Bahasa', 'factTouch': 'Main Instan',
        'featuredEyebrow': 'PILIHAN UTAMA', 'featuredTitle': 'Game Unggulan',
        'featuredDesc': 'Langsung mainkan game matematika dan logika terpopuler kami tanpa perlu unduhan.',
        'discoverEyebrow': 'TEMUKAN GAME', 'discoverTitle': 'Jelajahi Lebih Banyak Game',
        'filterAll': 'Semua Game', 'filterMath': 'Game Matematika', 'filterOther': 'Game Lainnya',
        'viewAll': 'Lihat Semua Game', 'resultsTpl': 'Menampilkan {shown} dari {total} game',
        'emptyTitle': 'Tidak ada game yang cocok',
        'emptyDesc': 'Coba kata kunci lain atau atur ulang filter untuk melihat semua game.',
        'emptyReset': 'Tampilkan Semua Game',
        'mathTitle': 'Game Matematika',
        'mathDesc': 'Hitung cepat, memori matematika, teka-teki angka, gabung angka, dan 2048.',
        'mathBadge': 'Matematika',
        'otherTitle': 'Game Lainnya',
        'otherDesc': 'Game logika, asah otak, pola, memori, dan hiburan yang ada maupun mendatang.',
        'otherBadge': 'Game Lainnya',
        'playNow': 'Main Sekarang',
        'game2048Name': '2048 Adventure', 'game2048Genre': 'Gabung ubin', 'game2048Stages': 'Puzzle gratis',
        'game2048Desc': 'Gabungkan ubin angka yang sama, capai 2048, lalu tantang dirimu menuju 4096.',
        'edEyebrow': 'PANDUAN & MAJALAH', 'edGuidesTitle': 'Panduan Strategi Matematika & Puzzle',
        'edGuidesDesc': 'Metode penyelesaian langkah demi langkah, latihan hitung mental, dan tips harian.',
        'edGuidesCta': 'Buka Panduan',
        'edMagTitle': 'Majalah Gaming MathVoro',
        'edMagDesc': 'Artikel terpercaya, ide kreatif, dan panduan praktis seputar game populer.',
        'edMagCta': 'Baca Majalah',
        'footerAbout': 'MathVoro adalah platform game browser gratis yang menggabungkan game matematika, logika, tantangan harian, dan panduan dalam 12 bahasa.',
        'footerColPlatform': 'Platform', 'footerColLegal': 'Informasi', 'footerColLangs': 'Bahasa',
        'copyright': '© 2026 MathVoro. Semua hak dilindungi.',
        'seoTitle': 'Game Matematika & Teka-teki Logika Gratis Online | MathVoro',
        'seoDesc': 'Mainkan 6 game matematika dan logika gratis di MathVoro: Balap Matematika, Memori Matematika, Teka-teki Angka, Gabung Angka, 2048 Adventure, dan Master Logika.'
    },
    'ja': {
        'brandSub': 'オンラインゲームプラットフォーム',
        'navGames': 'ゲーム', 'navMath': '数学ゲーム', 'navOther': 'その他のゲーム',
        'navDaily': 'デイリーパズル', 'navGuides': 'ガイド', 'navMagazine': 'ゲームマガジン',
        'navAbout': 'MathVoroについて', 'navPrivacy': 'プライバシー', 'navTerms': '利用規約', 'navContact': 'お問い合わせ',
        'menuLabel': 'ナビゲーションメニューを開く',
        'searchPlaceholder': 'ゲームを検索...', 'searchLabel': 'ゲームを検索', 'clearSearch': '検索をクリア',
        'heroBadge': '無料ブラウザゲームプラットフォーム',
        'heroTitle': 'スマートに遊ぶ。思考を磨く。',
        'heroSub': 'MathVoroへようこそ。スマホでもPCでもダウンロード不要ですぐ遊べる、無料の数学ゲーム・論理パズル・デイリーチャレンジを集めました。',
        'ctaPlay': 'ゲームを遊ぶ', 'ctaExplore': 'ゲームを探す',
        'factGames': '無料ゲーム', 'factStages': 'ステージ', 'factLangs': '対応言語', 'factTouch': 'すぐ遊べる',
        'featuredEyebrow': '注目のゲーム', 'featuredTitle': 'おすすめゲーム',
        'featuredDesc': '人気の数学・ロジックゲームをブラウザから今すぐプレイできます。',
        'discoverEyebrow': 'ゲーム検索', 'discoverTitle': 'さらにゲームを探す',
        'filterAll': 'すべてのゲーム', 'filterMath': '数学ゲーム', 'filterOther': 'その他のゲーム',
        'viewAll': 'すべて表示', 'resultsTpl': '{total}本中 {shown}本を表示',
        'emptyTitle': '条件に合うゲームが見つかりません',
        'emptyDesc': '別のキーワードを試すか、フィルターをリセットしてすべてのゲームを表示してください。',
        'emptyReset': 'すべてのゲームを表示',
        'mathTitle': '数学ゲーム',
        'mathDesc': '高速計算、数式メモリー、数字スライド、数字マージ、そして2048。',
        'mathBadge': '数学ゲーム',
        'otherTitle': 'その他のゲーム',
        'otherDesc': '論理、脳トレ、パターン推理、記憶力、エンターテインメント系ゲーム。',
        'otherBadge': 'その他のゲーム',
        'playNow': '今すぐ遊ぶ',
        'game2048Name': '2048 Adventure', 'game2048Genre': 'タイル合体', 'game2048Stages': '無料パズル',
        'game2048Desc': '同じ数字タイルを合体させて2048を達成し、さらに4096を目指そう。',
        'edEyebrow': 'ガイド＆マガジン', 'edGuidesTitle': '数学・パズル攻略ガイド',
        'edGuidesDesc': 'ステップごとの解き方、暗算トレーニング、毎日続けられる練習法を紹介。',
        'edGuidesCta': 'ガイドを見る',
        'edMagTitle': 'MathVoro ゲームマガジン',
        'edMagDesc': '人気ビデオゲームの実用的な解説やアイデア記事をお届けします。',
        'edMagCta': 'マガジンを読む',
        'footerAbout': 'MathVoroは、12言語対応の無料ブラウザゲームプラットフォームです。数学ゲーム、論理パズル、デイリー問題、攻略ガイドを提供しています。',
        'footerColPlatform': 'プラットフォーム', 'footerColLegal': 'サイト情報', 'footerColLangs': '言語',
        'copyright': '© 2026 MathVoro. All rights reserved.',
        'seoTitle': '無料オンライン数学ゲーム＆論理パズル | MathVoro',
        'seoDesc': 'MathVoroで6種類の無料数学・論理ゲームをプレイ：計算ラッシュ、数学メモリー、数字パズル、数字マージ、2048 Adventure、ロジックマスター。'
    },
    'ko': {
        'brandSub': '온라인 게임 플랫폼',
        'navGames': '게임', 'navMath': '수학 게임', 'navOther': '기타 게임',
        'navDaily': '일일 퍼즐', 'navGuides': '가이드', 'navMagazine': '게이밍 매거진',
        'navAbout': '소개', 'navPrivacy': '개인정보', 'navTerms': '이용약관', 'navContact': '문의',
        'menuLabel': '탐색 메뉴 열기',
        'searchPlaceholder': '게임 검색...', 'searchLabel': '게임 검색', 'clearSearch': '검색 지우기',
        'heroBadge': '무료 브라우저 게임 플랫폼',
        'heroTitle': '스마트한 게임. 더 날카로운 사고.',
        'heroSub': 'MathVoro에 오신 것을 환영합니다. 모바일과 데스크톱에서 설치 없이 바로 즐기는 무료 수학 게임, 논리 퍼즐, 일일 두뇌 챌린지를 만나보세요.',
        'ctaPlay': '게임 플레이', 'ctaExplore': '게임 둘러보기',
        'factGames': '무료 게임', 'factStages': '스테이지', 'factLangs': '지원 언어', 'factTouch': '즉시 플레이',
        'featuredEyebrow': '추천 스포트라이트', 'featuredTitle': '추천 게임',
        'featuredDesc': '다운로드 없이 가장 인기 있는 수학 및 논리 게임을 지금 바로 시작하세요.',
        'discoverEyebrow': '게임 탐색', 'discoverTitle': '더 많은 게임 탐색',
        'filterAll': '전체 게임', 'filterMath': '수학 게임', 'filterOther': '기타 게임',
        'viewAll': '전체 게임 보기', 'resultsTpl': '총 {total}개 중 {shown}개 표시',
        'emptyTitle': '일치하는 게임이 없습니다',
        'emptyDesc': '다른 검색어를 입력하거나 필터를 초기화해 전체 게임을 확인해 보세요.',
        'emptyReset': '전체 게임 보기',
        'mathTitle': '수학 게임',
        'mathDesc': '빠른 암산, 수식 기억력, 숫자 슬라이드 퍼즐, 숫자 합치기, 2048.',
        'mathBadge': '수학 게임',
        'otherTitle': '기타 게임',
        'otherDesc': '논리, 두뇌, 패턴 추론, 기억력 및 향후 추가될 엔터테인먼트 게임.',
        'otherBadge': '기타 게임',
        'playNow': '지금 플레이',
        'game2048Name': '2048 Adventure', 'game2048Genre': '타일 합치기', 'game2048Stages': '무료 퍼즐',
        'game2048Desc': '같은 숫자 타일을 합쳐 2048을 완성하고 4096 기록에 도전하세요.',
        'edEyebrow': '가이드 및 매거진', 'edGuidesTitle': '수학·퍼즐 전략 가이드',
        'edGuidesDesc': '단계별 풀이법, 암산 루틴, 두뇌 훈련 가이드를 쉽고 명확하게 정리했습니다.',
        'edGuidesCta': '가이드 보기',
        'edMagTitle': 'MathVoro 게이밍 매거진',
        'edMagDesc': '인기 비디오 게임에 대한 실용적인 가이드와 검증된 아티클을 만나보세요.',
        'edMagCta': '매거진 읽기',
        'footerAbout': 'MathVoro는 12개 언어로 수학 게임, 논리 퍼즐, 일일 방정식 챌린지, 전략 가이드를 제공하는 무료 브라우저 게임 플랫폼입니다.',
        'footerColPlatform': '플랫폼', 'footerColLegal': '정보', 'footerColLangs': '언어',
        'copyright': '© 2026 MathVoro. All rights reserved.',
        'seoTitle': '무료 온라인 수학 게임 & 논리 퍼즐 | MathVoro',
        'seoDesc': 'MathVoro에서 6가지 무료 수학·논리 게임을 즐기세요: 수학 질주, 수학 메모리, 숫자 퍼즐, 숫자 합치기, 2048 Adventure, 논리 마스터.'
    },
    'zh-CN': {
        'brandSub': '在线游戏平台',
        'navGames': '游戏', 'navMath': '数学游戏', 'navOther': '其他游戏',
        'navDaily': '每日谜题', 'navGuides': '攻略指南', 'navMagazine': '游戏杂志',
        'navAbout': '关于我们', 'navPrivacy': '隐私政策', 'navTerms': '使用条款', 'navContact': '联系我们',
        'menuLabel': '打开导航菜单',
        'searchPlaceholder': '搜索游戏...', 'searchLabel': '搜索游戏', 'clearSearch': '清除搜索',
        'heroBadge': '免费浏览器游戏平台',
        'heroTitle': '畅玩益智游戏，锻炼敏锐思维。',
        'heroSub': '欢迎来到 MathVoro —— 精选免费数学游戏、逻辑谜题与每日脑力挑战，无需下载，手机与电脑打开即玩。',
        'ctaPlay': '开始游戏', 'ctaExplore': '探索游戏',
        'factGames': '款免费游戏', 'factStages': '关卡', 'factLangs': '种语言', 'factTouch': '即点即玩',
        'featuredEyebrow': '精选推荐', 'featuredTitle': '热门精选游戏',
        'featuredDesc': '无需安装，立即体验平台最受欢迎的数学与逻辑游戏。',
        'discoverEyebrow': '发现游戏', 'discoverTitle': '探索更多游戏',
        'filterAll': '全部游戏', 'filterMath': '数学游戏', 'filterOther': '其他游戏',
        'viewAll': '查看全部游戏', 'resultsTpl': '显示 {shown} / {total} 款游戏',
        'emptyTitle': '未找到匹配的游戏',
        'emptyDesc': '请尝试其他关键词，或重置分类筛选以查看全部游戏。',
        'emptyReset': '显示全部游戏',
        'mathTitle': '数学游戏',
        'mathDesc': '快速算术、算式记忆、数字滑块、策略合并与 2048。',
        'mathBadge': '数学游戏',
        'otherTitle': '其他游戏',
        'otherDesc': '逻辑推理、脑力训练、规律探索、记忆与更多即将上线的休闲游戏。',
        'otherBadge': '其他游戏',
        'playNow': '立即游玩',
        'game2048Name': '2048 Adventure', 'game2048Genre': '数字合并', 'game2048Stages': '免费益智',
        'game2048Desc': '合并相同数字方块，合成 2048，并向 4096 里程碑发起挑战。',
        'edEyebrow': '指南与杂志', 'edGuidesTitle': '数学与谜题策略指南',
        'edGuidesDesc': '分步解题方法、心算练习计划与日常脑力训练技巧。',
        'edGuidesCta': '浏览指南',
        'edMagTitle': 'MathVoro 游戏杂志',
        'edMagDesc': '精选热门游戏实用指南、创意灵感与深度文章。',
        'edMagCta': '阅读杂志',
        'footerAbout': 'MathVoro 是一个支持 12 种语言的免费浏览器游戏平台，汇集数学游戏、逻辑谜题、每日方程挑战与原创策略指南。',
        'footerColPlatform': '平台导航', 'footerColLegal': '网站信息', 'footerColLangs': '语言切换',
        'copyright': '© 2026 MathVoro. 保留所有权利。',
        'seoTitle': '免费在线数学游戏与逻辑谜题 | MathVoro',
        'seoDesc': '在 MathVoro 免费畅玩 6 款数学与逻辑游戏：数学冲刺、数学记忆、数字拼图、数字合并、2048 Adventure 和逻辑大师。'
    }
}


def _game_href(lang, out_file, slug):
    if slug == '2048-adventure':
        return 'games/2048-adventure/' if lang == 'ar' else '../games/2048-adventure/'
    return rel(out_file, page_file(lang, slug))


def _game_abs_url(lang, slug):
    if slug == '2048-adventure':
        return f'{BASE}/games/2048-adventure/'
    return url(page_file(lang, slug))


def _game_meta(lang, out_file, slug):
    c = LOCALE_COPY[lang]
    t = PORTAL_TEXT[lang]
    if slug == '2048-adventure':
        return {
            'slug': slug,
            'name': c['game2048Name'],
            'genre': c['game2048Genre'],
            'stages': c['game2048Stages'],
            'desc': c['game2048Desc'],
            'category': 'math',
            'accent': ACCENTS[slug],
            'href': _game_href(lang, out_file, slug),
            'url': _game_abs_url(lang, slug),
        }
    name, desc, _ = GAME_TEXT[lang][slug]
    return {
        'slug': slug,
        'name': name,
        'genre': t['genre.' + slug],
        'stages': t['stages100'],
        'desc': desc,
        'category': 'other' if slug in OTHER_SLUGS else 'math',
        'accent': ACCENTS[slug],
        'href': _game_href(lang, out_file, slug),
        'url': _game_abs_url(lang, slug),
    }


def render_header(lang, out_file):
    c = LOCALE_COPY[lang]
    asset_pfx = '' if lang == 'ar' else '../'
    lang_label = SITE['nav'][lang].get('language', 'Choose language')
    options_html = ''.join(
        f'<option{" selected=\"\"" if code == lang else ""} value="{esc(code)}">{esc(NAMES[code])}</option>'
        for code in LANGS
    )
    return (
        f'<header class="site-header">'
        f'<div class="mv-header-inner">'
        f'<a class="brand" href="#games"><img alt="" class="brand-mark" height="40" src="{asset_pfx}assets/mv-mark.svg" width="40"/>'
        f'<span><b>MathVoro</b><small>{esc(c["brandSub"])}</small></span></a>'
        f'<nav aria-label="{esc(c["navGames"])}" class="mv-nav-main">'
        f'<a href="#games">{esc(c["navGames"])}</a>'
        f'<a href="#math-games">{esc(c["navMath"])}</a>'
        f'<a href="#other-games">{esc(c["navOther"])}</a>'
        f'<a href="#gameShell">{esc(c["navDaily"])}</a>'
        f'<a href="guides/">{esc(c["navGuides"])}</a>'
        f'<a href="gaming/">{esc(c["navMagazine"])}</a>'
        f'</nav>'
        f'<div class="mv-header-tools">'
        f'<div class="mv-header-search" role="search">'
        f'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'
        f'<input aria-label="{esc(c["searchLabel"])}" autocomplete="off" id="mvHeaderSearch" placeholder="{esc(c["searchPlaceholder"])}" type="search"/>'
        f'<button aria-label="{esc(c["clearSearch"])}" class="mv-search-clear" data-mv-clear-search="" hidden="" type="button">×</button>'
        f'</div>'
        f'<select aria-label="{esc(lang_label)}" class="lang-btn language-select" id="languageSelect">{options_html}</select>'
        f'<button aria-controls="mvMobileNav" aria-expanded="false" aria-label="{esc(c["menuLabel"])}" class="mv-menu-toggle" id="mvMenuToggle" type="button">'
        f'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
        f'</button>'
        f'</div>'
        f'</div>'
        f'<div class="mv-mobile-drawer" hidden="" id="mvMobileNav">'
        f'<nav aria-label="{esc(c["navGames"])}">'
        f'<a href="#games">{esc(c["navGames"])}</a>'
        f'<a href="#math-games">{esc(c["navMath"])}</a>'
        f'<a href="#other-games">{esc(c["navOther"])}</a>'
        f'<a href="#gameShell">{esc(c["navDaily"])}</a>'
        f'<a href="guides/">{esc(c["navGuides"])}</a>'
        f'<a href="gaming/">{esc(c["navMagazine"])}</a>'
        f'<a href="about.html">{esc(c["navAbout"])}</a>'
        f'<a href="privacy-policy.html">{esc(c["navPrivacy"])}</a>'
        f'</nav>'
        f'</div>'
        f'</header>'
    )


def portal(lang, out_file):
    """Render the MathVoro v2 homepage portal across all 12 languages."""
    c = LOCALE_COPY[lang]
    t = PORTAL_TEXT[lang]
    all_games = {slug: _game_meta(lang, out_file, slug) for slug in MATH_SLUGS + OTHER_SLUGS}

    hero_tiles = ''.join(
        f'<a class="mv-hero-tile" href="{esc(all_games[slug]["href"])}" style="--tile-accent:{all_games[slug]["accent"]}">'
        f'<div class="mv-hero-tile-art">{GAME_SVGS[slug]}</div>'
        f'<strong>{esc(all_games[slug]["name"])}</strong>'
        f'<small>{esc(all_games[slug]["genre"])}</small>'
        f'</a>'
        for slug in HERO_TILE_SLUGS
    )

    featured_cards = []
    for slug in FEATURED_SLUGS:
        g = all_games[slug]
        pill_cls = 'is-math' if g['category'] == 'math' else 'is-other'
        cat_label = c['mathBadge'] if g['category'] == 'math' else c['otherBadge']
        featured_cards.append(
            f'<li><a class="mv-featured-card" href="{esc(g["href"])}" style="--card-accent:{g["accent"]}">'
            f'<div class="mv-featured-art">{GAME_SVGS[slug]}</div>'
            f'<div class="mv-featured-badges">'
            f'<span class="mv-pill {pill_cls}">{esc(cat_label)}</span>'
            f'<span class="mv-pill">{esc(g["stages"])}</span>'
            f'</div>'
            f'<h3>{esc(g["name"])}</h3>'
            f'<p>{esc(g["desc"])}</p>'
            f'<span class="mv-card-play-btn">{esc(c["playNow"])} <span aria-hidden="true">↗</span></span>'
            f'</a></li>'
        )

    def render_cat_cards(slugs):
        items = []
        for slug in slugs:
            g = all_games[slug]
            cat_name = c['mathTitle'] if g['category'] == 'math' else c['otherTitle']
            search_blob = f'{g["name"]} {g["genre"]} {g["desc"]} {g["slug"]} {cat_name}'
            items.append(
                f'<li class="mv-game-item" data-game-slug="{esc(slug)}" data-search-text="{esc(search_blob)}">'
                f'<a aria-describedby="meta-{slug}" aria-labelledby="card-{slug}" class="mv-game-card-v2" href="{esc(g["href"])}" style="--card-accent:{g["accent"]}">'
                f'<div class="mv-game-card-v2-art">{GAME_SVGS[slug]}</div>'
                f'<div class="mv-game-card-v2-meta">'
                f'<p class="mv-game-card-v2-genre" id="meta-{slug}">{esc(g["genre"])}</p>'
                f'<span class="mv-game-card-v2-stages">{esc(g["stages"])}</span>'
                f'</div>'
                f'<h3 id="card-{slug}">{esc(g["name"])}</h3>'
                f'<p class="mv-card-description">{esc(g["desc"])}</p>'
                f'<span class="mv-card-play-btn">{esc(c["playNow"])} <span aria-hidden="true">↗</span></span>'
                f'</a></li>'
            )
        return ''.join(items)

    math_cards_html = render_cat_cards(MATH_SLUGS)
    other_cards_html = render_cat_cards(OTHER_SLUGS)

    return f'''<section aria-labelledby="portalTitle" class="mv-portal mv-portal-v2" id="mvPortal">
<section class="mv-hero-v2">
  <div>
    <p class="mv-hero-badge"><span aria-hidden="true" class="mv-hero-badge-dot"></span>{esc(c["heroBadge"])}</p>
    <h1 class="mv-hero-title" id="portalTitle">{esc(c["heroTitle"])}</h1>
    <p class="mv-hero-copy">{esc(c["heroSub"])}</p>
    <div class="mv-hero-actions">
      <a class="mv-btn-v2 primary" href="#games">{esc(c["ctaPlay"])} <span aria-hidden="true">→</span></a>
      <a class="mv-btn-v2 secondary" href="#discover">{esc(c["ctaExplore"])}</a>
    </div>
    <ul aria-label="{esc(c["navGames"])}" class="mv-hero-facts">
      <li><strong>6</strong><span>{esc(c["factGames"])}</span></li>
      <li><strong>500+</strong><span>{esc(c["factStages"])}</span></li>
      <li><strong>12</strong><span>{esc(c["factLangs"])}</span></li>
      <li><strong aria-hidden="true">⚡</strong><span>{esc(c["factTouch"])}</span></li>
    </ul>
  </div>
  <div aria-label="{esc(c["featuredTitle"])}" class="mv-hero-visual">
    {hero_tiles}
  </div>
</section>

<section aria-labelledby="featuredTitle" class="mv-section-block" id="featured">
  <div class="mv-section-top">
    <div>
      <p class="mv-section-eyebrow">{esc(c["featuredEyebrow"])}</p>
      <h2 id="featuredTitle">{esc(c["featuredTitle"])}</h2>
      <p class="mv-section-desc">{esc(c["featuredDesc"])}</p>
    </div>
  </div>
  <ol class="mv-featured-grid">{''.join(featured_cards)}</ol>
</section>

<section aria-labelledby="discoverTitle" class="mv-discover-bar" id="discover">
  <div class="mv-section-top" style="margin-bottom:14px">
    <div>
      <p class="mv-section-eyebrow">{esc(c["discoverEyebrow"])}</p>
      <h2 id="discoverTitle">{esc(c["discoverTitle"])}</h2>
    </div>
  </div>
  <div class="mv-discover-controls">
    <div class="mv-search-field" role="search">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
      <input aria-label="{esc(c["searchLabel"])}" autocomplete="off" id="mvDiscoverSearch" placeholder="{esc(c["searchPlaceholder"])}" type="search"/>
      <button aria-label="{esc(c["clearSearch"])}" class="mv-search-clear" data-mv-clear-search="" hidden="" type="button">×</button>
    </div>
    <div aria-label="{esc(c["discoverTitle"])}" class="mv-filter-group" role="group">
      <button aria-pressed="true" class="mv-filter-btn is-active" data-mv-filter="all" type="button">{esc(c["filterAll"])} <span class="mv-filter-count">6</span></button>
      <button aria-pressed="false" class="mv-filter-btn" data-mv-filter="math" type="button">{esc(c["filterMath"])} <span class="mv-filter-count">5</span></button>
      <button aria-pressed="false" class="mv-filter-btn" data-mv-filter="other" type="button">{esc(c["filterOther"])} <span class="mv-filter-count">1</span></button>
    </div>
  </div>
  <div class="mv-discover-meta">
    <span aria-live="polite" data-template="{esc(c["resultsTpl"])}" id="mvResultsCount">{esc(c["resultsTpl"].replace("{shown}", "6").replace("{total}", "6"))}</span>
    <button class="mv-view-all-btn" id="mvViewAllBtn" type="button">{esc(c["viewAll"])}</button>
  </div>
</section>

<div aria-live="polite" class="mv-empty-results" hidden="" id="mvEmptyResults">
  <h3>{esc(c["emptyTitle"])}</h3>
  <p>{esc(c["emptyDesc"])}</p>
  <button class="mv-btn-v2 primary" id="mvResetSearch" type="button">{esc(c["emptyReset"])}</button>
</div>

<div class="mv-categories-wrap" id="games">
  <section aria-labelledby="mathGamesTitle" class="mv-category-block cat-math" data-category="math" id="math-games">
    <div class="mv-category-head">
      <div class="mv-category-title-wrap">
        <span aria-hidden="true" class="mv-category-icon">∑</span>
        <div>
          <h2 id="mathGamesTitle">{esc(c["mathTitle"])}</h2>
          <p>{esc(c["mathDesc"])}</p>
        </div>
      </div>
      <span class="mv-category-badge"><span data-mv-cat-count="">5</span> · {esc(c["mathBadge"])}</span>
    </div>
    <ol class="mv-game-grid-v2">{math_cards_html}</ol>
  </section>

  <section aria-labelledby="otherGamesTitle" class="mv-category-block cat-other" data-category="other" id="other-games">
    <div class="mv-category-head">
      <div class="mv-category-title-wrap">
        <span aria-hidden="true" class="mv-category-icon">◈</span>
        <div>
          <h2 id="otherGamesTitle">{esc(c["otherTitle"])}</h2>
          <p>{esc(c["otherDesc"])}</p>
        </div>
      </div>
      <span class="mv-category-badge"><span data-mv-cat-count="">1</span> · {esc(c["otherBadge"])}</span>
    </div>
    <ol class="mv-game-grid-v2">{other_cards_html}</ol>
  </section>
  <p class="mv-catalog-foot">{esc(t["saved"])} · {esc(t["touch"])}</p>
</div>

<section aria-labelledby="dailyPortalTitle" class="mv-daily-zone-v2" id="dailyPortal">
  <div>
    <p class="mv-section-eyebrow">{esc(t["dailyKicker"])}</p>
    <h2 id="dailyPortalTitle">{esc(t["dailyTitle"])}</h2>
    <p>{esc(t["dailyCopy"])}</p>
  </div>
  <a class="mv-btn-v2 primary" href="#gameShell">{esc(t["dailyPlay"])} <span aria-hidden="true">↘</span></a>
</section>

<section aria-label="{esc(c["edEyebrow"])}" class="mv-editorial-strip">
  <a class="mv-editorial-card" href="guides/">
    <div>
      <p class="mv-section-eyebrow">{esc(c["navGuides"])}</p>
      <h3>{esc(c["edGuidesTitle"])}</h3>
      <p>{esc(c["edGuidesDesc"])}</p>
    </div>
    <span class="mv-editorial-link">{esc(c["edGuidesCta"])} <span aria-hidden="true">→</span></span>
  </a>
  <a class="mv-editorial-card" href="gaming/">
    <div>
      <p class="mv-section-eyebrow">{esc(c["navMagazine"])}</p>
      <h3>{esc(c["edMagTitle"])}</h3>
      <p>{esc(c["edMagDesc"])}</p>
    </div>
    <span class="mv-editorial-link">{esc(c["edMagCta"])} <span aria-hidden="true">→</span></span>
  </a>
</section>
</section>'''


def render_footer(lang, out_file):
    c = LOCALE_COPY[lang]
    asset_pfx = '' if lang == 'ar' else '../'
    lang_links = ''.join(
        f'<a{" aria-current=\"page\"" if code == lang else ""} href="{"/" if code == "ar" else "/" + PATHS.get(code, code) + "/"}" hreflang="{esc(code)}">{esc(NAMES[code])}</a>'
        for code in LANGS
    )
    return (
        f'<footer class="mv-footer-v2"><div class="mv-footer-inner">'
        f'<div class="mv-footer-grid">'
        f'<div class="mv-footer-brand-col">'
        f'<div class="mv-footer-logo"><img alt="" class="brand-mark" height="38" src="{asset_pfx}assets/mv-mark.svg" width="38"/><b>MathVoro</b></div>'
        f'<p>{esc(c["footerAbout"])}</p>'
        f'</div>'
        f'<div class="mv-footer-col"><h3>{esc(c["footerColPlatform"])}</h3><ul>'
        f'<li><a href="#math-games">{esc(c["navMath"])}</a></li>'
        f'<li><a href="#other-games">{esc(c["navOther"])}</a></li>'
        f'<li><a href="#gameShell">{esc(c["navDaily"])}</a></li>'
        f'<li><a href="guides/">{esc(c["navGuides"])}</a></li>'
        f'<li><a href="gaming/">{esc(c["navMagazine"])}</a></li>'
        f'</ul></div>'
        f'<div class="mv-footer-col"><h3>{esc(c["footerColLegal"])}</h3><ul>'
        f'<li><a href="about.html">{esc(c["navAbout"])}</a></li>'
        f'<li><a href="privacy-policy.html">{esc(c["navPrivacy"])}</a></li>'
        f'<li><a href="terms.html">{esc(c["navTerms"])}</a></li>'
        f'<li><a href="contact.html">{esc(c["navContact"])}</a></li>'
        f'</ul></div>'
        f'<div class="mv-footer-col"><h3>{esc(c["footerColLangs"])}</h3>'
        f'<div class="mv-footer-langs">{lang_links}</div>'
        f'</div>'
        f'</div>'
        f'<div class="mv-footer-bottom"><small>{esc(c["copyright"])}</small></div>'
        f'</div></footer>'
    )


def portal_schema(lang, out_file):
    c = LOCALE_COPY[lang]
    canonical = url(pfx(lang))
    all_items = []
    for position, slug in enumerate(MATH_SLUGS + OTHER_SLUGS, 1):
        g = _game_meta(lang, out_file, slug)
        all_items.append({
            '@type': 'ListItem',
            'position': position,
            'name': g['name'],
            'url': g['url'],
        })
    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Organization',
                '@id': f'{BASE}/#organization',
                'name': 'MathVoro',
                'url': f'{BASE}/',
                'logo': {'@type': 'ImageObject', 'url': f'{BASE}/assets/favicon-192.png'},
            },
            {
                '@type': 'CollectionPage',
                '@id': f'{canonical}#collection',
                'name': c['seoTitle'],
                'url': canonical,
                'inLanguage': lang,
                'description': c['seoDesc'],
                'isPartOf': {'@id': f'{canonical}#website'},
                'publisher': {'@id': f'{BASE}/#organization'},
                'mainEntity': {
                    '@type': 'ItemList',
                    'numberOfItems': len(all_items),
                    'itemListOrder': 'https://schema.org/ItemListOrderAscending',
                    'itemListElement': all_items,
                },
            },
            {
                '@type': 'BreadcrumbList',
                '@id': f'{canonical}#breadcrumb',
                'itemListElement': [
                    {'@type': 'ListItem', 'position': 1, 'name': 'MathVoro', 'item': canonical}
                ],
            },
        ],
    }


def _replace_meta_content(head_html, attr_name, attr_val, new_content):
    escaped = esc(new_content)
    pat1 = re.compile(rf'(<meta\b[^>]*\b{attr_name}="{re.escape(attr_val)}"[^>]*\bcontent=")([^"]*)(")', re.I)
    pat2 = re.compile(rf'(<meta\b[^>]*\bcontent=")([^"]*)("[^>]*\b{attr_name}="{re.escape(attr_val)}")', re.I)
    if pat1.search(head_html):
        return pat1.sub(rf'\g<1>{escaped}\g<3>', head_html, count=1)
    if pat2.search(head_html):
        return pat2.sub(rf'\g<1>{escaped}\g<3>', head_html, count=1)
    return head_html


def patch_home(raw, lang, out_file):
    """Pure stdlib renderer, making repeated CLI runs and CI builds predictable."""
    c = LOCALE_COPY[lang]
    asset_pfx = '' if lang == 'ar' else '../'

    head_m = re.search(r'(<head>)(.*?)(</head>)', raw, re.S)
    if not head_m:
        raise RuntimeError(f'missing <head> in {out_file}')
    head = head_m.group(2)

    head = re.sub(r'<title>.*?</title>', f'<title>{esc(c["seoTitle"])}</title>', head, count=1, flags=re.S)
    head = _replace_meta_content(head, 'name', 'description', c['seoDesc'])
    head = _replace_meta_content(head, 'property', 'og:title', c['seoTitle'])
    head = _replace_meta_content(head, 'property', 'og:description', c['seoDesc'])
    head = _replace_meta_content(head, 'name', 'twitter:title', c['seoTitle'])
    head = _replace_meta_content(head, 'name', 'twitter:description', c['seoDesc'])
    head = re.sub(r'style\.css\?v=\d+', f'style.css?v={CSS_VERSION}', head)

    def _update_main_ld(match):
        try:
            data = json.loads(match.group(2))
            for entry in data.get('@graph', []):
                if entry.get('@type') == 'WebSite':
                    entry['description'] = c['seoDesc']
                    entry['publisher'] = {'@id': f'{BASE}/#organization'}
            return match.group(1) + json.dumps(data, ensure_ascii=False) + match.group(3)
        except json.JSONDecodeError:
            return match.group(0)

    head = re.sub(
        r'(<script type="application/ld\+json">)(.*?)(</script>)',
        _update_main_ld,
        head,
        count=1,
        flags=re.S,
    )

    new_schema = (
        '<script data-portal-schema="catalog" type="application/ld+json">'
        + json.dumps(portal_schema(lang, out_file), ensure_ascii=False)
        + '</script>'
    )
    if 'data-portal-schema="catalog"' in head:
        head = re.sub(
            r'<script[^>]*data-portal-schema="catalog"[^>]*>.*?</script>',
            lambda _: new_schema,
            head,
            count=1,
            flags=re.S,
        )
    else:
        head = head + new_schema

    raw = raw[:head_m.start(2)] + head + raw[head_m.end(2):]

    # Replace header
    header_html = render_header(lang, out_file)
    raw, n_hdr = re.subn(
        r'<header class="site-header">.*?</header>',
        lambda _: header_html,
        raw,
        count=1,
        flags=re.S,
    )
    if n_hdr != 1:
        raise RuntimeError(f'missing site-header in {out_file}')

    # Normalize legacy hero marker (ensure H1 becomes H2 and mv-legacy-intro class is present)
    def _normalize_legacy_hero(match):
        block = match.group(0)
        block = re.sub(r'<h1\b', '<h2', block)
        block = re.sub(r'</h1>', '</h2>', block)
        if 'mv-legacy-intro' not in match.group(1):
            block = block.replace(match.group(1), match.group(1) + ' mv-legacy-intro', 1)
        return block

    raw, n_leg = re.subn(
        r'<section\b[^>]*class="((?:[^"]*\s)?hero(?:\s[^"]*)?)"[^>]*>.*?</section>',
        _normalize_legacy_hero,
        raw,
        count=1,
        flags=re.S,
    )
    if n_leg != 1:
        raise RuntimeError(f'missing legacy hero marker in {out_file}')

    # Replace existing #mvPortal or insert directly before legacy hero
    portal_html = portal(lang, out_file)
    if re.search(r'<section\b[^>]*id="mvPortal"[^>]*>', raw):
        raw, n_portal = re.subn(
            r'<section\b[^>]*id="mvPortal"[^>]*>.*?(?=<section\b[^>]*class="[^"]*\bmv-legacy-intro\b)',
            lambda _: portal_html,
            raw,
            count=1,
            flags=re.S,
        )
        if n_portal != 1:
            raise RuntimeError(f'portal replace failed in {out_file}')
    else:
        raw, n_ins = re.subn(
            r'(?=<section\b[^>]*class="[^"]*\bmv-legacy-intro\b)',
            lambda _: portal_html,
            raw,
            count=1,
        )
        if n_ins != 1:
            raise RuntimeError(f'portal insert failed in {out_file}')

    # Replace footer
    footer_html = render_footer(lang, out_file)
    raw, n_ftr = re.subn(
        r'<footer\b[^>]*>.*?</footer>',
        lambda _: footer_html,
        raw,
        count=1,
        flags=re.S,
    )
    if n_ftr != 1:
        raise RuntimeError(f'missing footer in {out_file}')

    # Ensure portal.js is included once before </body>
    portal_script = f'<script defer="" src="{asset_pfx}portal.js?v={PORTAL_JS_VERSION}"></script>'
    if 'portal.js' in raw:
        raw = re.sub(r'<script[^>]*portal\.js[^>]*></script>', portal_script, raw)
    else:
        raw = raw.replace('</body>', portal_script + '</body>', 1)

    return raw.rstrip() + '\n'


def main():
    for lang in LANGS:
        out_file = f'{pfx(lang)}index.html'
        path = os.path.join(ROOT, out_file)
        with open(path, encoding='utf-8') as source:
            raw = source.read()
        patched = patch_home(raw, lang, out_file)
        with open(path, 'w', encoding='utf-8', newline='\n') as target:
            target.write(patched)
    print('refreshed localized home portals:', len(LANGS))


if __name__ == '__main__':
    main()
