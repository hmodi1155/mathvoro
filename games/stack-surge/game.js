(() => {
  'use strict';

  const LANG = (document.documentElement.lang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  const STORAGE_KEY = 'mv_stack_surge_v1';

  const W = 420;
  const H = 540;
  const SLAB_H = 26;
  const BASE_W = 200;
  const PERFECT_TOL = 7;

  const THEMES = {
    prism: { unlock: 0, hues: [330, 290, 250, 210, 175, 140, 45, 15] },
    solar: { unlock: 10, hues: [12, 26, 38, 48, 34, 20, 8, 352] },
    mint: { unlock: 20, hues: [155, 170, 185, 198, 210, 190, 165, 145] },
    nova: { unlock: 35, hues: [275, 305, 335, 195, 225, 260, 320, 45] },
  };

  const I18N = {
    en: {
      soundOn: 'Sound: On',
      soundOff: 'Sound: Off',
      tapStart: 'TAP OR PRESS SPACE TO DROP',
      perfect: 'PERFECT!',
      grow: 'EXPAND +12!',
      overTitle: 'Tower Complete!',
      overCopy: 'Chain 3+ Perfect Drops in a row to expand your slab wider and climb higher into orbit!',
    },
    es: {
      soundOn: 'Sonido: Sí',
      soundOff: 'Sonido: No',
      tapStart: 'TOCA O PULSA ESPACIO PARA SOLTAR',
      perfect: '¡PERFECTO!',
      grow: '¡CRECE +12!',
      overTitle: '¡Torre terminada!',
      overCopy: '¡Encadena 3 o más caídas Perfectas seguidas para ensanchar el bloque y llegar más alto!',
    },
  }[LANG];

  const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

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
      g.gain.exponentialRampToValueAtTime(gainVal, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    };
    return {
      drop: () => tone(240, 0.09, 'triangle', 0.07),
      perfect: (combo) => {
        const f = SCALE[Math.min(SCALE.length - 1, combo)];
        tone(f, 0.18, 'triangle', 0.09);
        tone(f * 1.5, 0.2, 'sine', 0.06, 0.04);
      },
      expand: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.16, 'sine', 0.075, i * 0.045)),
      miss: () => { tone(200, 0.22, 'sawtooth', 0.07); tone(130, 0.3, 'sawtooth', 0.06, 0.14); },
    };
  })();

  const defaultState = () => ({
    bestFloor: 0,
    bestPerfect: 0,
    totalFloors: 0,
    theme: 'prism',
    muted: false,
    savedTower: null,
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
  let stack = []; // { x, w, y, hue }
  let active = null; // { x, w, y, vx, hue }
  let scraps = []; // falling sliced pieces
  let flashes = []; // expanding glow rings
  let floats = []; // floating text
  let floor = 0;
  let perfectStreak = 0;
  let maxPerfectRun = 0;
  let cameraY = 0;
  let targetCameraY = 0;
  let phase = 'ready'; // 'ready' | 'playing' | 'over'

  const $ = (id) => document.getElementById(id);
  const canvas = $('ss-canvas');
  const ctx = canvas.getContext('2d');

  function slabHue(idx) {
    const t = THEMES[state.theme] || THEMES.prism;
    return t.hues[idx % t.hues.length];
  }

  function saveState() {
    try {
      state.savedTower = phase === 'playing' && stack.length > 1 ? {
        stack: stack.slice(-18),
        floor,
        perfectStreak,
        maxPerfectRun,
      } : null;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }

  function updateHUD() {
    $('hud-floor').textContent = String(floor);
    $('hud-combo').textContent = `×${perfectStreak}`;
    $('hud-best').textContent = String(state.bestFloor);
    $('hud-total').textContent = String(state.totalFloors);
    $('btn-mute').textContent = state.muted ? I18N.soundOff : I18N.soundOn;
    $('btn-mute').setAttribute('aria-pressed', String(state.muted));

    document.querySelectorAll('[data-theme]').forEach((btn) => {
      const k = btn.dataset.theme;
      const req = THEMES[k].unlock;
      const unlocked = state.bestFloor >= req;
      btn.disabled = !unlocked;
      btn.classList.toggle('is-active', state.theme === k);
    });
  }

  function spawnNextActive() {
    const top = stack[stack.length - 1];
    const dir = floor % 2 === 0 ? 1 : -1;
    const speed = Math.min(370, 155 + floor * 5.2);
    const startX = dir === 1 ? 10 : W - top.w - 10;
    active = {
      x: startX,
      w: top.w,
      y: top.y - SLAB_H,
      vx: dir * speed,
      hue: slabHue(floor + 1),
    };
    targetCameraY = Math.max(0, (H - 140) - top.y);
  }

  function startRun({ restore = false } = {}) {
    $('overlay-over').classList.add('hidden');
    scraps = [];
    flashes = [];
    floats = [];

    if (restore && state.savedTower && state.savedTower.stack && state.savedTower.stack.length > 1) {
      stack = state.savedTower.stack.map((s) => Object.assign({}, s));
      floor = state.savedTower.floor || stack.length - 1;
      perfectStreak = state.savedTower.perfectStreak || 0;
      maxPerfectRun = state.savedTower.maxPerfectRun || 0;
      cameraY = Math.max(0, (H - 140) - stack[stack.length - 1].y);
      targetCameraY = cameraY;
      phase = 'playing';
      spawnNextActive();
    } else {
      floor = 0;
      perfectStreak = 0;
      maxPerfectRun = 0;
      cameraY = 0;
      targetCameraY = 0;
      stack = [{ x: (W - BASE_W) / 2, w: BASE_W, y: H - 64, hue: slabHue(0) }];
      phase = 'ready';
      spawnNextActive();
    }

    updateHUD();
  }

  function dropSlab() {
    if (phase === 'over') return;
    if (phase === 'ready') phase = 'playing';

    const top = stack[stack.length - 1];
    const diff = active.x - top.x;

    // Complete miss!
    if (Math.abs(diff) >= active.w) {
      scraps.push({ x: active.x, y: active.y, w: active.w, h: SLAB_H, vx: active.vx * 0.25, vy: -40, rot: 0, vrot: diff > 0 ? 2.5 : -2.5, hue: active.hue });
      active = null;
      phase = 'over';
      SFX.miss();
      saveState();
      updateHUD();
      $('res-floor').textContent = String(floor);
      $('res-perfect').textContent = String(maxPerfectRun);
      $('res-best').textContent = String(state.bestFloor);
      $('overlay-over').classList.remove('hidden');
      return;
    }

    let placedX;
    let placedW;

    if (Math.abs(diff) <= PERFECT_TOL) {
      // PERFECT DROP!
      perfectStreak += 1;
      maxPerfectRun = Math.max(maxPerfectRun, perfectStreak);
      placedX = top.x;
      placedW = top.w;

      if (perfectStreak >= 3 && placedW < BASE_W) {
        const grow = Math.min(12, BASE_W - placedW);
        placedW += grow;
        placedX = Math.max(12, Math.min(W - placedW - 12, placedX - grow / 2));
        SFX.expand();
        floats.push({ x: placedX + placedW / 2, y: active.y - 12, text: I18N.grow, life: 1, color: '#6ee7b7' });
      } else {
        SFX.perfect(perfectStreak - 1);
        floats.push({ x: placedX + placedW / 2, y: active.y - 12, text: `${I18N.perfect} ×${perfectStreak}`, life: 1, color: '#fef08a' });
      }
      flashes.push({ x: placedX, y: active.y, w: placedW, h: SLAB_H, alpha: 1 });
    } else {
      // Partial overlap: slice off the overhang!
      perfectStreak = 0;
      const overlapStart = Math.max(top.x, active.x);
      const overlapEnd = Math.min(top.x + top.w, active.x + active.w);
      placedX = overlapStart;
      placedW = overlapEnd - overlapStart;
      SFX.drop();

      // Create falling scrap
      if (diff < 0) {
        scraps.push({ x: active.x, y: active.y, w: top.x - active.x, h: SLAB_H, vx: -55, vy: -30, rot: 0, vrot: -3.2, hue: active.hue });
      } else {
        scraps.push({ x: overlapEnd, y: active.y, w: (active.x + active.w) - overlapEnd, h: SLAB_H, vx: 55, vy: -30, rot: 0, vrot: 3.2, hue: active.hue });
      }
    }

    stack.push({ x: placedX, w: placedW, y: active.y, hue: active.hue });
    floor += 1;
    state.totalFloors += 1;
    if (floor > state.bestFloor) state.bestFloor = floor;
    if (perfectStreak > state.bestPerfect) state.bestPerfect = perfectStreak;

    spawnNextActive();
    updateHUD();
    saveState();
  }

  function step(dt) {
    cameraY += (targetCameraY - cameraY) * Math.min(1, dt * 8);

    if (active && phase !== 'over') {
      active.x += active.vx * dt;
      if (active.x <= 8) { active.x = 8; active.vx = Math.abs(active.vx); }
      if (active.x + active.w >= W - 8) { active.x = W - 8 - active.w; active.vx = -Math.abs(active.vx); }
    }

    for (let i = scraps.length - 1; i >= 0; i--) {
      const s = scraps[i];
      s.vy += 680 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.vrot * dt;
      if (s.y + cameraY > H + 120) scraps.splice(i, 1);
    }

    for (let i = flashes.length - 1; i >= 0; i--) {
      flashes[i].alpha -= dt * 2.4;
      if (flashes[i].alpha <= 0) flashes.splice(i, 1);
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      floats[i].y -= 42 * dt;
      floats[i].life -= dt * 1.2;
      if (floats[i].life <= 0) floats.splice(i, 1);
    }
  }

  function drawSlab(x, y, w, h, hue, glow = false) {
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, `hsl(${hue}, 88%, 58%)`);
    grad.addColorStop(1, `hsl(${(hue + 28) % 360}, 90%, 64%)`);
    ctx.save();
    if (glow) {
      ctx.shadowColor = `hsl(${hue}, 90%, 60%)`;
      ctx.shadowBlur = 16;
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x + 3, y + 2, Math.max(0, w - 6), 4);
    ctx.restore();
  }

  function draw() {
    // Dynamic altitude sky gradient
    const skyShift = Math.min(1, floor / 45);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, `hsl(${245 + skyShift * 45}, 56%, ${10 + skyShift * 5}%)`);
    bg.addColorStop(1, '#060916');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle height ruler stars
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 24; i++) {
      const sx = (i * 97) % W;
      const sy = ((i * 61) + cameraY * 0.25) % H;
      ctx.fillRect(sx, sy, 2, 2);
    }

    ctx.save();
    ctx.translate(0, cameraY);

    // Pedestal base
    ctx.fillStyle = '#141c38';
    ctx.fillRect((W - BASE_W) / 2, H - 38, BASE_W, 120);

    // Stack
    for (const s of stack) drawSlab(s.x, s.y, s.w, SLAB_H - 2, s.hue, false);

    // Flashes
    for (const f of flashes) {
      ctx.save();
      ctx.strokeStyle = `rgba(254, 240, 138, ${f.alpha})`;
      ctx.lineWidth = 4;
      const pad = (1 - f.alpha) * 16;
      ctx.strokeRect(f.x - pad, f.y - pad * 0.35, f.w + pad * 2, f.h + pad * 0.7);
      ctx.restore();
    }

    // Active gliding slab
    if (active) drawSlab(active.x, active.y, active.w, SLAB_H - 2, active.hue, true);

    // Falling scraps
    for (const sc of scraps) {
      ctx.save();
      ctx.translate(sc.x + sc.w / 2, sc.y + sc.h / 2);
      ctx.rotate(sc.rot);
      drawSlab(-sc.w / 2, -sc.h / 2, sc.w, sc.h - 2, sc.hue, false);
      ctx.restore();
    }

    // Floating labels
    for (const fl of floats) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, fl.life);
      ctx.fillStyle = fl.color;
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    ctx.restore();

    // Big subtle floor counter in top sky
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.font = '900 58px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(floor), W / 2, 74);

    if (phase === 'ready') {
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.fillText(I18N.tapStart, W / 2, 110);
    }
  }

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dropSlab();
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (phase === 'over') startRun({ restore: false });
      else dropSlab();
    } else if (e.key.toLowerCase() === 'm') {
      state.muted = !state.muted; saveState(); updateHUD();
    }
  });
  $('btn-restart').addEventListener('click', () => startRun({ restore: false }));
  $('btn-over-restart').addEventListener('click', () => startRun({ restore: false }));
  $('btn-mute').addEventListener('click', () => { state.muted = !state.muted; saveState(); updateHUD(); });
  document.querySelectorAll('[data-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      state.theme = btn.dataset.theme;
      saveState();
      updateHUD();
    });
  });

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.035, (ts - lastTs) / 1000);
    lastTs = ts;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }

  startRun({ restore: Boolean(state.savedTower) });
  requestAnimationFrame(loop);
})();
