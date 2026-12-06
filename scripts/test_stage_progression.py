#!/usr/bin/env python3
"""Exercise the actual UI: solve stage one, unlock, reload and retry all games."""
import json
import re
from collections import deque
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:3000'
GAMES = ['number-puzzle', 'math-rush', 'number-merge', 'logic-master', 'math-memory']
checks = []


def saved(page, game):
    return page.evaluate('(key) => JSON.parse(localStorage.getItem(key) || "{}")', f'mathvoro_game_progress_v2_{game}')


def puzzle_path(tiles):
    begin = tuple(tiles)
    size = int(len(tiles) ** .5)
    goal = tuple(list(range(1, len(tiles))) + [0])
    queue = deque([(begin, [])])
    seen = {begin}
    while queue:
        board, path = queue.popleft()
        if board == goal:
            return path
        zero = board.index(0)
        row, col = divmod(zero, size)
        neighbors = [zero - size if row else -1, zero + size if row < size - 1 else -1, zero - 1 if col else -1, zero + 1 if col < size - 1 else -1]
        for index in neighbors:
            if index < 0:
                continue
            nxt = list(board)
            nxt[zero], nxt[index] = nxt[index], nxt[zero]
            nxt = tuple(nxt)
            if nxt not in seen:
                seen.add(nxt)
                queue.append((nxt, path + [index]))
    raise AssertionError('Unsolvable puzzle')


def swipe(page, direction):
    box = page.locator('.merge-board').bounding_box()
    x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    dx, dy = {'left':(-65,0),'right':(65,0),'up':(0,-65),'down':(0,65)}[direction]
    # Pointer events follow the board's touch path; mouse creates real captured pointer events.
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+dx,y+dy,steps=6)
    page.mouse.up()


def solve(page, game):
    if game == 'number-puzzle':
        board = page.locator('.puzzle-board > *').evaluate_all('els => els.map(e=>Number(e.textContent))')
        for index in puzzle_path(board):
            page.locator(f'.puzzle-tile[data-index="{index}"]').tap()
    elif game == 'math-rush':
        # Timer must not run before Start.
        before = page.locator('#gameTimer').inner_text()
        page.wait_for_timeout(1100)
        assert before == page.locator('#gameTimer').inner_text(), 'Rush timer ran before start'
        page.locator('[data-action="start"]').tap()
        for _ in range(15):
            if page.locator('.game-result').count():
                break
            expression = page.locator('.rush-equation').inner_text().split('=')[0].strip()
            expression = expression.replace('−','-').replace('×','*').replace('÷','/')
            assert re.fullmatch(r'[0-9+*/\-\s]+', expression)
            answer = int(eval(expression, {'__builtins__':{}}, {}))
            page.locator(f'.answer-btn[data-answer="{answer}"]').tap()
            page.wait_for_timeout(230)
    elif game == 'logic-master':
        for _ in range(10):
            if page.locator('.game-result').count():
                break
            nums = [int(n) for n in re.findall(r'-?\d+', page.locator('.logic-sequence').inner_text())]
            answer = nums[-1] + nums[-1] - nums[-2]
            page.locator(f'.answer-btn[data-answer="{answer}"]').tap()
            page.wait_for_timeout(550)
    elif game == 'math-memory':
        ids = page.locator('.memory-card[data-card-kind="equation"]').evaluate_all('els=>els.map(e=>e.dataset.card.split("-")[0])')
        for pair in ids:
            page.locator(f'.memory-card[data-card="{pair}-q"]').tap()
            page.locator(f'.memory-card[data-card="{pair}-a"]').tap()
    else:
        # Stage one target is 16. Repeated corner-oriented swipes solve this seeded board.
        for step in range(180):
            if page.locator('.game-result').count():
                break
            direction = ['left','down','left','up','left','down','right','down'][step % 8]
            page.locator('.merge-board').scroll_into_view_if_needed()
            swipe(page, direction)
            page.wait_for_timeout(15)
        assert page.locator('.game-result.is-win').count() == 1, 'Merge gestures did not reach the target'
    page.wait_for_selector('.game-result.is-win')


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage'])
        for game in GAMES:
            context = browser.new_context(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True)
            context.route('**/*', lambda r: r.continue_() if urlparse(r.request.url).hostname in {'localhost','127.0.0.1'} else r.fulfill(status=200, body=''))
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(BASE+'/en/games/'+game+'.html', wait_until='domcontentloaded')
            assert page.locator('.stage-choice').count() == 100
            assert page.locator('.stage-choice:disabled').count() == 99
            solve(page,game)
            first = saved(page,game)
            assert first['cleared'] == 1, (game,first)
            assert first['best'] > 0
            assert page.locator('.stage-choice:disabled').count() == 98
            stage_score = page.locator('#gameScore').inner_text()
            if game == 'number-merge':
                page.keyboard.press('ArrowLeft')
                assert stage_score == page.locator('#gameScore').inner_text(), 'Repeated win added points'
            page.locator('[data-action="next"]').tap()
            assert '2 / 100' in page.locator('#gameLevel').inner_text(), (game, page.locator('#gameLevel').inner_text(), errors)
            page.reload(wait_until='domcontentloaded')
            assert '2 / 100' in page.locator('#gameLevel').inner_text(), 'Did not resume stage two'
            assert saved(page,game)['cleared'] == 1
            page.select_option('#difficulty','easy')
            assert 'Practice' in page.locator('#gameLevel').inner_text()
            page.select_option('#difficulty','stages')
            assert '2 / 100' in page.locator('#gameLevel').inner_text()
            page.locator('.stage-picker > summary').tap()
            page.locator('.stage-choice[data-stage="1"]').tap()
            assert '1 / 100' in page.locator('#gameLevel').inner_text()
            assert not errors, (game, errors)
            checks.append({'game':game,'cleared':first['cleared'],'score':stage_score,'checks':'win/unlock/next/resume/practice/replay'})
            context.close()
        browser.close()
    print(json.dumps({'game_checks':checks,'failures':0},indent=2))


if __name__ == '__main__':
    main()
