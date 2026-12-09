(() => {
  'use strict';

  const STORAGE_KEY = 'mv_chrono_relics_v1';

  // Map Legend:
  // '#' = Wall, '.' = Floor, 'S' = Start, 'E' = Exit Portal
  // 'P' = Pit (cross with Dash), 'L' = Lava (cross with Aegis), 'C' = Crumble bridge
  // 'K' = Gold Key, 'G' = Locked Gate, 'W' = Crystal Switch, 'D' = Switch-linked Door
  // 'T' = Spike Trap (toggles every 2 turns), 'B' = Treasure Chest (+25 Gold), 'H' = Energy Crystal
  // 'X' = Chrono Pillar (Stage 10 Boss), 'Z' = Chrono Guardian Boss (Stage 10)
  const STAGES = [
    {
      id: 1,
      realm: 'Realm 1 · Sunlit Courtyard',
      title: 'Awaken the Gate',
      par: 22,
      tutorial: true,
      map: [
        '###########',
        '#S..B.#..E#',
        '#.##..#.G.#',
        '#..K..W.D.#',
        '#.#####.###',
        '#....H....#',
        '###########'
      ],
      sentinels: [],
      turrets: []
    },
    {
      id: 2,
      realm: 'Realm 1 · Sunlit Courtyard',
      title: 'Courtyard Patrol',
      par: 26,
      unlocks: 'dash',
      map: [
        '###########',
        '#S..#....E#',
        '#.#.#.###.#',
        '#...W.D.G.#',
        '#.###.#.#.#',
        '#B..K...H.#',
        '###########'
      ],
      sentinels: [
        { r: 1, c: 6, path: [[1, 6], [1, 7], [1, 8], [1, 7]] }
      ],
      turrets: []
    },
    {
      id: 3,
      realm: 'Realm 2 · Sunken Aqueduct',
      title: 'Sunken Crossing',
      par: 26,
      map: [
        '###########',
        '#S.P..B..E#',
        '#.#.###.#.#',
        '#..CC..K..#',
        '###.###.###',
        '#H..T.T...#',
        '###########'
      ],
      sentinels: [
        { r: 5, c: 8, path: [[5, 8], [5, 7], [5, 6], [5, 7]] }
      ],
      turrets: []
    },
    {
      id: 4,
      realm: 'Realm 2 · Sunken Aqueduct',
      title: 'Tidal Locks',
      par: 30,
      unlocks: 'freeze',
      map: [
        '############',
        '#S.T..P.K.E#',
        '#.##.###.###',
        '#..W.D...G.#',
        '#.###.P###.#',
        '#B..T...H..#',
        '############'
      ],
      sentinels: [
        { r: 3, c: 6, path: [[3, 6], [3, 7], [3, 8], [3, 7]] },
        { r: 5, c: 5, path: [[5, 5], [5, 6], [5, 7], [5, 6]] }
      ],
      turrets: []
    },
    {
      id: 5,
      realm: 'Realm 3 · Ember Forge',
      title: 'Ember Corridors',
      par: 30,
      map: [
        '############',
        '#S..#...K.E#',
        '#.T.#.####.#',
        '#...P..B.G.#',
        '###.###.##.#',
        '#H...T.....#',
        '############'
      ],
      sentinels: [
        { r: 1, c: 6, path: [[1, 6], [1, 7], [1, 8], [1, 7]] }
      ],
      turrets: [
        { r: 3, c: 1, dr: 0, dc: 1 }
      ]
    },
    {
      id: 6,
      realm: 'Realm 3 · Ember Forge',
      title: 'Crucible Switches',
      par: 34,
      unlocks: 'pulse',
      map: [
        '############',
        '#S.W.D...KE#',
        '#.##.#.###.#',
        '#..T.P.B.G.#',
        '#.####.###.#',
        '#H....T....#',
        '############'
      ],
      sentinels: [
        { r: 5, c: 3, path: [[5, 3], [5, 4], [5, 5], [5, 6], [5, 5], [5, 4]] },
        { r: 1, c: 7, path: [[1, 7], [1, 8], [2, 8], [1, 8]] }
      ],
      turrets: [
        { r: 5, c: 10, dr: 0, dc: -1 }
      ]
    },
    {
      id: 7,
      realm: 'Realm 4 · Sky Observatory',
      title: 'Starlight Bridges',
      par: 34,
      map: [
        '############',
        '#S.CC.P.K.E#',
        '#.#.##.###.#',
        '#..W.D..B.G#',
        '#.###.T.##.#',
        '#H..C.C....#',
        '############'
      ],
      sentinels: [
        { r: 3, c: 6, path: [[3, 6], [3, 7], [3, 6], [4, 6]] },
        { r: 5, c: 8, path: [[5, 8], [5, 9], [5, 10], [5, 9]] }
      ],
      turrets: [
        { r: 1, c: 5, dr: 1, dc: 0 }
      ]
    },
    {
      id: 8,
      realm: 'Realm 4 · Sky Observatory',
      title: 'Sentinel Gauntlet',
      par: 36,
      unlocks: 'aegis',
      map: [
        '############',
        '#S..T..P.KE#',
        '#.##.###.#.#',
        '#..B.W.D.G.#',
        '#.###.T###.#',
        '#H....C....#',
        '############'
      ],
      sentinels: [
        { r: 1, c: 2, path: [[1, 2], [1, 3], [1, 4], [1, 3]] },
        { r: 3, c: 4, path: [[3, 4], [3, 5], [3, 4], [3, 3]] },
        { r: 5, c: 7, path: [[5, 7], [5, 8], [5, 9], [5, 8]] }
      ],
      turrets: [
        { r: 5, c: 2, dr: 0, dc: 1 }
      ]
    },
    {
      id: 9,
      realm: 'Realm 5 · The Chrono Vault',
      title: 'Hall of Echoes',
      par: 38,
      map: [
        '############',
        '#S.L..P.K.E#',
        '#.##.###.#.#',
        '#..W.D.B.G.#',
        '#.L##.T###.#',
        '#H..T......#',
        '############'
      ],
      sentinels: [
        { r: 1, c: 6, path: [[1, 6], [1, 7], [1, 8], [1, 7]] },
        { r: 5, c: 6, path: [[5, 6], [5, 7], [5, 8], [5, 9], [5, 8], [5, 7]] }
      ],
      turrets: [
        { r: 3, c: 1, dr: 0, dc: 1 },
        { r: 1, c: 9, dr: 1, dc: 0 }
      ]
    },
    {
      id: 10,
      realm: 'Realm 5 · The Chrono Vault',
      title: 'The Chrono Guardian',
      par: 44,
      isBoss: true,
      map: [
        '#############',
        '#X....Z....X#',
        '#.L.##.##.L.#',
        '#..T..H..T..#',
        '#.#.P...P.#.#',
        '#B..W.X.D..B#',
        '######S######'
      ],
      sentinels: [
        { r: 3, c: 2, path: [[3, 2], [3, 3], [3, 4], [3, 3]] },
        { r: 3, c: 8, path: [[3, 8], [3, 9], [3, 10], [3, 9]] }
      ],
      turrets: [
        { r: 1, c: 6, dr: 1, dc: 0 }
      ]
    }
  ];

  const ABILITIES = [
    { id: 'dash', key: '1', name: 'Chrono Dash', cost: 2, desc: 'Leap 2 tiles across pits/spikes' },
    { id: 'freeze', key: '2', name: 'Time Freeze', cost: 3, desc: 'Freeze enemies & traps for 3 turns' },
    { id: 'pulse', key: '3', name: 'Phase Pulse', cost: 2, desc: 'Stun nearby foes & flip switches' },
    { id: 'aegis', key: '4', name: 'Aegis Shield', cost: 3, desc: 'Absorb 1 hit & cross molten lava' }
  ];

  const UPGRADES = [
    { id: 'hearts', name: 'Explorer Vitality (+1 Max Heart)', maxLevel: 2, baseCost: 45 },
    { id: 'energy', name: 'Chrono Vessel (+2 Max Energy)', maxLevel: 2, baseCost: 40 },
    { id: 'recharge', name: 'Swift Recharge (Faster Energy)', maxLevel: 1, baseCost: 75 }
  ];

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
  const sfxStep = () => tone(290, 0.05, 'triangle', 0.05);
  const sfxPickup = () => { tone(587, 0.08, 'triangle', 0.08, 0); tone(880, 0.12, 'sine', 0.08, 0.06); };
  const sfxSkill = () => { tone(440, 0.08, 'sine', 0.08, 0); tone(660, 0.14, 'triangle', 0.09, 0.05); };
  const sfxHit = () => tone(150, 0.2, 'sawtooth', 0.09);
  const sfxWin = () => { tone(523, 0.12, 'triangle', 0.1, 0); tone(659, 0.12, 'triangle', 0.1, 0.1); tone(1046, 0.28, 'sine', 0.12, 0.2); };

  // --- Persistence ---
  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        return {
          unlocked: Math.max(1, Number(d.unlocked) || 1),
          stars: d.stars && typeof d.stars === 'object' ? d.stars : {},
          abilities: Array.isArray(d.abilities) ? d.abilities : [],
          gold: Number(d.gold) || 0,
          bestScore: Number(d.bestScore) || 0,
          upgrades: d.upgrades && typeof d.upgrades === 'object' ? d.upgrades : { hearts: 0, energy: 0, recharge: 0 },
          muted: Boolean(d.muted)
        };
      }
    } catch (_) {}
    return { unlocked: 1, stars: {}, abilities: [], gold: 0, bestScore: 0, upgrades: { hearts: 0, energy: 0, recharge: 0 }, muted: false };
  }

  function writeSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        unlocked: state.unlocked,
        stars: state.stars,
        abilities: state.abilities,
        gold: state.gold,
        bestScore: state.bestScore,
        upgrades: state.upgrades,
        muted: state.muted
      }));
    } catch (_) {}
  }

  const saved = loadSave();
  const state = {
    unlocked: saved.unlocked,
    stars: saved.stars,
    abilities: saved.abilities,
    gold: saved.gold,
    bestScore: saved.bestScore,
    upgrades: saved.upgrades,
    muted: saved.muted,
    stageIdx: 0,
    started: false,
    paused: false,
    ended: false,
    turn: 0,
    score: 0,
    stageGold: 0,
    grid: [],
    rows: 0,
    cols: 0,
    player: { r: 1, c: 1, vx: 1, vy: 1, dir: [0, 1], hp: 3, maxHp: 3, energy: 6, maxEnergy: 6, keys: 0 },
    freezeTurns: 0,
    aegisTurns: 0,
    dashArmed: false,
    doorsOpen: false,
    pillarsLit: 0,
    totalPillars: 0,
    sentinels: [],
    turrets: [],
    bolts: []
  };

  // --- DOM ---
  const el = {
    canvas: document.getElementById('adventure-canvas'),
    hudHearts: document.getElementById('hud-hearts'),
    hudEnergy: document.getElementById('hud-energy'),
    hudKeys: document.getElementById('hud-keys'),
    hudGold: document.getElementById('hud-gold'),
    hudScore: document.getElementById('hud-score'),
    hudRealmPill: document.getElementById('hud-realm-pill'),
    realmTag: document.getElementById('realm-tag'),
    stageName: document.getElementById('stage-name'),
    tutStrip: document.getElementById('tutorial-strip'),
    statusLog: document.getElementById('status-log'),
    abilitiesList: document.getElementById('abilities-list'),
    btnWorldmap: document.getElementById('btn-worldmap'),
    btnCamp: document.getElementById('btn-camp'),
    btnHowto: document.getElementById('btn-howto'),
    btnMute: document.getElementById('btn-mute'),
    btnWait: document.getElementById('btn-wait'),
    btnPause: document.getElementById('btn-pause'),
    btnRestart: document.getElementById('btn-restart'),
    overlayStart: document.getElementById('overlay-start'),
    overlayPause: document.getElementById('overlay-pause'),
    overlayResult: document.getElementById('overlay-result'),
    startProgressLine: document.getElementById('start-progress-line'),
    btnStartPlay: document.getElementById('btn-start-play'),
    btnStartMap: document.getElementById('btn-start-map'),
    btnStartGuide: document.getElementById('btn-start-guide'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseRestart: document.getElementById('btn-pause-restart'),
    btnPauseMap: document.getElementById('btn-pause-map'),
    resultEyebrow: document.getElementById('result-eyebrow'),
    resultTitle: document.getElementById('result-title'),
    resultBadge: document.getElementById('result-badge'),
    resultCopy: document.getElementById('result-copy'),
    unlockBanner: document.getElementById('unlock-banner'),
    resTurns: document.getElementById('res-turns'),
    resGold: document.getElementById('res-gold'),
    resScore: document.getElementById('res-score'),
    btnResultNext: document.getElementById('btn-result-next'),
    btnResultCamp: document.getElementById('btn-result-camp'),
    btnResultReplay: document.getElementById('btn-result-replay'),
    modalMap: document.getElementById('modal-map'),
    worldmapGrid: document.getElementById('worldmap-grid'),
    modalCamp: document.getElementById('modal-camp'),
    campGoldVal: document.getElementById('camp-gold-val'),
    campUpgradesList: document.getElementById('camp-upgrades-list'),
    modalHowto: document.getElementById('modal-howto')
  };

  function setLog(msg) {
    el.statusLog.textContent = msg;
  }

  function loadStage(idx, showPlayfield = true) {
    state.stageIdx = Math.max(0, Math.min(STAGES.length - 1, idx));
    const st = STAGES[state.stageIdx];
    state.rows = st.map.length;
    state.cols = st.map[0].length;
    state.grid = st.map.map((row) => row.split(''));

    let startR = 1, startC = 1, pillars = 0;
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        if (state.grid[r][c] === 'S') { startR = r; startC = c; state.grid[r][c] = '.'; }
        if (state.grid[r][c] === 'X') pillars += 1;
      }
    }

    const maxHp = 3 + (state.upgrades.hearts || 0);
    const maxEnergy = 6 + (state.upgrades.energy || 0) * 2;
    state.player = { r: startR, c: startC, vx: startC, vy: startR, dir: [0, 1], hp: maxHp, maxHp, energy: maxEnergy, maxEnergy, keys: 0 };
    state.started = showPlayfield;
    state.paused = false;
    state.ended = false;
    state.turn = 0;
    state.score = 0;
    state.stageGold = 0;
    state.freezeTurns = 0;
    state.aegisTurns = 0;
    state.dashArmed = false;
    state.doorsOpen = false;
    state.pillarsLit = 0;
    state.totalPillars = pillars;
    state.bolts = [];

    state.sentinels = st.sentinels.map((s) => ({
      r: s.r, c: s.c, path: s.path, step: 0, stun: 0
    }));
    state.turrets = st.turrets.map((t) => ({ ...t }));

    if (showPlayfield) el.overlayStart.classList.add('hidden');
    el.overlayPause.classList.add('hidden');
    el.overlayResult.classList.add('hidden');

    setLog(st.isBoss ? 'BOSS STAGE: Activate all 3 Chrono Pillars to defeat the Chrono Guardian!' : `Entered ${st.title}.`);
    renderUi();
  }

  function isWalkable(r, c, allowSpecial = false) {
    if (r < 0 || r >= state.rows || c < 0 || c >= state.cols) return false;
    const ch = state.grid[r][c];
    if (ch === '#') return false;
    if (ch === 'D' && !state.doorsOpen) return false;
    if (ch === 'G' && state.player.keys <= 0) return false;
    if (ch === 'Z' && state.pillarsLit < state.totalPillars) return false;
    if (!allowSpecial && ch === 'P') return false;
    if (!allowSpecial && ch === 'L' && state.aegisTurns <= 0) return false;
    return true;
  }

  function damagePlayer(msg) {
    if (state.aegisTurns > 0) {
      state.aegisTurns = 0;
      setLog('Aegis Shield absorbed the hit!');
      sfxSkill();
      return;
    }
    state.player.hp -= 1;
    sfxHit();
    setLog(msg);
    if (state.player.hp <= 0) {
      finishStage(false, msg);
    }
  }

  function advanceWorldTurn() {
    state.turn += 1;

    // Energy recharge
    const regRate = state.upgrades.recharge ? 1 : 2;
    if (state.turn % regRate === 0 && state.player.energy < state.player.maxEnergy) {
      state.player.energy += 1;
    }

    if (state.aegisTurns > 0) state.aegisTurns -= 1;

    if (state.freezeTurns > 0) {
      state.freezeTurns -= 1;
      renderUi();
      return;
    }

    // Move Sentinels
    for (const s of state.sentinels) {
      if (s.stun > 0) { s.stun -= 1; continue; }
      s.step = (s.step + 1) % s.path.length;
      s.r = s.path[s.step][0];
      s.c = s.path[s.step][1];
      if (s.r === state.player.r && s.c === state.player.c) {
        damagePlayer('Caught by a Patrol Sentinel!');
      }
    }

    // Move & Fire Turret Bolts
    for (let i = state.bolts.length - 1; i >= 0; i--) {
      const b = state.bolts[i];
      b.r += b.dr;
      b.c += b.dc;
      if (b.r < 0 || b.r >= state.rows || b.c < 0 || b.c >= state.cols || state.grid[b.r][b.c] === '#') {
        state.bolts.splice(i, 1);
        continue;
      }
      if (b.r === state.player.r && b.c === state.player.c) {
        state.bolts.splice(i, 1);
        damagePlayer('Struck by a Temple Turret bolt!');
      }
    }

    if (state.turn % 3 === 1) {
      for (const t of state.turrets) {
        state.bolts.push({ r: t.r, c: t.c, dr: t.dr, dc: t.dc });
      }
    }

    // Check active spikes on player tile
    const spikesUp = Math.floor(state.turn / 2) % 2 === 1;
    if (spikesUp && state.grid[state.player.r][state.player.c] === 'T') {
      damagePlayer('Impaled by timed Spike Trap!');
    }
  }

  function stepPlayer(dr, dc) {
    if (!state.started || state.paused || state.ended) return;
    state.player.dir = [dr, dc];

    const stepDist = state.dashArmed ? 2 : 1;
    const nr = state.player.r + dr * stepDist;
    const nc = state.player.c + dc * stepDist;

    if (state.dashArmed) {
      state.dashArmed = false;
      if (state.player.energy < 2 || !isWalkable(nr, nc, false)) {
        setLog('Cannot Dash onto that tile!');
        renderUi();
        return;
      }
      state.player.energy -= 2;
      sfxSkill();
      setLog('Chrono Dash executed!');
    } else {
      if (!isWalkable(nr, nc, false)) {
        const blocked = (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols) ? state.grid[nr][nc] : '#';
        if (blocked === 'P') setLog('Abyss Pit! Unlock or use Chrono Dash to leap across.');
        else if (blocked === 'L') setLog('Molten Lava! Activate Aegis Shield to cross.');
        else if (blocked === 'G') setLog('Locked Gate — find a Gold Key first.');
        else if (blocked === 'D') setLog('Crystal Door — toggle the purple Crystal Switch.');
        else if (blocked === 'Z') setLog(`Chrono Guardian barrier active! Activate ${state.totalPillars - state.pillarsLit} more Chrono Pillar(s).`);
        else setLog('Blocked by stone wall.');
        return;
      }
      sfxStep();
    }

    // Crumble tile behind player
    if (state.grid[state.player.r][state.player.c] === 'C') {
      state.grid[state.player.r][state.player.c] = 'P';
    }

    state.player.r = nr;
    state.player.c = nc;

    const tile = state.grid[nr][nc];
    if (tile === 'K') {
      state.player.keys += 1;
      state.grid[nr][nc] = '.';
      state.score += 100;
      sfxPickup();
      setLog('Collected a Gold Key!');
    } else if (tile === 'G') {
      state.player.keys -= 1;
      state.grid[nr][nc] = '.';
      state.score += 120;
      sfxPickup();
      setLog('Unlocked the Gate!');
    } else if (tile === 'W') {
      state.doorsOpen = !state.doorsOpen;
      state.score += 60;
      sfxSkill();
      setLog(state.doorsOpen ? 'Crystal Switch triggered: Doors OPEN!' : 'Crystal Switch triggered: Doors CLOSED.');
    } else if (tile === 'B') {
      state.stageGold += 25;
      state.grid[nr][nc] = '.';
      state.score += 150;
      sfxPickup();
      setLog('Opened Treasure Chest (+25 Relic Gold)!');
    } else if (tile === 'H') {
      state.player.energy = state.player.maxEnergy;
      state.grid[nr][nc] = '.';
      state.score += 80;
      sfxPickup();
      setLog('Chrono Energy fully restored!');
    } else if (tile === 'X') {
      state.grid[nr][nc] = '.';
      state.pillarsLit += 1;
      state.score += 250;
      sfxPickup();
      setLog(`Chrono Pillar activated (${state.pillarsLit}/${state.totalPillars})!`);
    } else if (tile === 'Z' && state.pillarsLit >= state.totalPillars) {
      finishStage(true, 'You shattered the Chrono Guardian and claimed the Crown of Eternity!');
      return;
    } else if (tile === 'E') {
      finishStage(true, 'Reached the Exit Portal safely!');
      return;
    }

    // Check stepping into sentinel
    if (state.sentinels.some((s) => s.r === nr && s.c === nc && s.stun <= 0)) {
      damagePlayer('Walked into a Sentinel!');
      if (state.ended) { renderUi(); return; }
    }

    advanceWorldTurn();
    renderUi();
  }

  function waitTurn() {
    if (!state.started || state.paused || state.ended) return;
    sfxStep();
    setLog('Waited 1 turn.');
    advanceWorldTurn();
    renderUi();
  }

  function useAbility(id) {
    if (!state.started || state.paused || state.ended) return;
    if (!state.abilities.includes(id)) return;
    const def = ABILITIES.find((a) => a.id === id);
    if (!def) return;

    if (id === 'dash') {
      if (state.player.energy < def.cost) { setLog('Not enough Chrono Energy!'); return; }
      state.dashArmed = !state.dashArmed;
      setLog(state.dashArmed ? 'Chrono Dash armed: choose a direction to leap 2 tiles!' : 'Chrono Dash cancelled.');
      renderUi();
      return;
    }

    if (state.player.energy < def.cost) {
      setLog('Not enough Chrono Energy!');
      return;
    }
    state.player.energy -= def.cost;
    sfxSkill();

    if (id === 'freeze') {
      state.freezeTurns = 3;
      setLog('Time Freeze active for 3 turns!');
    } else if (id === 'pulse') {
      let hit = 0;
      for (const s of state.sentinels) {
        if (Math.abs(s.r - state.player.r) + Math.abs(s.c - state.player.c) <= 2) {
          s.stun = 3;
          hit += 1;
        }
      }
      // Also toggle any crystal switch within 3 tiles
      let toggled = false;
      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < state.cols; c++) {
          if (state.grid[r][c] === 'W' && Math.abs(r - state.player.r) + Math.abs(c - state.player.c) <= 3) {
            state.doorsOpen = !state.doorsOpen;
            toggled = true;
          }
        }
      }
      setLog(`Phase Pulse! Stunned ${hit} foe(s)${toggled ? ' and toggled Crystal Switch' : ''}.`);
    } else if (id === 'aegis') {
      state.aegisTurns = 4;
      setLog('Aegis Shield active (absorbs 1 hit & grants Lava walk)!');
    }
    renderUi();
  }

  function finishStage(won, reason) {
    if (state.ended) return;
    state.ended = true;
    const st = STAGES[state.stageIdx];

    if (won) {
      const goldReward = 30 + state.stageGold;
      state.gold += goldReward;
      state.score += 500 + Math.max(0, st.par - state.turn) * 25 + state.player.hp * 60;
      if (state.score > state.bestScore) state.bestScore = state.score;

      const stars = state.turn <= st.par && state.player.hp === state.player.maxHp ? 3 : state.turn <= st.par + 10 ? 2 : 1;
      state.stars[String(st.id)] = Math.max(state.stars[String(st.id)] || 0, stars);
      if (st.id >= state.unlocked && st.id < STAGES.length) {
        state.unlocked = Math.max(state.unlocked, st.id + 1);
      }

      let unlockedAbilityName = '';
      if (st.unlocks && !state.abilities.includes(st.unlocks)) {
        state.abilities.push(st.unlocks);
        unlockedAbilityName = ABILITIES.find((a) => a.id === st.unlocks)?.name || '';
      }
      writeSave();
      sfxWin();

      el.resultEyebrow.textContent = st.isBoss ? 'GRAND VICTORY · ALL 5 REALMS CLEARED' : `STAGE ${st.id} CLEARED`;
      el.resultTitle.textContent = st.isBoss ? 'Chrono Guardian Defeated!' : 'Portal Reached!';
      el.resultBadge.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      el.resultCopy.textContent = reason;
      el.unlockBanner.textContent = unlockedAbilityName ? `Unlocked Power: ${unlockedAbilityName}!` : '';
      el.unlockBanner.classList.toggle('hidden', !unlockedAbilityName);
      el.btnResultNext.textContent = st.id === STAGES.length ? 'Play Again from Stage 1' : 'Next Stage →';
      el.btnResultNext.dataset.act = st.id === STAGES.length ? 'restart-all' : 'next';
      el.resGold.textContent = `+${goldReward}`;
    } else {
      el.resultEyebrow.textContent = 'EXPEDITION FAILED';
      el.resultTitle.textContent = 'Explorer Fallen';
      el.resultBadge.textContent = '☆☆☆';
      el.resultCopy.textContent = reason;
      el.unlockBanner.classList.add('hidden');
      el.btnResultNext.textContent = 'Retry Stage';
      el.btnResultNext.dataset.act = 'retry';
      el.resGold.textContent = '0';
    }

    el.resTurns.textContent = String(state.turn);
    el.resScore.textContent = String(state.score);
    el.overlayResult.classList.remove('hidden');
    renderUi();
  }

  function renderCanvas() {
    const ctx = el.canvas.getContext('2d');
    const W = 600, H = 450;
    ctx.clearRect(0, 0, W, H);

    const tileSize = Math.min(Math.floor((W - 40) / state.cols), Math.floor((H - 40) / state.rows));
    const ox = Math.floor((W - tileSize * state.cols) / 2);
    const oy = Math.floor((H - tileSize * state.rows) / 2);
    const spikesUp = Math.floor(state.turn / 2) % 2 === 1;

    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const ch = state.grid[r][c];
        const x = ox + c * tileSize;
        const y = oy + r * tileSize;

        // Base Floor
        ctx.fillStyle = (r + c) % 2 === 0 ? '#11292e' : '#0e2328';
        ctx.fillRect(x, y, tileSize - 1, tileSize - 1);

        if (ch === '#') {
          ctx.fillStyle = '#334155';
          ctx.fillRect(x + 1, y + 1, tileSize - 3, tileSize - 3);
          ctx.strokeStyle = '#e6b17e';
          ctx.globalAlpha = 0.25;
          ctx.strokeRect(x + 3, y + 3, tileSize - 7, tileSize - 7);
          ctx.globalAlpha = 1;
        } else if (ch === 'P') {
          ctx.fillStyle = '#040b0e';
          ctx.fillRect(x + 2, y + 2, tileSize - 5, tileSize - 5);
        } else if (ch === 'L') {
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(x + 2, y + 2, tileSize - 5, tileSize - 5);
        } else if (ch === 'C') {
          ctx.fillStyle = '#785a3c';
          ctx.fillRect(x + 2, y + 2, tileSize - 5, tileSize - 5);
          ctx.strokeStyle = '#291c10';
          ctx.beginPath();
          ctx.moveTo(x + 6, y + 6); ctx.lineTo(x + tileSize - 8, y + tileSize - 8);
          ctx.stroke();
        } else if (ch === 'T') {
          ctx.fillStyle = spikesUp ? 'rgba(249, 115, 22, 0.35)' : 'rgba(148, 163, 184, 0.14)';
          ctx.fillRect(x + 4, y + 4, tileSize - 9, tileSize - 9);
          ctx.fillStyle = spikesUp ? '#fb7185' : '#64748b';
          ctx.beginPath();
          ctx.arc(x + tileSize / 2, y + tileSize / 2, spikesUp ? tileSize * 0.22 : tileSize * 0.1, 0, Math.PI * 2);
          ctx.fill();
        } else if (ch === 'K') {
          ctx.fillStyle = '#fde047';
          ctx.font = `800 ${Math.floor(tileSize * 0.5)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⚷', x + tileSize / 2, y + tileSize / 2);
        } else if (ch === 'G') {
          ctx.fillStyle = '#92400e';
          ctx.fillRect(x + 3, y + 3, tileSize - 7, tileSize - 7);
          ctx.strokeStyle = '#fde047';
          ctx.strokeRect(x + 5, y + 5, tileSize - 11, tileSize - 11);
        } else if (ch === 'W') {
          ctx.fillStyle = '#c084fc';
          ctx.beginPath();
          ctx.arc(x + tileSize / 2, y + tileSize / 2, tileSize * 0.26, 0, Math.PI * 2);
          ctx.fill();
        } else if (ch === 'D') {
          ctx.fillStyle = state.doorsOpen ? 'rgba(45, 212, 191, 0.14)' : '#581c87';
          ctx.fillRect(x + 3, y + 3, tileSize - 7, tileSize - 7);
        } else if (ch === 'B') {
          ctx.fillStyle = '#e6b17e';
          ctx.fillRect(x + tileSize * 0.22, y + tileSize * 0.28, tileSize * 0.56, tileSize * 0.44);
        } else if (ch === 'H') {
          ctx.fillStyle = '#2dd4bf';
          ctx.beginPath();
          ctx.moveTo(x + tileSize / 2, y + 7);
          ctx.lineTo(x + tileSize - 8, y + tileSize / 2);
          ctx.lineTo(x + tileSize / 2, y + tileSize - 7);
          ctx.lineTo(x + 8, y + tileSize / 2);
          ctx.closePath();
          ctx.fill();
        } else if (ch === 'X') {
          ctx.fillStyle = '#2dd4bf';
          ctx.beginPath();
          ctx.arc(x + tileSize / 2, y + tileSize / 2, tileSize * 0.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (ch === 'E') {
          ctx.strokeStyle = '#2dd4bf';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(x + tileSize / 2, y + tileSize / 2, tileSize * 0.34, 0, Math.PI * 2);
          ctx.stroke();
        } else if (ch === 'Z') {
          ctx.fillStyle = state.pillarsLit >= state.totalPillars ? '#f43f5e' : '#c084fc';
          ctx.beginPath();
          ctx.arc(x + tileSize / 2, y + tileSize / 2, tileSize * 0.36, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Turrets & Bolts
    for (const t of state.turrets) {
      const tx = ox + t.c * tileSize + tileSize / 2;
      const ty = oy + t.r * tileSize + tileSize / 2;
      ctx.fillStyle = '#f97316';
      ctx.fillRect(tx - tileSize * 0.25, ty - tileSize * 0.25, tileSize * 0.5, tileSize * 0.5);
    }
    for (const b of state.bolts) {
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(ox + b.c * tileSize + tileSize / 2, oy + b.r * tileSize + tileSize / 2, tileSize * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sentinels
    for (const s of state.sentinels) {
      const sx = ox + s.c * tileSize + tileSize / 2;
      const sy = oy + s.r * tileSize + tileSize / 2;
      ctx.fillStyle = s.stun > 0 || state.freezeTurns > 0 ? '#67e8f9' : '#f43f5e';
      ctx.beginPath();
      ctx.arc(sx, sy, tileSize * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Smooth Explorer Interpolation
    state.player.vx += (state.player.c - state.player.vx) * 0.32;
    state.player.vy += (state.player.r - state.player.vy) * 0.32;
    const px = ox + state.player.vx * tileSize + tileSize / 2;
    const py = oy + state.player.vy * tileSize + tileSize / 2;

    if (state.aegisTurns > 0) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, tileSize * 0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = state.dashArmed ? '#fde047' : '#2dd4bf';
    ctx.beginPath();
    ctx.arc(px, py, tileSize * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  function renderUi() {
    const st = STAGES[state.stageIdx];
    const cleared = Object.keys(state.stars).length;

    el.hudHearts.textContent = '♥'.repeat(Math.max(0, state.player.hp)) + '♡'.repeat(Math.max(0, state.player.maxHp - state.player.hp));
    el.hudEnergy.textContent = `${state.player.energy} / ${state.player.maxEnergy}`;
    el.hudKeys.textContent = String(state.player.keys);
    el.hudGold.textContent = String(state.gold + state.stageGold);
    el.hudScore.textContent = String(state.score);
    el.hudRealmPill.textContent = `${cleared}/${STAGES.length}`;
    el.realmTag.textContent = st.realm;
    el.stageName.textContent = `Stage ${st.id} · ${st.title}`;
    el.tutStrip.classList.toggle('hidden', !st.tutorial || state.ended);
    el.startProgressLine.textContent = `Cleared: ${cleared}/${STAGES.length} Stages · Gold: ${state.gold} · Best Score: ${state.bestScore}`;

    el.btnMute.textContent = state.muted ? 'Sound: Off' : 'Sound: On';
    el.btnMute.setAttribute('aria-pressed', String(state.muted));

    el.abilitiesList.innerHTML = '';
    ABILITIES.forEach((ab) => {
      const unlocked = state.abilities.includes(ab.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cr-abil-btn' + (ab.id === 'dash' && state.dashArmed ? ' is-armed' : '');
      btn.disabled = !unlocked || state.player.energy < ab.cost;
      btn.innerHTML = `
        <strong>[${ab.key}] ${ab.name} · ${ab.cost} Energy</strong>
        <span>${unlocked ? ab.desc : '🔒 Locked — Clear later Realm'}</span>
      `;
      btn.addEventListener('click', () => useAbility(ab.id));
      el.abilitiesList.appendChild(btn);
    });
  }

  function renderWorldMap() {
    el.worldmapGrid.innerHTML = '';
    STAGES.forEach((st, idx) => {
      const unlocked = st.id <= state.unlocked;
      const earned = state.stars[String(st.id)] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cr-map-card';
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <span>STAGE ${st.id}</span>
        <strong>${st.title}</strong>
        <div style="font-size:11px;color:#b2cbcd;margin-bottom:4px">${st.realm}</div>
        <div style="color:#e6b17e">${unlocked ? '★'.repeat(earned) + '☆'.repeat(3 - earned) : '🔒 Locked'}</div>
      `;
      btn.addEventListener('click', () => {
        el.modalMap.classList.add('hidden');
        loadStage(idx, true);
      });
      el.worldmapGrid.appendChild(btn);
    });
  }

  function renderCampModal() {
    el.campGoldVal.textContent = String(state.gold);
    el.campUpgradesList.innerHTML = '';
    UPGRADES.forEach((up) => {
      const lvl = state.upgrades[up.id] || 0;
      const maxed = lvl >= up.maxLevel;
      const cost = up.baseCost + lvl * 35;
      const row = document.createElement('div');
      row.className = 'cr-upgrade-row';
      row.innerHTML = `
        <div>
          <strong>${up.name}</strong>
          <span>Level ${lvl} / ${up.maxLevel}</span>
        </div>
        <button type="button" class="cr-btn-sand" ${maxed || state.gold < cost ? 'disabled' : ''}>
          ${maxed ? 'MAXED' : `Buy (${cost}g)`}
        </button>
      `;
      row.querySelector('button').addEventListener('click', () => {
        if (maxed || state.gold < cost) return;
        state.gold -= cost;
        state.upgrades[up.id] = lvl + 1;
        writeSave();
        sfxPickup();
        renderCampModal();
        loadStage(state.stageIdx, state.started);
      });
      el.campUpgradesList.appendChild(row);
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
    renderUi();
  }

  // Tap adjacent tile on canvas
  el.canvas.addEventListener('click', (e) => {
    if (!state.started || state.paused || state.ended) return;
    const rect = el.canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * 600;
    const cy = ((e.clientY - rect.top) / rect.height) * 450;
    const tileSize = Math.min(Math.floor(560 / state.cols), Math.floor(410 / state.rows));
    const ox = Math.floor((600 - tileSize * state.cols) / 2);
    const oy = Math.floor((450 - tileSize * state.rows) / 2);
    const c = Math.floor((cx - ox) / tileSize);
    const r = Math.floor((cy - oy) / tileSize);
    const dr = r - state.player.r;
    const dc = c - state.player.c;
    if (Math.abs(dr) + Math.abs(dc) === 1) stepPlayer(dr, dc);
  });

  // Buttons & Keyboard
  document.getElementById('dpad-up').addEventListener('click', () => stepPlayer(-1, 0));
  document.getElementById('dpad-down').addEventListener('click', () => stepPlayer(1, 0));
  document.getElementById('dpad-left').addEventListener('click', () => stepPlayer(0, -1));
  document.getElementById('dpad-right').addEventListener('click', () => stepPlayer(0, 1));
  document.getElementById('dpad-wait').addEventListener('click', waitTurn);

  el.btnWait.addEventListener('click', waitTurn);
  el.btnPause.addEventListener('click', () => togglePause());
  el.btnRestart.addEventListener('click', () => loadStage(state.stageIdx, true));
  el.btnMute.addEventListener('click', toggleMute);

  el.btnWorldmap.addEventListener('click', () => { renderWorldMap(); el.modalMap.classList.remove('hidden'); });
  el.btnCamp.addEventListener('click', () => { renderCampModal(); el.modalCamp.classList.remove('hidden'); });
  el.btnHowto.addEventListener('click', () => el.modalHowto.classList.remove('hidden'));

  el.btnStartPlay.addEventListener('click', () => loadStage(Math.min(state.unlocked - 1, STAGES.length - 1), true));
  el.btnStartMap.addEventListener('click', () => { renderWorldMap(); el.modalMap.classList.remove('hidden'); });
  el.btnStartGuide.addEventListener('click', () => el.modalHowto.classList.remove('hidden'));

  el.btnResume.addEventListener('click', () => togglePause(false));
  el.btnPauseRestart.addEventListener('click', () => loadStage(state.stageIdx, true));
  el.btnPauseMap.addEventListener('click', () => { togglePause(false); renderWorldMap(); el.modalMap.classList.remove('hidden'); });

  el.btnResultNext.addEventListener('click', () => {
    const act = el.btnResultNext.dataset.act;
    if (act === 'next') loadStage(state.stageIdx + 1, true);
    else if (act === 'restart-all') loadStage(0, true);
    else loadStage(state.stageIdx, true);
  });
  el.btnResultCamp.addEventListener('click', () => { renderCampModal(); el.modalCamp.classList.remove('hidden'); });
  el.btnResultReplay.addEventListener('click', () => loadStage(state.stageIdx, true));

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
    if (k === 'r') { loadStage(state.stageIdx, true); return; }
    if (state.paused) return;

    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (k === 'arrowup' || k === 'w') stepPlayer(-1, 0);
    else if (k === 'arrowdown' || k === 's') stepPlayer(1, 0);
    else if (k === 'arrowleft' || k === 'a') stepPlayer(0, -1);
    else if (k === 'arrowright' || k === 'd') stepPlayer(0, 1);
    else if (k === ' ') waitTurn();
    else if (k === '1') useAbility('dash');
    else if (k === '2') useAbility('freeze');
    else if (k === '3') useAbility('pulse');
    else if (k === '4') useAbility('aegis');
  });

  function anim() {
    renderCanvas();
    requestAnimationFrame(anim);
  }

  window.__verifyGame = () => {
    const issues = [];
    STAGES.forEach((st) => {
      const hasS = st.map.some((row) => row.includes('S'));
      const hasGoal = st.isBoss ? st.map.some((row) => row.includes('Z')) : st.map.some((row) => row.includes('E'));
      if (!hasS || !hasGoal) issues.push(st.id);
    });
    return { total: STAGES.length, valid: STAGES.length - issues.length, issues };
  };

  loadStage(0, false);
  requestAnimationFrame(anim);
})();
