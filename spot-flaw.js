(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const STORAGE_KEY = 'mathvoro_spot_flaw_stats_v1';
  const MAX_ATTEMPTS = 3;
  const operators = ['+', '-', '*', '/'];
  const displayedOperator = (token) => ({ '*': '×', '/': '÷' }[token] || token);
  const locale = () => window.mathvoroLanguage || document.documentElement.lang || 'ar';
  const t = (source) => window.mathvoroTranslate ? window.mathvoroTranslate(source, locale()) : source;
  const state = { active: false, puzzle: null, selectedIndex: null, selectedReplacement: null, attempts: 0, done: false, won: false, feedbackKey: '', xp: 0, levelUp: 0 };

  function readStats() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
      return {
        rounds: Math.max(0, Number(saved.rounds) || 0),
        wins: Math.max(0, Number(saved.wins) || 0),
        streak: Math.max(0, Number(saved.streak) || 0),
        bestStreak: Math.max(0, Number(saved.bestStreak) || 0)
      };
    } catch {
      return { rounds: 0, wins: 0, streak: 0, bestStreak: 0 };
    }
  }

  function writeStats(stats) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stats)); }
    catch (error) { console.warn('Spot the Flaw stats save failed', error); }
  }

  function tokens(expression) {
    const compact = String(expression).replace(/\s+/g, '');
    const parsed = compact.match(/\d+|[()+\-*/=]/g) || [];
    return parsed.join('') === compact ? parsed : [];
  }

  function applyOperator(left, operator, right) {
    if (!Number.isSafeInteger(left) || !Number.isSafeInteger(right)) return null;
    let result;
    if (operator === '+') result = left + right;
    else if (operator === '-') result = left - right;
    else if (operator === '*') result = left * right;
    else if (operator === '/') {
      if (right === 0 || left % right !== 0) return null;
      result = left / right;
    } else return null;
    return Number.isSafeInteger(result) ? result : null;
  }

  function evaluate(expression) {
    const input = tokens(expression);
    let position = 0;
    let invalid = false;

    function primary() {
      const token = input[position++];
      if (/^\d+$/.test(token || '')) return Number(token);
      if (token === '(') {
        const result = sum();
        if (input[position++] !== ')') invalid = true;
        return result;
      }
      invalid = true;
      return 0;
    }

    function product() {
      let value = primary();
      while (input[position] === '*' || input[position] === '/') {
        const operator = input[position++];
        const right = primary();
        const result = applyOperator(value, operator, right);
        if (result === null) invalid = true;
        else value = result;
      }
      return value;
    }

    function sum() {
      let value = product();
      while (input[position] === '+' || input[position] === '-') {
        const operator = input[position++];
        const right = product();
        const result = applyOperator(value, operator, right);
        if (result === null) invalid = true;
        else value = result;
      }
      return value;
    }

    const value = sum();
    if (invalid || position !== input.length || !Number.isSafeInteger(value)) return null;
    return value;
  }

  function evaluateLeftToRight(expression) {
    const input = tokens(expression);
    if (!input.length || input.some((token) => token === '(' || token === ')')) return null;
    let value = Number(input[0]);
    if (!Number.isSafeInteger(value)) return null;
    for (let index = 1; index < input.length; index += 2) {
      const result = applyOperator(value, input[index], Number(input[index + 1]));
      if (result === null) return null;
      value = result;
    }
    return value;
  }

  function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function choose(items) { return items[Math.floor(Math.random() * items.length)]; }
  function shuffle(items) {
    const result = items.slice();
    for (let index = result.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
  }

  function makeBaseEquation(level) {
    const maxNumber = level >= 8 ? 24 : level >= 4 ? 12 : 9;
    for (let attempt = 0; attempt < 300; attempt++) {
      const count = level >= 8 ? choose([3, 3, 4]) : level >= 4 ? choose([2, 3, 3]) : 2;
      const values = Array.from({ length: count }, () => randomInt(1, maxNumber));
      const ops = Array.from({ length: count - 1 }, () => choose(operators));
      const useParentheses = level >= 8 && count >= 3 && Math.random() < 0.38;
      let expression;
      if (useParentheses) {
        expression = `(${values[0]}${ops[0]}${values[1]})`;
        for (let index = 2; index < count; index++) expression += ops[index - 1] + values[index];
      } else {
        expression = String(values[0]);
        for (let index = 1; index < count; index++) expression += ops[index - 1] + values[index];
      }
      const answer = evaluate(expression);
      if (answer !== null && answer >= 0 && answer <= 9999) return { expression, answer };
    }
    if (level >= 8) return { expression: '(12+8)/4*6', answer: 30 };
    if (level >= 4) return { expression: '3+4*2', answer: 11 };
    return { expression: '8+4', answer: 12 };
  }

  function correctEquationTokens(expression, answer) { return tokens(`${expression}=${answer}`); }
  function equationIsCorrect(expression, answer) { return evaluate(expression) === Number(answer); }

  function puzzleFrom(correctTokens, shownTokens, type, index, explanationKey, correctValue) {
    return {
      equation: shownTokens.join(''),
      errorType: type,
      errorIndex: index,
      correctValue: correctValue == null ? null : String(correctValue),
      correctTokens: correctTokens.slice(),
      shownTokens: shownTokens.slice(),
      correctEquation: correctTokens.join(''),
      explanationKey
    };
  }

  function makeNoError(level) {
    const base = makeBaseEquation(level);
    const correct = correctEquationTokens(base.expression, base.answer);
    return puzzleFrom(correct, correct, 'none', null, 'الطرفان متساويان بعد تطبيق ترتيب العمليات.', null);
  }

  function makePrecedenceError(level) {
    for (let attempt = 0; attempt < 250; attempt++) {
      const maxNumber = level >= 8 ? 20 : 12;
      const values = Array.from({ length: 3 }, () => randomInt(2, maxNumber));
      const ops = Array.from({ length: 2 }, () => choose(operators));
      if (ops[0] === ops[1] || ops[0] === '+' && ops[1] === '+' || ops[0] === '-' && ops[1] === '-') continue;
      const expression = `${values[0]}${ops[0]}${values[1]}${ops[1]}${values[2]}`;
      const standardAnswer = evaluate(expression);
      const leftToRightAnswer = evaluateLeftToRight(expression);
      if (standardAnswer === null || leftToRightAnswer === null || standardAnswer === leftToRightAnswer || standardAnswer < 0 || leftToRightAnswer < 0) continue;
      const correct = correctEquationTokens(expression, standardAnswer);
      const shown = correctEquationTokens(expression, leftToRightAnswer);
      const answerIndex = shown.length - 1;
      return puzzleFrom(correct, shown, 'precedence', answerIndex, 'يجب تنفيذ الضرب والقسمة قبل الجمع والطرح.', standardAnswer);
    }
    const correct = correctEquationTokens('3+4*2', 11);
    const shown = correctEquationTokens('3+4*2', 14);
    return puzzleFrom(correct, shown, 'precedence', shown.length - 1, 'يجب تنفيذ الضرب والقسمة قبل الجمع والطرح.', 11);
  }

  function chooseErrorType(level) {
    const roll = Math.random();
    if (level <= 3) {
      if (roll < 0.08) return 'none';
      if (roll < 0.16) return 'precedence';
      return roll < 0.57 ? 'operation' : 'number';
    }
    if (level <= 7) {
      if (roll < 0.18) return 'none';
      if (roll < 0.53) return 'precedence';
      return roll < 0.77 ? 'operation' : 'number';
    }
    if (roll < 0.22) return 'none';
    if (roll < 0.57) return 'precedence';
    return roll < 0.80 ? 'operation' : 'number';
  }

  function generatePuzzle(level) {
    const type = chooseErrorType(level);
    if (type === 'none') return makeNoError(level);
    if (type === 'precedence') return makePrecedenceError(level);

    for (let attempt = 0; attempt < 300; attempt++) {
      const base = makeBaseEquation(level);
      const correct = correctEquationTokens(base.expression, base.answer);
      const eligible = [];
      if (type === 'operation') {
        correct.forEach((token, index) => { if (operators.includes(token)) eligible.push(index); });
      } else {
        correct.forEach((token, index) => { if (/^\d+$/.test(token)) eligible.push(index); });
      }
      for (const index of shuffle(eligible)) {
        const current = correct[index];
        const candidates = type === 'operation'
          ? shuffle(operators.filter((operator) => operator !== current))
          : shuffle([...new Set([String(Math.max(0, Number(current) - 2)), String(Number(current) + 1), String(Number(current) + 2), String(Number(current) + 3)])].filter((value) => value !== current));
        for (const replacement of candidates) {
          const shown = correct.slice();
          shown[index] = replacement;
          const leftSide = shown.slice(0, shown.indexOf('=' )).join('');
          const rightSide = shown.slice(shown.indexOf('=') + 1).join('');
          const shownValue = evaluate(leftSide);
          if (shownValue !== null && shownValue !== Number(rightSide)) {
            const explanation = type === 'operation' ? 'رمز العملية المحدد هو سبب عدم تساوي الطرفين.' : 'هذا العدد أو الناتج لا يحقق المساواة.';
            return puzzleFrom(correct, shown, type, index, explanation, current);
          }
        }
      }
    }
    const correct = correctEquationTokens('8+4', 12);
    const shown = correct.slice();
    shown[shown.length - 1] = '13';
    return puzzleFrom(correct, shown, 'number', shown.length - 1, 'هذا العدد أو الناتج لا يحقق المساواة.', 12);
  }

  function statsRender() {
    const stats = readStats();
    $('#spotFlawRounds').textContent = stats.rounds.toLocaleString(locale());
    $('#spotFlawWins').textContent = stats.wins.toLocaleString(locale());
    $('#spotFlawBestStreak').textContent = stats.bestStreak.toLocaleString(locale());
  }

  function renderEquation() {
    const root = $('#spotFlawEquation');
    root.replaceChildren();
    if (!state.puzzle) return;
    state.puzzle.shownTokens.forEach((token, index) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'spot-flaw-token';
      if (operators.includes(token)) tile.classList.add('operator');
      if (token === '(' || token === ')') tile.classList.add('bracket');
      tile.textContent = displayedOperator(token);
      tile.dataset.index = String(index);
      tile.disabled = state.done || token === '=' || token === '(' || token === ')';
      tile.setAttribute('aria-pressed', String(state.selectedIndex === index));
      tile.setAttribute('aria-label', `${t('اختر خانة في المعادلة.')} ${displayedOperator(token)}`);
      tile.addEventListener('click', () => {
        if (state.done) return;
        state.selectedIndex = index;
        state.selectedReplacement = null;
        state.feedbackKey = '';
        render();
      });
      root.append(tile);
    });
  }

  function choiceValues() {
    if (state.selectedIndex == null || !state.puzzle) return [];
    const expected = state.puzzle.correctTokens[state.selectedIndex];
    const shown = state.puzzle.shownTokens[state.selectedIndex];
    if (operators.includes(expected)) return shuffle([expected, shown, ...operators.filter((item) => item !== expected && item !== shown)]).slice(0, 4);
    const base = Number(expected);
    const nearby = [String(Math.max(0, base - 1)), String(base + 1), String(base + 2), String(base + 3)];
    const distractors = shuffle([...new Set([shown, ...nearby].filter((value) => value !== expected))]).slice(0, 4);
    return shuffle([expected, ...distractors]);
  }

  function renderChoices() {
    const wrapper = $('#spotFlawChoiceWrap');
    const root = $('#spotFlawChoices');
    root.replaceChildren();
    const visible = state.selectedIndex != null && !state.done;
    wrapper.hidden = !visible;
    if (!visible) return;
    choiceValues().forEach((value) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'spot-flaw-choice';
      button.textContent = displayedOperator(value);
      button.dataset.value = value;
      button.setAttribute('aria-pressed', String(state.selectedReplacement === value));
      if (state.selectedReplacement === value) button.classList.add('selected');
      button.addEventListener('click', () => {
        state.selectedReplacement = value;
        state.feedbackKey = '';
        render();
      });
      root.append(button);
    });
  }

  function feedbackText() {
    if (!state.done) return state.feedbackKey ? t(state.feedbackKey) : '';
    const result = state.won
      ? state.puzzle.errorType === 'none' ? t('لا يوجد خطأ، إجابتك صحيحة.') : t('أحسنت! اكتشفت الخطأ.')
      : t('انتهت المحاولات.');
    const reward = `+${state.xp} XP`;
    const level = state.levelUp ? ` · ${t('وصلت إلى المستوى')} ${state.levelUp}` : '';
    return `${result} · ${reward}${level}`;
  }

  function render() {
    const level = window.mathVoroCurrentLevel ? window.mathVoroCurrentLevel() : 1;
    $('#spotFlawLabel').textContent = t('أوجد الخطأ');
    $('#spotFlawTitle').textContent = t('أوجد الخطأ');
    $('#spotFlawDescription').textContent = t('افحص المعادلة وحدد موضع الخطأ.');
    $('#spotFlawLevel').textContent = `LVL ${level}`;
    $('#spotFlawRoundsLabel').textContent = t('الجولات');
    $('#spotFlawWinsLabel').textContent = t('الانتصارات');
    $('#spotFlawBestStreakLabel').textContent = t('أفضل سلسلة');
    $('#spotFlawAttempts').textContent = `${t('المحاولات المتبقية')}: ${Math.max(0, MAX_ATTEMPTS - state.attempts)}`;
    $('#spotFlawNoError').textContent = t('المعادلة صحيحة');
    $('#spotFlawSubmit').textContent = t('تحقق من الإجابة');
    $('#spotFlawNewRound').textContent = t('جولة جديدة');
    $('#spotFlawChoiceInstruction').textContent = t('اختر التصحيح.');
    $('#spotFlawNoError').disabled = state.done;
    $('#spotFlawSubmit').disabled = state.done || state.selectedIndex == null || state.selectedReplacement == null;
    $('#spotFlawNewRound').hidden = !state.done;
    $('#spotFlawInstruction').textContent = state.selectedIndex == null ? t('اختر الرمز أو العدد المشتبه فيه.') : t('اختر التصحيح.');
    $('#spotFlawFeedback').textContent = feedbackText();
    const solution = $('#spotFlawSolution');
    solution.hidden = !state.done;
    if (state.done && state.puzzle) {
      $('#spotFlawSolutionLabel').textContent = t('الحل الصحيح:');
      $('#spotFlawCorrectEquation').textContent = state.puzzle.correctEquation.replaceAll('*', '×').replaceAll('/', '÷');
      $('#spotFlawExplanationLabel').textContent = t('الشرح:');
      $('#spotFlawExplanation').textContent = t(state.puzzle.explanationKey);
    }
    renderEquation();
    renderChoices();
    statsRender();
  }

  function completeRound(won) {
    if (state.done) return;
    state.done = true;
    state.won = won;
    const award = won ? [35, 25, 15][Math.min(state.attempts - 1, 2)] : 5;
    const before = window.mathVoroCurrentLevel ? window.mathVoroCurrentLevel() : 1;
    if (window.mathVoroAwardXP) window.mathVoroAwardXP(award);
    const after = window.mathVoroCurrentLevel ? window.mathVoroCurrentLevel() : before;
    state.xp = award;
    state.levelUp = after > before ? after : 0;
    const stats = readStats();
    stats.rounds += 1;
    if (won) {
      stats.wins += 1;
      stats.streak += 1;
      stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
    } else stats.streak = 0;
    writeStats(stats);
    render();
  }

  function submit(noError = false) {
    if (state.done || !state.puzzle) return;
    if (noError) {
      state.attempts += 1;
      if (state.puzzle.errorType === 'none') {
        completeRound(true);
        return;
      }
      state.feedbackKey = 'هناك خطأ في المعادلة؛ افحص الرموز والأعداد.';
    } else {
      if (state.selectedIndex == null) {
        state.feedbackKey = 'اختر خانة في المعادلة.';
        render();
        return;
      }
      if (state.selectedReplacement == null) {
        state.feedbackKey = 'اختر بديلًا للخانة المحددة.';
        render();
        return;
      }
      state.attempts += 1;
      const correct = state.puzzle.errorType !== 'none' && state.selectedIndex === state.puzzle.errorIndex && state.selectedReplacement === state.puzzle.correctValue;
      if (correct) {
        completeRound(true);
        return;
      }
      if (state.puzzle.errorType === 'none') state.feedbackKey = 'الإجابة غير مكتملة.';
      else if (state.selectedIndex !== state.puzzle.errorIndex) state.feedbackKey = 'هذا الموضع ليس الخطأ. ابحث عن موضع آخر.';
      else state.feedbackKey = 'هذا البديل لا يصحح المعادلة. حاول مرة أخرى.';
    }
    if (state.attempts >= MAX_ATTEMPTS) completeRound(false);
    else render();
  }

  function newRound() {
    const level = window.mathVoroCurrentLevel ? window.mathVoroCurrentLevel() : 1;
    state.puzzle = generatePuzzle(level);
    state.selectedIndex = null;
    state.selectedReplacement = null;
    state.attempts = 0;
    state.done = false;
    state.won = false;
    state.feedbackKey = '';
    state.xp = 0;
    state.levelUp = 0;
    render();
  }

  function enter() {
    if (state.active) return;
    if (!window.mathVoroAwardXP || !window.mathVoroCurrentLevel) {
      console.error('Spot the Flaw requires the existing MathVoro progression system.');
      return;
    }
    window.mathVoroStopQuickMode?.();
    state.active = true;
    document.querySelectorAll('.tab').forEach((button) => button.classList.remove('active'));
    $('#quickPlay').classList.remove('active');
    $('#gameShell').classList.add('spot-flaw-active');
    $('#spotFlawMode').classList.add('active');
    $('#spotFlawMode').setAttribute('aria-pressed', 'true');
    newRound();
  }

  function exit() {
    state.active = false;
    $('#gameShell').classList.remove('spot-flaw-active');
    $('#spotFlawMode').classList.remove('active');
    $('#spotFlawMode').setAttribute('aria-pressed', 'false');
  }

  function refreshLocalizedUI() {
    if (state.puzzle) render();
    else {
      $('#spotFlawLabel').textContent = t('أوجد الخطأ');
      $('#spotFlawTitle').textContent = t('أوجد الخطأ');
      $('#spotFlawDescription').textContent = t('افحص المعادلة وحدد موضع الخطأ.');
      $('#spotFlawNoError').textContent = t('المعادلة صحيحة');
      $('#spotFlawSubmit').textContent = t('تحقق من الإجابة');
      $('#spotFlawNewRound').textContent = t('جولة جديدة');
      statsRender();
    }
  }

  $('#spotFlawMode').addEventListener('click', enter);
  $('#spotFlawNoError').addEventListener('click', () => submit(true));
  $('#spotFlawSubmit').addEventListener('click', () => submit(false));
  $('#spotFlawNewRound').addEventListener('click', newRound);
  window.mathVoroExitSpotFlaw = exit;
  window.mathVoroRefreshSpotFlaw = refreshLocalizedUI;
  if (typeof window.mathvoroRefreshLocalizedUI === 'function') {
    const refreshExistingUI = window.mathvoroRefreshLocalizedUI;
    window.mathvoroRefreshLocalizedUI = function () {
      refreshExistingUI();
      refreshLocalizedUI();
    };
  }
  refreshLocalizedUI();
})();
