#!/usr/bin/env python3
"""Build the localized MathVoro game catalog (English & Spanish) with rich AdSense-ready content."""
import html, json, os
from site_config import CSS_VERSION, GAME_ASSET_VERSION

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://mathvoro.com'
LANGS = ['en', 'es']
PATHS = {'en': '', 'es': 'es'}
DIRS = {'en': 'ltr', 'es': 'ltr'}
NAMES = {'en': 'English', 'es': 'Español'}
SLUGS = ['math-rush', 'math-memory', 'number-puzzle', 'logic-master', 'number-merge']

with open(os.path.join(ROOT, 'scripts/content/site.json'), encoding='utf-8') as source:
    SITE = json.load(source)
OG_LOCALES = {item['code']: item['ogLocale'] for item in SITE['languages']}
with open(os.path.join(ROOT, 'scripts/content/home_strings.json'), encoding='utf-8') as source:
    HOME_STRINGS = json.load(source)
PORTAL_TEXT = {
    lang: {key.removeprefix('portal.'): value for key, value in HOME_STRINGS[lang].items() if key.startswith('portal.')}
    for lang in LANGS
}

def pfx(lang):
    p = PATHS.get(lang, lang)
    return (p + '/') if p else ''

def page_file(lang, slug):
    return f'{pfx(lang)}games/{slug}.html'

def url(file):
    clean = file[:-len('index.html')] if file.endswith('index.html') else file
    clean = clean.lstrip('/')
    return f'{BASE}/{clean}'

def esc(value):
    return html.escape(str(value), quote=True)

def rel(from_file, to_file):
    from_dir = os.path.dirname(from_file) or '.'
    r = os.path.relpath(to_file, from_dir).replace(os.sep, '/')
    if r == 'index.html':
        return './'
    if r.endswith('/index.html'):
        return r[:-len('index.html')]
    return r

UI = {
    'en': {
        'catalog': 'MathVoro Games', 'back': 'Back to all games', 'score': 'Score', 'best': 'Best',
        'level': 'Level', 'restart': 'Play again', 'sound': 'Sound', 'muted': 'Muted',
        'easy': 'Rookie', 'medium': 'Pro', 'hard': 'Master', 'how': 'How to Play',
        'tips': 'Strategy Tips', 'similar': 'Related Games', 'time': 'Time',
        'newBest': 'New best score!', 'play': 'Start playing', 'difficulty': 'Difficulty',
        'tile': 'Tile', 'moves': 'Moves', 'goal': 'Goal', 'solveFast': 'Solve fast',
        'round': 'Round', 'correct': 'Correct', 'target': 'Target', 'mergeScore': 'Merge score',
        'challenge': 'Challenge', 'choose': 'Choose the missing number', 'solution': 'Solution',
        'matches': 'Matches', 'attempts': 'Attempts', 'hiddenCard': 'Hidden card',
        'next': 'Next', 'win': 'Well played!', 'timeUp': 'Time is up!',
        'about': 'About Us', 'privacy': 'Privacy Policy', 'terms': 'Terms of Service', 'contact': 'Contact Us'
    },
    'es': {
        'catalog': 'Juegos MathVoro', 'back': 'Volver a todos los juegos', 'score': 'Puntos', 'best': 'Mejor',
        'level': 'Nivel', 'restart': 'Jugar de nuevo', 'sound': 'Sonido', 'muted': 'Silencio',
        'easy': 'Inicial', 'medium': 'Pro', 'hard': 'Maestro', 'how': 'Cómo jugar',
        'tips': 'Consejos de estrategia', 'similar': 'Juegos relacionados', 'time': 'Tiempo',
        'newBest': '¡Nueva mejor puntuación!', 'play': 'Empezar', 'difficulty': 'Dificultad',
        'tile': 'Ficha', 'moves': 'Movimientos', 'goal': 'Objetivo', 'solveFast': 'Resuelve rápido',
        'round': 'Ronda', 'correct': 'Correctas', 'target': 'Objetivo', 'mergeScore': 'Puntos de unión',
        'challenge': 'Reto', 'choose': 'Elige el número que falta', 'solution': 'Solución',
        'matches': 'Parejas', 'attempts': 'Intentos', 'hiddenCard': 'Carta oculta',
        'next': 'Siguiente', 'win': '¡Muy bien!', 'timeUp': '¡Se acabó el tiempo!',
        'about': 'Acerca de', 'privacy': 'Política de privacidad', 'terms': 'Términos de uso', 'contact': 'Contacto'
    }
}

