#!/usr/bin/env python3
"""Refresh localized MathVoro home portals (English & Spanish) after build.py.

Consolidates homepage UX into:
1. Compact Hero + Daily Challenge & Top 3 Featured section.
2. One unified All Games Grid with interactive category filter tabs
   (All, Math, Logic & Strategy, Arcade & Adventure) and instant search,
   featuring all 11 games with 100% EN/ES translations and a NEW badge on the 5 newest games.
"""
import json
import os
import re

from build_games import (
    BASE, ROOT, LANGS, NAMES, GAME_TEXT, PORTAL_TEXT, pfx, page_file, url, esc, rel,
)
from site_config import CSS_VERSION

PORTAL_JS_VERSION = '2'

ALL_SLUGS = [
    'factor-surge',
    'prism-circuit',
    'hex-dominion',
    'orbital-pulse',
    'chrono-relics',
    '2048-adventure',
    'math-rush',
    'math-memory',
    'number-puzzle',
    'number-merge',
    'logic-master',
]

NEW_SLUGS = {'factor-surge', 'prism-circuit', 'hex-dominion', 'orbital-pulse', 'chrono-relics'}
FEATURED_SLUGS = ['factor-surge', '2048-adventure', 'hex-dominion']

GAME_CATEGORY = {
    'math-rush': 'math',
    'math-memory': 'math',
    'number-puzzle': 'math',
    'number-merge': 'math',
    '2048-adventure': 'math',
    'factor-surge': 'math',
    'logic-master': 'logic-strategy',
    'prism-circuit': 'logic-strategy',
    'hex-dominion': 'logic-strategy',
    'orbital-pulse': 'arcade-adventure',
    'chrono-relics': 'arcade-adventure',
}

ACCENTS = {
    'math-rush': '#f472d0',
    'math-memory': '#67e8f9',
    'number-puzzle': '#38bdf8',
    'number-merge': '#a78bfa',
    '2048-adventure': '#fbbf24',
    'factor-surge': '#f59e0b',
    'logic-master': '#34d399',
    'prism-circuit': '#22d3ee',
    'hex-dominion': '#d4a853',
    'orbital-pulse': '#a3e635',
    'chrono-relics': '#2dd4bf',
}

