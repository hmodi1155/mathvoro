(() => {
  'use strict';

  const STORAGE_KEY = 'mv_orbital_pulse_v1';

  const SECTORS = [
    { id: 1, name: 'First Orbit', duration: 28, speed: 1.55, spawnRate: 1.85, sweeps: false, drones: false },
    { id: 2, name: 'Twin Arcs', duration: 30, speed: 1.75, spawnRate: 1.65, sweeps: false, drones: false },
    { id: 3, name: 'Harmonic Gate', duration: 32, speed: 1.9, spawnRate: 1.5, sweeps: true, drones: false },
    { id: 4, name: 'Counter Spin', duration: 34, speed: 2.05, spawnRate: 1.4, sweeps: true, drones: true },
    { id: 5, name: 'Cobalt Storm', duration: 36, speed: 2.2, spawnRate: 1.28, sweeps: true, drones: true },
    { id: 6, name: 'Phase Gauntlet', duration: 38, speed: 2.35, spawnRate: 1.18, sweeps: true, drones: true },
    { id: 7, name: 'Quantum Ring', duration: 40, speed: 2.5, spawnRate: 1.1, sweeps: true, drones: true },
    { id: 8, name: 'Hypernova Finale', duration: 42, speed: 2.7, spawnRate: 1.0, sweeps: true, drones: true }
  ];

  const RING_RADII = [92, 146, 200]; // Inside 560x560 canvas (center 280,280)
  const TAU = Math.PI * 2;

  function normAngle(a) {
    let x = a % TAU;
    if (x < 0) x += TAU;
    return x;
  }

  function angDist(a, b) {
    const d = Math.abs(normAngle(a) - normAngle(b));
    return Math.min(d, TAU - d);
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
  const sfxShift = (ring) => tone(360 + ring * 90, 0.06, 'sine', 0.07);
  const sfxPhase = () => { tone(580, 0.09, 'triangle', 0.09, 0); tone(880, 0.12, 'sine', 0.08, 0.04); };
  const sfxShard = (combo) => tone(520 + combo * 55, 0.09, 'triangle', 0.08);
  const sfxHit = () => tone(155, 0.22, 'sawtooth', 0.09);
  const sfxWin = () => { tone(523, 0.12, 'triangle', 0.1, 0); tone(659, 0.12, 'triangle', 0.1, 0.09); tone(988, 0.24, 'sine', 0.12, 0.18); };

  // --- Persistence ---
  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        return {
          unlocked: Math.max(1, Number(d.unlocked) || 1),
          stars: d.stars && typeof d.stars === 'object' ? d.stars : {},
          bestSectorScore: Number(d.bestSectorScore) || 0,
          bestEndless: Number(d.bestEndless) || 0,
          muted: Boolean(d.muted)
        };
      }
    } catch (_) {}
    return { unlocked: 1, stars: {}, bestSectorScore: 0, bestEndless: 0, muted: false };
  }

  function writeSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        unlocked: state.unlocked,
        stars: state.stars,
        bestSectorScore: state.bestSectorScore,
        bestEndless: state.bestEndless,
        muted: state.muted
      }));
    } catch (_) {}
  }

  const saved = loadSave();
  const state = {
    unlocked: saved.unlocked,
    stars: saved.stars,
    bestSectorScore: saved.bestSectorScore,
    bestEndless: saved.bestEndless,
    muted: saved.muted,
    mode: 'sector', // 'sector' | 'endless'
    sectorIdx: 0,
    running: false,
    paused: false,
    ended: false,
    elapsed: 0,
    score: 0,
    shards: 0,
    perfectPhases: 0,
    combo: 1,
    shields: 3,
    // Player Orbit Physics
    ring: 1,
    visualRadius: RING_RADII[1],
    angle: 0,
    dir: 1,
    phaseTimer: 0,
    phaseCooldown: 0,
    invulnTimer: 0,
    trail: [],
    // Entities
    arcs: [],
    sweeps: [],
    drones: [],
    pickups: [],
    callouts: [],
    spawnTimer: 0.7,
    sweepTimer: 4.5,
    pickupTimer: 0.9
  };

  // --- DOM ---
  const el = {
    canvas: document.getElementById('orbital-canvas'),
    hudSector: document.getElementById('hud-sector'),
    hudShields: document.getElementById('hud-shields'),
    hudCombo: document.getElementById('hud-combo'),
    hudScore: document.getElementById('hud-score'),
    hudBest: document.getElementById('hud-best'),
    hudSectorsPill: document.getElementById('hud-sectors-pill'),
    sectorName: document.getElementById('sector-name'),
    sectorTimer: document.getElementById('sector-timer'),
    sectorProgressFill: document.getElementById('sector-progress-fill'),
    btnSectors: document.getElementById('btn-sectors'),
    btnHowto: document.getElementById('btn-howto'),
    btnMute: document.getElementById('btn-mute'),
    btnPause: document.getElementById('btn-pause'),
    btnRestart: document.getElementById('btn-restart'),
    ctrlIn: document.getElementById('ctrl-in'),
    ctrlPhase: document.getElementById('ctrl-phase'),
    ctrlOut: document.getElementById('ctrl-out'),
    phaseCdLabel: document.getElementById('phase-cd-label'),
    overlayStart: document.getElementById('overlay-start'),
    overlayPause: document.getElementById('overlay-pause'),
    overlayResult: document.getElementById('overlay-result'),
    startSummary: document.getElementById('start-summary'),
    btnPlaySectors: document.getElementById('btn-play-sectors'),
    btnPlayEndless: document.getElementById('btn-play-endless'),
    btnStartHowto: document.getElementById('btn-start-howto'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseRestart: document.getElementById('btn-pause-restart'),
    btnPauseMenu: document.getElementById('btn-pause-menu'),
    resultEyebrow: document.getElementById('result-eyebrow'),
    resultTitle: document.getElementById('result-title'),
    resultRank: document.getElementById('result-rank'),
    resultCopy: document.getElementById('result-copy'),
    resScore: document.getElementById('res-score'),
    resShards: document.getElementById('res-shards'),
    resPhases: document.getElementById('res-phases'),
    btnResultNext: document.getElementById('btn-result-next'),
    btnResultReplay: document.getElementById('btn-result-replay'),
    btnResultMenu: document.getElementById('btn-result-menu'),
    modalSectors: document.getElementById('modal-sectors'),
    sectorsGrid: document.getElementById('sectors-grid'),
    modalHowto: document.getElementById('modal-howto')
  };

  function addCallout(text, color) {
    state.callouts.push({
      text,
      color,
      x: 280 + Math.cos(state.angle) * state.visualRadius,
      y: 280 + Math.sin(state.angle) * state.visualRadius - 14,
      life: 0.9
    });
  }

  function shiftRing(delta) {
    if (!state.running || state.paused || state.ended) return;
    const next = Math.max(0, Math.min(2, state.ring + delta));
    if (next !== state.ring) {
      state.ring = next;
      sfxShift(next);
    }
  }

  function triggerPhaseFlip() {
    if (!state.running || state.paused || state.ended) return;
    if (state.phaseCooldown > 0) return;
    state.dir *= -1;
    state.phaseTimer = 0.28;
    state.phaseCooldown = 1.3;
    sfxPhase();
  }

  function getCurrentSpeed() {
    if (state.mode === 'sector') {
      return SECTORS[state.sectorIdx].speed;
    }
    return Math.min(3.3, 1.65 + state.elapsed * 0.022);
  }

  function spawnBarrierWave() {
    const ringA = Math.floor(Math.random() * 3);
    const baseAngle = normAngle(state.angle + state.dir * (1.35 + Math.random() * 0.9));
    const span = 0.34 + Math.random() * 0.25;
    const vel = (Math.random() < 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.45);
    state.arcs.push({ ring: ringA, angle: baseAngle, span, vel, grazed: false, phased: false, life: 5.5 });

    // Higher difficulty occasionally blocks two rings leaving one safe gap
    if ((state.mode === 'endless' && state.elapsed > 14) || state.sectorIdx >= 2) {
      if (Math.random() < 0.55) {
        const ringB = (ringA + 1) % 3;
        state.arcs.push({ ring: ringB, angle: baseAngle, span: span * 0.9, vel, grazed: false, phased: false, life: 5.5 });
      }
    }
  }

  function spawnPickup() {
    const r = Math.floor(Math.random() * 3);
    const ang = normAngle(state.angle + state.dir * (1.1 + Math.random() * 1.8));
    state.pickups.push({ ring: r, angle: ang, life: 7.5 });
  }

  function spawnSweep() {
    const ang = normAngle(state.angle + state.dir * 0.8);
    state.sweeps.push({ angle: ang, charge: 0.85, fire: 0.28, phased: false });
  }

  function spawnDrone() {
    const r = Math.floor(Math.random() * 3);
    const ang = normAngle(state.angle + Math.PI);
    state.drones.push({ ring: r, angle: ang, vel: -state.dir * 1.25, life: 5.0 });
  }

  function handleDamage() {
    if (state.invulnTimer > 0) return;
    state.shields -= 1;
    state.combo = 1;
    state.invulnTimer = 1.05;
    sfxHit();
    addCallout('SHIELD HIT!', '#fb7185');
    if (state.shields <= 0) {
      finishRun(false);
    }
  }

  function finishRun(won) {
    state.running = false;
    state.ended = true;

    if (state.mode === 'sector') {
      const sec = SECTORS[state.sectorIdx];
      if (won) {
        const shieldBonus = state.shields * 300;
        state.score += shieldBonus;
        const stars = state.shields === 3 ? 3 : state.shields === 2 ? 2 : 1;
        state.stars[String(sec.id)] = Math.max(state.stars[String(sec.id)] || 0, stars);
        if (sec.id >= state.unlocked && sec.id < SECTORS.length) {
          state.unlocked = Math.max(state.unlocked, sec.id + 1);
        }
        if (state.score > state.bestSectorScore) state.bestSectorScore = state.score;
        writeSave();
        sfxWin();

        el.resultEyebrow.textContent = sec.id === SECTORS.length ? 'ALL 8 SECTORS CLEARED' : `SECTOR ${sec.id} COMPLETE`;
        el.resultTitle.textContent = sec.id === SECTORS.length ? 'Hypernova Conquered!' : `${sec.name} Cleared!`;
        el.resultRank.textContent = stars === 3 ? 'RANK S · ★★★' : stars === 2 ? 'RANK A · ★★☆' : 'RANK B · ★☆☆';
        el.resultCopy.textContent = `Shield Integrity Bonus +${shieldBonus} pts!`;
        el.btnResultNext.textContent = sec.id === SECTORS.length ? 'Try Endless Orbit' : 'Next Sector →';
        el.btnResultNext.dataset.act = sec.id === SECTORS.length ? 'endless' : 'next';
      } else {
        if (state.score > state.bestSectorScore) state.bestSectorScore = state.score;
        writeSave();
        el.resultEyebrow.textContent = 'SHIELDS DEPLETED';
        el.resultTitle.textContent = 'Orbit Lost';
        el.resultRank.textContent = 'RECOVERING';
        el.resultCopy.textContent = `Survived ${state.elapsed.toFixed(1)}s of ${sec.duration}s in ${sec.name}.`;
        el.btnResultNext.textContent = 'Retry Sector';
        el.btnResultNext.dataset.act = 'retry';
      }
    } else {
      if (state.score > state.bestEndless) state.bestEndless = state.score;
      writeSave();
      el.resultEyebrow.textContent = 'ENDLESS ORBIT COMPLETE';
      el.resultTitle.textContent = state.score >= state.bestEndless && state.score > 0 ? 'New Endless Record!' : 'Orbit Ended';
      el.resultRank.textContent = `${state.elapsed.toFixed(1)}s SURVIVED`;
      el.resultCopy.textContent = `Collected ${state.shards} shards and executed ${state.perfectPhases} Perfect Phases.`;
      el.btnResultNext.textContent = 'Play Endless Again';
      el.btnResultNext.dataset.act = 'retry';
    }

    el.resScore.textContent = String(Math.floor(state.score));
    el.resShards.textContent = String(state.shards);
    el.resPhases.textContent = String(state.perfectPhases);
    el.overlayResult.classList.remove('hidden');
    updateHud();
  }

  function startGame(mode, sectorIdx = 0) {
    state.mode = mode;
    state.sectorIdx = Math.max(0, Math.min(SECTORS.length - 1, sectorIdx));
    state.running = true;
    state.paused = false;
    state.ended = false;
    state.elapsed = 0;
    state.score = 0;
    state.shards = 0;
    state.perfectPhases = 0;
    state.combo = 1;
    state.shields = 3;
    state.ring = 1;
    state.visualRadius = RING_RADII[1];
    state.angle = -Math.PI / 2;
    state.dir = 1;
    state.phaseTimer = 0;
    state.phaseCooldown = 0;
    state.invulnTimer = 0;
    state.trail = [];
    state.arcs = [];
    state.sweeps = [];
    state.drones = [];
    state.pickups = [];
    state.callouts = [];
    state.spawnTimer = 0.6;
    state.sweepTimer = 4.0;
    state.pickupTimer = 0.6;

    el.overlayStart.classList.add('hidden');
    el.overlayPause.classList.add('hidden');
    el.overlayResult.classList.add('hidden');
    spawnPickup();
    updateHud();
  }

  function updateHud() {
    const cleared = Object.keys(state.stars).length;
    el.hudSectorsPill.textContent = `${cleared}/${SECTORS.length}`;
    el.startSummary.textContent = `Sectors Cleared: ${cleared}/${SECTORS.length} · Endless Best: ${Math.floor(state.bestEndless)}`;

    el.hudSector.textContent = state.mode === 'sector' ? `${SECTORS[state.sectorIdx].id} / ${SECTORS.length}` : '∞';
    el.hudShields.textContent = '♦'.repeat(Math.max(0, state.shields)) + '◇'.repeat(Math.max(0, 3 - state.shields));
    el.hudCombo.textContent = `×${state.combo}`;
    el.hudScore.textContent = String(Math.floor(state.score));
    el.hudBest.textContent = String(Math.floor(state.mode === 'endless' ? state.bestEndless : state.bestSectorScore));

    if (state.mode === 'sector') {
      const sec = SECTORS[state.sectorIdx];
      el.sectorName.textContent = `Sector ${sec.id} · ${sec.name}`;
      const rem = Math.max(0, sec.duration - state.elapsed);
      el.sectorTimer.textContent = `${rem.toFixed(1)}s remaining`;
      el.sectorProgressFill.style.width = `${Math.min(100, (state.elapsed / sec.duration) * 100)}%`;
    } else {
      el.sectorName.textContent = 'Endless Orbit';
      el.sectorTimer.textContent = `${state.elapsed.toFixed(1)}s elapsed`;
      el.sectorProgressFill.style.width = `${Math.min(100, (state.combo / 8) * 100)}%`;
    }

    el.ctrlPhase.classList.toggle('is-cooling', state.phaseCooldown > 0);
    el.phaseCdLabel.textContent = state.phaseCooldown > 0
      ? `RECHARGING ${state.phaseCooldown.toFixed(1)}s`
      : 'READY · SPACE';

    el.btnMute.textContent = state.muted ? 'Sound: Off' : 'Sound: On';
    el.btnMute.setAttribute('aria-pressed', String(state.muted));
  }

  function updateSimulation(dt) {
    state.elapsed += dt;
    state.score += dt * 15 * state.combo;

    if (state.phaseTimer > 0) state.phaseTimer = Math.max(0, state.phaseTimer - dt);
    if (state.phaseCooldown > 0) state.phaseCooldown = Math.max(0, state.phaseCooldown - dt);
    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);

    const speed = getCurrentSpeed() * (state.phaseTimer > 0 ? 1.5 : 1);
    state.angle = normAngle(state.angle + state.dir * speed * dt);

    const targetR = RING_RADII[state.ring];
    state.visualRadius += (targetR - state.visualRadius) * Math.min(1, dt * 18);

    state.trail.push({ x: 280 + Math.cos(state.angle) * state.visualRadius, y: 280 + Math.sin(state.angle) * state.visualRadius, life: 0.3 });
    for (let i = state.trail.length - 1; i >= 0; i--) {
      state.trail[i].life -= dt;
      if (state.trail[i].life <= 0) state.trail.splice(i, 1);
    }

    // Spawners
    const sec = SECTORS[state.sectorIdx];
    const spawnInterval = state.mode === 'sector' ? sec.spawnRate : Math.max(0.82, 1.75 - state.elapsed * 0.015);
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = spawnInterval;
      spawnBarrierWave();
      if ((state.mode === 'endless' && state.elapsed > 10) || sec.drones) {
        if (Math.random() < 0.35) spawnDrone();
      }
    }

    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      state.pickupTimer = 1.25;
      if (state.pickups.length < 4) spawnPickup();
    }

    if ((state.mode === 'endless' && state.elapsed > 8) || sec.sweeps) {
      state.sweepTimer -= dt;
      if (state.sweepTimer <= 0) {
        state.sweepTimer = state.mode === 'endless' ? Math.max(2.6, 4.6 - state.elapsed * 0.03) : 4.2;
        spawnSweep();
      }
    }

    // Update Pickups
    for (let i = state.pickups.length - 1; i >= 0; i--) {
      const p = state.pickups[i];
      p.life -= dt;
      if (p.life <= 0) { state.pickups.splice(i, 1); continue; }
      const pr = RING_RADII[p.ring];
      if (Math.abs(state.visualRadius - pr) < 22 && angDist(state.angle, p.angle) < 0.19) {
        state.shards += 1;
        state.combo = Math.min(8, 1 + Math.floor(state.shards / 3));
        const pts = 80 * state.combo;
        state.score += pts;
        if (state.shards % 15 === 0 && state.shields < 3) {
          state.shields += 1;
          addCallout('+1 SHIELD!', '#38bdf8');
        } else {
          addCallout(`+${pts}`, '#a3e635');
        }
        sfxShard(state.combo);
        state.pickups.splice(i, 1);
      }
    }

    // Update Barrier Arcs
    for (let i = state.arcs.length - 1; i >= 0; i--) {
      const arc = state.arcs[i];
      arc.life -= dt;
      arc.angle = normAngle(arc.angle + arc.vel * dt);
      if (arc.life <= 0) { state.arcs.splice(i, 1); continue; }

      const ar = RING_RADII[arc.ring];
      const ad = angDist(state.angle, arc.angle);
      const radialClose = Math.abs(state.visualRadius - ar) < 18;
      if (radialClose && ad < arc.span * 0.5 + 0.06) {
        if (state.phaseTimer > 0) {
          if (!arc.phased) {
            arc.phased = true;
            state.perfectPhases += 1;
            state.score += 250;
            addCallout('PERFECT PHASE +250', '#a3e635');
          }
        } else {
          handleDamage();
        }
      } else if (!arc.grazed && !radialClose && Math.abs(state.visualRadius - ar) < 42 && ad < arc.span * 0.5) {
        arc.grazed = true;
        state.score += 120;
        addCallout('GRAZE +120', '#38bdf8');
      }
    }

    // Update Drones
    for (let i = state.drones.length - 1; i >= 0; i--) {
      const dr = state.drones[i];
      dr.life -= dt;
      dr.angle = normAngle(dr.angle + dr.vel * dt);
      if (dr.life <= 0) { state.drones.splice(i, 1); continue; }
      const drR = RING_RADII[dr.ring];
      if (Math.abs(state.visualRadius - drR) < 18 && angDist(state.angle, dr.angle) < 0.14) {
        if (state.phaseTimer > 0) {
          state.perfectPhases += 1;
          state.score += 250;
          addCallout('PERFECT PHASE +250', '#a3e635');
          state.drones.splice(i, 1);
        } else {
          handleDamage();
        }
      }
    }

    // Update Pulse Sweeps
    for (let i = state.sweeps.length - 1; i >= 0; i--) {
      const sw = state.sweeps[i];
      if (sw.charge > 0) {
        sw.charge -= dt;
      } else {
        sw.fire -= dt;
        if (angDist(state.angle, sw.angle) < 0.12) {
          if (state.phaseTimer > 0) {
            if (!sw.phased) {
              sw.phased = true;
              state.perfectPhases += 1;
              state.score += 250;
              addCallout('PERFECT PHASE +250', '#a3e635');
            }
          } else {
            handleDamage();
          }
        }
        if (sw.fire <= 0) state.sweeps.splice(i, 1);
      }
    }

    // Callouts
    for (let i = state.callouts.length - 1; i >= 0; i--) {
      state.callouts[i].life -= dt;
      state.callouts[i].y -= dt * 24;
      if (state.callouts[i].life <= 0) state.callouts.splice(i, 1);
    }

    if (state.mode === 'sector' && state.elapsed >= sec.duration && !state.ended) {
      finishRun(true);
    }
  }

  function renderArena() {
    const ctx = el.canvas.getContext('2d');
    const W = 560, H = 560, CX = 280, CY = 280;
    ctx.clearRect(0, 0, W, H);

    // Subtle concentric rings
    RING_RADII.forEach((r, idx) => {
      ctx.strokeStyle = idx === state.ring ? 'rgba(56, 189, 248, 0.5)' : 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = idx === state.ring ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(CX, CY, r, 0, TAU);
      ctx.stroke();
    });

    // Core star
    const pulse = 18 + Math.sin(state.elapsed * 4) * 2.5;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.beginPath();
    ctx.arc(CX, CY, pulse + 10, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(CX, CY, 11, 0, TAU);
    ctx.fill();

    // Sweeps
    for (const sw of state.sweeps) {
      const ex = CX + Math.cos(sw.angle) * 240;
      const ey = CY + Math.sin(sw.angle) * 240;
      ctx.save();
      if (sw.charge > 0) {
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
      } else {
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 10;
        ctx.shadowColor = '#fb7185';
        ctx.shadowBlur = 16;
      }
      ctx.beginPath();
      ctx.moveTo(CX + Math.cos(sw.angle) * 45, CY + Math.sin(sw.angle) * 45);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.restore();
    }

    // Barrier Arcs
    for (const arc of state.arcs) {
      const r = RING_RADII[arc.ring];
      ctx.save();
      ctx.strokeStyle = arc.phased ? '#a3e635' : '#fb7185';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.shadowColor = arc.phased ? '#a3e635' : '#fb7185';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(CX, CY, r, arc.angle - arc.span * 0.5, arc.angle + arc.span * 0.5);
      ctx.stroke();
      ctx.restore();
    }

    // Drones
    for (const dr of state.drones) {
      const x = CX + Math.cos(dr.angle) * RING_RADII[dr.ring];
      const y = CY + Math.sin(dr.angle) * RING_RADII[dr.ring];
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ffe4e6';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Pickups (Shards)
    for (const p of state.pickups) {
      const x = CX + Math.cos(p.angle) * RING_RADII[p.ring];
      const y = CY + Math.sin(p.angle) * RING_RADII[p.ring];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(state.elapsed * 3);
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -9); ctx.lineTo(8, 0); ctx.lineTo(0, 9); ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Player Trail
    for (const tr of state.trail) {
      ctx.fillStyle = state.phaseTimer > 0 ? `rgba(163, 230, 53, ${tr.life * 2})` : `rgba(56, 189, 248, ${tr.life * 1.8})`;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, 5.5, 0, TAU);
      ctx.fill();
    }

    // Player Core
    const px = CX + Math.cos(state.angle) * state.visualRadius;
    const py = CY + Math.sin(state.angle) * state.visualRadius;
    const blink = state.invulnTimer > 0 && Math.floor(state.invulnTimer * 18) % 2 === 0;
    if (!blink) {
      ctx.save();
      ctx.fillStyle = state.phaseTimer > 0 ? '#f8fafc' : '#a3e635';
      ctx.shadowColor = state.phaseTimer > 0 ? '#ffffff' : '#a3e635';
      ctx.shadowBlur = state.phaseTimer > 0 ? 22 : 14;
      ctx.beginPath();
      ctx.arc(px, py, state.phaseTimer > 0 ? 12 : 10, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    // Floating Callouts
    ctx.font = '800 14px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const c of state.callouts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, c.life * 1.4));
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
    }
    ctx.globalAlpha = 1;
  }

  function renderSectorsModal() {
    el.sectorsGrid.innerHTML = '';
    SECTORS.forEach((s, idx) => {
      const unlocked = s.id <= state.unlocked;
      const earned = state.stars[String(s.id)] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'op-sector-card';
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <span>SECTOR ${s.id} · ${s.duration}s</span>
        <strong>${s.name}</strong>
        <div style="color:#a3e635">${unlocked ? '★'.repeat(earned) + '☆'.repeat(3 - earned) : '🔒 Locked'}</div>
      `;
      btn.addEventListener('click', () => {
        el.modalSectors.classList.add('hidden');
        startGame('sector', idx);
      });
      el.sectorsGrid.appendChild(btn);
    });
  }

  function togglePause(force) {
    if (!state.running || state.ended) return;
    state.paused = typeof force === 'boolean' ? force : !state.paused;
    el.overlayPause.classList.toggle('hidden', !state.paused);
  }

  function toggleMute() {
    state.muted = !state.muted;
    writeSave();
    updateHud();
  }

  // --- Controls ---
  el.ctrlIn.addEventListener('click', () => shiftRing(-1));
  el.ctrlOut.addEventListener('click', () => shiftRing(1));
  el.ctrlPhase.addEventListener('click', triggerPhaseFlip);

  // Touch swipe on canvas
  let touchStartY = null;
  el.canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length > 0) touchStartY = e.touches[0].clientY;
  }, { passive: true });
  el.canvas.addEventListener('touchend', (e) => {
    if (touchStartY === null || e.changedTouches.length === 0) return;
    const dy = e.changedTouches[0].clientY - touchStartY;
    touchStartY = null;
    if (Math.abs(dy) < 18) triggerPhaseFlip();
    else if (dy < 0) shiftRing(-1);
    else shiftRing(1);
  });

  el.btnPlaySectors.addEventListener('click', () => startGame('sector', Math.min(state.unlocked - 1, SECTORS.length - 1)));
  el.btnPlayEndless.addEventListener('click', () => startGame('endless', 0));
  el.btnStartHowto.addEventListener('click', () => el.modalHowto.classList.remove('hidden'));
  el.btnHowto.addEventListener('click', () => el.modalHowto.classList.remove('hidden'));
  el.btnSectors.addEventListener('click', () => { renderSectorsModal(); el.modalSectors.classList.remove('hidden'); });
  el.btnMute.addEventListener('click', toggleMute);
  el.btnPause.addEventListener('click', () => togglePause());
  el.btnRestart.addEventListener('click', () => startGame(state.mode, state.sectorIdx));

  el.btnResume.addEventListener('click', () => togglePause(false));
  el.btnPauseRestart.addEventListener('click', () => startGame(state.mode, state.sectorIdx));
  el.btnPauseMenu.addEventListener('click', () => {
    state.running = false;
    state.paused = false;
    el.overlayPause.classList.add('hidden');
    el.overlayStart.classList.remove('hidden');
  });

  el.btnResultNext.addEventListener('click', () => {
    const act = el.btnResultNext.dataset.act;
    if (act === 'next') startGame('sector', state.sectorIdx + 1);
    else if (act === 'endless') startGame('endless', 0);
    else startGame(state.mode, state.sectorIdx);
  });
  el.btnResultReplay.addEventListener('click', () => startGame(state.mode, state.sectorIdx));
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
    if (k === 'r') { startGame(state.mode, state.sectorIdx); return; }
    if (state.paused) return;

    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    if (k === 'arrowup' || k === 'w') shiftRing(-1);
    else if (k === 'arrowdown' || k === 's') shiftRing(1);
    else if (k === ' ' || k === 'arrowleft' || k === 'arrowright' || k === 'a' || k === 'd') triggerPhaseFlip();
  });

  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    if (state.running && !state.paused && !state.ended) {
      updateSimulation(dt);
      updateHud();
    }
    renderArena();
    requestAnimationFrame(frame);
  }

  window.__verifyGame = () => ({
    sectors: SECTORS.length,
    rings: RING_RADII.length,
    angDistCheck: Math.abs(angDist(0.1, TAU - 0.1) - 0.2) < 1e-6
  });

  updateHud();
  requestAnimationFrame(frame);
})();
