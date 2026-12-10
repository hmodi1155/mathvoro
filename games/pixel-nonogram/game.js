(() => {
  'use strict';

  const LANG = (document.documentElement.lang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  const STORAGE_KEY = 'mv_pixel_nonogram_v1';

  // 18 handcrafted pixel-art icons across 5x5, 7x7, and 10x10
  const PUZZLES = [
    { id: 1, en: 'Neon Heart', es: 'Corazón Neón', grid: ['01010','11111','11111','01110','00100'] },
    { id: 2, en: 'Crystal Gem', es: 'Gema Cristal', grid: ['00100','01110','11111','01110','00100'] },
    { id: 3, en: 'Royal Crown', es: 'Corona Real', grid: ['10101','11111','11111','11111','01110'] },
    { id: 4, en: 'Cyber Smile', es: 'Sonrisa Cyber', grid: ['01010','01010','00000','10001','01110'] },
    { id: 5, en: 'Upward Bolt', es: 'Flecha Luz', grid: ['00100','01110','11111','00100','00100'] },
    { id: 6, en: 'Cozy Cabin', es: 'Cabaña Pixel', grid: ['00100','01110','11111','11011','11011'] },

    { id: 7, en: 'Star Rocket', es: 'Cohete Estelar', grid: ['0001000','0011100','0111110','0110110','0111110','1101011','1001001'] },
    { id: 8, en: 'Arcade Ghost', es: 'Fantasma Arcade', grid: ['0011100','0111110','1101011','1111111','1111111','1111111','1010101'] },
    { id: 9, en: 'Golden Trophy', es: 'Copa Dorada', grid: ['1111111','1011101','0111110','0011100','0001000','0011100','0111110'] },
    { id: 10, en: 'Master Key', es: 'Llave Maestra', grid: ['0111000','1000100','1000100','0111000','0010000','0011100','0010100'] },
    { id: 11, en: 'Sea Anchor', es: 'Ancla Marina', grid: ['0001000','0010100','0001000','0111110','0001000','1001001','0111110'] },
    { id: 12, en: 'Nova Star', es: 'Estrella Nova', grid: ['0001000','0011100','1111111','0111110','0011100','0110110','1100011'] },

    { id: 13, en: 'Pixel Cat', es: 'Gato Pixel', grid: ['1100000011','1110000111','1111111111','1101111011','1111111111','0111001110','0011111100','0011111100','0110000110','0110000110'] },
    { id: 14, en: 'Mecha Bot', es: 'Robot Mecha', grid: ['0000110000','0000110000','0111111110','1100110011','1100110011','1111111111','0110110110','0111111110','0011001100','0111001110'] },
    { id: 15, en: 'Knight Shield', es: 'Escudo Real', grid: ['1111111111','1111001111','1111001111','1100000011','1100000011','1111001111','0111001110','0011001100','0001111000','0000110000'] },
    { id: 16, en: 'Citadel Keep', es: 'Castillo Pixel', grid: ['1101101101','1111111111','0111111110','0110110110','0111111110','0111111110','1111001111','1111001111','1111001111','1111001111'] },
    { id: 17, en: 'Space Invader', es: 'Alienígena', grid: ['0010000100','0001001000','0011111100','0110110110','1111111111','1011111101','1010000101','0001101100','0010000100','0100000010'] },
    { id: 18, en: 'Plasma Sword', es: 'Espada Plasma', grid: ['0000000011','0000000111','0000001110','0000011100','0000111000','0101110000','0011100000','0111010000','1110000000','1100000000'] },
  ];

  const I18N = {
    en: {
      soundOn: 'Sound: On',
      soundOff: 'Sound: Off',
      puzzleLabel: 'Puzzle',
      winEyebrow: 'PIXEL ART REVEALED!',
      winCopy: 'Every row and column clue satisfied cleanly.',
      nextArt: 'Next Artwork →',
      replay: 'Replay',
      tipFill: 'Fill Mode: click or drag across tiles to paint glowing pixels. Right-click to mark empty × cells.',
      tipCross: 'Cross Mode (×): click or drag to mark cells you know must stay empty.',
    },
    es: {
      soundOn: 'Sonido: Sí',
      soundOff: 'Sonido: No',
      puzzleLabel: 'Diseño',
      winEyebrow: '¡ARTE PIXEL REVELADO!',
      winCopy: 'Todas las pistas numéricas de filas y columnas coinciden a la perfección.',
      nextArt: 'Siguiente diseño →',
      replay: 'Repetir',
      tipFill: 'Modo Pintar: toca o arrastra para rellenar píxeles. Clic derecho marca casillas vacías con ×.',
      tipCross: 'Modo Marcar (×): toca o arrastra para descartar casillas vacías.',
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
    const tone = (freq, dur, type = 'sine', gainVal = 0.065, delay = 0) => {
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
      fill: () => tone(520, 0.055, 'triangle', 0.06),
      cross: () => tone(310, 0.045, 'sine', 0.045),
      lineOk: () => { tone(659.25, 0.1, 'triangle', 0.065); tone(880, 0.13, 'sine', 0.065, 0.05); },
      hint: () => { tone(587.33, 0.09, 'sine', 0.06); tone(880, 0.14, 'triangle', 0.06, 0.05); },
      win: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, i * 0.08)),
    };
  })();

  function computeClues(line) {
    const res = [];
    let run = 0;
    for (const v of line) {
      if (v === 1) run++;
      else if (run > 0) { res.push(run); run = 0; }
    }
    if (run > 0) res.push(run);
    return res.length ? res : [0];
  }

  function arraysEqual(a, b) {
    return a.length === b.length && a.every((v, i) => v === b[i]);
  }

  const defaultState = () => ({
    currentId: 1,
    stars: {},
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
  let puzzle = PUZZLES[0];
  let size = 5;
  let sol = [];
  let rowClues = [];
  let colClues = [];
  let user = []; // 0 empty, 1 filled, 2 crossed
  let tool = 'fill'; // 'fill' | 'cross'
  let hintsUsed = 0;
  let solved = false;
  let paintingVal = null;
  let solvedRowsPrev = [];
  let solvedColsPrev = [];

  const $ = (id) => document.getElementById(id);

  function saveState() {
    try {
      state.activeRun = !solved ? { id: puzzle.id, user, hintsUsed } : null;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }

  function totalStars() {
    return Object.values(state.stars).reduce((a, b) => a + Number(b || 0), 0);
  }

  function updateHUD() {
    const doneCount = Object.keys(state.stars).length;
    $('hud-solved').textContent = `${doneCount}/${PUZZLES.length}`;
    $('hud-stars').textContent = `${totalStars()}/${PUZZLES.length * 3}`;
    $('hud-size').textContent = `${size}×${size}`;
    $('hud-hints').textContent = String(hintsUsed);
    $('hud-gallery-pill').textContent = `${doneCount}/${PUZZLES.length}`;
    $('level-label').textContent = `${I18N.puzzleLabel} #${puzzle.id}/${PUZZLES.length} · ${size}×${size}`;
    $('btn-mute').textContent = state.muted ? I18N.soundOff : I18N.soundOn;
    $('btn-mute').setAttribute('aria-pressed', String(state.muted));
    $('btn-tool-fill').classList.toggle('is-active', tool === 'fill');
    $('btn-tool-cross').classList.toggle('is-active', tool === 'cross');
    $('pn-tip').textContent = tool === 'fill' ? I18N.tipFill : I18N.tipCross;
  }

  function buildBoardDOM() {
    const mat = $('pn-matrix');
    mat.className = `pn-matrix sz-${size}`;
    mat.style.gridTemplateColumns = `auto repeat(${size}, auto)`;
    mat.innerHTML = '';

    // Corner empty cell
    const corner = document.createElement('div');
    mat.appendChild(corner);

    // Top column clues
    for (let c = 0; c < size; c++) {
      const div = document.createElement('div');
      div.className = 'pn-clue-col';
      div.id = `col-clue-${c}`;
      div.innerHTML = colClues[c].map((n) => `<span>${n}</span>`).join('');
      mat.appendChild(div);
    }

    // Rows
    for (let r = 0; r < size; r++) {
      const rc = document.createElement('div');
      rc.className = 'pn-clue-row';
      rc.id = `row-clue-${r}`;
      rc.innerHTML = rowClues[r].map((n) => `<span>${n}</span>`).join('');
      mat.appendChild(rc);

      for (let c = 0; c < size; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pn-cell';
        if (size === 10 && c === 4) btn.classList.add('b-right');
        if (size === 10 && r === 4) btn.classList.add('b-bottom');
        btn.dataset.r = String(r);
        btn.dataset.c = String(c);

        btn.addEventListener('pointerdown', (e) => {
          if (solved) return;
          e.preventDefault();
          const useCross = e.button === 2 || tool === 'cross';
          const cur = user[r][c];
          if (useCross) paintingVal = cur === 2 ? 0 : 2;
          else paintingVal = cur === 1 ? 0 : 1;
          applyPaint(r, c, paintingVal);
        });
        btn.addEventListener('pointerenter', () => {
          if (paintingVal !== null && !solved) applyPaint(r, c, paintingVal);
        });
        btn.addEventListener('contextmenu', (e) => e.preventDefault());
        mat.appendChild(btn);
      }
    }

    syncCells();
  }

  window.addEventListener('pointerup', () => { paintingVal = null; });

  function syncCells() {
    const cells = $('pn-matrix').querySelectorAll('.pn-cell');
    cells.forEach((el) => {
      const r = Number(el.dataset.r);
      const c = Number(el.dataset.c);
      const v = user[r][c];
      el.classList.toggle('is-filled', v === 1);
      el.classList.toggle('is-crossed', v === 2);
      el.textContent = v === 2 ? '×' : '';
    });
  }

  function applyPaint(r, c, val) {
    if (user[r][c] === val) return;
    user[r][c] = val;
    if (val === 1) SFX.fill(); else SFX.cross();
    syncCells();
    evaluate(true);
    saveState();
  }

  function evaluate(playAudio) {
    let allMatch = true;
    let newlySolvedLine = false;

    for (let r = 0; r < size; r++) {
      const curClue = computeClues(user[r].map((v) => (v === 1 ? 1 : 0)));
      const ok = arraysEqual(curClue, rowClues[r]);
      if (!ok) allMatch = false;
      if (ok && !solvedRowsPrev[r]) newlySolvedLine = true;
      solvedRowsPrev[r] = ok;
      const el = $(`row-clue-${r}`);
      if (el) el.classList.toggle('is-done', ok);
    }

    for (let c = 0; c < size; c++) {
      const colVals = Array.from({ length: size }, (_, r) => (user[r][c] === 1 ? 1 : 0));
      const curClue = computeClues(colVals);
      const ok = arraysEqual(curClue, colClues[c]);
      if (!ok) allMatch = false;
      if (ok && !solvedColsPrev[c]) newlySolvedLine = true;
      solvedColsPrev[c] = ok;
      const el = $(`col-clue-${c}`);
      if (el) el.classList.toggle('is-done', ok);
    }

    if (allMatch && !solved) {
      solved = true;
      paintingVal = null;
      SFX.win();
      const st = hintsUsed === 0 ? 3 : hintsUsed <= 2 ? 2 : 1;
      state.stars[String(puzzle.id)] = Math.max(state.stars[String(puzzle.id)] || 0, st);
      saveState();
      updateHUD();

      $('win-eyebrow').textContent = I18N.winEyebrow;
      $('win-title').textContent = LANG === 'es' ? puzzle.es : puzzle.en;
      $('win-stars').textContent = '★'.repeat(st) + '☆'.repeat(3 - st);
      $('win-copy').textContent = I18N.winCopy;
      $('btn-next').textContent = I18N.nextArt;
      $('overlay-win').classList.remove('hidden');
    } else if (playAudio && newlySolvedLine) {
      SFX.lineOk();
    }
  }

  function useHint() {
    if (solved) return;
    const wrong = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (sol[r][c] === 1 && user[r][c] !== 1) wrong.push([r, c, 1]);
        else if (sol[r][c] === 0 && user[r][c] === 1) wrong.push([r, c, 2]);
      }
    }
    if (!wrong.length) return;
    const [r, c, target] = wrong[Math.floor(Math.random() * wrong.length)];
    user[r][c] = target;
    hintsUsed += 1;
    SFX.hint();
    syncCells();
    evaluate(true);
    updateHUD();
    saveState();
  }

  function startPuzzle(id, { restore = false } = {}) {
    solved = false;
    paintingVal = null;
    $('overlay-win').classList.add('hidden');
    puzzle = PUZZLES.find((p) => p.id === id) || PUZZLES[0];
    state.currentId = puzzle.id;
    size = puzzle.grid.length;
    sol = puzzle.grid.map((row) => row.split('').map(Number));
    rowClues = sol.map((row) => computeClues(row));
    colClues = Array.from({ length: size }, (_, c) => computeClues(sol.map((row) => row[c])));

    if (restore && state.activeRun && state.activeRun.id === puzzle.id && state.activeRun.user) {
      user = state.activeRun.user;
      hintsUsed = state.activeRun.hintsUsed || 0;
    } else {
      user = Array.from({ length: size }, () => Array(size).fill(0));
      hintsUsed = 0;
    }

    solvedRowsPrev = Array(size).fill(false);
    solvedColsPrev = Array(size).fill(false);
    buildBoardDOM();
    evaluate(false);
    updateHUD();
    saveState();
  }

  function renderGallery() {
    const grid = $('gallery-grid');
    grid.innerHTML = '';
    PUZZLES.forEach((p) => {
      const st = state.stars[String(p.id)] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pn-art-btn' + (p.id === puzzle.id ? ' is-current' : '');
      const title = st > 0 ? (LANG === 'es' ? p.es : p.en) : `#${p.id} · ${p.grid.length}×${p.grid.length}`;
      btn.innerHTML = `<strong>${title}</strong><small>${'★'.repeat(st) + '☆'.repeat(3 - st)}</small>`;
      btn.addEventListener('click', () => {
        $('modal-gallery').classList.add('hidden');
        startPuzzle(p.id, { restore: false });
      });
      grid.appendChild(btn);
    });
  }

  $('btn-tool-fill').addEventListener('click', () => { tool = 'fill'; updateHUD(); });
  $('btn-tool-cross').addEventListener('click', () => { tool = 'cross'; updateHUD(); });
  $('btn-hint').addEventListener('click', useHint);
  $('btn-reset').addEventListener('click', () => startPuzzle(puzzle.id, { restore: false }));
  $('btn-gallery').addEventListener('click', () => { renderGallery(); $('modal-gallery').classList.remove('hidden'); });
  $('btn-mute').addEventListener('click', () => { state.muted = !state.muted; saveState(); updateHUD(); });
  $('btn-next').addEventListener('click', () => {
    const nextId = puzzle.id < PUZZLES.length ? puzzle.id + 1 : 1;
    startPuzzle(nextId, { restore: false });
  });
  $('btn-replay').addEventListener('click', () => startPuzzle(puzzle.id, { restore: false }));
  document.querySelectorAll('[data-close-modal]').forEach((b) => {
    b.addEventListener('click', () => $(b.dataset.closeModal).classList.add('hidden'));
  });
  $('modal-gallery').addEventListener('click', (e) => {
    if (e.target === $('modal-gallery')) $('modal-gallery').classList.add('hidden');
  });

  startPuzzle(state.activeRun ? state.activeRun.id : state.currentId, { restore: Boolean(state.activeRun) });
})();
