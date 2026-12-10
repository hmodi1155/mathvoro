(() => {
  'use strict';

  const LANG = (document.documentElement.lang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  const STORAGE_KEY = 'mv_equation_alchemy_v1';
  const TOTAL_CHAPTERS = 30;

  const I18N = {
    en: {
      soundOn: 'Sound: On',
      soundOff: 'Sound: Off',
      chapter: 'Chapter',
      endless: 'Endless Brew',
      pickFirst: 'Tap a number rune, choose +, −, ×, or ÷, then tap a second rune to fuse them.',
      pickOp: (v) => `Selected ${v} — now pick an operator (+, −, ×, ÷).`,
      pickSecond: (v, op) => `${v} ${op} ? — tap another rune to fuse!`,
      invalidDiv: 'Division must produce a whole number! Try another pair or operator.',
      invalidSub: 'Result cannot be negative — select the larger number first.',
      stuckMsg: 'Out of combinations? Tap Undo or Reset to try a new alchemy path!',
      hintPrefix: 'Alchemy Hint: Try',
      winEyebrow: 'ELIXIR FORGED!',
      winTitle: 'Formula Complete!',
      winCopy: 'Exact target forged with pure arithmetic alchemy.',
      nextChap: 'Next Chapter →',
      nextEndless: 'Next Elixir →',
      replay: 'Replay',
    },
    es: {
      soundOn: 'Sonido: Sí',
      soundOff: 'Sonido: No',
      chapter: 'Capítulo',
      endless: 'Alquimia Infinita',
      pickFirst: 'Toca una runa numérica, elige +, −, × o ÷, y toca una segunda runa para fusionarlas.',
      pickOp: (v) => `Elegiste ${v} — ahora elige una operación (+, −, ×, ÷).`,
      pickSecond: (v, op) => `${v} ${op} ? — ¡toca otra runa para fusionar!`,
      invalidDiv: '¡La división debe dar un número entero exacto! Prueba otra combinación.',
      invalidSub: 'El resultado no puede ser negativo — elige primero el número mayor.',
      stuckMsg: '¿Sin salida? Pulsa Deshacer o Reiniciar para probar otro camino.',
      hintPrefix: 'Pista alquímica: Prueba',
      winEyebrow: '¡ELIXIR FORJADO!',
      winTitle: '¡Fórmula completada!',
      winCopy: 'Objetivo exacto alcanzado con pura alquimia aritmética.',
      nextChap: 'Siguiente capítulo →',
      nextEndless: 'Siguiente elixir →',
      replay: 'Repetir',
    },
  }[LANG];

  const SFX = (() => {
    let ctx = null;
    const ensure = () => {
      if (state.muted) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    };
    const tone = (freq, dur, type = 'sine', gainVal = 0.08, delay = 0) => {
      const c = ensure();
      if (!c) return;
      const now = c.currentTime + delay;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(gainVal, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    };
    return {
      select: () => tone(480, 0.07, 'sine', 0.06),
      op: () => tone(587.33, 0.08, 'triangle', 0.06),
      fuse: () => { tone(523.25, 0.12, 'triangle', 0.08); tone(783.99, 0.18, 'sine', 0.08, 0.055); },
      err: () => tone(190, 0.14, 'sawtooth', 0.05),
      hint: () => { tone(659.25, 0.1, 'sine', 0.06); tone(987.77, 0.16, 'triangle', 0.06, 0.06); },
      win: () => [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.24, 'triangle', 0.08, i * 0.075)),
    };
  })();

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Generate a 100% guaranteed-solvable puzzle + step-by-step recipe
  function generatePuzzle(runeCount, maxBase, minTarget, maxTarget, seed) {
    const rng = mulberry32(seed);
    for (let attempt = 0; attempt < 250; attempt++) {
      const startNums = Array.from({ length: runeCount }, () => 1 + Math.floor(rng() * maxBase));
      const pool = startNums.slice();
      const recipe = [];
      let valid = true;
      const stepsToDo = runeCount - 1;

      for (let s = 0; s < stepsToDo; s++) {
        const i = Math.floor(rng() * pool.length);
        let j = Math.floor(rng() * pool.length);
        if (j === i) j = (i + 1) % pool.length;
        let a = pool[i];
        let b = pool[j];
        if (a < b) { const tmp = a; a = b; b = tmp; }

        const ops = ['+', '−', '×'];
        if (b > 1 && a % b === 0) ops.push('÷');
        const op = ops[Math.floor(rng() * ops.length)];
        let res;
        if (op === '+') res = a + b;
        else if (op === '−') res = a - b;
        else if (op === '×') res = a * b;
        else res = a / b;

        if (res <= 0 || res > maxTarget * 2.5) { valid = false; break; }
        recipe.push({ a, op, b, res });
        const hi = Math.max(i, j);
        const lo = Math.min(i, j);
        pool.splice(hi, 1);
        pool.splice(lo, 1);
        pool.push(res);
      }

      if (valid && pool.length === 1) {
        const target = pool[0];
        if (target >= minTarget && target <= maxTarget && !startNums.includes(target)) {
          return { startNums, target, recipe, seed };
        }
      }
    }
    // Safe fallback
    return {
      startNums: [3, 4, 6, 2],
      target: 24,
      recipe: [{ a: 6, op: '×', b: 4, res: 24 }],
      seed,
    };
  }

  function chapterSpec(ch) {
    if (ch <= 10) return { runes: 4, maxBase: 9, minT: 15, maxT: 48 };
    if (ch <= 20) return { runes: 5, maxBase: 12, minT: 30, maxT: 110 };
    return { runes: 6, maxBase: 14, minT: 55, maxT: 220 };
  }

  const defaultState = () => ({
    mode: 'chapters', // 'chapters' | 'endless'
    currentChapter: 1,
    unlockedChapter: 1,
    stars: {},
    endlessDiff: 4, // 4 | 5 | 6
    streak: 0,
    bestStreak: 0,
    totalBrewed: 0,
    muted: false,
    activeRun: null,
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return Object.assign(defaultState(), JSON.parse(raw));
    } catch {
      return defaultState();
    }
  }

  let state = loadState();
  let puzzle = null;
  let runes = []; // [{ id, val, fresh }]
  let nextRuneId = 1;
  let stepsLog = []; // [{ text, prevRunes }]
  let selectedRuneIdx = -1;
  let selectedOp = null;
  let hintsUsed = 0;
  let solved = false;

  const $ = (id) => document.getElementById(id);

  function saveState() {
    try {
      state.activeRun = puzzle && !solved ? {
        mode: state.mode,
        chapter: state.currentChapter,
        endlessDiff: state.endlessDiff,
        seed: puzzle.seed,
        runes: runes.map((r) => r.val),
        stepsLog: stepsLog.map((s) => ({ text: s.text, prevRunes: s.prevRunes })),
        hintsUsed,
      } : null;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }

  function totalStars() {
    return Object.values(state.stars).reduce((a, b) => a + Number(b || 0), 0);
  }

  function updateHUD() {
    $('hud-brewed').textContent = String(state.totalBrewed);
    $('hud-stars').textContent = `${totalStars()}/${TOTAL_CHAPTERS * 3}`;
    $('hud-streak').textContent = String(state.streak);
    $('hud-best').textContent = String(state.bestStreak);
    $('hud-chapters-pill').textContent = `${Object.keys(state.stars).length}/${TOTAL_CHAPTERS}`;
    $('btn-mute').textContent = state.muted ? I18N.soundOff : I18N.soundOn;
    $('btn-mute').setAttribute('aria-pressed', String(state.muted));

    const isEndless = state.mode === 'endless';
    $('tab-chapters').classList.toggle('is-active', !isEndless);
    $('tab-endless').classList.toggle('is-active', isEndless);
    $('diff-bar').hidden = !isEndless;

    $('chapter-label').textContent = isEndless
      ? `${I18N.endless} · ${state.endlessDiff} Runes`
      : `${I18N.chapter} ${state.currentChapter} / ${TOTAL_CHAPTERS}`;
    $('target-value').textContent = String(puzzle.target);

    $('btn-undo').disabled = stepsLog.length === 0 || solved;

    document.querySelectorAll('[data-diff]').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.diff) === state.endlessDiff);
    });
  }

  function setMessage(msg) {
    $('status-msg').textContent = msg;
  }

  function renderRunes() {
    const wrap = $('ea-runes');
    wrap.innerHTML = '';
    runes.forEach((r, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ea-rune' + (idx === selectedRuneIdx ? ' is-selected' : '') + (r.fresh ? ' is-fused' : '');
      btn.textContent = String(r.val);
      btn.addEventListener('click', () => handleRuneClick(idx));
      wrap.appendChild(btn);
      r.fresh = false;
    });

    document.querySelectorAll('.ea-op').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.op === selectedOp);
    });

    const logEl = $('ea-log');
    logEl.innerHTML = '';
    stepsLog.forEach((s) => {
      const chip = document.createElement('span');
      chip.className = 'ea-step-chip';
      chip.textContent = s.text;
      logEl.appendChild(chip);
    });
  }

  function handleRuneClick(idx) {
    if (solved) return;
    if (selectedRuneIdx === -1) {
      selectedRuneIdx = idx;
      SFX.select();
      setMessage(I18N.pickOp(runes[idx].val));
      renderRunes();
      return;
    }
    if (selectedRuneIdx === idx) {
      selectedRuneIdx = -1;
      selectedOp = null;
      setMessage(I18N.pickFirst);
      renderRunes();
      return;
    }
    if (!selectedOp) {
      selectedRuneIdx = idx;
      SFX.select();
      setMessage(I18N.pickOp(runes[idx].val));
      renderRunes();
      return;
    }

    // Perform fusion!
    const a = runes[selectedRuneIdx].val;
    const b = runes[idx].val;
    const op = selectedOp;
    let res = null;
    if (op === '+') res = a + b;
    else if (op === '−') {
      if (a - b < 0) {
        SFX.err();
        setMessage(I18N.invalidSub);
        return;
      }
      res = a - b;
    } else if (op === '×') res = a * b;
    else if (op === '÷') {
      if (b === 0 || a % b !== 0) {
        SFX.err();
        setMessage(I18N.invalidDiv);
        return;
      }
      res = a / b;
    }

    const prevVals = runes.map((r) => r.val);
    const stepText = `${a} ${op} ${b} = ${res}`;
    stepsLog.push({ text: stepText, prevRunes: prevVals });

    const hi = Math.max(selectedRuneIdx, idx);
    const lo = Math.min(selectedRuneIdx, idx);
    runes.splice(hi, 1);
    runes.splice(lo, 1);
    runes.push({ id: nextRuneId++, val: res, fresh: true });

    selectedRuneIdx = -1;
    selectedOp = null;

    if (res === puzzle.target) {
      handleWin();
    } else {
      SFX.fuse();
      if (runes.length === 1) setMessage(I18N.stuckMsg);
      else setMessage(I18N.pickFirst);
      renderRunes();
      updateHUD();
      saveState();
    }
  }

  function handleWin() {
    solved = true;
    SFX.win();
    const earnedStars = hintsUsed === 0 ? 3 : hintsUsed === 1 ? 2 : 1;
    state.totalBrewed += 1;

    if (state.mode === 'chapters') {
      const k = String(state.currentChapter);
      state.stars[k] = Math.max(state.stars[k] || 0, earnedStars);
      if (state.currentChapter >= state.unlockedChapter && state.currentChapter < TOTAL_CHAPTERS) {
        state.unlockedChapter = state.currentChapter + 1;
      }
    } else {
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    }

    renderRunes();
    updateHUD();
    saveState();

    $('win-eyebrow').textContent = I18N.winEyebrow;
    $('win-title').textContent = I18N.winTitle;
    $('win-stars').textContent = '★'.repeat(earnedStars) + '☆'.repeat(3 - earnedStars);
    $('win-copy').textContent = I18N.winCopy;
    $('win-formula').textContent = stepsLog.map((s) => s.text).join('  ·  ');
    $('btn-next').textContent = state.mode === 'endless'
      ? I18N.nextEndless
      : state.currentChapter < TOTAL_CHAPTERS ? I18N.nextChap : I18N.endless;
    $('overlay-win').classList.remove('hidden');
  }

  function startPuzzle({ restore = false } = {}) {
    solved = false;
    selectedRuneIdx = -1;
    selectedOp = null;
    $('overlay-win').classList.add('hidden');

    if (restore && state.activeRun && state.activeRun.seed) {
      const ar = state.activeRun;
      state.mode = ar.mode;
      if (ar.mode === 'chapters') state.currentChapter = ar.chapter;
      else state.endlessDiff = ar.endlessDiff || 4;
      const spec = ar.mode === 'chapters'
        ? chapterSpec(ar.chapter)
        : { runes: state.endlessDiff, maxBase: state.endlessDiff === 4 ? 9 : state.endlessDiff === 5 ? 12 : 14, minT: 20, maxT: state.endlessDiff === 4 ? 55 : 160 };
      puzzle = generatePuzzle(spec.runes, spec.maxBase, spec.minT, spec.maxT, ar.seed);
      runes = (ar.runes || puzzle.startNums).map((v) => ({ id: nextRuneId++, val: v, fresh: false }));
      stepsLog = ar.stepsLog || [];
      hintsUsed = ar.hintsUsed || 0;
    } else {
      let spec;
      let seed;
      if (state.mode === 'chapters') {
        spec = chapterSpec(state.currentChapter);
        seed = 202699 + state.currentChapter * 6151;
      } else {
        const n = state.endlessDiff;
        spec = { runes: n, maxBase: n === 4 ? 9 : n === 5 ? 12 : 14, minT: 20, maxT: n === 4 ? 55 : 160 };
        seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
      }
      puzzle = generatePuzzle(spec.runes, spec.maxBase, spec.minT, spec.maxT, seed);
      runes = puzzle.startNums.map((v) => ({ id: nextRuneId++, val: v, fresh: true }));
      stepsLog = [];
      hintsUsed = 0;
    }

    setMessage(I18N.pickFirst);
    renderRunes();
    updateHUD();
    saveState();
  }

  function undoStep() {
    if (!stepsLog.length || solved) return;
    const last = stepsLog.pop();
    runes = last.prevRunes.map((v) => ({ id: nextRuneId++, val: v, fresh: false }));
    selectedRuneIdx = -1;
    selectedOp = null;
    SFX.select();
    setMessage(I18N.pickFirst);
    renderRunes();
    updateHUD();
    saveState();
  }

  function resetPuzzle() {
    if (solved) return;
    runes = puzzle.startNums.map((v) => ({ id: nextRuneId++, val: v, fresh: true }));
    stepsLog = [];
    selectedRuneIdx = -1;
    selectedOp = null;
    SFX.select();
    setMessage(I18N.pickFirst);
    renderRunes();
    updateHUD();
    saveState();
  }

  function showHint() {
    if (solved || !puzzle.recipe.length) return;
    hintsUsed += 1;
    SFX.hint();
    const stepIdx = Math.min(stepsLog.length, puzzle.recipe.length - 1);
    const step = puzzle.recipe[stepIdx];
    setMessage(`${I18N.hintPrefix}: ${step.a} ${step.op} ${step.b} = ${step.res}`);
    saveState();
  }

  function renderChaptersModal() {
    const grid = $('chapters-grid');
    grid.innerHTML = '';
    for (let i = 1; i <= TOTAL_CHAPTERS; i++) {
      const unlocked = i <= state.unlockedChapter;
      const st = state.stars[String(i)] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ea-chap-btn' + (i === state.currentChapter && state.mode === 'chapters' ? ' is-current' : '') + (!unlocked ? ' is-locked' : '');
      btn.disabled = !unlocked;
      btn.innerHTML = `<strong>${i}</strong><small>${unlocked ? ('★'.repeat(st) + '☆'.repeat(3 - st)) : '🔒'}</small>`;
      btn.addEventListener('click', () => {
        state.mode = 'chapters';
        state.currentChapter = i;
        $('modal-chapters').classList.add('hidden');
        startPuzzle({ restore: false });
      });
      grid.appendChild(btn);
    }
  }

  document.querySelectorAll('.ea-op').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (solved || selectedRuneIdx === -1) return;
      selectedOp = btn.dataset.op;
      SFX.op();
      setMessage(I18N.pickSecond(runes[selectedRuneIdx].val, selectedOp));
      renderRunes();
    });
  });

  $('tab-chapters').addEventListener('click', () => {
    if (state.mode === 'chapters') return;
    state.mode = 'chapters';
    startPuzzle({ restore: false });
  });
  $('tab-endless').addEventListener('click', () => {
    if (state.mode === 'endless') return;
    state.mode = 'endless';
    startPuzzle({ restore: false });
  });
  document.querySelectorAll('[data-diff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.endlessDiff = Number(btn.dataset.diff);
      startPuzzle({ restore: false });
    });
  });

  $('btn-undo').addEventListener('click', undoStep);
  $('btn-reset').addEventListener('click', resetPuzzle);
  $('btn-hint').addEventListener('click', showHint);
  $('btn-mute').addEventListener('click', () => { state.muted = !state.muted; saveState(); updateHUD(); });
  $('btn-chapters').addEventListener('click', () => { renderChaptersModal(); $('modal-chapters').classList.remove('hidden'); });
  $('btn-next').addEventListener('click', () => {
    if (state.mode === 'chapters') {
      if (state.currentChapter < TOTAL_CHAPTERS) state.currentChapter += 1;
      else state.mode = 'endless';
    }
    startPuzzle({ restore: false });
  });
  $('btn-replay').addEventListener('click', () => startPuzzle({ restore: false }));
  document.querySelectorAll('[data-close-modal]').forEach((b) => {
    b.addEventListener('click', () => $(b.dataset.closeModal).classList.add('hidden'));
  });
  $('modal-chapters').addEventListener('click', (e) => {
    if (e.target === $('modal-chapters')) $('modal-chapters').classList.add('hidden');
  });

  startPuzzle({ restore: Boolean(state.activeRun) });
})();