GAME_TEXT = {
    'en': {
        'number-puzzle': (
            'Number Puzzle',
            'Arrange the sliding number tiles into sequential order across 100 handcrafted stages using as few moves as possible.',
            'Slide neighboring tiles until every number is back in order.'
        ),
        'math-rush': (
            'Math Rush',
            'A high-speed mental arithmetic sprint where every correct answer extends your clock and builds your score streak.',
            'Choose the correct answer quickly. Correct answers add points and bonus time.'
        ),
        'number-merge': (
            'Number Merge',
            'Combine matching numbered tiles on a compact grid to build higher values and reach each stage target before the board locks.',
            'Use arrow keys or swipes to slide and merge equal tiles toward the target number.'
        ),
        'logic-master': (
            'Logic Master',
            'Decode numerical sequences, growth patterns, and logical progressions across 100 progressively tougher brain challenges.',
            'Complete each sequence by spotting the underlying rule and selecting the next number.'
        ),
        'math-memory': (
            'Math Memory',
            'Flip cards to match arithmetic expressions with their exact results, strengthening mental math and spatial recall together.',
            'Flip two cards at a time and pair every equation with its matching answer.'
        )
    },
    'es': {
        'number-puzzle': (
            'Rompecabezas numérico',
            'Ordena las fichas numéricas deslizantes en secuencia a lo largo de 100 etapas diseñadas a mano con el menor número de movimientos.',
            'Desliza las fichas vecinas hasta recuperar el orden correcto.'
        ),
        'math-rush': (
            'Carrera matemática',
            'Una carrera de cálculo mental contra el reloj donde cada acierto suma puntos, amplía tu tiempo y potencia tu racha.',
            'Elige la respuesta correcta con rapidez. Cada acierto añade puntos y tiempo extra.'
        ),
        'number-merge': (
            'Fusión numérica',
            'Combina fichas con el mismo número en un tablero compacto para alcanzar el valor objetivo antes de quedarte sin espacio.',
            'Usa las flechas o desliza para mover y unir fichas iguales hasta lograr el objetivo.'
        ),
        'logic-master': (
            'Maestro de lógica',
            'Descifra series numéricas, patrones de crecimiento y secuencias lógicas a lo largo de 100 retos cada vez más exigentes.',
            'Completa cada serie identificando la regla oculta y eligiendo el siguiente número.'
        ),
        'math-memory': (
            'Memoria matemática',
            'Voltea cartas para emparejar expresiones aritméticas con sus resultados exactos y entrena cálculo mental y memoria visual a la vez.',
            'Voltea dos cartas por turno y une cada operación con su resultado.'
        )
    }
}

