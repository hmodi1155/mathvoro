(() => {
  'use strict';

  const LANG = (document.documentElement.lang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  const STORAGE_KEY = 'mv_cyber_sudoku_v1';

  const MODES = {
    mini6: { size: 6, boxR: 2, boxC: 3, clues: 17 },
    easy9: { size: 9, boxR: 3, boxC: 3, clues: 44 },
    med9: { size: 9, boxR: 3, boxC: 3, clues: 34 },
    exp9: { size: 9, boxR: 3, boxC: 3, clues: 27 },
  };

  const I18N = {
    en: {
      soundOn: 'Sound: On',
      soundOff: 'Sound: Off',
      notesOn: '✎ Notes: ON',
      notesOff: '✎ Notes: OFF',
      tip: 'Tap any cell and press a number (or type 1–9 on keyboard). Toggle Notes (N) to pencil candidate digits.',
      winTitle: 'Sudoku Complete!',
      winCopy: 'Every row, column, and box aligned with zero conflicts.',
    },
    es: {
      soundOn: 'Sonido: Sí',
      soundOff: 'Sonido: No',
      notesOn: '✎ Notas: SÍ',
      notesOff: '✎ Notas: NO',
      tip: 'Toca cualquier casilla y pulsa un número (o usa teclas 1–9). Activa Notas (N) para apuntar candidatos.',
      winTitle: '¡Sudoku completado!',
      winCopy: 'Todas las filas, columnas y bloques encajan sin conflictos.',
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
      g.gain.exponentialRampToValueAtTime(gainVal, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    };
    return {
      place: () => tone(520, 0.07, 'sine', 0.06),
      note: () => tone(680, 0.04, 'triangle', 0.04),
      erase: () => tone(310, 0.06, 'sine', 0.05),
      err: () => tone(185, 0.14, 'sawtooth', 0.05),
      hint: () => { tone(660, 0.09, 'sine', 0.06); tone(880, 0.14, 'triangle', 0.06, 0.05); },
      win: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, i * 0.075)),
    };
  })();

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function generateFullGrid(size, boxR, boxC) {
    // Pattern formula guarantees a valid Latin Sudoku grid for any boxR * boxC = size
    const pattern = (r, c) => (boxC * (r % boxR) + Math.floor(r / boxR) + c) % size;
    const rBands = shuffle(Array.from({ length: size / boxR }, (_, i) => i));
    const cStacks = shuffle(Array.from({ length: size / boxC }, (_, i) => i));
    const rows = [];
    rBands.forEach((b) => {
      shuffle(Array.from({ length: boxR }, (_, i) => b * boxR + i)).forEach((r) => rows.push(r));
    });
    const cols = [];
    cStacks.forEach((s) => {
      shuffle(Array.from({ length: boxC }, (_, i) => s * boxC + i)).forEach((c) => cols.push(c));
    });
    const nums = shuffle(Array.from({ length: size }, (_, i) => i + 1));
    return rows.map((r) => cols.map((c) => nums[pattern(r, c)]));
  }

  function buildPuzzle(modeKey) {
    const cfg = MODES[modeKey];
    const solution = generateFullGrid(cfg.size, cfg.boxR, cfg.boxC);
    const board = solution.map((r) => r.slice());
    const coords = shuffle(
      Array.from({ length: cfg.size * cfg.size }, (_, i) => [Math.floor(i / cfg.size), i % cfg.size])
    );
    const toRemove = cfg.size * cfg.size - cfg.clues;
    for (let i = 0; i < toRemove; i++) {
      const [r, c] = coords[i];
      board[r][c] = 0;
    }
    const given = board.map((row) => row.map((v) => v !== 0));
    return { size: cfg.size, boxR: cfg.boxR, boxC: cfg.boxC, solution, board, given };
  }

  const defaultState = () => ({
    mode: 'mini6',
    solvedCount: 0,
    bestTimes: { mini6: null, easy9: null, med9: null, exp9: null },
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
  let cfg = MODES.mini6;
  let solution = [];
  let board = [];
  let given = [];
  let notes = []; // size x size array of arrays
  let undoStack = [];
  let selR = -1;
  let selC = -1;
  let noteMode = false;
  let mistakes = 0;
  let elapsed = 0;
  let won = false;
  let timerId = null;

  const $ = (id) => document.getElementById(id);

  function fmtTime(s) {
    if (s === null || s === undefined) return '—';
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function saveState() {
    try {
      state.run = !won ? {
        mode: state.mode,
        solution,
        board,
        given,
        notes,
        mistakes,
        elapsed,
      } : null;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }

  function startTimer() {
    stopTimer();
    timerId = window.setInterval(() => {
      if (won) return;
      elapsed += 1;
      $('hud-time').textContent = fmtTime(elapsed);
      if (elapsed % 5 === 0) saveState();
    }, 1000);
  }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }

  function hasConflict(r, c) {
    const v = board[r][c];
    if (!v) return false;
    for (let i = 0; i < cfg.size; i++) {
      if (i !== c && board[r][i] === v) return true;
      if (i !== r && board[i][c] === v) return true;
    }
    const br = Math.floor(r / cfg.boxR) * cfg.boxR;
    const bc = Math.floor(c / cfg.boxC) * cfg.boxC;
    for (let rr = br; rr < br + cfg.boxR; rr++) {
      for (let cc = bc; cc < bc + cfg.boxC; cc++) {
        if ((rr !== r || cc !== c) && board[rr][cc] === v) return true;
      }
    }
    return false;
  }

  function updateHUD() {
    $('hud-time').textContent = fmtTime(elapsed);
    $('hud-mistakes').textContent = String(mistakes);
    $('hud-solved').textContent = String(state.solvedCount);
    $('hud-best').textContent = fmtTime(state.bestTimes[state.mode]);
    $('btn-mute').textContent = state.muted ? I18N.soundOff : I18N.soundOn;
    $('btn-mute').setAttribute('aria-pressed', String(state.muted));
    $('btn-notes').textContent = noteMode ? I18N.notesOn : I18N.notesOff;
    $('btn-notes').classList.toggle('is-active', noteMode);
    $('btn-undo').disabled = undoStack.length === 0 || won;
    document.querySelectorAll('[data-mode]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.mode === state.mode);
    });
  }

  function renderBoard() {
    const el = $('cs-board');
    el.style.gridTemplateColumns = `repeat(${cfg.size}, 1fr)`;
    el.innerHTML = '';

    const selVal = selR >= 0 && selC >= 0 ? board[selR][selC] : 0;
    const selBoxR = selR >= 0 ? Math.floor(selR / cfg.boxR) : -1;
    const selBoxC = selC >= 0 ? Math.floor(selC / cfg.boxC) : -1;

    for (let r = 0; r < cfg.size; r++) {
      for (let c = 0; c < cfg.size; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cs-cell';
        if (given[r][c]) btn.classList.add('is-given');
        if ((c + 1) % cfg.boxC === 0 && c < cfg.size - 1) btn.classList.add('b-right');
        if ((r + 1) % cfg.boxR === 0 && r < cfg.size - 1) btn.classList.add('b-bottom');

        const isSel = r === selR && c === selC;
        const isPeer = selR >= 0 && (r === selR || c === selC || (Math.floor(r / cfg.boxR) === selBoxR && Math.floor(c / cfg.boxC) === selBoxC));
        if (isPeer && !isSel) btn.classList.add('is-peer');
        if (selVal > 0 && board[r][c] === selVal && !isSel) btn.classList.add('is-same');
        if (isSel) btn.classList.add('is-selected');
        if (hasConflict(r, c)) btn.classList.add('is-error');

        if (board[r][c] > 0) {
          btn.textContent = String(board[r][c]);
        } else if (notes[r][c] && notes[r][c].length) {
          const nDiv = document.createElement('div');
          nDiv.className = 'cs-notes';
          nDiv.style.gridTemplateColumns = `repeat(${cfg.boxC}, 1fr)`;
          for (let d = 1; d <= cfg.size; d++) {
            const sp = document.createElement('span');
            sp.textContent = notes[r][c].includes(d) ? String(d) : '';
            nDiv.appendChild(sp);
          }
          btn.appendChild(nDiv);
        }

        btn.addEventListener('click', () => {
          selR = r;
          selC = c;
          renderBoard();
        });
        el.appendChild(btn);
      }
    }
    renderNumpad();
  }

  function renderNumpad() {
    const pad = $('cs-numpad');
    pad.innerHTML = '';
    const counts = Array(cfg.size + 1).fill(0);
    for (let r = 0; r < cfg.size; r++) for (let c = 0; c < cfg.size; c++) if (board[r][c] > 0) counts[board[r][c]]++;

    for (let d = 1; d <= cfg.size; d++) {
      const rem = Math.max(0, cfg.size - counts[d]);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cs-num-btn' + (rem === 0 ? ' is-done' : '');
      btn.innerHTML = `<strong>${d}</strong><small>${rem}</small>`;
      btn.addEventListener('click', () => enterDigit(d));
      pad.appendChild(btn);
    }
  }

  function clearPeerNotes(r, c, digit) {
    for (let i = 0; i < cfg.size; i++) {
      notes[r][i] = notes[r][i].filter((x) => x !== digit);
      notes[i][c] = notes[i][c].filter((x) => x !== digit);
    }
    const br = Math.floor(r / cfg.boxR) * cfg.boxR;
    const bc = Math.floor(c / cfg.boxC) * cfg.boxC;
    for (let rr = br; rr < br + cfg.boxR; rr++) {
      for (let cc = bc; cc < bc + cfg.boxC; cc++) {
        notes[rr][cc] = notes[rr][cc].filter((x) => x !== digit);
      }
    }
  }

  function enterDigit(d) {
    if (won || selR < 0 || selC < 0 || given[selR][selC]) return;
    undoStack.push({
      board: board.map((r) => r.slice()),
      notes: notes.map((r) => r.map((a) => a.slice())),
    });
    if (undoStack.length > 40) undoStack.shift();

    if (noteMode) {
      if (board[selR][selC] !== 0) board[selR][selC] = 0;
      const arr = notes[selR][selC];
      const idx = arr.indexOf(d);
      if (idx === -1) arr.push(d);
      else arr.splice(idx, 1);
      SFX.note();
    } else {
      board[selR][selC] = d;
      notes[selR][selC] = [];
      clearPeerNotes(selR, selC, d);
      if (hasConflict(selR, selC) || d !== solution[selR][selC]) {
        mistakes += 1;
        SFX.err();
      } else {
        SFX.place();
      }
    }

    renderBoard();
    checkWin();
    updateHUD();
    saveState();
  }

  function eraseCell() {
    if (won || selR < 0 || selC < 0 || given[selR][selC]) return;
    undoStack.push({
      board: board.map((r) => r.slice()),
      notes: notes.map((r) => r.map((a) => a.slice())),
    });
    board[selR][selC] = 0;
    notes[selR][selC] = [];
    SFX.erase();
    renderBoard();
    updateHUD();
    saveState();
  }

  function undoMove() {
    if (!undoStack.length || won) return;
    const prev = undoStack.pop();
    board = prev.board;
    notes = prev.notes;
    SFX.erase();
    renderBoard();
    updateHUD();
    saveState();
  }

  function useHint() {
    if (won) return;
    let r = selR;
    let c = selC;
    if (r < 0 || c < 0 || board[r][c] === solution[r][c]) {
      const empties = [];
      for (let rr = 0; rr < cfg.size; rr++) {
        for (let cc = 0; cc < cfg.size; cc++) {
          if (board[rr][cc] !== solution[rr][cc]) empties.push([rr, cc]);
        }
      }
      if (!empties.length) return;
      const pick = empties[Math.floor(Math.random() * empties.length)];
      r = pick[0]; c = pick[1];
    }
    selR = r; selC = c;
    board[r][c] = solution[r][c];
    notes[r][c] = [];
    clearPeerNotes(r, c, solution[r][c]);
    SFX.hint();
    renderBoard();
    checkWin();
    updateHUD();
    saveState();
  }

  function checkWin() {
    for (let r = 0; r < cfg.size; r++) {
      for (let c = 0; c < cfg.size; c++) {
        if (board[r][c] === 0 || hasConflict(r, c)) return;
      }
    }
    won = true;
    stopTimer();
    SFX.win();
    state.solvedCount += 1;
    const curBest = state.bestTimes[state.mode];
    if (curBest === null || elapsed < curBest) state.bestTimes[state.mode] = elapsed;
    saveState();
    updateHUD();

    $('res-time').textContent = fmtTime(elapsed);
    $('res-mistakes').textContent = String(mistakes);
    $('res-best').textContent = fmtTime(state.bestTimes[state.mode]);
    $('overlay-win').classList.remove('hidden');
  }

  function startPuzzle({ restore = false } = {}) {
    won = false;
    undoStack = [];
    selR = -1;
    selC = -1;
    $('overlay-win').classList.add('hidden');

    if (restore && state.run && state.run.board && state.run.solution) {
      state.mode = state.run.mode || 'mini6';
      cfg = MODES[state.mode];
      solution = state.run.solution;
      board = state.run.board;
      given = state.run.given;
      notes = state.run.notes || Array.from({ length: cfg.size }, () => Array.from({ length: cfg.size }, () => []));
      mistakes = state.run.mistakes || 0;
      elapsed = state.run.elapsed || 0;
    } else {
      cfg = MODES[state.mode];
      const p = buildPuzzle(state.mode);
      solution = p.solution;
      board = p.board;
      given = p.given;
      notes = Array.from({ length: cfg.size }, () => Array.from({ length: cfg.size }, () => []));
      mistakes = 0;
      elapsed = 0;
    }

    renderBoard();
    updateHUD();
    startTimer();
    saveState();
  }

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      startPuzzle({ restore: false });
    });
  });
  $('btn-notes').addEventListener('click', () => { noteMode = !noteMode; updateHUD(); });
  $('btn-erase').addEventListener('click', eraseCell);
  $('btn-undo').addEventListener('click', undoMove);
  $('btn-hint').addEventListener('click', useHint);
  $('btn-restart').addEventListener('click', () => startPuzzle({ restore: false }));
  $('btn-win-next').addEventListener('click', () => startPuzzle({ restore: false }));
  $('btn-mute').addEventListener('click', () => { state.muted = !state.muted; saveState(); updateHUD(); });

  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key >= '1' && e.key <= String(cfg.size)) enterDigit(Number(e.key));
    else if (e.key === 'Backspace' || e.key === 'Delete') eraseCell();
    else if (e.key.toLowerCase() === 'n') { noteMode = !noteMode; updateHUD(); }
    else if (e.key.toLowerCase() === 'z') undoMove();
    else if (e.key.toLowerCase() === 'm') { state.muted = !state.muted; saveState(); updateHUD(); }
  });

  startPuzzle({ restore: Boolean(state.run) });
})();
