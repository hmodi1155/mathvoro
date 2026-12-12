/* MathVoro Crossmath Engine — Daily & Unlimited Equation Puzzles */
(function () {
  "use strict";

  const LANG = document.documentElement.getAttribute("data-lang") || "en";
  const I18N = {
    en: {
      easy: "Easy",
      medium: "Medium",
      hard: "Hard",
      dailyLabel: (n) => `Daily Crossmath #${n}`,
      unlimitedLabel: (d, i) => `${d} #${i + 1}`,
      eqSolved: (ok, total) => `Equations solved: <strong>${ok} / ${total}</strong>`,
      tip: "Tap an empty box, then pick a number tile below.",
      noErrors: "Looking sharp! All placed numbers match the solution so far.",
      errorsFound: (n) => `Found ${n} misplaced number${n > 1 ? "s" : ""} (highlighted in red).`,
      hintUsed: "Hint placed and locked!",
      copied: "Result copied!",
      shareBtn: "Share Result",
      resetConfirm: "Return all placed numbers to the bank?",
      shareUrl: "https://mathvoro.com/games/crossmath/"
    },
    es: {
      easy: "Fácil",
      medium: "Medio",
      hard: "Difícil",
      dailyLabel: (n) => `Crossmath Diario #${n}`,
      unlimitedLabel: (d, i) => `${d} #${i + 1}`,
      eqSolved: (ok, total) => `Ecuaciones resueltas: <strong>${ok} / ${total}</strong>`,
      tip: "Toca una casilla vacía y elige un número del banco.",
      noErrors: "¡Excelente! Todos los números colocados son correctos.",
      errorsFound: (n) => `Hay ${n} número${n > 1 ? "s" : ""} fuera de lugar (en rojo).`,
      hintUsed: "¡Pista colocada!",
      copied: "¡Resultado copiado!",
      shareBtn: "Compartir resultado",
      resetConfirm: "¿Devolver todos los números al banco?",
      shareUrl: "https://mathvoro.com/es/games/crossmath/"
    }
  }[LANG] || {};

  // Web Audio SFX
  let audioCtx = null;
  let soundEnabled = localStorage.getItem("mv_cm_sound") !== "off";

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

  function evalOp(a, op, b) {
    if (op === "+") return a + b;
    if (op === "-") return a - b;
    if (op === "×") return a * b;
    if (op === "÷") return b !== 0 && a % b === 0 ? a / b : null;
    return null;
  }

  function loadStats() {
    try {
      return JSON.parse(localStorage.getItem("mv_cm_stats")) || { streak: 0, lastDaily: "", totalSolved: 0 };
    } catch (_) {
      return { streak: 0, lastDaily: "", totalSolved: 0 };
    }
  }
  function saveStats(st) {
    localStorage.setItem("mv_cm_stats", JSON.stringify(st));
  }

  // State
  const BANK = window.CROSSMATH_PUZZLES;
  let mode = "daily";
  let difficulty = "medium";
  let puzzleIdx = 0;
  let puzzle = null;
  let bankTiles = []; // [{ id, val, usedBy: "r,c" | null }]
  let placed = {}; // "r,c" -> tileId
  let hintedSlots = new Set();
  let errorSlots = new Set();
  let selectedSlot = null; // "r,c"
  let selectedTileId = null;
  let undoStack = [];
  let hintsUsed = 0;
  let elapsedSec = 0;
  let timerId = null;
  let solved = false;

  // DOM
  const gridEl = document.getElementById("cm-grid");
  const bankEl = document.getElementById("tile-bank");
  const eqProgEl = document.getElementById("eq-progress-text");
  const timerEl = document.getElementById("timer-val");
  const streakEl = document.getElementById("streak-val");
  const titleEl = document.getElementById("puzzle-title");
  const toastEl = document.getElementById("status-toast");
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

  function getProgressKey() {
    if (mode === "daily") return `mv_cm_daily_${getDailyInfo().dateKey}`;
    return `mv_cm_unlim_${difficulty}_${puzzleIdx}`;
  }

  function saveProgress() {
    try {
      localStorage.setItem(
        getProgressKey(),
        JSON.stringify({
          placed,
          hinted: Array.from(hintedSlots),
          hintsUsed,
          elapsedSec,
          solved
        })
      );
    } catch (_) {}
  }

  function getCellValue(r, c) {
    const raw = puzzle.g[r][c];
    if (typeof raw === "number") {
      if (raw > 0) return raw;
      const tid = placed[`${r},${c}`];
      if (tid !== undefined && tid !== null) {
        return bankTiles[tid].val;
      }
      return null;
    }
    return null;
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

    // Build sorted tile bank from negative numbers in grid
    const vals = [];
    let firstSlot = null;
    for (let r = 0; r < puzzle.r; r++) {
      for (let c = 0; c < puzzle.c; c++) {
        const v = puzzle.g[r][c];
        if (typeof v === "number" && v < 0) {
          vals.push(-v);
          if (!firstSlot) firstSlot = `${r},${c}`;
        }
      }
    }
    vals.sort((a, b) => a - b);
    bankTiles = vals.map((val, id) => ({ id, val, usedBy: null }));

    placed = {};
    hintedSlots = new Set();
    errorSlots = new Set();
    undoStack = [];
    selectedSlot = firstSlot;
    selectedTileId = null;
    hintsUsed = 0;
    elapsedSec = 0;
    solved = false;

    // Restore progress
    try {
      const saved = JSON.parse(localStorage.getItem(getProgressKey()));
      if (saved && saved.placed) {
        placed = saved.placed;
        hintedSlots = new Set(saved.hinted || []);
        hintsUsed = saved.hintsUsed || 0;
        elapsedSec = saved.elapsedSec || 0;
        solved = !!saved.solved;
        Object.entries(placed).forEach(([key, tid]) => {
          if (bankTiles[tid]) bankTiles[tid].usedBy = key;
        });
      }
    } catch (_) {}

    timerEl.textContent = formatTime(elapsedSec);
    streakEl.textContent = loadStats().streak;
    showToast("");
    render();
    if (!solved) startTimer();
  }

  function evaluateEquations() {
    const eqStatus = {}; // "eqR,eqC" -> 'ok' | 'bad' | 'pending'
    let okCount = 0;
    for (const [r1, c1, op, r2, c2, r3, c3, er, ec] of puzzle.e) {
      const a = getCellValue(r1, c1);
      const b = getCellValue(r2, c2);
      const c = getCellValue(r3, c3);
      const key = `${er},${ec}`;
      if (a !== null && b !== null && c !== null) {
        if (evalOp(a, op, b) === c) {
          eqStatus[key] = "ok";
          okCount++;
        } else {
          eqStatus[key] = "bad";
        }
      } else {
        eqStatus[key] = "pending";
      }
    }
    return { eqStatus, okCount, total: puzzle.e.length };
  }

  function render() {
    const { eqStatus, okCount, total } = evaluateEquations();
    eqProgEl.innerHTML = I18N.eqSolved(okCount, total);

    gridEl.className = `cm-grid ${puzzle.r === 7 ? "size-7" : ""}`;
    gridEl.style.gridTemplateColumns = `repeat(${puzzle.c}, 1fr)`;
    gridEl.innerHTML = "";

    for (let r = 0; r < puzzle.r; r++) {
      for (let c = 0; c < puzzle.c; c++) {
        const raw = puzzle.g[r][c];
        const key = `${r},${c}`;
        const el = document.createElement("div");

        if (raw === null) {
          el.className = "cm-cell cm-empty";
        } else if (raw === "=") {
          el.className = "cm-cell cm-eq";
          if (eqStatus[key] === "ok") el.classList.add("eq-ok");
          else if (eqStatus[key] === "bad") el.classList.add("eq-bad");
          el.textContent = "=";
        } else if (typeof raw === "string") {
          el.className = "cm-cell cm-op";
          el.textContent = raw;
        } else if (raw > 0) {
          el.className = "cm-cell cm-given";
          el.textContent = raw;
        } else {
          // Playable blank slot
          el.className = "cm-cell cm-slot";
          const tid = placed[key];
          if (tid !== undefined && tid !== null) {
            el.classList.add("filled");
            el.textContent = bankTiles[tid].val;
          }
          if (selectedSlot === key) el.classList.add("selected");
          if (hintedSlots.has(key)) el.classList.add("hinted");
          if (errorSlots.has(key)) el.classList.add("error");

          el.addEventListener("click", () => handleSlotClick(key));
        }
        gridEl.appendChild(el);
      }
    }

    // Render Tile Bank
    bankEl.innerHTML = "";
    bankTiles.forEach((tile) => {
      const btn = document.createElement("button");
      btn.className = "bank-tile";
      if (tile.usedBy !== null) btn.classList.add("used");
      if (selectedTileId === tile.id) btn.classList.add("active-tile");
      btn.textContent = tile.val;
      btn.addEventListener("click", () => handleTileClick(tile.id));
      bankEl.appendChild(btn);
    });
  }

  function pushUndo() {
    undoStack.push(JSON.stringify(placed));
    if (undoStack.length > 80) undoStack.shift();
  }

  function placeTileInSlot(slotKey, tileId) {
    if (hintedSlots.has(slotKey) || solved) return;
    pushUndo();
    errorSlots.delete(slotKey);

    // If slot already has a tile, release it
    if (placed[slotKey] !== undefined) {
      bankTiles[placed[slotKey]].usedBy = null;
    }
    // Place new tile
    placed[slotKey] = tileId;
    bankTiles[tileId].usedBy = slotKey;
    selectedTileId = null;

    // Auto-advance selection to next empty slot
    selectedSlot = findNextEmptySlot(slotKey);
    playTone(540, 0.06, "triangle", 0.07);
    saveProgress();
    render();
    checkWin();
  }

  function removeTileFromSlot(slotKey) {
    if (hintedSlots.has(slotKey) || solved) return;
    if (placed[slotKey] === undefined) return;
    pushUndo();
    errorSlots.delete(slotKey);
    bankTiles[placed[slotKey]].usedBy = null;
    delete placed[slotKey];
    selectedSlot = slotKey;
    playTone(300, 0.05, "sine", 0.05);
    saveProgress();
    render();
  }

  function findNextEmptySlot(afterKey) {
    const slots = [];
    for (let r = 0; r < puzzle.r; r++) {
      for (let c = 0; c < puzzle.c; c++) {
        if (typeof puzzle.g[r][c] === "number" && puzzle.g[r][c] < 0) {
          slots.push(`${r},${c}`);
        }
      }
    }
    const idx = slots.indexOf(afterKey);
    for (let i = 1; i <= slots.length; i++) {
      const k = slots[(idx + i) % slots.length];
      if (placed[k] === undefined) return k;
    }
    return null;
  }

  function handleSlotClick(slotKey) {
    if (solved || hintedSlots.has(slotKey)) return;
    if (selectedTileId !== null) {
      placeTileInSlot(slotKey, selectedTileId);
      return;
    }
    if (placed[slotKey] !== undefined) {
      // Tap filled slot to return tile to bank
      removeTileFromSlot(slotKey);
      return;
    }
    selectedSlot = slotKey;
    playTone(360, 0.03, "sine", 0.04);
    render();
  }

  function handleTileClick(tileId) {
    if (solved) return;
    if (bankTiles[tileId].usedBy !== null) return;
    if (selectedSlot && !hintedSlots.has(selectedSlot)) {
      placeTileInSlot(selectedSlot, tileId);
    } else {
      selectedTileId = selectedTileId === tileId ? null : tileId;
      playTone(460, 0.04, "sine", 0.05);
      render();
    }
  }

  function checkWin() {
    // Check all slots filled & all equations satisfied
    for (let r = 0; r < puzzle.r; r++) {
      for (let c = 0; c < puzzle.c; c++) {
        if (typeof puzzle.g[r][c] === "number" && puzzle.g[r][c] < 0) {
          if (placed[`${r},${c}`] === undefined) return;
        }
      }
    }
    const { okCount, total } = evaluateEquations();
    if (okCount !== total) return;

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
      : `MathVoro Crossmath (${I18N[difficulty]})`;
    const squares = [];
    for (let r = 0; r < puzzle.r; r++) {
      for (let c = 0; c < puzzle.c; c++) {
        if (typeof puzzle.g[r][c] === "number" && puzzle.g[r][c] < 0) {
          squares.push(hintedSlots.has(`${r},${c}`) ? "🟨" : "🟩");
        }
      }
    }
    return `${title}\n⏱️ ${formatTime(elapsedSec)} | 💡 ${hintsUsed}\n${squares.join("")}\n${I18N.shareUrl}`;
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

  // Tool Buttons
  document.getElementById("btn-undo").addEventListener("click", () => {
    if (!undoStack.length || solved) return;
    placed = JSON.parse(undoStack.pop());
    bankTiles.forEach((t) => (t.usedBy = null));
    Object.entries(placed).forEach(([k, tid]) => {
      if (bankTiles[tid]) bankTiles[tid].usedBy = k;
    });
    errorSlots.clear();
    playTone(310, 0.04);
    saveProgress();
    render();
  });

  document.getElementById("btn-hint").addEventListener("click", () => {
    if (solved) return;
    // Find an unsolved slot (prefer selectedSlot if empty or wrong)
    let target = null;
    if (selectedSlot && !hintedSlots.has(selectedSlot)) {
      const [r, c] = selectedSlot.split(",").map(Number);
      const ans = -puzzle.g[r][c];
      const cur = placed[selectedSlot] !== undefined ? bankTiles[placed[selectedSlot]].val : null;
      if (cur !== ans) target = selectedSlot;
    }
    if (!target) {
      for (let r = 0; r < puzzle.r; r++) {
        for (let c = 0; c < puzzle.c; c++) {
          const v = puzzle.g[r][c];
          if (typeof v === "number" && v < 0) {
            const k = `${r},${c}`;
            const cur = placed[k] !== undefined ? bankTiles[placed[k]].val : null;
            if (!hintedSlots.has(k) && cur !== -v) {
              target = k;
              break;
            }
          }
        }
        if (target) break;
      }
    }
    if (!target) return;

    const [r, c] = target.split(",").map(Number);
    const ans = -puzzle.g[r][c];

    // Release whatever is currently in target
    if (placed[target] !== undefined) {
      bankTiles[placed[target]].usedBy = null;
      delete placed[target];
    }
    // Find a tile with value == ans (prefer unused, else pull from a non-hinted slot)
    let tile = bankTiles.find((t) => t.val === ans && t.usedBy === null);
    if (!tile) {
      tile = bankTiles.find((t) => t.val === ans && !hintedSlots.has(t.usedBy));
      if (tile && tile.usedBy) {
        delete placed[tile.usedBy];
        tile.usedBy = null;
      }
    }
    if (!tile) return;

    placed[target] = tile.id;
    tile.usedBy = target;
    hintedSlots.add(target);
    errorSlots.delete(target);
    hintsUsed++;
    selectedSlot = findNextEmptySlot(target);
    showToast(I18N.hintUsed);
    playTone(740, 0.09, "triangle", 0.08);
    saveProgress();
    render();
    checkWin();
  });

  document.getElementById("btn-check").addEventListener("click", () => {
    if (solved) return;
    errorSlots.clear();
    let errs = 0;
    Object.entries(placed).forEach(([k, tid]) => {
      const [r, c] = k.split(",").map(Number);
      if (bankTiles[tid].val !== -puzzle.g[r][c]) {
        errorSlots.add(k);
        errs++;
      }
    });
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
    Object.keys(placed).forEach((k) => {
      if (!hintedSlots.has(k)) {
        bankTiles[placed[k]].usedBy = null;
        delete placed[k];
      }
    });
    errorSlots.clear();
    undoStack = [];
    saveProgress();
    render();
  });

  // Mode & Difficulty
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

  // Modal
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
    localStorage.setItem("mv_cm_sound", soundEnabled ? "on" : "off");
    soundBtn.textContent = soundEnabled ? "🔊" : "🔇";
  });

  const savedTheme = localStorage.getItem("mv_cm_theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  themeBtn.textContent = savedTheme === "dark" ? "☀️" : "🌙";
  themeBtn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("mv_cm_theme", next);
    themeBtn.textContent = next === "dark" ? "☀️" : "🌙";
  });

  loadPuzzle();
})();
