/* MathVoro Kakuro Engine — Daily & Unlimited Modes */
(function () {
  "use strict";

  const LANG = document.documentElement.getAttribute("data-lang") || "en";
  const I18N = {
    en: {
      daily: "Daily",
      easy: "Easy",
      medium: "Medium",
      hard: "Hard",
      notesOn: "Notes: ON",
      notesOff: "Notes",
      selectCell: "Tap any white cell to see its Across & Down sum clues.",
      across: "Across",
      down: "Down",
      left: "left",
      exact: "OK",
      over: "Over!",
      dup: "Duplicate!",
      noErrors: "Looking good! No errors found so far.",
      errorsFound: (n) => `Found ${n} incorrect cell${n > 1 ? "s" : ""} (highlighted in red).`,
      hintUsed: "Hint revealed!",
      solvedTitle: "Puzzle Solved!",
      dailyLabel: (n) => `Daily Kakuro #${n}`,
      unlimitedLabel: (diff, idx) => `${diff} Puzzle #${idx + 1}`,
      copied: "Result copied! Ready to share.",
      shareBtn: "Share Result",
      nextBtn: "Next Puzzle",
      closeBtn: "Close",
      shareUrl: "https://mathvoro.com/games/kakuro/",
      resetConfirm: "Clear all numbers on this board?"
    },
    es: {
      daily: "Diario",
      easy: "Fácil",
      medium: "Medio",
      hard: "Difícil",
      notesOn: "Notas: SÍ",
      notesOff: "Notas",
      selectCell: "Toca una casilla blanca para ver las pistas horizontales y verticales.",
      across: "Horizontal",
      down: "Vertical",
      left: "falta",
      exact: "OK",
      over: "¡Excedido!",
      dup: "¡Repetido!",
      noErrors: "¡Vas muy bien! No hay errores por ahora.",
      errorsFound: (n) => `Se encontraron ${n} casilla${n > 1 ? "s" : ""} incorrecta${n > 1 ? "s" : ""} (en rojo).`,
      hintUsed: "¡Pista revelada!",
      solvedTitle: "¡Rompecabezas resuelto!",
      dailyLabel: (n) => `Kakuro Diario #${n}`,
      unlimitedLabel: (diff, idx) => `Nivel ${diff} #${idx + 1}`,
      copied: "¡Resultado copiado! Listo para compartir.",
      shareBtn: "Compartir resultado",
      nextBtn: "Siguiente nivel",
      closeBtn: "Cerrar",
      shareUrl: "https://mathvoro.com/es/games/kakuro/",
      resetConfirm: "¿Borrar todos los números del tablero?"
    }
  }[LANG] || {};

  // Web Audio Synthesizer (no external files)
  let audioCtx = null;
  let soundEnabled = localStorage.getItem("mv_kakuro_sound") !== "off";

  function playTone(freq, dur = 0.07, type = "sine", vol = 0.08) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  function playVictorySound() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.18, "triangle", 0.1), i * 95);
    });
  }

  // Date helper for Daily Challenge (epoch: 2026-01-01)
  function getDailyInfo() {
    const now = new Date();
    const utcToday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const epoch = Date.UTC(2026, 0, 1);
    const dayNum = Math.max(1, Math.floor((utcToday - epoch) / 86400000) + 1);
    const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return { dayNum, dateKey };
  }

  // State
  const BANK = window.KAKURO_PUZZLES;
  let mode = "daily"; // 'daily' | 'unlimited'
  let difficulty = "medium"; // 'easy' | 'medium' | 'hard'
  let puzzleIdx = 0;
  let puzzle = null;
  let hRuns = [];
  let vRuns = [];
  let cellToH = {};
  let cellToV = {};
  let clueMap = {};
  let board = []; // 0 or 1..9
  let notes = []; // Set of digits per cell
  let hintedCells = new Set();
  let errorCells = new Set();
  let undoStack = [];
  let selected = null; // [r, c]
  let notesMode = false;
  let hintsUsed = 0;
  let mistakes = 0;
  let elapsedSec = 0;
  let timerId = null;
  let solved = false;

  // Stats in localStorage
  function loadStats() {
    try {
      return JSON.parse(localStorage.getItem("mv_kakuro_stats")) || { streak: 0, lastDaily: "", totalSolved: 0 };
    } catch (_) {
      return { streak: 0, lastDaily: "", totalSolved: 0 };
    }
  }
  function saveStats(st) {
    localStorage.setItem("mv_kakuro_stats", JSON.stringify(st));
  }

  // DOM Elements
  const gridEl = document.getElementById("kakuro-grid");
  const runHelperEl = document.getElementById("run-helper");
  const timerEl = document.getElementById("timer-val");
  const streakEl = document.getElementById("streak-val");
  const puzzleTitleEl = document.getElementById("puzzle-title");
  const toastEl = document.getElementById("status-toast");
  const notesBtn = document.getElementById("btn-notes");
  const soundBtn = document.getElementById("btn-sound");
  const themeBtn = document.getElementById("btn-theme");
  const diffGroup = document.getElementById("diff-group");
  const nextBtn = document.getElementById("btn-next");
  const modal = document.getElementById("win-modal");

  function showToast(msg, isErr = false) {
    toastEl.textContent = msg;
    toastEl.style.color = isErr ? "var(--danger)" : "var(--accent)";
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function startTimer() {
    clearInterval(timerId);
    timerId = setInterval(() => {
      if (!solved) {
        elapsedSec++;
        timerEl.textContent = formatTime(elapsedSec);
      }
    }, 1000);
  }

  function parsePuzzleStructure(p) {
    hRuns = [];
    vRuns = [];
    cellToH = {};
    cellToV = {};
    clueMap = {};
    for (const [r, c, a, d] of p.k) {
      clueMap[`${r},${c}`] = { across: a, down: d };
    }
    const R = p.r, C = p.c;
    // Horizontal runs
    for (let r = 0; r < R; r++) {
      let c = 0;
      while (c < C) {
        if (p.s[r][c] !== "#") {
          const start = c;
          const cells = [];
          while (c < C && p.s[r][c] !== "#") {
            cells.push([r, c]);
            c++;
          }
          const clue = clueMap[`${r},${start - 1}`];
          const idx = hRuns.length;
          hRuns.push({ sum: clue.across, cluePos: [r, start - 1], cells });
          cells.forEach(([rr, cc]) => (cellToH[`${rr},${cc}`] = idx));
        } else {
          c++;
        }
      }
    }
    // Vertical runs
    for (let c = 0; c < C; c++) {
      let r = 0;
      while (r < R) {
        if (p.s[r][c] !== "#") {
          const start = r;
          const cells = [];
          while (r < R && p.s[r][c] !== "#") {
            cells.push([r, c]);
            r++;
          }
          const clue = clueMap[`${start - 1},${c}`];
          const idx = vRuns.length;
          vRuns.push({ sum: clue.down, cluePos: [start - 1, c], cells });
          cells.forEach(([rr, cc]) => (cellToV[`${rr},${cc}`] = idx));
        } else {
          r++;
        }
      }
    }
  }

  function getProgressKey() {
    if (mode === "daily") {
      return `mv_kakuro_daily_${getDailyInfo().dateKey}`;
    }
    return `mv_kakuro_unlim_${difficulty}_${puzzleIdx}`;
  }

  function saveProgress() {
    const data = {
      board,
      notes: notes.map((row) => row.map((s) => Array.from(s))),
      hinted: Array.from(hintedCells),
      hintsUsed,
      mistakes,
      elapsedSec,
      solved
    };
    try {
      localStorage.setItem(getProgressKey(), JSON.stringify(data));
    } catch (_) {}
  }

  function loadPuzzle() {
    clearInterval(timerId);
    if (mode === "daily") {
      const { dayNum } = getDailyInfo();
      // Mix medium & easy/hard nicely across days (mostly medium for daily sweet spot)
      const dailyPool = BANK.medium;
      puzzleIdx = (dayNum - 1) % dailyPool.length;
      puzzle = dailyPool[puzzleIdx];
      puzzleTitleEl.textContent = I18N.dailyLabel(dayNum);
      diffGroup.style.display = "none";
      nextBtn.style.display = "none";
    } else {
      const pool = BANK[difficulty];
      puzzleIdx = ((puzzleIdx % pool.length) + pool.length) % pool.length;
      puzzle = pool[puzzleIdx];
      puzzleTitleEl.textContent = I18N.unlimitedLabel(I18N[difficulty], puzzleIdx);
      diffGroup.style.display = "inline-flex";
      nextBtn.style.display = "block";
    }

    parsePuzzleStructure(puzzle);
    board = Array.from({ length: puzzle.r }, () => Array(puzzle.c).fill(0));
    notes = Array.from({ length: puzzle.r }, () => Array.from({ length: puzzle.c }, () => new Set()));
    hintedCells = new Set();
    errorCells = new Set();
    undoStack = [];
    selected = null;
    hintsUsed = 0;
    mistakes = 0;
    elapsedSec = 0;
    solved = false;

    // Restore saved progress if exists
    try {
      const saved = JSON.parse(localStorage.getItem(getProgressKey()));
      if (saved && saved.board && saved.board.length === puzzle.r) {
        board = saved.board;
        notes = saved.notes.map((row) => row.map((arr) => new Set(arr)));
        hintedCells = new Set(saved.hinted || []);
        hintsUsed = saved.hintsUsed || 0;
        mistakes = saved.mistakes || 0;
        elapsedSec = saved.elapsedSec || 0;
        solved = !!saved.solved;
      }
    } catch (_) {}

    // Select first white cell
    outer: for (let r = 0; r < puzzle.r; r++) {
      for (let c = 0; c < puzzle.c; c++) {
        if (puzzle.s[r][c] !== "#") {
          selected = [r, c];
          break outer;
        }
      }
    }

    timerEl.textContent = formatTime(elapsedSec);
    streakEl.textContent = loadStats().streak;
    showToast("");
    renderBoard();
    if (!solved) startTimer();
  }

  function evaluateRun(run) {
    let sum = 0, filled = 0, dup = false;
    const seen = new Set();
    for (const [r, c] of run.cells) {
      const v = board[r][c];
      if (v > 0) {
        filled++;
        sum += v;
        if (seen.has(v)) dup = true;
        seen.add(v);
      }
    }
    const complete = filled === run.cells.length;
    const valid = complete && sum === run.sum && !dup;
    const invalid = dup || sum > run.sum || (complete && sum !== run.sum);
    return { sum, filled, len: run.cells.length, dup, complete, valid, invalid, remaining: run.sum - sum };
  }

  function renderBoard() {
    const R = puzzle.r, C = puzzle.c;
    gridEl.style.gridTemplateColumns = `repeat(${C}, 1fr)`;
    gridEl.innerHTML = "";

    // Precompute run states
    const hStates = hRuns.map(evaluateRun);
    const vStates = vRuns.map(evaluateRun);

    const selKey = selected ? `${selected[0]},${selected[1]}` : null;
    const selH = selKey ? cellToH[selKey] : -1;
    const selV = selKey ? cellToV[selKey] : -1;
    const selVal = selected ? board[selected[0]][selected[1]] : 0;

    for (let r = 0; r < R; r++) {
      for (let c = 0; c < C; c++) {
        const key = `${r},${c}`;
        const cell = document.createElement("div");

        if (puzzle.s[r][c] === "#") {
          const clue = clueMap[key];
          if (clue && (clue.across > 0 || clue.down > 0)) {
            cell.className = "k-cell k-clue";
            if (clue.across > 0) {
              const span = document.createElement("span");
              span.className = "clue-across";
              const runIdx = cellToH[`${r},${c + 1}`];
              if (runIdx !== undefined && hStates[runIdx].valid) span.classList.add("clue-done");
              span.textContent = clue.across;
              cell.appendChild(span);
            }
            if (clue.down > 0) {
              const span = document.createElement("span");
              span.className = "clue-down";
              const runIdx = cellToV[`${r + 1},${c}`];
              if (runIdx !== undefined && vStates[runIdx].valid) span.classList.add("clue-done");
              span.textContent = clue.down;
              cell.appendChild(span);
            }
          } else {
            cell.className = "k-cell k-black";
          }
        } else {
          cell.className = "k-cell k-white";
          const val = board[r][c];
          const hi = cellToH[key];
          const vi = cellToV[key];

          if (hi === selH || vi === selV) cell.classList.add("in-run");
          if (selVal > 0 && val === selVal) cell.classList.add("same-digit");
          if (selKey === key) cell.classList.add("selected");
          if (hintedCells.has(key)) cell.classList.add("hinted");

          // Highlight live conflicts (duplicate in run or sum exceeded)
          const hSt = hStates[hi], vSt = vStates[vi];
          if (errorCells.has(key) || (val > 0 && (hSt.invalid || vSt.invalid))) {
            cell.classList.add("error");
          }

          if (val > 0) {
            cell.textContent = val;
          } else if (notes[r][c].size > 0) {
            const ng = document.createElement("div");
            ng.className = "notes-grid";
            for (let d = 1; d <= 9; d++) {
              const s = document.createElement("span");
              s.textContent = notes[r][c].has(d) ? d : "";
              ng.appendChild(s);
            }
            cell.appendChild(ng);
          }

          cell.addEventListener("click", () => {
            selected = [r, c];
            playTone(340, 0.03, "sine", 0.04);
            renderBoard();
          });
        }
        gridEl.appendChild(cell);
      }
    }

    updateRunHelper(hStates, vStates);
  }

  function updateRunHelper(hStates, vStates) {
    if (!selected) {
      runHelperEl.textContent = I18N.selectCell;
      return;
    }
    const key = `${selected[0]},${selected[1]}`;
    const hi = cellToH[key], vi = cellToV[key];
    const hRun = hRuns[hi], vRun = vRuns[vi];
    const hs = hStates[hi], vs = vStates[vi];

    const fmtStatus = (st) => {
      if (st.dup) return `<span style="color:var(--danger)">${I18N.dup}</span>`;
      if (st.remaining < 0) return `<span style="color:var(--danger)">${I18N.over}</span>`;
      if (st.valid) return `<span style="color:var(--success)">✓ ${I18N.exact}</span>`;
      return `(${st.remaining} ${I18N.left})`;
    };

    runHelperEl.innerHTML =
      `<span class="run-badge">→ ${I18N.across}: <strong>${hRun.sum}</strong> [${hRun.cells.length}] ${fmtStatus(hs)}</span>` +
      `<span class="run-badge">↓ ${I18N.down}: <strong>${vRun.sum}</strong> [${vRun.cells.length}] ${fmtStatus(vs)}</span>`;
  }

  function pushUndo(r, c) {
    undoStack.push({
      r,
      c,
      val: board[r][c],
      notes: Array.from(notes[r][c])
    });
    if (undoStack.length > 100) undoStack.shift();
  }

  function inputDigit(d) {
    if (!selected || solved) return;
    const [r, c] = selected;
    const key = `${r},${c}`;
    if (hintedCells.has(key)) return;

    errorCells.delete(key);
    pushUndo(r, c);

    if (d === 0) {
      board[r][c] = 0;
      notes[r][c].clear();
      playTone(260, 0.05, "sine", 0.05);
    } else if (notesMode) {
      if (board[r][c] === 0) {
        if (notes[r][c].has(d)) notes[r][c].delete(d);
        else notes[r][c].add(d);
        playTone(460, 0.04, "sine", 0.04);
      }
    } else {
      board[r][c] = board[r][c] === d ? 0 : d;
      notes[r][c].clear();
      // Auto-clear matching notes in same horizontal & vertical run
      if (board[r][c] > 0) {
        const placed = board[r][c];
        hRuns[cellToH[key]].cells.forEach(([rr, cc]) => notes[rr][cc].delete(placed));
        vRuns[cellToV[key]].cells.forEach(([rr, cc]) => notes[rr][cc].delete(placed));
        playTone(520 + d * 25, 0.05, "triangle", 0.06);
      }
    }

    saveProgress();
    renderBoard();
    checkWin();
  }

  function checkWin() {
    for (let r = 0; r < puzzle.r; r++) {
      for (let c = 0; c < puzzle.c; c++) {
        if (puzzle.s[r][c] !== "#") {
          if (board[r][c] !== parseInt(puzzle.s[r][c], 10)) return;
        }
      }
    }
    // Solved!
    solved = true;
    clearInterval(timerId);
    playVictorySound();

    const st = loadStats();
    st.totalSolved = (st.totalSolved || 0) + 1;
    if (mode === "daily") {
      const { dateKey } = getDailyInfo();
      if (st.lastDaily !== dateKey) {
        // Check if yesterday was completed
        const yest = new Date();
        yest.setDate(yest.getDate() - 1);
        const yKey = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, "0")}-${String(yest.getDate()).padStart(2, "0")}`;
        st.streak = st.lastDaily === yKey ? st.streak + 1 : 1;
        st.lastDaily = dateKey;
      }
    }
    saveStats(st);
    streakEl.textContent = st.streak;
    saveProgress();
    launchConfetti();
    openWinModal(st);
  }

  function buildShareText() {
    const title = mode === "daily"
      ? `MathVoro ${I18N.dailyLabel(getDailyInfo().dayNum)}`
      : `MathVoro Kakuro (${I18N[difficulty]})`;
    const rows = [];
    for (let r = 1; r < puzzle.r; r++) {
      let line = "";
      for (let c = 1; c < puzzle.c; c++) {
        if (puzzle.s[r][c] === "#") line += "⬛";
        else if (hintedCells.has(`${r},${c}`)) line += "🟨";
        else line += "🟩";
      }
      if (line.includes("🟩") || line.includes("🟨")) rows.push(line);
    }
    return `${title}\n⏱️ ${formatTime(elapsedSec)} | 💡 ${hintsUsed}\n${rows.join("\n")}\n${I18N.shareUrl}`;
  }

  function openWinModal(st) {
    document.getElementById("win-time").textContent = formatTime(elapsedSec);
    document.getElementById("win-hints").textContent = hintsUsed;
    document.getElementById("win-streak").textContent = st.streak;
    document.getElementById("share-preview").textContent = buildShareText();
    document.getElementById("modal-next-btn").style.display = mode === "unlimited" ? "block" : "none";
    modal.classList.add("open");
  }

  // Confetti animation
  function launchConfetti() {
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ["#38bdf8", "#818cf8", "#22c55e", "#f59e0b", "#f472b6"];
    const pieces = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 140,
      r: 4 + Math.random() * 6,
      dx: (Math.random() - 0.5) * 4,
      dy: 2.5 + Math.random() * 4.5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * 360
    }));
    let frames = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.dx;
        p.y += p.dy;
        p.rot += 6;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.65);
        ctx.restore();
      });
      if (++frames < 130) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    tick();
  }

  // Event Bindings
  document.querySelectorAll(".num-btn").forEach((btn) => {
    btn.addEventListener("click", () => inputDigit(parseInt(btn.dataset.num, 10)));
  });

  document.getElementById("btn-erase").addEventListener("click", () => inputDigit(0));

  notesBtn.addEventListener("click", () => {
    notesMode = !notesMode;
    notesBtn.classList.toggle("active", notesMode);
    notesBtn.textContent = notesMode ? `✏️ ${I18N.notesOn}` : `✏️ ${I18N.notesOff}`;
    playTone(notesMode ? 600 : 420, 0.04);
  });

  document.getElementById("btn-undo").addEventListener("click", () => {
    if (!undoStack.length || solved) return;
    const prev = undoStack.pop();
    board[prev.r][prev.c] = prev.val;
    notes[prev.r][prev.c] = new Set(prev.notes);
    selected = [prev.r, prev.c];
    errorCells.clear();
    playTone(310, 0.04);
    saveProgress();
    renderBoard();
  });

  document.getElementById("btn-hint").addEventListener("click", () => {
    if (solved) return;
    let target = null;
    if (selected) {
      const [r, c] = selected;
      if (board[r][c] !== parseInt(puzzle.s[r][c], 10)) target = [r, c];
    }
    if (!target) {
      const candidates = [];
      for (let r = 0; r < puzzle.r; r++) {
        for (let c = 0; c < puzzle.c; c++) {
          if (puzzle.s[r][c] !== "#" && board[r][c] !== parseInt(puzzle.s[r][c], 10)) {
            candidates.push([r, c]);
          }
        }
      }
      if (!candidates.length) return;
      target = candidates[Math.floor(Math.random() * candidates.length)];
    }
    const [r, c] = target;
    const key = `${r},${c}`;
    board[r][c] = parseInt(puzzle.s[r][c], 10);
    notes[r][c].clear();
    hintedCells.add(key);
    errorCells.delete(key);
    hintsUsed++;
    selected = [r, c];
    showToast(I18N.hintUsed);
    playTone(740, 0.09, "triangle", 0.08);
    saveProgress();
    renderBoard();
    checkWin();
  });

  document.getElementById("btn-check").addEventListener("click", () => {
    if (solved) return;
    errorCells.clear();
    let count = 0;
    for (let r = 0; r < puzzle.r; r++) {
      for (let c = 0; c < puzzle.c; c++) {
        if (puzzle.s[r][c] !== "#" && board[r][c] !== 0) {
          if (board[r][c] !== parseInt(puzzle.s[r][c], 10)) {
            errorCells.add(`${r},${c}`);
            count++;
          }
        }
      }
    }
    if (count === 0) {
      showToast(I18N.noErrors, false);
      playTone(660, 0.08);
    } else {
      mistakes += count;
      showToast(I18N.errorsFound(count), true);
      playTone(210, 0.14, "sawtooth", 0.06);
    }
    renderBoard();
  });

  document.getElementById("btn-reset").addEventListener("click", () => {
    if (solved) return;
    if (!confirm(I18N.resetConfirm)) return;
    board = Array.from({ length: puzzle.r }, () => Array(puzzle.c).fill(0));
    notes = Array.from({ length: puzzle.r }, () => Array.from({ length: puzzle.c }, () => new Set()));
    hintedCells.clear();
    errorCells.clear();
    undoStack = [];
    saveProgress();
    renderBoard();
  });

  // Mode buttons
  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("active", b === btn));
      loadPuzzle();
    });
  });

  // Difficulty buttons
  document.querySelectorAll("[data-diff]").forEach((btn) => {
    btn.addEventListener("click", () => {
      difficulty = btn.dataset.diff;
      puzzleIdx = 0;
      document.querySelectorAll("[data-diff]").forEach((b) => b.classList.toggle("active", b === btn));
      loadPuzzle();
    });
  });

  nextBtn.addEventListener("click", () => {
    puzzleIdx++;
    loadPuzzle();
  });

  // Modal buttons
  document.getElementById("modal-share-btn").addEventListener("click", async () => {
    const text = buildShareText();
    try {
      await navigator.clipboard.writeText(text);
      showToast(I18N.copied);
      document.getElementById("modal-share-btn").textContent = "✓ " + I18N.copied;
      setTimeout(() => (document.getElementById("modal-share-btn").textContent = "📋 " + I18N.shareBtn), 2200);
    } catch (_) {
      prompt("Copy your result:", text);
    }
  });

  document.getElementById("modal-next-btn").addEventListener("click", () => {
    modal.classList.remove("open");
    puzzleIdx++;
    loadPuzzle();
  });

  document.getElementById("modal-close-btn").addEventListener("click", () => {
    modal.classList.remove("open");
  });

  // Sound & Theme toggles
  function updateSoundBtn() {
    soundBtn.textContent = soundEnabled ? "🔊" : "🔇";
  }
  updateSoundBtn();
  soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    localStorage.setItem("mv_kakuro_sound", soundEnabled ? "on" : "off");
    updateSoundBtn();
  });

  const savedTheme = localStorage.getItem("mv_kakuro_theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  themeBtn.textContent = savedTheme === "dark" ? "☀️" : "🌙";
  themeBtn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("mv_kakuro_theme", next);
    themeBtn.textContent = next === "dark" ? "☀️" : "🌙";
  });

  // Keyboard navigation
  document.addEventListener("keydown", (e) => {
    if (modal.classList.contains("open")) return;
    if (e.key >= "1" && e.key <= "9") {
      inputDigit(parseInt(e.key, 10));
    } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
      inputDigit(0);
    } else if (e.key.toLowerCase() === "n") {
      notesBtn.click();
    } else if (e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey || !e.shiftKey)) {
      document.getElementById("btn-undo").click();
    } else if (e.key.toLowerCase() === "h") {
      document.getElementById("btn-hint").click();
    } else if (selected && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      const dirs = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      const [dr, dc] = dirs[e.key];
      let [r, c] = selected;
      for (let step = 0; step < Math.max(puzzle.r, puzzle.c); step++) {
        r += dr;
        c += dc;
        if (r < 0 || r >= puzzle.r || c < 0 || c >= puzzle.c) break;
        if (puzzle.s[r][c] !== "#") {
          selected = [r, c];
          renderBoard();
          break;
        }
      }
    }
  });

  // Init
  loadPuzzle();
})();
