/* MathRogue UI Renderer & Event Controller */
(() => {
  'use strict';

  const LANG = document.documentElement.lang === 'es' ? 'es' : 'en';
  const D = () => window.MathRogueData;
  const E = () => window.MathRogueEngine;
  const A = () => window.MathRogueAudio;
  const M = () => window.MathRogueEmblems;

  const THEME_KEY = 'mathvoro-theme';
  const PORTAL_KEY = 'mathvoro_portal_v3';

  let currentRun = null;
  let lastFinishedRun = null;
  let isAnimating = false;
  let pendingBoosterIndex = null;
  let toastTimer = null;

  const $ = (id) => document.getElementById(id);

  function t() {
    return D().I18N[LANG] || D().I18N.en;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlightStats(escapedText) {
    return escapedText.replace(
      /(×\s?\d+(?:[.,]\d+)?(?:\s?Mult)?)|(\+\d+(?:[.,]\d+)?\s?Mult)|(\+?\$\d+(?:\s?(?:Coins?|Monedas?))?)|(\+\d+(?:[.,]\d+)?\s?(?:Chips|Fichas))/g,
      (match, m1, m2, coin, chips) => {
        if (m1 || m2) return `<span class="mr-stat stat-mult">${match}</span>`;
        if (coin) return `<span class="mr-stat stat-coin">${match}</span>`;
        if (chips) return `<span class="mr-stat stat-chips">${match}</span>`;
        return match;
      }
    );
  }

  function statPillClass(text) {
    if (text.includes('×')) return 'pill-mult';
    if (text.includes('$')) return 'pill-coin';
    return 'pill-chips';
  }

  function relicDescText(relic, run) {
    const stacks = (run && run.discardEngineStacks) || 0;
    return relic.desc[LANG].replace('{chips}', String(stacks * 12));
  }

  function showToast(msg) {
    const el = $('mrToast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2400);
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  // Theme sync
  function getInitialTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
      const portal = JSON.parse(localStorage.getItem(PORTAL_KEY) || 'null');
      if (portal && (portal.theme === 'light' || portal.theme === 'dark')) return portal.theme;
    } catch (_) {}
    return 'dark';
  }

  let currentTheme = getInitialTheme();
  function applyTheme(next) {
    currentTheme = next === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', currentTheme);
    const btn = $('btnTheme');
    if (btn) btn.textContent = currentTheme === 'dark' ? '☀️' : '🌙';
    try {
      localStorage.setItem(THEME_KEY, currentTheme);
      const portal = JSON.parse(localStorage.getItem(PORTAL_KEY) || 'null');
      if (portal && typeof portal === 'object') {
        portal.theme = currentTheme;
        localStorage.setItem(PORTAL_KEY, JSON.stringify(portal));
      }
    } catch (_) {}
  }

  function syncMuteUI() {
    const btn = $('btnSound');
    if (!btn) return;
    const muted = A().isMuted();
    btn.textContent = muted ? '🔇' : '🔊';
    btn.setAttribute('aria-pressed', String(!muted));
    btn.title = muted ? t().mutedOn : t().mutedOff;
  }

  function showView(viewId) {
    ['viewMenu', 'viewPlay', 'viewShop'].forEach((id) => {
      const el = $(id);
      if (el) el.hidden = id !== viewId;
    });
  }

  function renderMenu() {
    showView('viewMenu');
    const copy = t();
    const meta = E().loadMeta();
    const saved = E().loadActiveRun();

    $('menuBestHand').textContent = String(meta.bestHand || 0);
    $('menuHighestAnte').textContent = String(meta.highestAnte || 1);
    $('menuWins').textContent = String(meta.wins || 0);

    const resumeBtn = $('btnResumeRun');
    if (resumeBtn) {
      resumeBtn.hidden = !saved;
      if (saved) {
        const blindLbl = saved.blindIndex === 0 ? copy.blindSmall : saved.blindIndex === 1 ? copy.blindBig : copy.blindBoss;
        resumeBtn.textContent = `${copy.resumeRun} (${copy.anteLabel} ${saved.ante} · ${blindLbl})`;
      }
    }

    const decksEl = $('decksGrid');
    decksEl.innerHTML = D().STARTER_DECKS.map((deck) => {
      const unlocked = deck.isUnlocked(meta);
      const selected = unlocked && meta.selectedDeck === deck.id;
      return `
        <button type="button" class="mr-deck-card ${selected ? 'is-selected' : ''} ${!unlocked ? 'is-locked' : ''}" data-deck-id="${deck.id}" ${!unlocked ? 'disabled' : ''}>
          <div class="mr-deck-head">
            <span>${deck.icon} ${escapeHtml(deck.name[LANG])}</span>
            <span>${unlocked ? (selected ? '✓' : '') : '🔒 ' + copy.locked}</span>
          </div>
          <p>${escapeHtml(deck.desc[LANG])}</p>
          <span class="mr-deck-unlock">${escapeHtml(deck.unlockHint[LANG])}</span>
        </button>
      `;
    }).join('');

    decksEl.querySelectorAll('[data-deck-id]').forEach((btn) => {
      btn.onclick = () => {
        A().cardTap();
        const m = E().loadMeta();
        m.selectedDeck = btn.dataset.deckId;
        E().saveMeta(m);
        renderMenu();
      };
    });
  }

  function renderRelicSlots(containerId, run, allowSell) {
    const el = $(containerId);
    if (!el) return;
    const copy = t();
    const html = [];
    for (let i = 0; i < 5; i++) {
      const rid = run.relics[i];
      if (!rid) {
        html.push(`
          <div class="mr-relic-slot is-empty" data-slot="${i}">
            <span class="mr-socket-plus">+</span>
            <span>${escapeHtml(copy.emptySlot)}</span>
          </div>
        `);
      } else {
        const relic = D().getRelicById(rid);
        const refund = relic ? Math.max(2, Math.floor(relic.cost / 2)) : 2;
        const name = escapeHtml(relic.name[LANG]);
        const desc = relicDescText(relic, run);
        const statText = M().stat(rid);
        const pillCls = statPillClass(statText);
        html.push(`
          <div class="mr-relic-slot rarity-${relic.rarity}" data-slot="${i}" data-relic-id="${rid}" tabindex="0" aria-label="${name}">
            <div class="mr-medallion rarity-${relic.rarity}">${M().relic(rid)}</div>
            <div class="mr-relic-name">${name}</div>
            <div class="mr-stat-pill ${pillCls}">${escapeHtml(statText)}</div>
            ${allowSell ? `<button type="button" class="mr-sell-pill" data-sell-slot="${i}">${escapeHtml(copy.sell)} +$${refund}</button>` : ''}
            <div class="mr-relic-tip" role="tooltip">
              <strong>${relic.icon} ${name}</strong>
              <p>${highlightStats(escapeHtml(desc))}</p>
            </div>
          </div>
        `);
      }
    }
    el.innerHTML = html.join('');

    if (allowSell) {
      el.querySelectorAll('[data-sell-slot]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          if (isAnimating) return;
          const slot = Number(btn.dataset.sellSlot);
          const refund = E().sellRelic(run, slot);
          if (refund) {
            A().coin();
            showToast(`+$${refund}`);
            if (run.phase === 'shop') renderShop();
            else renderPlay();
          }
        };
      });
    }
  }

  function cardHTML(card, { tag = 'button', extraClass = '', attrs = '', disabled = false, sub = true } = {}) {
    const copy = t();
    const enhLabel = card.enhancement === 'foil'
      ? '+20'
      : card.enhancement === 'gold'
      ? '+$2'
      : card.enhancement === 'mult'
      ? '×2'
      : '';
    const enhClass = card.enhancement ? `enh-${card.enhancement}` : '';
    const familyClass = card.type === 'op' ? 'mr-card--op' : 'mr-card--num';
    const val = escapeHtml(card.value);
    const subLabel = card.enhancement ? copy.enhLabels[card.enhancement] : (card.type === 'op' ? 'OP' : 'NUM');
    const openTag = tag === 'div'
      ? `<div class="mr-card ${familyClass} ${enhClass} ${extraClass}" ${attrs}>`
      : `<button type="button" class="mr-card ${familyClass} ${enhClass} ${extraClass}" ${attrs} ${disabled ? 'disabled' : ''}>`;
    const closeTag = tag === 'div' ? '</div>' : '</button>';
    return `
      ${openTag}
        <span class="mr-card-frame"></span>
        <span class="mr-pip mr-pip--tl mono">${val}</span>
        ${enhLabel ? `<span class="mr-card-ribbon mono">${enhLabel}</span>` : ''}
        <span class="mr-card-val mono">${val}</span>
        <span class="mr-pip mr-pip--br mono">${val}</span>
        ${sub ? `<span class="mr-card-sub">${escapeHtml(subLabel)}</span>` : ''}
      ${closeTag}
    `;
  }

  function getHintText(reasonCode, zeroTaxed) {
    const copy = t();
    if (zeroTaxed) return copy.hintZeroTax;
    const map = {
      empty: copy.hintEmpty,
      startsWithOp: copy.hintStartsWithOp,
      adjacentNums: copy.hintAdjacentNums,
      adjacentOps: copy.hintAdjacentOps,
      endsWithOp: copy.hintEndsWithOp,
      divZero: copy.hintDivZero,
      minChain: copy.hintMinChain,
      syntax: copy.hintSyntax
    };
    return map[reasonCode] || copy.hintSyntax;
  }

  function renderPlay() {
    if (!currentRun) return;
    showView('viewPlay');
    const copy = t();
    const run = currentRun;

    // HUD
    const blindName = run.blindIndex === 0 ? copy.blindSmall : run.blindIndex === 1 ? copy.blindBig : copy.blindBoss;
    const anteText = run.endless ? `${copy.anteLabel} ${run.ante} (${copy.endlessLabel})` : `${copy.anteLabel} ${run.ante} / 8`;
    $('hudAnte').textContent = anteText;
    $('hudBlindName').textContent = blindName;
    $('hudTarget').textContent = String(run.targetScore);
    $('hudScore').textContent = String(run.roundScore);
    $('hudHands').textContent = String(run.handsLeft);
    $('hudDiscards').textContent = String(run.discardsLeft);
    $('hudCoins').textContent = `$${run.coins}`;

    const pct = Math.min(100, Math.round((run.roundScore / Math.max(1, run.targetScore)) * 100));
    $('hudProgressFill').style.width = `${pct}%`;

    // Boss Banner
    const bossEl = $('bossBanner');
    const boss = D().getBossById(run.bossId);
    if (run.blindIndex === 2 && boss) {
      bossEl.hidden = false;
      $('bossTitle').textContent = `${boss.icon} ${boss.name[LANG]}`;
      $('bossDesc').textContent = boss.desc[LANG];
    } else if (boss) {
      bossEl.hidden = false;
      $('bossTitle').textContent = `${LANG === 'es' ? 'Próximo Jefe' : 'Upcoming Boss'}: ${boss.icon} ${boss.name[LANG]}`;
      $('bossDesc').textContent = boss.desc[LANG];
    } else {
      bossEl.hidden = true;
    }

    // Relics Bar
    renderRelicSlots('playRelicsBar', run, !isAnimating);

    // Equation Tray
    const trayEl = $('equationTray');
    const trayCards = run.trayUids.map((uid) => run.hand.find((c) => c.uid === uid)).filter(Boolean);
    if (!trayCards.length) {
      trayEl.innerHTML = `<div class="mr-equation-placeholder">${escapeHtml(run.discardMode ? copy.discardHint : copy.equationPlaceholder)}</div>`;
    } else {
      trayEl.innerHTML = trayCards.map((card, idx) =>
        cardHTML(card, {
          extraClass: 'in-tray',
          attrs: `data-tray-idx="${idx}"`,
          disabled: isAnimating,
          sub: false
        })
      ).join('');

      trayEl.querySelectorAll('[data-tray-idx]').forEach((btn) => {
        btn.onclick = () => {
          if (isAnimating) return;
          A().cardRemove();
          E().removeTrayIndex(run, Number(btn.dataset.trayIdx));
          renderPlay();
        };
      });
    }

    // Live Preview & Play Hand button
    const preview = E().previewEquation(run);
    const playBtn = $('btnPlayHand');
    const discardBtn = $('btnDiscardMode');
    const clearBtn = $('btnClearTray');

    const chipsEl = $('previewChips');
    const multEl = $('previewMult');
    const resultEl = $('previewResult');
    const combosEl = $('previewCombos');
    const hintEl = $('previewHint');

    if (run.discardMode) {
      resultEl.textContent = `${run.discardUids.length}/5`;
      chipsEl.textContent = `${copy.baseChips}: —`;
      multEl.textContent = `${copy.multLabel}: —`;
      combosEl.innerHTML = '';
      hintEl.textContent = copy.discardHint;
      playBtn.disabled = true;
      discardBtn.textContent = `${copy.discardModeOn} (${run.discardUids.length})`;
      discardBtn.className = 'mr-btn mr-btn-danger';
      clearBtn.textContent = LANG === 'es' ? 'Cancelar' : 'Cancel';
    } else if (preview.valid) {
      resultEl.textContent = `= ${preview.displayValue}`;
      chipsEl.textContent = `${copy.baseChips}: ${preview.baseChips}`;
      multEl.textContent = `${copy.multLabel}: ×${preview.previewMult}`;
      combosEl.innerHTML = preview.combos
        .map((cb) => `<span class="mr-combo-tag">${escapeHtml(copy.comboNames[cb.id] || cb.id)}</span>`)
        .join('');
      hintEl.textContent = preview.zeroTaxed ? copy.hintZeroTax : '';
      playBtn.disabled = isAnimating || run.handsLeft <= 0;
      discardBtn.textContent = `${copy.discardModeBtn} (${run.discardsLeft})`;
      discardBtn.className = 'mr-btn mr-btn-secondary';
      discardBtn.disabled = isAnimating || run.discardsLeft <= 0;
      clearBtn.textContent = copy.clearTray;
    } else {
      resultEl.textContent = '= ?';
      chipsEl.textContent = `${copy.baseChips}: 0`;
      multEl.textContent = `${copy.multLabel}: ×1`;
      combosEl.innerHTML = '';
      hintEl.textContent = getHintText(preview.reasonCode, false);
      playBtn.disabled = true;
      discardBtn.textContent = `${copy.discardModeBtn} (${run.discardsLeft})`;
      discardBtn.className = 'mr-btn mr-btn-secondary';
      discardBtn.disabled = isAnimating || run.discardsLeft <= 0;
      clearBtn.textContent = copy.clearTray;
    }

    // Hand Grid (8 cards)
    const handEl = $('handGrid');
    const usedSet = new Set(run.trayUids);
    const discSet = new Set(run.discardUids);
    handEl.innerHTML = run.hand.map((card) => {
      const used = usedSet.has(card.uid);
      const selDiscard = discSet.has(card.uid);
      const bossDisabled = E().isCardDisabledByBoss(run, card);
      const extraClass = [
        used ? 'is-used' : '',
        selDiscard ? 'is-discard-selected' : '',
        bossDisabled ? 'is-boss-disabled' : ''
      ].filter(Boolean).join(' ');
      return cardHTML(card, {
        extraClass,
        attrs: `data-card-uid="${card.uid}"`,
        disabled: isAnimating || bossDisabled,
        sub: true
      });
    }).join('');

    handEl.querySelectorAll('[data-card-uid]').forEach((btn) => {
      btn.onclick = () => {
        if (isAnimating) return;
        A().cardTap();
        E().tapHandCard(run, btn.dataset.cardUid);
        renderPlay();
      };
    });
  }

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function runAnimatedTally(res) {
    isAnimating = true;
    renderPlay();
    const banner = $('tallyBanner');
    const labelEl = $('tallyStepLabel');
    const mathEl = $('tallyStepMath');
    const copy = t();
    banner.hidden = false;

    for (let i = 0; i < res.steps.length; i++) {
      const step = res.steps[i];
      document.querySelectorAll('#playRelicsBar .mr-relic-slot').forEach((el) => el.classList.remove('is-triggered'));

      if (step.kind === 'base') {
        labelEl.textContent = `${copy.tallyBase}: ${step.value}`;
        mathEl.textContent = `${step.chips} × ${step.mult}`;
        A().cardTap();
      } else if (step.kind === 'cards') {
        labelEl.textContent = copy.tallyCards;
        mathEl.textContent = `${step.chips} × ${step.mult}`;
        A().combo();
      } else if (step.kind === 'combos') {
        labelEl.textContent = `${copy.tallyCombos}: ${step.combos.map((c) => copy.comboNames[c.id]).join(' + ')}`;
        mathEl.textContent = `${step.chips} × ${step.mult}`;
        A().combo();
      } else if (step.kind === 'relic') {
        const relic = D().getRelicById(step.relicId);
        labelEl.textContent = `${relic.icon} ${relic.name[LANG]} (${step.badge})`;
        mathEl.textContent = `${step.chips} × ${step.mult}`;
        const slotEl = document.querySelector(`#playRelicsBar .mr-relic-slot[data-slot="${step.slotIndex}"]`);
        if (slotEl) slotEl.classList.add('is-triggered');
        A().relic(i);
      } else if (step.kind === 'total') {
        labelEl.textContent = `${copy.tallyTotal}: +${step.handTotal}`;
        mathEl.textContent = `${step.chips} × ${step.mult} = ${step.handTotal}`;
        A().tallySlam();
      }
      await delay(460);
    }

    document.querySelectorAll('#playRelicsBar .mr-relic-slot').forEach((el) => el.classList.remove('is-triggered'));
    if (res.glassShattered) {
      showToast(copy.glassShattered);
    } else if (res.coinsEarned > 0) {
      A().coin();
      showToast(`+$${res.coinsEarned}`);
    }

    await delay(280);
    banner.hidden = true;
    isAnimating = false;

    if (res.outcome === 'victory') {
      A().win();
      openOutcomeModal('victory');
    } else if (res.outcome === 'gameover') {
      A().lose();
      lastFinishedRun = JSON.parse(JSON.stringify(currentRun));
      openOutcomeModal('gameover');
    } else if (res.outcome === 'blind_cleared') {
      A().win();
      renderShop();
    } else {
      renderPlay();
    }
  }

  function buyButtonHTML({ sold, blocked, blockedLabel, affordable, cost, attr, idx }) {
    const copy = t();
    if (sold) {
      return `<button type="button" class="mr-btn mr-buy is-sold" disabled>✓ ${escapeHtml(copy.soldOut.toUpperCase())}</button>`;
    }
    if (blocked) {
      return `<button type="button" class="mr-btn mr-buy is-blocked" ${attr}="${idx}" disabled>${escapeHtml(blockedLabel || copy.slotsFull)}</button>`;
    }
    if (!affordable) {
      return `<button type="button" class="mr-btn mr-buy is-unaffordable" ${attr}="${idx}" disabled title="${escapeHtml(copy.notEnoughCoins)}">🔒 ${escapeHtml(copy.buy)} <span class="mr-price">$${cost}</span></button>`;
    }
    return `<button type="button" class="mr-btn mr-buy is-affordable" ${attr}="${idx}">${escapeHtml(copy.buy)} $${cost}</button>`;
  }

  function renderShop() {
    if (!currentRun || !currentRun.shop) return;
    showView('viewShop');
    const copy = t();
    const run = currentRun;
    const shop = run.shop;

    $('shopCoins').textContent = `$${run.coins}`;
    $('shopNextLabel').textContent = `${copy.anteLabel} ${run.ante} · ${run.blindIndex === 0 ? copy.blindBig : run.blindIndex === 1 ? copy.blindBoss : `${copy.anteLabel} ${run.ante + 1}`}`;

    const pay = run.lastPayout;
    if (pay) {
      $('shopPayoutBanner').hidden = false;
      $('shopPayoutBanner').textContent = copy.shopInterest
        .replace('${base}', pay.base)
        .replace('${hands}', pay.hands)
        .replace('${interest}', pay.interest)
        .replace('${total}', pay.total);
    } else {
      $('shopPayoutBanner').hidden = true;
    }

    const rerollBtn = $('btnShopReroll');
    const rerollAffordable = run.coins >= shop.rerollCost;
    rerollBtn.classList.toggle('is-unaffordable', !rerollAffordable);
    rerollBtn.innerHTML = `🔄 ${escapeHtml(copy.rerollBtn)} <span class="mr-price">$${shop.rerollCost}</span>`;
    rerollBtn.disabled = !rerollAffordable;

    renderRelicSlots('shopRelicsBar', run, true);

    const grid = $('shopOffersGrid');
    const cardsHtml = [];

    shop.relics.forEach((offer, idx) => {
      const relic = D().getRelicById(offer.relicId);
      const blocked = !offer.sold && run.relics.length >= 5;
      const affordable = !offer.sold && !blocked && run.coins >= offer.cost;
      const desc = relicDescText(relic, run);

      cardsHtml.push(`
        <article class="mr-relic-card rarity-${relic.rarity}">
          <span class="mr-rarity ${relic.rarity}">${relic.rarity.toUpperCase()}</span>
          <div class="mr-medallion lg rarity-${relic.rarity}">${M().relic(offer.relicId)}</div>
          <div>
            <h4>${escapeHtml(relic.name[LANG])}</h4>
            <p class="mr-desc">${highlightStats(escapeHtml(desc))}</p>
          </div>
          ${buyButtonHTML({
            sold: offer.sold,
            blocked,
            blockedLabel: copy.slotsFull,
            affordable,
            cost: offer.cost,
            attr: 'data-buy-relic',
            idx
          })}
        </article>
      `);
    });

    shop.boosters.forEach((b, idx) => {
      const title = copy.shopBoosters[`${b.key}Title`];
      const desc = copy.shopBoosters[`${b.key}Desc`];
      const blocked = !b.sold && b.kind === 'remove_card' && run.deck.length <= 10;
      const affordable = !b.sold && !blocked && run.coins >= b.cost;
      const packClass = b.kind === 'enhance'
        ? `pack-${b.enhancement}`
        : b.kind === 'add_upgraded'
        ? 'pack-add'
        : 'pack-remove';
      const ribbon = b.kind === 'remove_card' ? 'DECK' : 'BOOSTER';

      cardsHtml.push(`
        <article class="mr-pack ${packClass}">
          <span class="mr-pack-crimp top" aria-hidden="true"></span>
          <span class="mr-rarity">${ribbon}</span>
          <div class="mr-medallion lg">${M().booster(b.key)}</div>
          <div>
            <h4>${escapeHtml(title)}</h4>
            <p class="mr-desc">${highlightStats(escapeHtml(desc))}</p>
          </div>
          ${buyButtonHTML({
            sold: b.sold,
            blocked,
            blockedLabel: LANG === 'es' ? 'Mín. 10 cartas' : 'Min 10 cards',
            affordable,
            cost: b.cost,
            attr: 'data-buy-booster',
            idx
          })}
          <span class="mr-pack-crimp bottom" aria-hidden="true"></span>
        </article>
      `);
    });

    grid.innerHTML = cardsHtml.join('');

    grid.querySelectorAll('[data-buy-relic]').forEach((btn) => {
      btn.onclick = () => {
        const res = E().buyRelic(run, Number(btn.dataset.buyRelic));
        if (res.ok) {
          A().shopBuy();
          renderShop();
        } else {
          A().error();
          showToast(res.reason === 'full' ? copy.slotsFull : copy.notEnoughCoins);
        }
      };
    });

    grid.querySelectorAll('[data-buy-booster]').forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.buyBooster);
        const booster = run.shop.boosters[idx];
        if (!booster || booster.sold) return;
        if (booster.kind === 'add_upgraded') {
          const res = E().buyAddUpgradedBooster(run, idx);
          if (res.ok) {
            A().shopBuy();
            showToast(`+1 ${res.card.value} (${res.card.enhancement.toUpperCase()})`);
            renderShop();
          } else {
            A().error();
            showToast(copy.notEnoughCoins);
          }
        } else {
          pendingBoosterIndex = idx;
          openCardPickerModal(booster);
        }
      };
    });
  }

  function openCardPickerModal(booster) {
    if (!currentRun) return;
    const copy = t();
    $('cardPickerTitle').textContent = copy.pickCardTitle;
    const list = $('cardPickerGrid');
    list.innerHTML = currentRun.deck.map((card) =>
      cardHTML(card, {
        attrs: `data-pick-uid="${card.uid}"`,
        sub: true
      })
    ).join('');

    list.querySelectorAll('[data-pick-uid]').forEach((btn) => {
      btn.onclick = () => {
        const res = E().applyCardBoosterToDeckCard(currentRun, pendingBoosterIndex, btn.dataset.pickUid);
        if (res.ok) {
          A().shopBuy();
          $('modalCardPicker').hidden = true;
          pendingBoosterIndex = null;
          renderShop();
        } else {
          A().error();
        }
      };
    });

    $('modalCardPicker').hidden = false;
  }

  function openCodexModal() {
    const meta = E().loadMeta();
    const copy = t();
    const discovered = new Set(meta.discoveredRelics || []);
    $('codexTitle').textContent = `${copy.codexTitle} (${discovered.size}/${D().RELICS.length})`;
    $('codexSub').textContent = copy.codexSub;
    $('codexGrid').innerHTML = D().RELICS.map((r) => {
      const isDisc = discovered.has(r.id);
      const desc = relicDescText(r, null);
      return `
        <div class="mr-codex-card rarity-${r.rarity} ${isDisc ? '' : 'is-undiscovered'}">
          <div class="mr-medallion sm rarity-${r.rarity}">${M().relic(r.id)}</div>
          <div style="min-width:0;flex:1;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
              <span class="mr-codex-title">${escapeHtml(r.name[LANG])}</span>
              <span class="mr-rarity ${r.rarity}">${r.rarity.toUpperCase()}</span>
            </div>
            <p class="mr-codex-desc">${highlightStats(escapeHtml(desc))}</p>
          </div>
        </div>
      `;
    }).join('');
    $('modalCodex').hidden = false;
  }

  function openDeckModal() {
    if (!currentRun) return;
    const copy = t();
    $('deckModalTitle').textContent = `${copy.deckModalTitle} (${currentRun.deck.length})`;
    $('deckModalGrid').innerHTML = currentRun.deck.map((card) =>
      cardHTML(card, {
        tag: 'div',
        attrs: 'style="cursor:default;"',
        sub: true
      })
    ).join('');
    $('modalDeck').hidden = false;
  }

  function openOutcomeModal(kind) {
    const copy = t();
    const run = kind === 'victory' ? currentRun : (lastFinishedRun || currentRun);
    $('outcomeTitle').textContent = kind === 'victory' ? copy.victoryTitle : copy.gameOverTitle;
    $('outcomeSub').textContent = kind === 'victory' ? copy.victorySub : copy.gameOverSub;
    $('outAnte').textContent = `${copy.anteLabel} ${run.ante}`;
    $('outBestHand').textContent = String(run.bestHand || 0);
    $('outRelics').textContent = `${run.relics.length}/5`;

    $('btnEnterEndless').hidden = kind !== 'victory';
    $('modalOutcome').hidden = false;
  }

  function wireEvents() {
    $('btnTheme').onclick = () => {
      A().cardTap();
      applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
    };

    $('btnSound').onclick = () => {
      A().toggleMute();
      syncMuteUI();
    };

    $('btnStartRun').onclick = () => {
      A().shopBuy();
      const meta = E().loadMeta();
      currentRun = E().createNewRun(meta.selectedDeck);
      renderPlay();
    };

    $('btnResumeRun').onclick = () => {
      const saved = E().loadActiveRun();
      if (!saved) {
        renderMenu();
        return;
      }
      A().cardTap();
      currentRun = saved;
      if (currentRun.phase === 'shop') renderShop();
      else if (currentRun.phase === 'victory') openOutcomeModal('victory');
      else renderPlay();
    };

    $('btnPlayHand').onclick = () => {
      if (!currentRun || isAnimating) return;
      const res = E().computeAndApplyPlayHand(currentRun);
      if (!res) {
        A().error();
        return;
      }
      runAnimatedTally(res);
    };

    $('btnDiscardMode').onclick = () => {
      if (!currentRun || isAnimating) return;
      if (currentRun.discardMode) {
        if (currentRun.discardUids.length > 0) {
          A().discard();
          E().confirmDiscard(currentRun);
        } else {
          A().error();
        }
      } else {
        if (currentRun.discardsLeft <= 0) {
          A().error();
          showToast(t().noDiscardsLeft);
          return;
        }
        A().cardTap();
        E().toggleDiscardMode(currentRun);
      }
      renderPlay();
    };

    $('btnClearTray').onclick = () => {
      if (!currentRun || isAnimating) return;
      A().cardRemove();
      if (currentRun.discardMode) {
        E().toggleDiscardMode(currentRun);
      } else {
        E().clearTray(currentRun);
      }
      renderPlay();
    };

    $('btnViewDeck').onclick = openDeckModal;
    $('btnCodex').onclick = openCodexModal;
    $('btnMenuCodex').onclick = openCodexModal;
    $('btnHelp').onclick = () => { $('modalHelp').hidden = false; };
    $('btnMenuHelp').onclick = () => { $('modalHelp').hidden = false; };

    $('btnShopReroll').onclick = () => {
      if (!currentRun) return;
      const res = E().rerollShop(currentRun);
      if (res.ok) {
        A().cardTap();
        renderShop();
      } else {
        A().error();
        showToast(t().notEnoughCoins);
      }
    };

    $('btnNextBlind').onclick = () => {
      if (!currentRun) return;
      A().shopBuy();
      E().advanceToNextBlind(currentRun);
      renderPlay();
    };

    $('btnEnterEndless').onclick = () => {
      if (!currentRun) return;
      $('modalOutcome').hidden = true;
      E().enterEndlessMode(currentRun);
      renderShop();
    };

    $('btnOutcomeNewRun').onclick = () => {
      $('modalOutcome').hidden = true;
      E().clearSavedRun();
      currentRun = null;
      renderMenu();
    };

    $('btnShareRun').onclick = async () => {
      const run = lastFinishedRun || currentRun;
      if (!run) return;
      const text = E().buildShareSummary(run, LANG);
      await copyText(text);
      A().coin();
      showToast(t().copiedToast);
    };

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.onclick = () => {
        const modal = btn.closest('.mr-modal-backdrop');
        if (modal) modal.hidden = true;
      };
    });

    document.querySelectorAll('.mr-modal-backdrop').forEach((bg) => {
      bg.addEventListener('click', (e) => {
        if (e.target === bg && bg.id !== 'modalOutcome') bg.hidden = true;
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        ['modalCodex', 'modalDeck', 'modalHelp', 'modalCardPicker'].forEach((id) => {
          const el = $(id);
          if (el) el.hidden = true;
        });
      }
    });
  }

  function init() {
    applyTheme(currentTheme);
    syncMuteUI();
    wireEvents();
    renderMenu();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
