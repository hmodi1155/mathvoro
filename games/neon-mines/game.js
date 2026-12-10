(() => {
  'use strict';

  const LANG = (document.documentElement.lang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  const STORAGE_KEY = 'mv_neon_mines_v1';

  const DIFFS = {
    easy: { size: 9, mines: 10 },
    medium: { size: 12, mines: 22 },
    expert: { size: 16, mines: 40 },
  };

  const I18N = {
    en: {
      soundOn: 'Sound: On',
      soundOff: 'Sound: Off',
      winEyebrow: 'SECTOR CLEARED!',
      winTitle: 'Minefield Neutralized!',
      winCopy: 'Every safe tile swept with pure logical deduction.',
      loseEyebrow: 'MINE DETONATED',
      loseTitle: 'Boom! Try Again',
      loseCopy: 'Use the 1-2 pattern and tap solved numbers to chord-reveal adjacent safe squares.',
      playAgain: 'New Board',
      tipDig: 'First click is always 100% safe! Right-click (or toggle Flag) to mark mines. Tap a satisfied number to chord-open neighbors.',
      tipFlag: 'Flag Mode active: tap hidden tiles to plant or remove red warning flags.',
      sonarLabel: 'Sonar',
    },
    es: {
      soundOn: 'Sonido: Sí',
      soundOff: 'Sonido: No',
      winEyebrow: '¡SECTOR DESPEJADO!',
      winTitle: '¡Campo minado limpio!',
      winCopy: 'Todas las casillas seguras reveladas con pura deducción lógica.',
      loseEyebrow: 'MINA DETONADA',
      loseTitle: '¡Bum! Intenta de nuevo',
      loseCopy: 'Usa los patrones 1-2 y toca un número completo para revelar rápido sus casillas vecinas seguras.',
      playAgain: 'Nuevo tablero',
      tipDig: '¡El primer clic siempre es 100% seguro! Clic derecho (o modo Bandera) marca minas. Toca un número satisfecho para abrir vecinos.',
      tipFlag: 'Modo Bandera activo: toca casillas ocultas para colocar o quitar banderas rojas.',
      sonarLabel: 'Sonar',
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
    const tone = (freq, dur, type = 'sine', gainVal = 0.07, delay = 0) => {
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
      dig: () => tone(420, 0.06, 'triangle', 0.055),
      cascade: () => { tone(440, 0.09, 'sine', 0.06); tone(660, 0.12, 'triangle', 0.06, 0.045); },
      flag: () => tone(560, 0.07, 'sine', 0.06),
      sonar: () => { tone(740, 0.1, 'sine', 0.065); tone(987, 0.15, 'triangle', 0.06, 0.06); },
      boom: () => { tone(140, 0.28, 'sawtooth', 0.09); tone(85, 0.38, 'sawtooth', 0.08, 0.08); },
      win: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, i * 0.075)),
    };
  })();

  const defaultState = () => ({
    diff: 'easy',
    wins: 0,
    streak: 0,
    bestTimes: { easy: null, medium: null, expert: null },
    muted: false,
    run: null,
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
  let size = 9;
  let mineTotal = 10;
  let mines = []; // 2D bool
  let counts = []; // 2D int
  let open = []; // 2D bool
  let flagged = []; // 2D bool
  let generated = false;
  let status = 'playing'; // 'playing' | 'won' | 'lost'
  let tool = 'dig'; // 'dig' | 'flag'
  let elapsed = 0;
  let sonarLeft = 2;
  let timerId = null;

  const $ = (id) => document.getElementById(id);

  function fmtTime(s) {
    if (s === null || s === undefined) return '—';
    const m = Math.floor(s / 60);
    return `${m}:${String(s % 60).padStart(2, '0')}`;
  }

  function saveState() {
    try {
      state.run = status === 'playing' && generated ? {
        diff: state.diff,
        mines,
        open,
        flagged,
        elapsed,
        sonarLeft,
      } : null;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }

  function neighbors(r, c) {
    const out = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) out.push([nr, nc]);
      }
    }
    return out;
  }

  function computeCounts() {
    counts = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => {
        if (mines[r][c]) return -1;
        return neighbors(r, c).reduce((acc, [nr, nc]) => acc + (mines[nr][nc] ? 1 : 0), 0);
      })
    );
  }

  function placeMinesSafe(safeR, safeC) {
    mines = Array.from({ length: size }, () => Array(size).fill(false));
    const safeZone = new Set([`${safeR},${safeC}`]);
    neighbors(safeR, safeC).forEach(([nr, nc]) => safeZone.add(`${nr},${nc}`));

    const candidates = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!safeZone.has(`${r},${c}`)) candidates.push([r, c]);
      }
    }
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = candidates[i]; candidates[i] = candidates[j]; candidates[j] = tmp;
    }
    for (let i = 0; i < Math.min(mineTotal, candidates.length); i++) {
      const [r, c] = candidates[i];
      mines[r][c] = true;
    }
    computeCounts();
    generated = true;
  }

  function startTimer() {
    stopTimer();
    timerId = window.setInterval(() => {
      if (status !== 'playing' || !generated) return;
      elapsed += 1;
      $('hud-time').textContent = fmtTime(elapsed);
      if (elapsed % 5 === 0) saveState();
    }, 1000);
  }

  function stopTimer() {
    if (timerId) { clearInterval(timerId); timerId = null; }
  }

  function countFlags() {
    let f = 0;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (flagged[r][c]) f++;
    return f;
  }

  function updateHUD() {
    $('hud-mines').textContent = String(Math.max(0, mineTotal - countFlags()));
    $('hud-time').textContent = fmtTime(elapsed);
    $('hud-wins').textContent = String(state.wins);
    $('hud-best').textContent = fmtTime(state.bestTimes[state.diff]);
    $('btn-mute').textContent = state.muted ? I18N.soundOff : I18N.soundOn;
    $('btn-mute').setAttribute('aria-pressed', String(state.muted));
    $('btn-sonar').textContent = `📡 ${I18N.sonarLabel} (${sonarLeft})`;
    $('btn-sonar').disabled = sonarLeft <= 0 || status !== 'playing';
    $('btn-tool-dig').classList.toggle('is-active', tool === 'dig');
    $('btn-tool-flag').classList.toggle('is-active', tool === 'flag');
    $('nm-tip').textContent = tool === 'dig' ? I18N.tipDig : I18N.tipFlag;
    document.querySelectorAll('[data-diff]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.diff === state.diff);
    });
  }

  function renderGrid() {
    const grid = $('nm-grid');
    grid.className = `nm-grid sz-${size}`;
    grid.style.gridTemplateColumns = `repeat(${size}, auto)`;
    grid.innerHTML = '';

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'nm-cell';
        btn.dataset.r = String(r);
        btn.dataset.c = String(c);
        btn.addEventListener('click', () => onCellAction(r, c, tool));
        btn.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          onCellAction(r, c, 'flag');
        });
        grid.appendChild(btn);
      }
    }
    syncGridVisuals();
  }

  function syncGridVisuals() {
    const cells = $('nm-grid').children;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const el = cells[r * size + c];
        el.className = 'nm-cell';
        el.textContent = '';
        if (open[r][c]) {
          el.classList.add('is-open');
          if (mines[r][c]) {
            el.classList.add('is-mine');
            el.textContent = '✹';
          } else if (counts[r][c] > 0) {
            el.classList.add(`n-${counts[r][c]}`);
            el.textContent = String(counts[r][c]);
          }
        } else if (flagged[r][c]) {
          el.classList.add('is-flagged');
          el.textContent = '🚩';
        }
      }
    }
  }

  function floodOpen(r0, c0) {
    let opened = 0;
    const queue = [[r0, c0]];
    while (queue.length) {
      const [r, c] = queue.shift();
      if (open[r][c] || flagged[r][c]) continue;
      open[r][c] = true;
      opened += 1;
      if (counts[r][c] === 0) {
        for (const [nr, nc] of neighbors(r, c)) {
          if (!open[nr][nc] && !flagged[nr][nc] && !mines[nr][nc]) queue.push([nr, nc]);
        }
      }
    }
    return opened;
  }

  function onCellAction(r, c, mode) {
    if (status !== 'playing') return;

    // Chord reveal on an already-open numbered tile
    if (open[r][c]) {
      if (counts[r][c] > 0) {
        const nbrs = neighbors(r, c);
        const flagCount = nbrs.filter(([nr, nc]) => flagged[nr][nc]).length;
        if (flagCount === counts[r][c]) {
          let hitMine = false;
          let openedCount = 0;
          for (const [nr, nc] of nbrs) {
            if (!open[nr][nc] && !flagged[nr][nc]) {
              if (mines[nr][nc]) { open[nr][nc] = true; hitMine = true; }
              else openedCount += floodOpen(nr, nc);
            }
          }
          if (hitMine) { handleLoss(); return; }
          if (openedCount > 0) {
            if (openedCount >= 4) SFX.cascade(); else SFX.dig();
            syncGridVisuals();
            checkWin();
            updateHUD();
            saveState();
          }
        }
      }
      return;
    }

    if (mode === 'flag') {
      if (!generated) return;
      flagged[r][c] = !flagged[r][c];
      SFX.flag();
      syncGridVisuals();
      updateHUD();
      saveState();
      return;
    }

    if (flagged[r][c]) return;
    if (!generated) placeMinesSafe(r, c);

    if (mines[r][c]) {
      open[r][c] = true;
      handleLoss();
      return;
    }

    const openedCount = floodOpen(r, c);
    if (openedCount >= 4) SFX.cascade(); else SFX.dig();
    syncGridVisuals();
    checkWin();
    updateHUD();
    saveState();
  }

  function checkWin() {
    let closedSafe = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!mines[r][c] && !open[r][c]) closedSafe++;
      }
    }
    if (closedSafe === 0 && status === 'playing') {
      status = 'won';
      stopTimer();
      for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (mines[r][c]) flagged[r][c] = true;
      syncGridVisuals();
      SFX.win();
      state.wins += 1;
      state.streak += 1;
      const curBest = state.bestTimes[state.diff];
      if (curBest === null || elapsed < curBest) state.bestTimes[state.diff] = elapsed;
      saveState();
      updateHUD();
      showEndModal(true);
    }
  }

  function handleLoss() {
    status = 'lost';
    stopTimer();
    state.streak = 0;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (mines[r][c]) open[r][c] = true;
    syncGridVisuals();
    SFX.boom();
    saveState();
    updateHUD();
    showEndModal(false);
  }

  function showEndModal(won) {
    $('end-eyebrow').textContent = won ? I18N.winEyebrow : I18N.loseEyebrow;
    $('end-title').textContent = won ? I18N.winTitle : I18N.loseTitle;
    $('end-copy').textContent = won ? I18N.winCopy : I18N.loseCopy;
    $('res-time').textContent = fmtTime(elapsed);
    $('res-wins').textContent = String(state.wins);
    $('res-best').textContent = fmtTime(state.bestTimes[state.diff]);
    $('overlay-end').classList.remove('hidden');
  }

  function useSonar() {
    if (sonarLeft <= 0 || status !== 'playing') return;
    if (!generated) placeMinesSafe(Math.floor(size / 2), Math.floor(size / 2));
    const safeClosed = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!mines[r][c] && !open[r][c] && !flagged[r][c]) safeClosed.push([r, c]);
      }
    }
    if (!safeClosed.length) return;
    const [r, c] = safeClosed[Math.floor(Math.random() * safeClosed.length)];
    sonarLeft -= 1;
    SFX.sonar();
    floodOpen(r, c);
    syncGridVisuals();
    const cellEl = $('nm-grid').children[r * size + c];
    if (cellEl) cellEl.classList.add('is-sonar');
    checkWin();
    updateHUD();
    saveState();
  }

  function startBoard({ restore = false } = {}) {
    $('overlay-end').classList.add('hidden');
    status = 'playing';

    if (restore && state.run && state.run.mines && state.run.open) {
      state.diff = state.run.diff || 'easy';
      size = DIFFS[state.diff].size;
      mineTotal = DIFFS[state.diff].mines;
      mines = state.run.mines;
      open = state.run.open;
      flagged = state.run.flagged;
      elapsed = state.run.elapsed || 0;
      sonarLeft = state.run.sonarLeft ?? 2;
      generated = true;
      computeCounts();
    } else {
      size = DIFFS[state.diff].size;
      mineTotal = DIFFS[state.diff].mines;
      mines = Array.from({ length: size }, () => Array(size).fill(false));
      counts = Array.from({ length: size }, () => Array(size).fill(0));
      open = Array.from({ length: size }, () => Array(size).fill(false));
      flagged = Array.from({ length: size }, () => Array(size).fill(false));
      generated = false;
      elapsed = 0;
      sonarLeft = 2;
    }

    renderGrid();
    updateHUD();
    startTimer();
    saveState();
  }

  document.querySelectorAll('[data-diff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.diff === btn.dataset.diff && !generated) return;
      state.diff = btn.dataset.diff;
      startBoard({ restore: false });
    });
  });
  $('btn-tool-dig').addEventListener('click', () => { tool = 'dig'; updateHUD(); });
  $('btn-tool-flag').addEventListener('click', () => { tool = 'flag'; updateHUD(); });
  $('btn-sonar').addEventListener('click', useSonar);
  $('btn-restart').addEventListener('click', () => startBoard({ restore: false }));
  $('btn-end-restart').addEventListener('click', () => startBoard({ restore: false }));
  $('btn-mute').addEventListener('click', () => { state.muted = !state.muted; saveState(); updateHUD(); });

  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if (k === 'f') { tool = tool === 'dig' ? 'flag' : 'dig'; updateHUD(); }
    else if (k === 'r') startBoard({ restore: false });
    else if (k === 'm') { state.muted = !state.muted; saveState(); updateHUD(); }
  });

  startBoard({ restore: Boolean(state.run) });
})();
