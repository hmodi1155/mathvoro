/* MathRogue Core Roguelike Engine — State Machine, Deck/Hand Draw, Scoring, Shop & Auto-Save */
(() => {
  'use strict';

  const RUN_KEY = 'mathrogue_active_run_v1';
  const META_KEY = 'mathrogue_meta_v1';
  const PORTAL_KEY = 'mathvoro_portal_v3';

  const D = () => window.MathRogueData;
  const P = () => window.MathRogueParser;

  let nextUid = 1;
  function makeCard(type, value, enhancement = null) {
    return {
      uid: `c_${Date.now().toString(36)}_${nextUid++}_${Math.floor(Math.random() * 999)}`,
      type,
      value,
      enhancement // null | 'foil' | 'gold' | 'mult'
    };
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function loadMeta() {
    const fallback = {
      bestHand: 0,
      highestAnte: 1,
      wins: 0,
      totalRuns: 0,
      discoveredRelics: ['prime-reactor', 'operator-core'],
      selectedDeck: 'balanced'
    };
    try {
      const raw = JSON.parse(localStorage.getItem(META_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return fallback;
      return {
        bestHand: Number(raw.bestHand) || 0,
        highestAnte: Math.max(1, Number(raw.highestAnte) || 1),
        wins: Number(raw.wins) || 0,
        totalRuns: Number(raw.totalRuns) || 0,
        discoveredRelics: Array.isArray(raw.discoveredRelics) ? raw.discoveredRelics : fallback.discoveredRelics,
        selectedDeck: typeof raw.selectedDeck === 'string' ? raw.selectedDeck : 'balanced'
      };
    } catch (_) {
      return fallback;
    }
  }

  function saveMeta(meta) {
    try {
      localStorage.setItem(META_KEY, JSON.stringify(meta));
    } catch (_) {}
  }

  function loadActiveRun() {
    try {
      const raw = JSON.parse(localStorage.getItem(RUN_KEY) || 'null');
      if (!raw || typeof raw !== 'object' || !Array.isArray(raw.deck) || !raw.phase) return null;
      if (raw.phase === 'gameover') return null;
      return raw;
    } catch (_) {
      return null;
    }
  }

  function saveActiveRun(run) {
    try {
      if (!run || run.phase === 'gameover') {
        localStorage.removeItem(RUN_KEY);
      } else {
        localStorage.setItem(RUN_KEY, JSON.stringify(run));
      }
    } catch (_) {}
  }

  function awardPortalXP(xpAmount) {
    try {
      const raw = JSON.parse(localStorage.getItem(PORTAL_KEY) || 'null');
      const state = raw && typeof raw === 'object' ? raw : {
        xp: 40,
        streak: 1,
        favorites: ['neon-sum-grid'],
        recent: [],
        questCompleted: [],
        sound: true,
        lang: 'en',
        theme: 'dark'
      };
      state.xp = (Number(state.xp) || 0) + xpAmount;
      const recent = Array.isArray(state.recent) ? state.recent : [];
      state.recent = ['mathrogue', ...recent.filter((id) => id !== 'mathrogue')].slice(0, 5);
      localStorage.setItem(PORTAL_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function recordPortalOpen() {
    try {
      const raw = JSON.parse(localStorage.getItem(PORTAL_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return;
      const recent = Array.isArray(raw.recent) ? raw.recent : [];
      if (recent[0] !== 'mathrogue') {
        raw.recent = ['mathrogue', ...recent.filter((id) => id !== 'mathrogue')].slice(0, 5);
        localStorage.setItem(PORTAL_KEY, JSON.stringify(raw));
      }
    } catch (_) {}
  }

  function getHandLimit(run) {
    return run.blindIndex === 2 && run.bossId === 'short-hand' ? 5 : 8;
  }

  function isCardDisabledByBoss(run, card) {
    if (run.blindIndex !== 2) return false;
    if (run.bossId === 'odd-only' && card.type === 'num' && Math.abs(Number(card.value)) % 2 === 0) return true;
    if (run.bossId === 'even-only' && card.type === 'num' && Math.abs(Number(card.value)) % 2 === 1) return true;
    if (run.bossId === 'no-multiply' && card.type === 'op' && card.value === '×') return true;
    return false;
  }

  function drawToHand(run) {
    const limit = getHandLimit(run);
    while (run.hand.length < limit) {
      if (run.drawPile.length === 0) {
        if (run.discardPile.length === 0) break;
        run.drawPile = shuffle(run.discardPile);
        run.discardPile = [];
      }
      const next = run.drawPile.pop();
      if (next) run.hand.push(next);
    }

    // Safety guarantee: ensure at least 2 playable number cards if available in piles
    const activeNums = run.hand.filter((c) => c.type === 'num' && !isCardDisabledByBoss(run, c));
    if (activeNums.length === 0) {
      const swapIdx = run.drawPile.findIndex((c) => c.type === 'num' && !isCardDisabledByBoss(run, c));
      if (swapIdx !== -1 && run.hand.length > 0) {
        const pulled = run.drawPile.splice(swapIdx, 1)[0];
        const displaced = run.hand.pop();
        run.drawPile.unshift(displaced);
        run.hand.push(pulled);
      }
    }
  }

  function pickBossForAnte(ante, usedBosses) {
    const all = D().BOSS_BLINDS;
    const pool = all.filter((b) => !usedBosses.includes(b.id));
    const candidates = pool.length ? pool : all;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    return picked.id;
  }

  function startBlind(run, ante, blindIndex) {
    run.ante = ante;
    run.blindIndex = blindIndex;
    run.phase = 'playing';
    run.roundScore = 0;
    run.handsLeft = run.baseHands;
    run.discardsLeft = (blindIndex === 2 && run.bossId === 'no-discards') ? 0 : run.baseDiscards;
    run.targetScore = D().getBlindTarget(ante, blindIndex, run.bossId);
    run.drawPile = shuffle(run.deck);
    run.discardPile = [];
    run.hand = [];
    run.trayUids = [];
    run.discardUids = [];
    run.discardMode = false;
    run.lastPayout = null;
    drawToHand(run);
  }

  function createNewRun(deckId) {
    const meta = loadMeta();
    const deckDef = D().getDeckById(deckId || meta.selectedDeck);
    const bossId = pickBossForAnte(1, []);
    const deck = deckDef.buildCards(makeCard);
    const startRelics = (deckDef.startRelics || []).slice();

    startRelics.forEach((rid) => {
      if (!meta.discoveredRelics.includes(rid)) meta.discoveredRelics.push(rid);
    });
    meta.totalRuns += 1;
    meta.selectedDeck = deckDef.id;
    saveMeta(meta);
    recordPortalOpen();

    const run = {
      deckId: deckDef.id,
      ante: 1,
      blindIndex: 0,
      bossId,
      usedBosses: [bossId],
      phase: 'playing',
      score: 0,
      roundScore: 0,
      targetScore: 60,
      baseHands: deckDef.hands,
      baseDiscards: deckDef.discards,
      handsLeft: deckDef.hands,
      discardsLeft: deckDef.discards,
      coins: deckDef.startCoins,
      relics: startRelics,
      deck,
      drawPile: [],
      discardPile: [],
      hand: [],
      trayUids: [],
      discardUids: [],
      discardMode: false,
      discardEngineStacks: 0,
      bestHand: 0,
      handsPlayed: 0,
      endless: false,
      shop: null,
      lastPayout: null
    };

    startBlind(run, 1, 0);
    saveActiveRun(run);
    return run;
  }

  function getTrayCards(run) {
    return run.trayUids
      .map((uid) => run.hand.find((c) => c.uid === uid))
      .filter(Boolean);
  }

  function getParserOptions(run) {
    return {
      zeroTax: run.blindIndex === 2 && run.bossId === 'zero-tax',
      minChain: run.blindIndex === 2 && run.bossId === 'min-chain' ? 5 : 0,
      combosMuted: run.blindIndex === 2 && run.bossId === 'muted-combos'
    };
  }

  function previewEquation(run) {
    const cards = getTrayCards(run);
    return P().evaluateCards(cards, getParserOptions(run));
  }

  function tapHandCard(run, uid) {
    if (run.phase !== 'playing') return false;
    const card = run.hand.find((c) => c.uid === uid);
    if (!card || isCardDisabledByBoss(run, card)) return false;

    if (run.discardMode) {
      const idx = run.discardUids.indexOf(uid);
      if (idx !== -1) {
        run.discardUids.splice(idx, 1);
      } else if (run.discardUids.length < 5) {
        run.discardUids.push(uid);
      }
      saveActiveRun(run);
      return true;
    }

    const existing = run.trayUids.indexOf(uid);
    if (existing !== -1) {
      run.trayUids.splice(existing, 1);
    } else {
      run.trayUids.push(uid);
    }
    saveActiveRun(run);
    return true;
  }

  function removeTrayIndex(run, idx) {
    if (run.phase !== 'playing') return false;
    if (idx < 0 || idx >= run.trayUids.length) return false;
    run.trayUids.splice(idx, 1);
    saveActiveRun(run);
    return true;
  }

  function clearTray(run) {
    if (run.phase !== 'playing') return false;
    run.trayUids = [];
    saveActiveRun(run);
    return true;
  }

  function toggleDiscardMode(run) {
    if (run.phase !== 'playing') return false;
    if (!run.discardMode && run.discardsLeft <= 0) return false;
    run.discardMode = !run.discardMode;
    run.discardUids = [];
    if (run.discardMode) run.trayUids = [];
    saveActiveRun(run);
    return true;
  }

  function confirmDiscard(run) {
    if (run.phase !== 'playing' || !run.discardMode || run.discardsLeft <= 0) return false;
    if (!run.discardUids.length) return false;

    const removeSet = new Set(run.discardUids);
    const discarded = run.hand.filter((c) => removeSet.has(c.uid));
    run.hand = run.hand.filter((c) => !removeSet.has(c.uid));
    run.discardPile.push(...discarded);
    run.discardsLeft -= 1;
    run.discardEngineStacks = (run.discardEngineStacks || 0) + 1;
    run.discardUids = [];
    run.discardMode = false;
    drawToHand(run);
    saveActiveRun(run);
    return true;
  }

  function computeAndApplyPlayHand(run) {
    if (run.phase !== 'playing' || run.handsLeft <= 0) return null;
    const cards = getTrayCards(run);
    const evalRes = P().evaluateCards(cards, getParserOptions(run));
    if (!evalRes.valid) return null;

    const steps = [];
    let chips = evalRes.rawResultChips;
    let mult = 1;
    let coinsEarned = 0;

    steps.push({
      kind: 'base',
      chips,
      mult,
      value: evalRes.value,
      zeroTaxed: evalRes.zeroTaxed
    });

    // Card enhancements (Foil, Gold, ×2 Mult)
    let cardFoil = 0;
    let cardMultCount = 0;
    let cardGold = 0;
    cards.forEach((c) => {
      if (c.enhancement === 'foil') {
        cardFoil += 20;
        chips += 20;
      }
      if (c.enhancement === 'mult') {
        cardMultCount += 1;
        mult *= 2;
      }
      if (c.enhancement === 'gold') {
        cardGold += 2;
        coinsEarned += 2;
      }
    });
    if (cardFoil > 0 || cardMultCount > 0 || cardGold > 0) {
      steps.push({
        kind: 'cards',
        chips,
        mult: Number(mult.toFixed(2)),
        cardFoil,
        cardMultCount,
        cardGold
      });
    }

    // Built-in Math Combos
    if (evalRes.combos.length > 0) {
      evalRes.combos.forEach((cb) => {
        mult *= cb.mult;
      });
      steps.push({
        kind: 'combos',
        combos: evalRes.combos,
        chips,
        mult: Number(mult.toFixed(2))
      });
    }

    // Relic triggers in slot order
    const ctx = {
      cards,
      result: evalRes.value,
      isInt: evalRes.isInteger,
      combos: evalRes.combos,
      chips,
      mult,
      coinsEarned,
      glassCheck: false,
      run
    };

    run.relics.forEach((rid, slotIndex) => {
      const relic = D().getRelicById(rid);
      if (!relic) return;
      const badge = relic.apply(ctx);
      if (badge) {
        steps.push({
          kind: 'relic',
          relicId: rid,
          slotIndex,
          badge,
          chips: Math.round(ctx.chips),
          mult: Number(ctx.mult.toFixed(2))
        });
      }
    });

    chips = Math.max(0, Math.round(ctx.chips));
    mult = Number(Math.max(1, ctx.mult).toFixed(2));
    const handTotal = Math.round(chips * mult);
    coinsEarned = ctx.coinsEarned;

    // Boss Tax Collector (-$1 per played hand, min 0 coins)
    if (run.blindIndex === 2 && run.bossId === 'tax-collector' && run.coins > 0) {
      run.coins = Math.max(0, run.coins - 1);
    }

    // Glass Lens 1-in-6 shatter roll
    let glassShattered = false;
    if (ctx.glassCheck && Math.random() < 1 / 6) {
      run.relics = run.relics.filter((id) => id !== 'glass-lens');
      glassShattered = true;
    }

    steps.push({
      kind: 'total',
      chips,
      mult,
      handTotal,
      coinsEarned,
      glassShattered
    });

    // Apply state updates
    run.roundScore += handTotal;
    run.score += handTotal;
    run.coins += coinsEarned;
    run.handsLeft -= 1;
    run.handsPlayed += 1;
    if (handTotal > run.bestHand) run.bestHand = handTotal;

    const usedSet = new Set(run.trayUids);
    const playedCards = run.hand.filter((c) => usedSet.has(c.uid));
    run.hand = run.hand.filter((c) => !usedSet.has(c.uid));
    run.discardPile.push(...playedCards);
    run.trayUids = [];

    // Update meta
    const meta = loadMeta();
    if (handTotal > meta.bestHand) meta.bestHand = handTotal;
    if (run.ante > meta.highestAnte) meta.highestAnte = run.ante;

    // Determine outcome
    let outcome = 'continue';
    if (run.roundScore >= run.targetScore) {
      outcome = 'blind_cleared';
      const basePay = run.blindIndex === 0 ? 4 : run.blindIndex === 1 ? 5 : 7;
      const handsPay = run.handsLeft;
      const interestCap = run.relics.includes('interest-vault') ? 10 : 5;
      const interestPay = Math.min(interestCap, Math.floor(run.coins / 5));
      const totalPay = basePay + handsPay + interestPay;
      run.coins += totalPay;
      run.lastPayout = { base: basePay, hands: handsPay, interest: interestPay, total: totalPay };

      // Award MathVoro Portal XP
      awardPortalXP(run.blindIndex === 2 ? 50 : 25);

      if (run.ante === 8 && run.blindIndex === 2 && !run.endless) {
        meta.wins += 1;
        awardPortalXP(150);
        run.phase = 'victory';
        outcome = 'victory';
      } else {
        run.phase = 'shop';
        generateShop(run);
      }
    } else if (run.handsLeft <= 0) {
      run.phase = 'gameover';
      outcome = 'gameover';
    } else {
      drawToHand(run);
    }

    saveMeta(meta);
    saveActiveRun(run);

    return {
      steps,
      handTotal,
      outcome,
      glassShattered,
      coinsEarned
    };
  }

  function generateShop(run, preserveRerollCount = 0) {
    const ownedSet = new Set(run.relics);
    const available = shuffle(D().RELICS.filter((r) => !ownedSet.has(r.id)));
    const relicOffers = available.slice(0, 3).map((r) => ({
      kind: 'relic',
      relicId: r.id,
      cost: r.cost,
      sold: false
    }));

    const enhModes = ['foil', 'gold', 'mult'];
    const pickedEnh = enhModes[Math.floor(Math.random() * enhModes.length)];
    const boosterKey = pickedEnh === 'foil' ? 'enhanceFoil' : pickedEnh === 'gold' ? 'enhanceGold' : 'enhanceMult';

    const boosters = [
      {
        kind: 'enhance',
        enhancement: pickedEnh,
        key: boosterKey,
        cost: 4,
        sold: false
      },
      {
        kind: 'add_upgraded',
        key: 'addUpgraded',
        cost: 4,
        sold: false
      },
      {
        kind: 'remove_card',
        key: 'removeCard',
        cost: 3 + Math.floor((run.ante - 1) / 2),
        sold: false
      }
    ];

    run.shop = {
      rerollCost: 3 + preserveRerollCount,
      rerollCount: preserveRerollCount,
      relics: relicOffers,
      boosters
    };
  }

  function rerollShop(run) {
    if (!run.shop || run.phase !== 'shop') return { ok: false, reason: 'invalid' };
    if (run.coins < run.shop.rerollCost) return { ok: false, reason: 'coins' };
    run.coins -= run.shop.rerollCost;
    generateShop(run, (run.shop.rerollCount || 0) + 1);
    saveActiveRun(run);
    return { ok: true };
  }

  function buyRelic(run, index) {
    if (!run.shop || run.phase !== 'shop') return { ok: false, reason: 'invalid' };
    const item = run.shop.relics[index];
    if (!item || item.sold) return { ok: false, reason: 'sold' };
    if (run.relics.length >= 5) return { ok: false, reason: 'full' };
    if (run.coins < item.cost) return { ok: false, reason: 'coins' };

    run.coins -= item.cost;
    run.relics.push(item.relicId);
    item.sold = true;

    const meta = loadMeta();
    if (!meta.discoveredRelics.includes(item.relicId)) {
      meta.discoveredRelics.push(item.relicId);
      saveMeta(meta);
    }
    saveActiveRun(run);
    return { ok: true };
  }

  function sellRelic(run, slotIndex) {
    if (slotIndex < 0 || slotIndex >= run.relics.length) return false;
    const rid = run.relics[slotIndex];
    const relic = D().getRelicById(rid);
    const refund = relic ? Math.max(2, Math.floor(relic.cost / 2)) : 2;
    run.relics.splice(slotIndex, 1);
    run.coins += refund;
    saveActiveRun(run);
    return refund;
  }

  function buyAddUpgradedBooster(run, boosterIndex) {
    if (!run.shop || run.phase !== 'shop') return { ok: false, reason: 'invalid' };
    const b = run.shop.boosters[boosterIndex];
    if (!b || b.sold || b.kind !== 'add_upgraded') return { ok: false, reason: 'invalid' };
    if (run.coins < b.cost) return { ok: false, reason: 'coins' };

    run.coins -= b.cost;
    b.sold = true;
    const isNum = Math.random() < 0.72;
    const enhPool = ['foil', 'gold', 'mult'];
    const enh = enhPool[Math.floor(Math.random() * enhPool.length)];
    const val = isNum
      ? String(Math.floor(Math.random() * 9) + 1)
      : ['+', '−', '×', '÷'][Math.floor(Math.random() * 4)];
    const card = makeCard(isNum ? 'num' : 'op', val, enh);
    run.deck.push(card);
    saveActiveRun(run);
    return { ok: true, card };
  }

  function applyCardBoosterToDeckCard(run, boosterIndex, cardUid) {
    if (!run.shop || run.phase !== 'shop') return { ok: false, reason: 'invalid' };
    const b = run.shop.boosters[boosterIndex];
    if (!b || b.sold) return { ok: false, reason: 'invalid' };
    if (run.coins < b.cost) return { ok: false, reason: 'coins' };

    const idx = run.deck.findIndex((c) => c.uid === cardUid);
    if (idx === -1) return { ok: false, reason: 'invalid' };

    if (b.kind === 'remove_card') {
      if (run.deck.length <= 10) return { ok: false, reason: 'minDeck' };
      run.deck.splice(idx, 1);
    } else if (b.kind === 'enhance') {
      run.deck[idx].enhancement = b.enhancement;
    } else {
      return { ok: false, reason: 'invalid' };
    }

    run.coins -= b.cost;
    b.sold = true;
    saveActiveRun(run);
    return { ok: true };
  }

  function advanceToNextBlind(run) {
    let nextAnte = run.ante;
    let nextBlind = run.blindIndex + 1;
    if (nextBlind > 2) {
      nextAnte += 1;
      nextBlind = 0;
      const bossId = pickBossForAnte(nextAnte, run.usedBosses || []);
      run.bossId = bossId;
      run.usedBosses = [...(run.usedBosses || []), bossId];
    }
    const meta = loadMeta();
    if (nextAnte > meta.highestAnte) {
      meta.highestAnte = nextAnte;
      saveMeta(meta);
    }
    run.shop = null;
    startBlind(run, nextAnte, nextBlind);
    saveActiveRun(run);
  }

  function enterEndlessMode(run) {
    run.endless = true;
    run.phase = 'shop';
    generateShop(run, 0);
    saveActiveRun(run);
  }

  function clearSavedRun() {
    saveActiveRun(null);
  }

  function buildShareSummary(run, lang) {
    const t = D().I18N[lang] || D().I18N.en;
    const anteTxt = `${t.anteLabel} ${run.ante}`;
    const blindTxt = run.blindIndex === 0 ? t.blindSmall : run.blindIndex === 1 ? t.blindBig : t.blindBoss;
    const relicNames = run.relics.length
      ? run.relics.map((id) => D().getRelicById(id)?.name[lang] || id).join(', ')
      : (lang === 'es' ? 'Ninguna' : 'None');
    const url = lang === 'es' ? 'https://mathvoro.com/es/games/mathrogue/' : 'https://mathvoro.com/games/mathrogue/';
    return t.shareTemplate
      .replace('{ante}', anteTxt)
      .replace('{blind}', blindTxt)
      .replace('{bestHand}', String(run.bestHand || 0))
      .replace('{relics}', String(run.relics.length))
      .replace('{relicNames}', relicNames)
      .replace('{url}', url);
  }

  window.MathRogueEngine = {
    loadMeta,
    saveMeta,
    loadActiveRun,
    saveActiveRun,
    clearSavedRun,
    createNewRun,
    isCardDisabledByBoss,
    previewEquation,
    tapHandCard,
    removeTrayIndex,
    clearTray,
    toggleDiscardMode,
    confirmDiscard,
    computeAndApplyPlayHand,
    rerollShop,
    buyRelic,
    sellRelic,
    buyAddUpgradedBooster,
    applyCardBoosterToDeckCard,
    advanceToNextBlind,
    enterEndlessMode,
    buildShareSummary
  };
})();
