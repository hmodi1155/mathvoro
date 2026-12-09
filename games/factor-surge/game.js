(() => {
  'use strict';

  const STORAGE_KEY = 'mv_factor_surge_v1';
  const RING_CIRCUMFERENCE = 2 * Math.PI * 66;

  const STAGES = [
    { id: 1, name: 'Warm-Up Ignition', goal: 8, time: 45, tier: 1, types: ['pair', 'forge'] },
    { id: 2, name: 'Prime Sparks', goal: 9, time: 48, tier: 1, types: ['pair', 'factor', 'forge'] },
    { id: 3, name: 'Flux Balance', goal: 10, time: 50, tier: 1, types: ['pair', 'compare', 'forge'] },
    { id: 4, name: 'Overdrive Gate', goal: 10, time: 52, tier: 2, types: ['pair', 'forge', 'chain'] },
    { id: 5, name: 'Thermal Matrix', goal: 11, time: 54, tier: 2, types: ['pair', 'factor', 'compare'] },
    { id: 6, name: 'Cascade Relay', goal: 12, time: 55, tier: 2, types: ['forge', 'factor', 'chain'] },
    { id: 7, name: 'Plasma Turbine', goal: 12, time: 56, tier: 2, types: ['pair', 'forge', 'factor', 'compare', 'chain'] },
    { id: 8, name: 'High Harmonic', goal: 13, time: 58, tier: 3, types: ['pair', 'forge', 'compare', 'chain'] },
    { id: 9, name: 'Factor Reactor', goal: 14, time: 60, tier: 3, types: ['factor', 'forge', 'chain'] },
    { id: 10, name: 'Voltage Surge', goal: 14, time: 60, tier: 3, types: ['pair', 'factor', 'compare', 'chain'] },
    { id: 11, name: 'Critical Core', goal: 15, time: 62, tier: 3, types: ['pair', 'forge', 'factor', 'compare', 'chain'] },
    { id: 12, name: 'Solar Singularity', goal: 16, time: 65, tier: 4, types: ['pair', 'forge', 'factor', 'compare', 'chain'] }
  ];

  const TYPE_LABELS = {
    pair: 'Target Pair',
    forge: 'Equation Forge',
    factor: 'Prime / Factor',
    compare: 'Quick Compare',
    chain: 'Chain Overdrive'
  };

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function isPrime(n) {
    if (n < 2) return false;
    for (let i = 2; i * i <= n; i++) {
      if (n % i === 0) return false;
    }
    return true;
  }

  // --- Challenge Generators ---
  function genPair(tier) {
    const useProduct = tier >= 2 && Math.random() < 0.45;
    if (!useProduct) {
      const maxVal = tier === 1 ? 16 : tier === 2 ? 28 : 45;
      const a = randInt(2, Math.floor(maxVal * 0.6));
      const b = randInt(3, Math.floor(maxVal * 0.6));
      const target = a + b;
      const pool = new Set([a, b]);
      let guard = 0;
      while (pool.size < 9 && guard < 120) {
        guard += 1;
        const candidate = randInt(1, Math.max(12, target + 4));
        if (candidate !== a && candidate !== b) pool.add(candidate);
      }
      while (pool.size < 9) pool.add(pool.size + maxVal + 1);
      return {
        type: 'pair',
        mode: 'sum',
        target,
        prompt: `Tap 2 numbers that SUM to ${target}`,
        grid: shuffle(Array.from(pool))
      };
    } else {
      const a = randInt(2, tier === 2 ? 9 : 12);
      const b = randInt(2, tier === 2 ? 9 : 12);
      const target = a * b;
      const pool = new Set([a, b]);
      let guard = 0;
      while (pool.size < 9 && guard < 120) {
        guard += 1;
        const candidate = randInt(2, 16);
        if (candidate !== a && candidate !== b) pool.add(candidate);
      }
      while (pool.size < 9) pool.add(pool.size + 20);
      return {
        type: 'pair',
        mode: 'product',
        target,
        prompt: `Tap 2 numbers whose PRODUCT is ${target}`,
        grid: shuffle(Array.from(pool))
      };
    }
  }

  function genForge(tier) {
    const maxN = tier === 1 ? 12 : tier === 2 ? 18 : 26;
    const ops = ['+', '−', '×', '÷'];
    const op = ops[randInt(0, ops.length - 1)];
    let a, b, res;
    if (op === '+') {
      a = randInt(3, maxN); b = randInt(3, maxN); res = a + b;
    } else if (op === '−') {
      b = randInt(3, maxN); res = randInt(2, maxN); a = b + res;
    } else if (op === '×') {
      a = randInt(2, tier === 1 ? 9 : 12); b = randInt(2, tier === 1 ? 9 : 12); res = a * b;
    } else {
      b = randInt(2, tier === 1 ? 9 : 12); res = randInt(2, tier === 1 ? 9 : 12); a = b * res;
    }

    const askOperator = Math.random() < 0.55;
    if (askOperator) {
      // Ensure unique operator result (e.g. avoid 2 [?] 2 = 4 where + and * both work, or 4 [?] 2 = 2)
      const validOps = ops.filter((o) => {
        if (o === '+') return a + b === res;
        if (o === '−') return a - b === res;
        if (o === '×') return a * b === res;
        if (o === '÷') return b !== 0 && a / b === res;
        return false;
      });
      if (validOps.length === 1) {
        return {
          type: 'forge',
          prompt: `${a} [ ? ] ${b} = ${res}`,
          sub: 'Select the missing operator',
          options: ops,
          answer: op
        };
      }
    }

    const distractors = new Set([b]);
    while (distractors.size < 4) {
      const offset = randInt(-4, 4);
      const val = b + offset;
      if (val > 0 && val !== b) distractors.add(val);
    }
    return {
      type: 'forge',
      prompt: `${a} ${op} [ ? ] = ${res}`,
      sub: 'Select the missing number',
      options: shuffle(Array.from(distractors)).map(String),
      answer: String(b)
    };
  }

  function genFactor(tier) {
    const askPrime = Math.random() < 0.5;
    if (askPrime) {
      const primes = tier === 1 ? [3, 5, 7, 11, 13, 17, 19] : [11, 13, 17, 19, 23, 29, 31, 37, 41, 43];
      const ans = primes[randInt(0, primes.length - 1)];
      const comps = new Set();
      let guard = 0;
      while (comps.size < 3 && guard < 120) {
        guard += 1;
        const c = randInt(4, tier === 1 ? 25 : 49);
        if (!isPrime(c)) comps.add(c);
      }
      return {
        type: 'factor',
        prompt: 'Tap the PRIME number',
        sub: 'Divisible only by 1 and itself',
        options: shuffle([ans, ...Array.from(comps)]).map(String),
        answer: String(ans)
      };
    } else {
      const bases = tier === 1 ? [12, 18, 20, 24, 28, 30] : [36, 42, 48, 54, 56, 60, 72, 84];
      const base = bases[randInt(0, bases.length - 1)];
      const divs = [];
      const nonDivs = [];
      for (let d = 2; d <= Math.min(15, base - 1); d++) {
        if (base % d === 0) divs.push(d);
        else nonDivs.push(d);
      }
      const ans = divs[randInt(0, divs.length - 1)];
      const wrong = shuffle(nonDivs).slice(0, 3);
      return {
        type: 'factor',
        prompt: `Tap a FACTOR of ${base}`,
        sub: `Divides ${base} evenly (above 1)`,
        options: shuffle([ans, ...wrong]).map(String),
        answer: String(ans)
      };
    }
  }

  function makeExpr(tier) {
    const mode = randInt(0, 2);
    const maxA = tier === 1 ? 15 : tier === 2 ? 25 : 40;
    if (mode === 0) {
      const a = randInt(4, maxA); const b = randInt(3, maxA);
      return { text: `${a} + ${b}`, val: a + b };
    }
    if (mode === 1) {
      const a = randInt(12, maxA + 20); const b = randInt(3, a - 1);
      return { text: `${a} − ${b}`, val: a - b };
    }
    const a = randInt(3, tier === 1 ? 8 : 12); const b = randInt(2, tier === 1 ? 8 : 11);
    return { text: `${a} × ${b}`, val: a * b };
  }

  function genCompare(tier) {
    const left = makeExpr(tier);
    let right = makeExpr(tier);
    // Occasionally craft an exact equality so EQUAL is genuinely meaningful
    if (Math.random() < 0.24) {
      const k = randInt(2, 9);
      if (left.val > k + 2) {
        right = { text: `${left.val - k} + ${k}`, val: left.val };
      }
    }
    const answer = left.val > right.val ? 'LEFT' : left.val < right.val ? 'RIGHT' : 'EQUAL';
    return {
      type: 'compare',
      left,
      right,
      answer
    };
  }

  function genChain(tier) {
    let cur = randInt(4, tier <= 2 ? 14 : 24);
    const start = cur;
    const steps = [];

    const add1 = randInt(3, 12);
    cur += add1;
    steps.push(`+ ${add1}`);

    if (Math.random() < 0.5) {
      const mult = randInt(2, tier <= 2 ? 4 : 6);
      cur *= mult;
      steps.push(`× ${mult}`);
    } else {
      const sub = randInt(2, Math.min(9, cur - 1));
      cur -= sub;
      steps.push(`− ${sub}`);
    }

    const finalAdd = randInt(2, 10);
    if (cur % 2 === 0 && tier >= 2 && Math.random() < 0.5) {
      cur = cur / 2;
      steps.push('÷ 2');
    } else {
      cur += finalAdd;
      steps.push(`+ ${finalAdd}`);
    }

    const opts = new Set([cur]);
    while (opts.size < 4) {
      const d = cur + randInt(-6, 6);
      if (d >= 0 && d !== cur) opts.add(d);
    }

    return {
      type: 'chain',
      start,
      steps,
      options: shuffle(Array.from(opts)).map(String),
      answer: String(cur)
    };
  }

  function generateChallenge(types, tier) {
    const t = types[randInt(0, types.length - 1)];
    if (t === 'pair') return genPair(tier);
    if (t === 'forge') return genForge(tier);
    if (t === 'factor') return genFactor(tier);
    if (t === 'compare') return genCompare(tier);
    return genChain(tier);
  }

  // --- Audio ---
  let audioCtx = null;
  function tone(freq, dur = 0.08, type = 'sine', vol = 0.08, delay = 0) {
    if (state.muted) return;
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function sfxCorrect(streak) {
    const base = 440 + Math.min(streak, 10) * 38;
    tone(base, 0.08, 'triangle', 0.09, 0);
    tone(base * 1.25, 0.1, 'triangle', 0.08, 0.05);
  }
  function sfxWrong() {
    tone(185, 0.18, 'sawtooth', 0.08, 0);
  }
  function sfxWin() {
    tone(523.25, 0.12, 'triangle', 0.1, 0);
    tone(659.25, 0.12, 'triangle', 0.1, 0.09);
    tone(783.99, 0.14, 'triangle', 0.1, 0.18);
    tone(1046.5, 0.28, 'sine', 0.12, 0.28);
  }

  // --- Persistence ---
  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        return {
          unlockedStage: Math.max(1, Number(d.unlockedStage) || 1),
          stageStars: d.stageStars && typeof d.stageStars === 'object' ? d.stageStars : {},
          bestCampaign: Number(d.bestCampaign) || 0,
          bestEndless: Number(d.bestEndless) || 0,
          muted: Boolean(d.muted)
        };
      }
    } catch (_) {}
    return { unlockedStage: 1, stageStars: {}, bestCampaign: 0, bestEndless: 0, muted: false };
  }

  function writeSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        unlockedStage: state.unlockedStage,
        stageStars: state.stageStars,
        bestCampaign: state.bestCampaign,
        bestEndless: state.bestEndless,
        muted: state.muted
      }));
    } catch (_) {}
  }

  const saved = loadSave();
  const state = {
    unlockedStage: saved.unlockedStage,
    stageStars: saved.stageStars,
    bestCampaign: saved.bestCampaign,
    bestEndless: saved.bestEndless,
    muted: saved.muted,
    mode: 'campaign', // 'campaign' | 'endless'
    stageIdx: 0,
    running: false,
    paused: false,
    ended: false,
    score: 0,
    streak: 0,
    bestStreak: 0,
    correct: 0,
    attempts: 0,
    timeLeft: 45,
    maxTime: 45,
    currentChallenge: null,
    pairSelectedIdx: [],
    challengeStartMs: 0,
    totalReactMs: 0
  };

  // --- DOM ---
  const el = {
    hudScore: document.getElementById('hud-score'),
    hudStreak: document.getElementById('hud-streak'),
    hudAccuracy: document.getElementById('hud-accuracy'),
    hudBest: document.getElementById('hud-best'),
    hudStagesPill: document.getElementById('hud-stages-pill'),
    modeTag: document.getElementById('mode-tag'),
    timerDisplay: document.getElementById('timer-display'),
    ringProgress: document.getElementById('ring-progress'),
    multDisplay: document.getElementById('mult-display'),
    goalLabel: document.getElementById('goal-label'),
    goalCount: document.getElementById('goal-count'),
    goalBarFill: document.getElementById('goal-bar-fill'),
    activeModules: document.getElementById('active-modules'),
    typeBadge: document.getElementById('challenge-type-badge'),
    feedbackPill: document.getElementById('feedback-pill'),
    mount: document.getElementById('challenge-mount'),
    btnStages: document.getElementById('btn-stages'),
    btnHowto: document.getElementById('btn-howto'),
    btnMute: document.getElementById('btn-mute'),
    btnPause: document.getElementById('btn-pause'),
    btnRestart: document.getElementById('btn-restart'),
    overlayStart: document.getElementById('overlay-start'),
    overlayPause: document.getElementById('overlay-pause'),
    overlayResult: document.getElementById('overlay-result'),
    startRecordLine: document.getElementById('start-record-line'),
    btnPlayCampaign: document.getElementById('btn-play-campaign'),
    btnPlayEndless: document.getElementById('btn-play-endless'),
    btnStartHowto: document.getElementById('btn-start-howto'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseRestart: document.getElementById('btn-pause-restart'),
    btnPauseMenu: document.getElementById('btn-pause-menu'),
    resultEyebrow: document.getElementById('result-eyebrow'),
    resultTitle: document.getElementById('result-title'),
    resultStars: document.getElementById('result-stars'),
    resultCopy: document.getElementById('result-copy'),
    resScore: document.getElementById('res-score'),
    resAcc: document.getElementById('res-acc'),
    resStreak: document.getElementById('res-streak'),
    resSpeed: document.getElementById('res-speed'),
    btnResultPrimary: document.getElementById('btn-result-primary'),
    btnResultReplay: document.getElementById('btn-result-replay'),
    btnResultMenu: document.getElementById('btn-result-menu'),
    modalStages: document.getElementById('modal-stages'),
    stagesGrid: document.getElementById('stages-grid'),
    modalHowto: document.getElementById('modal-howto')
  };

  function getMultiplier() {
    return Math.min(5, 1 + Math.floor(state.streak / 3));
  }

  function getAccuracy() {
    if (state.attempts === 0) return 100;
    return Math.round((state.correct / state.attempts) * 100);
  }

  function updateHud() {
    el.hudScore.textContent = String(state.score);
    el.hudStreak.textContent = String(state.streak);
    el.hudAccuracy.textContent = `${getAccuracy()}%`;
    const activeBest = state.mode === 'endless' ? state.bestEndless : state.bestCampaign;
    el.hudBest.textContent = String(activeBest);

    const clearedCount = Object.keys(state.stageStars).length;
    el.hudStagesPill.textContent = `${clearedCount}/${STAGES.length}`;
    el.startRecordLine.textContent = `Campaign: ${clearedCount}/${STAGES.length} cleared · Endless Best: ${state.bestEndless}`;

    const mult = getMultiplier();
    el.multDisplay.textContent = state.streak >= 10 ? `×${mult} SURGE FEVER` : `×${mult} COMBO`;
    el.multDisplay.classList.toggle('is-fever', state.streak >= 10);

    el.btnMute.textContent = state.muted ? 'Sound: Off' : 'Sound: On';
    el.btnMute.setAttribute('aria-pressed', String(state.muted));

    // Timer & Ring
    el.timerDisplay.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}s`;
    const ratio = Math.max(0, Math.min(1, state.timeLeft / state.maxTime));
    el.ringProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - ratio));
    el.ringProgress.classList.toggle('is-danger', state.timeLeft <= 10);

    // Goal Progress
    if (state.mode === 'campaign') {
      const stage = STAGES[state.stageIdx];
      el.modeTag.textContent = `STAGE ${stage.id}`;
      el.goalLabel.textContent = stage.name;
      el.goalCount.textContent = `${state.correct} / ${stage.goal}`;
      el.goalBarFill.style.width = `${Math.min(100, (state.correct / stage.goal) * 100)}%`;
    } else {
      el.modeTag.textContent = 'ENDLESS';
      el.goalLabel.textContent = 'Endless Surge Clears';
      el.goalCount.textContent = String(state.correct);
      el.goalBarFill.style.width = `${Math.min(100, (state.streak / 15) * 100)}%`;
    }
  }

  function setFeedback(text, kind = '') {
    el.feedbackPill.textContent = text;
    el.feedbackPill.className = 'fs-feedback-pill' + (kind ? ` is-${kind}` : '');
  }

  function nextChallenge() {
    state.pairSelectedIdx = [];
    let types, tier;
    if (state.mode === 'campaign') {
      const st = STAGES[state.stageIdx];
      types = st.types;
      tier = st.tier;
    } else {
      types = ['pair', 'forge', 'factor', 'compare', 'chain'];
      tier = state.correct < 6 ? 1 : state.correct < 15 ? 2 : state.correct < 26 ? 3 : 4;
    }

    el.activeModules.innerHTML = types.map((t) => `<span class="fs-mod-chip">${TYPE_LABELS[t]}</span>`).join('');
    state.currentChallenge = generateChallenge(types, tier);
    state.challengeStartMs = performance.now();
    renderChallenge(state.currentChallenge);
  }

  function renderChallenge(ch) {
    el.typeBadge.textContent = TYPE_LABELS[ch.type].toUpperCase();
    el.mount.innerHTML = '';

    if (ch.type === 'pair') {
      const box = document.createElement('div');
      box.className = 'fs-prompt-box';
      box.innerHTML = `<p class="fs-prompt-sub">${ch.mode === 'sum' ? 'Addition Target' : 'Multiplication Target'}</p><p class="fs-prompt-main">${ch.prompt}</p>`;
      el.mount.appendChild(box);

      const grid = document.createElement('div');
      grid.className = 'fs-pair-grid';
      ch.grid.forEach((val, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fs-node-btn';
        btn.dataset.choiceIdx = String(idx);
        btn.innerHTML = `<span class="fs-key-hint">${idx + 1}</span>${val}`;
        btn.addEventListener('click', () => handlePairClick(idx, btn));
        grid.appendChild(btn);
      });
      el.mount.appendChild(grid);
    } else if (ch.type === 'forge' || ch.type === 'factor') {
      const box = document.createElement('div');
      box.className = 'fs-prompt-box';
      box.innerHTML = `<p class="fs-prompt-sub">${ch.sub}</p><p class="fs-prompt-main">${ch.prompt}</p>`;
      el.mount.appendChild(box);

      const grid = document.createElement('div');
      grid.className = 'fs-choice-grid';
      ch.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fs-node-btn';
        btn.dataset.choiceIdx = String(idx);
        btn.innerHTML = `<span class="fs-key-hint">${idx + 1}</span>${opt}`;
        btn.addEventListener('click', () => handleAnswer(opt === ch.answer));
        grid.appendChild(btn);
      });
      el.mount.appendChild(grid);
    } else if (ch.type === 'compare') {
      const stage = document.createElement('div');
      stage.className = 'fs-compare-stage';
      stage.innerHTML = `
        <div class="fs-compare-expr">${ch.left.text}</div>
        <div class="fs-compare-vs">VS</div>
        <div class="fs-compare-expr">${ch.right.text}</div>
      `;
      el.mount.appendChild(stage);

      const opts = [
        { key: 'LEFT', label: 'LEFT >' },
        { key: 'EQUAL', label: 'EQUAL =' },
        { key: 'RIGHT', label: '< RIGHT' }
      ];
      const grid = document.createElement('div');
      grid.className = 'fs-compare-grid';
      opts.forEach((o, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fs-node-btn';
        btn.style.fontSize = '16px';
        btn.dataset.choiceIdx = String(idx);
        btn.innerHTML = `<span class="fs-key-hint">${idx + 1}</span>${o.label}`;
        btn.addEventListener('click', () => handleAnswer(o.key === ch.answer));
        grid.appendChild(btn);
      });
      el.mount.appendChild(grid);
    } else if (ch.type === 'chain') {
      const box = document.createElement('div');
      box.className = 'fs-prompt-box';
      box.innerHTML = `
        <p class="fs-prompt-sub">Follow Sequence Left to Right</p>
        <p class="fs-prompt-main">Start: ${ch.start}</p>
        <div class="fs-chain-steps">${ch.steps.map((s) => `<span class="fs-chain-pill">${s}</span>`).join('')}<span class="fs-chain-pill">= ?</span></div>
      `;
      el.mount.appendChild(box);

      const grid = document.createElement('div');
      grid.className = 'fs-choice-grid';
      ch.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fs-node-btn';
        btn.dataset.choiceIdx = String(idx);
        btn.innerHTML = `<span class="fs-key-hint">${idx + 1}</span>${opt}`;
        btn.addEventListener('click', () => handleAnswer(opt === ch.answer));
        grid.appendChild(btn);
      });
      el.mount.appendChild(grid);
    }
  }

  function handlePairClick(idx, btnEl) {
    if (!state.running || state.paused || state.ended) return;
    const pos = state.pairSelectedIdx.indexOf(idx);
    if (pos !== -1) {
      state.pairSelectedIdx.splice(pos, 1);
      btnEl.classList.remove('is-selected');
      return;
    }
    state.pairSelectedIdx.push(idx);
    btnEl.classList.add('is-selected');

    if (state.pairSelectedIdx.length === 2) {
      const ch = state.currentChallenge;
      const a = ch.grid[state.pairSelectedIdx[0]];
      const b = ch.grid[state.pairSelectedIdx[1]];
      const ok = ch.mode === 'sum' ? a + b === ch.target : a * b === ch.target;
      handleAnswer(ok);
    }
  }

  function handleAnswer(isCorrect) {
    if (!state.running || state.paused || state.ended) return;
    state.attempts += 1;
    const elapsedMs = performance.now() - state.challengeStartMs;

    if (isCorrect) {
      state.correct += 1;
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      state.totalReactMs += elapsedMs;

      const speedBonus = elapsedMs < 2000 ? 60 : elapsedMs < 3500 ? 30 : 10;
      const gained = (100 + speedBonus) * getMultiplier();
      state.score += gained;

      if (state.mode === 'endless') {
        const timeGain = Math.max(1.1, 2.4 - Math.floor(state.correct / 8) * 0.25);
        state.timeLeft = Math.min(state.maxTime, state.timeLeft + timeGain);
        setFeedback(`+${gained} pts (+${timeGain.toFixed(1)}s)`, 'good');
      } else {
        setFeedback(`+${gained} pts · Streak ${state.streak}!`, 'good');
      }

      sfxCorrect(state.streak);
      updateHud();

      if (state.mode === 'campaign' && state.correct >= STAGES[state.stageIdx].goal) {
        finishSession(true);
        return;
      }
      nextChallenge();
    } else {
      state.streak = 0;
      state.timeLeft = Math.max(0, state.timeLeft - 3.0);
      setFeedback('Wrong! -3.0s stability', 'bad');
      sfxWrong();
      updateHud();

      if (state.timeLeft <= 0) {
        finishSession(false);
        return;
      }
      nextChallenge();
    }
  }

  function finishSession(won) {
    state.running = false;
    state.ended = true;

    const acc = getAccuracy();
    const avgSec = state.correct > 0 ? (state.totalReactMs / state.correct / 1000).toFixed(2) : '0.00';

    if (state.mode === 'campaign') {
      const stage = STAGES[state.stageIdx];
      if (won) {
        const timeBonus = Math.round(state.timeLeft * 20);
        state.score += timeBonus;
        const stars = acc >= 90 && state.timeLeft >= 10 ? 3 : acc >= 75 ? 2 : 1;
        state.stageStars[String(stage.id)] = Math.max(state.stageStars[String(stage.id)] || 0, stars);
        if (stage.id >= state.unlockedStage && stage.id < STAGES.length) {
          state.unlockedStage = Math.max(state.unlockedStage, stage.id + 1);
        }
        if (state.score > state.bestCampaign) state.bestCampaign = state.score;
        writeSave();
        sfxWin();

        el.resultEyebrow.textContent = stage.id === STAGES.length ? 'ALL 12 STAGES CLEARED' : `STAGE ${stage.id} STABILIZED`;
        el.resultTitle.textContent = stage.id === STAGES.length ? 'Reactor Mastered!' : 'Stage Complete!';
        el.resultStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
        el.resultCopy.textContent = `Time bonus +${timeBonus} pts! Reactor core locked within safe harmonics.`;
        el.btnResultPrimary.textContent = stage.id === STAGES.length ? 'Play Endless Surge' : 'Next Stage →';
        el.btnResultPrimary.dataset.action = stage.id === STAGES.length ? 'endless' : 'next-stage';
      } else {
        if (state.score > state.bestCampaign) state.bestCampaign = state.score;
        writeSave();
        el.resultEyebrow.textContent = 'STABILITY DEPLETED';
        el.resultTitle.textContent = 'Core Meltdown!';
        el.resultStars.textContent = '☆☆☆';
        el.resultCopy.textContent = `You cleared ${state.correct} of ${stage.goal} challenges before stability hit zero.`;
        el.btnResultPrimary.textContent = 'Retry Stage';
        el.btnResultPrimary.dataset.action = 'retry';
      }
    } else {
      if (state.score > state.bestEndless) state.bestEndless = state.score;
      writeSave();
      el.resultEyebrow.textContent = 'ENDLESS SURGE COMPLETE';
      el.resultTitle.textContent = state.score >= state.bestEndless && state.score > 0 ? 'New Endless Record!' : 'Surge Complete!';
      el.resultStars.textContent = state.correct >= 25 ? '★★★' : state.correct >= 12 ? '★★☆' : '★☆☆';
      el.resultCopy.textContent = `You stabilized ${state.correct} high-speed challenges with a max streak of ${state.bestStreak}.`;
      el.btnResultPrimary.textContent = 'Play Endless Again';
      el.btnResultPrimary.dataset.action = 'retry';
    }

    el.resScore.textContent = String(state.score);
    el.resAcc.textContent = `${acc}%`;
    el.resStreak.textContent = String(state.bestStreak);
    el.resSpeed.textContent = `${avgSec}s`;

    updateHud();
    el.overlayResult.classList.remove('hidden');
  }

  function startSession(mode, stageIdx = 0) {
    state.mode = mode;
    state.stageIdx = Math.max(0, Math.min(STAGES.length - 1, stageIdx));
    state.running = true;
    state.paused = false;
    state.ended = false;
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.correct = 0;
    state.attempts = 0;
    state.totalReactMs = 0;

    if (mode === 'campaign') {
      const st = STAGES[state.stageIdx];
      state.timeLeft = st.time;
      state.maxTime = st.time;
    } else {
      state.timeLeft = 60;
      state.maxTime = 60;
    }

    el.overlayStart.classList.add('hidden');
    el.overlayPause.classList.add('hidden');
    el.overlayResult.classList.add('hidden');
    setFeedback('Stabilize the core!');
    nextChallenge();
    updateHud();
  }

  function renderStagesModal() {
    el.stagesGrid.innerHTML = '';
    STAGES.forEach((st, idx) => {
      const unlocked = st.id <= state.unlockedStage;
      const stars = state.stageStars[String(st.id)] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fs-stage-card';
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <span>STAGE ${st.id} · ${st.goal} CLEARS</span>
        <strong>${st.name}</strong>
        <div class="fs-stage-stars">${unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒 Locked'}</div>
      `;
      btn.addEventListener('click', () => {
        el.modalStages.classList.add('hidden');
        startSession('campaign', idx);
      });
      el.stagesGrid.appendChild(btn);
    });
  }

  function togglePause(force) {
    if (!state.running || state.ended) return;
    state.paused = typeof force === 'boolean' ? force : !state.paused;
    el.overlayPause.classList.toggle('hidden', !state.paused);
    if (!state.paused) state.challengeStartMs = performance.now();
  }

  function toggleMute() {
    state.muted = !state.muted;
    writeSave();
    updateHud();
  }

  // --- Wire Events ---
  el.btnPlayCampaign.addEventListener('click', () => {
    startSession('campaign', Math.min(state.unlockedStage - 1, STAGES.length - 1));
  });
  el.btnPlayEndless.addEventListener('click', () => startSession('endless', 0));
  el.btnStartHowto.addEventListener('click', () => el.modalHowto.classList.remove('hidden'));
  el.btnHowto.addEventListener('click', () => el.modalHowto.classList.remove('hidden'));
  el.btnStages.addEventListener('click', () => {
    renderStagesModal();
    el.modalStages.classList.remove('hidden');
  });
  el.btnMute.addEventListener('click', toggleMute);
  el.btnPause.addEventListener('click', () => togglePause());
  el.btnRestart.addEventListener('click', () => startSession(state.mode, state.stageIdx));

  el.btnResume.addEventListener('click', () => togglePause(false));
  el.btnPauseRestart.addEventListener('click', () => startSession(state.mode, state.stageIdx));
  el.btnPauseMenu.addEventListener('click', () => {
    state.running = false;
    state.paused = false;
    el.overlayPause.classList.add('hidden');
    el.overlayStart.classList.remove('hidden');
    updateHud();
  });

  el.btnResultPrimary.addEventListener('click', () => {
    const act = el.btnResultPrimary.dataset.action;
    if (act === 'next-stage') startSession('campaign', state.stageIdx + 1);
    else if (act === 'endless') startSession('endless', 0);
    else startSession(state.mode, state.stageIdx);
  });
  el.btnResultReplay.addEventListener('click', () => startSession(state.mode, state.stageIdx));
  el.btnResultMenu.addEventListener('click', () => {
    el.overlayResult.classList.add('hidden');
    el.overlayStart.classList.remove('hidden');
    updateHud();
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.closeModal).classList.add('hidden');
    });
  });

  document.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'm') { toggleMute(); return; }
    if (!state.running || state.ended) return;
    if (k === 'p' || e.key === 'Escape') { togglePause(); return; }
    if (k === 'r') { startSession(state.mode, state.stageIdx); return; }
    if (state.paused) return;

    const num = Number(e.key);
    if (num >= 1 && num <= 9) {
      const btn = el.mount.querySelector(`[data-choice-idx="${num - 1}"]`);
      if (btn) btn.click();
    }
  });

  // 60fps Timer Loop
  let lastTs = performance.now();
  function loop(now) {
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    if (state.running && !state.paused && !state.ended) {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        updateHud();
        finishSession(false);
      } else {
        updateHud();
      }
    }
    requestAnimationFrame(loop);
  }

  // Expose self-check helper
  window.__verifyGame = () => {
    const types = ['pair', 'forge', 'factor', 'compare', 'chain'];
    let ok = 0;
    for (let i = 0; i < 100; i++) {
      const ch = generateChallenge(types, (i % 4) + 1);
      if (ch.type === 'pair') {
        let found = false;
        for (let a = 0; a < ch.grid.length; a++) {
          for (let b = a + 1; b < ch.grid.length; b++) {
            const val = ch.mode === 'sum' ? ch.grid[a] + ch.grid[b] : ch.grid[a] * ch.grid[b];
            if (val === ch.target) found = true;
          }
        }
        if (found) ok += 1;
      } else if (ch.type === 'compare') {
        if (['LEFT', 'RIGHT', 'EQUAL'].includes(ch.answer)) ok += 1;
      } else {
        if (ch.options.includes(ch.answer)) ok += 1;
      }
    }
    return { checked: 100, valid: ok };
  };

  updateHud();
  requestAnimationFrame(loop);
})();