GAME_GUIDES = {
    'en': {
        'number-puzzle': {
            'steps': [
                'Choose Rookie, Pro, or Master difficulty to match your preferred board size and challenge pace.',
                'Tap or click any tile adjacent to the empty slot to slide it into the open space.',
                'Arrange the tiles in ascending order from left to right, top to bottom, leaving the blank space at the bottom-right.',
                'Clear the stage in as few moves as possible to unlock the next level and save your best record locally.'
            ],
            'tips': [
                'Solve the top row and leftmost column first, then leave them locked while you finish the smaller inner grid.',
                'To place the final two tiles of a row, position them in a temporary loop rather than pushing one straight into the corner.',
                'Look two or three slides ahead so you avoid undoing already-ordered pairs.'
            ],
            'related': ['number-merge', 'logic-master', 'math-memory']
        },
        'math-rush': {
            'steps': [
                'Select Rookie, Pro, or Master difficulty and review the active equation in the center console.',
                'Tap or click the correct answer from the choices before the countdown bar runs out.',
                'Chain consecutive correct answers to climb through the stage goal and earn extra seconds.',
                'Beat the stage target to advance through all 100 stages with your progress saved automatically.'
            ],
            'tips': [
                'Check the last digit (ones place) first on addition and multiplication problems to eliminate wrong options instantly.',
                'Round numbers to the nearest ten mentally and adjust the remainder for faster subtraction.',
                'Prioritize accuracy over blind speed — a single mistake costs valuable momentum and bonus time.'
            ],
            'related': ['math-memory', 'logic-master', 'number-merge']
        },
        'number-merge': {
            'steps': [
                'Swipe on touchscreens or press the arrow keys to shift every tile on the board in one direction.',
                'When two tiles with the same value collide, they merge into a single tile worth double the amount.',
                'Watch the stage goal tile at the top of the console and plan merges that build steadily toward it.',
                'Keep open spaces available so new tiles do not lock the board before you hit the target.'
            ],
            'tips': [
                'Anchor your highest tile in one corner and avoid swiping in the direction that pulls it away from that edge.',
                'Keep a descending chain of values along one edge so merges cascade cleanly in two or three moves.',
                'Avoid alternating up and down randomly; deliberate three-direction play prevents trapped small tiles.'
            ],
            'related': ['number-puzzle', 'math-rush', 'logic-master']
        },
        'logic-master': {
            'steps': [
                'Examine the sequence of numbers shown on the board and note how each term changes from the previous one.',
                'Test whether the pattern uses constant differences, multiplication, squares, or alternating two-step rules.',
                'Select the missing number from the options to verify your deduction and earn points.',
                'Advance through 100 escalating stages as sequences combine multiple arithmetic and logic rules.'
            ],
            'tips': [
                'Always calculate the differences between consecutive numbers first — if the first differences are not constant, check the second differences.',
                'When numbers jump rapidly, test multiplication, powers, or multiplying plus a small offset.',
                'If odd and even positions behave differently, split the sequence into two interleaved sub-series.'
            ],
            'related': ['number-puzzle', 'math-rush', 'math-memory']
        },
        'math-memory': {
            'steps': [
                'Choose your difficulty level to set the number of equation-and-answer pairs on the board.',
                'Flip any two hidden cards to reveal either a math expression or a numerical result.',
                'Match each equation with its exact answer to keep the pair face up and build your combo.',
                'Clear every pair on the board in the fewest attempts possible to advance to the next stage.'
            ],
            'tips': [
                'Solve each equation the moment you flip it so you remember the target number rather than the raw expression.',
                'Scan the board systematically row by row during your first few turns to map card positions quickly.',
                'Pair revealed answers immediately when you spot a matching equation instead of opening unfamiliar corners.'
            ],
            'related': ['math-rush', 'logic-master', 'number-puzzle']
        }
    },
    'es': {
        'number-puzzle': {
            'steps': [
                'Elige la dificultad Inicial, Pro o Maestro según el tamaño de tablero y ritmo que prefieras.',
                'Toca o haz clic en cualquier ficha contigua al espacio vacío para deslizarla.',
                'Ordena los números de menor a mayor de izquierda a derecha y de arriba abajo, dejando el hueco en la esquina inferior derecha.',
                'Completa cada etapa con el mínimo de movimientos para desbloquear la siguiente y guardar tu récord localmente.'
            ],
            'tips': [
                'Resuelve primero la fila superior y la columna izquierda para reducir el tablero a un área más pequeña.',
                'Al colocar las dos últimas fichas de una fila, muévelas en bloque girando alrededor del espacio vacío.',
                'Piensa dos o tres movimientos por adelantado para no deshacer parejas ya ordenadas.'
            ],
            'related': ['number-merge', 'logic-master', 'math-memory']
        },
        'math-rush': {
            'steps': [
                'Selecciona la dificultad Inicial, Pro o Maestro y observa la operación que aparece en la consola.',
                'Toca o haz clic en el resultado correcto antes de que se agote el cronómetro.',
                'Encadena aciertos seguidos para superar el objetivo de la etapa y ganar segundos adicionales.',
                'Supera el objetivo para avanzar por las 100 etapas con tu progreso guardado automáticamente.'
            ],
            'tips': [
                'Comprueba primero la última cifra en sumas y multiplicaciones para descartar opciones incorrectas al instante.',
                'Redondea mentalmente a la decena más cercana y ajusta la diferencia para restar más rápido.',
                'Prioriza la precisión sobre la prisa: un error rompe tu ritmo y cuesta tiempo valioso.'
            ],
            'related': ['math-memory', 'logic-master', 'number-merge']
        },
        'number-merge': {
            'steps': [
                'Desliza en pantalla táctil o usa las teclas de flecha para mover todas las fichas en una dirección.',
                'Cuando dos fichas del mismo valor chocan, se fusionan en una sola ficha con el doble de valor.',
                'Observa la ficha objetivo en la parte superior y planifica combinaciones que te acerquen a ella.',
                'Mantén casillas libres para evitar que el tablero se bloquee antes de lograr la meta.'
            ],
            'tips': [
                'Mantén tu ficha más alta en una esquina fija y evita movimientos que la saquen de ese borde.',
                'Ordena tus fichas de mayor a menor a lo largo de un lateral para provocar fusiones en cadena.',
                'Evita alternar arriba y abajo al azar; jugar con tres direcciones principales evita fichas atrapadas.'
            ],
            'related': ['number-puzzle', 'math-rush', 'logic-master']
        },
        'logic-master': {
            'steps': [
                'Analiza la secuencia numérica en pantalla y observa cómo cambia cada término respecto al anterior.',
                'Comprueba si la regla usa diferencias constantes, multiplicaciones, cuadrados o patrones alternos.',
                'Elige el número que falta entre las opciones para confirmar tu deducción y sumar puntos.',
                'Avanza por 100 etapas progresivas donde las series combinan distintas reglas lógicas y aritméticas.'
            ],
            'tips': [
                'Calcula primero la diferencia entre números consecutivos; si no es constante, analiza las diferencias de segundo nivel.',
                'Cuando los valores crecen rápido, prueba multiplicaciones, potencias o multiplicar y sumar una constante.',
                'Si las posiciones pares e impares cambian de forma distinta, separa la serie en dos subseries alternas.'
            ],
            'related': ['number-puzzle', 'math-rush', 'math-memory']
        },
        'math-memory': {
            'steps': [
                'Elige tu nivel de dificultad para definir cuántas parejas de ecuaciones y resultados hay en el tablero.',
                'Voltea dos cartas ocultas en cada turno para descubrir una operación matemática o un resultado.',
                'Empareja cada ecuación con su respuesta exacta para dejarlas visibles y mantener tu racha.',
                'Despeja todo el tablero en el menor número de intentos para desbloquear la siguiente etapa.'
            ],
            'tips': [
                'Calcula mentalmente cada operación en cuanto la voltees para recordar el resultado en lugar de la expresión completa.',
                'Explora las cartas de forma ordenada fila por fila al inicio para memorizar rápidamente cada posición.',
                'Empareja de inmediato las respuestas que ya conoces antes de abrir cartas nuevas en otra zona.'
            ],
            'related': ['math-rush', 'logic-master', 'number-puzzle']
        }
    }
}

