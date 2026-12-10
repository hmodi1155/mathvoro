(() => {
  'use strict';

  const LANG = (document.documentElement.lang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  const STORAGE_KEY = 'mv_block_cascade_v1';
  const SIZE = 8;

  const I18N = {
    en: {
      soundOn: 'Sound: On',
      soundOff: 'Sound: Off',
      swapLabel: 'Swap Tray',
      combo: 'COMBO',
      double: 'DOUBLE BLAST!',
      triple: 'TRIPLE CASCADE!',
      mega: 'MEGA CASCADE!',
      gameOverEyebrow: 'NO MOVES LEFT',
      gameOverTitle: 'Board Full!',
      gameOverCopy: 'Try leaving 3×3 open zones for big blocks and chaining consecutive line clears.',
      missionClearEyebrow: 'MISSION ACCOMPLISHED',
      missionClearTitle: 'Mission Complete!',
      missionClearCopy: 'Clean spatial planning! Ready for the next tactical objective?',
      nextMission: 'Next Mission →',
      playAgain: 'New Game',
      tipText: 'Drag any block onto the 8×8 board — or tap a piece then tap the grid. Fill full rows or columns to blast!',
      missions: [
        { id: 1, type: 'lines', target: 3, title: 'Warm-Up Blast', desc: 'Clear 3 full rows or columns' },
        { id: 2, type: 'score', target: 300, title: 'Gem Collector', desc: 'Reach 300 points in one run' },
        { id: 3, type: 'multi', target: 2, title: 'Double Synergy', desc: 'Clear 2+ lines in a single move' },
        { id: 4, type: 'lines', target: 6, title: 'Grid Sweeper', desc: 'Clear 6 lines in one run' },
        { id: 5, type: 'streak', target: 2, title: 'Chain Starter', desc: 'Clear lines on 2 consecutive turns' },
        { id: 6, type: 'score', target: 650, title: 'Crystal Tactician', desc: 'Reach 650 points in one run' },
        { id: 7, type: 'lines', target: 10, title: 'Cascade Runner', desc: 'Clear 10 lines in one run' },
        { id: 8, type: 'multi', target: 3, title: 'Triple Nova', desc: 'Clear 3+ lines in a single move' },
        { id: 9, type: 'streak', target: 3, title: 'Hot Streak', desc: 'Clear lines on 3 consecutive turns' },
        { id: 10, type: 'score', target: 1200, title: 'Obsidian Master', desc: 'Reach 1,200 points in one run' },
        { id: 11, type: 'lines', target: 16, title: 'Line Architect', desc: 'Clear 16 lines in one run' },
        { id: 12, type: 'score', target: 1800, title: 'Prism Legend', desc: 'Reach 1,800 points in one run' },
        { id: 13, type: 'streak', target: 4, title: 'Unstoppable Flow', desc: 'Clear lines on 4 consecutive turns' },
        { id: 14, type: 'lines', target: 24, title: 'Board Dominator', desc: 'Clear 24 lines in one run' },
        { id: 15, type: 'score', target: 3000, title: 'Cascade Grandmaster', desc: 'Reach 3,000 points in one run' },
      ],
    },
    es: {
      soundOn: 'Sonido: Sí',
      soundOff: 'Sonido: No',
      swapLabel: 'Cambiar Piezas',
      combo: 'COMBO',
      double: '¡DOBLE EXPLOSIÓN!',
      triple: '¡CASCADA TRIPLE!',
      mega: '¡MEGA CASCADA!',
      gameOverEyebrow: 'SIN MOVIMIENTOS',
      gameOverTitle: '¡Tablero lleno!',
      gameOverCopy: 'Deja espacios abiertos de 3×3 para piezas grandes y encadena varias líneas seguidas.',
      missionClearEyebrow: 'MISIÓN COMPLETADA',
      missionClearTitle: '¡Objetivo logrado!',
      missionClearCopy: '¡Excelente visión espacial! ¿Listo para el siguiente reto táctico?',
      nextMission: 'Siguiente misión →',
      playAgain: 'Nueva partida',
      tipText: 'Arrastra cualquier bloque al tablero 8×8 o toca una pieza y luego una casilla. ¡Completa filas o columnas para despejar!',
      missions: [
        { id: 1, type: 'lines', target: 3, title: 'Calentamiento', desc: 'Limpia 3 filas o columnas' },
        { id: 2, type: 'score', target: 300, title: 'Coleccionista', desc: 'Consigue 300 puntos en una partida' },
        { id: 3, type: 'multi', target: 2, title: 'Doble Sinergia', desc: 'Limpia 2 o más líneas en un solo turno' },
        { id: 4, type: 'lines', target: 6, title: 'Barredor de Tablero', desc: 'Limpia 6 líneas en una partida' },
        { id: 5, type: 'streak', target: 2, title: 'Inicio de Cadena', desc: 'Limpia líneas en 2 turnos seguidos' },
        { id: 6, type: 'score', target: 650, title: 'Táctico de Cristal', desc: 'Consigue 650 puntos en una partida' },
        { id: 7, type: 'lines', target: 10, title: 'Ritmo Cascada', desc: 'Limpia 10 líneas en una partida' },
        { id: 8, type: 'multi', target: 3, title: 'Nova Triple', desc: 'Limpia 3 o más líneas en un turno' },
        { id: 9, type: 'streak', target: 3, title: 'Racha Imparable', desc: 'Limpia líneas en 3 turnos seguidos' },
        { id: 10, type: 'score', target: 1200, title: 'Maestro Obsidiana', desc: 'Consigue 1,200 puntos en una partida' },
        { id: 11, type: 'lines', target: 16, title: 'Arquitecto', desc: 'Limpia 16 líneas en una partida' },
        { id: 12, type: 'score', target: 1800, title: 'Leyenda Prisma', desc: 'Consigue 1,800 puntos en una partida' },
        { id: 13, type: 'streak', target: 4, title: 'Flujo Perfecto', desc: 'Limpia líneas en 4 turnos seguidos' },
        { id: 14, type: 'lines', target: 24, title: 'Dominador Total', desc: 'Limpia 24 líneas en una partida' },
        { id: 15, type: 'score', target: 3000, title: 'Gran Maestro', desc: 'Consigue 3,000 puntos en una partida' },
      ],
    },
  }[LANG];

  const SHAPES = [
    [[0, 0]],
    [[0, 0], [0, 1]],
    [[0, 0], [1, 0]],
    [[0, 0], [0, 1], [0, 2]],
    [[0, 0], [1, 0], [2, 0]],
    [[0, 0], [0, 1], [1, 0]],
    [[0, 0], [0, 1], [1, 1]],
    [[0, 0], [1, 0], [1, 1]],
    [[0, 1], [1, 0], [1, 1]],
    [[0, 0], [0, 1], [1, 0], [1, 1]],
    [[0, 0], [0, 1], [0, 2], [0, 3]],
    [[0, 0], [1, 0], [2, 0], [3, 0]],
    [[0, 0], [0, 1], [0, 2], [1, 1]],
    [[1, 0], [0, 1], [1, 1], [1, 2]],
    [[0, 0], [1, 0], [2, 0], [2, 1]],
    [[0, 1], [1, 1], [2, 1], [2, 0]],
    [[0, 0], [0, 1], [1, 1], [1, 2]],
    [[0, 1], [0, 2], [1, 0], [1, 1]],
    [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]],
    [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]],
    [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]],
    [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
    [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
    [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
  ];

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
    const tone = (freq, dur, type = 'triangle', gainVal = 0.08, delay = 0) => {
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
      pick: () => tone(420, 0.06, 'sine', 0.06),
      place: () => { tone(260, 0.08, 'triangle', 0.09); tone(340, 0.08, 'sine', 0.06, 0.03); },
      clear: (lines, streak) => {
        const base = 440 * Math.pow(1.06, Math.min(8, streak + lines));
        [1, 1.25, 1.5, 2].slice(0, Math.min(4, lines + 1)).forEach((m, i) => {
          tone(base * m, 0.2, 'triangle', 0.09, i * 0.055);
        });
      },
      swap: () => { tone(520, 0.08, 'sine', 0.07); tone(680, 0.1, 'sine', 0.07, 0.05); },
      win: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, i * 0.08)),
      over: () => { tone(280, 0.2, 'sawtooth', 0.06); tone(190, 0.3, 'sawtooth', 0.06, 0.14); },
    };
  })();

  const defaultState = () => ({
    mode: 'endless', // 'endless' | 'missions'
    currentMission: 1,
    completedMissions: [],
    bestScore: 0,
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
  let board = [];
  let tray = [null, null, null];
  let score = 0;
  let linesCleared = 0;
  let comboStreak = 0;
  let maxMulti = 0;
  let maxStreak = 0;
  let swaps = 1;
  let swapProgress = 0;
  let selectedSlot = -1;
  let gameEnded = false;

  // Drag state
  let draggingSlot = -1;
  let dragAnchor = null; // { r, c }

  const $ = (id) => document.getElementById(id);

  function saveState() {
    try {
      state.run = !gameEnded ? {
        mode: state.mode,
        mission: state.currentMission,
        board,
        tray,
        score,
        linesCleared,
        comboStreak,
        maxMulti,
        maxStreak,
        swaps,
        swapProgress,
      } : null;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }

  function randomPiece() {
    // Slightly weight smaller/medium shapes when board is fuller for fair fun
    const filled = board.flat().filter((v) => v !== -1).length;
    const pool = filled > 42 ? SHAPES.slice(0, 18) : SHAPES;
    const cells = pool[Math.floor(Math.random() * pool.length)];
    const color = Math.floor(Math.random() * 6);
    const maxR = Math.max(...cells.map((p) => p[0]));
    const maxC = Math.max(...cells.map((p) => p[1]));
    return { cells, color, rows: maxR + 1, cols: maxC + 1 };
  }

  function refillTray() {
    tray = [randomPiece(), randomPiece(), randomPiece()];
    // Ensure at least one piece in the fresh tray fits if any space exists
    if (!tray.some((p) => canFitAnywhere(p))) {
      for (const s of SHAPES.slice(0, 10)) {
        const cand = {
          cells: s,
          color: Math.floor(Math.random() * 6),
          rows: Math.max(...s.map((p) => p[0])) + 1,
          cols: Math.max(...s.map((p) => p[1])) + 1,
        };
        if (canFitAnywhere(cand)) {
          tray[0] = cand;
          break;
        }
      }
    }
  }

  function canPlace(piece, r0, c0) {
    if (!piece) return false;
    for (const [dr, dc] of piece.cells) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return false;
      if (board[r][c] !== -1) return false;
    }
    return true;
  }

  function canFitAnywhere(piece) {
    if (!piece) return false;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (canPlace(piece, r, c)) return true;
      }
    }
    return false;
  }

  function getPredictedClears(piece, r0, c0) {
    const temp = board.map((row) => row.slice());
    for (const [dr, dc] of piece.cells) temp[r0 + dr][c0 + dc] = piece.color;
    const rows = [];
    const cols = [];
    for (let r = 0; r < SIZE; r++) if (temp[r].every((v) => v !== -1)) rows.push(r);
    for (let c = 0; c < SIZE; c++) {
      let full = true;
      for (let r = 0; r < SIZE; r++) if (temp[r][c] === -1) { full = false; break; }
      if (full) cols.push(c);
    }
    return { rows, cols };
  }

  function initBoardDOM() {
    const el = $('bc-board');
    el.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cell = document.createElement('div');
        cell.className = 'bc-cell';
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);
        cell.addEventListener('pointerenter', () => {
          if (selectedSlot !== -1 && draggingSlot === -1) showPreview(tray[selectedSlot], r, c);
        });
        cell.addEventListener('click', () => {
          if (selectedSlot !== -1 && tray[selectedSlot]) {
            const p = tray[selectedSlot];
            const ar = Math.max(0, Math.min(SIZE - p.rows, r - Math.floor(p.rows / 2)));
            const ac = Math.max(0, Math.min(SIZE - p.cols, c - Math.floor(p.cols / 2)));
            if (canPlace(p, r, c)) placePiece(selectedSlot, r, c);
            else if (canPlace(p, ar, ac)) placePiece(selectedSlot, ar, ac);
          }
        });
        el.appendChild(cell);
      }
    }
    el.addEventListener('pointerleave', () => {
      if (draggingSlot === -1) clearPreview();
    });
  }

  function renderBoard() {
    const cells = $('bc-board').children;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cell = cells[r * SIZE + c];
        const v = board[r][c];
        cell.className = v === -1 ? 'bc-cell' : `bc-cell is-filled c-${v}`;
      }
    }
  }

  function clearPreview() {
    const cells = $('bc-board').children;
    for (let i = 0; i < cells.length; i++) {
      cells[i].classList.remove('is-ghost', 'is-will-clear');
    }
  }

  function showPreview(piece, r0, c0) {
    clearPreview();
    if (!piece) return false;
    let tr = r0;
    let tc = c0;
    if (!canPlace(piece, tr, tc)) {
      const ar = Math.max(0, Math.min(SIZE - piece.rows, r0 - Math.floor(piece.rows / 2)));
      const ac = Math.max(0, Math.min(SIZE - piece.cols, c0 - Math.floor(piece.cols / 2)));
      if (canPlace(piece, ar, ac)) { tr = ar; tc = ac; }
      else return false;
    }
    const cells = $('bc-board').children;
    for (const [dr, dc] of piece.cells) {
      cells[(tr + dr) * SIZE + (tc + dc)].classList.add('is-ghost');
    }
    const { rows, cols } = getPredictedClears(piece, tr, tc);
    for (const r of rows) {
      for (let c = 0; c < SIZE; c++) cells[r * SIZE + c].classList.add('is-will-clear');
    }
    for (const c of cols) {
      for (let r = 0; r < SIZE; r++) cells[r * SIZE + c].classList.add('is-will-clear');
    }
    return { r: tr, c: tc };
  }

  function renderMiniPiece(piece, container, cellSize = 16) {
    container.innerHTML = '';
    if (!piece) return;
    const grid = document.createElement('div');
    grid.className = 'bc-mini-grid';
    grid.style.gridTemplateColumns = `repeat(${piece.cols}, ${cellSize}px)`;
    const set = new Set(piece.cells.map(([r, c]) => `${r},${c}`));
    for (let r = 0; r < piece.rows; r++) {
      for (let c = 0; c < piece.cols; c++) {
        const div = document.createElement('div');
        div.style.width = `${cellSize}px`;
        div.style.height = `${cellSize}px`;
        if (set.has(`${r},${c}`)) div.className = `bc-mini-cell bc-cell is-filled c-${piece.color}`;
        else div.className = 'bc-mini-cell empty';
        grid.appendChild(div);
      }
    }
    container.appendChild(grid);
  }

  function renderTray() {
    const trayEl = $('bc-tray');
    trayEl.innerHTML = '';
    tray.forEach((piece, idx) => {
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'bc-piece-slot';
      if (!piece) slot.classList.add('is-empty');
      else if (!canFitAnywhere(piece)) slot.classList.add('is-unplayable');
      if (idx === selectedSlot) slot.classList.add('is-selected');
      renderMiniPiece(piece, slot, window.innerWidth <= 820 ? 13 : 16);

      slot.addEventListener('pointerdown', (e) => {
        if (!piece || gameEnded) return;
        e.preventDefault();
        SFX.pick();
        selectedSlot = idx;
        draggingSlot = idx;
        renderTray();
        startDragVisual(piece, e.clientX, e.clientY, e.pointerType === 'touch');
      });

      trayEl.appendChild(slot);
    });
  }

  function startDragVisual(piece, x, y, isTouch) {
    const fl = $('bc-drag-floater');
    renderMiniPiece(piece, fl, 24);
    fl.style.display = 'block';
    updateDragPosition(x, y, isTouch);
  }

  function updateDragPosition(x, y, isTouch) {
    const fl = $('bc-drag-floater');
    const liftY = isTouch ? y - 64 : y;
    fl.style.left = `${x}px`;
    fl.style.top = `${liftY}px`;

    const boardRect = $('bc-board').getBoundingClientRect();
    const piece = tray[draggingSlot];
    if (!piece) return;

    const cellW = (boardRect.width - 20) / SIZE;
    const cellH = (boardRect.height - 20) / SIZE;
    const relX = x - (boardRect.left + 10);
    const relY = liftY - (boardRect.top + 10);
    const centerC = Math.round(relX / cellW - piece.cols / 2);
    const centerR = Math.round(relY / cellH - piece.rows / 2);

    if (canPlace(piece, centerR, centerC)) {
      dragAnchor = showPreview(piece, centerR, centerC);
    } else {
      // Check immediate neighbors for forgiving touch snapping
      let found = null;
      for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        if (canPlace(piece, centerR + dr, centerC + dc)) {
          found = showPreview(piece, centerR + dr, centerC + dc);
          break;
        }
      }
      if (!found) {
        clearPreview();
        dragAnchor = null;
      } else {
        dragAnchor = found;
      }
    }
  }

  window.addEventListener('pointermove', (e) => {
    if (draggingSlot === -1) return;
    updateDragPosition(e.clientX, e.clientY, e.pointerType === 'touch');
  });

  window.addEventListener('pointerup', () => {
    if (draggingSlot === -1) return;
    const idx = draggingSlot;
    draggingSlot = -1;
    $('bc-drag-floater').style.display = 'none';
    if (dragAnchor) {
      const { r, c } = dragAnchor;
      dragAnchor = null;
      placePiece(idx, r, c);
    } else {
      clearPreview();
    }
  });

  function spawnPopup(text) {
    const pop = document.createElement('div');
    pop.className = 'bc-float-pop';
    pop.textContent = text;
    $('bc-board-wrap').appendChild(pop);
    setTimeout(() => pop.remove(), 920);
  }

  function placePiece(slotIdx, r0, c0) {
    const piece = tray[slotIdx];
    if (!piece || !canPlace(piece, r0, c0) || gameEnded) return;

    clearPreview();
    for (const [dr, dc] of piece.cells) board[r0 + dr][c0 + dc] = piece.color;
    tray[slotIdx] = null;
    selectedSlot = -1;

    const placePts = piece.cells.length * 10;
    score += placePts;

    // Check full rows & cols
    const fullRows = [];
    const fullCols = [];
    for (let r = 0; r < SIZE; r++) if (board[r].every((v) => v !== -1)) fullRows.push(r);
    for (let c = 0; c < SIZE; c++) {
      let ok = true;
      for (let r = 0; r < SIZE; r++) if (board[r][c] === -1) { ok = false; break; }
      if (ok) fullCols.push(c);
    }

    const totalLines = fullRows.length + fullCols.length;
    renderBoard();

    if (totalLines > 0) {
      comboStreak += 1;
      maxStreak = Math.max(maxStreak, comboStreak);
      maxMulti = Math.max(maxMulti, totalLines);
      linesCleared += totalLines;
      swapProgress += totalLines;
      while (swapProgress >= 5) {
        swapProgress -= 5;
        if (swaps < 3) swaps += 1;
      }

      const lineBonus = totalLines * 100 * totalLines + (comboStreak > 1 ? comboStreak * 40 : 0);
      score += lineBonus;
      SFX.clear(totalLines, comboStreak);

      const cells = $('bc-board').children;
      const toClear = new Set();
      for (const r of fullRows) for (let c = 0; c < SIZE; c++) toClear.add(r * SIZE + c);
      for (const c of fullCols) for (let r = 0; r < SIZE; r++) toClear.add(r * SIZE + c);
      toClear.forEach((idx) => cells[idx].classList.add('is-clearing'));

      let label = `+${lineBonus}`;
      if (totalLines >= 4) label = `${I18N.mega} +${lineBonus}`;
      else if (totalLines === 3) label = `${I18N.triple} +${lineBonus}`;
      else if (totalLines === 2) label = `${I18N.double} +${lineBonus}`;
      else if (comboStreak >= 2) label = `${I18N.combo} ×${comboStreak} +${lineBonus}`;
      spawnPopup(label);

      setTimeout(() => {
        for (const r of fullRows) for (let c = 0; c < SIZE; c++) board[r][c] = -1;
        for (const c of fullCols) for (let r = 0; r < SIZE; r++) board[r][c] = -1;
        finishTurn();
      }, 280);
    } else {
      comboStreak = 0;
      SFX.place();
      finishTurn();
    }
  }

  function finishTurn() {
    if (score > state.bestScore) state.bestScore = score;
    if (tray.every((p) => p === null)) refillTray();
    renderBoard();
    renderTray();
    updateHUD();

    // Check mission completion
    if (state.mode === 'missions') {
      const m = I18N.missions[state.currentMission - 1];
      const cur = m.type === 'lines' ? linesCleared : m.type === 'score' ? score : m.type === 'multi' ? maxMulti : maxStreak;
      if (cur >= m.target) {
        gameEnded = true;
        if (!state.completedMissions.includes(m.id)) state.completedMissions.push(m.id);
        SFX.win();
        saveState();
        showEndOverlay(true);
        return;
      }
    }

    // Check game over
    const anyMoves = tray.some((p) => p && canFitAnywhere(p));
    if (!anyMoves) {
      gameEnded = true;
      SFX.over();
      saveState();
      showEndOverlay(false);
      return;
    }

    saveState();
  }

  function showEndOverlay(missionWon) {
    $('end-eyebrow').textContent = missionWon ? I18N.missionClearEyebrow : I18N.gameOverEyebrow;
    $('end-title').textContent = missionWon ? I18N.missionClearTitle : I18N.gameOverTitle;
    $('end-copy').textContent = missionWon ? I18N.missionClearCopy : I18N.gameOverCopy;
    $('res-score').textContent = String(score);
    $('res-lines').textContent = String(linesCleared);
    $('res-best').textContent = String(state.bestScore);
    $('btn-end-primary').textContent = missionWon && state.currentMission < I18N.missions.length
      ? I18N.nextMission
      : I18N.playAgain;
    $('btn-end-primary').dataset.action = missionWon && state.currentMission < I18N.missions.length ? 'next' : 'restart';
    $('overlay-end').classList.remove('hidden');
  }

  function updateHUD() {
    $('hud-score').textContent = String(score);
    $('hud-lines').textContent = String(linesCleared);
    $('hud-combo').textContent = `×${Math.max(1, comboStreak)}`;
    $('hud-best').textContent = String(state.bestScore);
    $('hud-missions-pill').textContent = `${state.completedMissions.length}/${I18N.missions.length}`;
    $('btn-swap').textContent = `🔀 ${I18N.swapLabel} (${swaps})`;
    $('btn-swap').disabled = swaps <= 0 || gameEnded;
    $('btn-mute').textContent = state.muted ? I18N.soundOff : I18N.soundOn;
    $('btn-mute').setAttribute('aria-pressed', String(state.muted));

    const isMissions = state.mode === 'missions';
    $('tab-endless').classList.toggle('is-active', !isMissions);
    $('tab-missions').classList.toggle('is-active', isMissions);
    $('mission-bar').hidden = !isMissions;
    if (isMissions) {
      const m = I18N.missions[state.currentMission - 1];
      const cur = m.type === 'lines' ? linesCleared : m.type === 'score' ? score : m.type === 'multi' ? maxMulti : maxStreak;
      $('mission-desc').textContent = `#${m.id} ${m.title}: ${m.desc}`;
      $('mission-progress').textContent = `${Math.min(cur, m.target)} / ${m.target}`;
    }
  }

  function startNewRun({ restore = false } = {}) {
    gameEnded = false;
    selectedSlot = -1;
    $('overlay-end').classList.add('hidden');

    if (restore && state.run && Array.isArray(state.run.board)) {
      const r = state.run;
      state.mode = r.mode;
      state.currentMission = r.mission || 1;
      board = r.board;
      tray = r.tray;
      score = r.score || 0;
      linesCleared = r.linesCleared || 0;
      comboStreak = r.comboStreak || 0;
      maxMulti = r.maxMulti || 0;
      maxStreak = r.maxStreak || 0;
      swaps = r.swaps ?? 1;
      swapProgress = r.swapProgress || 0;
    } else {
      board = Array.from({ length: SIZE }, () => Array(SIZE).fill(-1));
      score = 0;
      linesCleared = 0;
      comboStreak = 0;
      maxMulti = 0;
      maxStreak = 0;
      swaps = 1;
      swapProgress = 0;
      refillTray();
    }

    renderBoard();
    renderTray();
    updateHUD();
    saveState();
  }

  function renderMissionsModal() {
    const list = $('missions-list');
    list.innerHTML = '';
    I18N.missions.forEach((m) => {
      const done = state.completedMissions.includes(m.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bc-mission-item' + (done ? ' is-done' : '') + (state.mode === 'missions' && state.currentMission === m.id ? ' is-current' : '');
      btn.innerHTML = `<div><strong>#${m.id} ${m.title}</strong><div style="font-size:12.5px;color:#94a3b8">${m.desc}</div></div><span>${done ? '★' : '▶'}</span>`;
      btn.addEventListener('click', () => {
        state.mode = 'missions';
        state.currentMission = m.id;
        $('modal-missions').classList.add('hidden');
        startNewRun({ restore: false });
      });
      list.appendChild(btn);
    });
  }

  function wireEvents() {
    $('tab-endless').addEventListener('click', () => {
      if (state.mode === 'endless') return;
      state.mode = 'endless';
      startNewRun({ restore: false });
    });
    $('tab-missions').addEventListener('click', () => {
      if (state.mode === 'missions') return;
      state.mode = 'missions';
      startNewRun({ restore: false });
    });
    $('btn-swap').addEventListener('click', () => {
      if (swaps <= 0 || gameEnded) return;
      swaps -= 1;
      selectedSlot = -1;
      SFX.swap();
      refillTray();
      renderTray();
      updateHUD();
      saveState();
    });
    $('btn-restart').addEventListener('click', () => startNewRun({ restore: false }));
    $('btn-mute').addEventListener('click', () => {
      state.muted = !state.muted;
      saveState();
      updateHUD();
    });
    $('btn-missions').addEventListener('click', () => {
      renderMissionsModal();
      $('modal-missions').classList.remove('hidden');
    });
    $('btn-end-primary').addEventListener('click', () => {
      if ($('btn-end-primary').dataset.action === 'next') state.currentMission += 1;
      startNewRun({ restore: false });
    });
    document.querySelectorAll('[data-close-modal]').forEach((b) => {
      b.addEventListener('click', () => $(b.dataset.closeModal).classList.add('hidden'));
    });
    $('modal-missions').addEventListener('click', (e) => {
      if (e.target === $('modal-missions')) $('modal-missions').classList.add('hidden');
    });
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (k === 'm') { state.muted = !state.muted; saveState(); updateHUD(); }
      else if (k === 'r') startNewRun({ restore: false });
    });
  }

  initBoardDOM();
  wireEvents();
  startNewRun({ restore: Boolean(state.run) });
})();
