(() => {
  'use strict';

  const LANG = (document.documentElement.lang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  const STORAGE_KEY = 'mv_sky_hopper_v1';

  const W = 400;
  const H = 560;
  const GRAV = 1120;
  const BASE_JUMP = -590;

  const I18N = {
    en: {
      soundOn: 'Sound: On',
      soundOff: 'Sound: Off',
      maxed: 'MAX',
      upgrades: [
        { key: 'springs', name: 'Super Springs', desc: 'Stronger spring & jetpack boosts', max: 5, baseCost: 15 },
        { key: 'magnet', name: 'Star Magnet', desc: 'Pulls nearby Star Shards toward you', max: 5, baseCost: 15 },
        { key: 'shield', name: 'Rescue Shield', desc: 'Auto-saves you from falling once per run', max: 3, baseCost: 25 },
        { key: 'multi', name: 'Star Multiplier', desc: 'Earn extra Star Shards per pickup', max: 5, baseCost: 20 },
      ],
      shieldSaved: 'RESCUE BOOST!',
      jetpack: 'JETPACK!',
    },
    es: {
      soundOn: 'Sonido: Sí',
      soundOff: 'Sonido: No',
      maxed: 'MÁX',
      upgrades: [
        { key: 'springs', name: 'Súper Resortes', desc: 'Impulso mayor en resortes y jetpacks', max: 5, baseCost: 15 },
        { key: 'magnet', name: 'Imán Estelar', desc: 'Atrae fragmentos de estrella cercanos', max: 5, baseCost: 15 },
        { key: 'shield', name: 'Escudo Rescate', desc: 'Te salva automáticamente de caer', max: 3, baseCost: 25 },
        { key: 'multi', name: 'Multiplicador ★', desc: 'Gana más estrellas por cada captura', max: 5, baseCost: 20 },
      ],
      shieldSaved: '¡IMPULSO RESCATE!',
      jetpack: '¡JETPACK!',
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
      jump: () => { tone(360, 0.07, 'sine', 0.06); tone(480, 0.08, 'triangle', 0.05, 0.03); },
      spring: () => [440, 660, 880].forEach((f, i) => tone(f, 0.12, 'triangle', 0.075, i * 0.04)),
      crack: () => tone(210, 0.09, 'sawtooth', 0.05),
      star: () => { tone(784, 0.08, 'sine', 0.07); tone(1046.5, 0.12, 'sine', 0.07, 0.045); },
      jetpack: () => [330, 440, 554, 659].forEach((f, i) => tone(f, 0.16, 'sawtooth', 0.05, i * 0.05)),
      shield: () => [523, 784, 1046].forEach((f, i) => tone(f, 0.14, 'sine', 0.08, i * 0.05)),
      buy: () => { tone(587, 0.09, 'triangle', 0.08); tone(880, 0.14, 'triangle', 0.08, 0.06); },
      fall: () => { tone(260, 0.2, 'sawtooth', 0.06); tone(140, 0.34, 'sawtooth', 0.06, 0.15); },
    };
  })();

  const defaultState = () => ({
    bestAlt: 0,
    stars: 0,
    runs: 0,
    upgrades: { springs: 0, magnet: 0, shield: 0, multi: 0 },
    muted: false,
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed, {
        upgrades: Object.assign(defaultState().upgrades, parsed.upgrades || {}),
      });
    } catch {
      return defaultState();
    }
  }

  let state = loadState();
  let player = null;
  let platforms = [];
  let items = []; // { x, y, type: 'star'|'jetpack', taken: false }
  let particles = [];
  let banners = [];
  let altitude = 0;
  let runStars = 0;
  let shieldsLeft = 0;
  let highestY = 0;
  let phase = 'playing'; // 'playing' | 'over'

  // Input state
  let keys = { left: false, right: false };
  let pointerTargetX = null;

  const $ = (id) => document.getElementById(id);
  const canvas = $('sh-canvas');
  const ctx = canvas.getContext('2d');

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  function upgCost(u) {
    const lvl = state.upgrades[u.key] || 0;
    return Math.round(u.baseCost * Math.pow(1.65, lvl));
  }

  function renderShop() {
    $('shop-wallet').textContent = `★ ${state.stars}`;
    const list = $('sh-upg-list');
    list.innerHTML = '';
    I18N.upgrades.forEach((u) => {
      const lvl = state.upgrades[u.key] || 0;
      const isMax = lvl >= u.max;
      const cost = upgCost(u);
      const card = document.createElement('div');
      card.className = 'sh-upg-card';
      card.innerHTML = `<div class="sh-upg-info"><strong>${u.name} (${lvl}/${u.max})</strong><small>${u.desc}</small></div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sh-buy-btn';
      btn.textContent = isMax ? I18N.maxed : `★ ${cost}`;
      btn.disabled = isMax || state.stars < cost;
      btn.addEventListener('click', () => {
        if (state.stars < cost || lvl >= u.max) return;
        state.stars -= cost;
        state.upgrades[u.key] = lvl + 1;
        SFX.buy();
        saveState();
        updateHUD();
        renderShop();
      });
      card.appendChild(btn);
      list.appendChild(card);
    });
  }

  function updateHUD() {
    $('hud-alt').textContent = `${altitude}m`;
    $('hud-stars').textContent = `★ ${state.stars}`;
    $('hud-best').textContent = `${state.bestAlt}m`;
    $('hud-shields').textContent = String(shieldsLeft);
    $('btn-mute').textContent = state.muted ? I18N.soundOff : I18N.soundOn;
    $('btn-mute').setAttribute('aria-pressed', String(state.muted));
  }

  function emit(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 140;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 2 + Math.random() * 3, color, life: 0.45 });
    }
  }

  function spawnPlatform(y, forceSolid = false) {
    const pw = 68;
    const x = 16 + Math.random() * (W - pw - 32);
    const difficulty = Math.min(1, altitude / 1500);
    let type = 'solid';
    if (!forceSolid) {
      const roll = Math.random();
      if (roll < 0.16 + difficulty * 0.2) type = 'moving';
      else if (roll < 0.28 + difficulty * 0.18) type = 'crack';
    }
    const hasSpring = !forceSolid && type === 'solid' && Math.random() < 0.16;
    const plat = {
      x, y, w: pw, h: 12, type,
      vx: type === 'moving' ? (Math.random() < 0.5 ? 1 : -1) * (65 + difficulty * 75) : 0,
      broken: false,
      spring: hasSpring,
    };
    platforms.push(plat);

    if (!forceSolid && Math.random() < 0.36) {
      items.push({ x: x + pw / 2, y: y - 22, type: 'star', taken: false });
    } else if (!forceSolid && Math.random() < 0.045) {
      items.push({ x: x + pw / 2, y: y - 24, type: 'jetpack', taken: false });
    }
  }

  function startRun() {
    $('overlay-over').classList.add('hidden');
    phase = 'playing';
    altitude = 0;
    runStars = 0;
    shieldsLeft = state.upgrades.shield || 0;
    platforms = [];
    items = [];
    particles = [];
    banners = [];

    player = { x: W / 2, y: H - 90, vx: 0, vy: BASE_JUMP, w: 30, h: 32, jetTimer: 0 };
    highestY = H - 90;

    // Guaranteed starter platform directly under player
    platforms.push({ x: W / 2 - 44, y: H - 50, w: 88, h: 12, type: 'solid', vx: 0, broken: false, spring: false });
    for (let y = H - 110; y > -120; y -= 66) {
      spawnPlatform(y, y > H - 220);
    }

    updateHUD();
    renderShop();
  }

  function step(dt) {
    if (phase !== 'playing') return;

    // Horizontal steering
    const steerSpeed = 340;
    if (keys.left) player.vx = -steerSpeed;
    else if (keys.right) player.vx = steerSpeed;
    else if (pointerTargetX !== null) {
      const dx = pointerTargetX - player.x;
      player.vx = Math.max(-steerSpeed, Math.min(steerSpeed, dx * 7));
    } else {
      player.vx *= Math.pow(0.08, dt);
    }

    player.x += player.vx * dt;
    // Screen wrap horizontally
    if (player.x < -16) player.x = W + 16;
    if (player.x > W + 16) player.x = -16;

    // Jetpack or gravity
    if (player.jetTimer > 0) {
      player.jetTimer -= dt;
      player.vy = -780 - (state.upgrades.springs || 0) * 45;
      emit(player.x, player.y + 18, '#fbbf24', 2);
    } else {
      player.vy += GRAV * dt;
    }

    const prevBottom = player.y + player.h / 2;
    player.y += player.vy * dt;
    const newBottom = player.y + player.h / 2;

    // Update moving platforms
    for (const p of platforms) {
      if (p.vx !== 0) {
        p.x += p.vx * dt;
        if (p.x < 8) { p.x = 8; p.vx = Math.abs(p.vx); }
        if (p.x + p.w > W - 8) { p.x = W - 8 - p.w; p.vx = -Math.abs(p.vx); }
      }
    }

    // Platform landing check (only when falling)
    if (player.vy > 0 && player.jetTimer <= 0) {
      for (const p of platforms) {
        if (p.broken) continue;
        const withinX = player.x + 12 >= p.x && player.x - 12 <= p.x + p.w;
        const crossedTop = prevBottom <= p.y + 8 && newBottom >= p.y;
        if (withinX && crossedTop) {
          player.y = p.y - player.h / 2;
          if (p.spring) {
            player.vy = BASE_JUMP * (1.58 + (state.upgrades.springs || 0) * 0.08);
            SFX.spring();
            emit(player.x, p.y, '#34d399', 14);
          } else if (p.type === 'crack') {
            p.broken = true;
            player.vy = BASE_JUMP * 0.96;
            SFX.crack();
            emit(p.x + p.w / 2, p.y, '#fbbf24', 10);
          } else {
            player.vy = BASE_JUMP;
            SFX.jump();
            emit(player.x, p.y, '#22d3ee', 6);
          }
          break;
        }
      }
    }

    // Camera scroll upward when player climbs past upper 42% of screen
    const scrollLine = H * 0.42;
    if (player.y < scrollLine) {
      const shift = scrollLine - player.y;
      player.y = scrollLine;
      platforms.forEach((p) => { p.y += shift; });
      items.forEach((it) => { it.y += shift; });
      particles.forEach((pt) => { pt.y += shift; });
      altitude += Math.round(shift * 0.25);
      if (altitude > state.bestAlt) state.bestAlt = altitude;
      $('hud-alt').textContent = `${altitude}m`;
      $('hud-best').textContent = `${state.bestAlt}m`;
    }

    // Spawn new platforms at top & prune below bottom
    let topMostY = H;
    for (const p of platforms) if (p.y < topMostY) topMostY = p.y;
    const gap = Math.min(86, 62 + altitude * 0.015);
    while (topMostY > -60) {
      topMostY -= gap;
      spawnPlatform(topMostY, false);
    }
    platforms = platforms.filter((p) => p.y < H + 40 && !p.broken);
    items = items.filter((it) => !it.taken && it.y < H + 40);

    // Collectibles + Star Magnet
    const magnetRange = 36 + (state.upgrades.magnet || 0) * 28;
    for (const it of items) {
      if (it.taken) continue;
      const dx = player.x - it.x;
      const dy = player.y - it.y;
      const dist = Math.hypot(dx, dy);
      if (it.type === 'star' && dist < magnetRange && dist > 1) {
        it.x += (dx / dist) * 280 * dt;
        it.y += (dy / dist) * 280 * dt;
      }
      if (dist < 26) {
        it.taken = true;
        if (it.type === 'star') {
          const gain = 1 + (state.upgrades.multi || 0);
          state.stars += gain;
          runStars += gain;
          SFX.star();
          emit(it.x, it.y, '#fde047', 10);
          updateHUD();
          renderShop();
          saveState();
        } else if (it.type === 'jetpack') {
          player.jetTimer = 1.65 + (state.upgrades.springs || 0) * 0.18;
          SFX.jetpack();
          banners.push({ text: I18N.jetpack, life: 1.1, color: '#fde047' });
        }
      }
    }

    // Particles & banners
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = banners.length - 1; i >= 0; i--) {
      banners[i].life -= dt;
      if (banners[i].life <= 0) banners.splice(i, 1);
    }

    // Fall check + Rescue Shield
    if (player.y > H + 28) {
      if (shieldsLeft > 0) {
        shieldsLeft -= 1;
        player.y = H - 20;
        player.vy = BASE_JUMP * 1.65;
        SFX.shield();
        emit(player.x, H - 15, '#34d399', 18);
        banners.push({ text: I18N.shieldSaved, life: 1.2, color: '#6ee7b7' });
        updateHUD();
      } else {
        phase = 'over';
        state.runs += 1;
        SFX.fall();
        saveState();
        updateHUD();
        renderShop();
        $('res-alt').textContent = `${altitude}m`;
        $('res-stars').textContent = `+${runStars}`;
        $('res-best').textContent = `${state.bestAlt}m`;
        $('overlay-over').classList.remove('hidden');
      }
    }
  }

  function draw() {
    // Shifting space sky
    const spaceMix = Math.min(1, altitude / 1200);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, `hsl(${230 + spaceMix * 40}, 58%, ${9 + (1 - spaceMix) * 5}%)`);
    bg.addColorStop(1, '#060a18');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Twinkling backdrop stars
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    for (let i = 0; i < 28; i++) {
      const sx = (i * 83) % W;
      const sy = ((i * 59) + altitude * 0.6) % H;
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Platforms
    for (const p of platforms) {
      ctx.save();
      ctx.fillStyle = p.type === 'moving' ? '#a78bfa' : p.type === 'crack' ? '#fbbf24' : '#22d3ee';
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      if (p.type === 'crack') {
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x + p.w * 0.4, p.y);
        ctx.lineTo(p.x + p.w * 0.55, p.y + p.h);
        ctx.stroke();
      }
      if (p.spring) {
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.roundRect(p.x + p.w / 2 - 11, p.y - 7, 22, 8, 3);
        ctx.fill();
      }
      ctx.restore();
    }

    // Collectibles
    for (const it of items) {
      if (it.taken) continue;
      ctx.save();
      if (it.type === 'star') {
        ctx.fillStyle = '#fde047';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 10;
        ctx.font = '900 18px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', it.x, it.y);
      } else {
        ctx.fillStyle = '#fb7185';
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(it.x, it.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '900 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🚀', it.x, it.y);
      }
      ctx.restore();
    }

    // Particles
    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life * 2);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Player character
    if (player) {
      ctx.save();
      if (player.jetTimer > 0) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(player.x - 8, player.y + 14);
        ctx.lineTo(player.x + 8, player.y + 14);
        ctx.lineTo(player.x, player.y + 38 + Math.random() * 10);
        ctx.closePath();
        ctx.fill();
      }
      const grad = ctx.createLinearGradient(player.x - 15, player.y - 16, player.x + 15, player.y + 16);
      grad.addColorStop(0, '#34d399');
      grad.addColorStop(1, '#22d3ee');
      ctx.fillStyle = grad;
      ctx.shadowColor = '#34d399';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.roundRect(player.x - 15, player.y - 16, 30, 32, 11);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Visor
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#082f49';
      ctx.beginPath();
      ctx.roundRect(player.x - 9, player.y - 8, 18, 10, 4);
      ctx.fill();
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath(); ctx.arc(player.x - 3.5, player.y - 3, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(player.x + 3.5, player.y - 3, 2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Banners
    for (const b of banners) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, b.life);
      ctx.fillStyle = b.color;
      ctx.font = '900 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.text, W / 2, 92);
      ctx.restore();
    }
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keys.left = true;
    if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keys.right = true;
    if (e.code === 'Space' && phase === 'over') { e.preventDefault(); startRun(); }
    if (e.key.toLowerCase() === 'm') { state.muted = !state.muted; saveState(); updateHUD(); }
  });
  document.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keys.left = false;
    if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keys.right = false;
  });

  function updatePointer(e) {
    const rect = canvas.getBoundingClientRect();
    pointerTargetX = ((e.clientX - rect.left) / rect.width) * W;
  }
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); updatePointer(e); });
  canvas.addEventListener('pointermove', (e) => { if (e.buttons > 0 || e.pointerType === 'touch') updatePointer(e); });
  canvas.addEventListener('pointerup', () => { pointerTargetX = null; });

  $('btn-over-restart').addEventListener('click', startRun);
  $('btn-mute').addEventListener('click', () => { state.muted = !state.muted; saveState(); updateHUD(); });

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.033, (ts - lastTs) / 1000);
    lastTs = ts;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }

  startRun();
  requestAnimationFrame(loop);
})();