STANDALONE_GAMES = {
    '2048-adventure': {
        'en': {
            'name': '2048 Adventure',
            'genre': 'Tile Merging',
            'stages': '3 Modes · Undo',
            'desc': 'Merge matching number tiles on a 4×4 board, reach 2048, and push forward toward the 4096 milestone.',
            'alt': '2048 Adventure number tile merging game cover art',
        },
        'es': {
            'name': '2048 Adventure',
            'genre': 'Fusión de fichas',
            'stages': '3 modos · Deshacer',
            'desc': 'Combina fichas numéricas iguales en un tablero 4×4, alcanza 2048 y supera el reto hasta llegar a 4096.',
            'alt': 'Portada del juego de fusión de fichas 2048 Adventure',
        },
    },
    'factor-surge': {
        'en': {
            'name': 'Factor Surge',
            'genre': 'Number Speed',
            'stages': '12 Stages + Endless',
            'desc': 'Stabilize an overloading plasma reactor through rapid target pairs, missing operators, prime filters, quick compares, and chain overdrive.',
            'alt': 'Factor Surge mental math speed challenge cover art',
        },
        'es': {
            'name': 'Factor Surge',
            'genre': 'Cálculo veloz',
            'stages': '12 etapas + Infinito',
            'desc': 'Estabiliza un reactor de plasma resolviendo parejas objetivo, operadores ocultos, números primos, comparaciones rápidas y cadenas.',
            'alt': 'Portada del reto de cálculo rápido Factor Surge',
        },
    },
    'prism-circuit': {
        'en': {
            'name': 'Prism Circuit',
            'genre': 'Optical Logic',
            'stages': '18 Levels',
            'desc': 'Route and blend cyan, magenta, and amber light beams with mirrors, splitters, and filters to charge every prism crystal.',
            'alt': 'Prism Circuit optical logic puzzle cover art',
        },
        'es': {
            'name': 'Prism Circuit',
            'genre': 'Lógica óptica',
            'stages': '18 niveles',
            'desc': 'Dirige y mezcla haces de luz cian, magenta y ámbar con espejos, divisores y filtros para energizar cada cristal prismático.',
            'alt': 'Portada del juego de lógica óptica Prism Circuit',
        },
    },
    'hex-dominion': {
        'en': {
            'name': 'Hex Dominion',
            'genre': 'Hex Strategy',
            'stages': '10 Campaigns + Skirmish',
            'desc': 'Command the Azure Vanguard across tactical hex islands. Capture energy spires, fortify chokepoints, and outmaneuver the Crimson AI.',
            'alt': 'Hex Dominion tactical hex strategy game cover art',
        },
        'es': {
            'name': 'Hex Dominion',
            'genre': 'Estrategia hexagonal',
            'stages': '10 campañas + Escaramuza',
            'desc': 'Dirige la Vanguardia Azul por islas hexagonales tácticas. Captura torres de energía, fortifica posiciones y supera a la IA Carmesí.',
            'alt': 'Portada del juego de estrategia táctica Hex Dominion',
        },
    },
    'orbital-pulse': {
        'en': {
            'name': 'Orbital Pulse',
            'genre': 'Reflex Arcade',
            'stages': '8 Sectors + Endless',
            'desc': 'Shift across concentric orbital rings, flip phase polarity at the exact millisecond, and thread glowing harmonic barriers at 60fps.',
            'alt': 'Orbital Pulse reflex arcade game cover art',
        },
        'es': {
            'name': 'Orbital Pulse',
            'genre': 'Arcade de reflejos',
            'stages': '8 sectores + Infinito',
            'desc': 'Salta entre anillos orbitales concéntricos, invierte la polaridad en el instante exacto y atraviesa barreras armónicas a 60 fps.',
            'alt': 'Portada del juego arcade de reflejos Orbital Pulse',
        },
    },
    'chrono-relics': {
        'en': {
            'name': 'Chrono Relics',
            'genre': 'Adventure RPG',
            'stages': '5 Realms · 10 Stages',
            'desc': 'Explore five ancient realms, unlock four Chrono abilities, outsmart temple traps and sentinels, and defeat the Chrono Guardian.',
            'alt': 'Chrono Relics adventure RPG game cover art',
        },
        'es': {
            'name': 'Chrono Relics',
            'genre': 'Aventura RPG',
            'stages': '5 reinos · 10 etapas',
            'desc': 'Explora cinco reinos antiguos, desbloquea cuatro poderes temporales, supera trampas y centinelas y derrota al Guardián del Tiempo.',
            'alt': 'Portada del juego de aventura Chrono Relics',
        },
    },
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
</svg>''',
}

LOCALE_COPY = {
    'en': {
        'brandSub': 'FREE BROWSER GAMES',
        'navGames': 'All Games', 'navDaily': 'Daily Puzzle', 'navGuides': 'Guides', 'navMagazine': 'Gaming Magazine',
        'navAbout': 'About Us', 'navPrivacy': 'Privacy Policy', 'navTerms': 'Terms of Service', 'navContact': 'Contact Us',
        'menuLabel': 'Open navigation menu', 'langLabel': 'Choose language',
        'searchPlaceholder': 'Search 11 games...', 'searchLabel': 'Search games', 'clearSearch': 'Clear search',
        'heroBadge': 'FREE BROWSER GAMING PLATFORM',
        'heroTitle': 'Play Smart Games. Sharpen Your Mind.',
        'heroSub': '11 original math, logic, strategy, and arcade browser games plus a Daily Equation Challenge — instant play on mobile and desktop with localStorage progress.',
        'ctaDaily': 'Play Daily Puzzle', 'ctaBrowse': 'Browse All 11 Games',
        'featuredEyebrow': 'DAILY CHALLENGE & TOP 3 FEATURED',
        'featuredTitle': 'Featured Picks & Today’s Equation',
        'featuredDesc': 'Start with today’s 6-attempt math cipher or jump straight into our top three browser games.',
        'dailyTitle': 'Daily Equation Challenge',
        'dailyDesc': 'Crack today’s 5-tile equation in 6 attempts, try Genius mode, or test your speed in 60-second sprints.',
        'dailyCta': 'Play Daily Challenge',
        'allGamesEyebrow': 'UNIFIED GAME CATALOG',
        'allGamesTitle': 'All 11 Browser Games',
        'allGamesDesc': 'Filter by category or search by name and mechanic. Every game saves your progress locally in your browser.',
        'filterAll': 'All', 'filterMath': 'Math', 'filterLogic': 'Logic & Strategy', 'filterArcade': 'Arcade & Adventure',
        'resultsTpl': 'Showing {shown} of {total} games',
        'emptyTitle': 'No games match your search',
        'emptyDesc': 'Try a different keyword or reset the category filter to view all 11 games.',
        'emptyReset': 'Show All Games',
        'newBadge': 'NEW',
        'playNow': 'Play Now',
        'catalogFoot': '100% browser-based · Progress saved locally via localStorage · Touch & keyboard supported',
        'footerAbout': 'MathVoro is a free static browser games platform combining math challenges, logic & strategy puzzles, arcade adventures, and original guides in English and Spanish.',
        'footerColPlatform': 'Explore', 'footerColLegal': 'Legal & Trust', 'footerColLangs': 'Languages',
        'copyright': '© 2026 MathVoro. All rights reserved.',
        'seoTitle': 'Free Online Math, Logic & Strategy Browser Games | MathVoro',
        'seoDesc': 'Play 11 free browser games on MathVoro including Factor Surge, Prism Circuit, Hex Dominion, Orbital Pulse, Chrono Relics, 2048 Adventure, and the Daily Equation Challenge.',
    },
    'es': {
        'brandSub': 'JUEGOS GRATIS EN TU NAVEGADOR',
        'navGames': 'Todos los juegos', 'navDaily': 'Reto Diario', 'navGuides': 'Guías', 'navMagazine': 'Revista Gaming',
        'navAbout': 'Acerca de', 'navPrivacy': 'Política de privacidad', 'navTerms': 'Términos de uso', 'navContact': 'Contacto',
        'menuLabel': 'Abrir menú de navegación', 'langLabel': 'Elegir idioma',
        'searchPlaceholder': 'Buscar entre 11 juegos...', 'searchLabel': 'Buscar juegos', 'clearSearch': 'Limpiar búsqueda',
        'heroBadge': 'PLATAFORMA DE JUEGOS GRATIS',
        'heroTitle': 'Juega con Ingenio. Entrena tu Mente.',
        'heroSub': '11 juegos originales de matemáticas, lógica, estrategia y arcade más un Reto Diario de Ecuaciones: juego instantáneo en móvil y ordenador con progreso en localStorage.',
        'ctaDaily': 'Jugar Reto Diario', 'ctaBrowse': 'Ver los 11 juegos',
        'featuredEyebrow': 'RETO DIARIO Y TOP 3 DESTACADOS',
        'featuredTitle': 'Destacados y Ecuación del Día',
        'featuredDesc': 'Empieza con el reto diario de 6 intentos o entra directamente a nuestros tres juegos más populares.',
        'dailyTitle': 'Reto Diario de Ecuaciones',
        'dailyDesc': 'Descifra la ecuación de hoy en 6 intentos, prueba el modo Genios o acelera en retos rápidos de 60 segundos.',
        'dailyCta': 'Ir al Reto Diario',
        'allGamesEyebrow': 'CATÁLOGO UNIFICADO',
        'allGamesTitle': 'Los 11 Juegos de Navegador',
        'allGamesDesc': 'Filtra por categoría o busca por nombre y mecánica. Todo tu progreso se guarda localmente en tu navegador.',
        'filterAll': 'Todos', 'filterMath': 'Matemáticas', 'filterLogic': 'Lógica y Estrategia', 'filterArcade': 'Arcade y Aventura',
        'resultsTpl': 'Mostrando {shown} de {total} juegos',
        'emptyTitle': 'No se encontraron juegos',
        'emptyDesc': 'Prueba otra palabra clave o restablece el filtro para ver los 11 juegos.',
        'emptyReset': 'Ver todos los juegos',
        'newBadge': 'NUEVO',
        'playNow': 'Jugar ahora',
        'catalogFoot': '100 % en el navegador · Progreso guardado localmente con localStorage · Compatible con móvil y teclado',
        'footerAbout': 'MathVoro es una plataforma gratuita de juegos de navegador que reúne retos matemáticos, lógica y estrategia, aventuras arcade y guías originales en inglés y español.',
        'footerColPlatform': 'Explorar', 'footerColLegal': 'Información legal', 'footerColLangs': 'Idiomas',
        'copyright': '© 2026 MathVoro. Todos los derechos reservados.',
        'seoTitle': 'Juegos Gratis de Matemáticas, Lógica y Estrategia | MathVoro',
        'seoDesc': 'Juega 11 juegos gratis en navegador en MathVoro: Factor Surge, Prism Circuit, Hex Dominion, Orbital Pulse, Chrono Relics, 2048 Adventure y el Reto Diario.',
    },
}


def game_info(lang, slug, out_file):
    t = PORTAL_TEXT[lang]
    cat = GAME_CATEGORY[slug]
    if slug in STANDALONE_GAMES:
        g = STANDALONE_GAMES[slug][lang]
        href = rel(out_file, f'games/{slug}/index.html')
        if slug == '2048-adventure':
            art = GAME_SVGS['2048-adventure']
        else:
            cover_src = rel(out_file, f'games/{slug}/cover.svg')
            art = (
                f'<img src="{esc(cover_src)}" alt="{esc(g["alt"])}" '
                'width="320" height="180" loading="lazy" decoding="async" '
                'style="width:100%;height:100%;display:block;object-fit:cover">'
            )
        return {
            'slug': slug,
            'name': g['name'],
            'genre': g['genre'],
            'stages': g['stages'],
            'desc': g['desc'],
            'href': href,
            'abs_url': f'{BASE}/games/{slug}/',
            'category': cat,
            'accent': ACCENTS[slug],
            'art': art,
            'is_new': slug in NEW_SLUGS,
        }
    name, summary, _ = GAME_TEXT[lang][slug]
    target = page_file(lang, slug)
    return {
        'slug': slug,
        'name': name,
        'genre': t['genre.' + slug],
        'stages': t['stages100'],
        'desc': summary,
        'href': rel(out_file, target),
        'abs_url': url(target),
        'category': cat,
        'accent': ACCENTS[slug],
        'art': GAME_SVGS[slug],
        'is_new': False,
    }


def render_game_card(lang, info, id_prefix='card'):
    c = LOCALE_COPY[lang]
    badge = f'<span class="mv-new-badge">{esc(c["newBadge"])}</span>' if info['is_new'] else ''
    cat_label = {
        'math': c['filterMath'],
        'logic-strategy': c['filterLogic'],
        'arcade-adventure': c['filterArcade'],
    }[info['category']]
    search_text = f'{info["name"]} {info["genre"]} {info["desc"]} {info["slug"]} {cat_label}'
    return (
        f'<li class="mv-game-item" data-game-slug="{info["slug"]}" data-category="{info["category"]}" '
        f'data-search-text="{esc(search_text)}">'
        f'<a class="mv-game-card-v2" href="{esc(info["href"])}" style="--card-accent:{info["accent"]}" '
        f'aria-labelledby="{id_prefix}-{info["slug"]}" aria-describedby="meta-{id_prefix}-{info["slug"]}">'
        f'{badge}'
        f'<div class="mv-game-card-v2-art">{info["art"]}</div>'
        f'<div class="mv-game-card-v2-meta">'
        f'<p class="mv-game-card-v2-genre" id="meta-{id_prefix}-{info["slug"]}">{esc(info["genre"])}</p>'
        f'<span class="mv-game-card-v2-stages">{esc(info["stages"])}</span>'
        f'</div>'
        f'<h3 id="{id_prefix}-{info["slug"]}">{esc(info["name"])}</h3>'
        f'<p class="mv-card-description">{esc(info["desc"])}</p>'
        f'<span class="mv-card-play-btn">{esc(c["playNow"])} <span aria-hidden="true">↗</span></span>'
        f'</a></li>'
    )


def render_header(lang, out_file):
    c = LOCALE_COPY[lang]
    home_href = './'
    guides_href = rel(out_file, f'{pfx(lang)}guides/index.html')
    gaming_href = rel(out_file, f'{pfx(lang)}gaming/index.html')
    logo_src = rel(out_file, 'assets/mv-mark.svg')
    options = ''.join(
        f'<option value="{code}"{" selected" if code == lang else ""}>{esc(NAMES[code])}</option>'
        for code in LANGS
    )
    return f'''<header class="site-header">
  <div class="mv-header-inner">
    <a class="brand" href="{home_href}">
      <img class="brand-mark" src="{esc(logo_src)}" alt="" width="38" height="38">
      <span><b>MathVoro</b><small>{esc(c['brandSub'])}</small></span>
    </a>
    <nav class="mv-primary-nav" aria-label="Primary">
      <a href="#games">{esc(c['navGames'])}</a>
      <a href="#gameShell">{esc(c['navDaily'])}</a>
      <a href="{esc(guides_href)}">{esc(c['navGuides'])}</a>
      <a href="{esc(gaming_href)}">{esc(c['navMagazine'])}</a>
    </nav>
    <div class="mv-header-tools">
      <div class="mv-search-wrap mv-header-search">
        <input id="mvHeaderSearch" type="search" placeholder="{esc(c['searchPlaceholder'])}" aria-label="{esc(c['searchLabel'])}" autocomplete="off">
        <button type="button" class="mv-search-clear" data-mv-clear-search hidden aria-label="{esc(c['clearSearch'])}">×</button>
      </div>
      <select class="lang-btn language-select" id="languageSelect" aria-label="{esc(c['langLabel'])}">{options}</select>
      <button type="button" class="mv-menu-toggle" id="mvMenuToggle" aria-expanded="false" aria-controls="mvMobileNav" aria-label="{esc(c['menuLabel'])}">☰</button>
    </div>
  </div>
  <nav class="mv-mobile-nav" id="mvMobileNav" hidden aria-label="Mobile navigation">
    <a href="#games">{esc(c['navGames'])}</a>
    <a href="#gameShell">{esc(c['navDaily'])}</a>
    <a href="{esc(guides_href)}">{esc(c['navGuides'])}</a>
    <a href="{esc(gaming_href)}">{esc(c['navMagazine'])}</a>
  </nav>
</header>'''


def portal(lang, out_file):
    c = LOCALE_COPY[lang]
    featured_cards = ''.join(render_game_card(lang, game_info(lang, s, out_file), 'feat') for s in FEATURED_SLUGS)
    all_cards = ''.join(render_game_card(lang, game_info(lang, s, out_file), 'all') for s in ALL_SLUGS)
    return f'''<section class="mv-portal-v2" id="mvPortal">
  <section class="mv-hero-v2" aria-labelledby="mvHeroTitle">
    <div class="mv-hero-copy">
      <p class="mv-hero-badge">{esc(c['heroBadge'])}</p>
      <h1 class="mv-hero-title" id="mvHeroTitle">{esc(c['heroTitle'])}</h1>
      <p class="mv-hero-sub">{esc(c['heroSub'])}</p>
      <div class="mv-hero-actions">
        <a class="mv-btn-v2 primary" href="#gameShell">{esc(c['ctaDaily'])} <span aria-hidden="true">↘</span></a>
        <a class="mv-btn-v2 secondary" href="#games">{esc(c['ctaBrowse'])} <span aria-hidden="true">↓</span></a>
      </div>
    </div>
  </section>

  <section class="mv-featured-zone" aria-labelledby="featuredTitle">
    <div class="mv-zone-head">
      <p class="mv-section-eyebrow">{esc(c['featuredEyebrow'])}</p>
      <h2 id="featuredTitle">{esc(c['featuredTitle'])}</h2>
      <p>{esc(c['featuredDesc'])}</p>
    </div>
    <div class="mv-daily-zone-v2" id="dailyPortal">
      <div>
        <p class="mv-section-eyebrow">01 / {esc(c['navDaily'].upper())}</p>
        <h3>{esc(c['dailyTitle'])}</h3>
        <p>{esc(c['dailyDesc'])}</p>
      </div>
      <a class="mv-btn-v2 primary" href="#gameShell">{esc(c['dailyCta'])} <span aria-hidden="true">↘</span></a>
    </div>
    <ol class="mv-game-grid-v2 mv-featured-grid">{featured_cards}</ol>
  </section>

  <section class="mv-discover-zone" id="games" aria-labelledby="allGamesTitle">
    <div class="mv-zone-head">
      <p class="mv-section-eyebrow">{esc(c['allGamesEyebrow'])}</p>
      <h2 id="allGamesTitle">{esc(c['allGamesTitle'])}</h2>
      <p>{esc(c['allGamesDesc'])}</p>
    </div>
    <div class="mv-discover-bar" id="discover">
      <div class="mv-filter-tabs" role="group" aria-label="{esc(c['allGamesTitle'])}">
        <button type="button" class="mv-filter-tab is-active" data-mv-filter="all" aria-pressed="true">{esc(c['filterAll'])} (11)</button>
        <button type="button" class="mv-filter-tab" data-mv-filter="math" aria-pressed="false">{esc(c['filterMath'])} (6)</button>
        <button type="button" class="mv-filter-tab" data-mv-filter="logic-strategy" aria-pressed="false">{esc(c['filterLogic'])} (3)</button>
        <button type="button" class="mv-filter-tab" data-mv-filter="arcade-adventure" aria-pressed="false">{esc(c['filterArcade'])} (2)</button>
      </div>
      <div class="mv-search-wrap mv-discover-search">
        <input id="mvDiscoverSearch" type="search" placeholder="{esc(c['searchPlaceholder'])}" aria-label="{esc(c['searchLabel'])}" autocomplete="off">
        <button type="button" class="mv-search-clear" data-mv-clear-search hidden aria-label="{esc(c['clearSearch'])}">×</button>
      </div>
    </div>
    <p class="mv-results-count" id="mvResultsCount" data-template="{esc(c['resultsTpl'])}" aria-live="polite"></p>
    <ol class="mv-game-grid-v2" id="allGamesGrid">{all_cards}</ol>
    <div class="mv-empty-results" id="mvEmptyResults" hidden>
      <h3>{esc(c['emptyTitle'])}</h3>
      <p>{esc(c['emptyDesc'])}</p>
      <button type="button" class="mv-btn-v2 primary" id="mvResetSearch">{esc(c['emptyReset'])}</button>
    </div>
    <p class="mv-catalog-foot">{esc(c['catalogFoot'])}</p>
  </section>
</section>'''


def render_footer(lang, out_file):
    c = LOCALE_COPY[lang]
    logo_src = rel(out_file, 'assets/mv-mark.svg')
    guides_href = rel(out_file, f'{pfx(lang)}guides/index.html')
    gaming_href = rel(out_file, f'{pfx(lang)}gaming/index.html')
    about_href = rel(out_file, f'{pfx(lang)}about.html')
    privacy_href = rel(out_file, f'{pfx(lang)}privacy-policy.html')
    terms_href = rel(out_file, f'{pfx(lang)}terms.html')
    contact_href = rel(out_file, f'{pfx(lang)}contact.html')
    en_href = rel(out_file, 'index.html')
    es_href = rel(out_file, 'es/index.html')
    return f'''<footer class="mv-footer-v2">
  <div class="mv-footer-grid">
    <div class="mv-footer-brand">
      <a class="brand" href="./"><img class="brand-mark" src="{esc(logo_src)}" alt="" width="38" height="38"><span><b>MathVoro</b><small>{esc(c['brandSub'])}</small></span></a>
      <p>{esc(c['footerAbout'])}</p>
    </div>
    <div class="mv-footer-col">
      <h3>{esc(c['footerColPlatform'])}</h3>
      <ul>
        <li><a href="#games">{esc(c['navGames'])}</a></li>
        <li><a href="#gameShell">{esc(c['navDaily'])}</a></li>
        <li><a href="{esc(guides_href)}">{esc(c['navGuides'])}</a></li>
        <li><a href="{esc(gaming_href)}">{esc(c['navMagazine'])}</a></li>
      </ul>
    </div>
    <div class="mv-footer-col">
      <h3>{esc(c['footerColLegal'])}</h3>
      <ul>
        <li><a href="{esc(about_href)}">{esc(c['navAbout'])}</a></li>
        <li><a href="{esc(contact_href)}">{esc(c['navContact'])}</a></li>
        <li><a href="{esc(privacy_href)}">{esc(c['navPrivacy'])}</a></li>
        <li><a href="{esc(terms_href)}">{esc(c['navTerms'])}</a></li>
      </ul>
    </div>
    <div class="mv-footer-col">
      <h3>{esc(c['footerColLangs'])}</h3>
      <ul>
        <li><a href="{esc(en_href)}" hreflang="en">English</a></li>
        <li><a href="{esc(es_href)}" hreflang="es">Español</a></li>
      </ul>
    </div>
  </div>
  <div class="mv-footer-bottom"><small>{esc(c['copyright'])}</small></div>
</footer>'''


def portal_schema(lang, out_file):
    items = []
    for idx, slug in enumerate(ALL_SLUGS, 1):
        info = game_info(lang, slug, out_file)
        items.append({
            '@type': 'ListItem',
            'position': idx,
            'name': info['name'],
            'url': info['abs_url'],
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
                '@type': 'ItemList',
                '@id': url(out_file) + '#catalog',
                'name': LOCALE_COPY[lang]['allGamesTitle'],
                'numberOfItems': len(items),
                'itemListElement': items,
            },
        ],
    }


def _replace_meta_content(head, attr, name, content):
    pattern = re.compile(rf'(<meta\s+[^>]*{attr}="{re.escape(name)}"[^>]*content=")([^"]*)(")', re.I)
    return pattern.sub(lambda m: m.group(1) + esc(content) + m.group(3), head, count=1)


def patch_home(raw, lang, out_file):
    c = LOCALE_COPY[lang]
    asset_pfx = rel(out_file, 'portal.js').rsplit('portal.js', 1)[0]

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

    new_schema = (
        '<script data-portal-schema="catalog" type="application/ld+json">'
        + json.dumps(portal_schema(lang, out_file), ensure_ascii=False)
        + '</script>'
    )
    if 'data-portal-schema="catalog"' in head:
        head = re.sub(r'<script[^>]*data-portal-schema="catalog"[^>]*>.*?</script>', lambda _: new_schema, head, count=1, flags=re.S)
    else:
        head = head + new_schema
    raw = raw[:head_m.start(2)] + head + raw[head_m.end(2):]

    header_html = render_header(lang, out_file)
    raw, n_hdr = re.subn(r'<header class="site-header">.*?</header>', lambda _: header_html, raw, count=1, flags=re.S)
    if n_hdr != 1:
        raise RuntimeError(f'missing site-header in {out_file}')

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

    portal_html = portal(lang, out_file)
    if re.search(r'<section\b[^>]*id="mvPortal"[^>]*>', raw):
        raw, _ = re.subn(
            r'<section\b[^>]*id="mvPortal"[^>]*>.*?(?=<section\b[^>]*class="[^"]*\bmv-legacy-intro\b)',
            lambda _: portal_html,
            raw,
            count=1,
            flags=re.S,
        )
    else:
        raw, _ = re.subn(
            r'(?=<section\b[^>]*class="[^"]*\bmv-legacy-intro\b)',
            lambda _: portal_html,
            raw,
            count=1,
        )

    for sec_id in ('playerProfile', 'dailyRewards', 'progressHub'):
        raw = re.sub(rf'\s*<section\b[^>]*\bid="{sec_id}"[^>]*>.*?</section>', '', raw, flags=re.S)

    footer_html = render_footer(lang, out_file)
    raw, n_ftr = re.subn(r'<footer\b[^>]*>.*?</footer>', lambda _: footer_html, raw, count=1, flags=re.S)
    if n_ftr != 1:
        raise RuntimeError(f'missing footer in {out_file}')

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
