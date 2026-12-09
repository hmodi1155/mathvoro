/* ==========================================================================
   Math Rush — Complete Game Engine (Vanilla JavaScript)
   Features:
   - 3 Difficulty Modes (Easy, Normal, Hard)
   - 5 Operations (Addition, Subtraction, Multiplication, Division, Mixed)
   - 20 Levels with persistent unlocks & score progress
   - Per-question countdown timer, wrong-answer time penalty, pause/resume
   - Combo multipliers, speed bonuses, 6 achievements, Web Audio SFX
   - LocalStorage persistence for settings, best scores, levels & achievements
   ========================================================================== */

(() => {
  "use strict";

  /* ==================== CONSTANTS & CONFIGURATION ==================== */
  const STORAGE_KEY = "math_rush_save_v1";

  const DIFFICULTIES = {
    easy: {
      id: "easy",
      label: "Easy",
      baseTime: 12.0,
      minTime: 7.0,
      timeDecayPerLevel: 0.25,
      wrongPenalty: 2.0,
      basePoints: 10,
      maxSpeedBonus: 10,
      hint: "Easy: 12s timer \u2022 10 base pts \u2022 -2.0s wrong penalty"
    },
    normal: {
      id: "normal",
      label: "Normal",
      baseTime: 9.0,
      minTime: 5.2,
      timeDecayPerLevel: 0.2,
      wrongPenalty: 2.5,
      basePoints: 15,
      maxSpeedBonus: 15,
      hint: "Normal: 9s timer \u2022 15 base pts \u2022 -2.5s wrong penalty"
    },
    hard: {
      id: "hard",
      label: "Hard",
      baseTime: 6.5,
      minTime: 3.8,
      timeDecayPerLevel: 0.14,
      wrongPenalty: 3.0,
      basePoints: 20,
      maxSpeedBonus: 20,
      hint: "Hard: 6.5s timer \u2022 20 base pts \u2022 -3.0s wrong penalty"
    }
  };

  const OPERATIONS = {
    addition: { id: "addition", label: "Addition", symbol: "+", hint: "Fast-paced addition challenges" },
    subtraction: { id: "subtraction", label: "Subtraction", symbol: "\u2212", hint: "Clean whole-number subtraction" },
    multiplication: { id: "multiplication", label: "Multiplication", symbol: "\u00d7", hint: "Times tables & mental products" },
    division: { id: "division", label: "Division", symbol: "\u00f7", hint: "Guaranteed whole-number division" },
    mixed: { id: "mixed", label: "Mixed", symbol: "\u00b1\u00d7\u00f7", hint: "All four operations randomized" }
  };

  const LEVELS = [
    { level: 1, unlockScore: 0, completeScore: 40 },
    { level: 2, unlockScore: 40, completeScore: 90 },
    { level: 3, unlockScore: 90, completeScore: 150 },
    { level: 4, unlockScore: 150, completeScore: 220 },
    { level: 5, unlockScore: 220, completeScore: 300 },
    { level: 6, unlockScore: 300, completeScore: 390 },
    { level: 7, unlockScore: 390, completeScore: 490 },
    { level: 8, unlockScore: 490, completeScore: 600 },
    { level: 9, unlockScore: 600, completeScore: 720 },
    { level: 10, unlockScore: 720, completeScore: 850 },
    { level: 11, unlockScore: 850, completeScore: 1000 },
    { level: 12, unlockScore: 1000, completeScore: 1160 },
    { level: 13, unlockScore: 1160, completeScore: 1330 },
    { level: 14, unlockScore: 1330, completeScore: 1510 },
    { level: 15, unlockScore: 1510, completeScore: 1700 },
    { level: 16, unlockScore: 1700, completeScore: 1900 },
    { level: 17, unlockScore: 1900, completeScore: 2120 },
    { level: 18, unlockScore: 2120, completeScore: 2350 },
    { level: 19, unlockScore: 2350, completeScore: 2600 },
    { level: 20, unlockScore: 2600, completeScore: 3000 }
  ];

  const ACHIEVEMENTS = [
    {
      id: "first_10_correct",
      title: "First 10 Correct",
      desc: "Answer 10 math questions correctly.",
      icon: "\u2714"
    },
    {
      id: "combo_10",
      title: "10-Answer Combo",
      desc: "Chain 10 consecutive correct answers.",
      icon: "\u26a1"
    },
    {
      id: "score_500",
      title: "Score 500",
      desc: "Reach 500 points in a single run.",
      icon: "\u2605"
    },
    {
      id: "score_1000",
      title: "Score 1000",
      desc: "Reach 1,000 points in a single run.",
      icon: "\u2726"
    },
    {
      id: "complete_level_10",
      title: "Level 10 Master",
      desc: "Complete Level 10 and unlock Level 11.",
      icon: "\u2655"
    },
    {
      id: "complete_level_20",
      title: "Level 20 Champion",
      desc: "Complete Level 20 and conquer Math Rush.",
      icon: "\u265b"
    }
  ];

  const DEFAULT_SAVE = {
    bestScores: { easy: 0, normal: 0, hard: 0 },
    highestUnlockedLevel: 1,
    highestCompletedLevel: 0,
    totalCorrect: 0,
    bestCombo: 0,
    achievements: {},
    settings: {
      difficulty: "normal",
      operation: "mixed",
      startLevel: 1,
      muted: false
    }
  };

  /* ==================== PERSISTENCE (LOCALSTORAGE) ==================== */
  function loadSaveData() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredCloneFallback(DEFAULT_SAVE);
      const parsed = JSON.parse(raw);
      return {
        bestScores: {
          easy: Number(parsed?.bestScores?.easy) || 0,
          normal: Number(parsed?.bestScores?.normal) || 0,
          hard: Number(parsed?.bestScores?.hard) || 0
        },
        highestUnlockedLevel: clampInt(parsed?.highestUnlockedLevel, 1, 20, 1),
        highestCompletedLevel: clampInt(parsed?.highestCompletedLevel, 0, 20, 0),
        totalCorrect: Math.max(0, Number(parsed?.totalCorrect) || 0),
        bestCombo: Math.max(0, Number(parsed?.bestCombo) || 0),
        achievements:
          parsed && typeof parsed.achievements === "object" && parsed.achievements !== null
            ? { ...parsed.achievements }
            : {},
        settings: {
          difficulty: DIFFICULTIES[parsed?.settings?.difficulty] ? parsed.settings.difficulty : "normal",
          operation: OPERATIONS[parsed?.settings?.operation] ? parsed.settings.operation : "mixed",
          startLevel: clampInt(
            parsed?.settings?.startLevel,
            1,
            clampInt(parsed?.highestUnlockedLevel, 1, 20, 1),
            1
          ),
          muted: Boolean(parsed?.settings?.muted)
        }
      };
    } catch {
      return structuredCloneFallback(DEFAULT_SAVE);
    }
  }

  function persistSaveData() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch {
      // Gracefully ignore storage quota / privacy mode restrictions
    }
  }

  function structuredCloneFallback(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function clampInt(value, min, max, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, Math.floor(num)));
  }

  let saveData = loadSaveData();

  /* ==================== WEB AUDIO SOUND ENGINE ==================== */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = Boolean(saveData.settings.muted);
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
        } catch {
          return null;
        }
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(isMuted) {
      this.muted = Boolean(isMuted);
      saveData.settings.muted = this.muted;
      persistSaveData();
    }

    playTone(freq, duration, type = "sine", volume = 0.14, delay = 0, slideTo = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    click() {
      this.playTone(520, 0.055, "triangle", 0.09, 0, 620);
    }

    countdown(isGo = false) {
      if (isGo) {
        this.playTone(660, 0.12, "triangle", 0.14, 0);
        this.playTone(990, 0.24, "triangle", 0.16, 0.08);
      } else {
        this.playTone(440, 0.1, "sine", 0.12, 0);
      }
    }

    correct(combo, isFast) {
      const step = Math.min(combo, 12);
      const base = 480 + step * 26;
      this.playTone(base, 0.1, "triangle", 0.14, 0);
      this.playTone(base * 1.25, 0.14, "triangle", 0.14, 0.06);
      if (isFast) {
        this.playTone(base * 1.5, 0.16, "sine", 0.12, 0.11);
      }
    }

    wrong() {
      this.playTone(210, 0.18, "sawtooth", 0.11, 0, 145);
      this.playTone(165, 0.22, "sawtooth", 0.1, 0.09, 110);
    }

    warningTick() {
      this.playTone(760, 0.05, "square", 0.05, 0);
    }

    levelUp() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.16, "triangle", 0.14, idx * 0.075);
      });
    }

    achievement() {
      const notes = [587.33, 739.99, 880, 1174.66];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.18, "sine", 0.14, idx * 0.08);
      });
    }

    gameOver() {
      const notes = [392, 349.23, 311.13, 261.63];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.22, "triangle", 0.13, idx * 0.11);
      });
    }
  }

  const sound = new SoundEngine();

  /* ==================== CONFETTI / PARTICLE FX ==================== */
  class ParticleFX {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.particles = [];
      this.rafId = null;
      this.resize();
      window.addEventListener("resize", () => this.resize());
    }

    resize() {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    }

    burst(count = 42) {
      const colors = ["#00e5ff", "#ff2e93", "#ffd166", "#2ee59d", "#7c5cff", "#ff8c42"];
      const cx = this.canvas.width / 2;
      const cy = this.canvas.height * 0.34;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 3 + Math.random() * 7;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 3.5,
          size: 5 + Math.random() * 5,
          color: colors[i % colors.length],
          life: 1,
          decay: 0.015 + Math.random() * 0.015,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.25
        });
      }
      if (!this.rafId) {
        this.animate();
      }
    }

    animate() {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.particles = this.particles.filter((p) => p.life > 0);
      for (const p of this.particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.18;
        p.life -= p.decay;
        p.rot += p.vrot;
        this.ctx.save();
        this.ctx.globalAlpha = Math.max(0, p.life);
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot);
        this.ctx.fillStyle = p.color;
        this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        this.ctx.restore();
      }
      if (this.particles.length > 0) {
        this.rafId = window.requestAnimationFrame(() => this.animate());
      } else {
        this.rafId = null;
      }
    }
  }

  /* ==================== GAME STATE ==================== */
  const state = {
    phase: "menu", // 'menu' | 'countdown' | 'playing' | 'paused' | 'gameover'
    difficulty: saveData.settings.difficulty,
    operation: saveData.settings.operation,
    startLevel: saveData.settings.startLevel,

    level: 1,
    level20CompletedThisRun: false,
    score: 0,
    correctCount: 0,
    wrongCount: 0,
    combo: 0,
    highestCombo: 0,
    questionNumber: 0,

    currentQuestion: null,
    questionLocked: false,
    recentQuestionKeys: [],

    questionTimeLimit: 9.0,
    timeRemaining: 9.0,
    lastFrameTs: 0,
    timerRafId: null,
    lastWarningSecond: null,

    countdownTimeouts: [],
    nextQuestionTimeout: null,
    pendingNextQuestion: false,
    pendingRefillTimer: true,

    sessionAchievements: [],
    newBestAchieved: false
  };

  /* ==================== DOM REFERENCES ==================== */
  const dom = {
    // Screens
    startScreen: document.getElementById("start-screen"),
    gameScreen: document.getElementById("game-screen"),
    gameoverScreen: document.getElementById("gameover-screen"),

    // Top bar
    brandHomeBtn: document.getElementById("brand-home-btn"),
    openLevelsBtn: document.getElementById("open-levels-btn"),
    openAchievementsBtn: document.getElementById("open-achievements-btn"),
    topLevelPill: document.getElementById("top-level-pill"),
    topAwardsPill: document.getElementById("top-awards-pill"),
    muteToggleBtn: document.getElementById("mute-toggle-btn"),
    soundOnIcon: document.getElementById("sound-on-icon"),
    soundOffIcon: document.getElementById("sound-off-icon"),

    // Start Screen
    bestEasy: document.getElementById("best-easy"),
    bestNormal: document.getElementById("best-normal"),
    bestHard: document.getElementById("best-hard"),
    diffChips: document.querySelectorAll(".best-score-chip"),
    diffCards: document.querySelectorAll(".mode-card"),
    opCards: document.querySelectorAll(".op-card"),
    difficultyHint: document.getElementById("difficulty-hint"),
    operationHint: document.getElementById("operation-hint"),
    selectedStartLevelText: document.getElementById("selected-start-level-text"),
    unlockedSummaryText: document.getElementById("unlocked-summary-text"),
    changeLevelBtn: document.getElementById("change-level-btn"),
    startGameBtn: document.getElementById("start-game-btn"),

    // Gameplay HUD
    hudScore: document.getElementById("hud-score"),
    hudBest: document.getElementById("hud-best"),
    hudCombo: document.getElementById("hud-combo"),
    hudMultiplier: document.getElementById("hud-multiplier"),
    pauseBtn: document.getElementById("pause-btn"),
    restartBtn: document.getElementById("restart-btn"),
    hudLevelBadge: document.getElementById("hud-level-badge"),
    hudModeBadge: document.getElementById("hud-mode-badge"),
    hudLevelProgressText: document.getElementById("hud-level-progress-text"),
    levelProgressTrack: document.getElementById("level-progress-track"),
    levelProgressFill: document.getElementById("level-progress-fill"),

    // Timer
    timerPanel: document.getElementById("timer-panel"),
    timerSeconds: document.getElementById("timer-seconds"),
    timerBarFill: document.getElementById("timer-bar-fill"),
    timePenaltyPop: document.getElementById("time-penalty-pop"),

    // Question Arena
    questionArena: document.getElementById("question-arena"),
    levelUpBanner: document.getElementById("level-up-banner"),
    floatingFeedback: document.getElementById("floating-feedback"),
    questionCounter: document.getElementById("question-counter"),
    questionOpTag: document.getElementById("question-op-tag"),
    questionDisplay: document.getElementById("question-display"),
    answerBtns: Array.from(document.querySelectorAll(".answer-btn")),

    // Bottom Run Stats
    hudCorrect: document.getElementById("hud-correct"),
    hudWrong: document.getElementById("hud-wrong"),
    hudMaxCombo: document.getElementById("hud-max-combo"),

    // Game Over Screen
    gameoverReason: document.getElementById("gameover-reason"),
    gameoverSubtitle: document.getElementById("gameover-subtitle"),
    newBestBanner: document.getElementById("new-best-banner"),
    goScore: document.getElementById("go-score"),
    goBestLabel: document.getElementById("go-best-label"),
    goBest: document.getElementById("go-best"),
    goLevel: document.getElementById("go-level"),
    goMaxCombo: document.getElementById("go-max-combo"),
    goCorrect: document.getElementById("go-correct"),
    goWrong: document.getElementById("go-wrong"),
    goAwardsSection: document.getElementById("go-awards-section"),
    goAwardsList: document.getElementById("go-awards-list"),
    playAgainBtn: document.getElementById("play-again-btn"),
    backToMenuBtn: document.getElementById("back-to-menu-btn"),

    // Overlays & Modals
    countdownOverlay: document.getElementById("countdown-overlay"),
    countdownNumber: document.getElementById("countdown-number"),
    countdownModeLine: document.getElementById("countdown-mode-line"),

    pauseOverlay: document.getElementById("pause-overlay"),
    resumeBtn: document.getElementById("resume-btn"),
    pauseRestartBtn: document.getElementById("pause-restart-btn"),
    pauseMenuBtn: document.getElementById("pause-menu-btn"),

    levelsModal: document.getElementById("levels-modal"),
    levelsGrid: document.getElementById("levels-grid"),
    closeLevelsBtn: document.getElementById("close-levels-btn"),

    achievementsModal: document.getElementById("achievements-modal"),
    achievementsSummary: document.getElementById("achievements-summary"),
    achievementsList: document.getElementById("achievements-list"),
    closeAchievementsBtn: document.getElementById("close-achievements-btn"),

    toastContainer: document.getElementById("toast-container"),
    fxCanvas: document.getElementById("fx-canvas")
  };

  const fx = new ParticleFX(dom.fxCanvas);

  /* ==================== HELPER FUNCTIONS ==================== */
  function randInt(min, max) {
    const low = Math.ceil(min);
    const high = Math.floor(max);
    return Math.floor(Math.random() * (high - low + 1)) + low;
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getComboMultiplier(combo) {
    if (combo >= 15) return 4;
    if (combo >= 10) return 3;
    if (combo >= 8) return 2.5;
    if (combo >= 5) return 2;
    if (combo >= 3) return 1.5;
    return 1;
  }

  function getQuestionTimeLimit(difficultyId, level) {
    const cfg = DIFFICULTIES[difficultyId];
    const limit = cfg.baseTime - (level - 1) * cfg.timeDecayPerLevel;
    return Math.max(cfg.minTime, Math.round(limit * 10) / 10);
  }

  function getEffectiveProgressScore() {
    const startOffset = LEVELS[state.startLevel - 1].unlockScore;
    return startOffset + state.score;
  }

  /* ==================== QUESTION GENERATOR ==================== */
  function generateQuestion(operationMode, difficultyId, level) {
    const diffScale = difficultyId === "easy" ? 0.72 : difficultyId === "hard" ? 1.38 : 1.0;
    const opsPool = ["addition", "subtraction", "multiplication", "division"];

    let chosenQuestion = null;

    for (let attempt = 0; attempt < 45; attempt++) {
      const op =
        operationMode === "mixed"
          ? opsPool[Math.floor(Math.random() * opsPool.length)]
          : operationMode;

      const q = buildSingleQuestion(op, level, diffScale);
      const isRecent = state.recentQuestionKeys.includes(q.key);
      if (!isRecent || attempt === 44) {
        chosenQuestion = q;
        break;
      }
    }

    state.recentQuestionKeys.push(chosenQuestion.key);
    if (state.recentQuestionKeys.length > 18) {
      state.recentQuestionKeys.shift();
    }

    chosenQuestion.choices = buildChoices(chosenQuestion);
    return chosenQuestion;
  }

  function buildSingleQuestion(op, level, diffScale) {
    let a = 0;
    let b = 0;
    let answer = 0;
    let symbol = "+";
    let key = "";

    if (op === "addition") {
      const maxVal = Math.max(10, Math.round((8 + level * 5.2) * diffScale));
      const minVal = level <= 2 ? 1 : Math.max(2, Math.round(maxVal * 0.2));
      a = randInt(minVal, maxVal);
      b = randInt(minVal, maxVal);
      answer = a + b;
      symbol = "+";
      key = `add:${Math.min(a, b)}+${Math.max(a, b)}`;
    } else if (op === "subtraction") {
      const maxVal = Math.max(12, Math.round((10 + level * 5.5) * diffScale));
      const minVal = level <= 2 ? 2 : Math.max(4, Math.round(maxVal * 0.25));
      a = randInt(minVal + 2, maxVal);
      b = randInt(1, Math.max(1, a - 1));
      answer = a - b;
      symbol = "\u2212";
      key = `sub:${a}-${b}`;
    } else if (op === "multiplication") {
      const maxA = Math.min(25, Math.max(5, Math.round((4 + level * 0.85) * diffScale)));
      const maxB = Math.min(18, Math.max(5, Math.round((4 + level * 0.65) * diffScale)));
      const minFactor = level <= 1 && diffScale < 1 ? 2 : 2;
      a = randInt(minFactor, maxA);
      b = randInt(minFactor, maxB);
      answer = a * b;
      symbol = "\u00d7";
      key = `mul:${Math.min(a, b)}*${Math.max(a, b)}`;
    } else {
      // Division: ALWAYS build backwards from whole-number divisor & quotient
      const maxDivisor = Math.min(16, Math.max(4, Math.round((3 + level * 0.6) * diffScale)));
      const maxQuotient = Math.min(20, Math.max(5, Math.round((4 + level * 0.75) * diffScale)));
      const divisor = randInt(2, maxDivisor);
      const quotient = randInt(2, maxQuotient);
      a = divisor * quotient;
      b = divisor;
      answer = quotient;
      symbol = "\u00f7";
      key = `div:${a}/${b}`;
    }

    return {
      op,
      opLabel: OPERATIONS[op].label,
      a,
      b,
      symbol,
      answer,
      text: `${a} ${symbol} ${b} = ?`,
      key,
      choices: []
    };
  }

  function buildChoices(question) {
    const { answer, op, a, b } = question;
    const set = new Set([answer]);
    const candidates = [];

    if (op === "multiplication") {
      candidates.push(
        a * (b + 1),
        a * Math.max(1, b - 1),
        (a + 1) * b,
        Math.max(1, a - 1) * b,
        answer + 1,
        answer - 1,
        answer + 2,
        answer - 2,
        answer + 10,
        answer - 10
      );
    } else if (op === "division") {
      candidates.push(
        answer + 1,
        answer - 1,
        answer + 2,
        answer - 2,
        answer + 3,
        answer - 3,
        answer + 4,
        answer + 5
      );
    } else {
      candidates.push(
        answer + 1,
        answer - 1,
        answer + 2,
        answer - 2,
        answer + 3,
        answer - 3,
        answer + 4,
        answer - 4,
        answer + 5,
        answer - 5,
        answer + 10,
        answer - 10
      );
    }

    const shuffledCandidates = shuffleArray(candidates);
    for (const val of shuffledCandidates) {
      if (set.size >= 4) break;
      if (Number.isInteger(val) && val >= 0 && val !== answer) {
        set.add(val);
      }
    }

    // Guaranteed fallback so 4 distinct valid integers are always produced
    let offset = 1;
    while (set.size < 4) {
      if (answer + offset >= 0) set.add(answer + offset);
      if (set.size < 4 && answer - offset >= 0) set.add(answer - offset);
      offset++;
    }

    return shuffleArray(Array.from(set));
  }

  /* ==================== TIMER & LIFECYCLE SAFETY ==================== */
  function clearAllPendingTimers() {
    if (state.timerRafId !== null) {
      window.cancelAnimationFrame(state.timerRafId);
      state.timerRafId = null;
    }
    if (state.nextQuestionTimeout !== null) {
      window.clearTimeout(state.nextQuestionTimeout);
      state.nextQuestionTimeout = null;
    }
    for (const id of state.countdownTimeouts) {
      window.clearTimeout(id);
    }
    state.countdownTimeouts = [];
  }

  function startTimerLoop() {
    if (state.timerRafId !== null) {
      window.cancelAnimationFrame(state.timerRafId);
    }
    state.lastFrameTs = performance.now();
    state.timerRafId = window.requestAnimationFrame(tickTimer);
  }

  function stopTimerLoop() {
    if (state.timerRafId !== null) {
      window.cancelAnimationFrame(state.timerRafId);
      state.timerRafId = null;
    }
  }

  function tickTimer(nowTs) {
    if (state.phase !== "playing" || state.questionLocked) {
      state.timerRafId = null;
      return;
    }

    const deltaSec = Math.min(0.25, Math.max(0, (nowTs - state.lastFrameTs) / 1000));
    state.lastFrameTs = nowTs;
    state.timeRemaining = Math.max(0, state.timeRemaining - deltaSec);

    updateTimerUI();

    if (state.timeRemaining <= 3.0 && state.timeRemaining > 0) {
      const secBucket = Math.ceil(state.timeRemaining);
      if (state.lastWarningSecond !== secBucket) {
        state.lastWarningSecond = secBucket;
        sound.warningTick();
      }
    }

    if (state.timeRemaining <= 0) {
      state.timeRemaining = 0;
      updateTimerUI();
      endGame("TIME'S UP");
      return;
    }

    state.timerRafId = window.requestAnimationFrame(tickTimer);
  }

  function updateTimerUI() {
    const ratio = state.questionTimeLimit > 0 ? Math.min(1, Math.max(0, state.timeRemaining / state.questionTimeLimit)) : 0;
    dom.timerBarFill.style.width = `${(ratio * 100).toFixed(2)}%`;
    dom.timerSeconds.textContent = `${state.timeRemaining.toFixed(1)}s`;

    dom.timerPanel.classList.remove("warning", "danger");
    if (state.timeRemaining <= 2.8 || ratio <= 0.28) {
      dom.timerPanel.classList.add("danger");
    } else if (ratio <= 0.55) {
      dom.timerPanel.classList.add("warning");
    }
  }

  /* ==================== SCREEN & MODAL MANAGEMENT ==================== */
  function showScreen(screenName) {
    dom.startScreen.classList.toggle("active", screenName === "start");
    dom.gameScreen.classList.toggle("active", screenName === "game");
    dom.gameoverScreen.classList.toggle("active", screenName === "gameover");
  }

  function closeAllModals() {
    dom.levelsModal.classList.add("hidden");
    dom.achievementsModal.classList.add("hidden");
  }

  function openLevelsModal() {
    sound.click();
    if (state.phase === "playing") {
      pauseGame(true);
    }
    renderLevelsModal();
    dom.achievementsModal.classList.add("hidden");
    dom.levelsModal.classList.remove("hidden");
  }

  function openAchievementsModal() {
    sound.click();
    if (state.phase === "playing") {
      pauseGame(true);
    }
    renderAchievementsModal();
    dom.levelsModal.classList.add("hidden");
    dom.achievementsModal.classList.remove("hidden");
  }

  /* ==================== UI RENDERING ==================== */
  function syncTopBarAndStartScreen() {
    // Mute state
    const isMuted = sound.muted;
    dom.muteToggleBtn.classList.toggle("muted", isMuted);
    dom.muteToggleBtn.setAttribute("aria-pressed", String(isMuted));
    dom.soundOnIcon.classList.toggle("hidden", isMuted);
    dom.soundOffIcon.classList.toggle("hidden", !isMuted);

    // Top badges
    dom.topLevelPill.textContent = `${saveData.highestUnlockedLevel}/20`;
    const unlockedCount = Object.keys(saveData.achievements).length;
    dom.topAwardsPill.textContent = `${unlockedCount}/${ACHIEVEMENTS.length}`;

    // Best scores per difficulty
    dom.bestEasy.textContent = saveData.bestScores.easy.toLocaleString();
    dom.bestNormal.textContent = saveData.bestScores.normal.toLocaleString();
    dom.bestHard.textContent = saveData.bestScores.hard.toLocaleString();

    dom.diffChips.forEach((chip) => {
      chip.classList.toggle("active-diff", chip.dataset.diffChip === state.difficulty);
    });

    // Difficulty cards
    dom.diffCards.forEach((btn) => {
      const selected = btn.dataset.difficulty === state.difficulty;
      btn.classList.toggle("selected", selected);
      btn.setAttribute("aria-checked", String(selected));
    });
    dom.difficultyHint.textContent = DIFFICULTIES[state.difficulty].hint;

    // Operation cards
    dom.opCards.forEach((btn) => {
      const selected = btn.dataset.operation === state.operation;
      btn.classList.toggle("selected", selected);
      btn.setAttribute("aria-checked", String(selected));
    });
    dom.operationHint.textContent = OPERATIONS[state.operation].hint;

    // Ensure startLevel is still within unlocked bounds
    state.startLevel = clampInt(state.startLevel, 1, saveData.highestUnlockedLevel, 1);
    saveData.settings.startLevel = state.startLevel;

    dom.selectedStartLevelText.textContent = `Level ${state.startLevel}`;
    dom.unlockedSummaryText.textContent = `(${saveData.highestUnlockedLevel} of 20 unlocked)`;
  }

  function updateHUD() {
    dom.hudScore.textContent = state.score.toLocaleString();
    const diffBest = Math.max(saveData.bestScores[state.difficulty], state.score);
    dom.hudBest.textContent = diffBest.toLocaleString();

    dom.hudCombo.textContent = String(state.combo);
    const mult = getComboMultiplier(state.combo);
    dom.hudMultiplier.textContent = `${mult}x`;
    dom.hudMultiplier.classList.toggle("hot", mult >= 2);

    dom.hudCorrect.textContent = String(state.correctCount);
    dom.hudWrong.textContent = String(state.wrongCount);
    dom.hudMaxCombo.textContent = String(state.highestCombo);

    dom.hudLevelBadge.textContent = `LEVEL ${state.level}`;
    dom.hudModeBadge.textContent = `${DIFFICULTIES[state.difficulty].label} \u2022 ${OPERATIONS[state.operation].label}`;

    // Level progress bar
    const lvlInfo = LEVELS[state.level - 1];
    const effective = getEffectiveProgressScore();

    if (state.level === 20 && effective >= lvlInfo.completeScore) {
      dom.levelProgressFill.style.width = "100%";
      dom.levelProgressTrack.setAttribute("aria-valuenow", "100");
      dom.hudLevelProgressText.textContent = "LEVEL 20 COMPLETE \u2022 ENDLESS RUSH!";
    } else {
      const span = Math.max(1, lvlInfo.completeScore - lvlInfo.unlockScore);
      const gained = Math.max(0, effective - lvlInfo.unlockScore);
      const pct = Math.min(100, Math.round((gained / span) * 100));
      dom.levelProgressFill.style.width = `${pct}%`;
      dom.levelProgressTrack.setAttribute("aria-valuenow", String(pct));
      const targetLabel = state.level < 20 ? `Level ${state.level + 1}` : "Mastery";
      dom.hudLevelProgressText.textContent = `${gained} / ${span} pts to ${targetLabel}`;
    }
  }

  function renderLevelsModal() {
    dom.levelsGrid.innerHTML = "";
    LEVELS.forEach((lvl) => {
      const isCompleted = saveData.highestCompletedLevel >= lvl.level;
      const isUnlocked = saveData.highestUnlockedLevel >= lvl.level;
      const isSelected = state.startLevel === lvl.level;

      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "level-tile";
      if (isCompleted) tile.classList.add("completed");
      if (isUnlocked) tile.classList.add("unlocked");
      else tile.classList.add("locked");
      if (isSelected) tile.classList.add("selected-start");
      tile.disabled = !isUnlocked;

      const statusText = isCompleted ? "Cleared" : isUnlocked ? "Unlocked" : "Locked";
      const statusClass = isCompleted ? "status-completed" : isUnlocked ? "status-unlocked" : "status-locked";
      const reqText = lvl.level === 1 ? "Start" : `Unlock: ${lvl.unlockScore} pts`;

      tile.innerHTML = `
        <span class="level-tile-num">LVL ${lvl.level}</span>
        <span class="level-tile-req">${reqText}</span>
        <span class="level-tile-status ${statusClass}">${statusText}</span>
      `;

      if (isUnlocked) {
        tile.addEventListener("click", () => {
          sound.click();
          state.startLevel = lvl.level;
          saveData.settings.startLevel = lvl.level;
          persistSaveData();
          syncTopBarAndStartScreen();
          renderLevelsModal();
        });
      }

      dom.levelsGrid.appendChild(tile);
    });
  }

  function renderAchievementsModal() {
    const unlockedCount = Object.keys(saveData.achievements).length;
    dom.achievementsSummary.textContent = `${unlockedCount} of ${ACHIEVEMENTS.length} unlocked`;
    dom.achievementsList.innerHTML = "";

    ACHIEVEMENTS.forEach((ach) => {
      const isUnlocked = Boolean(saveData.achievements[ach.id]);
      const card = document.createElement("div");
      card.className = `achievement-card${isUnlocked ? " unlocked" : ""}`;
      card.innerHTML = `
        <div class="ach-icon" aria-hidden="true">${ach.icon}</div>
        <div class="ach-body">
          <div class="ach-title">${ach.title}</div>
          <div class="ach-desc">${ach.desc}</div>
          <div class="ach-state">${isUnlocked ? "Unlocked" : "Locked"}</div>
        </div>
      `;
      dom.achievementsList.appendChild(card);
    });
  }

  function showAchievementToast(achievement) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `
      <div class="toast-badge" aria-hidden="true">${achievement.icon}</div>
      <div>
        <div class="toast-kicker">Achievement Unlocked!</div>
        <div class="toast-title">${achievement.title}</div>
        <div class="toast-sub">${achievement.desc}</div>
      </div>
    `;
    dom.toastContainer.appendChild(toast);

    window.setTimeout(() => {
      toast.classList.add("fade-out");
      window.setTimeout(() => toast.remove(), 320);
    }, 3200);
  }

  function triggerMetricPop(el) {
    el.classList.remove("score-pop");
    void el.offsetWidth;
    el.classList.add("score-pop");
  }

  function showFloatingFeedback(text, kind) {
    dom.floatingFeedback.className = "floating-feedback";
    dom.floatingFeedback.textContent = text;
    void dom.floatingFeedback.offsetWidth;
    dom.floatingFeedback.classList.add(kind);
  }

  function showPenaltyPop(seconds) {
    dom.timePenaltyPop.classList.remove("show");
    dom.timePenaltyPop.textContent = `-${seconds.toFixed(1)}s`;
    void dom.timePenaltyPop.offsetWidth;
    dom.timePenaltyPop.classList.add("show");
  }

  function showLevelUpBanner(text) {
    dom.levelUpBanner.classList.remove("show");
    dom.levelUpBanner.textContent = text;
    void dom.levelUpBanner.offsetWidth;
    dom.levelUpBanner.classList.add("show");
  }

  /* ==================== ACHIEVEMENTS ENGINE ==================== */
  function checkAchievements() {
    const checks = [
      { id: "first_10_correct", met: saveData.totalCorrect >= 10 },
      { id: "combo_10", met: state.combo >= 10 },
      { id: "score_500", met: state.score >= 500 },
      { id: "score_1000", met: state.score >= 1000 },
      { id: "complete_level_10", met: saveData.highestCompletedLevel >= 10 },
      { id: "complete_level_20", met: saveData.highestCompletedLevel >= 20 }
    ];

    let newlyUnlocked = false;
    for (const item of checks) {
      if (item.met && !saveData.achievements[item.id]) {
        saveData.achievements[item.id] = Date.now();
        newlyUnlocked = true;
        const ach = ACHIEVEMENTS.find((a) => a.id === item.id);
        if (ach) {
          state.sessionAchievements.push(ach);
          showAchievementToast(ach);
        }
      }
    }

    if (newlyUnlocked) {
      sound.achievement();
      persistSaveData();
      syncTopBarAndStartScreen();
    }
  }

  /* ==================== CORE GAMEPLAY FLOW ==================== */
  function startNewRun() {
    clearAllPendingTimers();
    closeAllModals();
    dom.pauseOverlay.classList.add("hidden");

    // Reset run state
    state.phase = "countdown";
    state.level = state.startLevel;
    state.level20CompletedThisRun = false;
    state.score = 0;
    state.correctCount = 0;
    state.wrongCount = 0;
    state.combo = 0;
    state.highestCombo = 0;
    state.questionNumber = 0;
    state.currentQuestion = null;
    state.questionLocked = true;
    state.recentQuestionKeys = [];
    state.pendingNextQuestion = false;
    state.pendingRefillTimer = true;
    state.sessionAchievements = [];
    state.newBestAchieved = false;
    state.lastWarningSecond = null;

    state.questionTimeLimit = getQuestionTimeLimit(state.difficulty, state.level);
    state.timeRemaining = state.questionTimeLimit;

    showScreen("game");
    updateHUD();
    updateTimerUI();
    runPreGameCountdown();
  }

  function runPreGameCountdown() {
    const steps = ["3", "2", "1", "GO!"];
    dom.countdownModeLine.textContent = `${DIFFICULTIES[state.difficulty].label} \u2022 ${OPERATIONS[state.operation].label} \u2022 Level ${state.level}`;
    dom.countdownOverlay.classList.remove("hidden");

    steps.forEach((label, idx) => {
      const delayMs = idx * 800;
      const tid = window.setTimeout(() => {
        if (state.phase !== "countdown") return;
        const isGo = label === "GO!";
        dom.countdownNumber.textContent = label;
        dom.countdownNumber.classList.toggle("go-text", isGo);
        dom.countdownNumber.classList.remove("tick-anim");
        void dom.countdownNumber.offsetWidth;
        dom.countdownNumber.classList.add("tick-anim");
        sound.countdown(isGo);
      }, delayMs);
      state.countdownTimeouts.push(tid);
    });

    // Begin actual gameplay right after 3-second countdown completes
    const startTid = window.setTimeout(() => {
      if (state.phase !== "countdown") return;
      dom.countdownOverlay.classList.add("hidden");
      state.phase = "playing";
      loadNextQuestion(true);
    }, 3000);
    state.countdownTimeouts.push(startTid);
  }

  function loadNextQuestion(refillTimer = true) {
    if (state.phase !== "playing") return;

    state.pendingNextQuestion = false;
    state.questionLocked = false;
    state.questionNumber += 1;
    state.lastWarningSecond = null;

    const q = generateQuestion(state.operation, state.difficulty, state.level);
    state.currentQuestion = q;

    // Set question timer
    const newLimit = getQuestionTimeLimit(state.difficulty, state.level);
    state.questionTimeLimit = newLimit;
    if (refillTimer) {
      state.timeRemaining = newLimit;
    } else {
      state.timeRemaining = Math.min(state.timeRemaining, newLimit);
    }

    // Update question UI
    dom.questionArena.classList.remove("flash-correct", "flash-wrong", "shake");
    dom.questionCounter.textContent = `Question #${state.questionNumber}`;
    dom.questionOpTag.textContent = q.opLabel;

    dom.questionDisplay.textContent = q.text;
    dom.questionDisplay.classList.remove("pop-in");
    void dom.questionDisplay.offsetWidth;
    dom.questionDisplay.classList.add("pop-in");

    dom.answerBtns.forEach((btn, idx) => {
      const val = q.choices[idx];
      btn.disabled = false;
      btn.dataset.value = String(val);
      btn.className = "answer-btn";
      btn.querySelector(".answer-text").textContent = String(val);
    });

    updateHUD();
    updateTimerUI();
    startTimerLoop();
  }

  function handleAnswerClick(btnIndex) {
    // Prevent clicking multiple answers for the same question or outside active play
    if (state.phase !== "playing" || state.questionLocked || !state.currentQuestion) {
      return;
    }

    const clickedBtn = dom.answerBtns[btnIndex];
    if (!clickedBtn || clickedBtn.disabled) return;

    // Immediately lock input and pause timer during feedback beat
    state.questionLocked = true;
    stopTimerLoop();

    dom.answerBtns.forEach((b) => {
      b.disabled = true;
    });

    const selectedValue = Number(clickedBtn.dataset.value);
    const correctAnswer = state.currentQuestion.answer;
    const isCorrect = selectedValue === correctAnswer;

    if (isCorrect) {
      processCorrectAnswer(clickedBtn);
    } else {
      processWrongAnswer(clickedBtn, correctAnswer);
    }
  }

  function processCorrectAnswer(clickedBtn) {
    const cfg = DIFFICULTIES[state.difficulty];
    state.correctCount += 1;
    state.combo += 1;
    if (state.combo > state.highestCombo) {
      state.highestCombo = state.combo;
    }

    saveData.totalCorrect += 1;
    if (state.highestCombo > saveData.bestCombo) {
      saveData.bestCombo = state.highestCombo;
    }

    const multiplier = getComboMultiplier(state.combo);
    const speedRatio = state.questionTimeLimit > 0 ? state.timeRemaining / state.questionTimeLimit : 0;
    const isFast = speedRatio >= 0.62;
    const speedBonus = isFast ? Math.max(3, Math.round(cfg.maxSpeedBonus * speedRatio)) : 0;
    const gainedPoints = Math.round((cfg.basePoints + speedBonus) * multiplier);

    state.score += gainedPoints;

    // Update per-difficulty best score live
    if (state.score > saveData.bestScores[state.difficulty]) {
      saveData.bestScores[state.difficulty] = state.score;
      state.newBestAchieved = true;
    }

    // Visual & Audio feedback
    clickedBtn.classList.add("correct");
    dom.answerBtns.forEach((b) => {
      if (b !== clickedBtn) b.classList.add("dimmed");
    });
    dom.questionArena.classList.add("flash-correct");
    triggerMetricPop(dom.hudScore);
    if (state.combo >= 3) {
      triggerMetricPop(dom.hudCombo);
    }

    const fbText = isFast ? `+${gainedPoints} pts \u26a1 FAST!` : `+${gainedPoints} pts`;
    showFloatingFeedback(fbText, isFast ? "show-fast" : "show-good");
    sound.correct(state.combo, isFast);

    // Check level progression & achievements
    checkLevelProgression();
    persistSaveData();
    checkAchievements();
    updateHUD();
    syncTopBarAndStartScreen();

    // Schedule next question with fresh timer
    state.pendingNextQuestion = true;
    state.pendingRefillTimer = true;
    state.nextQuestionTimeout = window.setTimeout(() => {
      state.nextQuestionTimeout = null;
      if (state.phase === "playing") {
        loadNextQuestion(true);
      }
    }, 380);
  }

  function processWrongAnswer(clickedBtn, correctAnswer) {
    const cfg = DIFFICULTIES[state.difficulty];
    state.wrongCount += 1;
    state.combo = 0;

    // Reduce remaining time
    const penalty = cfg.wrongPenalty;
    state.timeRemaining = Math.max(0, state.timeRemaining - penalty);
    updateTimerUI();
    showPenaltyPop(penalty);

    // Highlight clicked wrong button and reveal correct answer
    clickedBtn.classList.add("wrong");
    dom.answerBtns.forEach((b) => {
      if (Number(b.dataset.value) === correctAnswer) {
        b.classList.add("correct");
      } else if (b !== clickedBtn) {
        b.classList.add("dimmed");
      }
    });

    dom.questionArena.classList.add("flash-wrong", "shake");
    showFloatingFeedback(`Wrong! -${penalty.toFixed(1)}s`, "show-bad");
    sound.wrong();
    updateHUD();

    // If penalty pushed timer to zero, end game after brief reveal
    if (state.timeRemaining <= 0) {
      state.nextQuestionTimeout = window.setTimeout(() => {
        state.nextQuestionTimeout = null;
        if (state.phase === "playing") {
          endGame("TIME'S UP");
        }
      }, 480);
      return;
    }

    // Advance to next question keeping the penalized remaining time
    state.pendingNextQuestion = true;
    state.pendingRefillTimer = false;
    state.nextQuestionTimeout = window.setTimeout(() => {
      state.nextQuestionTimeout = null;
      if (state.phase === "playing") {
        loadNextQuestion(false);
      }
    }, 560);
  }

  function checkLevelProgression() {
    const effective = getEffectiveProgressScore();
    let leveledUp = false;

    while (state.level < 20 && effective >= LEVELS[state.level - 1].completeScore) {
      if (state.level > saveData.highestCompletedLevel) {
        saveData.highestCompletedLevel = state.level;
      }
      state.level += 1;
      if (state.level > saveData.highestUnlockedLevel) {
        saveData.highestUnlockedLevel = state.level;
      }
      leveledUp = true;
    }

    if (leveledUp) {
      sound.levelUp();
      fx.burst(46);
      showLevelUpBanner(`LEVEL ${state.level} UNLOCKED!`);
    }

    if (
      state.level === 20 &&
      !state.level20CompletedThisRun &&
      effective >= LEVELS[19].completeScore
    ) {
      state.level20CompletedThisRun = true;
      saveData.highestCompletedLevel = 20;
      saveData.highestUnlockedLevel = 20;
      sound.levelUp();
      fx.burst(75);
      showLevelUpBanner("LEVEL 20 MASTERED!");
    }
  }

  /* ==================== PAUSE / RESUME / END / MENU ==================== */
  function pauseGame(silent = false) {
    if (state.phase !== "playing") return;
    state.phase = "paused";
    stopTimerLoop();

    if (state.nextQuestionTimeout !== null) {
      window.clearTimeout(state.nextQuestionTimeout);
      state.nextQuestionTimeout = null;
    }

    if (!silent) sound.click();
    dom.pauseOverlay.classList.remove("hidden");
  }

  function resumeGame() {
    if (state.phase !== "paused") return;
    sound.click();
    closeAllModals();
    dom.pauseOverlay.classList.add("hidden");
    state.phase = "playing";

    if (state.pendingNextQuestion) {
      loadNextQuestion(state.pendingRefillTimer);
    } else if (!state.questionLocked) {
      startTimerLoop();
    } else {
      loadNextQuestion(true);
    }
  }

  function endGame(reasonText = "TIME'S UP") {
    if (state.phase === "gameover") return;
    clearAllPendingTimers();
    state.phase = "gameover";
    state.questionLocked = true;

    dom.pauseOverlay.classList.add("hidden");
    dom.countdownOverlay.classList.add("hidden");

    // Persist final best score
    if (state.score > saveData.bestScores[state.difficulty]) {
      saveData.bestScores[state.difficulty] = state.score;
      state.newBestAchieved = true;
    }
    persistSaveData();
    syncTopBarAndStartScreen();

    // Populate Game Over screen
    dom.gameoverReason.textContent = reasonText;
    const totalAnswered = state.correctCount + state.wrongCount;
    const accuracy = totalAnswered > 0 ? Math.round((state.correctCount / totalAnswered) * 100) : 0;
    dom.gameoverSubtitle.textContent =
      totalAnswered > 0
        ? `Accuracy: ${accuracy}% across ${totalAnswered} answered questions.`
        : "Time ran out before an answer was locked in. Give it another shot!";

    dom.newBestBanner.classList.toggle("hidden", !state.newBestAchieved || state.score === 0);

    dom.goScore.textContent = state.score.toLocaleString();
    dom.goBestLabel.textContent = `Best (${DIFFICULTIES[state.difficulty].label})`;
    dom.goBest.textContent = saveData.bestScores[state.difficulty].toLocaleString();
    dom.goLevel.textContent = `${state.level} / 20`;
    dom.goMaxCombo.textContent = String(state.highestCombo);
    dom.goCorrect.textContent = String(state.correctCount);
    dom.goWrong.textContent = String(state.wrongCount);

    if (state.sessionAchievements.length > 0) {
      dom.goAwardsSection.classList.remove("hidden");
      dom.goAwardsList.innerHTML = state.sessionAchievements
        .map((a) => `<span class="go-award-chip">${a.icon} ${a.title}</span>`)
        .join("");
    } else {
      dom.goAwardsSection.classList.add("hidden");
      dom.goAwardsList.innerHTML = "";
    }

    showScreen("gameover");
    sound.gameOver();
    if (state.newBestAchieved && state.score > 0) {
      fx.burst(55);
    }
  }

  function returnToMenu() {
    clearAllPendingTimers();
    closeAllModals();
    dom.pauseOverlay.classList.add("hidden");
    dom.countdownOverlay.classList.add("hidden");
    state.phase = "menu";
    state.questionLocked = true;
    syncTopBarAndStartScreen();
    showScreen("start");
  }

  /* ==================== EVENT LISTENERS ==================== */
  function bindEvents() {
    // Top bar
    dom.brandHomeBtn.addEventListener("click", () => {
      sound.click();
      returnToMenu();
    });

    dom.openLevelsBtn.addEventListener("click", openLevelsModal);
    dom.changeLevelBtn.addEventListener("click", openLevelsModal);
    dom.openAchievementsBtn.addEventListener("click", openAchievementsModal);

    dom.closeLevelsBtn.addEventListener("click", () => {
      sound.click();
      dom.levelsModal.classList.add("hidden");
    });

    dom.closeAchievementsBtn.addEventListener("click", () => {
      sound.click();
      dom.achievementsModal.classList.add("hidden");
    });

    // Click backdrop to close modals
    dom.levelsModal.addEventListener("click", (e) => {
      if (e.target === dom.levelsModal) dom.levelsModal.classList.add("hidden");
    });
    dom.achievementsModal.addEventListener("click", (e) => {
      if (e.target === dom.achievementsModal) dom.achievementsModal.classList.add("hidden");
    });

    // Mute toggle
    dom.muteToggleBtn.addEventListener("click", () => {
      sound.setMuted(!sound.muted);
      syncTopBarAndStartScreen();
      if (!sound.muted) sound.click();
    });

    // Difficulty selector
    dom.diffCards.forEach((btn) => {
      btn.addEventListener("click", () => {
        const diff = btn.dataset.difficulty;
        if (!DIFFICULTIES[diff]) return;
        sound.click();
        state.difficulty = diff;
        saveData.settings.difficulty = diff;
        persistSaveData();
        syncTopBarAndStartScreen();
      });
    });

    // Operation selector
    dom.opCards.forEach((btn) => {
      btn.addEventListener("click", () => {
        const op = btn.dataset.operation;
        if (!OPERATIONS[op]) return;
        sound.click();
        state.operation = op;
        saveData.settings.operation = op;
        persistSaveData();
        syncTopBarAndStartScreen();
      });
    });

    // Start / Gameplay / Pause / Game Over buttons
    dom.startGameBtn.addEventListener("click", () => {
      sound.click();
      startNewRun();
    });

    dom.answerBtns.forEach((btn, idx) => {
      btn.addEventListener("click", () => handleAnswerClick(idx));
    });

    dom.pauseBtn.addEventListener("click", () => pauseGame(false));
    dom.resumeBtn.addEventListener("click", resumeGame);

    dom.restartBtn.addEventListener("click", () => {
      sound.click();
      startNewRun();
    });

    dom.pauseRestartBtn.addEventListener("click", () => {
      sound.click();
      startNewRun();
    });

    dom.pauseMenuBtn.addEventListener("click", () => {
      sound.click();
      returnToMenu();
    });

    dom.playAgainBtn.addEventListener("click", () => {
      sound.click();
      startNewRun();
    });

    dom.backToMenuBtn.addEventListener("click", () => {
      sound.click();
      returnToMenu();
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();

      if (key === "m") {
        sound.setMuted(!sound.muted);
        syncTopBarAndStartScreen();
        if (!sound.muted) sound.click();
        return;
      }

      if (key === "escape") {
        if (!dom.levelsModal.classList.contains("hidden") || !dom.achievementsModal.classList.contains("hidden")) {
          closeAllModals();
          return;
        }
        if (state.phase === "playing") {
          pauseGame(false);
        } else if (state.phase === "paused") {
          resumeGame();
        }
        return;
      }

      if (key === "p") {
        if (state.phase === "playing") {
          pauseGame(false);
        } else if (state.phase === "paused") {
          resumeGame();
        }
        return;
      }

      if (state.phase === "playing" && !state.questionLocked) {
        if (key === "1" || key === "2" || key === "3" || key === "4") {
          handleAnswerClick(Number(key) - 1);
        }
      }
    });

    // Auto-pause if browser tab loses visibility during active gameplay
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && state.phase === "playing") {
        pauseGame(true);
      }
    });
  }

  /* ==================== BOOTSTRAP ==================== */
  function init() {
    bindEvents();
    syncTopBarAndStartScreen();
    showScreen("start");
  }

  init();
})();
