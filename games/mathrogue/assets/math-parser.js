/* MathRogue Safe Custom Math Parser (Recursive-Descent PEMDAS Engine)
 * Strictly respects PEMDAS order of operations: () -> × ÷ (left-to-right) -> + - (left-to-right).
 */
(() => {
  'use strict';

  const OP_MAP = {
    '+': '+',
    '-': '-',
    '−': '-',
    '*': '*',
    '×': '*',
    '/': '/',
    '÷': '/'
  };

  function isPrime(n) {
    if (!Number.isInteger(n) || n < 2) return false;
    if (n === 2) return true;
    if (n % 2 === 0) return false;
    const limit = Math.floor(Math.sqrt(n));
    for (let i = 3; i <= limit; i += 2) {
      if (n % i === 0) return false;
    }
    return true;
  }

  function isFibonacci(n) {
    if (!Number.isInteger(n) || n < 1) return false;
    const isSq = (x) => {
      const r = Math.floor(Math.sqrt(x));
      return r * r === x;
    };
    return isSq(5 * n * n + 4) || isSq(5 * n * n - 4);
  }

  function isPalindrome(n) {
    if (!Number.isInteger(n) || n < 11) return false;
    const s = String(n);
    return s === s.split('').reverse().join('');
  }

  function isDoubleDigit(n) {
    return Number.isInteger(n) && n >= 11 && n <= 99 && n % 11 === 0;
  }

  function tokenizeExpressionString(raw) {
    const str = String(raw || '').trim();
    if (!str) return null;
    const tokens = [];
    let i = 0;
    while (i < str.length) {
      const ch = str[i];
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      if (ch === '(' || ch === ')') {
        tokens.push({ type: 'paren', value: ch });
        i++;
        continue;
      }
      if (OP_MAP[ch]) {
        tokens.push({ type: 'op', value: OP_MAP[ch] });
        i++;
        continue;
      }
      if (/[0-9.]/.test(ch)) {
        let numStr = '';
        let dotCount = 0;
        while (i < str.length && /[0-9.]/.test(str[i])) {
          if (str[i] === '.') dotCount++;
          if (dotCount > 1) return null;
          numStr += str[i];
          i++;
        }
        if (numStr === '.') return null;
        const val = Number(numStr);
        if (!Number.isFinite(val)) return null;
        tokens.push({ type: 'num', value: val });
        continue;
      }
      return null;
    }
    return tokens;
  }

  function evaluateTokens(tokens) {
    if (!Array.isArray(tokens) || !tokens.length) {
      return { valid: false, reasonCode: 'empty', value: null };
    }

    let pos = 0;
    let divZero = false;

    function parseExpr() {
      let left = parseTerm();
      if (left === null) return null;
      while (pos < tokens.length && tokens[pos].type === 'op' && (tokens[pos].value === '+' || tokens[pos].value === '-')) {
        const op = tokens[pos++].value;
        const right = parseTerm();
        if (right === null) return null;
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parseFactor();
      if (left === null) return null;
      while (pos < tokens.length && tokens[pos].type === 'op' && (tokens[pos].value === '*' || tokens[pos].value === '/')) {
        const op = tokens[pos++].value;
        const right = parseFactor();
        if (right === null) return null;
        if (op === '/') {
          if (Math.abs(right) < 1e-12) {
            divZero = true;
            return null;
          }
          left = left / right;
        } else {
          left = left * right;
        }
      }
      return left;
    }

    function parseFactor() {
      if (pos >= tokens.length) return null;
      const tok = tokens[pos];
      if (tok.type === 'paren' && tok.value === '(') {
        pos++;
        const inner = parseExpr();
        if (inner === null || pos >= tokens.length || tokens[pos].type !== 'paren' || tokens[pos].value !== ')') {
          return null;
        }
        pos++;
        return inner;
      }
      if (tok.type === 'num') {
        pos++;
        return tok.value;
      }
      return null;
    }

    const result = parseExpr();
    if (divZero) return { valid: false, reasonCode: 'divZero', value: null };
    if (result === null || pos !== tokens.length || !Number.isFinite(result)) {
      return { valid: false, reasonCode: 'syntax', value: null };
    }
    // Snap floating-point near-integers (e.g. 6/3*2 or 0.1+0.2) cleanly
    const rounded = Math.round(result);
    const clean = Math.abs(result - rounded) < 1e-9 ? rounded : Number(result.toFixed(4));
    return { valid: true, reasonCode: null, value: clean };
  }

  function evaluateExpressionString(expr) {
    const tokens = tokenizeExpressionString(expr);
    if (!tokens) return { valid: false, reasonCode: 'syntax', value: null };
    return evaluateTokens(tokens);
  }

  function detectCombos(result, cardCount, options = {}) {
    const combos = [];
    if (options.combosMuted) return combos;
    const isInt = Number.isInteger(result);
    if (isInt && isPrime(result)) {
      combos.push({ id: 'prime', mult: 1.5 });
    }
    if (isInt && result !== 0 && result % 10 === 0) {
      combos.push({ id: 'multiple10', mult: 1.5 });
    }
    if (isInt && isPalindrome(result)) {
      combos.push({ id: 'palindrome', mult: 2 });
    }
    if (isInt && isDoubleDigit(result)) {
      combos.push({ id: 'doubleDigits', mult: 2 });
    }
    if (cardCount >= 5) {
      combos.push({ id: 'longChain', mult: 2 });
    }
    return combos;
  }

  function evaluateCards(cards, options = {}) {
    if (!Array.isArray(cards) || !cards.length) {
      return { valid: false, reasonCode: 'empty', value: null, combos: [], baseChips: 0, previewMult: 1 };
    }

    if (cards[0].type !== 'num') {
      return { valid: false, reasonCode: 'startsWithOp', value: null, combos: [], baseChips: 0, previewMult: 1 };
    }

    for (let i = 1; i < cards.length; i++) {
      if (cards[i].type === cards[i - 1].type) {
        return {
          valid: false,
          reasonCode: cards[i].type === 'num' ? 'adjacentNums' : 'adjacentOps',
          value: null,
          combos: [],
          baseChips: 0,
          previewMult: 1
        };
      }
    }

    if (cards[cards.length - 1].type !== 'num') {
      return { valid: false, reasonCode: 'endsWithOp', value: null, combos: [], baseChips: 0, previewMult: 1 };
    }

    if (options.minChain && cards.length < options.minChain) {
      return { valid: false, reasonCode: 'minChain', value: null, combos: [], baseChips: 0, previewMult: 1 };
    }

    const tokens = cards.map((c) => {
      if (c.type === 'num') return { type: 'num', value: Number(c.value) };
      return { type: 'op', value: OP_MAP[c.value] || c.value };
    });

    const evalRes = evaluateTokens(tokens);
    if (!evalRes.valid) {
      return { ...evalRes, combos: [], baseChips: 0, previewMult: 1 };
    }

    const value = evalRes.value;
    const isInt = Number.isInteger(value);
    const combos = detectCombos(value, cards.length, options);

    let baseChips = Math.round(value);
    const hasZeroDigit =
      String(Math.abs(Math.round(value))).includes('0') ||
      cards.some((c) => c.type === 'num' && String(c.value).includes('0'));
    const zeroTaxed = Boolean(options.zeroTax && hasZeroDigit);
    if (zeroTaxed) {
      baseChips = 0;
    }

    let foilBonus = 0;
    let cardMult = 1;
    cards.forEach((c) => {
      if (c.enhancement === 'foil') foilBonus += 20;
      if (c.enhancement === 'mult') cardMult *= 2;
    });

    let comboMult = 1;
    combos.forEach((cb) => {
      comboMult *= cb.mult;
    });

    return {
      valid: true,
      reasonCode: null,
      value,
      displayValue: isInt ? String(value) : String(Number(value.toFixed(2))),
      isInteger: isInt,
      zeroTaxed,
      combos,
      baseChips: baseChips + foilBonus,
      rawResultChips: baseChips,
      foilBonus,
      cardMult,
      comboMult,
      previewMult: Number((cardMult * comboMult).toFixed(2))
    };
  }

  window.MathRogueParser = {
    evaluateExpressionString,
    evaluateCards,
    detectCombos,
    isPrime,
    isFibonacci,
    isPalindrome,
    isDoubleDigit
  };
})();
