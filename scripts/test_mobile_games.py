#!/usr/bin/env python3
"""Regression tests for the reported mobile playability defects.

Network requests outside localhost are blocked; no live player data is changed.
Uses the project's running development server, not a production environment.
"""
import json
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

BASE = os.environ.get('MATHVORO_TEST_ORIGIN', 'http://127.0.0.1:3000')
LANGS = ['ar', 'en', 'es', 'fr', 'de', 'pt-BR', 'tr', 'hi', 'id', 'ja', 'ko', 'zh-CN']
GAMES = ['number-puzzle', 'math-rush', 'number-merge', 'logic-master', 'math-memory']
failures = []
checks = 0


def path_for(lang, game=None):
    folder = '' if lang == 'ar' else ('pt/' if lang == 'pt-BR' else lang + '/')
    return '/' + folder + ('games/' + game + '.html' if game else '')


def verify(page, lang, game, width):
    global checks
    checks += 1
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE + path_for(lang, game), wait_until='domcontentloaded')
    page.wait_for_timeout(70)
    overflow = page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
    label = f'{lang}/{game or "home"}@{width}'
    if overflow > 2:
        offenders = page.evaluate('''() => [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 2).slice(0,8).map(e => ({tag:e.tagName,cls:e.className,width:e.getBoundingClientRect().width}))''')
        failures.append(f'{label}: overflow {overflow}px; {offenders}')
    if page.locator('h1').count() != 1:
        failures.append(f'{label}: expected one H1')
    if game:
        if not page.locator('#gameStage').inner_text().strip():
            failures.append(f'{label}: empty game stage')
        if not page.locator('#restartGame').is_visible():
            failures.append(f'{label}: replay control missing')
        if page.locator('link[href*="game-mobile.css"]').count() != 1:
            failures.append(f'{label}: mobile CSS not linked')
        # Touch targets inside the playing surface must be usable without precision tapping.
        targets = page.locator('#gameStage button').evaluate_all('els => els.filter(e=>!e.disabled).map(e => ({text:e.textContent,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}))')
        small = [t for t in targets if t['w'] < 43 or t['h'] < 43]
        if small:
            failures.append(f'{label}: small game touch targets {small[:4]}')
        page.locator('#restartGame').click()
        page.locator('#restartGame').click()
        page.wait_for_timeout(80)
    else:
        if page.locator('#compete, .mv-compete-grid').count():
            failures.append(f'{label}: pictured competition section still exists')
        if page.locator('.mv-game-card').count() != 5:
            failures.append(f'{label}: catalog does not contain five games')
    if errors:
        failures.append(f'{label}: JS errors {errors[:3]}')
    page.close()


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox', '--disable-dev-shm-usage'])
        context = browser.new_context(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True)
        context.route('**/*', lambda r: r.continue_() if urlparse(r.request.url).hostname in {'localhost', '127.0.0.1'} else r.fulfill(status=200, body='', content_type='text/plain'))
        for lang in LANGS:
            verify(context.new_page(), lang, None, 390)
            for game in GAMES:
                verify(context.new_page(), lang, game, 390)
        for width in [320, 375, 768, 1440]:
            for lang in ['ar', 'en']:
                for game in [None] + GAMES:
                    page = context.new_page()
                    page.set_viewport_size({'width':width,'height':900})
                    verify(page, lang, game, width)
        browser.close()
    result = {'page_checks': checks, 'failures': failures}
    print(json.dumps(result, ensure_ascii=False, indent=2))
    if failures:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
