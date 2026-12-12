/* MathVoro Make 24 (The 24 Game) Engine — Exact Fraction Arithmetic */
(function () {
  "use strict";

  const LANG = document.documentElement.getAttribute("data-lang") || "en";
  const I18N = {
    en: {
      easy: "Easy",
      medium: "Medium",
      hard: "Hard",
      dailyLabel: (n) => `Daily 24 #${n}`,
      unlimitedLabel: (d, i) => `${d} #${i + 1}`,
      stepsEmpty: "Tap a number, choose an operator (+ − × ÷), then tap another number.",
      divZero: "Cannot divide by zero!",
      tryAgain: (v) => `You got ${v} (need 24). Tap Undo or Reset to try again!`,
      hintStep: (idx, s) => `💡 Hint ${idx}: Try ${s[0]} ${s[1]} ${s[2]} = ${s[3]}`,
      copied: "Result copied!",
      shareBtn: "Share Result",
      shareUrl: "https://mathvoro.com/games/make-24/"
    },
    es: {
      easy: "Fácil",
      medium: "Medio",
      hard: "Difícil",
      dailyLabel: (n) => `Reto 24 Diario #${n}`,
      unlimitedLabel: (d, i) => `${d} #${i + 1}`,
      stepsEmpty: "Toca un número, elige una operación (+ − × ÷) y toca otro número.",
      divZero: "¡No se puede dividir entre cero!",
      tryAgain: (v) => `Obtuviste ${v} (necesitas 24). ¡Usa Deshacer o Reiniciar!`,
      hintStep: (idx, s) => `💡 Pista ${idx}: Prueba ${s[0]} ${s[1]} ${s[2]} = ${s[3]}`,
      copied: "¡Resultado copiado!",
      shareBtn: "Compartir resultado",
      shareUrl: "https://mathvoro.com/es/games/make-24/"
    }
  }[LANG] || {};

  // Exact Fraction helpers
  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  function makeFrac(n, d = 1) {
    if (d < 0) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d);
    return { n: n / g, d: d / g };
  }

  function opFrac(a, op, b) {
    if (op === "+") return makeFrac(a.n * b.d + b.n * a.d, a.d * b.d);
    if (op === "−") return makeFrac(a.n * b.d - b.n * a.d, a.d * b.d);
    if (op === "×") return makeFrac(a.n * b.n, a.d * b.d);
    if (op === "÷") {
      if (b.n === 0) return null;
      return makeFrac(a.n * b.d, a.d * b.n);
    }
    return null;
  }

  function fmtFrac(f) {
    return f.d === 1 ? String(f.n) : `${f.n}/${f.d}`;
  }

  // Web Audio
  let audioCtx = null;
  let soundEnabled = localStorage.getItem("mv_m24_sound") !== "off";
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
      return JSON.parse(localStorage.getItem("mv_m24_stats")) || { streak: 0, lastDaily: "", totalSolved: 0 };
    } catch (_) {
      return { streak: 0, lastDaily: "", totalSolved: 0 };
    }
  }
  function saveStats(st) {
    localStorage.setItem("mv_m24_stats", JSON.stringify(st));
  }

  // State
  const BANK = window.MAKE24_PUZZLES;
  let mode = "daily";
  let difficulty = "medium";
  let puzzleIdx = 0;
  let puzzle = null;
  let cards = []; // [{ val: {n,d}, alive: bool }]
  let selectedIdx = null;
  let selectedOp = null;
  let stepsLog = []; // ["8 × 3 = 24", ...]
  let undoStack = [];
  let hintsUsed = 0;
  let elapsedSec = 0;
  let timerId = null;
  let solved = false;
  let lastMergedIdx = -1;

  // DOM
  const cardsEl = document.getElementById("cards-grid");
  const stepsEl = document.getElementById("steps-log");
  const hintBoxEl = document.getElementById("hint-box");
  const timerEl = document.getElementById("timer-val");
  const streakEl = document.getElementById("streak-val");
  const titleEl = document.getElementById("puzzle-title");
  const diffGroup = document.getElementById("diff-group");
  const nextBtn = document.getElementById("btn-next");
  const soundBtn = document.getElementById("btn-sound");
  const themeBtn = document.getElementById("btn-theme");
  const modal = document.getElementById("win-modal");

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

    resetBoardState(true);
    streakEl.textContent = loadStats().streak;
    startTimer();
  }

  function resetBoardState(resetTimerAndHints = false) {
    cards = puzzle.n.map((v) => ({ val: makeFrac(v, 1), alive: true }));
    selectedIdx = null;
    selectedOp = null;
    stepsLog = [];
    undoStack = [];
    lastMergedIdx = -1;
    if (resetTimerAndHints) {
      hintsUsed = 0;
      elapsedSec = 0;
      solved = false;
      hintBoxEl.textContent = "";
      timerEl.textContent = "00:00";
    }
    render();
  }

  function render() {
    cardsEl.innerHTML = "";
    const aliveCount = cards.filter((c) => c.alive).length;

    cards.forEach((c, idx) => {
      const btn = document.createElement("button");
      btn.className = "num-card";
      if (!c.alive) btn.classList.add("hidden-card");
      if (selectedIdx === idx) btn.classList.add("selected");
      if (lastMergedIdx === idx) btn.classList.add("merged-pop");
      if (c.val.d !== 1) btn.classList.add("fraction");
      if (aliveCount === 1 && c.alive && c.val.n === 24 && c.val.d === 1) {
        btn.classList.add("win-card");
      }
      btn.textContent = fmtFrac(c.val);
      btn.addEventListener("click", () => handleCardClick(idx));
      cardsEl.appendChild(btn);
    });
    lastMergedIdx = -1;

    document.querySelectorAll(".op-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.op === selectedOp);
    });

    if (stepsLog.length === 0) {
      stepsEl.innerHTML = `<span>${I18N.stepsEmpty}</span>`;
    } else {
      stepsEl.innerHTML = stepsLog.map((s) => `<span class="step-chip">${s}</span>`).join("");
    }
  }

  function handleCardClick(idx) {
    if (solved || !cards[idx].alive) return;

    if (selectedIdx === null) {
      selectedIdx = idx;
      playTone(400, 0.04, "sine", 0.05);
      render();
      return;
    }

    if (selectedIdx === idx) {
      selectedIdx = null;
      selectedOp = null;
      render();
      return;
    }

    if (selectedOp === null) {
      // Switch selection to this card
      selectedIdx = idx;
      playTone(420, 0.04, "sine", 0.05);
      render();
      return;
    }

    // Perform operation: cards[selectedIdx] (op) cards[idx]
    const a = cards[selectedIdx].val;
    const b = cards[idx].val;
    const res = opFrac(a, selectedOp, b);
    if (!res) {
      hintBoxEl.textContent = I18N.divZero;
      playTone(200, 0.14, "sawtooth", 0.06);
      return;
    }

    undoStack.push({
      cards: cards.map((c) => ({ val: { ...c.val }, alive: c.alive })),
      stepsLog: [...stepsLog]
    });

    const stepStr = `${fmtFrac(a)} ${selectedOp} ${fmtFrac(b)} = ${fmtFrac(res)}`;
    stepsLog.push(stepStr);

    cards[selectedIdx].alive = false;
    cards[idx].val = res;
    lastMergedIdx = idx;
    selectedIdx = idx;
    selectedOp = null;

    playTone(580, 0.07, "triangle", 0.07);

    const alive = cards.filter((c) => c.alive);
    if (alive.length === 1) {
      selectedIdx = null;
      if (alive[0].val.n === 24 && alive[0].val.d === 1) {
        onWin();
      } else {
        hintBoxEl.textContent = I18N.tryAgain(fmtFrac(alive[0].val));
        playTone(240, 0.15, "sawtooth", 0.05);
      }
    }
    render();
  }

  function onWin() {
    solved = true;
    clearInterval(timerId);
    playWinSound();
    hintBoxEl.textContent = "";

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
    launchConfetti();
    openWinModal(st);
  }

  function buildShareText() {
    const title = mode === "daily"
      ? `MathVoro ${I18N.dailyLabel(getDailyInfo().dayNum)}`
      : `MathVoro Make 24 (${I18N[difficulty]})`;
    const cardsStr = puzzle.n.map((n) => `[${n}]`).join(" ");
    const badge = hintsUsed === 0 ? "🟩🟩🟩" : hintsUsed === 1 ? "🟩🟩🟨" : "🟩🟨🟨";
    return `${title}\n🃏 ${cardsStr} → 24\n⏱️ ${formatTime(elapsedSec)} | 💡 ${hintsUsed}\n${badge}\n${I18N.shareUrl}`;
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

  // Operator buttons
  document.querySelectorAll(".op-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (solved) return;
      if (selectedIdx === null) {
        // Auto-select first alive card
        const first = cards.findIndex((c) => c.alive);
        if (first >= 0) selectedIdx = first;
      }
      selectedOp = selectedOp === btn.dataset.op ? null : btn.dataset.op;
      playTone(480, 0.04, "sine", 0.05);
      render();
    });
  });

  // Action buttons
  document.getElementById("btn-undo").addEventListener("click", () => {
    if (!undoStack.length || solved) return;
    const prev = undoStack.pop();
    cards = prev.cards;
    stepsLog = prev.stepsLog;
    selectedIdx = null;
    selectedOp = null;
    hintBoxEl.textContent = "";
    playTone(300, 0.04);
    render();
  });

  document.getElementById("btn-reset").addEventListener("click", () => {
    if (solved) return;
    resetBoardState(false);
    hintBoxEl.textContent = "";
    playTone(270, 0.05);
  });

  document.getElementById("btn-hint").addEventListener("click", () => {
    if (solved || !puzzle.h || !puzzle.h.length) return;
    const stepIndex = Math.min(hintsUsed, puzzle.h.length - 1);
    hintsUsed = Math.min(hintsUsed + 1, puzzle.h.length);
    hintBoxEl.textContent = I18N.hintStep(stepIndex + 1, puzzle.h[stepIndex]);
    playTone(720, 0.08, "triangle", 0.07);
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
    localStorage.setItem("mv_m24_sound", soundEnabled ? "on" : "off");
    soundBtn.textContent = soundEnabled ? "🔊" : "🔇";
  });

  const savedTheme = localStorage.getItem("mv_m24_theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  themeBtn.textContent = savedTheme === "dark" ? "☀️" : "🌙";
  themeBtn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("mv_m24_theme", next);
    themeBtn.textContent = next === "dark" ? "☀️" : "🌙";
  });

  // Keyboard shortcuts for operators & undo
  document.addEventListener("keydown", (e) => {
    if (modal.classList.contains("open")) return;
    if (e.key === "+") document.querySelector('[data-op="+"]').click();
    else if (e.key === "-") document.querySelector('[data-op="−"]').click();
    else if (e.key === "*" || e.key.toLowerCase() === "x") document.querySelector('[data-op="×"]').click();
    else if (e.key === "/") {
      e.preventDefault();
      document.querySelector('[data-op="÷"]').click();
    } else if (e.key.toLowerCase() === "z") {
      document.getElementById("btn-undo").click();
    } else if (e.key.toLowerCase() === "r") {
      document.getElementById("btn-reset").click();
    }
  });

  loadPuzzle();
})();
