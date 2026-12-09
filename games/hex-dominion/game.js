(() => {
  'use strict';

  const STORAGE_KEY = 'mv_hex_dominion_v1';

  const FACTION = { NEUTRAL: 0, PLAYER: 1, AI: 2 };
  const TERRAIN = { PLAINS: 'plains', SPIRE: 'spire', BASTION: 'bastion', CITADEL: 'citadel' };
  const DEF_BONUS = { plains: 0, spire: 1, bastion: 2, citadel: 2 };
  const INCOME = { plains: 0, spire: 2, bastion: 0, citadel: 3 };

  const HEX_DIRS = [
    [1, 0], [1, -1], [0, -1],
    [-1, 0], [-1, 1], [0, 1]
  ];

  // Build balanced handcrafted campaigns procedurally from deterministic layouts
  function buildRectMap(cols, rows, options = {}) {
    const tiles = [];
    const chasms = new Set((options.chasms || []).map(([q, r]) => `${q},${r}`));
    const spires = new Set((options.spires || []).map(([q, r]) => `${q},${r}`));
    const bastions = new Set((options.bastions || []).map(([q, r]) => `${q},${r}`));

    for (let r = 0; r < rows; r++) {
      const qOffset = -Math.floor(r / 2);
      for (let col = 0; col < cols; col++) {
        const q = col + qOffset;
        const key = `${q},${r}`;
        if (chasms.has(key)) continue;
        let terrain = TERRAIN.PLAINS;
        if (spires.has(key)) terrain = TERRAIN.SPIRE;
        if (bastions.has(key)) terrain = TERRAIN.BASTION;
        tiles.push({ q, r, terrain, owner: FACTION.NEUTRAL, str: terrain === TERRAIN.SPIRE ? 2 : 1 });
      }
    }

    const findTile = (q, r) => tiles.find((t) => t.q === q && t.r === r);
    const pCit = findTile(options.pStart[0], options.pStart[1]) || tiles[0];
    const aCit = findTile(options.aStart[0], options.aStart[1]) || tiles[tiles.length - 1];

    pCit.terrain = TERRAIN.CITADEL;
    pCit.owner = FACTION.PLAYER;
    pCit.str = options.pStr || 6;

    aCit.terrain = TERRAIN.CITADEL;
    aCit.owner = FACTION.AI;
    aCit.str = options.aStr || 5;

    for (const [q, r, s] of (options.pExtra || [])) {
      const t = findTile(q, r);
      if (t) { t.owner = FACTION.PLAYER; t.str = s; }
    }
    for (const [q, r, s] of (options.aExtra || [])) {
      const t = findTile(q, r);
      if (t) { t.owner = FACTION.AI; t.str = s; }
    }
    return tiles;
  }

  const CAMPAIGNS = [
    {
      id: 1,
      name: 'First Crossing',
      parTurns: 7,
      aiDiff: 'easy',
      tutorial: true,
      build: () => buildRectMap(5, 3, {
        pStart: [0, 1], aStart: [4, 1], pStr: 6, aStr: 4,
        spires: [[2, 1], [1, 0]],
        chasms: [[2, 0]],
        pExtra: [[1, 1, 3]],
        aExtra: [[3, 1, 2]]
      })
    },
    {
      id: 2,
      name: 'Twin Spires',
      parTurns: 9,
      aiDiff: 'easy',
      build: () => buildRectMap(5, 4, {
        pStart: [0, 1], aStart: [3, 2], pStr: 6, aStr: 5,
        spires: [[2, 0], [1, 3], [2, 1]],
        chasms: [[2, 2]],
        pExtra: [[1, 1, 3]],
        aExtra: [[2, 3, 3]]
      })
    },
    {
      id: 3,
      name: 'The Chokepoint',
      parTurns: 10,
      aiDiff: 'normal',
      build: () => buildRectMap(6, 4, {
        pStart: [0, 1], aStart: [4, 2], pStr: 7, aStr: 6,
        spires: [[2, 1], [2, 2], [4, 0]],
        bastions: [[3, 1]],
        chasms: [[2, 0], [1, 3]],
        pExtra: [[1, 1, 4]],
        aExtra: [[3, 2, 4]]
      })
    },
    {
      id: 4,
      name: 'Iron Ring',
      parTurns: 11,
      aiDiff: 'normal',
      build: () => buildRectMap(6, 5, {
        pStart: [0, 2], aStart: [3, 2], pStr: 7, aStr: 7,
        spires: [[2, 0], [1, 4], [4, 1], [2, 2]],
        chasms: [[1, 2], [2, 3]],
        pExtra: [[0, 1, 3], [-1, 3, 3]],
        aExtra: [[4, 2, 3], [3, 1, 3]]
      })
    },
    {
      id: 5,
      name: 'Broken Bridges',
      parTurns: 12,
      aiDiff: 'normal',
      build: () => buildRectMap(6, 5, {
        pStart: [0, 0], aStart: [3, 4], pStr: 8, aStr: 7,
        spires: [[3, 0], [0, 4], [2, 2]],
        bastions: [[1, 2], [3, 2]],
        chasms: [[2, 1], [1, 3]],
        pExtra: [[1, 0, 4]],
        aExtra: [[2, 4, 4]]
      })
    },
    {
      id: 6,
      name: 'Obsidian Fortress',
      parTurns: 12,
      aiDiff: 'normal',
      build: () => buildRectMap(6, 5, {
        pStart: [-1, 2], aStart: [4, 2], pStr: 8, aStr: 8,
        spires: [[1, 1], [1, 3], [3, 1], [3, 3]],
        bastions: [[3, 2]],
        chasms: [[2, 0], [2, 4]],
        pExtra: [[0, 2, 4]],
        aExtra: [[4, 1, 4], [3, 2, 4]]
      })
    },
    {
      id: 7,
      name: 'Three Fronts',
      parTurns: 13,
      aiDiff: 'hard',
      build: () => buildRectMap(7, 5, {
        pStart: [-1, 2], aStart: [5, 2], pStr: 8, aStr: 8,
        spires: [[2, 0], [2, 2], [1, 4], [4, 1]],
        bastions: [[3, 2]],
        chasms: [[2, 1], [2, 3]],
        pExtra: [[0, 1, 4], [0, 3, 3]],
        aExtra: [[4, 2, 4], [5, 1, 4]]
      })
    },
    {
      id: 8,
      name: 'Shattered Crown',
      parTurns: 14,
      aiDiff: 'hard',
      build: () => buildRectMap(7, 5, {
        pStart: [0, 1], aStart: [4, 3], pStr: 8, aStr: 9,
        spires: [[3, 0], [1, 4], [3, 2], [5, 0], [0, 4]],
        bastions: [[2, 2]],
        chasms: [[2, 1], [3, 3]],
        pExtra: [[1, 1, 4], [0, 2, 4]],
        aExtra: [[4, 2, 4], [3, 4, 4]]
      })
    },
    {
      id: 9,
      name: 'Crimson Bastion',
      parTurns: 15,
      aiDiff: 'hard',
      build: () => buildRectMap(7, 6, {
        pStart: [-1, 2], aStart: [4, 3], pStr: 9, aStr: 9,
        spires: [[1, 1], [3, 1], [1, 4], [3, 4], [2, 2]],
        bastions: [[3, 2], [3, 3]],
        chasms: [[2, 0], [2, 5]],
        pExtra: [[0, 2, 5], [-1, 3, 4]],
        aExtra: [[4, 2, 5], [3, 3, 5]]
      })
    },
    {
      id: 10,
      name: 'Imperial Summit',
      parTurns: 16,
      aiDiff: 'hard',
      build: () => buildRectMap(7, 6, {
        pStart: [0, 0], aStart: [4, 5], pStr: 9, aStr: 10,
        spires: [[4, 0], [-1, 4], [2, 2], [2, 3], [5, 2]],
        bastions: [[3, 3], [1, 2]],
        chasms: [[2, 1], [1, 4]],
        pExtra: [[1, 0, 5], [0, 1, 4]],
        aExtra: [[3, 5, 5], [4, 4, 5]]
      })
    }
  ];

  function buildSkirmishMap(sizeKey) {
    const cfg = sizeKey === 'small'
      ? { cols: 5, rows: 4, pStart: [0, 1], aStart: [3, 2] }
      : sizeKey === 'large'
        ? { cols: 7, rows: 6, pStart: [-1, 2], aStart: [4, 3] }
        : { cols: 6, rows: 5, pStart: [0, 2], aStart: [3, 2] };

    const tiles = buildRectMap(cfg.cols, cfg.rows, { pStart: cfg.pStart, aStart: cfg.aStart, pStr: 7, aStr: 7 });
    // Randomly sprinkle 3-5 spires and 2 bastions symmetrically-ish
    const candidates = tiles.filter((t) => t.terrain === TERRAIN.PLAINS);
    const spireTarget = sizeKey === 'small' ? 3 : sizeKey === 'large' ? 5 : 4;
    for (let i = 0; i < spireTarget && candidates.length > 0; i++) {
      const idx = Math.floor((candidates.length / spireTarget) * i + Math.random() * 2) % candidates.length;
      const pick = candidates.splice(idx, 1)[0];
      pick.terrain = TERRAIN.SPIRE;
      pick.str = 2;
    }
    if (candidates.length > 2) {
      candidates[Math.floor(candidates.length / 2)].terrain = TERRAIN.BASTION;
    }
    return tiles;
  }

  // --- Audio ---
  let audioCtx = null;
  function tone(freq, dur = 0.09, type = 'triangle', vol = 0.08, delay = 0) {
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
  const sfxSelect = () => tone(420, 0.05, 'sine', 0.06);
  const sfxCapture = () => { tone(520, 0.09, 'triangle', 0.09, 0); tone(680, 0.12, 'triangle', 0.08, 0.05); };
  const sfxBuild = () => tone(360, 0.1, 'triangle', 0.08);
  const sfxWin = () => { tone(523, 0.12, 'triangle', 0.1, 0); tone(659, 0.12, 'triangle', 0.1, 0.1); tone(784, 0.25, 'sine', 0.12, 0.2); };
  const sfxLose = () => { tone(240, 0.16, 'sawtooth', 0.08, 0); tone(175, 0.28, 'sawtooth', 0.08, 0.15); };

  // --- Persistence ---
  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        return {
          unlocked: Math.max(1, Number(d.unlocked) || 1),
          stars: d.stars && typeof d.stars === 'object' ? d.stars : {},
          bestScore: Number(d.bestScore) || 0,
          muted: Boolean(d.muted)
        };
      }
    } catch (_) {}
    return { unlocked: 1, stars: {}, bestScore: 0, muted: false };
  }

  function writeSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        unlocked: state.unlocked,
        stars: state.stars,
        bestScore: state.bestScore,
        muted: state.muted
      }));
    } catch (_) {}
  }

  const saved = loadSave();
  const state = {
    unlocked: saved.unlocked,
    stars: saved.stars,
    bestScore: saved.bestScore,
    muted: saved.muted,
    mode: 'campaign',
    campaignIdx: 0,
    aiDiff: 'easy',
    skirmishSize: 'medium',
    started: false,
    paused: false,
    ended: false,
    turn: 1,
    ap: 3,
    playerPower: 4,
    aiPower: 4,
    pulseCooldown: 0,
    activeCmd: 'move',
    selectedKey: null,
    tiles: [],
    undoStack: [],
    score: 0
  };

  // --- DOM ---
  const el = {
    svg: document.getElementById('hex-svg'),
    hudTurn: document.getElementById('hud-turn'),
    hudAp: document.getElementById('hud-ap'),
    hudPower: document.getElementById('hud-power'),
    hudSpires: document.getElementById('hud-spires'),
    hudScore: document.getElementById('hud-score'),
    hudCampPill: document.getElementById('hud-camp-pill'),
    stageTag: document.getElementById('stage-tag'),
    stageTitle: document.getElementById('stage-title'),
    tutBanner: document.getElementById('tutorial-banner'),
    tutText: document.getElementById('tutorial-text'),
    battleLog: document.getElementById('battle-log'),
    inspector: document.getElementById('inspector-box'),
    pulseMeta: document.getElementById('pulse-meta'),
    btnUndo: document.getElementById('btn-undo'),
    btnPause: document.getElementById('btn-pause'),
    btnRestart: document.getElementById('btn-restart'),
    btnEndTurn: document.getElementById('btn-end-turn'),
    btnMute: document.getElementById('btn-mute'),
    btnCampaigns: document.getElementById('btn-campaigns'),
    btnSkirmishSetup: document.getElementById('btn-skirmish-setup'),
    btnHowto: document.getElementById('btn-howto'),
    overlayStart: document.getElementById('overlay-start'),
    overlayPause: document.getElementById('overlay-pause'),
    overlayResult: document.getElementById('overlay-result'),
    startSummary: document.getElementById('start-summary'),
    btnStartCamp: document.getElementById('btn-start-campaign'),
    btnStartSkirmish: document.getElementById('btn-start-skirmish'),
    btnStartRules: document.getElementById('btn-start-rules'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseRestart: document.getElementById('btn-pause-restart'),
    btnPauseMenu: document.getElementById('btn-pause-menu'),
    resultEyebrow: document.getElementById('result-eyebrow'),
    resultTitle: document.getElementById('result-title'),
    resultStars: document.getElementById('result-stars'),
    resultCopy: document.getElementById('result-copy'),
    resTurns: document.getElementById('res-turns'),
    resTiles: document.getElementById('res-tiles'),
    resScore: document.getElementById('res-score'),
    btnResultNext: document.getElementById('btn-result-next'),
    btnResultReplay: document.getElementById('btn-result-replay'),
    btnResultMenu: document.getElementById('btn-result-menu'),
    modalCampaigns: document.getElementById('modal-campaigns'),
    campaignsGrid: document.getElementById('campaigns-grid'),
    modalSkirmish: document.getElementById('modal-skirmish'),
    skirmishSize: document.getElementById('skirmish-size'),
    skirmishDiff: document.getElementById('skirmish-diff'),
    btnLaunchSkirmish: document.getElementById('btn-launch-skirmish'),
    modalRules: document.getElementById('modal-rules')
  };

  function tileKey(t) { return `${t.q},${t.r}`; }
  function getTile(q, r) { return state.tiles.find((t) => t.q === q && t.r === r); }
  function getTileByKey(key) { return state.tiles.find((t) => tileKey(t) === key); }
  function getNeighbors(t) {
    return HEX_DIRS.map(([dq, dr]) => getTile(t.q + dq, t.r + dr)).filter(Boolean);
  }

  function pushUndo() {
    state.undoStack.push({
      ap: state.ap,
      playerPower: state.playerPower,
      pulseCooldown: state.pulseCooldown,
      score: state.score,
      tiles: state.tiles.map((t) => ({ ...t }))
    });
    el.btnUndo.disabled = false;
  }

  function undoTurnAction() {
    if (!state.started || state.paused || state.ended || state.undoStack.length === 0) return;
    const snap = state.undoStack.pop();
    state.ap = snap.ap;
    state.playerPower = snap.playerPower;
    state.pulseCooldown = snap.pulseCooldown;
    state.score = snap.score;
    state.tiles = snap.tiles;
    state.selectedKey = null;
    el.btnUndo.disabled = state.undoStack.length === 0;
    logMsg('Last action undone.');
    renderAll();
  }

  function logMsg(msg) {
    el.battleLog.textContent = msg;
  }

  function setCommand(cmd) {
    state.activeCmd = cmd;
    document.querySelectorAll('.hd-cmd-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.cmd === cmd);
    });
  }

  function checkVictoryOrDefeat(fromTurnStart = false) {
    const pCit = state.tiles.some((t) => t.terrain === TERRAIN.CITADEL && t.owner === FACTION.PLAYER);
    const aCit = state.tiles.some((t) => t.terrain === TERRAIN.CITADEL && t.owner === FACTION.AI);
    const pAny = state.tiles.some((t) => t.owner === FACTION.PLAYER);
    const aAny = state.tiles.some((t) => t.owner === FACTION.AI);

    if (!aCit || !aAny) {
      endBattle(true, 'Enemy Citadel Captured!');
      return true;
    }
    if (!pCit || !pAny) {
      endBattle(false, 'Your Citadel Has Fallen.');
      return true;
    }

    if (fromTurnStart) {
      const econTiles = state.tiles.filter((t) => t.terrain === TERRAIN.SPIRE || t.terrain === TERRAIN.CITADEL);
      const pEcon = econTiles.filter((t) => t.owner === FACTION.PLAYER).length;
      if (econTiles.length > 0 && pEcon / econTiles.length >= 0.7) {
        endBattle(true, 'Energy Spire Dominance (70%+) Achieved!');
        return true;
      }
    }
    return false;
  }

  function endBattle(won, reason) {
    if (state.ended) return;
    state.ended = true;
    const pTiles = state.tiles.filter((t) => t.owner === FACTION.PLAYER).length;

    if (won) {
      const turnBonus = Math.max(0, 15 - state.turn) * 60;
      state.score += 500 + turnBonus + pTiles * 25;
      if (state.score > state.bestScore) state.bestScore = state.score;

      let stars = 1;
      if (state.mode === 'campaign') {
        const camp = CAMPAIGNS[state.campaignIdx];
        stars = state.turn <= camp.parTurns ? 3 : state.turn <= camp.parTurns + 4 ? 2 : 1;
        state.stars[String(camp.id)] = Math.max(state.stars[String(camp.id)] || 0, stars);
        if (camp.id >= state.unlocked && camp.id < CAMPAIGNS.length) {
          state.unlocked = Math.max(state.unlocked, camp.id + 1);
        }
      } else {
        stars = state.turn <= 12 ? 3 : state.turn <= 18 ? 2 : 1;
      }
      writeSave();
      sfxWin();

      el.resultEyebrow.textContent = state.mode === 'campaign' ? `CAMPAIGN ${CAMPAIGNS[state.campaignIdx].id} VICTORY` : 'SKIRMISH VICTORY';
      el.resultTitle.textContent = 'Dominion Secured!';
      el.resultStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      el.resultCopy.textContent = reason;
      el.btnResultNext.textContent = (state.mode === 'campaign' && state.campaignIdx + 1 < CAMPAIGNS.length)
        ? 'Next Campaign →' : 'New Skirmish';
    } else {
      sfxLose();
      el.resultEyebrow.textContent = 'DEFEAT';
      el.resultTitle.textContent = 'Vanguard Overwhelmed';
      el.resultStars.textContent = '☆☆☆';
      el.resultCopy.textContent = reason;
      el.btnResultNext.textContent = 'Retry Battle';
    }

    el.resTurns.textContent = String(state.turn);
    el.resTiles.textContent = String(pTiles);
    el.resScore.textContent = String(state.score);
    el.overlayResult.classList.remove('hidden');
    renderHud();
  }

  function resolveAttack(src, dst) {
    const atkPower = src.str - 1;
    const defTotal = dst.str + DEF_BONUS[dst.terrain];
    src.str = 1;
    if (atkPower > defTotal) {
      dst.owner = src.owner;
      dst.str = Math.max(1, atkPower - defTotal);
      return { captured: true, remaining: dst.str };
    } else {
      dst.str = Math.max(1, dst.str - Math.max(1, Math.floor(atkPower * 0.6)));
      return { captured: false, remaining: dst.str };
    }
  }

  function handleHexClick(tile) {
    if (!state.started || state.paused || state.ended) return;

    const key = tileKey(tile);

    // Command: Reinforce
    if (state.activeCmd === 'reinforce') {
      if (tile.owner !== FACTION.PLAYER) {
        logMsg('Select an Azure tile to reinforce.');
        return;
      }
      if (state.ap < 1 || state.playerPower < 3) {
        logMsg('Need 1 AP and 3 Power to Reinforce.');
        return;
      }
      pushUndo();
      state.ap -= 1;
      state.playerPower -= 3;
      tile.str += 3;
      state.score += 30;
      sfxBuild();
      logMsg(`Reinforced tile (+3 troops).`);
      setCommand('move');
      state.selectedKey = key;
      renderAll();
      return;
    }

    // Command: Fortify
    if (state.activeCmd === 'fortify') {
      if (tile.owner !== FACTION.PLAYER || tile.terrain !== TERRAIN.PLAINS) {
        logMsg('Select an Azure Plains tile to fortify into a Bastion.');
        return;
      }
      if (state.ap < 1 || state.playerPower < 4) {
        logMsg('Need 1 AP and 4 Power to Fortify.');
        return;
      }
      pushUndo();
      state.ap -= 1;
      state.playerPower -= 4;
      tile.terrain = TERRAIN.BASTION;
      state.score += 50;
      sfxBuild();
      logMsg('Bastion constructed (+2 Defense).');
      setCommand('move');
      state.selectedKey = key;
      renderAll();
      return;
    }

    // Command: Overcharge Pulse
    if (state.activeCmd === 'pulse') {
      if (tile.owner !== FACTION.PLAYER) {
        logMsg('Select an Azure tile as the Overcharge center.');
        return;
      }
      if (state.ap < 1 || state.pulseCooldown > 0) {
        logMsg('Overcharge Pulse is on cooldown or out of AP.');
        return;
      }
      pushUndo();
      state.ap -= 1;
      state.pulseCooldown = 4;
      tile.str += 2;
      let boosted = 1;
      for (const n of getNeighbors(tile)) {
        if (n.owner === FACTION.PLAYER) {
          n.str += 2;
          boosted += 1;
        }
      }
      state.score += boosted * 25;
      sfxCapture();
      logMsg(`Overcharge Pulse boosted ${boosted} Azure tile(s) by +2!`);
      setCommand('move');
      state.selectedKey = key;
      renderAll();
      return;
    }

    // Command: Move / Advance
    const selected = state.selectedKey ? getTileByKey(state.selectedKey) : null;
    if (selected && selected.owner === FACTION.PLAYER && selected !== tile) {
      const neighbors = getNeighbors(selected);
      if (neighbors.includes(tile)) {
        if (state.ap < 1) {
          logMsg('Out of Action Points — click End Turn.');
          return;
        }
        if (selected.str < 2) {
          logMsg('Need at least 2 troops on source tile to advance.');
          return;
        }
        pushUndo();
        state.ap -= 1;

        if (tile.owner === FACTION.PLAYER) {
          const moved = selected.str - 1;
          selected.str = 1;
          tile.str += moved;
          sfxSelect();
          logMsg(`Transferred ${moved} troops to friendly hex.`);
        } else {
          const res = resolveAttack(selected, tile);
          if (res.captured) {
            state.score += tile.terrain === TERRAIN.SPIRE ? 140 : tile.terrain === TERRAIN.CITADEL ? 350 : 75;
            sfxCapture();
            logMsg(`Captured hex with ${res.remaining} troops!`);
          } else {
            sfxBuild();
            logMsg(`Assault weakened defender to ${res.remaining}.`);
          }
        }
        state.selectedKey = tileKey(tile);
        renderAll();
        checkVictoryOrDefeat(false);
        return;
      }
    }

    state.selectedKey = key;
    sfxSelect();
    renderAll();
  }

  function runAiTurn() {
    // AI income
    let income = 0;
    for (const t of state.tiles) {
      if (t.owner === FACTION.AI) income += INCOME[t.terrain];
    }
    const diffMult = state.aiDiff === 'hard' ? 1.35 : state.aiDiff === 'easy' ? 0.75 : 1.0;
    state.aiPower += Math.max(2, Math.round(income * diffMult));

    const aiApMax = state.aiDiff === 'hard' ? 4 : 3;
    for (let step = 0; step < aiApMax; step++) {
      if (checkVictoryOrDefeat(false)) return;

      // Evaluate best attack/expansion
      let bestMove = null;
      let bestScore = -999;

      for (const src of state.tiles) {
        if (src.owner !== FACTION.AI || src.str < 2) continue;
        const atk = src.str - 1;
        for (const dst of getNeighbors(src)) {
          if (dst.owner === FACTION.AI) continue;
          const def = dst.str + DEF_BONUS[dst.terrain];
          if (atk > def) {
            let val = 20 + (atk - def);
            if (dst.terrain === TERRAIN.CITADEL) val += 500;
            else if (dst.terrain === TERRAIN.SPIRE) val += 120;
            else if (dst.owner === FACTION.PLAYER) val += 55;
            if (val > bestScore) {
              bestScore = val;
              bestMove = { src, dst };
            }
          }
        }
      }

      if (bestMove) {
        resolveAttack(bestMove.src, bestMove.dst);
      } else if (state.aiPower >= 3) {
        // Reinforce front-line AI tile (near player or spire)
        const aiTiles = state.tiles.filter((t) => t.owner === FACTION.AI);
        if (aiTiles.length === 0) break;
        aiTiles.sort((a, b) => {
          const aFront = getNeighbors(a).some((n) => n.owner !== FACTION.AI) ? 1 : 0;
          const bFront = getNeighbors(b).some((n) => n.owner !== FACTION.AI) ? 1 : 0;
          return bFront - aFront || a.str - b.str;
        });
        aiTiles[0].str += 3;
        state.aiPower -= 3;
      } else {
        break;
      }
    }
  }

  function endTurn() {
    if (!state.started || state.paused || state.ended) return;
    state.undoStack = [];
    el.btnUndo.disabled = true;

    runAiTurn();
    if (state.ended) return;

    // Advance to next Player turn
    state.turn += 1;
    state.ap = 3;
    if (state.pulseCooldown > 0) state.pulseCooldown -= 1;

    let income = 0;
    for (const t of state.tiles) {
      if (t.owner === FACTION.PLAYER) income += INCOME[t.terrain];
    }
    state.playerPower += Math.max(2, income);

    logMsg(`Turn ${state.turn}: +${Math.max(2, income)} Power collected.`);
    renderAll();
    checkVictoryOrDefeat(true);
  }

  // --- SVG Pointy-Top Hex Renderer ---
  function renderHexBoard() {
    const svg = el.svg;
    svg.innerHTML = '';

    const R = 36;
    const sqrt3 = Math.sqrt(3);
    const pts = state.tiles.map((t) => ({
      tile: t,
      x: R * sqrt3 * (t.q + t.r / 2),
      y: R * 1.5 * t.r
    }));

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of pts) {
      minX = Math.min(minX, p.x - R);
      maxX = Math.max(maxX, p.x + R);
      minY = Math.min(minY, p.y - R);
      maxY = Math.max(maxY, p.y + R);
    }
    const pad = 28;
    svg.setAttribute('viewBox', `${minX - pad} ${minY - pad} ${(maxX - minX) + pad * 2} ${(maxY - minY) + pad * 2}`);

    const selected = state.selectedKey ? getTileByKey(state.selectedKey) : null;
    const adjKeys = new Set(selected ? getNeighbors(selected).map((n) => tileKey(n)) : []);

    for (const { tile, x, y } of pts) {
      const k = tileKey(tile);
      const isSel = k === state.selectedKey;
      const canTarget = selected && selected.owner === FACTION.PLAYER && selected.str >= 2 && state.activeCmd === 'move' && adjKeys.has(k);

      const corners = [];
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 180) * (60 * i - 30);
        corners.push(`${(x + (R - 2) * Math.cos(ang)).toFixed(1)},${(y + (R - 2) * Math.sin(ang)).toFixed(1)}`);
      }

      let fill = '#1e293b';
      let stroke = '#475569';
      if (tile.owner === FACTION.PLAYER) { fill = '#0c4a6e'; stroke = '#38bdf8'; }
      else if (tile.owner === FACTION.AI) { fill = '#7f1d1d'; stroke = '#f43f5e'; }

      if (tile.terrain === TERRAIN.SPIRE && tile.owner === FACTION.NEUTRAL) {
        fill = '#064e3b'; stroke = '#10b981';
      }

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'hd-hex-group');
      g.setAttribute('data-q', String(tile.q));
      g.setAttribute('data-r', String(tile.r));

      const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      poly.setAttribute('class', 'hd-hex-poly');
      poly.setAttribute('points', corners.join(' '));
      poly.setAttribute('fill', fill);
      poly.setAttribute('stroke', isSel ? '#fde047' : canTarget ? '#34d399' : stroke);
      poly.setAttribute('stroke-width', isSel || canTarget ? '3.5' : '2');
      g.appendChild(poly);

      // Terrain Marker
      if (tile.terrain !== TERRAIN.PLAINS) {
        const icon = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        icon.setAttribute('x', String(x));
        icon.setAttribute('y', String(y - 9));
        icon.setAttribute('text-anchor', 'middle');
        icon.setAttribute('font-size', '13');
        icon.setAttribute('fill', tile.terrain === TERRAIN.SPIRE ? '#34d399' : '#d4a853');
        icon.textContent = tile.terrain === TERRAIN.CITADEL ? '♛' : tile.terrain === TERRAIN.SPIRE ? '◆' : '⛨';
        g.appendChild(icon);
      }

      // Strength Label
      const strText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      strText.setAttribute('x', String(x));
      strText.setAttribute('y', String(tile.terrain !== TERRAIN.PLAINS ? y + 13 : y + 6));
      strText.setAttribute('text-anchor', 'middle');
      strText.setAttribute('font-size', '16');
      strText.setAttribute('font-weight', '800');
      strText.setAttribute('fill', '#f8fafc');
      strText.textContent = String(tile.str);
      g.appendChild(strText);

      // Combat Outcome Tag on valid enemy/neutral adjacent targets
      if (canTarget && tile.owner !== FACTION.PLAYER) {
        const atk = selected.str - 1;
        const def = tile.str + DEF_BONUS[tile.terrain];
        const win = atk > def;
        const badge = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        badge.setAttribute('x', String(x));
        badge.setAttribute('y', String(y + 26));
        badge.setAttribute('text-anchor', 'middle');
        badge.setAttribute('font-size', '9.5');
        badge.setAttribute('font-weight', '800');
        badge.setAttribute('fill', win ? '#6ee7b7' : '#fda4af');
        badge.textContent = win ? `WIN (${atk - def})` : 'WEAKEN';
        g.appendChild(badge);
      }

      g.addEventListener('click', () => handleHexClick(tile));
      svg.appendChild(g);
    }
  }

  function renderInspector() {
    const t = state.selectedKey ? getTileByKey(state.selectedKey) : null;
    if (!t) {
      el.inspector.innerHTML = '<p class="hd-insp-empty">Click any hex tile to inspect faction, terrain defense, and attack preview.</p>';
      return;
    }
    const ownerName = t.owner === FACTION.PLAYER ? 'Azure Vanguard' : t.owner === FACTION.AI ? 'Crimson Syndicate' : 'Neutral';
    el.inspector.innerHTML = `
      <div class="hd-insp-row"><span>Faction</span><strong>${ownerName}</strong></div>
      <div class="hd-insp-row"><span>Terrain</span><strong>${t.terrain.toUpperCase()}</strong></div>
      <div class="hd-insp-row"><span>Garrison</span><strong>${t.str} Troops</strong></div>
      <div class="hd-insp-row"><span>Defense Bonus</span><strong>+${DEF_BONUS[t.terrain]}</strong></div>
      <div class="hd-insp-row"><span>Power Income</span><strong>+${INCOME[t.terrain]} / turn</strong></div>
    `;
  }

  function renderHud() {
    const econ = state.tiles.filter((t) => t.terrain === TERRAIN.SPIRE || t.terrain === TERRAIN.CITADEL);
    const pEcon = econ.filter((t) => t.owner === FACTION.PLAYER).length;
    const cleared = Object.keys(state.stars).length;

    el.hudTurn.textContent = String(state.turn);
    el.hudAp.textContent = `${state.ap} / 3`;
    el.hudPower.textContent = String(state.playerPower);
    el.hudSpires.textContent = `${pEcon} / ${econ.length}`;
    el.hudScore.textContent = String(state.score);
    el.hudCampPill.textContent = `${cleared}/${CAMPAIGNS.length}`;
    el.startSummary.textContent = `Campaigns Cleared: ${cleared}/${CAMPAIGNS.length} · Best Score: ${state.bestScore}`;

    el.pulseMeta.textContent = state.pulseCooldown === 0 ? '1 AP · +2 Adj (Ready)' : `Cooldown: ${state.pulseCooldown} turns`;
    document.getElementById('cmd-pulse').disabled = state.pulseCooldown > 0;
    document.getElementById('cmd-reinforce').disabled = state.playerPower < 3;
    document.getElementById('cmd-fortify').disabled = state.playerPower < 4;

    el.btnMute.textContent = state.muted ? 'Sound: Off' : 'Sound: On';
    el.btnMute.setAttribute('aria-pressed', String(state.muted));

    if (state.mode === 'campaign') {
      const c = CAMPAIGNS[state.campaignIdx];
      el.stageTag.textContent = `Campaign ${c.id} · ${c.aiDiff.toUpperCase()} AI`;
      el.stageTitle.textContent = c.name;
      el.tutBanner.classList.toggle('hidden', !c.tutorial || state.ended);
    } else {
      el.stageTag.textContent = `Skirmish · ${state.aiDiff.toUpperCase()} AI`;
      el.stageTitle.textContent = 'Custom Archipelago';
      el.tutBanner.classList.add('hidden');
    }
  }

  function renderAll() {
    renderHud();
    renderHexBoard();
    renderInspector();
  }

  function startCampaign(idx, showBoard = true) {
    state.mode = 'campaign';
    state.campaignIdx = Math.max(0, Math.min(CAMPAIGNS.length - 1, idx));
    const c = CAMPAIGNS[state.campaignIdx];
    state.aiDiff = c.aiDiff;
    state.tiles = c.build();
    resetMatchState(showBoard);
  }

  function startSkirmish(sizeKey, diff, showBoard = true) {
    state.mode = 'skirmish';
    state.skirmishSize = sizeKey;
    state.aiDiff = diff;
    state.tiles = buildSkirmishMap(sizeKey);
    resetMatchState(showBoard);
  }

  function resetMatchState(showBoard) {
    state.started = showBoard;
    state.paused = false;
    state.ended = false;
    state.turn = 1;
    state.ap = 3;
    state.playerPower = 4;
    state.aiPower = 4;
    state.pulseCooldown = 0;
    state.score = 0;
    state.undoStack = [];
    el.btnUndo.disabled = true;
    setCommand('move');

    const pCit = state.tiles.find((t) => t.owner === FACTION.PLAYER && t.terrain === TERRAIN.CITADEL);
    state.selectedKey = pCit ? tileKey(pCit) : null;

    if (showBoard) el.overlayStart.classList.add('hidden');
    el.overlayPause.classList.add('hidden');
    el.overlayResult.classList.add('hidden');
    logMsg('Battle started. Select an Azure tile and click an adjacent tile to expand!');
    renderAll();
  }

  function renderCampaignsModal() {
    el.campaignsGrid.innerHTML = '';
    CAMPAIGNS.forEach((c, idx) => {
      const unlocked = c.id <= state.unlocked;
      const earned = state.stars[String(c.id)] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hd-camp-card';
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <span>STAGE ${c.id} · ${c.aiDiff.toUpperCase()}</span>
        <strong>${c.name}</strong>
        <div style="color:#d4a853">${unlocked ? '★'.repeat(earned) + '☆'.repeat(3 - earned) : '🔒 Locked'}</div>
      `;
      btn.addEventListener('click', () => {
        el.modalCampaigns.classList.add('hidden');
        startCampaign(idx, true);
      });
      el.campaignsGrid.appendChild(btn);
    });
  }

  function togglePause(force) {
    if (!state.started || state.ended) return;
    state.paused = typeof force === 'boolean' ? force : !state.paused;
    el.overlayPause.classList.toggle('hidden', !state.paused);
  }

  function toggleMute() {
    state.muted = !state.muted;
    writeSave();
    renderHud();
  }

  // --- Wire Events ---
  document.querySelectorAll('.hd-cmd-btn').forEach((btn) => {
    btn.addEventListener('click', () => setCommand(btn.dataset.cmd));
  });

  el.btnUndo.addEventListener('click', undoTurnAction);
  el.btnEndTurn.addEventListener('click', endTurn);
  el.btnPause.addEventListener('click', () => togglePause());
  el.btnRestart.addEventListener('click', () => {
    if (state.mode === 'campaign') startCampaign(state.campaignIdx, true);
    else startSkirmish(state.skirmishSize, state.aiDiff, true);
  });
  el.btnMute.addEventListener('click', toggleMute);

  el.btnCampaigns.addEventListener('click', () => {
    renderCampaignsModal();
    el.modalCampaigns.classList.remove('hidden');
  });
  el.btnSkirmishSetup.addEventListener('click', () => el.modalSkirmish.classList.remove('hidden'));
  el.btnHowto.addEventListener('click', () => el.modalRules.classList.remove('hidden'));

  el.btnStartCamp.addEventListener('click', () => startCampaign(Math.min(state.unlocked - 1, CAMPAIGNS.length - 1), true));
  el.btnStartSkirmish.addEventListener('click', () => el.modalSkirmish.classList.remove('hidden'));
  el.btnStartRules.addEventListener('click', () => el.modalRules.classList.remove('hidden'));
  el.btnLaunchSkirmish.addEventListener('click', () => {
    el.modalSkirmish.classList.add('hidden');
    startSkirmish(el.skirmishSize.value, el.skirmishDiff.value, true);
  });

  el.btnResume.addEventListener('click', () => togglePause(false));
  el.btnPauseRestart.addEventListener('click', () => el.btnRestart.click());
  el.btnPauseMenu.addEventListener('click', () => {
    state.started = false;
    state.paused = false;
    el.overlayPause.classList.add('hidden');
    el.overlayStart.classList.remove('hidden');
  });

  el.btnResultNext.addEventListener('click', () => {
    if (el.btnResultNext.textContent.includes('Next')) startCampaign(state.campaignIdx + 1, true);
    else if (el.btnResultNext.textContent.includes('Skirmish')) startSkirmish(state.skirmishSize, state.aiDiff, true);
    else el.btnRestart.click();
  });
  el.btnResultReplay.addEventListener('click', () => el.btnRestart.click());
  el.btnResultMenu.addEventListener('click', () => {
    renderCampaignsModal();
    el.modalCampaigns.classList.remove('hidden');
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.closeModal).classList.add('hidden');
    });
  });

  document.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'm') { toggleMute(); return; }
    if (!state.started || state.ended) return;
    if (k === 'p' || e.key === 'Escape') { togglePause(); return; }
    if (state.paused) return;
    if (k === 'z') undoTurnAction();
    else if (k === 'e') endTurn();
    else if (k === 'r') el.btnRestart.click();
  });

  // Expose BFS connectivity verifier across all 10 campaign maps
  window.__verifyGame = () => {
    const results = CAMPAIGNS.map((c) => {
      const tiles = c.build();
      const pCit = tiles.find((t) => t.terrain === TERRAIN.CITADEL && t.owner === FACTION.PLAYER);
      const aCit = tiles.find((t) => t.terrain === TERRAIN.CITADEL && t.owner === FACTION.AI);
      let connected = false;
      if (pCit && aCit) {
        const visited = new Set([`${pCit.q},${pCit.r}`]);
        const q = [pCit];
        while (q.length > 0) {
          const cur = q.shift();
          if (cur === aCit) { connected = true; break; }
          for (const [dq, dr] of HEX_DIRS) {
            const nxt = tiles.find((t) => t.q === cur.q + dq && t.r === cur.r + dr);
            if (nxt && !visited.has(`${nxt.q},${nxt.r}`)) {
              visited.add(`${nxt.q},${nxt.r}`);
              q.push(nxt);
            }
          }
        }
      }
      return { id: c.id, name: c.name, tileCount: tiles.length, connected };
    });
    return { total: results.length, connected: results.filter((r) => r.connected).length, failed: results.filter((r) => !r.connected) };
  };

  startCampaign(0, false);
})();
