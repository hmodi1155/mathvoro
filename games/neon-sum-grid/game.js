(() => {
  'use strict';

  const LANG = (document.documentElement.lang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  const STORAGE_KEY = 'mv_neon_sum_grid_v1';
  const TOTAL_LEVELS = 25;

  const I18N = {
    en: {
      soundOn: 'Sound: On',
      soundOff: 'Sound: Off',
      stagePrefix: 'Stage',
      endlessTitle: 'Endless Mode',
      gridLabel: 'Grid',
      hintsLeft: 'Hints used',
      savedNotice: 'Auto-saved',
      crossTool: 'Cross Out (×)',
      pinTool: 'Pin Keep (✓)',
      tipCross: 'Tap tiles to cross them out so every row and column matches its glowing target sum. Right-click to pin.',
      tipPin: 'Pin Mode active: tap tiles to lock numbers you are sure belong in the sum.',
      stageClearEyebrow: 'GRID SYNCHRONIZED',
      stageClearTitle: 'Stage Complete!',
      endlessClearTitle: 'Grid Solved!',
      stageClearCopy: 'Every row and column hit its exact target sum.',
      nextStage: 'Next Stage →',
      nextEndless: 'Next Puzzle →',
      replay: 'Replay',
      allClearCopy: 'You mastered all 25 campaign grids! Try Endless Mode to push your streak higher.',
      noHintNeeded: 'Every tile already matches a valid solution!',
      sumNow: 'now',
    },
    es: {
      soundOn: 'Sonido: Sí',
      soundOff: 'Sonido: No',
      stagePrefix: 'Nivel',
      endlessTitle: 'Modo Infinito',
      gridLabel: 'Cuadrícula',
      hintsLeft: 'Pistas',
      savedNotice: 'Guardado automático',
      crossTool: 'Tachar (×)',
      pinTool: 'Fijar (✓)',
      tipCross: 'Toca las casillas para tacharlas hasta que cada fila y columna alcance su suma objetivo. Clic derecho para fijar.',
      tipPin: 'Modo Fijar activo: toca los números que seguro forman parte de la suma.',
      stageClearEyebrow: 'CUADRÍCULA SINCRONIZADA',
      stageClearTitle: '¡Nivel completado!',
      endlessClearTitle: '¡Cuadrícula resuelta!',
      stageClearCopy: 'Todas las filas y columnas alcanzaron su suma exacta.',
      nextStage: 'Siguiente nivel →',
      nextEndless: 'Siguiente puzzle →',
      replay: 'Repetir',
      allClearCopy: '¡Completaste los 25 niveles! Prueba el Modo Infinito para superar tu mejor racha.',
      noHintNeeded: '¡Todas las casillas ya coinciden con una solución válida!',
      sumNow: 'act',
    },
  }[LANG];

  // Web Audio API Sound Engine
  const SFX = (() => {
    let ctx = null;
    const ensure = () => {
      if (state.muted) return null;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    };
    const tone = (freq, dur, type = 'sine', gainVal = 0.08, delay = 0) => {
      const c = ensure();
      if (!c) return;
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    };
    return {
      cross: () => tone(240, 0.09, 'triangle', 0.07),
      restore: () => tone(380, 0.08, 'sine', 0.06),
      pin: () => { tone(523.25, 0.08, 'sine', 0.06); tone(659.25, 0.1, 'sine', 0.06, 0.045); },
      lineSolved: () => { tone(587.33, 0.12, 'triangle', 0.07); tone(880, 0.16, 'sine', 0.07, 0.06); },
      hint: () => { tone(660, 0.1, 'sine', 0.06); tone(990, 0.16, 'triangle', 0.06, 0.07); },
      win: () => {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, i * 0.08));
      },
    };
  })();

  // Seeded PRNG (mulberry32)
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

  function levelConfig(level) {
    if (level <= 6) return { size: 4, maxVal: 9, keepProb: 0.56 };
    if (level <= 16) return { size: 5, maxVal: level <= 11 ? 9 : 12, keepProb: 0.54 };
    return { size: 6, maxVal: level <= 20 ? 12 : 15, keepProb: 0.52 };
  }

  function generatePuzzle(size, maxVal, keepProb, seed) {
    const rng = mulberry32(seed);
    const numbers = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => 1 + Math.floor(rng() * maxVal))
    );
    const solution = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => rng() < keepProb)
    );
    // Guarantee every row & column has at least 1 kept and 1 crossed cell
    for (let r = 0; r < size; r++) {
      const kept = solution[r].filter(Boolean).length;
      if (kept === 0) solution[r][Math.floor(rng() * size)] = true;
      if (kept === size) solution[r][Math.floor(rng() * size)] = false;
    }
    for (let c = 0; c < size; c++) {
      let kept = 0;
      for (let r = 0; r < size; r++) if (solution[r][c]) kept++;
      if (kept === 0) solution[Math.floor(rng() * size)][c] = true;
      if (kept === size) solution[Math.floor(rng() * size)][c] = false;
    }
    const rowTargets = Array.from({ length: size }, (_, r) =>
      numbers[r].reduce((acc, v, c) => acc + (solution[r][c] ? v : 0), 0)
    );
    const colTargets = Array.from({ length: size }, (_, c) => {
      let sum = 0;
      for (let r = 0; r < size; r++) if (solution[r][c]) sum += numbers[r][c];
      return sum;
    });
    return { size, numbers, solution, rowTargets, colTargets, seed };
  }

  // Persistent State
  const defaultState = () => ({
    mode: 'campaign', // 'campaign' | 'endless'
    currentLevel: 1,
    unlockedLevel: 1,
    stars: {}, // { '1': 3 }
    endlessSize: 4,
    endlessStreak: 0,
    bestStreak: 0,
    totalSolved: 0,
    muted: false,
    activeRun: null, // { mode, level, size, seed, marks, hintsUsed, moves, elapsed }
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
  // marks[r][c]: 0 = active, 1 = crossed out, 2 = pinned keep
  let marks = [];
  let history = [];
  let tool = 'cross'; // 'cross' | 'pin'
  let hintsUsed = 0;
  let moves = 0;
  let elapsedSec = 0;
  let timerId = null;
  let solvedRowsPrev = [];
  let solvedColsPrev = [];
  let boardLocked = false;

  const $ = (id) => document.getElementById(id);

  function saveState() {
    try {
      state.activeRun = puzzle && !boardLocked ? {
        mode: state.mode,
        level: state.currentLevel,
        size: puzzle.size,
        seed: puzzle.seed,
        marks,
        hintsUsed,
        moves,
        elapsedSec,
      } : null;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function startTimer() {
    stopTimer();
    timerId = window.setInterval(() => {
      if (boardLocked) return;
      elapsedSec += 1;
      $('hud-time').textContent = formatTime(elapsedSec);
      if (elapsedSec % 5 === 0) saveState();
    }, 1000);
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function getTotalStars() {
    return Object.values(state.stars).reduce((a, b) => a + Number(b || 0), 0);
  }

  function updateHUD() {
    $('hud-solved').textContent = String(state.totalSolved);
    $('hud-streak').textContent = String(state.endlessStreak);
    $('hud-best').textContent = String(state.bestStreak);
    $('hud-stars').textContent = `${getTotalStars()}/${TOTAL_LEVELS * 3}`;
    $('hud-time').textContent = formatTime(elapsedSec);
    $('hud-hints').textContent = `${I18N.hintsLeft}: ${hintsUsed}`;
    $('hud-stages-pill').textContent = `${Object.keys(state.stars).length}/${TOTAL_LEVELS}`;
    $('btn-mute').textContent = state.muted ? I18N.soundOff : I18N.soundOn;
    $('btn-mute').setAttribute('aria-pressed', String(state.muted));

    const isEndless = state.mode === 'endless';
    $('tab-campaign').classList.toggle('is-active', !isEndless);
    $('tab-endless').classList.toggle('is-active', isEndless);
    $('endless-sizes').hidden = !isEndless;

    if (isEndless) {
      $('level-title').textContent = `${I18N.endlessTitle} · ${puzzle.size}×${puzzle.size}`;
    } else {
      $('level-title').textContent = `${I18N.stagePrefix} ${state.currentLevel}/${TOTAL_LEVELS} · ${puzzle.size}×${puzzle.size}`;
    }

    $('btn-tool-cross').classList.toggle('is-active', tool === 'cross');
    $('btn-tool-pin').classList.toggle('is-active', tool === 'pin');
    $('tip-bar').textContent = tool === 'cross' ? I18N.tipCross : I18N.tipPin;

    document.querySelectorAll('[data-endless-size]').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.endlessSize) === state.endlessSize);
    });
  }

  function startPuzzle({ restore = false } = {}) {
    boardLocked = false;
    $('overlay-win').classList.add('hidden');
    history = [];

    if (restore && state.activeRun && state.activeRun.seed && state.activeRun.marks) {
      const r = state.activeRun;
      state.mode = r.mode;
      if (r.mode === 'campaign') state.currentLevel = r.level;
      else state.endlessSize = r.size;
      const cfg = r.mode === 'campaign'
        ? levelConfig(r.level)
        : { size: r.size, maxVal: r.size === 4 ? 9 : r.size === 5 ? 12 : 15, keepProb: 0.54 };
      puzzle = generatePuzzle(cfg.size, cfg.maxVal, cfg.keepProb, r.seed);
      marks = r.marks.map((row) => row.slice());
      hintsUsed = r.hintsUsed || 0;
      moves = r.moves || 0;
      elapsedSec = r.elapsedSec || 0;
    } else {
      let cfg;
      let seed;
      if (state.mode === 'campaign') {
        cfg = levelConfig(state.currentLevel);
        seed = 20261210 + state.currentLevel * 7919;
      } else {
        const sz = state.endlessSize;
        cfg = { size: sz, maxVal: sz === 4 ? 9 : sz === 5 ? 12 : 15, keepProb: 0.54 };
        seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
      }
      puzzle = generatePuzzle(cfg.size, cfg.maxVal, cfg.keepProb, seed);
      marks = Array.from({ length: puzzle.size }, () => Array(puzzle.size).fill(0));
      hintsUsed = 0;
      moves = 0;
      elapsedSec = 0;
    }

    solvedRowsPrev = Array(puzzle.size).fill(false);
    solvedColsPrev = Array(puzzle.size).fill(false);
    renderBoard();
    evaluateBoard(false);
    updateHUD();
    startTimer();
    saveState();
  }

  function renderBoard() {
    const grid = $('nsg-grid');
    const n = puzzle.size;
    grid.style.gridTemplateColumns = `repeat(${n + 1}, minmax(0, 1fr))`;
    grid.innerHTML = '';

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'nsg-cell';
        btn.dataset.r = String(r);
        btn.dataset.c = String(c);
        btn.textContent = String(puzzle.numbers[r][c]);
        btn.setAttribute('aria-label', `${puzzle.numbers[r][c]}`);
        btn.addEventListener('click', () => handleCellClick(r, c, tool));
        btn.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          handleCellClick(r, c, 'pin');
        });
        grid.appendChild(btn);
      }
      const rt = document.createElement('div');
      rt.className = 'nsg-target';
      rt.id = `row-target-${r}`;
      rt.innerHTML = `<span class="nsg-target-val">${puzzle.rowTargets[r]}</span><span class="nsg-target-cur" id="row-cur-${r}"></span>`;
      grid.appendChild(rt);
    }

    for (let c = 0; c < n; c++) {
      const ct = document.createElement('div');
      ct.className = 'nsg-target';
      ct.id = `col-target-${c}`;
      ct.innerHTML = `<span class="nsg-target-val">${puzzle.colTargets[c]}</span><span class="nsg-target-cur" id="col-cur-${c}"></span>`;
      grid.appendChild(ct);
    }

    const corner = document.createElement('div');
    corner.className = 'nsg-corner';
    corner.textContent = 'Σ';
    corner.setAttribute('aria-hidden', 'true');
    grid.appendChild(corner);

    syncCellClasses();
  }

  function syncCellClasses() {
    const cells = $('nsg-grid').querySelectorAll('.nsg-cell');
    cells.forEach((el) => {
      const r = Number(el.dataset.r);
      const c = Number(el.dataset.c);
      const m = marks[r][c];
      el.classList.toggle('is-crossed', m === 1);
      el.classList.toggle('is-pinned', m === 2);
      el.setAttribute('aria-pressed', String(m !== 0));
    });
  }

  function handleCellClick(r, c, action) {
    if (boardLocked) return;
    const prev = marks[r][c];
    let next = prev;
    if (action === 'cross') {
      next = prev === 1 ? 0 : 1;
      if (next === 1) SFX.cross();
      else SFX.restore();
    } else {
      next = prev === 2 ? 0 : 2;
      if (next === 2) SFX.pin();
      else SFX.restore();
    }
    if (next === prev) return;
    history.push({ r, c, prev });
    marks[r][c] = next;
    moves += 1;
    syncCellClasses();
    evaluateBoard(true);
    saveState();
  }

  function evaluateBoard(playAudio) {
    const n = puzzle.size;
    let allSolved = true;
    let newlySolvedLine = false;

    for (let r = 0; r < n; r++) {
      let sum = 0;
      for (let c = 0; c < n; c++) if (marks[r][c] !== 1) sum += puzzle.numbers[r][c];
      const ok = sum === puzzle.rowTargets[r];
      const under = sum < puzzle.rowTargets[r];
      if (!ok) allSolved = false;
      if (ok && !solvedRowsPrev[r]) newlySolvedLine = true;
      solvedRowsPrev[r] = ok;
      const box = $(`row-target-${r}`);
      if (box) {
        box.classList.toggle('is-solved', ok);
        box.classList.toggle('is-under', under);
        const cur = $(`row-cur-${r}`);
        if (cur) cur.textContent = ok ? '✓' : `${sum}`;
      }
    }

    for (let c = 0; c < n; c++) {
      let sum = 0;
      for (let r = 0; r < n; r++) if (marks[r][c] !== 1) sum += puzzle.numbers[r][c];
      const ok = sum === puzzle.colTargets[c];
      const under = sum < puzzle.colTargets[c];
      if (!ok) allSolved = false;
      if (ok && !solvedColsPrev[c]) newlySolvedLine = true;
      solvedColsPrev[c] = ok;
      const box = $(`col-target-${c}`);
      if (box) {
        box.classList.toggle('is-solved', ok);
        box.classList.toggle('is-under', under);
        const cur = $(`col-cur-${c}`);
        if (cur) cur.textContent = ok ? '✓' : `${sum}`;
      }
    }

    if (allSolved && !boardLocked) {
      handleWin();
    } else if (playAudio && newlySolvedLine) {
      SFX.lineSolved();
    }
  }

  function handleWin() {
    boardLocked = true;
    stopTimer();
    SFX.win();

    const earnedStars = hintsUsed === 0 && elapsedSec <= puzzle.size * 18 ? 3 : hintsUsed <= 1 ? 2 : 1;
    state.totalSolved += 1;

    if (state.mode === 'campaign') {
      const k = String(state.currentLevel);
      state.stars[k] = Math.max(state.stars[k] || 0, earnedStars);
      if (state.currentLevel >= state.unlockedLevel && state.currentLevel < TOTAL_LEVELS) {
        state.unlockedLevel = state.currentLevel + 1;
      }
    } else {
      state.endlessStreak += 1;
      if (state.endlessStreak > state.bestStreak) state.bestStreak = state.endlessStreak;
    }

    saveState();
    updateHUD();

    $('win-eyebrow').textContent = I18N.stageClearEyebrow;
    $('win-title').textContent = state.mode === 'endless' ? I18N.endlessClearTitle : I18N.stageClearTitle;
    $('win-stars').textContent = '★'.repeat(earnedStars) + '☆'.repeat(3 - earnedStars);
    $('win-copy').textContent = state.mode === 'campaign' && state.currentLevel === TOTAL_LEVELS
      ? I18N.allClearCopy
      : I18N.stageClearCopy;
    $('res-time').textContent = formatTime(elapsedSec);
    $('res-moves').textContent = String(moves);
    $('res-hints').textContent = String(hintsUsed);
    $('btn-next').textContent = state.mode === 'endless'
      ? I18N.nextEndless
      : state.currentLevel < TOTAL_LEVELS ? I18N.nextStage : I18N.endlessTitle;
    $('overlay-win').classList.remove('hidden');
  }

  function useHint() {
    if (boardLocked) return;
    const n = puzzle.size;
    const candidates = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const shouldKeep = puzzle.solution[r][c];
        const isCrossed = marks[r][c] === 1;
        if (shouldKeep && isCrossed) candidates.push({ r, c, target: 2 });
        else if (!shouldKeep && !isCrossed) candidates.push({ r, c, target: 1 });
      }
    }
    if (!candidates.length) {
      $('tip-bar').textContent = I18N.noHintNeeded;
      return;
    }
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    history.push({ r: pick.r, c: pick.c, prev: marks[pick.r][pick.c] });
    marks[pick.r][pick.c] = pick.target;
    hintsUsed += 1;
    SFX.hint();
    syncCellClasses();
    const cellEl = $('nsg-grid').querySelector(`.nsg-cell[data-r="${pick.r}"][data-c="${pick.c}"]`);
    if (cellEl) {
      cellEl.classList.remove('is-hint-flash');
      void cellEl.offsetWidth;
      cellEl.classList.add('is-hint-flash');
    }
    evaluateBoard(true);
    updateHUD();
    saveState();
  }

  function undoMove() {
    if (boardLocked || !history.length) return;
    const last = history.pop();
    marks[last.r][last.c] = last.prev;
    SFX.restore();
    syncCellClasses();
    evaluateBoard(false);
    saveState();
  }

  function resetBoard() {
    if (boardLocked) return;
    marks = Array.from({ length: puzzle.size }, () => Array(puzzle.size).fill(0));
    history = [];
    SFX.restore();
    syncCellClasses();
    evaluateBoard(false);
    saveState();
  }

  function renderStagesModal() {
    const grid = $('stages-grid');
    grid.innerHTML = '';
    for (let i = 1; i <= TOTAL_LEVELS; i++) {
      const unlocked = i <= state.unlockedLevel;
      const st = state.stars[String(i)] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nsg-stage-btn' + (i === state.currentLevel && state.mode === 'campaign' ? ' is-current' : '') + (!unlocked ? ' is-locked' : '');
      btn.disabled = !unlocked;
      btn.innerHTML = `<strong>${i}</strong><small>${unlocked ? ('★'.repeat(st) + '☆'.repeat(3 - st)) : '🔒'}</small>`;
      btn.addEventListener('click', () => {
        state.mode = 'campaign';
        state.currentLevel = i;
        $('modal-stages').classList.add('hidden');
        startPuzzle({ restore: false });
      });
      grid.appendChild(btn);
    }
  }

  function wireEvents() {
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
    document.querySelectorAll('[data-endless-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.endlessSize = Number(btn.dataset.endlessSize);
        startPuzzle({ restore: false });
      });
    });

    $('btn-tool-cross').addEventListener('click', () => { tool = 'cross'; updateHUD(); });
    $('btn-tool-pin').addEventListener('click', () => { tool = 'pin'; updateHUD(); });
    $('btn-undo').addEventListener('click', undoMove);
    $('btn-hint').addEventListener('click', useHint);
    $('btn-reset').addEventListener('click', resetBoard);

    $('btn-mute').addEventListener('click', () => {
      state.muted = !state.muted;
      saveState();
      updateHUD();
    });

    $('btn-stages').addEventListener('click', () => {
      renderStagesModal();
      $('modal-stages').classList.remove('hidden');
    });

    $('btn-next').addEventListener('click', () => {
      if (state.mode === 'campaign') {
        if (state.currentLevel < TOTAL_LEVELS) state.currentLevel += 1;
        else state.mode = 'endless';
      }
      startPuzzle({ restore: false });
    });

    $('btn-replay').addEventListener('click', () => startPuzzle({ restore: false }));

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => $(btn.dataset.closeModal).classList.add('hidden'));
    });

    $('modal-stages').addEventListener('click', (e) => {
      if (e.target === $('modal-stages')) $('modal-stages').classList.add('hidden');
    });

    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (k === 'z') undoMove();
      else if (k === 'h') useHint();
      else if (k === 'r') resetBoard();
      else if (k === 'm') { state.muted = !state.muted; saveState(); updateHUD(); }
      else if (k === 'x') { tool = tool === 'cross' ? 'pin' : 'cross'; updateHUD(); }
    });
  }

  wireEvents();
  startPuzzle({ restore: Boolean(state.activeRun) });
})();
