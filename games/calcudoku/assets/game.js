/* MathVoro Calcudoku (Mathdoku) Engine */
(function () {
  "use strict";

  const LANG = document.documentElement.getAttribute("data-lang") || "en";
  const I18N = {
    en: {
      easy: "Easy 4×4",
      medium: "Medium 5×5",
      hard: "Hard 6×6",
      notesOn: "Notes: ON",
      notesOff: "Notes",
      dailyLabel: (n) => `Daily Calcudoku #${n}`,
      unlimitedLabel: (d, i) => `${d} #${i + 1}`,
      cageInfo: (label, size, n) => `Active cage: <strong>${label}</strong> (${size} cell${size > 1 ? "s" : ""}) — Use digits 1–${n}`,
      cageOk: "✓ Cage valid",
      cageBad: "✗ Cage mismatch",
      noErrors: "Looking great! No errors found so far.",
      errorsFound: (n) => `Found ${n} incorrect cell${n > 1 ? "s" : ""} (highlighted in red).`,
      hintUsed: "Hint revealed!",
      copied: "Result copied!",
      shareBtn: "Share Result",
      resetConfirm: "Clear all numbers on this board?",
      shareUrl: "https://mathvoro.com/games/calcudoku/"
    },
    es: {
      easy: "Fácil 4×4",
      medium: "Medio 5×5",
      hard: "Difícil 6×6",
      notesOn: "Notas: SÍ",
      notesOff: "Notas",
      dailyLabel: (n) => `Calcudoku Diario #${n}`,
      unlimitedLabel: (d, i) => `${d} #${i + 1}`,
      cageInfo: (label, size, n) => `Caja activa: <strong>${label}</strong> (${size} casilla${size > 1 ? "s" : ""}) — Usa del 1 al ${n}`,
      cageOk: "✓ Caja correcta",
      cageBad: "✗ No coincide",
      noErrors: "¡Excelente! No hay errores por ahora.",
      errorsFound: (n) => `Se encontraron ${n} casilla${n > 1 ? "s" : ""} incorrecta${n > 1 ? "s" : ""} (en rojo).`,
      hintUsed: "¡Pista revelada!",
      copied: "¡Resultado copiado!",
      shareBtn: "Compartir resultado",
      resetConfirm: "¿Borrar todos los números del tablero?",
      shareUrl: "https://mathvoro.com/es/games/calcudoku/"
    }
  }[LANG] || {};

  // Web Audio
  let audioCtx = null;
  let soundEnabled = localStorage.getItem("mv_cd_sound") !== "off";
  function playTone(freq, dur = 0.06, type = "sine", vol = 0.07) {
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
  function playWinSound() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.18, "triangle", 0.1), i * 95);
    });
  }

  function getDailyInfo() {
    const now = new Date();
    const utcToday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const epoch = Date.UTC(2026, 0, 1);
    const dayNum = Math.max(1, Math.floor((utcToday - epoch) / 86400000) + 1);
    const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return { dayNum, dateKey };
  }

  function loadStats() {
    try {
      return JSON.parse(localStorage.getItem("mv_cd_stats")) || { streak: 0, lastDaily: "", totalSolved: 0 };
    } catch (_) {
      return { streak: 0, lastDaily: "", totalSolved: 0 };
    }
  }
  function saveStats(st) {
    localStorage.setItem("mv_cd_stats", JSON.stringify(st));
  }

  const BANK = window.CALCUDOKU_PUZZLES;
  let mode = "daily";
  let difficulty = "medium";
  let puzzleIdx = 0;
  let puzzle = null;
  let N = 5;
  let cages = []; // [{ target, op, cells: [[r,c],...], clueCell: "r,c" }]
  let cellToCage = {};
  let board = [];
  let notes = [];
  let hintedCells = new Set();
  let errorCells = new Set();
  let undoStack = [];
  let selected = [0, 0];
  let notesMode = false;
  let hintsUsed = 0;
  let elapsedSec = 0;
  let timerId = null;
  let solved = false;

  // DOM
  const gridEl = document.getElementById("cd-grid");
  const keypadEl = document.getElementById("keypad");
  const helperEl = document.getElementById("cage-helper");
  const timerEl = document.getElementById("timer-val");
  const streakEl = document.getElementById("streak-val");
  const titleEl = document.getElementById("puzzle-title");
  const toastEl = document.getElementById("status-toast");
  const notesBtn = document.getElementById("btn-notes");
  const diffGroup = document.getElementById("diff-group");
  const nextBtn = document.getElementById("btn-next");
  const soundBtn = document.getElementById("btn-sound");
  const themeBtn = document.getElementById("btn-theme");
  const modal = document.getElementById("win-modal");

  function showToast(msg, isErr = false) {
    toastEl.textContent = msg;
    toastEl.style.color = isErr ? "var(--danger)" : "var(--accent)";
  }

  function formatTime(sec) {
    return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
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

  function getProgressKey() {
    if (mode === "daily") return `mv_cd_daily_${getDailyInfo().dateKey}`;
    return `mv_cd_unlim_${difficulty}_${puzzleIdx}`;
  }

  function saveProgress() {
    try {
      localStorage.setItem(
        getProgressKey(),
        JSON.stringify({
          board,
          notes: notes.map((row) => row.map((s) => Array.from(s))),
          hinted: Array.from(hintedCells),
          hintsUsed,
          elapsedSec,
          solved
        })
      );
    } catch (_) {}
  }

  function buildKeypad() {
    keypadEl.innerHTML = "";
    for (let d = 1; d <= N; d++) {
      const btn = document.createElement("button");
      btn.className = "num-btn";
      btn.textContent = d;
      btn.addEventListener("click", () => inputDigit(d));
      keypadEl.appendChild(btn);
    }
  }

  function loadPuzzle() {
    clearInterval(timerId);
    if (mode === "daily") {
      const { dayNum } = getDailyInfo();
      const pool = BANK.medium;
      puzzleIdx = (dayNum - 1) % pool.length;
      puzzle = pool[puzzleIdx];
      titleEl.textContent = I18N.dailyLabel(dayNum);
      diffGroup.style.display = "none";
      nextBtn.style.display = "none";
    } else {
      const pool = BANK[difficulty];
      puzzleIdx = ((puzzleIdx % pool.length) + pool.length) % pool.length;
      puzzle = pool[puzzleIdx];
      titleEl.textContent = I18N.unlimitedLabel(I18N[difficulty], puzzleIdx);
      diffGroup.style.display = "inline-flex";
      nextBtn.style.display = "block";
    }

    N = puzzle.n;
    cages = [];
    cellToCage = {};
    puzzle.c.forEach(([target, op, flat], idx) => {
      const cells = [];
      for (let i = 0; i < flat.length; i += 2) {
        cells.push([flat[i], flat[i + 1]]);
      }
      cells.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      cages.push({ target, op, cells, clueCell: `${cells[0][0]},${cells[0][1]}` });
      cells.forEach(([r, c]) => (cellToCage[`${r},${c}`] = idx));
    });

    board = Array.from({ length: N }, () => Array(N).fill(0));
    notes = Array.from({ length: N }, () => Array.from({ length: N }, () => new Set()));
    hintedCells = new Set();
    errorCells = new Set();
    undoStack = [];
    selected = [0, 0];
    hintsUsed = 0;
    elapsedSec = 0;
    solved = false;

    try {
      const saved = JSON.parse(localStorage.getItem(getProgressKey()));
      if (saved && saved.board && saved.board.length === N) {
        board = saved.board;
        notes = saved.notes.map((row) => row.map((arr) => new Set(arr)));
        hintedCells = new Set(saved.hinted || []);
        hintsUsed = saved.hintsUsed || 0;
        elapsedSec = saved.elapsedSec || 0;
        solved = !!saved.solved;
      }
    } catch (_) {}

    buildKeypad();
    timerEl.textContent = formatTime(elapsedSec);
    streakEl.textContent = loadStats().streak;
    showToast("");
    render();
    if (!solved) startTimer();
  }

  function evaluateCage(cage) {
    const vals = [];
    for (const [r, c] of cage.cells) {
      if (board[r][c] === 0) return "pending";
      vals.push(board[r][c]);
    }
    if (cage.op === "") return vals[0] === cage.target ? "ok" : "bad";
    if (cage.op === "+") return vals.reduce((a, b) => a + b, 0) === cage.target ? "ok" : "bad";
    if (cage.op === "×") return vals.reduce((a, b) => a * b, 1) === cage.target ? "ok" : "bad";
    if (cage.op === "−") return Math.abs(vals[0] - vals[1]) === cage.target ? "ok" : "bad";
    if (cage.op === "÷") {
      const a = Math.max(vals[0], vals[1]);
      const b = Math.min(vals[0], vals[1]);
      return a % b === 0 && a / b === cage.target ? "ok" : "bad";
    }
    return "pending";
  }

  function hasRowColDup(r, c) {
    const v = board[r][c];
    if (v === 0) return false;
    for (let i = 0; i < N; i++) {
      if (i !== c && board[r][i] === v) return true;
      if (i !== r && board[i][c] === v) return true;
    }
    return false;
  }

  function render() {
    gridEl.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
    gridEl.innerHTML = "";

    const cageStates = cages.map(evaluateCage);
    const [sr, sc] = selected;
    const selVal = board[sr][sc];
    const selCage = cellToCage[`${sr},${sc}`];

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const key = `${r},${c}`;
        const cid = cellToCage[key];
        const cage = cages[cid];
        const cell = document.createElement("div");
        cell.className = "cd-cell";

        // Thick borders where adjacent cell belongs to different cage
        if (r > 0 && cellToCage[`${r - 1},${c}`] !== cid) cell.classList.add("cage-top");
        if (c < N - 1 && cellToCage[`${r},${c + 1}`] !== cid) cell.classList.add("cage-right");
        if (r < N - 1 && cellToCage[`${r + 1},${c}`] !== cid) cell.classList.add("cage-bottom");
        if (c > 0 && cellToCage[`${r},${c - 1}`] !== cid) cell.classList.add("cage-left");

        if (r === sr || c === sc || cid === selCage) cell.classList.add("in-peer");
        if (selVal > 0 && board[r][c] === selVal) cell.classList.add("same-digit");
        if (r === sr && c === sc) cell.classList.add("selected");
        if (hintedCells.has(key)) cell.classList.add("hinted");

        const isDup = hasRowColDup(r, c);
        if (errorCells.has(key) || isDup || cageStates[cid] === "bad") {
          cell.classList.add("error");
        }

        // Cage clue label on top-left cell of cage
        if (cage.clueCell === key) {
          const clueEl = document.createElement("span");
          clueEl.className = "cage-clue";
          if (cageStates[cid] === "ok") clueEl.classList.add("cage-ok");
          clueEl.textContent = `${cage.target}${cage.op}`;
          cell.appendChild(clueEl);
        }

        const val = board[r][c];
        if (val > 0) {
          const vEl = document.createElement("span");
          vEl.className = "cell-val";
          vEl.textContent = val;
          cell.appendChild(vEl);
        } else if (notes[r][c].size > 0) {
          const ng = document.createElement("div");
          ng.className = "notes-grid";
          for (let d = 1; d <= 6; d++) {
            const sp = document.createElement("span");
            sp.textContent = d <= N && notes[r][c].has(d) ? d : "";
            ng.appendChild(sp);
          }
          cell.appendChild(ng);
        }

        cell.addEventListener("click", () => {
          selected = [r, c];
          playTone(340, 0.03, "sine", 0.04);
          render();
        });
        gridEl.appendChild(cell);
      }
    }

    // Update cage helper bar
    const curCage = cages[selCage];
    const st = cageStates[selCage];
    const statusHtml =
      st === "ok"
        ? `<span style="color:var(--success);font-weight:700">${I18N.cageOk}</span>`
        : st === "bad"
        ? `<span style="color:var(--danger);font-weight:700">${I18N.cageBad}</span>`
        : "";
    helperEl.innerHTML = `<span>${I18N.cageInfo(`${curCage.target}${curCage.op}`, curCage.cells.length, N)}</span>${statusHtml}`;
  }

  function pushUndo(r, c) {
    undoStack.push({ r, c, val: board[r][c], notes: Array.from(notes[r][c]) });
    if (undoStack.length > 100) undoStack.shift();
  }

  function inputDigit(d) {
    if (solved || d > N) return;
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
      if (board[r][c] > 0) {
        const placed = board[r][c];
        for (let i = 0; i < N; i++) {
          notes[r][i].delete(placed);
          notes[i][c].delete(placed);
        }
        playTone(500 + d * 35, 0.05, "triangle", 0.06);
      }
    }

    saveProgress();
    render();
    checkWin();
  }

  function checkWin() {
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (board[r][c] === 0 || hasRowColDup(r, c)) return;
      }
    }
    for (const cage of cages) {
      if (evaluateCage(cage) !== "ok") return;
    }

    solved = true;
    clearInterval(timerId);
    playWinSound();

    const st = loadStats();
    st.totalSolved = (st.totalSolved || 0) + 1;
    if (mode === "daily") {
      const { dateKey } = getDailyInfo();
      if (st.lastDaily !== dateKey) {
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
      : `MathVoro Calcudoku (${I18N[difficulty]})`;
    const rows = [];
    for (let r = 0; r < N; r++) {
      let line = "";
      for (let c = 0; c < N; c++) {
        line += hintedCells.has(`${r},${c}`) ? "🟨" : "🟩";
      }
      rows.push(line);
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

  // Controls
  notesBtn.addEventListener("click", () => {
    notesMode = !notesMode;
    notesBtn.classList.toggle("active", notesMode);
    notesBtn.textContent = notesMode ? `✏️ ${I18N.notesOn}` : `✏️ ${I18N.notesOff}`;
    playTone(notesMode ? 600 : 420, 0.04);
  });

  document.getElementById("btn-erase").addEventListener("click", () => inputDigit(0));

  document.getElementById("btn-undo").addEventListener("click", () => {
    if (!undoStack.length || solved) return;
    const prev = undoStack.pop();
    board[prev.r][prev.c] = prev.val;
    notes[prev.r][prev.c] = new Set(prev.notes);
    selected = [prev.r, prev.c];
    errorCells.clear();
    playTone(310, 0.04);
    saveProgress();
    render();
  });

  document.getElementById("btn-hint").addEventListener("click", () => {
    if (solved) return;
    let target = null;
    const [sr, sc] = selected;
    const selAns = parseInt(puzzle.s[sr * N + sc], 10);
    if (board[sr][sc] !== selAns) target = [sr, sc];
    if (!target) {
      const cands = [];
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (board[r][c] !== parseInt(puzzle.s[r * N + c], 10)) cands.push([r, c]);
        }
      }
      if (!cands.length) return;
      target = cands[Math.floor(Math.random() * cands.length)];
    }
    const [r, c] = target;
    board[r][c] = parseInt(puzzle.s[r * N + c], 10);
    notes[r][c].clear();
    hintedCells.add(`${r},${c}`);
    errorCells.delete(`${r},${c}`);
    hintsUsed++;
    selected = [r, c];
    showToast(I18N.hintUsed);
    playTone(740, 0.09, "triangle", 0.08);
    saveProgress();
    render();
    checkWin();
  });

  document.getElementById("btn-check").addEventListener("click", () => {
    if (solved) return;
    errorCells.clear();
    let errs = 0;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (board[r][c] !== 0 && board[r][c] !== parseInt(puzzle.s[r * N + c], 10)) {
          errorCells.add(`${r},${c}`);
          errs++;
        }
      }
    }
    if (errs === 0) {
      showToast(I18N.noErrors, false);
      playTone(660, 0.08);
    } else {
      showToast(I18N.errorsFound(errs), true);
      playTone(210, 0.14, "sawtooth", 0.06);
    }
    render();
  });

  document.getElementById("btn-reset").addEventListener("click", () => {
    if (solved) return;
    if (!confirm(I18N.resetConfirm)) return;
    board = Array.from({ length: N }, () => Array(N).fill(0));
    notes = Array.from({ length: N }, () => Array.from({ length: N }, () => new Set()));
    hintedCells.clear();
    errorCells.clear();
    undoStack = [];
    saveProgress();
    render();
  });

  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("active", b === btn));
      loadPuzzle();
    });
  });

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

  document.getElementById("modal-share-btn").addEventListener("click", async () => {
    const text = buildShareText();
    try {
      await navigator.clipboard.writeText(text);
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

  // Sound & Theme
  soundBtn.textContent = soundEnabled ? "🔊" : "🔇";
  soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    localStorage.setItem("mv_cd_sound", soundEnabled ? "on" : "off");
    soundBtn.textContent = soundEnabled ? "🔊" : "🔇";
  });

  const savedTheme = localStorage.getItem("mv_cd_theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  themeBtn.textContent = savedTheme === "dark" ? "☀️" : "🌙";
  themeBtn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("mv_cd_theme", next);
    themeBtn.textContent = next === "dark" ? "☀️" : "🌙";
  });

  // Keyboard
  document.addEventListener("keydown", (e) => {
    if (modal.classList.contains("open")) return;
    if (e.key >= "1" && e.key <= String(N)) {
      inputDigit(parseInt(e.key, 10));
    } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
      inputDigit(0);
    } else if (e.key.toLowerCase() === "n") {
      notesBtn.click();
    } else if (e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey || !e.shiftKey)) {
      document.getElementById("btn-undo").click();
    } else if (e.key.toLowerCase() === "h") {
      document.getElementById("btn-hint").click();
    } else if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      let [r, c] = selected;
      if (e.key === "ArrowUp") r = (r + N - 1) % N;
      if (e.key === "ArrowDown") r = (r + 1) % N;
      if (e.key === "ArrowLeft") c = (c + N - 1) % N;
      if (e.key === "ArrowRight") c = (c + 1) % N;
      selected = [r, c];
      render();
    }
  });

  loadPuzzle();
})();
