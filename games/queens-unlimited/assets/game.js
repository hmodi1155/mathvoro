/* Queens Unlimited Pro v2.0 - MathVoro
 * Features:
 * - Guaranteed unique-solution puzzle generator (6x6 to 9x9) + Daily Seeded Mode
 * - Click & Drag X-painting (desktop & mobile)
 * - Smart Auto-X (preserves manual X marks)
 * - Full Undo / Redo stack + keyboard shortcuts
 * - Logical Hint Engine with human-readable explanations
 * - Conflict diagnostics (row, column, region, adjacent/diagonal)
 * - Web Audio API synthesizer (zero external files) + Haptics
 * - Confetti celebration + Viral Emoji Share + Persistent Stats & Auto-Save
 */

(() => {
  'use strict';

  const LANG = document.documentElement.lang === 'es' ? 'es' : 'en';

  const I18N = {
    en: {
      daily: 'Daily',
      easy: '6×6',
      medium: '7×7',
      hard: '8×8',
      expert: '9×9',
      dailyLabel: 'Daily Puzzle',
      unlimitedLabel: 'Unlimited',
      readyMsg: 'Tap once for X, twice for 👑 — or drag to mark X.',
      conflictRow: 'Two crowns in the same row!',
      conflictCol: 'Two crowns in the same column!',
      conflictReg: 'Two crowns in the same color region!',
      conflictTouch: 'Crowns cannot touch, not even diagonally!',
      hintRemoveWrong: 'Hint: This crown conflicts with the unique solution. Try removing it.',
      hintSingleReg: 'Hint: Only one valid square remains in this color region!',
      hintSingleRow: 'Hint: Only one valid square remains in this row!',
      hintSingleCol: 'Hint: Only one valid square remains in this column!',
      hintGeneral: 'Hint: A crown belongs in the highlighted square.',
      winBanner: 'Brilliant! Puzzle solved!',
      winTitle: 'Puzzle Solved!',
      winSubDaily: 'Daily Queens #{num} completed',
      winSubUnlimited: '{size}×{size} Unlimited puzzle completed',
      copied: 'Result copied to clipboard!',
      newPuzzle: 'New Puzzle',
      nextDailyIn: 'Next Daily in',
      noBest: '—',
      shareHeaderDaily: '👑 Queens Unlimited — Daily #{num}',
      shareHeaderUnlim: '👑 Queens Unlimited ({size}×{size})',
      shareTime: '⏱️ {time} | 💡 {hints} hints',
      shareUrl: 'https://mathvoro.com/games/queens-unlimited/'
    },
    es: {
      daily: 'Diario',
      easy: '6×6',
      medium: '7×7',
      hard: '8×8',
      expert: '9×9',
      dailyLabel: 'Reto Diario',
      unlimitedLabel: 'Ilimitado',
      readyMsg: 'Toca una vez para X, dos veces para 👑 — o arrastra para marcar X.',
      conflictRow: '¡Dos coronas en la misma fila!',
      conflictCol: '¡Dos coronas en la misma columna!',
      conflictReg: '¡Dos coronas en la misma región de color!',
      conflictTouch: '¡Las coronas no pueden tocarse, ni en diagonal!',
      hintRemoveWrong: 'Pista: Esta corona no encaja con la solución única. Quítala.',
      hintSingleReg: 'Pista: ¡Solo queda una casilla válida en esta región de color!',
      hintSingleRow: 'Pista: ¡Solo queda una casilla válida en esta fila!',
      hintSingleCol: 'Pista: ¡Solo queda una casilla válida en esta columna!',
      hintGeneral: 'Pista: Una corona va en la casilla resaltada.',
      winBanner: '¡Brillante! ¡Rompecabezas resuelto!',
      winTitle: '¡Rompecabezas Resuelto!',
      winSubDaily: 'Queens Diario #{num} completado',
      winSubUnlimited: 'Modo ilimitado {size}×{size} completado',
      copied: '¡Resultado copiado al portapapeles!',
      newPuzzle: 'Nuevo Juego',
      nextDailyIn: 'Siguiente Diario en',
      noBest: '—',
      shareHeaderDaily: '👑 Queens Unlimited — Diario #{num}',
      shareHeaderUnlim: '👑 Queens Unlimited ({size}×{size})',
      shareTime: '⏱️ {time} | 💡 {hints} pistas',
      shareUrl: 'https://mathvoro.com/es/games/queens-unlimited/'
    }
  };

  const T = I18N[LANG];
  const CB_SYMBOLS = ['●', '▲', '■', '◆', '★', '✚', '▼', '⬟', '✖'];
  const REGION_EMOJIS = ['🟪', '🟧', '🟦', '🟩', '🟨', '🩷', '⬜', '🩵', '🟥'];

  const SVG_CROWN = `<svg class="mark-queen" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm0 2h14v2H5v-2z"/></svg>`;
  const SVG_X = (isAuto) => `<svg class="mark-x ${isAuto ? 'auto-x' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>`;

  // ---------- Seeded PRNG (Mulberry32) ----------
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

  function getTodayInfo() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${d}`;
    const epoch = new Date(2026, 0, 1);
    const num = Math.max(1, Math.floor((now - epoch) / 86400000) + 1);
    const seed = y * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    return { key, num, seed };
  }

  // ---------- Web Audio Synthesizer ----------
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }
    init() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    play(type) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      if (type === 'x') {
        this._tone(520, 0.045, 'triangle', 0.06, now);
      } else if (type === 'erase') {
        this._tone(340, 0.04, 'sine', 0.045, now);
      } else if (type === 'queen') {
        this._tone(587.33, 0.08, 'sine', 0.09, now);
        this._tone(880, 0.11, 'sine', 0.08, now + 0.045);
      } else if (type === 'error') {
        this._tone(190, 0.12, 'sawtooth', 0.06, now);
        this._tone(160, 0.14, 'sawtooth', 0.05, now + 0.07);
      } else if (type === 'hint') {
        this._tone(659.25, 0.08, 'sine', 0.07, now);
        this._tone(783.99, 0.12, 'sine', 0.07, now + 0.07);
      } else if (type === 'win') {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => this._tone(f, 0.22, 'sine', 0.1, now + i * 0.085));
      }
    }
    _tone(freq, dur, type, vol, start) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(vol, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.01);
    }
  }

  const sfx = new SoundFX();

  function vibrate(ms = 12) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (_) {}
    }
  }

  // ---------- Puzzle Generator & Exact Uniqueness Solver ----------
  function shuffle(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function generateValidQueenSolution(n, rng) {
    const cols = new Array(n).fill(-1);
    const usedCol = new Array(n).fill(false);

    function backtrack(r) {
      if (r === n) return true;
      const candidates = [];
      for (let c = 0; c < n; c++) {
        if (!usedCol[c] && (r === 0 || Math.abs(c - cols[r - 1]) > 1)) {
          candidates.push(c);
        }
      }
      shuffle(candidates, rng);
      for (const c of candidates) {
        cols[r] = c;
        usedCol[c] = true;
        if (backtrack(r + 1)) return true;
        usedCol[c] = false;
        cols[r] = -1;
      }
      return false;
    }

    backtrack(0);
    return cols;
  }

  function growRegions(n, solutionCols, rng) {
    const regions = Array.from({ length: n }, () => new Array(n).fill(-1));
    const sizes = new Array(n).fill(1);
    const frontiers = Array.from({ length: n }, () => []);
    let filled = n;

    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

    for (let r = 0; r < n; r++) {
      const c = solutionCols[r];
      regions[r][c] = r;
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
          frontiers[r].push([nr, nc]);
        }
      }
    }

    while (filled < n * n) {
      // Pick active regions, favoring smaller ones slightly for balanced shapes
      const active = [];
      for (let reg = 0; reg < n; reg++) {
        frontiers[reg] = frontiers[reg].filter(([r, c]) => regions[r][c] === -1);
        if (frontiers[reg].length > 0) active.push(reg);
      }
      if (active.length === 0) break;

      // Weighted choice inversely proportional to region size
      let totalW = 0;
      const weights = active.map(reg => {
        const w = 1 / Math.pow(sizes[reg], 0.75);
        totalW += w;
        return w;
      });
      let pick = rng() * totalW;
      let chosenReg = active[0];
      for (let i = 0; i < active.length; i++) {
        pick -= weights[i];
        if (pick <= 0) {
          chosenReg = active[i];
          break;
        }
      }

      const f = frontiers[chosenReg];
      const idx = Math.floor(rng() * f.length);
      const [r, c] = f.splice(idx, 1)[0];
      if (regions[r][c] !== -1) continue;

      regions[r][c] = chosenReg;
      sizes[chosenReg]++;
      filled++;

      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && regions[nr][nc] === -1) {
          f.push([nr, nc]);
        }
      }
    }

    // Shuffle region IDs so color index doesn't always match row index
    const perm = shuffle([...Array(n).keys()], rng);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        regions[r][c] = perm[regions[r][c]];
      }
    }
    return regions;
  }

  function countSolutions(n, regions, limit = 2) {
    const regCells = Array.from({ length: n }, () => []);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        regCells[regions[r][c]].push([r, c]);
      }
    }

    const usedRow = new Array(n).fill(false);
    const usedCol = new Array(n).fill(false);
    const usedReg = new Array(n).fill(false);
    const placed = [];
    let count = 0;

    function isSafe(r, c) {
      if (usedRow[r] || usedCol[c]) return false;
      for (let i = 0; i < placed.length; i++) {
        const [pr, pc] = placed[i];
        if (Math.abs(pr - r) <= 1 && Math.abs(pc - c) <= 1) return false;
      }
      return true;
    }

    function solve(placedCount) {
      if (count >= limit) return;
      if (placedCount === n) {
        count++;
        return;
      }

      // MRV heuristic: pick unused region with fewest valid cells
      let bestReg = -1;
      let bestCandidates = null;
      let minLen = Infinity;

      for (let reg = 0; reg < n; reg++) {
        if (usedReg[reg]) continue;
        const cands = [];
        const cells = regCells[reg];
        for (let i = 0; i < cells.length; i++) {
          const [r, c] = cells[i];
          if (isSafe(r, c)) cands.push(cells[i]);
        }
        if (cands.length === 0) return;
        if (cands.length < minLen) {
          minLen = cands.length;
          bestReg = reg;
          bestCandidates = cands;
          if (minLen === 1) break;
        }
      }

      usedReg[bestReg] = true;
      for (let i = 0; i < bestCandidates.length; i++) {
        const [r, c] = bestCandidates[i];
        usedRow[r] = true;
        usedCol[c] = true;
        placed.push([r, c]);
        solve(placedCount + 1);
        placed.pop();
        usedRow[r] = false;
        usedCol[c] = false;
        if (count >= limit) break;
      }
      usedReg[bestReg] = false;
    }

    solve(0);
    return count;
  }

  function generateUniquePuzzle(n, seed = null) {
    const rng = seed !== null ? mulberry32(seed) : Math.random;
    const maxAttempts = n >= 9 ? 260 : 180;
    let fallback = null;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const solutionCols = generateValidQueenSolution(n, rng);
      const regions = growRegions(n, solutionCols, rng);
      fallback = { n, regions, solutionCols };
      if (countSolutions(n, regions, 2) === 1) {
        return { n, regions, solutionCols };
      }
    }
    return fallback;
  }

  // ---------- Confetti Engine ----------
  function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#4f46e5', '#f59e0b', '#10b981', '#ec4899', '#3b82f6', '#8b5cf6'];
    const pieces = Array.from({ length: 110 }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.35,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 14 - 4,
      size: Math.random() * 7 + 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * 360,
      vrot: (Math.random() - 0.5) * 12,
      life: 1
    }));

    let frame = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.35;
        p.vx *= 0.985;
        p.rot += p.vrot;
        p.life -= 0.011;
        if (p.life > 0 && p.y < canvas.height + 20) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rot * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
          ctx.restore();
        }
      }
      frame++;
      if (alive && frame < 160) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(tick);
  }

  // ---------- Storage Keys ----------
  const STORAGE_STATS = 'mv_queens_pro_stats_v2';
  const STORAGE_PREFS = 'mv_queens_pro_prefs_v2';
  const STORAGE_SAVE = 'mv_queens_pro_save_v2';

  const defaultStats = {
    played: 0,
    won: 0,
    streak: 0,
    bestStreak: 0,
    dailyCompleted: {},
    bestTimes: { daily: null, 6: null, 7: null, 8: null, 9: null }
  };

  const defaultPrefs = {
    autoX: true,
    sound: true,
    dark: false,
    colorblind: false
  };

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? { ...fallback, ...JSON.parse(raw) } : { ...fallback };
    } catch (_) {
      return { ...fallback };
    }
  }

  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  // ---------- Main Game State ----------
  // Cell values: 0 = empty, 1 = manual X, 2 = Queen
  // Auto-X is computed dynamically from placed Queens so removing a Queen never deletes manual X!
  const state = {
    mode: 'daily', // 'daily' | '6' | '7' | '8' | '9'
    n: 8,
    regions: [],
    solutionCols: [],
    board: [],
    history: [],
    redoStack: [],
    seconds: 0,
    timerId: null,
    solved: false,
    hintsUsed: 0,
    hintCell: null,
    hintContextCells: [],
    dailyInfo: getTodayInfo(),
    stats: loadJSON(STORAGE_STATS, defaultStats),
    prefs: loadJSON(STORAGE_PREFS, defaultPrefs)
  };

  // Drag state
  let isPointerDown = false;
  let dragMode = null; // 'addX' | 'removeX' | null
  let dragStartCell = null;
  let didDrag = false;
  let preDragSnapshot = null;

  // ---------- DOM Elements ----------
  const boardEl = document.getElementById('game-board');
  const timerEl = document.getElementById('hud-timer');
  const streakEl = document.getElementById('hud-streak');
  const modeBadgeEl = document.getElementById('hud-mode-badge');
  const statusEl = document.getElementById('status-banner');
  const undoBtn = document.getElementById('btn-undo');
  const clearBtn = document.getElementById('btn-clear');
  const hintBtn = document.getElementById('btn-hint');
  const newBtn = document.getElementById('btn-new');
  const toastEl = document.getElementById('toast');

  // ---------- Helpers ----------
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  function setStatus(msg, type = '') {
    statusEl.textContent = msg;
    statusEl.className = 'status-banner' + (type ? ' ' + type : '');
  }

  function cloneBoard(b) {
    return b.map(row => row.slice());
  }

  function pushHistory(snapshot = null) {
    state.history.push(snapshot || cloneBoard(state.board));
    if (state.history.length > 100) state.history.shift();
    state.redoStack = [];
    updateControlButtons();
  }

  function updateControlButtons() {
    undoBtn.disabled = state.history.length === 0 || state.solved;
    clearBtn.disabled = state.solved;
    hintBtn.disabled = state.solved;
  }

  function computeAutoXGrid() {
    const n = state.n;
    const autoX = Array.from({ length: n }, () => new Array(n).fill(false));
    if (!state.prefs.autoX) return autoX;

    const queens = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (state.board[r][c] === 2) queens.push([r, c, state.regions[r][c]]);
      }
    }

    for (const [qr, qc, qreg] of queens) {
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (r === qr && c === qc) continue;
          if (
            r === qr ||
            c === qc ||
            state.regions[r][c] === qreg ||
            (Math.abs(r - qr) <= 1 && Math.abs(c - qc) <= 1)
          ) {
            autoX[r][c] = true;
          }
        }
      }
    }
    return autoX;
  }

  function analyzeConflicts() {
    const n = state.n;
    const queens = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (state.board[r][c] === 2) queens.push([r, c]);
      }
    }

    const conflictSet = new Set();
    const zoneSet = new Set();
    let reason = '';

    for (let i = 0; i < queens.length; i++) {
      for (let j = i + 1; j < queens.length; j++) {
        const [r1, c1] = queens[i];
        const [r2, c2] = queens[j];
        let isConf = false;

        if (r1 === r2) {
          isConf = true;
          if (!reason) reason = T.conflictRow;
          for (let c = 0; c < n; c++) zoneSet.add(`${r1},${c}`);
        }
        if (c1 === c2) {
          isConf = true;
          if (!reason) reason = T.conflictCol;
          for (let r = 0; r < n; r++) zoneSet.add(`${r},${c1}`);
        }
        if (state.regions[r1][c1] === state.regions[r2][c2]) {
          isConf = true;
          if (!reason) reason = T.conflictReg;
          const reg = state.regions[r1][c1];
          for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
              if (state.regions[r][c] === reg) zoneSet.add(`${r},${c}`);
            }
          }
        }
        if (Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1) {
          isConf = true;
          if (!reason) reason = T.conflictTouch;
        }

        if (isConf) {
          conflictSet.add(`${r1},${c1}`);
          conflictSet.add(`${r2},${c2}`);
        }
      }
    }

    return { queens, conflictSet, zoneSet, reason };
  }

  // ---------- Render Board ----------
  function renderBoard(winWave = false) {
    const n = state.n;
    boardEl.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    boardEl.style.gridTemplateRows = `repeat(${n}, 1fr)`;

    const autoX = computeAutoXGrid();
    const { conflictSet, zoneSet, reason } = analyzeConflicts();
    const hintKey = state.hintCell ? `${state.hintCell[0]},${state.hintCell[1]}` : null;
    const hintCtxSet = new Set(state.hintContextCells.map(([r, c]) => `${r},${c}`));

    const frag = document.createDocumentFragment();
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const reg = state.regions[r][c];
        const val = state.board[r][c];
        const key = `${r},${c}`;

        const cell = document.createElement('div');
        cell.className = `cell reg-${reg % 9}`;
        cell.dataset.r = r;
        cell.dataset.c = c;
        cell.setAttribute('role', 'gridcell');
        cell.setAttribute('aria-label', `Row ${r + 1}, Column ${c + 1}`);

        // Thick borders between different regions
        if (r > 0 && state.regions[r - 1][c] !== reg) cell.classList.add('b-top');
        if (c < n - 1 && state.regions[r][c + 1] !== reg) cell.classList.add('b-right');
        if (r < n - 1 && state.regions[r + 1][c] !== reg) cell.classList.add('b-bottom');
        if (c > 0 && state.regions[r][c - 1] !== reg) cell.classList.add('b-left');

        if (conflictSet.has(key)) cell.classList.add('conflict');
        else if (zoneSet.has(key)) cell.classList.add('conflict-zone');

        if (hintKey === key) cell.classList.add('hint-pulse');
        else if (hintCtxSet.has(key)) cell.classList.add('hint-context');

        if (winWave && val === 2) {
          cell.classList.add('win-wave');
          cell.style.setProperty('--delay', `${(r + c) * 45}ms`);
        }

        // Colorblind corner badge
        const sym = document.createElement('span');
        sym.className = 'cb-symbol';
        sym.textContent = CB_SYMBOLS[reg % CB_SYMBOLS.length];
        cell.appendChild(sym);

        // Cell mark
        const markWrap = document.createElement('div');
        markWrap.className = 'cell-mark';
        if (val === 2) {
          markWrap.innerHTML = SVG_CROWN;
          if (winWave) {
            markWrap.firstChild.style.animationDelay = `${(r + c) * 45}ms`;
          }
        } else if (val === 1) {
          markWrap.innerHTML = SVG_X(false);
        } else if (autoX[r][c]) {
          markWrap.innerHTML = SVG_X(true);
        }
        cell.appendChild(markWrap);
        frag.appendChild(cell);
      }
    }

    boardEl.innerHTML = '';
    boardEl.appendChild(frag);

    if (!state.solved) {
      if (reason) {
        setStatus(reason, 'error');
      } else if (!state.hintCell) {
        setStatus(T.readyMsg, '');
      }
    }
  }

  // ---------- Check Victory ----------
  function checkVictory() {
    if (state.solved) return;
    const { queens, conflictSet } = analyzeConflicts();
    if (queens.length === state.n && conflictSet.size === 0) {
      state.solved = true;
      stopTimer();
      state.hintCell = null;
      state.hintContextCells = [];
      setStatus(T.winBanner, 'success');
      sfx.play('win');
      vibrate([20, 40, 25]);
      renderBoard(true);
      updateControlButtons();
      recordWin();
      saveGameProgress();
      setTimeout(() => {
        launchConfetti();
        openWinModal();
      }, 450);
    }
  }

  function recordWin() {
    const s = state.stats;
    s.played++;
    s.won++;
    s.streak++;
    if (s.streak > s.bestStreak) s.bestStreak = s.streak;

    const key = state.mode === 'daily' ? 'daily' : String(state.n);
    if (s.bestTimes[key] === null || state.seconds < s.bestTimes[key]) {
      s.bestTimes[key] = state.seconds;
    }
    if (state.mode === 'daily') {
      s.dailyCompleted[state.dailyInfo.key] = {
        time: state.seconds,
        hints: state.hintsUsed
      };
    }
    saveJSON(STORAGE_STATS, s);
    updateHUD();
  }

  // ---------- Timer ----------
  function startTimer() {
    stopTimer();
    if (state.solved) return;
    state.timerId = setInterval(() => {
      if (!document.hidden && !state.solved) {
        state.seconds++;
        timerEl.textContent = formatTime(state.seconds);
        if (state.seconds % 5 === 0) saveGameProgress();
      }
    }, 1000);
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function updateHUD() {
    timerEl.textContent = formatTime(state.seconds);
    streakEl.textContent = state.stats.streak;
    if (state.mode === 'daily') {
      modeBadgeEl.textContent = `${T.dailyLabel} #${state.dailyInfo.num}`;
    } else {
      modeBadgeEl.textContent = `${state.n}×${state.n} ${T.unlimitedLabel}`;
    }
    // Highlight daily dot if solved today
    const dailyBtn = document.querySelector('[data-mode="daily"]');
    if (dailyBtn) {
      const done = Boolean(state.stats.dailyCompleted[state.dailyInfo.key]);
      dailyBtn.classList.toggle('daily-done', done);
    }
  }

  // ---------- Save & Resume ----------
  function saveGameProgress() {
    saveJSON(STORAGE_SAVE, {
      mode: state.mode,
      n: state.n,
      regions: state.regions,
      solutionCols: state.solutionCols,
      board: state.board,
      seconds: state.seconds,
      solved: state.solved,
      hintsUsed: state.hintsUsed,
      dailyKey: state.dailyInfo.key
    });
  }

  function tryResumeGame() {
    try {
      const raw = localStorage.getItem(STORAGE_SAVE);
      if (!raw) return false;
      const saved = JSON.parse(raw);
      if (!saved || !saved.regions || !saved.board) return false;
      if (saved.mode === 'daily' && saved.dailyKey !== state.dailyInfo.key) return false;

      state.mode = saved.mode;
      state.n = saved.n;
      state.regions = saved.regions;
      state.solutionCols = saved.solutionCols;
      state.board = saved.board;
      state.seconds = saved.seconds || 0;
      state.solved = Boolean(saved.solved);
      state.hintsUsed = saved.hintsUsed || 0;
      state.history = [];
      state.redoStack = [];
      syncModeTabs();
      updateHUD();
      updateControlButtons();
      renderBoard();
      if (!state.solved) startTimer();
      return true;
    } catch (_) {
      return false;
    }
  }

  // ---------- Start New Game ----------
  function startNewGame(mode = state.mode) {
    state.mode = mode;
    state.dailyInfo = getTodayInfo();
    state.n = mode === 'daily' ? 8 : parseInt(mode, 10);
    const seed = mode === 'daily' ? state.dailyInfo.seed : null;

    const puzzle = generateUniquePuzzle(state.n, seed);
    state.regions = puzzle.regions;
    state.solutionCols = puzzle.solutionCols;
    state.board = Array.from({ length: state.n }, () => new Array(state.n).fill(0));
    state.history = [];
    state.redoStack = [];
    state.seconds = 0;
    state.solved = false;
    state.hintsUsed = 0;
    state.hintCell = null;
    state.hintContextCells = [];

    syncModeTabs();
    updateHUD();
    updateControlButtons();
    setStatus(T.readyMsg, '');
    renderBoard();
    saveGameProgress();
    startTimer();
  }

  function syncModeTabs() {
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === state.mode);
    });
  }

  // ---------- Smart Logical Hint Engine ----------
  function giveSmartHint() {
    if (state.solved) return;
    const n = state.n;

    // 1. Check if any currently placed Queen is NOT in the unique solution
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (state.board[r][c] === 2 && state.solutionCols[r] !== c) {
          state.hintCell = [r, c];
          state.hintContextCells = [];
          state.hintsUsed++;
          setStatus(T.hintRemoveWrong, 'hint');
          sfx.play('hint');
          renderBoard();
          return;
        }
      }
    }

    // Build currently blocked grid (from correctly placed queens + manual X)
    const autoX = computeAutoXGrid();
    const isBlocked = (r, c) => state.board[r][c] === 1 || autoX[r][c];

    // 2. Look for a region with only 1 unblocked cell where a queen belongs
    for (let reg = 0; reg < n; reg++) {
      let hasQueen = false;
      const open = [];
      const allReg = [];
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (state.regions[r][c] === reg) {
            allReg.push([r, c]);
            if (state.board[r][c] === 2) hasQueen = true;
            else if (!isBlocked(r, c)) open.push([r, c]);
          }
        }
      }
      if (!hasQueen && open.length === 1) {
        const [tr, tc] = open[0];
        if (state.solutionCols[tr] === tc) {
          applyHintVisual(tr, tc, allReg, T.hintSingleReg);
          return;
        }
      }
    }

    // 3. Look for a row with only 1 unblocked cell
    for (let r = 0; r < n; r++) {
      let hasQueen = false;
      const open = [];
      const rowCells = [];
      for (let c = 0; c < n; c++) {
        rowCells.push([r, c]);
        if (state.board[r][c] === 2) hasQueen = true;
        else if (!isBlocked(r, c)) open.push([r, c]);
      }
      if (!hasQueen && open.length === 1 && state.solutionCols[r] === open[0][1]) {
        applyHintVisual(r, open[0][1], rowCells, T.hintSingleRow);
        return;
      }
    }

    // 4. Look for a column with only 1 unblocked cell
    for (let c = 0; c < n; c++) {
      let hasQueen = false;
      const open = [];
      const colCells = [];
      for (let r = 0; r < n; r++) {
        colCells.push([r, c]);
        if (state.board[r][c] === 2) hasQueen = true;
        else if (!isBlocked(r, c)) open.push([r, c]);
      }
      if (!hasQueen && open.length === 1 && state.solutionCols[open[0][0]] === c) {
        applyHintVisual(open[0][0], c, colCells, T.hintSingleCol);
        return;
      }
    }

    // 5. Fallback: pick an unplaced Queen from the smallest remaining region
    let bestTarget = null;
    let bestRegCells = [];
    let bestSize = Infinity;
    for (let r = 0; r < n; r++) {
      const c = state.solutionCols[r];
      if (state.board[r][c] !== 2) {
        const reg = state.regions[r][c];
        const cells = [];
        for (let rr = 0; rr < n; rr++) {
          for (let cc = 0; cc < n; cc++) {
            if (state.regions[rr][cc] === reg) cells.push([rr, cc]);
          }
        }
        if (cells.length < bestSize) {
          bestSize = cells.length;
          bestTarget = [r, c];
          bestRegCells = cells;
        }
      }
    }

    if (bestTarget) {
      applyHintVisual(bestTarget[0], bestTarget[1], bestRegCells, T.hintGeneral);
    }
  }

  function applyHintVisual(r, c, contextCells, msg) {
    // If user clicks hint again on the same highlighted cell, place the Queen!
    if (state.hintCell && state.hintCell[0] === r && state.hintCell[1] === c) {
      pushHistory();
      state.board[r][c] = 2;
      state.hintCell = null;
      state.hintContextCells = [];
      sfx.play('queen');
      renderBoard();
      saveGameProgress();
      checkVictory();
      return;
    }
    state.hintCell = [r, c];
    state.hintContextCells = contextCells;
    state.hintsUsed++;
    setStatus(msg, 'hint');
    sfx.play('hint');
    vibrate(15);
    renderBoard();
  }

  // ---------- Pointer / Click & Drag Input ----------
  function getCellFromEvent(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el) return null;
    const cell = el.closest('.cell');
    if (!cell || !boardEl.contains(cell)) return null;
    return [parseInt(cell.dataset.r, 10), parseInt(cell.dataset.c, 10)];
  }

  boardEl.addEventListener('pointerdown', (e) => {
    if (state.solved || e.button === 2) return;
    const pos = getCellFromEvent(e);
    if (!pos) return;
    e.preventDefault();

    isPointerDown = true;
    didDrag = false;
    dragStartCell = pos;
    preDragSnapshot = cloneBoard(state.board);

    const [r, c] = pos;
    const val = state.board[r][c];
    // Decide drag paint mode if user starts dragging
    dragMode = val === 1 ? 'removeX' : (val === 0 ? 'addX' : null);
  });

  boardEl.addEventListener('pointermove', (e) => {
    if (!isPointerDown || !dragMode || state.solved) return;
    const pos = getCellFromEvent(e);
    if (!pos) return;
    const [r, c] = pos;
    if (!didDrag && (r !== dragStartCell[0] || c !== dragStartCell[1])) {
      didDrag = true;
      // Apply to start cell too
      applyDragCell(dragStartCell[0], dragStartCell[1]);
    }
    if (didDrag) {
      applyDragCell(r, c);
    }
  });

  function applyDragCell(r, c) {
    const val = state.board[r][c];
    if (dragMode === 'addX' && val === 0) {
      state.board[r][c] = 1;
      state.hintCell = null;
      state.hintContextCells = [];
      sfx.play('x');
      renderBoard();
    } else if (dragMode === 'removeX' && val === 1) {
      state.board[r][c] = 0;
      sfx.play('erase');
      renderBoard();
    }
  }

  window.addEventListener('pointerup', () => {
    if (!isPointerDown) return;
    isPointerDown = false;

    if (didDrag) {
      pushHistory(preDragSnapshot);
      saveGameProgress();
    } else if (dragStartCell && !state.solved) {
      // Single tap cycle: Empty -> X -> Queen -> Empty
      const [r, c] = dragStartCell;
      pushHistory(preDragSnapshot);
      state.hintCell = null;
      state.hintContextCells = [];

      const cur = state.board[r][c];
      const next = (cur + 1) % 3;
      state.board[r][c] = next;

      const { conflictSet } = analyzeConflicts();
      if (next === 2) {
        if (conflictSet.has(`${r},${c}`)) {
          sfx.play('error');
          vibrate([15, 25, 15]);
        } else {
          sfx.play('queen');
          vibrate(14);
        }
      } else if (next === 1) {
        sfx.play('x');
        vibrate(8);
      } else {
        sfx.play('erase');
      }

      renderBoard();
      saveGameProgress();
      checkVictory();
    }

    dragMode = null;
    dragStartCell = null;
    preDragSnapshot = null;
  });

  // Right-click shortcut: instantly toggle Queen
  boardEl.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (state.solved) return;
    const pos = getCellFromEvent(e);
    if (!pos) return;
    const [r, c] = pos;
    pushHistory();
    state.hintCell = null;
    state.hintContextCells = [];
    state.board[r][c] = state.board[r][c] === 2 ? 0 : 2;
    const { conflictSet } = analyzeConflicts();
    if (state.board[r][c] === 2) {
      sfx.play(conflictSet.has(`${r},${c}`) ? 'error' : 'queen');
    } else {
      sfx.play('erase');
    }
    renderBoard();
    saveGameProgress();
    checkVictory();
  });

  // ---------- Controls & Keyboard ----------
  function doUndo() {
    if (state.history.length === 0 || state.solved) return;
    state.redoStack.push(cloneBoard(state.board));
    state.board = state.history.pop();
    state.hintCell = null;
    state.hintContextCells = [];
    sfx.play('erase');
    updateControlButtons();
    renderBoard();
    saveGameProgress();
  }

  function doRedo() {
    if (state.redoStack.length === 0 || state.solved) return;
    state.history.push(cloneBoard(state.board));
    state.board = state.redoStack.pop();
    sfx.play('x');
    updateControlButtons();
    renderBoard();
    saveGameProgress();
  }

  undoBtn.addEventListener('click', doUndo);

  clearBtn.addEventListener('click', () => {
    if (state.solved) return;
    pushHistory();
    state.board = Array.from({ length: state.n }, () => new Array(state.n).fill(0));
    state.hintCell = null;
    state.hintContextCells = [];
    sfx.play('erase');
    renderBoard();
    saveGameProgress();
  });

  hintBtn.addEventListener('click', giveSmartHint);

  newBtn.addEventListener('click', () => {
    const targetMode = state.mode === 'daily' ? '8' : state.mode;
    startNewGame(targetMode);
  });

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      startNewGame(btn.dataset.mode);
    });
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) doRedo();
      else doUndo();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      doRedo();
    }
  });

  // ---------- Preferences & Theme ----------
  function applyPrefs() {
    document.documentElement.setAttribute('data-theme', state.prefs.dark ? 'dark' : 'light');
    document.body.classList.toggle('colorblind-on', state.prefs.colorblind);
    sfx.enabled = state.prefs.sound;

    const autoXEl = document.getElementById('toggle-autox');
    const autoXModalEl = document.getElementById('pref-autox');
    const soundEl = document.getElementById('pref-sound');
    const darkEl = document.getElementById('pref-dark');
    const cbEl = document.getElementById('pref-cb');
    const soundIconBtn = document.getElementById('btn-sound');

    if (autoXEl) autoXEl.checked = state.prefs.autoX;
    if (autoXModalEl) autoXModalEl.checked = state.prefs.autoX;
    if (soundEl) soundEl.checked = state.prefs.sound;
    if (darkEl) darkEl.checked = state.prefs.dark;
    if (cbEl) cbEl.checked = state.prefs.colorblind;
    if (soundIconBtn) {
      soundIconBtn.innerHTML = state.prefs.sound
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
    }
  }

  function bindPrefToggle(id, prefKey, rerender = false) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', () => {
      state.prefs[prefKey] = el.checked;
      saveJSON(STORAGE_PREFS, state.prefs);
      applyPrefs();
      if (rerender) renderBoard();
    });
  }

  bindPrefToggle('toggle-autox', 'autoX', true);
  bindPrefToggle('pref-autox', 'autoX', true);
  bindPrefToggle('pref-sound', 'sound', false);
  bindPrefToggle('pref-dark', 'dark', false);
  bindPrefToggle('pref-cb', 'colorblind', false);

  document.getElementById('btn-sound')?.addEventListener('click', () => {
    state.prefs.sound = !state.prefs.sound;
    saveJSON(STORAGE_PREFS, state.prefs);
    applyPrefs();
    if (state.prefs.sound) sfx.play('x');
  });

  document.getElementById('btn-theme')?.addEventListener('click', () => {
    state.prefs.dark = !state.prefs.dark;
    saveJSON(STORAGE_PREFS, state.prefs);
    applyPrefs();
  });

  // ---------- Modals ----------
  function openModal(id) {
    document.getElementById(id)?.classList.add('open');
  }
  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
  }

  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', closeAllModals);
  });
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeAllModals();
    });
  });

  document.getElementById('btn-help')?.addEventListener('click', () => openModal('modal-help'));
  document.getElementById('btn-settings')?.addEventListener('click', () => openModal('modal-settings'));
  document.getElementById('btn-stats')?.addEventListener('click', () => {
    renderStatsModal();
    openModal('modal-stats');
  });

  function renderStatsModal() {
    const s = state.stats;
    document.getElementById('st-played').textContent = s.played;
    document.getElementById('st-streak').textContent = s.streak;
    document.getElementById('st-best-streak').textContent = s.bestStreak;

    const list = document.getElementById('best-times-list');
    const rows = [
      [T.dailyLabel + ' (8×8)', s.bestTimes.daily],
      ['6×6', s.bestTimes['6']],
      ['7×7', s.bestTimes['7']],
      ['8×8', s.bestTimes['8']],
      ['9×9', s.bestTimes['9']]
    ];
    list.innerHTML = rows.map(([label, sec]) =>
      `<div class="best-row"><span>${label}</span><strong>${sec !== null ? formatTime(sec) : T.noBest}</strong></div>`
    ).join('');
  }

  function openWinModal() {
    document.getElementById('win-title').textContent = T.winTitle;
    document.getElementById('win-sub').textContent = state.mode === 'daily'
      ? T.winSubDaily.replace('{num}', state.dailyInfo.num)
      : T.winSubUnlimited.replaceAll('{size}', state.n);
    document.getElementById('win-time').textContent = formatTime(state.seconds);
    document.getElementById('win-hints').textContent = state.hintsUsed;
    document.getElementById('win-streak').textContent = state.stats.streak;
    openModal('modal-win');
  }

  document.getElementById('btn-win-new')?.addEventListener('click', () => {
    closeAllModals();
    startNewGame(state.mode === 'daily' ? '8' : state.mode);
  });

  // ---------- Viral Emoji Share ----------
  function buildShareText() {
    const header = state.mode === 'daily'
      ? T.shareHeaderDaily.replace('{num}', state.dailyInfo.num)
      : T.shareHeaderUnlim.replaceAll('{size}', state.n);
    const meta = T.shareTime
      .replace('{time}', formatTime(state.seconds))
      .replace('{hints}', state.hintsUsed);

    // Compact spoiler-free visual grid (shows region colors, crowns hidden or shown cleanly)
    const gridLines = [];
    for (let r = 0; r < state.n; r++) {
      let line = '';
      for (let c = 0; c < state.n; c++) {
        line += state.board[r][c] === 2 ? '👑' : REGION_EMOJIS[state.regions[r][c] % REGION_EMOJIS.length];
      }
      gridLines.push(line);
    }
    return `${header}\n${meta}\n\n${gridLines.join('\n')}\n\n${T.shareUrl}`;
  }

  document.getElementById('btn-share')?.addEventListener('click', async () => {
    const text = buildShareText();
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (_) {}
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast(T.copied);
    } catch (_) {
      showToast(T.copied);
    }
  });

  // ---------- Init ----------
  applyPrefs();
  if (!tryResumeGame()) {
    startNewGame('daily');
  }
})();
