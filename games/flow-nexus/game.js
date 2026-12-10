(() => {
  'use strict';

  const LANG = (document.documentElement.lang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  const STORAGE_KEY = 'mv_flow_nexus_v1';
  const TOTAL_LEVELS = 24;
  const CANVAS_SIZE = 448;

  const COLORS = [
    '#22d3ee', // cyan
    '#f472b6', // pink
    '#fbbf24', // amber
    '#34d399', // emerald
    '#a78bfa', // violet
    '#fb7185', // coral
    '#38bdf8', // sky
    '#a3e635', // lime
  ];

  const I18N = {
    en: {
      soundOn: 'Sound: On',
      soundOff: 'Sound: Off',
      level: 'Level',
      endless: 'Endless',
      flows: 'Flows',
      fill: 'Board',
      winEyebrow: 'NEXUS LOCKED · 100% FILL',
      winTitle: 'Circuit Complete!',
      winCopy: 'All color nodes linked with zero crossings and full grid coverage.',
      nextLevel: 'Next Level →',
      nextEndless: 'Next Board →',
      replay: 'Replay',
      tip: 'Drag from any glowing node to its matching color twin without crossing pipes. Fill 100% of the grid to lock the Nexus!',
      needFill: 'All pairs linked! Fill the remaining empty cells to reach 100% Nexus Lock.',
    },
    es: {
      soundOn: 'Sonido: Sí',
      soundOff: 'Sonido: No',
      level: 'Nivel',
      endless: 'Infinito',
      flows: 'Flujos',
      fill: 'Tablero',
      winEyebrow: 'NEXO SELLADO · 100% LLENO',
      winTitle: '¡Circuito completado!',
      winCopy: 'Todos los pares conectados sin cruces y cubriendo toda la cuadrícula.',
      nextLevel: 'Siguiente nivel →',
      nextEndless: 'Siguiente tablero →',
      replay: 'Repetir',
      tip: 'Arrastra desde cualquier nodo brillante hasta su pareja del mismo color sin cruzar tuberías. ¡Llena el 100% del tablero!',
      needFill: '¡Todos los pares unidos! Cubre las casillas vacías restantes para completar el 100%.',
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
    const tone = (freq, dur, type = 'sine', gainVal = 0.06, delay = 0) => {
      const c = ensure();
      if (!c) return;
      const now = c.currentTime + delay;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(gainVal, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    };
    return {
      step: (len) => tone(300 + Math.min(20, len) * 24, 0.045, 'sine', 0.045),
      link: (idx) => {
        const base = 440 + idx * 55;
        tone(base, 0.1, 'triangle', 0.075);
        tone(base * 1.25, 0.14, 'sine', 0.075, 0.05);
      },
      hint: () => { tone(620, 0.1, 'sine', 0.06); tone(930, 0.15, 'triangle', 0.06, 0.06); },
      win: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, i * 0.075)),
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

  // Generate 100% valid full-grid Hamiltonian partition via Backbite Markov Chain
  function generateFlowPuzzle(size, colorCount, seed) {
    const rng = mulberry32(seed);
    // Start with serpentine Hamiltonian path
    let path = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        path.push([r, r % 2 === 0 ? c : size - 1 - c]);
      }
    }

    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const backbite = () => {
      const useStart = rng() < 0.5;
      const [er, ec] = useStart ? path[0] : path[path.length - 1];
      const nbrs = [];
      for (const [dr, dc] of dirs) {
        const nr = er + dr;
        const nc = ec + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) nbrs.push([nr, nc]);
      }
      const pick = nbrs[Math.floor(rng() * nbrs.length)];
      const idx = path.findIndex(([r, c]) => r === pick[0] && c === pick[1]);
      if (useStart) {
        if (idx <= 1) return;
        const rev = path.slice(0, idx).reverse();
        path = rev.concat(path.slice(idx));
      } else {
        if (idx >= path.length - 2) return;
        const rev = path.slice(idx + 1).reverse();
        path = path.slice(0, idx + 1).concat(rev);
      }
    };

    for (let step = 0; step < size * size * 18; step++) backbite();

    // Split Hamiltonian path into colorCount segments with non-adjacent endpoints
    const total = size * size;
    let bestSplit = null;

    for (let tries = 0; tries < 60; tries++) {
      const cuts = [0];
      let remaining = total;
      for (let k = 0; k < colorCount - 1; k++) {
        const leftColors = colorCount - 1 - k;
        const minLen = 3;
        const maxLen = Math.min(remaining - leftColors * minLen, Math.ceil((total / colorCount) * 1.55));
        const len = minLen + Math.floor(rng() * Math.max(1, maxLen - minLen + 1));
        cuts.push(cuts[cuts.length - 1] + len);
        remaining -= len;
      }
      cuts.push(total);

      const segs = [];
      let adjBad = 0;
      for (let k = 0; k < colorCount; k++) {
        const seg = path.slice(cuts[k], cuts[k + 1]);
        const s = seg[0];
        const e = seg[seg.length - 1];
        if (Math.abs(s[0] - e[0]) + Math.abs(s[1] - e[1]) <= 1) adjBad++;
        segs.push(seg);
      }

      if (adjBad === 0) { bestSplit = segs; break; }
      if (!bestSplit) bestSplit = segs;
      for (let m = 0; m < 12; m++) backbite();
    }

    const endpoints = bestSplit.map((seg, idx) => ({
      color: idx,
      a: seg[0],
      b: seg[seg.length - 1],
    }));

    return { size, colorCount, solution: bestSplit, endpoints, seed };
  }

  function levelSpec(lvl) {
    if (lvl <= 8) return { size: 5, colors: lvl <= 3 ? 4 : 5 };
    if (lvl <= 16) return { size: 6, colors: lvl <= 12 ? 5 : 6 };
    return { size: 7, colors: lvl <= 20 ? 6 : 7 };
  }

  const defaultState = () => ({
    mode: 'campaign', // 'campaign' | 'endless'
    currentLevel: 1,
    unlockedLevel: 1,
    stars: {},
    endlessSize: 5,
    streak: 0,
    bestStreak: 0,
    totalSolved: 0,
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
  let userPaths = []; // array of arrays of [r, c], indexed by color
  let drawingColor = -1;
  let moves = 0;
  let hintsUsed = 0;
  let solved = false;

  const $ = (id) => document.getElementById(id);
  const canvas = $('fn-canvas');
  const ctx = canvas.getContext('2d');

  function saveState() {
    try {
      state.activeRun = puzzle && !solved ? {
        mode: state.mode,
        level: state.currentLevel,
        size: puzzle.size,
        colors: puzzle.colorCount,
        seed: puzzle.seed,
        userPaths,
        moves,
        hintsUsed,
      } : null;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }

  function endpointAt(r, c) {
    for (const ep of puzzle.endpoints) {
      if ((ep.a[0] === r && ep.a[1] === c) || (ep.b[0] === r && ep.b[1] === c)) return ep.color;
    }
    return -1;
  }

  function isColorComplete(color) {
    const p = userPaths[color];
    if (!p || p.length < 2) return false;
    const ep = puzzle.endpoints[color];
    const s = p[0];
    const e = p[p.length - 1];
    const matchAB = s[0] === ep.a[0] && s[1] === ep.a[1] && e[0] === ep.b[0] && e[1] === ep.b[1];
    const matchBA = s[0] === ep.b[0] && s[1] === ep.b[1] && e[0] === ep.a[0] && e[1] === ep.a[1];
    return matchAB || matchBA;
  }

  function countStats() {
    let linked = 0;
    const occupied = new Set();
    for (let k = 0; k < puzzle.colorCount; k++) {
      if (isColorComplete(k)) linked += 1;
      const p = userPaths[k] || [];
      for (const [r, c] of p) occupied.add(`${r},${c}`);
      const ep = puzzle.endpoints[k];
      occupied.add(`${ep.a[0]},${ep.a[1]}`);
      occupied.add(`${ep.b[0]},${ep.b[1]}`);
    }
    const pct = Math.round((occupied.size / (puzzle.size * puzzle.size)) * 100);
    return { linked, pct };
  }

  function totalStars() {
    return Object.values(state.stars).reduce((a, b) => a + Number(b || 0), 0);
  }

  function updateHUD() {
    const { linked, pct } = countStats();
    $('hud-solved').textContent = String(state.totalSolved);
    $('hud-stars').textContent = `${totalStars()}/${TOTAL_LEVELS * 3}`;
    $('hud-streak').textContent = String(state.streak);
    $('hud-best').textContent = String(state.bestStreak);
    $('hud-levels-pill').textContent = `${Object.keys(state.stars).length}/${TOTAL_LEVELS}`;
    $('btn-mute').textContent = state.muted ? I18N.soundOff : I18N.soundOn;
    $('btn-mute').setAttribute('aria-pressed', String(state.muted));

    const isEndless = state.mode === 'endless';
    $('tab-campaign').classList.toggle('is-active', !isEndless);
    $('tab-endless').classList.toggle('is-active', isEndless);
    $('sizes-bar').hidden = !isEndless;

    $('info-title').textContent = isEndless
      ? `${I18N.endless} · ${puzzle.size}×${puzzle.size}`
      : `${I18N.level} ${state.currentLevel}/${TOTAL_LEVELS} · ${puzzle.size}×${puzzle.size}`;
    $('info-flows').textContent = `${I18N.flows}: ${linked}/${puzzle.colorCount}`;
    $('info-fill').textContent = `${I18N.fill}: ${pct}%`;

    document.querySelectorAll('[data-size]').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.size) === state.endlessSize);
    });

    if (linked === puzzle.colorCount && pct < 100) {
      $('fn-tip').textContent = I18N.needFill;
    } else {
      $('fn-tip').textContent = I18N.tip;
    }
  }

  function draw() {
    const n = puzzle.size;
    const cell = CANVAS_SIZE / n;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Subtle colored cell tints along paths
    for (let k = 0; k < puzzle.colorCount; k++) {
      const col = COLORS[k % COLORS.length];
      ctx.fillStyle = col + '18';
      for (const [r, c] of userPaths[k]) {
        ctx.fillRect(c * cell + 2, r * cell + 2, cell - 4, cell - 4);
      }
    }

    // Grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < n; i++) {
      ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, CANVAS_SIZE); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(CANVAS_SIZE, i * cell); ctx.stroke();
    }

    // Drawn pipes
    for (let k = 0; k < puzzle.colorCount; k++) {
      const p = userPaths[k];
      if (!p || p.length < 2) continue;
      const col = COLORS[k % COLORS.length];
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(12, cell * 0.3);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = col;
      ctx.shadowBlur = isColorComplete(k) ? 16 : 6;
      ctx.beginPath();
      p.forEach(([r, c], idx) => {
        const x = (c + 0.5) * cell;
        const y = (r + 0.5) * cell;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Nodes
    const nodeR = cell * 0.31;
    for (const ep of puzzle.endpoints) {
      const col = COLORS[ep.color % COLORS.length];
      const done = isColorComplete(ep.color);
      for (const [r, c] of [ep.a, ep.b]) {
        const x = (c + 0.5) * cell;
        const y = (r + 0.5) * cell;
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, nodeR, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = done ? 20 : 10;
        ctx.fill();
        ctx.lineWidth = done ? 3.5 : 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function cellFromPointer(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE;
    const cell = CANVAS_SIZE / puzzle.size;
    const c = Math.floor(x / cell);
    const r = Math.floor(y / cell);
    if (r < 0 || r >= puzzle.size || c < 0 || c >= puzzle.size) return null;
    return [r, c];
  }

  function findPathContaining(r, c) {
    for (let k = 0; k < puzzle.colorCount; k++) {
      const idx = userPaths[k].findIndex(([pr, pc]) => pr === r && pc === c);
      if (idx !== -1) return { color: k, idx };
    }
    return null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (solved) return;
    const pos = cellFromPointer(e);
    if (!pos) return;
    canvas.setPointerCapture(e.pointerId);
    const [r, c] = pos;

    const epColor = endpointAt(r, c);
    if (epColor !== -1) {
      drawingColor = epColor;
      userPaths[epColor] = [[r, c]];
      moves += 1;
      SFX.step(1);
      draw();
      updateHUD();
      saveState();
      return;
    }

    const hit = findPathContaining(r, c);
    if (hit) {
      drawingColor = hit.color;
      userPaths[hit.color] = userPaths[hit.color].slice(0, hit.idx + 1);
      SFX.step(userPaths[hit.color].length);
      draw();
      updateHUD();
      saveState();
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (drawingColor === -1 || solved) return;
    const pos = cellFromPointer(e);
    if (!pos) return;
    const [r, c] = pos;
    const path = userPaths[drawingColor];
    const last = path[path.length - 1];
    if (last[0] === r && last[1] === c) return;

    // Must be orthogonally adjacent
    if (Math.abs(last[0] - r) + Math.abs(last[1] - c) !== 1) return;

    // Backtrack if stepping onto an earlier cell in our own path
    const selfIdx = path.findIndex(([pr, pc]) => pr === r && pc === c);
    if (selfIdx !== -1) {
      userPaths[drawingColor] = path.slice(0, selfIdx + 1);
      SFX.step(userPaths[drawingColor].length);
      draw();
      updateHUD();
      saveState();
      return;
    }

    // Don't extend past already-completed endpoint
    if (isColorComplete(drawingColor)) return;

    // Cannot step onto another color's endpoint
    const ep = endpointAt(r, c);
    if (ep !== -1 && ep !== drawingColor) return;

    // If crossing another color's pipe, trim that pipe back before the intersection
    for (let k = 0; k < puzzle.colorCount; k++) {
      if (k === drawingColor) continue;
      const hitIdx = userPaths[k].findIndex(([pr, pc]) => pr === r && pc === c);
      if (hitIdx !== -1) {
        userPaths[k] = userPaths[k].slice(0, hitIdx);
      }
    }

    path.push([r, c]);

    if (isColorComplete(drawingColor)) {
      SFX.link(drawingColor);
      checkWin();
    } else {
      SFX.step(path.length);
    }

    draw();
    updateHUD();
    saveState();
  });

  window.addEventListener('pointerup', () => {
    drawingColor = -1;
  });

  function checkWin() {
    const { linked, pct } = countStats();
    if (linked === puzzle.colorCount && pct === 100 && !solved) {
      solved = true;
      drawingColor = -1;
      SFX.win();

      const earnedStars = hintsUsed === 0 ? 3 : hintsUsed === 1 ? 2 : 1;
      state.totalSolved += 1;

      if (state.mode === 'campaign') {
        const k = String(state.currentLevel);
        state.stars[k] = Math.max(state.stars[k] || 0, earnedStars);
        if (state.currentLevel >= state.unlockedLevel && state.currentLevel < TOTAL_LEVELS) {
          state.unlockedLevel = state.currentLevel + 1;
        }
      } else {
        state.streak += 1;
        if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      }

      saveState();
      updateHUD();

      $('win-eyebrow').textContent = I18N.winEyebrow;
      $('win-title').textContent = I18N.winTitle;
      $('win-stars').textContent = '★'.repeat(earnedStars) + '☆'.repeat(3 - earnedStars);
      $('win-copy').textContent = I18N.winCopy;
      $('btn-next').textContent = state.mode === 'endless'
        ? I18N.nextEndless
        : state.currentLevel < TOTAL_LEVELS ? I18N.nextLevel : I18N.endless;
      $('overlay-win').classList.remove('hidden');
    }
  }

  function useHint() {
    if (solved) return;
    // Find first color that does not match its verified solution
    let targetColor = -1;
    for (let k = 0; k < puzzle.colorCount; k++) {
      if (!isColorComplete(k)) { targetColor = k; break; }
    }
    if (targetColor === -1) {
      // All linked but not 100% fill: pick one whose path differs from solution
      for (let k = 0; k < puzzle.colorCount; k++) {
        if (userPaths[k].length !== puzzle.solution[k].length) { targetColor = k; break; }
      }
    }
    if (targetColor === -1) return;

    const solPath = puzzle.solution[targetColor];
    // Clear any cells from other pipes that overlap this verified path
    const solSet = new Set(solPath.map(([r, c]) => `${r},${c}`));
    for (let k = 0; k < puzzle.colorCount; k++) {
      if (k === targetColor) continue;
      if (userPaths[k].some(([r, c]) => solSet.has(`${r},${c}`))) {
        userPaths[k] = [];
      }
    }
    userPaths[targetColor] = solPath.map(([r, c]) => [r, c]);
    hintsUsed += 1;
    SFX.hint();
    draw();
    updateHUD();
    checkWin();
    saveState();
  }

  function startPuzzle({ restore = false } = {}) {
    solved = false;
    drawingColor = -1;
    $('overlay-win').classList.add('hidden');

    if (restore && state.activeRun && state.activeRun.seed) {
      const ar = state.activeRun;
      state.mode = ar.mode;
      if (ar.mode === 'campaign') state.currentLevel = ar.level;
      else state.endlessSize = ar.size;
      puzzle = generateFlowPuzzle(ar.size, ar.colors, ar.seed);
      userPaths = ar.userPaths || Array.from({ length: puzzle.colorCount }, () => []);
      moves = ar.moves || 0;
      hintsUsed = ar.hintsUsed || 0;
    } else {
      let spec;
      let seed;
      if (state.mode === 'campaign') {
        spec = levelSpec(state.currentLevel);
        seed = 202655 + state.currentLevel * 8191;
      } else {
        const sz = state.endlessSize;
        spec = { size: sz, colors: sz === 5 ? 5 : sz === 6 ? 6 : 7 };
        seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
      }
      puzzle = generateFlowPuzzle(spec.size, spec.colors, seed);
      userPaths = Array.from({ length: puzzle.colorCount }, () => []);
      moves = 0;
      hintsUsed = 0;
    }

    draw();
    updateHUD();
    saveState();
  }

  function renderLevelsModal() {
    const grid = $('levels-grid');
    grid.innerHTML = '';
    for (let i = 1; i <= TOTAL_LEVELS; i++) {
      const unlocked = i <= state.unlockedLevel;
      const st = state.stars[String(i)] || 0;
      const sp = levelSpec(i);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fn-lvl-btn' + (i === state.currentLevel && state.mode === 'campaign' ? ' is-current' : '') + (!unlocked ? ' is-locked' : '');
      btn.disabled = !unlocked;
      btn.innerHTML = `<strong>${i} <span style="font-size:11px;color:#94a3b8">${sp.size}×${sp.size}</span></strong><small>${unlocked ? ('★'.repeat(st) + '☆'.repeat(3 - st)) : '🔒'}</small>`;
      btn.addEventListener('click', () => {
        state.mode = 'campaign';
        state.currentLevel = i;
        $('modal-levels').classList.add('hidden');
        startPuzzle({ restore: false });
      });
      grid.appendChild(btn);
    }
  }

  $('tab-campaign').addEventListener('click', () => {
    if (state.mode === 'campaign') return;
    state.mode = 'campaign';
    startPuzzle({ restore: false });
  });
  $('tab-endless').addEventListener('click', () => {
    if (state.mode === 'endless') return;
    state.mode = 'endless';
    startPuzzle({ restore: false });
  });
  document.querySelectorAll('[data-size]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.endlessSize = Number(btn.dataset.size);
      startPuzzle({ restore: false });
    });
  });
  $('btn-hint').addEventListener('click', useHint);
  $('btn-reset').addEventListener('click', () => {
    userPaths = Array.from({ length: puzzle.colorCount }, () => []);
    draw();
    updateHUD();
    saveState();
  });
  $('btn-mute').addEventListener('click', () => { state.muted = !state.muted; saveState(); updateHUD(); });
  $('btn-levels').addEventListener('click', () => { renderLevelsModal(); $('modal-levels').classList.remove('hidden'); });
  $('btn-next').addEventListener('click', () => {
    if (state.mode === 'campaign') {
      if (state.currentLevel < TOTAL_LEVELS) state.currentLevel += 1;
      else state.mode = 'endless';
    }
    startPuzzle({ restore: false });
  });
  $('btn-replay').addEventListener('click', () => startPuzzle({ restore: false }));
  document.querySelectorAll('[data-close-modal]').forEach((b) => {
    b.addEventListener('click', () => $(b.dataset.closeModal).classList.add('hidden'));
  });
  $('modal-levels').addEventListener('click', (e) => {
    if (e.target === $('modal-levels')) $('modal-levels').classList.add('hidden');
  });

  startPuzzle({ restore: Boolean(state.activeRun) });
})();
