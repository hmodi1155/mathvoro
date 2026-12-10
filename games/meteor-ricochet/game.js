(() => {
  'use strict';

  const LANG = (document.documentElement.lang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  const STORAGE_KEY = 'mv_meteor_ricochet_v1';

  const I18N = {
    en: {
      soundOn: 'Sound: On',
      soundOff: 'Sound: Off',
      speed1: 'Speed: 1×',
      speed2: 'Speed: 2×',
      recall: '⬇ Recall Balls',
      newRun: '↻ New Run',
      tip: 'Drag anywhere on the arena to aim your glowing bounce line, then release to fire your plasma ball chain!',
      overTitle: 'Defense Breached!',
      overCopy: 'A monolith reached the bottom line. Aim shallow bank shots along the top wall to maximize chain bounces!',
      playAgain: 'Launch New Run',
    },
    es: {
      soundOn: 'Sonido: Sí',
      soundOff: 'Sonido: No',
      speed1: 'Velocidad: 1×',
      speed2: 'Velocidad: 2×',
      recall: '⬇ Recoger Bolas',
      newRun: '↻ Nueva Partida',
      tip: 'Arrastra sobre la arena para apuntar la línea de rebote y suelta para disparar tu cadena de bolas de plasma.',
      overTitle: '¡Defensa superada!',
      overCopy: 'Un monolito llegó a la línea inferior. ¡Usa ángulos cerrados contra la pared superior para multiplicar rebotes!',
      playAgain: 'Lanzar nueva partida',
    },
  }[LANG];

  const W = 420;
  const H = 560;
  const COLS = 7;
  const ROWS = 9;
  const PAD = 6;
  const CELL_W = (W - PAD * (COLS + 1)) / COLS;
  const CELL_H = 48;
  const TOP_Y = 26;
  const LAUNCH_Y = H - 24;
  const BALL_R = 7;
  const BASE_SPEED = 490;

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];

  const SFX = (() => {
    let ctx = null;
    let lastHitTime = 0;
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
    const tone = (freq, dur, type = 'triangle', gainVal = 0.06, delay = 0) => {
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
      hit: (comboIdx) => {
        const now = performance.now();
        if (now - lastHitTime < 28) return;
        lastHitTime = now;
        const f = PENTATONIC[comboIdx % PENTATONIC.length];
        tone(f, 0.075, 'triangle', 0.055);
      },
      breakBlock: () => { tone(330, 0.08, 'sawtooth', 0.05); tone(660, 0.1, 'triangle', 0.06, 0.03); },
      plusBall: () => { tone(587.33, 0.09, 'sine', 0.07); tone(880, 0.12, 'sine', 0.07, 0.05); },
      laser: () => { tone(980, 0.14, 'sawtooth', 0.055); tone(440, 0.14, 'sine', 0.055, 0.04); },
      over: () => { tone(240, 0.22, 'sawtooth', 0.07); tone(160, 0.34, 'sawtooth', 0.07, 0.16); },
    };
  })();

  const defaultState = () => ({
    bestWave: 1,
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
  let wave = 1;
  let score = 0;
  let ballCount = 3;
  let pendingBalls = 0;
  let launchX = W / 2;
  let nextLaunchX = null;
  let blocks = []; // { col, row, hp, maxHp }
  let pickups = []; // { col, row, type: 'ball'|'laserH'|'laserV', used: false }
  let particles = [];
  let beams = []; // { x1, y1, x2, y2, alpha }

  let phase = 'aim'; // 'aim' | 'firing' | 'gameover'
  let speedMult = 1;
  let aiming = false;
  let aimAngle = -Math.PI / 2;
  let activeBalls = [];
  let ballsToSpawn = 0;
  let spawnTimer = 0;
  let hitCombo = 0;

  const $ = (id) => document.getElementById(id);
  const canvas = $('mr-canvas');
  const ctx = canvas.getContext('2d');

  function cellRect(col, row) {
    return {
      x: PAD + col * (CELL_W + PAD),
      y: TOP_Y + row * (CELL_H + PAD),
      w: CELL_W,
      h: CELL_H,
    };
  }

  function saveState() {
    try {
      state.run = phase !== 'gameover' ? {
        wave,
        score,
        ballCount,
        launchX,
        blocks,
        pickups: pickups.filter((p) => !p.used),
      } : null;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }

  function updateHUD() {
    $('hud-wave').textContent = String(wave);
    $('hud-balls').textContent = `×${ballCount}`;
    $('hud-score').textContent = String(score);
    $('hud-best').textContent = String(state.bestWave);
    $('btn-mute').textContent = state.muted ? I18N.soundOff : I18N.soundOn;
    $('btn-mute').setAttribute('aria-pressed', String(state.muted));
    $('btn-speed').textContent = speedMult === 2 ? I18N.speed2 : I18N.speed1;
    $('btn-speed').classList.toggle('is-active', speedMult === 2);
    $('btn-recall').disabled = phase !== 'firing';
  }

  function spawnWaveRow(waveNum) {
    // Shift existing down
    blocks.forEach((b) => { b.row += 1; });
    pickups.forEach((p) => { p.row += 1; });
    pickups = pickups.filter((p) => !p.used && p.row < ROWS - 1);

    // Pick 1 column for +1 ball pickup
    const ballCol = Math.floor(Math.random() * COLS);
    pickups.push({ col: ballCol, row: 0, type: 'ball', used: false });

    // Optional laser pickup every 3rd wave
    let laserCol = -1;
    if (waveNum % 3 === 0) {
      do { laserCol = Math.floor(Math.random() * COLS); } while (laserCol === ballCol);
      pickups.push({ col: laserCol, row: 0, type: Math.random() < 0.5 ? 'laserH' : 'laserV', used: false });
    }

    const density = Math.min(0.74, 0.42 + waveNum * 0.015);
    let placed = 0;
    for (let c = 0; c < COLS; c++) {
      if (c === ballCol || c === laserCol) continue;
      if (Math.random() < density || (c === COLS - 1 && placed === 0)) {
        const isHeavy = Math.random() < 0.22;
        const hp = Math.max(1, Math.round((waveNum * (isHeavy ? 1.85 : 1.0)) + Math.random() * Math.max(1, waveNum * 0.4)));
        blocks.push({ col: c, row: 0, hp, maxHp: hp });
        placed += 1;
      }
    }

    // Check if any block reached bottom danger row
    if (blocks.some((b) => b.row >= ROWS - 1)) {
      phase = 'gameover';
      SFX.over();
      saveState();
      showGameOver();
    }
  }

  function showGameOver() {
    $('res-wave').textContent = String(wave);
    $('res-score').textContent = String(score);
    $('res-best').textContent = String(state.bestWave);
    $('overlay-over').classList.remove('hidden');
  }

  function startRun({ restore = false } = {}) {
    $('overlay-over').classList.add('hidden');
    activeBalls = [];
    particles = [];
    beams = [];
    ballsToSpawn = 0;
    pendingBalls = 0;
    nextLaunchX = null;
    phase = 'aim';

    if (restore && state.run && Array.isArray(state.run.blocks) && state.run.blocks.length) {
      wave = state.run.wave || 1;
      score = state.run.score || 0;
      ballCount = state.run.ballCount || 3;
      launchX = state.run.launchX || W / 2;
      blocks = state.run.blocks.map((b) => Object.assign({}, b));
      pickups = (state.run.pickups || []).map((p) => Object.assign({}, p, { used: false }));
    } else {
      wave = 1;
      score = 0;
      ballCount = 3;
      launchX = W / 2;
      blocks = [];
      pickups = [];
      spawnWaveRow(1);
    }

    updateHUD();
    saveState();
  }

  function emitParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 140;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 2 + Math.random() * 3,
        color,
        life: 0.45 + Math.random() * 0.25,
      });
    }
  }

  function blockColor(hp) {
    if (hp <= 4) return '#22d3ee';
    if (hp <= 10) return '#34d399';
    if (hp <= 20) return '#a78bfa';
    if (hp <= 35) return '#fbbf24';
    if (hp <= 55) return '#fb7185';
    return '#e11d48';
  }

  function triggerLaser(pickup) {
    const rect = cellRect(pickup.col, pickup.row);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    SFX.laser();
    if (pickup.type === 'laserH') {
      beams.push({ x1: 0, y1: cy, x2: W, y2: cy, alpha: 1 });
      blocks.forEach((b) => {
        if (b.row === pickup.row) {
          b.hp -= Math.max(2, Math.ceil(wave * 0.6));
          score += 5;
        }
      });
    } else {
      beams.push({ x1: cx, y1: 0, x2: cx, y2: H, alpha: 1 });
      blocks.forEach((b) => {
        if (b.col === pickup.col) {
          b.hp -= Math.max(2, Math.ceil(wave * 0.6));
          score += 5;
        }
      });
    }
    cleanupDestroyedBlocks();
  }

  function cleanupDestroyedBlocks() {
    for (let i = blocks.length - 1; i >= 0; i--) {
      if (blocks[i].hp <= 0) {
        const r = cellRect(blocks[i].col, blocks[i].row);
        emitParticles(r.x + r.w / 2, r.y + r.h / 2, blockColor(blocks[i].maxHp), 12);
        SFX.breakBlock();
        score += 10 + blocks[i].maxHp * 2;
        blocks.splice(i, 1);
      }
    }
  }

  function fireVolley(angle) {
    phase = 'firing';
    ballsToSpawn = ballCount;
    spawnTimer = 0;
    pendingBalls = 0;
    nextLaunchX = null;
    hitCombo = 0;
    aimAngle = angle;
    updateHUD();
  }

  function recallBalls() {
    if (phase !== 'firing') return;
    ballsToSpawn = 0;
    activeBalls = [];
    endVolley();
  }

  function endVolley() {
    ballCount += pendingBalls;
    pendingBalls = 0;
    if (nextLaunchX !== null) launchX = Math.max(24, Math.min(W - 24, nextLaunchX));
    pickups = pickups.filter((p) => !p.used);
    wave += 1;
    if (wave > state.bestWave) state.bestWave = wave;
    if (score > state.bestScore) state.bestScore = score;
    phase = 'aim';
    spawnWaveRow(wave);
    updateHUD();
    saveState();
  }

  function stepPhysics(dt) {
    const subSteps = 3;
    const subDt = (dt * speedMult) / subSteps;

    // Spawn queued balls
    if (phase === 'firing' && ballsToSpawn > 0) {
      spawnTimer -= dt * speedMult;
      if (spawnTimer <= 0) {
        activeBalls.push({
          x: launchX,
          y: LAUNCH_Y,
          vx: Math.cos(aimAngle) * BASE_SPEED,
          vy: Math.sin(aimAngle) * BASE_SPEED,
        });
        ballsToSpawn -= 1;
        spawnTimer = 0.068;
      }
    }

    for (let step = 0; step < subSteps; step++) {
      for (let i = activeBalls.length - 1; i >= 0; i--) {
        const ball = activeBalls[i];
        ball.x += ball.vx * subDt;
        ball.y += ball.vy * subDt;

        // Wall reflections
        if (ball.x - BALL_R < 0) { ball.x = BALL_R; ball.vx = Math.abs(ball.vx); }
        if (ball.x + BALL_R > W) { ball.x = W - BALL_R; ball.vx = -Math.abs(ball.vx); }
        if (ball.y - BALL_R < 0) { ball.y = BALL_R; ball.vy = Math.abs(ball.vy); }

        // Prevent flat infinite horizontal loops
        if (Math.abs(ball.vy) < 42) ball.vy += ball.vy >= 0 ? 18 : -18;

        // Bottom return
        if (ball.y > LAUNCH_Y + 6 && ball.vy > 0) {
          if (nextLaunchX === null) nextLaunchX = ball.x;
          activeBalls.splice(i, 1);
          continue;
        }

        // Pickups collision
        for (const p of pickups) {
          if (p.used) continue;
          const r = cellRect(p.col, p.row);
          const cx = r.x + r.w / 2;
          const cy = r.y + r.h / 2;
          const dx = ball.x - cx;
          const dy = ball.y - cy;
          if (dx * dx + dy * dy < (BALL_R + 13) * (BALL_R + 13)) {
            p.used = true;
            if (p.type === 'ball') {
              pendingBalls += 1;
              SFX.plusBall();
              emitParticles(cx, cy, '#34d399', 8);
            } else {
              triggerLaser(p);
            }
          }
        }

        // Blocks collision
        for (let bi = blocks.length - 1; bi >= 0; bi--) {
          const b = blocks[bi];
          const r = cellRect(b.col, b.row);
          const closestX = Math.max(r.x, Math.min(ball.x, r.x + r.w));
          const closestY = Math.max(r.y, Math.min(ball.y, r.y + r.h));
          const dx = ball.x - closestX;
          const dy = ball.y - closestY;
          if (dx * dx + dy * dy <= BALL_R * BALL_R) {
            if (Math.abs(dx) > Math.abs(dy)) ball.vx = -ball.vx;
            else ball.vy = -ball.vy;
            b.hp -= 1;
            score += 2;
            hitCombo += 1;
            SFX.hit(hitCombo);
            emitParticles(closestX, closestY, blockColor(b.hp + 1), 3);
            if (b.hp <= 0) cleanupDestroyedBlocks();
            break;
          }
        }
      }
    }

    // Update particles & beams
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = beams.length - 1; i >= 0; i--) {
      beams[i].alpha -= dt * 3.2;
      if (beams[i].alpha <= 0) beams.splice(i, 1);
    }

    if (phase === 'firing' && ballsToSpawn === 0 && activeBalls.length === 0) {
      endVolley();
    } else if (phase === 'firing') {
      $('hud-score').textContent = String(score);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Subtle grid backdrop
    ctx.strokeStyle = 'rgba(148,163,184,0.05)';
    ctx.lineWidth = 1;
    for (let c = 1; c < COLS; c++) {
      const gx = PAD + c * (CELL_W + PAD) - PAD / 2;
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, LAUNCH_Y); ctx.stroke();
    }

    // Danger line
    const dangerY = TOP_Y + (ROWS - 1) * (CELL_H + PAD) - 3;
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.32)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(8, dangerY); ctx.lineTo(W - 8, dangerY); ctx.stroke();
    ctx.setLineDash([]);

    // Laser beams
    for (const bm of beams) {
      ctx.save();
      ctx.strokeStyle = `rgba(34, 211, 238, ${bm.alpha})`;
      ctx.lineWidth = 8 * bm.alpha;
      ctx.beginPath(); ctx.moveTo(bm.x1, bm.y1); ctx.lineTo(bm.x2, bm.y2); ctx.stroke();
      ctx.restore();
    }

    // Blocks
    for (const b of blocks) {
      const r = cellRect(b.col, b.row);
      const col = blockColor(b.hp);
      ctx.save();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#070b17';
      ctx.font = '800 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(b.hp), r.x + r.w / 2, r.y + r.h / 2 + 1);
      ctx.restore();
    }

    // Pickups
    for (const p of pickups) {
      if (p.used) continue;
      const r = cellRect(p.col, p.row);
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      ctx.save();
      if (p.type === 'ball') {
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(52, 211, 153, 0.24)';
        ctx.fill();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#a7f3d0';
        ctx.font = '900 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+1', cx, cy + 0.5);
      } else {
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
        ctx.fill();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ecfeff';
        ctx.font = '900 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.type === 'laserH' ? '↔' : '↕', cx, cy + 0.5);
      }
      ctx.restore();
    }

    // Aim trajectory preview (with 1 wall reflection!)
    if (phase === 'aim' && aiming) {
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 7]);
      let x = launchX;
      let y = LAUNCH_Y;
      let vx = Math.cos(aimAngle);
      let vy = Math.sin(aimAngle);
      ctx.beginPath();
      ctx.moveTo(x, y);
      let remaining = 380;
      for (let seg = 0; seg < 2 && remaining > 0; seg++) {
        let tWall = remaining;
        let hitX = false;
        if (vx < 0) { const t = (BALL_R - x) / vx; if (t < tWall) { tWall = t; hitX = true; } }
        if (vx > 0) { const t = (W - BALL_R - x) / vx; if (t < tWall) { tWall = t; hitX = true; } }
        if (vy < 0) { const t = (BALL_R - y) / vy; if (t < tWall) { tWall = t; hitX = false; } }
        x += vx * tWall;
        y += vy * tWall;
        ctx.lineTo(x, y);
        remaining -= tWall;
        if (hitX) vx = -vx;
        else vy = -vy;
      }
      ctx.stroke();
      ctx.restore();
    }

    // Launcher base
    ctx.save();
    ctx.beginPath();
    ctx.arc(launchX, LAUNCH_Y, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#22d3ee';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (phase === 'aim') {
      ctx.fillStyle = '#a5f3fc';
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`×${ballCount}`, launchX, LAUNCH_Y - 15);
    }
    ctx.restore();

    // Flying balls
    ctx.fillStyle = '#f0f9ff';
    for (const ball of activeBalls) {
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
      ctx.fill();
    }

    // Particles
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life * 1.6);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function pointerToCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  }

  function updateAimFromPoint(pt) {
    const dx = pt.x - launchX;
    const dy = pt.y - LAUNCH_Y;
    let a = Math.atan2(dy, dx);
    // Clamp upward firing angle (-168 deg to -12 deg)
    if (a > -0.21 || a > 0) a = dx >= 0 ? -0.21 : -Math.PI + 0.21;
    if (a < -Math.PI + 0.21) a = -Math.PI + 0.21;
    aimAngle = a;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (phase !== 'aim') return;
    canvas.setPointerCapture(e.pointerId);
    aiming = true;
    updateAimFromPoint(pointerToCanvas(e));
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!aiming || phase !== 'aim') return;
    updateAimFromPoint(pointerToCanvas(e));
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!aiming || phase !== 'aim') return;
    aiming = false;
    updateAimFromPoint(pointerToCanvas(e));
    fireVolley(aimAngle);
  });

  $('btn-speed').addEventListener('click', () => {
    speedMult = speedMult === 1 ? 2 : 1;
    updateHUD();
  });
  $('btn-recall').addEventListener('click', recallBalls);
  $('btn-restart').addEventListener('click', () => startRun({ restore: false }));
  $('btn-over-restart').addEventListener('click', () => startRun({ restore: false }));
  $('btn-mute').addEventListener('click', () => {
    state.muted = !state.muted;
    saveState();
    updateHUD();
  });

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.035, (ts - lastTs) / 1000);
    lastTs = ts;
    stepPhysics(dt);
    draw();
    requestAnimationFrame(loop);
  }

  startRun({ restore: Boolean(state.run) });
  requestAnimationFrame(loop);
})();
