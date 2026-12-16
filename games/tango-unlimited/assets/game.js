/* MathVoro — Tango Unlimited (Sun & Moon / Binairo+ Logic Engine) */
(() => {
  'use strict';

  const IS_ES = (document.documentElement.lang || 'en').toLowerCase().startsWith('es');

  const T = IS_ES ? {
    modes: {
      daily: 'Diario 6×6',
      easy6: '6×6 Fácil',
      hard6: '6×6 Difícil',
      hard8: '8×8 Experto'
    },
    sun: 'Sol',
    moon: 'Luna',
    empty: 'Vacío',
    filledLabel: (a, b) => `${a} / ${b} casillas`,
    errTriple: 'Regla: no puede haber 3 símbolos iguales seguidos.',
    errCount: (half) => `Regla: cada fila y columna debe tener exactamente ${half} Soles y ${half} Lunas.`,
    errEq: 'Regla: el signo = exige dos símbolos iguales.',
    errDiff: 'Regla: el signo × exige dos símbolos opuestos.',
    hintFix: (r, c) => `Pista: la casilla (F${r}, C${c}) no coincide con la solución lógica.`,
    hintPair: (r, c, sym) => `Pista: evita 3 seguidos colocando ${sym} en (F${r}, C${c}).`,
    hintSplit: (r, c, sym) => `Pista: dos símbolos iguales rodean (F${r}, C${c}), así que debe ser ${sym}.`,
    hintConstraint: (r, c, sym, sign) => `Pista: el signo ${sign} obliga a colocar ${sym} en (F${r}, C${c}).`,
    hintBalance: (r, c, sym) => `Pista: la fila o columna ya completó el otro símbolo; (F${r}, C${c}) debe ser ${sym}.`,
    hintGeneral: (r, c, sym) => `Pista lógica: coloca ${sym} en (F${r}, C${c}).`,
    winTitleDaily: '¡Tango Diario Resuelto!',
    winTitleFree: '¡Tablero Resuelto!',
    winSub: (mode, time) => `${mode} completado en ${time}.`,
    copied: 'Resultado copiado al portapapeles',
    copyFail: 'No se pudo copiar el resultado',
    newPuzzle: 'Nuevo tablero generado',
    dailyDone: '¡Ya completaste el Tango Diario de hoy! Prueba otro modo ilimitado.',
    soundOn: 'Sonido activado',
    soundOff: 'Sonido silenciado',
    noTime: '—'
  } : {
    modes: {
      daily: 'Daily 6×6',
      easy6: '6×6 Easy',
      hard6: '6×6 Hard',
      hard8: '8×8 Expert'
    },
    sun: 'Sun',
    moon: 'Moon',
    empty: 'Empty',
    filledLabel: (a, b) => `${a} / ${b} cells`,
    errTriple: 'Rule: No more than 2 identical symbols in a row or column.',
    errCount: (half) => `Rule: Each row and column needs exactly ${half} Suns and ${half} Moons.`,
    errEq: 'Rule: Cells linked by = must have the same symbol.',
    errDiff: 'Rule: Cells linked by × must have opposite symbols.',
    hintFix: (r, c) => `Hint: Cell (R${r}, C${c}) conflicts with the unique solution.`,
    hintPair: (r, c, sym) => `Hint: Avoid 3 in a row by placing ${sym} at (R${r}, C${c}).`,
    hintSplit: (r, c, sym) => `Hint: Two matching neighbors sandwich (R${r}, C${c}) — it must be ${sym}.`,
    hintConstraint: (r, c, sym, sign) => `Hint: The ${sign} clue forces ${sym} at (R${r}, C${c}).`,
    hintBalance: (r, c, sym) => `Hint: That row or column already reached its limit — (R${r}, C${c}) must be ${sym}.`,
    hintGeneral: (r, c, sym) => `Logical hint: Place ${sym} at (R${r}, C${c}).`,
    winTitleDaily: 'Daily Tango Solved!',
    winTitleFree: 'Puzzle Solved!',
    winSub: (mode, time) => `${mode} cleared in ${time}.`,
    copied: 'Result copied to clipboard',
    copyFail: 'Could not copy result',
    newPuzzle: 'Fresh puzzle ready',
    dailyDone: 'Today’s Daily Tango is solved! Try unlimited 6×6 or 8×8 boards.',
    soundOn: 'Sound on',
    soundOff: 'Sound muted',
    noTime: '—'
  };

  // SVG Icons
  const SUN_SVG = `<svg class="symbol-svg" viewBox="0 0 40 40" aria-hidden="true">
    <defs><radialGradient id="sg" cx="40%" cy="35%" r="65%"><stop offset="0%" stop-color="#fef08a"/><stop offset="65%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#d97706"/></radialGradient></defs>
    <g stroke="#fbbf24" stroke-width="2.6" stroke-linecap="round">
      <line x1="20" y1="3" x2="20" y2="7.5"/><line x1="20" y1="32.5" x2="20" y2="37"/>
      <line x1="3" y1="20" x2="7.5" y2="20"/><line x1="32.5" y1="20" x2="37" y2="20"/>
      <line x1="8" y1="8" x2="11.2" y2="11.2"/><line x1="28.8" y1="28.8" x2="32" y2="32"/>
      <line x1="32" y1="8" x2="28.8" y2="11.2"/><line x1="11.2" y1="28.8" x2="8" y2="32"/>
    </g>
    <circle cx="20" cy="20" r="9.8" fill="url(#sg)"/>
  </svg>`;

  const MOON_SVG = `<svg class="symbol-svg" viewBox="0 0 40 40" aria-hidden="true">
    <defs><linearGradient id="mg" x1="10%" y1="10%" x2="90%" y2="90%"><stop offset="0%" stop-color="#bfdbfe"/><stop offset="55%" stop-color="#60a5fa"/><stop offset="100%" stop-color="#2563eb"/></linearGradient></defs>
    <path d="M25.6 7.5A13.5 13.5 0 1 0 33 28.8a11 11 0 1 1-7.4-21.3z" fill="url(#mg)"/>
  </svg>`;

  const SOUND_ON_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
  const SOUND_OFF_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;

  // Seeded PRNG (Mulberry32)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function shuffle(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function todayKey() {
    const d = new Date();
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // Generate a valid complete N×N Tango board (values 1 = Sun, 2 = Moon)
  function generateSolvedGrid(n, rng) {
    const half = n >> 1;
    const grid = new Uint8Array(n * n);
    const rowC1 = new Uint8Array(n);
    const rowC2 = new Uint8Array(n);
    const colC1 = new Uint8Array(n);
    const colC2 = new Uint8Array(n);

    function canPlace(r, c, v) {
      if (v === 1 && (rowC1[r] >= half || colC1[c] >= half)) return false;
      if (v === 2 && (rowC2[r] >= half || colC2[c] >= half)) return false;
      if (c >= 2 && grid[r * n + c - 1] === v && grid[r * n + c - 2] === v) return false;
      if (r >= 2 && grid[(r - 1) * n + c] === v && grid[(r - 2) * n + c] === v) return false;
      return true;
    }

    function solve(idx) {
      if (idx === n * n) return true;
      const r = (idx / n) | 0;
      const c = idx % n;
      const first = rng() < 0.5 ? 1 : 2;
      const order = [first, 3 - first];
      for (let i = 0; i < 2; i++) {
        const v = order[i];
        if (!canPlace(r, c, v)) continue;
        grid[idx] = v;
        if (v === 1) { rowC1[r]++; colC1[c]++; } else { rowC2[r]++; colC2[c]++; }
        if (solve(idx + 1)) return true;
        grid[idx] = 0;
        if (v === 1) { rowC1[r]--; colC1[c]--; } else { rowC2[r]--; colC2[c]--; }
      }
      return false;
    }

    solve(0);
    return grid;
  }

  // Constraint propagation + backtracking solution counter (stops at limit)
  function countSolutions(n, givens, constraints, limit = 2) {
    const half = n >> 1;
    const adj = Array.from({ length: n * n }, () => []);
    for (let i = 0; i < constraints.length; i++) {
      const ct = constraints[i];
      adj[ct.a].push({ b: ct.b, type: ct.type });
      adj[ct.b].push({ b: ct.a, type: ct.type });
    }

    const board = new Uint8Array(givens);
    let solutions = 0;

    function assign(b, idx, val) {
      if (b[idx] !== 0) return b[idx] === val;
      b[idx] = val;
      const queue = [idx];
      while (queue.length) {
        const cur = queue.pop();
        const v = b[cur];
        const opp = 3 - v;
        const r = (cur / n) | 0;
        const c = cur % n;

        // Check row & col counts and triples
        let rc1 = 0, rc2 = 0, cc1 = 0, cc2 = 0;
        for (let k = 0; k < n; k++) {
          const rv = b[r * n + k];
          if (rv === 1) rc1++; else if (rv === 2) rc2++;
          const cv = b[k * n + c];
          if (cv === 1) cc1++; else if (cv === 2) cc2++;
        }
        if (rc1 > half || rc2 > half || cc1 > half || cc2 > half) return false;

        // Horizontal triple checks
        for (let k = Math.max(0, c - 2); k <= Math.min(n - 3, c); k++) {
          const v0 = b[r * n + k], v1 = b[r * n + k + 1], v2 = b[r * n + k + 2];
          if (v0 && v0 === v1 && v1 === v2) return false;
          if (v0 && v0 === v1 && v2 === 0) { b[r * n + k + 2] = 3 - v0; queue.push(r * n + k + 2); }
          if (v1 && v1 === v2 && v0 === 0) { b[r * n + k] = 3 - v1; queue.push(r * n + k); }
          if (v0 && v0 === v2 && v1 === 0) { b[r * n + k + 1] = 3 - v0; queue.push(r * n + k + 1); }
        }
        // Vertical triple checks
        for (let k = Math.max(0, r - 2); k <= Math.min(n - 3, r); k++) {
          const v0 = b[k * n + c], v1 = b[(k + 1) * n + c], v2 = b[(k + 2) * n + c];
          if (v0 && v0 === v1 && v1 === v2) return false;
          if (v0 && v0 === v1 && v2 === 0) { b[(k + 2) * n + c] = 3 - v0; queue.push((k + 2) * n + c); }
          if (v1 && v1 === v2 && v0 === 0) { b[k * n + c] = 3 - v1; queue.push(k * n + c); }
          if (v0 && v0 === v2 && v1 === 0) { b[(k + 1) * n + c] = 3 - v0; queue.push((k + 1) * n + c); }
        }

        // Balance fill
        if (rc1 === half || rc2 === half) {
          const fill = rc1 === half ? 2 : 1;
          for (let k = 0; k < n; k++) {
            const pos = r * n + k;
            if (b[pos] === 0) { b[pos] = fill; queue.push(pos); }
          }
        }
        if (cc1 === half || cc2 === half) {
          const fill = cc1 === half ? 2 : 1;
          for (let k = 0; k < n; k++) {
            const pos = k * n + c;
            if (b[pos] === 0) { b[pos] = fill; queue.push(pos); }
          }
        }

        // Edge constraints
        const edges = adj[cur];
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i];
          const expected = e.type === '=' ? v : opp;
          if (b[e.b] === 0) {
            b[e.b] = expected;
            queue.push(e.b);
          } else if (b[e.b] !== expected) {
            return false;
          }
        }
      }
      return true;
    }

    // Initial propagation from givens
    const initBoard = new Uint8Array(n * n);
    for (let i = 0; i < n * n; i++) {
      if (board[i] !== 0) {
        if (!assign(initBoard, i, board[i])) return 0;
      }
    }

    function search(b) {
      if (solutions >= limit) return;
      // Pick best empty cell (most constrained: highest neighbor count + edge count)
      let bestIdx = -1;
      let bestScore = -1;
      for (let i = 0; i < n * n; i++) {
        if (b[i] !== 0) continue;
        const r = (i / n) | 0, c = i % n;
        let score = adj[i].length * 3;
        if (c > 0 && b[i - 1]) score++;
        if (c + 1 < n && b[i + 1]) score++;
        if (r > 0 && b[i - n]) score++;
        if (r + 1 < n && b[i + n]) score++;
        if (score > bestScore) { bestScore = score; bestIdx = i; }
      }
      if (bestIdx === -1) {
        solutions++;
        return;
      }
      for (let v = 1; v <= 2; v++) {
        const next = new Uint8Array(b);
        if (assign(next, bestIdx, v)) {
          search(next);
          if (solutions >= limit) return;
        }
      }
    }

    search(initBoard);
    return solutions;
  }

  // Generate a uniquely solvable Tango puzzle for a mode
  function generatePuzzle(mode, customSeed) {
    const is8 = mode === 'hard8';
    const n = is8 ? 8 : 6;
    const seed = customSeed !== undefined
      ? customSeed
      : (mode === 'daily' ? hashString('mathvoro-tango-' + todayKey()) : ((Date.now() ^ (Math.random() * 1e9)) >>> 0));
    const rng = mulberry32(seed);
    const solution = generateSolvedGrid(n, rng);

    // Build all possible adjacent edges
    const allEdges = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const a = r * n + c;
        if (c + 1 < n) {
          const b = a + 1;
          allEdges.push({ a, b, dir: 'h', r, c, type: solution[a] === solution[b] ? '=' : 'x' });
        }
        if (r + 1 < n) {
          const b = a + n;
          allEdges.push({ a, b, dir: 'v', r, c, type: solution[a] === solution[b] ? '=' : 'x' });
        }
      }
    }
    shuffle(allEdges, rng);

    // Pick target constraint pool (balanced = and x)
    const targetPool = is8 ? 22 : (mode === 'easy6' ? 14 : 16);
    const minGivens = is8 ? 10 : (mode === 'easy6' ? 8 : mode === 'daily' ? 6 : 4);
    const maxConstraints = is8 ? 14 : (mode === 'easy6' ? 9 : 10);

    const constraints = allEdges.slice(0, targetPool);
    const givens = new Uint8Array(solution);
    const indices = shuffle(Array.from({ length: n * n }, (_, i) => i), rng);

    // Prune givens while preserving uniqueness
    let givenCount = n * n;
    for (let i = 0; i < indices.length; i++) {
      if (givenCount <= minGivens) break;
      const idx = indices[i];
      const saved = givens[idx];
      givens[idx] = 0;
      if (countSolutions(n, givens, constraints, 2) === 1) {
        givenCount--;
      } else {
        givens[idx] = saved;
      }
    }

    // Prune excess constraints while preserving uniqueness
    const edgeOrder = shuffle(Array.from({ length: constraints.length }, (_, i) => i), rng);
    const keepMask = new Uint8Array(constraints.length).fill(1);
    let activeConstraints = constraints.length;
    for (let i = 0; i < edgeOrder.length; i++) {
      if (activeConstraints <= maxConstraints) break;
      const ei = edgeOrder[i];
      keepMask[ei] = 0;
      const subset = constraints.filter((_, k) => keepMask[k]);
      if (countSolutions(n, givens, subset, 2) === 1) {
        activeConstraints--;
      } else {
        keepMask[ei] = 1;
      }
    }

    const finalConstraints = constraints.filter((_, k) => keepMask[k]);

    // Remove any constraint where both endpoints are already given (redundant)
    const cleanConstraints = finalConstraints.filter((ct) => !(givens[ct.a] && givens[ct.b]));

    return { n, mode, seed, solution, givens, constraints: cleanConstraints };
  }

  // Audio synthesizer (Web Audio API, zero external assets)
  let audioCtx = null;
  function playTone(freq, dur = 0.06, type = 'sine', gain = 0.06) {
    if (!state.sound) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(gain, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  function playWinFanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.16, 'triangle', 0.08), i * 85);
    });
  }

  // Persistent Stats
  const STORAGE_KEY = 'mathvoro_tango_v1';
  function loadStats() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return {
        played: raw.played || 0,
        streak: raw.streak || 0,
        bestStreak: raw.bestStreak || 0,
        bestTimes: raw.bestTimes || {},
        dailySolvedDate: raw.dailySolvedDate || null,
        sound: raw.sound !== false,
        theme: raw.theme || 'dark'
      };
    } catch (_) {
      return { played: 0, streak: 0, bestStreak: 0, bestTimes: {}, dailySolvedDate: null, sound: true, theme: 'dark' };
    }
  }
  function saveStats() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        played: state.stats.played,
        streak: state.stats.streak,
        bestStreak: state.stats.bestStreak,
        bestTimes: state.stats.bestTimes,
        dailySolvedDate: state.stats.dailySolvedDate,
        sound: state.sound,
        theme: state.theme
      }));
    } catch (_) {}
  }

  // App State
  const saved = loadStats();
  const state = {
    mode: 'daily',
    puzzle: null,
    board: null,
    history: [],
    hintsUsed: 0,
    elapsed: 0,
    timerId: null,
    solved: false,
    focusedIdx: 0,
    sound: saved.sound,
    theme: saved.theme,
    stats: saved
  };

  // DOM refs
  const $ = (id) => document.getElementById(id);
  const elGrid = $('board-grid');
  const elWrap = $('board-wrap');
  const elConstraints = $('constraint-layer');
  const elTimer = $('hud-timer');
  const elStreak = $('hud-streak');
  const elModeBadge = $('hud-mode-badge');
  const elProgress = $('progress-fill');
  const elStatus = $('status-banner');
  const elCount = $('cells-count');
  const btnUndo = $('btn-undo');
  const btnReset = $('btn-reset');
  const btnHint = $('btn-hint');
  const btnNew = $('btn-new');
  const btnSound = $('btn-sound');
  const btnTheme = $('btn-theme');
  const btnStats = $('btn-stats');
  const btnHelp = $('btn-help');
  const toastEl = $('toast');

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
  }

  function updateSoundIcon() {
    btnSound.innerHTML = state.sound ? SOUND_ON_SVG : SOUND_OFF_SVG;
  }

  function stopTimer() {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
  }

  function startTimer() {
    stopTimer();
    state.timerId = setInterval(() => {
      if (!state.solved) {
        state.elapsed++;
        elTimer.textContent = formatTime(state.elapsed);
      }
    }, 1000);
  }

  function startMode(mode, forceRandom = false) {
    state.mode = mode;
    document.querySelectorAll('.mode-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === mode);
    });
    elModeBadge.textContent = T.modes[mode] || mode;

    const customSeed = (mode === 'daily' && !forceRandom)
      ? hashString('mathvoro-tango-' + todayKey())
      : undefined;
    state.puzzle = generatePuzzle(mode, customSeed);
    state.board = new Uint8Array(state.puzzle.givens);
    state.history = [];
    state.hintsUsed = 0;
    state.elapsed = 0;
    state.solved = false;
    state.focusedIdx = 0;

    elTimer.textContent = '00:00';
    elStreak.textContent = String(state.stats.streak);
    setStatus('', '');
    renderBoard();
    validateBoard(false);
    startTimer();

    if (mode === 'daily' && state.stats.dailySolvedDate === todayKey()) {
      setStatus(T.dailyDone, 'hint');
    }
  }

  function setStatus(msg, kind) {
    elStatus.textContent = msg;
    elStatus.className = 'status-banner' + (kind ? ' ' + kind : '');
  }

  function renderBoard() {
    const n = state.puzzle.n;
    elWrap.dataset.size = String(n);
    elGrid.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    elGrid.style.gridTemplateRows = `repeat(${n}, 1fr)`;
    elGrid.innerHTML = '';

    for (let i = 0; i < n * n; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell' + (state.puzzle.givens[i] ? ' locked' : '');
      btn.dataset.idx = String(i);
      const r = (i / n) | 0, c = i % n;
      btn.setAttribute('aria-label', `Row ${r + 1} Column ${c + 1}`);
      updateCellVisual(btn, state.board[i], r, c);
      btn.addEventListener('click', () => handleCellClick(i, 1));
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        handleCellClick(i, -1);
      });
      btn.addEventListener('focus', () => { state.focusedIdx = i; });
      elGrid.appendChild(btn);
    }

    renderConstraints();
    updateProgress();
    updateControlButtons();
  }

  function updateCellVisual(btn, val, r, c) {
    if (val === 1) {
      btn.innerHTML = SUN_SVG;
      btn.setAttribute('aria-label', `R${r + 1} C${c + 1}: ${T.sun}`);
    } else if (val === 2) {
      btn.innerHTML = MOON_SVG;
      btn.setAttribute('aria-label', `R${r + 1} C${c + 1}: ${T.moon}`);
    } else {
      btn.innerHTML = '';
      btn.setAttribute('aria-label', `R${r + 1} C${c + 1}: ${T.empty}`);
    }
  }

  function renderConstraints() {
    const n = state.puzzle.n;
    elConstraints.innerHTML = '';
    const gapPx = n === 8 ? 5 : 6;
    const w = elGrid.clientWidth || 400;
    const cellSize = (w - gapPx * (n - 1)) / n;

    state.puzzle.constraints.forEach((ct, idx) => {
      const el = document.createElement('div');
      el.className = 'c-badge' + (ct.type === 'x' ? ' diff' : '');
      el.dataset.cidx = String(idx);
      el.textContent = ct.type === '=' ? '=' : '×';
      let x, y;
      if (ct.dir === 'h') {
        x = (ct.c + 1) * cellSize + ct.c * gapPx + gapPx / 2;
        y = ct.r * (cellSize + gapPx) + cellSize / 2;
      } else {
        x = ct.c * (cellSize + gapPx) + cellSize / 2;
        y = (ct.r + 1) * cellSize + ct.r * gapPx + gapPx / 2;
      }
      el.style.left = `${(x / w) * 100}%`;
      el.style.top = `${(y / w) * 100}%`;
      elConstraints.appendChild(el);
    });
  }

  function handleCellClick(idx, dir = 1) {
    if (state.solved || state.puzzle.givens[idx]) return;
    const prev = state.board[idx];
    let next;
    if (dir > 0) next = (prev + 1) % 3;
    else next = (prev + 2) % 3;
    applyMove(idx, next);
  }

  function applyMove(idx, nextVal, recordHistory = true) {
    if (state.solved || state.puzzle.givens[idx]) return;
    const prev = state.board[idx];
    if (prev === nextVal) return;
    if (recordHistory) state.history.push({ idx, prev });
    state.board[idx] = nextVal;
    const n = state.puzzle.n;
    const btn = elGrid.children[idx];
    updateCellVisual(btn, nextVal, (idx / n) | 0, idx % n);
    playTone(nextVal === 1 ? 540 : nextVal === 2 ? 420 : 300, 0.055, 'sine', 0.05);
    updateProgress();
    updateControlButtons();
    validateBoard(true);
  }

  function updateProgress() {
    const total = state.puzzle.n * state.puzzle.n;
    let filled = 0;
    for (let i = 0; i < total; i++) if (state.board[i] !== 0) filled++;
    elProgress.style.width = `${(filled / total) * 100}%`;
    elCount.textContent = T.filledLabel(filled, total);
  }

  function updateControlButtons() {
    btnUndo.disabled = state.history.length === 0 || state.solved;
    let hasPlayerMoves = false;
    for (let i = 0; i < state.board.length; i++) {
      if (!state.puzzle.givens[i] && state.board[i] !== 0) { hasPlayerMoves = true; break; }
    }
    btnReset.disabled = !hasPlayerMoves || state.solved;
    btnHint.disabled = state.solved;
  }

  function validateBoard(checkWin) {
    const n = state.puzzle.n;
    const half = n >> 1;
    const b = state.board;
    const badCells = new Set();
    const badConstraints = new Set();
    let errMsg = '';

    // Check triples
    for (let r = 0; r < n; r++) {
      for (let c = 0; c <= n - 3; c++) {
        const i = r * n + c;
        if (b[i] && b[i] === b[i + 1] && b[i] === b[i + 2]) {
          badCells.add(i); badCells.add(i + 1); badCells.add(i + 2);
          if (!errMsg) errMsg = T.errTriple;
        }
      }
    }
    for (let c = 0; c < n; c++) {
      for (let r = 0; r <= n - 3; r++) {
        const i = r * n + c;
        if (b[i] && b[i] === b[i + n] && b[i] === b[i + 2 * n]) {
          badCells.add(i); badCells.add(i + n); badCells.add(i + 2 * n);
          if (!errMsg) errMsg = T.errTriple;
        }
      }
    }

    // Check row & col counts
    for (let r = 0; r < n; r++) {
      let c1 = 0, c2 = 0;
      for (let c = 0; c < n; c++) {
        if (b[r * n + c] === 1) c1++; else if (b[r * n + c] === 2) c2++;
      }
      if (c1 > half || c2 > half) {
        const target = c1 > half ? 1 : 2;
        for (let c = 0; c < n; c++) if (b[r * n + c] === target) badCells.add(r * n + c);
        if (!errMsg) errMsg = T.errCount(half);
      }
    }
    for (let c = 0; c < n; c++) {
      let c1 = 0, c2 = 0;
      for (let r = 0; r < n; r++) {
        if (b[r * n + c] === 1) c1++; else if (b[r * n + c] === 2) c2++;
      }
      if (c1 > half || c2 > half) {
        const target = c1 > half ? 1 : 2;
        for (let r = 0; r < n; r++) if (b[r * n + c] === target) badCells.add(r * n + c);
        if (!errMsg) errMsg = T.errCount(half);
      }
    }

    // Check constraints
    state.puzzle.constraints.forEach((ct, ci) => {
      const va = b[ct.a], vb = b[ct.b];
      if (!va || !vb) return;
      if (ct.type === '=' && va !== vb) {
        badCells.add(ct.a); badCells.add(ct.b); badConstraints.add(ci);
        if (!errMsg) errMsg = T.errEq;
      } else if (ct.type === 'x' && va === vb) {
        badCells.add(ct.a); badCells.add(ct.b); badConstraints.add(ci);
        if (!errMsg) errMsg = T.errDiff;
      }
    });

    // Apply error classes
    for (let i = 0; i < n * n; i++) {
      elGrid.children[i].classList.toggle('error', badCells.has(i));
    }
    Array.from(elConstraints.children).forEach((el, ci) => {
      el.classList.toggle('violated', badConstraints.has(ci));
    });

    if (errMsg) {
      setStatus(errMsg, 'error');
      return false;
    } else if (elStatus.classList.contains('error')) {
      setStatus('', '');
    }

    // Check win
    if (checkWin) {
      let complete = true;
      for (let i = 0; i < n * n; i++) if (b[i] === 0) { complete = false; break; }
      if (complete && badCells.size === 0) {
        handleWin();
        return true;
      }
    }
    return false;
  }

  function giveHint() {
    if (state.solved) return;
    const n = state.puzzle.n;
    const half = n >> 1;
    const b = state.board;
    const sol = state.puzzle.solution;
    state.hintsUsed++;

    // 1. Check for wrong cell
    for (let i = 0; i < n * n; i++) {
      if (b[i] !== 0 && b[i] !== sol[i]) {
        const r = ((i / n) | 0) + 1, c = (i % n) + 1;
        applyMove(i, sol[i]);
        flashCell(i);
        setStatus(T.hintFix(r, c), 'hint');
        return;
      }
    }

    // 2. Direct constraint propagation deduction
    for (const ct of state.puzzle.constraints) {
      if (b[ct.a] && !b[ct.b]) {
        const v = ct.type === '=' ? b[ct.a] : (3 - b[ct.a]);
        const r = ((ct.b / n) | 0) + 1, c = (ct.b % n) + 1;
        applyMove(ct.b, v);
        flashCell(ct.b);
        setStatus(T.hintConstraint(r, c, v === 1 ? T.sun : T.moon, ct.type === '=' ? '=' : '×'), 'hint');
        return;
      }
      if (b[ct.b] && !b[ct.a]) {
        const v = ct.type === '=' ? b[ct.b] : (3 - b[ct.b]);
        const r = ((ct.a / n) | 0) + 1, c = (ct.a % n) + 1;
        applyMove(ct.a, v);
        flashCell(ct.a);
        setStatus(T.hintConstraint(r, c, v === 1 ? T.sun : T.moon, ct.type === '=' ? '=' : '×'), 'hint');
        return;
      }
    }

    // 3. Adjacent pair or split pair
    for (let r = 0; r < n; r++) {
      for (let c = 0; c <= n - 3; c++) {
        const i = r * n + c;
        if (b[i] && b[i] === b[i + 1] && !b[i + 2]) return commitHint(i + 2, 3 - b[i], 'pair');
        if (b[i + 1] && b[i + 1] === b[i + 2] && !b[i]) return commitHint(i, 3 - b[i + 1], 'pair');
        if (b[i] && b[i] === b[i + 2] && !b[i + 1]) return commitHint(i + 1, 3 - b[i], 'split');
      }
    }
    for (let c = 0; c < n; c++) {
      for (let r = 0; r <= n - 3; r++) {
        const i = r * n + c;
        if (b[i] && b[i] === b[i + n] && !b[i + 2 * n]) return commitHint(i + 2 * n, 3 - b[i], 'pair');
        if (b[i + n] && b[i + n] === b[i + 2 * n] && !b[i]) return commitHint(i, 3 - b[i + n], 'pair');
        if (b[i] && b[i] === b[i + 2 * n] && !b[i + n]) return commitHint(i + n, 3 - b[i], 'split');
      }
    }

    // 4. Balance completion
    for (let r = 0; r < n; r++) {
      let c1 = 0, c2 = 0, emptyIdx = -1;
      for (let c = 0; c < n; c++) {
        const idx = r * n + c;
        if (b[idx] === 1) c1++; else if (b[idx] === 2) c2++; else if (emptyIdx === -1) emptyIdx = idx;
      }
      if (emptyIdx !== -1 && (c1 === half || c2 === half)) {
        return commitHint(emptyIdx, c1 === half ? 2 : 1, 'balance');
      }
    }
    for (let c = 0; c < n; c++) {
      let c1 = 0, c2 = 0, emptyIdx = -1;
      for (let r = 0; r < n; r++) {
        const idx = r * n + c;
        if (b[idx] === 1) c1++; else if (b[idx] === 2) c2++; else if (emptyIdx === -1) emptyIdx = idx;
      }
      if (emptyIdx !== -1 && (c1 === half || c2 === half)) {
        return commitHint(emptyIdx, c1 === half ? 2 : 1, 'balance');
      }
    }

    // 5. Fallback general logical reveal
    for (let i = 0; i < n * n; i++) {
      if (b[i] === 0) return commitHint(i, sol[i], 'general');
    }
  }

  function commitHint(idx, val, kind) {
    const n = state.puzzle.n;
    const r = ((idx / n) | 0) + 1, c = (idx % n) + 1;
    const sym = val === 1 ? T.sun : T.moon;
    applyMove(idx, val);
    flashCell(idx);
    if (kind === 'pair') setStatus(T.hintPair(r, c, sym), 'hint');
    else if (kind === 'split') setStatus(T.hintSplit(r, c, sym), 'hint');
    else if (kind === 'balance') setStatus(T.hintBalance(r, c, sym), 'hint');
    else setStatus(T.hintGeneral(r, c, sym), 'hint');
  }

  function flashCell(idx) {
    const el = elGrid.children[idx];
    if (!el) return;
    el.classList.remove('hint-flash');
    void el.offsetWidth;
    el.classList.add('hint-flash');
  }

  function handleWin() {
    state.solved = true;
    stopTimer();
    playWinFanfare();
    launchConfetti();

    state.stats.played++;
    state.stats.streak++;
    if (state.stats.streak > state.stats.bestStreak) state.stats.bestStreak = state.stats.streak;
    if (state.mode === 'daily') state.stats.dailySolvedDate = todayKey();
    const prevBest = state.stats.bestTimes[state.mode];
    if (prevBest === undefined || state.elapsed < prevBest) {
      state.stats.bestTimes[state.mode] = state.elapsed;
    }
    saveStats();

    elStreak.textContent = String(state.stats.streak);
    $('win-title').textContent = state.mode === 'daily' ? T.winTitleDaily : T.winTitleFree;
    $('win-sub').textContent = T.winSub(T.modes[state.mode], formatTime(state.elapsed));
    $('win-time').textContent = formatTime(state.elapsed);
    $('win-hints').textContent = String(state.hintsUsed);
    $('win-streak').textContent = String(state.stats.streak);
    updateControlButtons();
    openModal('modal-win');
  }

  // Confetti
  function launchConfetti() {
    const canvas = $('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#f59e0b', '#10b981', '#38bdf8', '#fde047', '#f43f5e'];
    const parts = Array.from({ length: 75 }, () => ({
      x: canvas.width * (0.25 + Math.random() * 0.5),
      y: canvas.height * 0.35,
      vx: (Math.random() - 0.5) * 11,
      vy: -5 - Math.random() * 8,
      size: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1
    }));
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.26;
        p.rot += p.vr;
        p.life -= 0.013;
        if (p.life > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        }
      }
      if (alive) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(tick);
  }

  // Modals
  function openModal(id) { $(id).classList.add('open'); }
  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
  }

  function renderStatsModal() {
    $('st-played').textContent = String(state.stats.played);
    $('st-streak').textContent = String(state.stats.streak);
    $('st-best-streak').textContent = String(state.stats.bestStreak);
    const list = $('best-times-list');
    list.innerHTML = '';
    ['daily', 'easy6', 'hard6', 'hard8'].forEach((m) => {
      const row = document.createElement('div');
      row.className = 'best-row';
      const val = state.stats.bestTimes[m] !== undefined ? formatTime(state.stats.bestTimes[m]) : T.noTime;
      row.innerHTML = `<span>${T.modes[m]}</span><strong>${val}</strong>`;
      list.appendChild(row);
    });
  }

  function shareResult() {
    const n = state.puzzle.n;
    const rows = [];
    for (let r = 0; r < n; r++) {
      let line = '';
      for (let c = 0; c < n; c++) line += state.board[r * n + c] === 1 ? '☀️' : '🌙';
      rows.push(line);
    }
    const text = `Tango Unlimited (${T.modes[state.mode]}) — ${formatTime(state.elapsed)}\n${rows.join('\n')}\nhttps://mathvoro.com${IS_ES ? '/es' : ''}/games/tango-unlimited/`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(T.copied), () => showToast(T.copyFail));
    } else {
      showToast(T.copyFail);
    }
  }

  // Keyboard support
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('.modal-backdrop.open')) {
      if (e.key === 'Escape') closeAllModals();
      return;
    }
    const n = state.puzzle.n;
    const r = (state.focusedIdx / n) | 0;
    const c = state.focusedIdx % n;
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = r * n + ((c + 1) % n);
    else if (e.key === 'ArrowLeft') nextIdx = r * n + ((c + n - 1) % n);
    else if (e.key === 'ArrowDown') nextIdx = ((r + 1) % n) * n + c;
    else if (e.key === 'ArrowUp') nextIdx = ((r + n - 1) % n) * n + c;

    if (nextIdx !== null) {
      e.preventDefault();
      state.focusedIdx = nextIdx;
      elGrid.children[nextIdx]?.focus();
      return;
    }
    if (e.key === '1' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      applyMove(state.focusedIdx, 1);
    } else if (e.key === '2' || e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      applyMove(state.focusedIdx, 2);
    } else if (e.key === '0' || e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      applyMove(state.focusedIdx, 0);
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      btnUndo.click();
    } else if (e.key.toLowerCase() === 'h') {
      e.preventDefault();
      giveHint();
    }
  });

  // Wire UI Events
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => startMode(btn.dataset.mode, false));
  });

  btnUndo.addEventListener('click', () => {
    if (!state.history.length || state.solved) return;
    const last = state.history.pop();
    applyMove(last.idx, last.prev, false);
  });

  btnReset.addEventListener('click', () => {
    if (state.solved) return;
    state.board = new Uint8Array(state.puzzle.givens);
    state.history = [];
    setStatus('', '');
    const n = state.puzzle.n;
    for (let i = 0; i < n * n; i++) {
      updateCellVisual(elGrid.children[i], state.board[i], (i / n) | 0, i % n);
    }
    updateProgress();
    updateControlButtons();
    validateBoard(false);
  });

  btnHint.addEventListener('click', giveHint);

  btnNew.addEventListener('click', () => {
    const targetMode = state.mode === 'daily' ? 'easy6' : state.mode;
    startMode(targetMode, true);
    showToast(T.newPuzzle);
  });

  btnSound.addEventListener('click', () => {
    state.sound = !state.sound;
    updateSoundIcon();
    saveStats();
    showToast(state.sound ? T.soundOn : T.soundOff);
  });

  btnTheme.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    saveStats();
  });

  btnStats.addEventListener('click', () => {
    renderStatsModal();
    openModal('modal-stats');
  });

  btnHelp.addEventListener('click', () => openModal('modal-help'));

  $('btn-share').addEventListener('click', shareResult);
  $('btn-win-new').addEventListener('click', () => {
    closeAllModals();
    const targetMode = state.mode === 'daily' ? 'easy6' : state.mode;
    startMode(targetMode, true);
  });

  document.querySelectorAll('[data-close]').forEach((el) => {
    el.addEventListener('click', closeAllModals);
  });
  document.querySelectorAll('.modal-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeAllModals();
    });
  });

  window.addEventListener('resize', () => {
    if (state.puzzle) renderConstraints();
  });

  // Init
  applyTheme();
  updateSoundIcon();
  startMode('daily', false);
})();
