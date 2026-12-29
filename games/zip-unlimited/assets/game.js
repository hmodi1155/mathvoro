/* Number Trail Pro v2.0 - MathVoro
 * Features:
 * - Instant Backbite Hamiltonian Path Generator (5x5, 6x6, 7x7, 8x8) + Daily Seeded Mode
 * - Strategic Wall Placement
 * - Ultra-smooth Touch & Mouse Dragging + Backtracking + Arrow/WASD Keyboard controls
 * - Crisp Gradient SVG Ribbon rendering
 * - Smart Hint Engine (detects divergence or guides next cells)
 * - Ascending Pentatonic Web Audio Synth + Haptics + Confetti + Emoji Share
 * - Persistent Stats, Best Times, Auto-Save & Resume
 */

(() => {
  'use strict';

  const LANG = document.documentElement.lang === 'es' ? 'es' : 'en';

  const I18N = {
    en: {
      dailyLabel: 'Daily Trail',
      unlimitedLabel: 'Unlimited',
      readyMsg: 'Drag from 1 to connect every number in order and fill every square.',
      errOrder: 'Connect checkpoint {next} before visiting {got}!',
      errWall: 'A wall blocks that move!',
      errFinishFull: 'Fill every empty square before ending at {max}!',
      hintBacktrack: 'Hint: Your path went off-track! Tap Hint again to rewind to the highlighted square.',
      hintNext: 'Hint: Continue toward the highlighted square (tap Hint again to auto-step).',
      winBanner: 'Trail complete! Every square connected!',
      winTitle: 'Trail Complete!',
      winSubDaily: 'Daily Number Trail #{num} completed',
      winSubUnlimited: '{size}×{size} Unlimited trail completed',
      copied: 'Result copied to clipboard!',
      noBest: '—',
      cellsLabel: '{cur} / {tot} cells',
      shareDaily: '⚡ Number Trail — Daily #{num}',
      shareUnlim: '⚡ Number Trail ({size}×{size})',
      shareMeta: '⏱️ {time} | 💡 {hints} hints',
      shareUrl: 'https://mathvoro.com/games/zip-unlimited/'
    },
    es: {
      dailyLabel: 'Camino diario',
      unlimitedLabel: 'Ilimitado',
      readyMsg: 'Arrastra desde el 1 para unir cada número en orden y llenar todo el tablero.',
      errOrder: '¡Conecta el número {next} antes de ir al {got}!',
      errWall: '¡Hay un muro bloqueando ese paso!',
      errFinishFull: '¡Llena todas las casillas vacías antes de terminar en el {max}!',
      hintBacktrack: 'Pista: Te desviaste del camino. Toca Pista de nuevo para volver a la casilla resaltada.',
      hintNext: 'Pista: Avanza hacia la casilla resaltada (toca Pista otra vez para avanzar).',
      winBanner: '¡Camino completado! ¡Todas las casillas conectadas!',
      winTitle: '¡Camino completado!',
      winSubDaily: 'Number Trail diario #{num} completado',
      winSubUnlimited: 'Camino ilimitado {size}×{size} completado',
      copied: '¡Resultado copiado al portapapeles!',
      noBest: '—',
      cellsLabel: '{cur} / {tot} casillas',
      shareDaily: '⚡ Number Trail — Diario #{num}',
      shareUnlim: '⚡ Number Trail ({size}×{size})',
      shareMeta: '⏱️ {time} | 💡 {hints} pistas',
      shareUrl: 'https://mathvoro.com/es/games/zip-unlimited/'
    }
  };

  const T = I18N[LANG];

  // ---------- Seeded PRNG ----------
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
    const seed = (y * 10000 + (now.getMonth() + 1) * 100 + now.getDate()) ^ 0x5A17C3;
    return { key, num, seed };
  }

  // ---------- Pentatonic Sound Engine ----------
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00];
    }
    init() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    play(type, step = 0) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      if (type === 'step') {
        const freq = this.scale[step % this.scale.length];
        this._tone(freq, 0.055, 'sine', 0.06, now);
      } else if (type === 'back') {
        this._tone(280, 0.045, 'triangle', 0.045, now);
      } else if (type === 'checkpoint') {
        this._tone(659.25, 0.08, 'sine', 0.09, now);
        this._tone(987.77, 0.12, 'sine', 0.08, now + 0.05);
      } else if (type === 'error') {
        this._tone(185, 0.11, 'sawtooth', 0.055, now);
      } else if (type === 'hint') {
        this._tone(587.33, 0.08, 'sine', 0.07, now);
        this._tone(783.99, 0.11, 'sine', 0.07, now + 0.06);
      } else if (type === 'win') {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this._tone(f, 0.24, 'sine', 0.095, now + i * 0.075);
        });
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
  function vibrate(ms = 10) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (_) {}
    }
  }

  // ---------- Backbite Hamiltonian Path Puzzle Generator ----------
  function edgeKey(a, b) {
    return a < b ? `${a}-${b}` : `${b}-${a}`;
  }

  function generateZipPuzzle(n, seed = null) {
    const rng = seed !== null ? mulberry32(seed) : Math.random;
    const total = n * n;

    // 1. Initialize snake Hamiltonian path (indices 0 .. total-1)
    let path = [];
    for (let r = 0; r < n; r++) {
      if (r % 2 === 0) {
        for (let c = 0; c < n; c++) path.push(r * n + c);
      } else {
        for (let c = n - 1; c >= 0; c--) path.push(r * n + c);
      }
    }

    const posOf = new Int32Array(total);
    for (let i = 0; i < total; i++) posOf[path[i]] = i;

    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

    // 2. Backbite Markov Chain mixing
    const iterations = total * 45;
    for (let iter = 0; iter < iterations; iter++) {
      const useEnd = rng() < 0.5;
      const tipIdx = useEnd ? total - 1 : 0;
      const tipCell = path[tipIdx];
      const r = Math.floor(tipCell / n);
      const c = tipCell % n;

      const neighbors = [];
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
          const nCell = nr * n + nc;
          const nPos = posOf[nCell];
          if (useEnd && nPos < total - 2) neighbors.push(nPos);
          else if (!useEnd && nPos > 1) neighbors.push(nPos);
        }
      }
      if (neighbors.length === 0) continue;

      const j = neighbors[Math.floor(rng() * neighbors.length)];

      if (useEnd) {
        // Reverse path[j+1 .. total-1]
        let l = j + 1, hi = total - 1;
        while (l < hi) {
          const tmp = path[l];
          path[l] = path[hi];
          path[hi] = tmp;
          posOf[path[l]] = l;
          posOf[path[hi]] = hi;
          l++;
          hi--;
        }
      } else {
        // Reverse path[0 .. j-1]
        let l = 0, hi = j - 1;
        while (l < hi) {
          const tmp = path[l];
          path[l] = path[hi];
          path[hi] = tmp;
          posOf[path[l]] = l;
          posOf[path[hi]] = hi;
          l++;
          hi--;
        }
      }
    }

    // 3. Place numbered checkpoints along the path
    const targetCount = n === 5 ? 6 : n === 6 ? 8 : n === 7 ? 10 : 12;
    const checkpoints = {}; // cellIndex -> number (1..K)
    const cpIndices = [0];

    for (let k = 1; k < targetCount - 1; k++) {
      const ideal = Math.round((k * (total - 1)) / (targetCount - 1));
      const jitter = Math.floor((rng() - 0.5) * 3);
      let idx = Math.max(cpIndices[cpIndices.length - 1] + 2, Math.min(total - 2, ideal + jitter));
      if (idx > cpIndices[cpIndices.length - 1] && idx < total - 1) {
        cpIndices.push(idx);
      }
    }
    cpIndices.push(total - 1);

    cpIndices.forEach((pIdx, i) => {
      checkpoints[path[pIdx]] = i + 1;
    });

    // 4. Add strategic walls on non-path adjacent edges
    const pathEdges = new Set();
    for (let i = 0; i < total - 1; i++) {
      pathEdges.add(edgeKey(path[i], path[i + 1]));
    }

    const nonPathEdges = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const a = r * n + c;
        if (c + 1 < n) {
          const b = r * n + (c + 1);
          const ek = edgeKey(a, b);
          if (!pathEdges.has(ek)) nonPathEdges.push(ek);
        }
        if (r + 1 < n) {
          const b = (r + 1) * n + c;
          const ek = edgeKey(a, b);
          if (!pathEdges.has(ek)) nonPathEdges.push(ek);
        }
      }
    }

    // Shuffle nonPathEdges and pick a tasteful subset of walls
    for (let i = nonPathEdges.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [nonPathEdges[i], nonPathEdges[j]] = [nonPathEdges[j], nonPathEdges[i]];
    }
    const wallCount = n === 5 ? 4 : n === 6 ? 7 : n === 7 ? 10 : 14;
    const walls = nonPathEdges.slice(0, Math.min(wallCount, nonPathEdges.length));

    return {
      n,
      solution: path,
      checkpoints,
      maxNum: cpIndices.length,
      walls
    };
  }

  // ---------- Confetti ----------
  function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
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
      if (alive && frame < 160) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(tick);
  }

  // ---------- Storage ----------
  const STORAGE_STATS = 'mv_zip_pro_stats_v2';
  const STORAGE_PREFS = 'mv_zip_pro_prefs_v2';
  const STORAGE_SAVE = 'mv_zip_pro_save_v2';

  const defaultStats = {
    played: 0,
    won: 0,
    streak: 0,
    bestStreak: 0,
    dailyCompleted: {},
    bestTimes: { daily: null, 5: null, 6: null, 7: null, 8: null }
  };

  const defaultPrefs = { sound: true, dark: false };

  function loadJSON(key, fb) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? { ...fb, ...JSON.parse(raw) } : { ...fb };
    } catch (_) { return { ...fb }; }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  // ---------- State ----------
  const state = {
    mode: 'daily', // 'daily' | '5' | '6' | '7' | '8'
    n: 6,
    solution: [],
    checkpoints: {},
    maxNum: 8,
    wallSet: new Set(),
    userPath: [],
    history: [],
    seconds: 0,
    timerId: null,
    solved: false,
    hintsUsed: 0,
    hintCell: null,
    hintAction: null,
    dailyInfo: getTodayInfo(),
    stats: loadJSON(STORAGE_STATS, defaultStats),
    prefs: loadJSON(STORAGE_PREFS, defaultPrefs)
  };

  let isDragging = false;
  let preDragPath = null;

  // ---------- DOM ----------
  const boardWrap = document.getElementById('board-wrap');
  const gridEl = document.getElementById('board-grid');
  const nodeLayerEl = document.getElementById('node-layer');
  const pathLineEl = document.getElementById('path-polyline');
  const pathSvgEl = document.getElementById('path-svg');
  const progressFillEl = document.getElementById('progress-fill');
  const cellsCountEl = document.getElementById('cells-count');
  const timerEl = document.getElementById('hud-timer');
  const streakEl = document.getElementById('hud-streak');
  const modeBadgeEl = document.getElementById('hud-mode-badge');
  const statusEl = document.getElementById('status-banner');
  const undoBtn = document.getElementById('btn-undo');
  const clearBtn = document.getElementById('btn-clear');
  const hintBtn = document.getElementById('btn-hint');
  const newBtn = document.getElementById('btn-new');
  const toastEl = document.getElementById('toast');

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

  function isAdjacent(a, b) {
    const n = state.n;
    const ra = Math.floor(a / n), ca = a % n;
    const rb = Math.floor(b / n), cb = b % n;
    return Math.abs(ra - rb) + Math.abs(ca - cb) === 1;
  }

  function hasWall(a, b) {
    return state.wallSet.has(edgeKey(a, b));
  }

  function getHighestReachedCheckpoint() {
    let highest = 0;
    for (const cell of state.userPath) {
      const cp = state.checkpoints[cell];
      if (cp && cp > highest) highest = cp;
    }
    return highest;
  }

  function pushHistory(snapshot = null) {
    state.history.push(snapshot ? snapshot.slice() : state.userPath.slice());
    if (state.history.length > 100) state.history.shift();
    updateButtons();
  }

  function updateButtons() {
    undoBtn.disabled = state.history.length === 0 || state.solved;
    clearBtn.disabled = state.userPath.length <= 1 || state.solved;
    hintBtn.disabled = state.solved;
  }

  // ---------- Build Static Grid Once Per Puzzle ----------
  function buildBoardDOM() {
    const n = state.n;
    gridEl.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    gridEl.style.gridTemplateRows = `repeat(${n}, 1fr)`;
    nodeLayerEl.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    nodeLayerEl.style.gridTemplateRows = `repeat(${n}, 1fr)`;
    pathSvgEl.setAttribute('viewBox', `0 0 ${n * 100} ${n * 100}`);

    const gridFrag = document.createDocumentFragment();
    const nodeFrag = document.createDocumentFragment();

    for (let i = 0; i < n * n; i++) {
      const r = Math.floor(i / n);
      const c = i % n;

      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.idx = i;

      if (r > 0 && state.wallSet.has(edgeKey(i, i - n))) cell.classList.add('w-top');
      if (c < n - 1 && state.wallSet.has(edgeKey(i, i + 1))) cell.classList.add('w-right');
      if (r < n - 1 && state.wallSet.has(edgeKey(i, i + n))) cell.classList.add('w-bottom');
      if (c > 0 && state.wallSet.has(edgeKey(i, i - 1))) cell.classList.add('w-left');

      gridFrag.appendChild(cell);

      const slot = document.createElement('div');
      slot.className = 'node-slot';
      slot.dataset.idx = i;
      if (state.checkpoints[i]) {
        const badge = document.createElement('div');
        badge.className = 'node-badge';
        badge.textContent = state.checkpoints[i];
        slot.appendChild(badge);
      }
      nodeFrag.appendChild(slot);
    }

    gridEl.innerHTML = '';
    gridEl.appendChild(gridFrag);
    nodeLayerEl.innerHTML = '';
    nodeLayerEl.appendChild(nodeFrag);
  }

  // ---------- Render Dynamic Path & Nodes ----------
  function renderPath() {
    const n = state.n;
    const total = n * n;
    const visitedSet = new Set(state.userPath);
    const tip = state.userPath[state.userPath.length - 1];
    const highestCp = getHighestReachedCheckpoint();

    // Update SVG Polyline
    const pts = state.userPath.map(idx => {
      const r = Math.floor(idx / n);
      const c = idx % n;
      return `${c * 100 + 50},${r * 100 + 50}`;
    }).join(' ');
    pathLineEl.setAttribute('points', pts);
    pathLineEl.setAttribute('stroke-width', n >= 8 ? '38' : '42');

    // Update Cell classes
    const cells = gridEl.children;
    for (let i = 0; i < cells.length; i++) {
      cells[i].classList.toggle('visited', visitedSet.has(i));
      cells[i].classList.toggle('hint-cell', state.hintCell === i);
    }

    // Update Nodes & Active Tip Ring
    const slots = nodeLayerEl.children;
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const existingTip = slot.querySelector('.tip-ring');
      if (existingTip) existingTip.remove();

      const badge = slot.querySelector('.node-badge');
      if (badge) {
        const num = state.checkpoints[i];
        badge.classList.toggle('reached', visitedSet.has(i));
        badge.classList.toggle('next-target', num === highestCp + 1);
      } else if (i === tip && !state.solved) {
        const ring = document.createElement('div');
        ring.className = 'tip-ring';
        slot.appendChild(ring);
      }
    }

    // Progress
    const pct = Math.round((state.userPath.length / total) * 100);
    progressFillEl.style.width = `${pct}%`;
    cellsCountEl.textContent = T.cellsLabel
      .replace('{cur}', state.userPath.length)
      .replace('{tot}', total);

    updateButtons();
  }

  function flashCellError(idx, msg) {
    const cell = gridEl.children[idx];
    if (cell) {
      cell.classList.remove('shake-err');
      void cell.offsetWidth;
      cell.classList.add('shake-err');
      setTimeout(() => cell.classList.remove('shake-err'), 300);
    }
    setStatus(msg, 'error');
    sfx.play('error');
    vibrate(25);
  }

  // ---------- Movement Logic ----------
  function tryStepTo(targetIdx) {
    if (state.solved) return false;
    const path = state.userPath;
    const tip = path[path.length - 1];
    if (targetIdx === tip) return false;

    // Backtrack if stepping onto previous cell in path
    if (path.length >= 2 && path[path.length - 2] === targetIdx) {
      path.pop();
      state.hintCell = null;
      state.hintAction = null;
      sfx.play('back');
      vibrate(6);
      setStatus(T.readyMsg, '');
      renderPath();
      return true;
    }

    // Must be adjacent
    if (!isAdjacent(tip, targetIdx)) return false;

    // Check wall
    if (hasWall(tip, targetIdx)) {
      flashCellError(targetIdx, T.errWall);
      return false;
    }

    // If already visited earlier in path, ignore during drag (handled by click-to-rewind)
    if (path.includes(targetIdx)) return false;

    // Check checkpoint order
    const highestCp = getHighestReachedCheckpoint();
    const targetCp = state.checkpoints[targetIdx];
    if (targetCp) {
      if (targetCp !== highestCp + 1) {
        flashCellError(
          targetIdx,
          T.errOrder.replace('{next}', highestCp + 1).replace('{got}', targetCp)
        );
        return false;
      }
      // If it's the final number, must have filled all other squares
      if (targetCp === state.maxNum && path.length < state.n * state.n - 1) {
        flashCellError(targetIdx, T.errFinishFull.replace('{max}', state.maxNum));
        return false;
      }
    }

    // Valid step!
    path.push(targetIdx);
    state.hintCell = null;
    state.hintAction = null;

    if (targetCp) {
      sfx.play('checkpoint');
      vibrate(14);
    } else {
      sfx.play('step', path.length);
      vibrate(7);
    }

    setStatus(T.readyMsg, '');
    renderPath();
    checkVictory();
    return true;
  }

  function checkVictory() {
    const total = state.n * state.n;
    const tip = state.userPath[state.userPath.length - 1];
    if (state.userPath.length === total && state.checkpoints[tip] === state.maxNum) {
      state.solved = true;
      stopTimer();
      setStatus(T.winBanner, 'success');
      sfx.play('win');
      vibrate([20, 35, 25]);
      renderPath();
      recordWin();
      saveProgress();
      setTimeout(() => {
        launchConfetti();
        openWinModal();
      }, 360);
    }
  }

  // ---------- Pointer & Keyboard Input ----------
  function getCellIdxFromEvent(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el) return null;
    const cell = el.closest('.cell');
    if (!cell || !gridEl.contains(cell)) return null;
    return parseInt(cell.dataset.idx, 10);
  }

  boardWrap.addEventListener('pointerdown', (e) => {
    if (state.solved) return;
    const idx = getCellIdxFromEvent(e);
    if (idx === null) return;
    e.preventDefault();

    preDragPath = state.userPath.slice();
    const posInPath = state.userPath.indexOf(idx);

    if (posInPath !== -1) {
      // Tap/hold on any cell already in path -> truncate to it & start dragging from there!
      if (posInPath < state.userPath.length - 1) {
        state.userPath = state.userPath.slice(0, posInPath + 1);
        state.hintCell = null;
        sfx.play('back');
        renderPath();
      }
      isDragging = true;
    } else {
      // If tapping directly on an adjacent cell to tip, step into it & allow continuing drag
      if (tryStepTo(idx)) {
        isDragging = true;
      }
    }
  });

  boardWrap.addEventListener('pointermove', (e) => {
    if (!isDragging || state.solved) return;
    const idx = getCellIdxFromEvent(e);
    if (idx === null) return;
    tryStepTo(idx);
  });

  window.addEventListener('pointerup', () => {
    if (!isDragging) return;
    isDragging = false;
    if (preDragPath && JSON.stringify(preDragPath) !== JSON.stringify(state.userPath)) {
      pushHistory(preDragPath);
      saveProgress();
    }
    preDragPath = null;
  });

  window.addEventListener('keydown', (e) => {
    if (state.solved) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      doUndo();
      return;
    }
    const tip = state.userPath[state.userPath.length - 1];
    const n = state.n;
    const r = Math.floor(tip / n), c = tip % n;
    let nr = r, nc = c;
    if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') nr--;
    else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') nr++;
    else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') nc--;
    else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') nc++;
    else return;

    e.preventDefault();
    if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
      const snap = state.userPath.slice();
      if (tryStepTo(nr * n + nc)) {
        pushHistory(snap);
        saveProgress();
      }
    }
  });

  // ---------- Smart Hint Engine ----------
  function giveSmartHint() {
    if (state.solved) return;

    // Find longest matching prefix with solution
    let matchLen = 0;
    while (
      matchLen < state.userPath.length &&
      matchLen < state.solution.length &&
      state.userPath[matchLen] === state.solution[matchLen]
    ) {
      matchLen++;
    }

    // Case 1: User diverged from solution
    if (matchLen < state.userPath.length) {
      const rewindCell = state.solution[matchLen - 1];
      if (state.hintCell === rewindCell && state.hintAction === 'rewind') {
        pushHistory();
        state.userPath = state.userPath.slice(0, matchLen);
        state.hintCell = null;
        state.hintAction = null;
        sfx.play('back');
        renderPath();
        saveProgress();
        return;
      }
      state.hintCell = rewindCell;
      state.hintAction = 'rewind';
      state.hintsUsed++;
      setStatus(T.hintBacktrack, 'hint');
      sfx.play('hint');
      renderPath();
      return;
    }

    // Case 2: User is on track; point to next cell
    if (matchLen < state.solution.length) {
      const nextCell = state.solution[matchLen];
      if (state.hintCell === nextCell && state.hintAction === 'step') {
        pushHistory();
        tryStepTo(nextCell);
        saveProgress();
        return;
      }
      state.hintCell = nextCell;
      state.hintAction = 'step';
      state.hintsUsed++;
      setStatus(T.hintNext, 'hint');
      sfx.play('hint');
      renderPath();
    }
  }

  // ---------- Controls ----------
  function doUndo() {
    if (state.history.length === 0 || state.solved) return;
    state.userPath = state.history.pop();
    state.hintCell = null;
    sfx.play('back');
    renderPath();
    saveProgress();
  }

  undoBtn.addEventListener('click', doUndo);

  clearBtn.addEventListener('click', () => {
    if (state.solved || state.userPath.length <= 1) return;
    pushHistory();
    state.userPath = [state.solution[0]];
    state.hintCell = null;
    sfx.play('back');
    setStatus(T.readyMsg, '');
    renderPath();
    saveProgress();
  });

  hintBtn.addEventListener('click', giveSmartHint);

  newBtn.addEventListener('click', () => {
    startNewGame(state.mode === 'daily' ? '6' : state.mode);
  });

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => startNewGame(btn.dataset.mode));
  });

  // ---------- Timer & Stats ----------
  function startTimer() {
    stopTimer();
    if (state.solved) return;
    state.timerId = setInterval(() => {
      if (!document.hidden && !state.solved) {
        state.seconds++;
        timerEl.textContent = formatTime(state.seconds);
        if (state.seconds % 5 === 0) saveProgress();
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
    modeBadgeEl.textContent = state.mode === 'daily'
      ? `${T.dailyLabel} #${state.dailyInfo.num}`
      : `${state.n}×${state.n} ${T.unlimitedLabel}`;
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
      s.dailyCompleted[state.dailyInfo.key] = { time: state.seconds, hints: state.hintsUsed };
    }
    saveJSON(STORAGE_STATS, s);
    updateHUD();
  }

  function saveProgress() {
    saveJSON(STORAGE_SAVE, {
      mode: state.mode,
      n: state.n,
      solution: state.solution,
      checkpoints: state.checkpoints,
      maxNum: state.maxNum,
      walls: Array.from(state.wallSet),
      userPath: state.userPath,
      seconds: state.seconds,
      solved: state.solved,
      hintsUsed: state.hintsUsed,
      dailyKey: state.dailyInfo.key
    });
  }

  function tryResume() {
    try {
      const raw = localStorage.getItem(STORAGE_SAVE);
      if (!raw) return false;
      const saved = JSON.parse(raw);
      if (!saved || !saved.solution || !saved.userPath) return false;
      if (saved.mode === 'daily' && saved.dailyKey !== state.dailyInfo.key) return false;

      state.mode = saved.mode;
      state.n = saved.n;
      state.solution = saved.solution;
      state.checkpoints = saved.checkpoints;
      state.maxNum = saved.maxNum;
      state.wallSet = new Set(saved.walls || []);
      state.userPath = saved.userPath;
      state.seconds = saved.seconds || 0;
      state.solved = Boolean(saved.solved);
      state.hintsUsed = saved.hintsUsed || 0;
      state.history = [];

      syncModeTabs();
      updateHUD();
      buildBoardDOM();
      renderPath();
      setStatus(state.solved ? T.winBanner : T.readyMsg, state.solved ? 'success' : '');
      if (!state.solved) startTimer();
      return true;
    } catch (_) {
      return false;
    }
  }

  function startNewGame(mode = state.mode) {
    state.mode = mode;
    state.dailyInfo = getTodayInfo();
    state.n = mode === 'daily' ? 6 : parseInt(mode, 10);
    const seed = mode === 'daily' ? state.dailyInfo.seed : null;

    const p = generateZipPuzzle(state.n, seed);
    state.solution = p.solution;
    state.checkpoints = p.checkpoints;
    state.maxNum = p.maxNum;
    state.wallSet = new Set(p.walls);
    state.userPath = [p.solution[0]];
    state.history = [];
    state.seconds = 0;
    state.solved = false;
    state.hintsUsed = 0;
    state.hintCell = null;
    state.hintAction = null;

    syncModeTabs();
    updateHUD();
    buildBoardDOM();
    setStatus(T.readyMsg, '');
    renderPath();
    saveProgress();
    startTimer();
  }

  function syncModeTabs() {
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === state.mode);
    });
  }

  // ---------- Preferences & Modals ----------
  function applyPrefs() {
    document.documentElement.setAttribute('data-theme', state.prefs.dark ? 'dark' : 'light');
    sfx.enabled = state.prefs.sound;
    const soundBtn = document.getElementById('btn-sound');
    if (soundBtn) {
      soundBtn.innerHTML = state.prefs.sound
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
    }
  }

  document.getElementById('btn-sound')?.addEventListener('click', () => {
    state.prefs.sound = !state.prefs.sound;
    saveJSON(STORAGE_PREFS, state.prefs);
    applyPrefs();
    if (state.prefs.sound) sfx.play('step', 4);
  });

  document.getElementById('btn-theme')?.addEventListener('click', () => {
    state.prefs.dark = !state.prefs.dark;
    saveJSON(STORAGE_PREFS, state.prefs);
    applyPrefs();
  });

  function openModal(id) { document.getElementById(id)?.classList.add('open'); }
  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
  }

  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeAllModals));
  document.querySelectorAll('.modal-backdrop').forEach(b => {
    b.addEventListener('click', e => { if (e.target === b) closeAllModals(); });
  });

  document.getElementById('btn-help')?.addEventListener('click', () => openModal('modal-help'));
  document.getElementById('btn-stats')?.addEventListener('click', () => {
    const s = state.stats;
    document.getElementById('st-played').textContent = s.played;
    document.getElementById('st-streak').textContent = s.streak;
    document.getElementById('st-best-streak').textContent = s.bestStreak;
    const rows = [
      [T.dailyLabel + ' (6×6)', s.bestTimes.daily],
      ['5×5', s.bestTimes['5']],
      ['6×6', s.bestTimes['6']],
      ['7×7', s.bestTimes['7']],
      ['8×8', s.bestTimes['8']]
    ];
    document.getElementById('best-times-list').innerHTML = rows.map(([l, sec]) =>
      `<div class="best-row"><span>${l}</span><strong>${sec !== null ? formatTime(sec) : T.noBest}</strong></div>`
    ).join('');
    openModal('modal-stats');
  });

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
    startNewGame(state.mode === 'daily' ? '6' : state.mode);
  });

  // ---------- Share ----------
  document.getElementById('btn-share')?.addEventListener('click', async () => {
    const header = state.mode === 'daily'
      ? T.shareDaily.replace('{num}', state.dailyInfo.num)
      : T.shareUnlim.replaceAll('{size}', state.n);
    const meta = T.shareMeta
      .replace('{time}', formatTime(state.seconds))
      .replace('{hints}', state.hintsUsed);

    const lines = [];
    for (let r = 0; r < state.n; r++) {
      let row = '';
      for (let c = 0; c < state.n; c++) {
        const idx = r * state.n + c;
        row += state.checkpoints[idx] ? '🔵' : '🟦';
      }
      lines.push(row);
    }
    const text = `${header}\n${meta}\n\n${lines.join('\n')}\n\n${T.shareUrl}`;
    if (navigator.share) {
      try { await navigator.share({ text }); return; } catch (_) {}
    }
    try { await navigator.clipboard.writeText(text); } catch (_) {}
    showToast(T.copied);
  });

  // ---------- Init ----------
  applyPrefs();
  if (!tryResume()) {
    startNewGame('daily');
  }
})();