def page(lang, slug):
    """Render an indexable, AdSense-ready game page; the engine owns all interactive stage state."""
    ui = UI[lang]
    t = PORTAL_TEXT[lang]
    name, summary, _ = GAME_TEXT[lang][slug]
    guide = GAME_GUIDES[lang][slug]
    genre = t['genre.' + slug]
    title = f'{name} — {t["stages100"]} | MathVoro'
    desc = summary
    out = page_file(lang, slug)
    home_file = f'{pfx(lang)}index.html'
    home = rel(out, home_file)
    home_url = url(home_file)
    canonical = url(out)
    catalog_url = home_url + '#games'
    alts = ''.join(
        f'<link rel="alternate" hreflang="{code}" href="{esc(url(page_file(code, slug)))}">'
        for code in LANGS
    )
    alts += f'<link rel="alternate" hreflang="x-default" href="{esc(url(page_file("en", slug)))}">'
    og_alts = ''.join(
        f'<meta property="og:locale:alternate" content="{OG_LOCALES[code]}">'
        for code in LANGS if code != lang
    )
    steps_html = ''.join(f'<li>{esc(step)}</li>' for step in guide['steps'])
    tips_html = ''.join(f'<li>{esc(tip)}</li>' for tip in guide['tips'])
    similar = ''.join(
        f'<a class="game-similar-card" href="{esc(rel(out, page_file(lang, other)))}">'
        f'<span class="game-mini-icon icon-{other}" aria-hidden="true"></span>'
        f'<strong>{esc(GAME_TEXT[lang][other][0])}</strong>'
        f'<small>{esc(t["genre." + other])} · {esc(t["stages100"])}</small></a>'
        for other in guide['related'][:3]
    )
    copy = {
        **ui,
        'game': name,
        **{key: t[key] for key in (
            'stage', 'completed', 'nextStage', 'replayStage', 'progressSaved', 'stages100', 'touch'
        )}
    }
    jsonld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': ['VideoGame', 'WebApplication'],
                '@id': canonical + '#game',
                'name': name, 'url': canonical, 'description': desc,
                'applicationCategory': 'GameApplication',
                'gamePlatform': 'Web browser', 'genre': genre,
                'operatingSystem': 'Any device with a supported web browser',
                'inLanguage': lang, 'isAccessibleForFree': True,
                'image': BASE + '/assets/og-mathvoro.png',
                'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'},
                'publisher': {'@type': 'Organization', 'name': 'MathVoro', 'url': BASE + '/'},
                'featureList': [t['stages100'], t['touch'], t['saved']],
                'browserRequirements': t['scriptNote']
            },
            {
                '@type': 'BreadcrumbList', '@id': canonical + '#breadcrumb',
                'itemListElement': [
                    {'@type': 'ListItem', 'position': 1, 'name': 'MathVoro', 'item': home_url},
                    {'@type': 'ListItem', 'position': 2, 'name': ui['catalog'], 'item': catalog_url},
                    {'@type': 'ListItem', 'position': 3, 'name': name, 'item': canonical}
                ]
            }
        ]
    }
    css = rel(out, 'style.css') + f'?v={CSS_VERSION}'
    mobile = rel(out, 'game-mobile.css') + f'?v={GAME_ASSET_VERSION}'
    engine = rel(out, 'game-engine.js') + f'?v={GAME_ASSET_VERSION}'
    icon = rel(out, 'assets/mv-mark.svg')
    apple = rel(out, 'assets/favicon-192.png')
    about_href = rel(out, f'{pfx(lang)}about.html')
    privacy_href = rel(out, f'{pfx(lang)}privacy-policy.html')
    terms_href = rel(out, f'{pfx(lang)}terms.html')
    contact_href = rel(out, f'{pfx(lang)}contact.html')
    return f'''<!doctype html>
<html lang="{lang}" dir="{DIRS[lang]}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{esc(canonical)}">{alts}
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website"><meta property="og:site_name" content="MathVoro">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{esc(canonical)}"><meta property="og:image" content="{BASE}/assets/og-mathvoro.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{esc(name)} — MathVoro">
<meta property="og:locale" content="{OG_LOCALES[lang]}">{og_alts}
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}"><meta name="twitter:image" content="{BASE}/assets/og-mathvoro.png">
<link rel="icon" href="{icon}" type="image/svg+xml"><link rel="apple-touch-icon" href="{apple}"><link rel="stylesheet" href="{css}"><link rel="stylesheet" href="{mobile}">
<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-RD1XVSEEF1"></script>
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){{window.dataLayer.push(arguments);}}
gtag('js', new Date());
gtag('config', 'G-RD1XVSEEF1', {{ send_page_view: false }});
</script>
</head>
<body class="game-page" data-game="{slug}">
<a class="mv-skip-link" href="#gameConsole">{esc(t['skip'])}</a>
<header class="game-site-header"><a class="game-brand" href="{home}"><img src="{icon}" alt="" width="38" height="38"><span><b>MathVoro</b><small>{esc(t['kicker'])}</small></span></a><a class="game-back" href="{home}#games">{esc(ui['back'])}</a></header>
<main class="game-page-main">
<nav class="game-breadcrumb" aria-label="{esc(t['breadcrumb'])}"><a href="{home}">MathVoro</a><span aria-hidden="true">/</span><a href="{home}#games">{esc(ui['catalog'])}</a><span aria-hidden="true">/</span><span aria-current="page">{esc(name)}</span></nav>
<section class="game-page-hero" aria-labelledby="gameHeading"><div><p class="portal-kicker">{esc(genre)}</p><h1 id="gameHeading">{esc(name)}</h1><p class="game-lead">{esc(summary)}</p><div class="game-hero-badges"><span>{esc(t['stages100'])}</span><span>{esc(t['touch'])}</span><span>{esc(t['saved'])}</span></div></div><div class="game-hero-emblem icon-{slug}" aria-hidden="true"></div></section>
<section class="game-console" id="gameConsole" aria-label="{esc(name)}" tabindex="-1">
<div class="game-console-top"><div class="game-console-title"><span class="game-console-dot" aria-hidden="true"></span><strong>{esc(name)}</strong></div><div class="game-console-actions"><label for="difficulty">{esc(ui['difficulty'])}<select id="difficulty"><option value="easy">{esc(ui['easy'])}</option><option value="medium">{esc(ui['medium'])}</option><option value="hard">{esc(ui['hard'])}</option></select></label><button id="gameSound" class="game-action ghost" type="button" aria-pressed="true">{esc(ui['sound'])}</button><button id="restartGame" class="game-action" type="button">{esc(ui['restart'])}</button></div></div>
<div class="game-stats"><div><span>{esc(ui['score'])}</span><strong id="gameScore">0</strong></div><div><span>{esc(ui['best'])}</span><strong id="gameBest">0</strong></div><div><span>{esc(t['stage'])}</span><strong id="gameLevel">1 / 100</strong></div><div><span>{esc(ui['time'])}</span><strong id="gameTimer">—</strong></div></div>
<div id="gameStage" class="game-stage"><p>{esc(t['loading'])}</p></div><p id="gameFeedback" class="game-feedback" role="status" aria-live="polite" aria-atomic="true"></p>
<noscript><p>{esc(t['scriptNote'])}</p></noscript></section>
<section class="game-info-grid">
<article class="game-info-card" aria-labelledby="gameHow"><p class="portal-kicker">01 / {esc(ui['how'])}</p><h2 id="gameHow">{esc(ui['how'])}</h2><ol class="game-steps-list">{steps_html}</ol><p class="game-storage-note">{esc(t['storageNote'])}</p></article>
<article class="game-info-card" aria-labelledby="gameTips"><p class="portal-kicker">02 / {esc(ui['tips'])}</p><h2 id="gameTips">{esc(ui['tips'])}</h2><ul class="game-tips-list">{tips_html}</ul></article>
<article class="game-info-card" aria-labelledby="gameSimilar"><p class="portal-kicker">03 / {esc(ui['similar'])}</p><h2 id="gameSimilar">{esc(ui['similar'])}</h2><div class="game-similar-grid">{similar}</div></article>
</section>
</main>
<footer class="game-footer"><span>© 2026 MathVoro</span><div class="footer-links"><a href="{home}#games">{esc(ui['back'])}</a><a href="{about_href}">{esc(ui['about'])}</a><a href="{privacy_href}">{esc(ui['privacy'])}</a><a href="{terms_href}">{esc(ui['terms'])}</a><a href="{contact_href}">{esc(ui['contact'])}</a></div></footer>
<script>window.GAME_COPY={json.dumps(copy, ensure_ascii=False)};</script><script src="{engine}" defer></script>
</body></html>'''


def main():
    for lang in LANGS:
        for slug in SLUGS:
            out = os.path.join(ROOT, page_file(lang, slug))
            os.makedirs(os.path.dirname(out), exist_ok=True)
            with open(out, 'w', encoding='utf-8', newline='\n') as target:
                target.write(page(lang, slug) + '\n')
    print(f'generated {len(LANGS)*len(SLUGS)} localized game pages')


if __name__ == '__main__':
    main()
