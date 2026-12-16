/* MathRogue Data — 22 Synergistic Relics, 10 Boss Blinds, 4 Starter Decks, and Full EN/ES Localization */
(() => {
  'use strict';

  const P = () => window.MathRogueParser;

  const I18N = {
    en: {
      title: 'MathRogue',
      subtitle: 'Math Roguelike Deckbuilder',
      backHome: '← MathVoro',
      kicker: 'ROGUELIKE EQUATION DECKBUILDER',
      heroTitle: 'Forge Equations. Break the Target.',
      heroDesc: 'Draft cards from an 8-card hand, respect PEMDAS, trigger Prime & Palindrome combos, stack 22 synergistic Relics across 8 Antes + Endless Mode, and survive Boss Blinds.',
      newRun: 'Start New Run',
      resumeRun: 'Resume Run',
      codexBtn: 'Relic Codex',
      howBtn: 'How to Play',
      deckTitle: 'Select Starter Deck',
      locked: 'Locked',
      statBestHand: 'Best Hand',
      statHighestAnte: 'Highest Ante',
      statWins: 'Runs Won',
      anteLabel: 'Ante',
      endlessLabel: 'Endless',
      blindSmall: 'Small Blind',
      blindBig: 'Big Blind',
      blindBoss: 'Boss Blind',
      targetLabel: 'Round Target',
      scoreLabel: 'Round Score',
      handsLabel: 'Hands',
      discardsLabel: 'Discards',
      coinsLabel: 'Coins',
      relicsTitle: 'Active Relics (5 Slots — Sell Anytime)',
      emptySlot: 'Empty Slot',
      sell: 'Sell',
      equationPlaceholder: 'Tap cards below to build an equation (e.g. 7 × 8 + 4)...',
      playHand: 'Play Hand',
      discardModeOn: 'Discard Selected',
      discardModeBtn: 'Discard Mode',
      clearTray: 'Clear',
      viewDeck: 'Deck',
      liveResult: 'Result',
      baseChips: 'Chips',
      multLabel: 'Mult',
      hintEmpty: 'Tap cards to build a valid equation.',
      hintStartsWithOp: 'Equations must start with a number card.',
      hintAdjacentNums: 'Place an operator (+, −, ×, ÷) between numbers.',
      hintAdjacentOps: 'Place a number card after an operator.',
      hintEndsWithOp: 'Complete the equation with a number card.',
      hintDivZero: 'Cannot divide by zero.',
      hintMinChain: 'Boss Rule: Use at least 5 cards in your equation.',
      hintSyntax: 'Incomplete equation syntax.',
      hintZeroTax: 'Zero Tax active: results/cards with 0 score 0!',
      discardHint: 'Tap up to 5 cards in your hand, then confirm Discard.',
      noDiscardsLeft: 'No discards left this round!',
      tallyBase: 'Base Result',
      tallyCards: 'Card Bonuses',
      tallyCombos: 'Combos',
      tallyTotal: 'Hand Score',
      glassShattered: 'Glass Lens shattered after scoring!',
      shopTitle: 'Between-Round Shop',
      shopSub: 'Upgrade your build before the next Blind.',
      shopInterest: 'Payout: Base +${base} · Hands +${hands} · Interest +${interest} = +${total}',
      rerollBtn: 'Reroll Shop',
      nextRoundBtn: 'Next Blind →',
      buy: 'Buy',
      soldOut: 'Sold',
      slotsFull: '5/5 Relics (Sell one first)',
      notEnoughCoins: 'Not enough coins',
      pickCardTitle: 'Select a Card from Your Deck',
      pickCardCancel: 'Cancel',
      codexTitle: 'Relic Codex',
      codexSub: 'Discover all 22 Relics during your runs.',
      deckModalTitle: 'Current Deck',
      victoryTitle: 'Ante 8 Conquered!',
      victorySub: 'You beat the final Boss Blind! Continue into Endless Mode or start a fresh run.',
      enterEndless: 'Enter Endless Mode →',
      gameOverTitle: 'Run Ended',
      gameOverSub: 'Your score fell short of the Blind target.',
      playAgain: 'New Run',
      shareRun: 'Share Run',
      copiedToast: 'Run summary copied!',
      mutedOn: 'Muted',
      mutedOff: 'Sound',
      comboNames: {
        prime: 'Prime ×1.5',
        multiple10: '×10 Mult ×1.5',
        palindrome: 'Palindrome ×2',
        doubleDigits: 'Double Digit ×2',
        longChain: 'Long Chain (5+) ×2'
      },
      enhLabels: {
        foil: '+20 Chips',
        gold: '+$2 Gold',
        mult: '×2 Mult'
      },
      shopBoosters: {
        enhanceFoilTitle: 'Foil Booster Pack',
        enhanceFoilDesc: 'Apply Foil (+20 Chips) to any card in your deck.',
        enhanceGoldTitle: 'Gold Booster Pack',
        enhanceGoldDesc: 'Apply Gold (+$2 when played) to any card in your deck.',
        enhanceMultTitle: 'Prism Booster Pack',
        enhanceMultDesc: 'Apply ×2 Mult to any card in your deck.',
        addUpgradedTitle: 'Forged Card Pack',
        addUpgradedDesc: 'Add a random upgraded Number or Operator card to your deck.',
        removeCardTitle: 'Card Shredder',
        removeCardDesc: 'Permanently remove 1 card from your deck to sharpen draws.'
      },
      shareTemplate: '🃏 MathRogue Run\n🏆 Reached: {ante} ({blind})\n💥 Best Hand: {bestHand}\n🔮 Relics: {relics}/5 ({relicNames})\n{url}'
    },
    es: {
      title: 'MathRogue',
      subtitle: 'Roguelike Matemático de Cartas',
      backHome: '← MathVoro',
      kicker: 'ROGUELIKE DE ECUACIONES Y CARTAS',
      heroTitle: 'Forja Ecuaciones. Supera el Objetivo.',
      heroDesc: 'Elige cartas de tu mano de 8, respeta la jerarquía de operaciones, activa combos de Primos y Palíndromos, combina 22 Reliquias en 8 Antes + Modo Infinito y vence a los Jefes.',
      newRun: 'Nueva Partida',
      resumeRun: 'Continuar Partida',
      codexBtn: 'Códice de Reliquias',
      howBtn: 'Cómo Jugar',
      deckTitle: 'Elige tu Mazo Inicial',
      locked: 'Bloqueado',
      statBestHand: 'Mejor Mano',
      statHighestAnte: 'Ante Máximo',
      statWins: 'Victorias',
      anteLabel: 'Ante',
      endlessLabel: 'Infinito',
      blindSmall: 'Ciega Pequeña',
      blindBig: 'Ciega Grande',
      blindBoss: 'Jefe Ciego',
      targetLabel: 'Objetivo',
      scoreLabel: 'Puntuación',
      handsLabel: 'Manos',
      discardsLabel: 'Descartes',
      coinsLabel: 'Monedas',
      relicsTitle: 'Reliquias Activas (5 Ranuras — Vende Cuando Quieras)',
      emptySlot: 'Ranura Vacía',
      sell: 'Vender',
      equationPlaceholder: 'Toca cartas abajo para armar tu ecuación (ej. 7 × 8 + 4)...',
      playHand: 'Jugar Mano',
      discardModeOn: 'Descartar Selección',
      discardModeBtn: 'Modo Descarte',
      clearTray: 'Limpiar',
      viewDeck: 'Mazo',
      liveResult: 'Resultado',
      baseChips: 'Fichas',
      multLabel: 'Mult',
      hintEmpty: 'Toca cartas para construir una ecuación válida.',
      hintStartsWithOp: 'La ecuación debe empezar con un número.',
      hintAdjacentNums: 'Coloca un operador (+, −, ×, ÷) entre los números.',
      hintAdjacentOps: 'Coloca un número después de un operador.',
      hintEndsWithOp: 'Completa la ecuación con una carta numérica.',
      hintDivZero: 'No se puede dividir entre cero.',
      hintMinChain: 'Regla del Jefe: Usa al menos 5 cartas en tu ecuación.',
      hintSyntax: 'Sintaxis de ecuación incompleta.',
      hintZeroTax: 'Impuesto Cero activo: ¡resultados/cartas con 0 puntúan 0!',
      discardHint: 'Toca hasta 5 cartas de tu mano y confirma el Descarte.',
      noDiscardsLeft: '¡No quedan descartes en esta ronda!',
      tallyBase: 'Resultado Base',
      tallyCards: 'Mejoras de Cartas',
      tallyCombos: 'Combos',
      tallyTotal: 'Puntos de Mano',
      glassShattered: '¡La Lente de Cristal se rompió tras puntuar!',
      shopTitle: 'Tienda Entre Rondas',
      shopSub: 'Mejora tu mazo antes de la siguiente Ciega.',
      shopInterest: 'Pago: Base +${base} · Manos +${hands} · Interés +${interest} = +${total}',
      rerollBtn: 'Actualizar Tienda',
      nextRoundBtn: 'Siguiente Ciega →',
      buy: 'Comprar',
      soldOut: 'Vendido',
      slotsFull: '5/5 Reliquias (Vende una primero)',
      notEnoughCoins: 'Monedas insuficientes',
      pickCardTitle: 'Elige una Carta de tu Mazo',
      pickCardCancel: 'Cancelar',
      codexTitle: 'Códice de Reliquias',
      codexSub: 'Descubre las 22 Reliquias durante tus partidas.',
      deckModalTitle: 'Mazo Actual',
      victoryTitle: '¡Ante 8 Conquistado!',
      victorySub: '¡Venciste al Jefe final! Continúa en Modo Infinito o inicia una nueva partida.',
      enterEndless: 'Entrar en Modo Infinito →',
      gameOverTitle: 'Partida Terminada',
      gameOverSub: 'Tu puntuación no alcanzó el objetivo de la Ciega.',
      playAgain: 'Nueva Partida',
      shareRun: 'Compartir',
      copiedToast: '¡Resumen de partida copiado!',
      mutedOn: 'Silencio',
      mutedOff: 'Sonido',
      comboNames: {
        prime: 'Primo ×1.5',
        multiple10: 'Múltiplo 10 ×1.5',
        palindrome: 'Palíndromo ×2',
        doubleDigits: 'Dígitos Dobles ×2',
        longChain: 'Cadena Larga (5+) ×2'
      },
      enhLabels: {
        foil: '+20 Fichas',
        gold: '+$2 Oro',
        mult: '×2 Mult'
      },
      shopBoosters: {
        enhanceFoilTitle: 'Sobre Foil',
        enhanceFoilDesc: 'Aplica Foil (+20 Fichas) a una carta de tu mazo.',
        enhanceGoldTitle: 'Sobre Dorado',
        enhanceGoldDesc: 'Aplica Dorado (+$2 al jugarse) a una carta de tu mazo.',
        enhanceMultTitle: 'Sobre Prisma',
        enhanceMultDesc: 'Aplica ×2 Mult a una carta de tu mazo.',
        addUpgradedTitle: 'Carta Forjada',
        addUpgradedDesc: 'Añade una carta aleatoria mejorada a tu mazo.',
        removeCardTitle: 'Trituradora',
        removeCardDesc: 'Elimina permanentemente 1 carta de tu mazo.'
      },
      shareTemplate: '🃏 Partida de MathRogue\n🏆 Alcanzado: {ante} ({blind})\n💥 Mejor Mano: {bestHand}\n🔮 Reliquias: {relics}/5 ({relicNames})\n{url}'
    }
  };

  // 22 Distinct Synergistic Relics
  const RELICS = [
    {
      id: 'prime-reactor',
      icon: '⚛️',
      rarity: 'rare',
      cost: 6,
      name: { en: 'Prime Reactor', es: 'Reactor Primo' },
      desc: { en: '+50 Chips & ×1.5 Mult if equation result is a Prime number.', es: '+50 Fichas y ×1.5 Mult si el resultado es un número Primo.' },
      apply(ctx) {
        if (ctx.isInt && P().isPrime(ctx.result)) {
          ctx.chips += 50;
          ctx.mult *= 1.5;
          return '+50, ×1.5';
        }
        return null;
      }
    },
    {
      id: 'multiplier-hoarder',
      icon: '✖️',
      rarity: 'common',
      cost: 5,
      name: { en: 'Multiplier Hoarder', es: 'Acaparador de ×' },
      desc: { en: '+0.5 Mult for every × card played in this equation.', es: '+0.5 Mult por cada carta × usada en la ecuación.' },
      apply(ctx) {
        const count = ctx.cards.filter((c) => c.type === 'op' && c.value === '×').length;
        if (count > 0) {
          const bonus = count * 0.5;
          ctx.mult += bonus;
          return `+${bonus} Mult`;
        }
        return null;
      }
    },
    {
      id: 'glass-lens',
      icon: '🔮',
      rarity: 'rare',
      cost: 6,
      name: { en: 'Glass Lens', es: 'Lente de Cristal' },
      desc: { en: '×2.5 Mult on every hand. 1-in-6 chance to shatter after scoring.', es: '×2.5 Mult en cada mano. Probabilidad 1 de 6 de romperse.' },
      apply(ctx) {
        ctx.mult *= 2.5;
        ctx.glassCheck = true;
        return '×2.5 Mult';
      }
    },
    {
      id: 'golden-ratio',
      icon: '🌀',
      rarity: 'rare',
      cost: 6,
      name: { en: 'Golden Ratio', es: 'Proporción Áurea' },
      desc: { en: '×2 Mult if the result is a Fibonacci number (1, 2, 3, 5, 8, 13, 21, 34, 55, 89...).', es: '×2 Mult si el resultado es de Fibonacci (1, 2, 3, 5, 8, 13, 21, 34, 55, 89...).' },
      apply(ctx) {
        if (ctx.isInt && P().isFibonacci(ctx.result)) {
          ctx.mult *= 2;
          return '×2 Mult';
        }
        return null;
      }
    },
    {
      id: 'discard-engine',
      icon: '♻️',
      rarity: 'common',
      cost: 5,
      name: { en: 'Discard Engine', es: 'Motor de Descarte' },
      desc: { en: 'Gains +12 Chips per discard used this run (Currently +{chips}).', es: 'Gana +12 Fichas por cada descarte usado en la partida (Actual +{chips}).' },
      apply(ctx) {
        const bonus = (ctx.run.discardEngineStacks || 0) * 12;
        if (bonus > 0) {
          ctx.chips += bonus;
          return `+${bonus} Chips`;
        }
        return null;
      }
    },
    {
      id: 'minimalist',
      icon: '🎯',
      rarity: 'common',
      cost: 4,
      name: { en: 'Minimalist', es: 'Minimalista' },
      desc: { en: '+40 Chips & +0.75 Mult when playing 3 or fewer cards.', es: '+40 Fichas y +0.75 Mult al jugar 3 cartas o menos.' },
      apply(ctx) {
        if (ctx.cards.length <= 3) {
          ctx.chips += 40;
          ctx.mult += 0.75;
          return '+40, +0.75×';
        }
        return null;
      }
    },
    {
      id: 'even-engine',
      icon: '⚙️',
      rarity: 'common',
      cost: 5,
      name: { en: 'Even Engine', es: 'Motor Par' },
      desc: { en: '+18 Chips for each even number card played.', es: '+18 Fichas por cada carta de número par jugada.' },
      apply(ctx) {
        const cnt = ctx.cards.filter((c) => c.type === 'num' && Number(c.value) % 2 === 0).length;
        if (cnt > 0) {
          const bonus = cnt * 18;
          ctx.chips += bonus;
          return `+${bonus} Chips`;
        }
        return null;
      }
    },
    {
      id: 'odd-spark',
      icon: '⚡',
      rarity: 'common',
      cost: 5,
      name: { en: 'Odd Spark', es: 'Chispa Impar' },
      desc: { en: '+0.4 Mult for each odd number card played.', es: '+0.4 Mult por cada carta de número impar jugada.' },
      apply(ctx) {
        const cnt = ctx.cards.filter((c) => c.type === 'num' && Math.abs(Number(c.value)) % 2 === 1).length;
        if (cnt > 0) {
          const bonus = Number((cnt * 0.4).toFixed(2));
          ctx.mult += bonus;
          return `+${bonus} Mult`;
        }
        return null;
      }
    },
    {
      id: 'operator-core',
      icon: '➕',
      rarity: 'common',
      cost: 4,
      name: { en: 'Operator Core', es: 'Núcleo Operador' },
      desc: { en: '+25 Chips for every + or − card in your equation.', es: '+25 Fichas por cada carta + o − en tu ecuación.' },
      apply(ctx) {
        const cnt = ctx.cards.filter((c) => c.type === 'op' && (c.value === '+' || c.value === '−' || c.value === '-')).length;
        if (cnt > 0) {
          const bonus = cnt * 25;
          ctx.chips += bonus;
          return `+${bonus} Chips`;
        }
        return null;
      }
    },
    {
      id: 'division-alchemist',
      icon: '➗',
      rarity: 'rare',
      cost: 5,
      name: { en: 'Division Alchemist', es: 'Alquimista Divisor' },
      desc: { en: '×1.8 Mult and +$2 Coins whenever you play ÷.', es: '×1.8 Mult y +$2 Monedas cada vez que usas ÷.' },
      apply(ctx) {
        const cnt = ctx.cards.filter((c) => c.type === 'op' && c.value === '÷').length;
        if (cnt > 0) {
          ctx.mult *= 1.8;
          ctx.coinsEarned += 2;
          return '×1.8, +$2';
        }
        return null;
      }
    },
    {
      id: 'palindrome-mirror',
      icon: '🪞',
      rarity: 'rare',
      cost: 6,
      name: { en: 'Palindrome Mirror', es: 'Espejo Palíndromo' },
      desc: { en: 'Palindromes & Double Digits grant an extra ×1.5 Mult + 35 Chips.', es: 'Palíndromos y Dígitos Dobles dan ×1.5 Mult extra y +35 Fichas.' },
      apply(ctx) {
        if (ctx.isInt && (P().isPalindrome(ctx.result) || P().isDoubleDigit(ctx.result))) {
          ctx.chips += 35;
          ctx.mult *= 1.5;
          return '+35, ×1.5';
        }
        return null;
      }
    },
    {
      id: 'chain-capacitor',
      icon: '⛓️',
      rarity: 'rare',
      cost: 6,
      name: { en: 'Chain Capacitor', es: 'Condensador de Cadena' },
      desc: { en: '+0.6 Mult per card beyond the 3rd card in your equation.', es: '+0.6 Mult por cada carta adicional a partir de la 4ª.' },
      apply(ctx) {
        const extra = Math.max(0, ctx.cards.length - 3);
        if (extra > 0) {
          const bonus = Number((extra * 0.6).toFixed(2));
          ctx.mult += bonus;
          return `+${bonus} Mult`;
        }
        return null;
      }
    },
    {
      id: 'century-forge',
      icon: '💯',
      rarity: 'legendary',
      cost: 8,
      name: { en: 'Century Forge', es: 'Forja Centuria' },
      desc: { en: 'Results >= 100 gain ×2.2 Mult.', es: 'Resultados >= 100 obtienen ×2.2 Mult.' },
      apply(ctx) {
        if (ctx.result >= 100) {
          ctx.mult *= 2.2;
          return '×2.2 Mult';
        }
        return null;
      }
    },
    {
      id: 'zero-shield',
      icon: '🛡️',
      rarity: 'common',
      cost: 4,
      name: { en: 'Zero Shield', es: 'Escudo Cero' },
      desc: { en: 'Negates negative results (clamps to +30 Chips) and adds +$1 if result ends in 0.', es: 'Convierte resultados negativos en +30 Fichas y da +$1 si termina en 0.' },
      apply(ctx) {
        let triggered = false;
        if (ctx.chips < 0) {
          ctx.chips = 30;
          triggered = true;
        }
        if (ctx.isInt && ctx.result !== 0 && ctx.result % 10 === 0) {
          ctx.coinsEarned += 1;
          triggered = true;
        }
        return triggered ? 'Shielded!' : null;
      }
    },
    {
      id: 'foil-amplifier',
      icon: '✨',
      rarity: 'rare',
      cost: 5,
      name: { en: 'Foil Amplifier', es: 'Amplificador Foil' },
      desc: { en: 'Each Foil card played also adds +0.5 Mult.', es: 'Cada carta Foil jugada también suma +0.5 Mult.' },
      apply(ctx) {
        const cnt = ctx.cards.filter((c) => c.enhancement === 'foil').length;
        if (cnt > 0) {
          const bonus = Number((cnt * 0.5).toFixed(2));
          ctx.mult += bonus;
          return `+${bonus} Mult`;
        }
        return null;
      }
    },
    {
      id: 'gold-mint',
      icon: '🪙',
      rarity: 'common',
      cost: 5,
      name: { en: 'Gold Mint', es: 'Casa de la Moneda' },
      desc: { en: '+$1 Coin on every hand played, +4 Chips per Coin you hold.', es: '+$1 Moneda por cada mano jugada y +4 Fichas por moneda que tengas.' },
      apply(ctx) {
        ctx.coinsEarned += 1;
        const bonus = ctx.run.coins * 4;
        ctx.chips += bonus;
        return `+$1, +${bonus}`;
      }
    },
    {
      id: 'twin-echo',
      icon: '♊',
      rarity: 'rare',
      cost: 6,
      name: { en: 'Twin Echo', es: 'Eco Gemelo' },
      desc: { en: '×1.6 Mult if your equation uses two identical number cards.', es: '×1.6 Mult si tu ecuación usa dos cartas numéricas iguales.' },
      apply(ctx) {
        const nums = ctx.cards.filter((c) => c.type === 'num').map((c) => c.value);
        if (new Set(nums).size < nums.length) {
          ctx.mult *= 1.6;
          return '×1.6 Mult';
        }
        return null;
      }
    },
    {
      id: 'lucky-seven',
      icon: '🍀',
      rarity: 'common',
      cost: 4,
      name: { en: 'Lucky Seven', es: 'Siete de la Suerte' },
      desc: { en: 'Each 7 played grants +25 Chips and +0.5 Mult.', es: 'Cada 7 jugado otorga +25 Fichas y +0.5 Mult.' },
      apply(ctx) {
        const cnt = ctx.cards.filter((c) => c.type === 'num' && Number(c.value) === 7).length;
        if (cnt > 0) {
          ctx.chips += cnt * 25;
          ctx.mult += cnt * 0.5;
          return `+${cnt * 25}, +${cnt * 0.5}×`;
        }
        return null;
      }
    },
    {
      id: 'high-roller',
      icon: '👑',
      rarity: 'legendary',
      cost: 8,
      name: { en: 'High Roller', es: 'Gran Apostador' },
      desc: { en: '+120 Chips & ×1.5 Mult on your final hand of the round.', es: '+120 Fichas y ×1.5 Mult en tu última mano de la ronda.' },
      apply(ctx) {
        if (ctx.run.handsLeft === 1) {
          ctx.chips += 120;
          ctx.mult *= 1.5;
          return '+120, ×1.5';
        }
        return null;
      }
    },
    {
      id: 'interest-vault',
      icon: '🏦',
      rarity: 'rare',
      cost: 6,
      name: { en: 'Interest Vault', es: 'Bóveda de Interés' },
      desc: { en: 'Increases Shop Interest cap from +$5 to +$10 and adds +0.1 Mult per $5 saved.', es: 'Sube el límite de interés de +$5 a +$10 y suma +0.1 Mult por cada $5.' },
      apply(ctx) {
        const stacks = Math.floor(ctx.run.coins / 5);
        if (stacks > 0) {
          const bonus = Number((stacks * 0.1).toFixed(2));
          ctx.mult += bonus;
          return `+${bonus} Mult`;
        }
        return null;
      }
    },
    {
      id: 'chaos-prism',
      icon: '🌈',
      rarity: 'legendary',
      cost: 7,
      name: { en: 'Chaos Prism', es: 'Prisma del Caos' },
      desc: { en: '×1.75 Mult if equation contains at least 2 different operators.', es: '×1.75 Mult si la ecuación usa al menos 2 operadores distintos.' },
      apply(ctx) {
        const ops = new Set(ctx.cards.filter((c) => c.type === 'op').map((c) => c.value));
        if (ops.size >= 2) {
          ctx.mult *= 1.75;
          return '×1.75 Mult';
        }
        return null;
      }
    },
    {
      id: 'omega-calculus',
      icon: '♾️',
      rarity: 'legendary',
      cost: 9,
      name: { en: 'Omega Calculus', es: 'Cálculo Omega' },
      desc: { en: '×1.25 Mult for every active Math Combo triggered on this hand.', es: '×1.25 Mult por cada Combo Matemático activado en esta mano.' },
      apply(ctx) {
        if (ctx.combos.length > 0) {
          const factor = Number(Math.pow(1.25, ctx.combos.length).toFixed(2));
          ctx.mult *= factor;
          return `×${factor} Mult`;
        }
        return null;
      }
    }
  ];

  // 10 Distinct Boss Blinds
  const BOSS_BLINDS = [
    {
      id: 'zero-tax',
      icon: '0️⃣',
      name: { en: 'Zero Tax', es: 'Impuesto Cero' },
      desc: { en: 'Numbers or results containing 0 score 0 Base Chips.', es: 'Números o resultados con 0 puntúan 0 Fichas Base.' }
    },
    {
      id: 'odd-only',
      icon: '🔸',
      name: { en: 'Odd Only', es: 'Solo Impares' },
      desc: { en: 'Even digit cards (2, 4, 6, 8) are disabled in hand.', es: 'Las cartas de números pares (2, 4, 6, 8) están desactivadas.' }
    },
    {
      id: 'even-only',
      icon: '🔹',
      name: { en: 'Even Only', es: 'Solo Pares' },
      desc: { en: 'Odd digit cards (1, 3, 5, 7, 9) are disabled in hand.', es: 'Las cartas de números impares (1, 3, 5, 7, 9) están desactivadas.' }
    },
    {
      id: 'short-hand',
      icon: '✋',
      name: { en: 'Short Hand', es: 'Mano Corta' },
      desc: { en: 'Maximum 5 cards drawn in hand instead of 8.', es: 'Solo robas un máximo de 5 cartas en mano en lugar de 8.' }
    },
    {
      id: 'heavy-gravity',
      icon: '🪨',
      name: { en: 'Heavy Gravity', es: 'Gravedad Pesada' },
      desc: { en: '+50% Target Score for this Boss Blind.', es: '+50% de Puntuación Objetivo en este Jefe.' }
    },
    {
      id: 'no-multiply',
      icon: '🚫',
      name: { en: 'Product Lock', es: 'Bloqueo de Producto' },
      desc: { en: 'All × cards are disabled this round.', es: 'Todas las cartas × están desactivadas esta ronda.' }
    },
    {
      id: 'no-discards',
      icon: '🔒',
      name: { en: 'No Discards', es: 'Sin Descartes' },
      desc: { en: 'Start this round with 0 Discards.', es: 'Empiezas esta ronda con 0 Descartes.' }
    },
    {
      id: 'min-chain',
      icon: '🔗',
      name: { en: 'Chain Lock', es: 'Candado de Cadena' },
      desc: { en: 'Equations must contain at least 5 cards.', es: 'Las ecuaciones deben usar al menos 5 cartas.' }
    },
    {
      id: 'tax-collector',
      icon: '💸',
      name: { en: 'Tax Collector', es: 'Recaudador' },
      desc: { en: 'Lose $1 Coin each time you play a hand.', es: 'Pierdes $1 Moneda cada vez que juegas una mano.' }
    },
    {
      id: 'muted-combos',
      icon: '🔇',
      name: { en: 'Nullifier', es: 'Anulador' },
      desc: { en: 'Built-in Math Combos are suppressed this round.', es: 'Los Combos Matemáticos base están anulados esta ronda.' }
    }
  ];

  // 4 Unlockable Starter Decks
  const STARTER_DECKS = [
    {
      id: 'balanced',
      icon: '🃏',
      name: { en: 'Balanced Standard', es: 'Mazo Equilibrado' },
      desc: { en: 'Classic mix of digits 1–9 and operators +, −, ×, ÷. Start with $4.', es: 'Mezcla clásica de dígitos 1–9 y operadores +, −, ×, ÷. Empiezas con $4.' },
      unlockHint: { en: 'Unlocked from start', es: 'Desbloqueado al inicio' },
      isUnlocked: () => true,
      hands: 4,
      discards: 3,
      startCoins: 4,
      startRelics: [],
      buildCards(makeCard) {
        const cards = [];
        for (let n = 1; n <= 9; n++) {
          cards.push(makeCard('num', String(n)));
          cards.push(makeCard('num', String(n)));
        }
        ['+', '+', '+', '-', '-', '×', '×', '×', '÷', '÷'].forEach((op) => {
          cards.push(makeCard('op', op));
        });
        return cards;
      }
    },
    {
      id: 'prime-architect',
      icon: '⚛️',
      name: { en: 'Prime Architect', es: 'Arquitecto Primo' },
      desc: { en: 'Extra 2, 3, 5, 7 cards + starts with Prime Reactor Relic.', es: 'Cartas extra 2, 3, 5, 7 y empieza con la Reliquia Reactor Primo.' },
      unlockHint: { en: 'Reach Ante 3 or higher', es: 'Alcanza el Ante 3 o superior' },
      isUnlocked: (meta) => (meta.highestAnte || 0) >= 3 || (meta.wins || 0) >= 1,
      hands: 4,
      discards: 3,
      startCoins: 3,
      startRelics: ['prime-reactor'],
      buildCards(makeCard) {
        const cards = [];
        [1, 2, 2, 3, 3, 4, 5, 5, 6, 7, 7, 7, 8, 9, 2, 3, 5, 7].forEach((n) => cards.push(makeCard('num', String(n))));
        ['+', '+', '+', '-', '-', '×', '×', '×', '÷', '÷'].forEach((op) => cards.push(makeCard('op', op)));
        return cards;
      }
    },
    {
      id: 'multiplier-vault',
      icon: '💎',
      name: { en: 'Multiplier Vault', es: 'Bóveda Multiplicadora' },
      desc: { en: 'Starts with $12 Coins and 2 ×2 Mult cards, but 2 Discards.', es: 'Empieza con $12 Monedas y 2 cartas ×2 Mult, pero 2 Descartes.' },
      unlockHint: { en: 'Score 500+ in a single hand', es: 'Logra 500+ puntos en una sola mano' },
      isUnlocked: (meta) => (meta.bestHand || 0) >= 500 || (meta.wins || 0) >= 1,
      hands: 4,
      discards: 2,
      startCoins: 12,
      startRelics: [],
      buildCards(makeCard) {
        const cards = [];
        for (let n = 1; n <= 9; n++) {
          cards.push(makeCard('num', String(n)));
          cards.push(makeCard('num', String(n), n >= 7 ? 'mult' : null));
        }
        ['+', '+', '-', '-', '×', '×', '×', '×', '÷', '÷'].forEach((op) => cards.push(makeCard('op', op)));
        return cards;
      }
    },
    {
      id: 'quantum-alchemist',
      icon: '🌌',
      name: { en: 'Quantum Alchemist', es: 'Alquimista Cuántico' },
      desc: { en: '5 Hands per round, 2 Foil cards, and Operator Core Relic.', es: '5 Manos por ronda, 2 cartas Foil y la Reliquia Núcleo Operador.' },
      unlockHint: { en: 'Win a full 8-Ante run', es: 'Gana una partida completa de 8 Antes' },
      isUnlocked: (meta) => (meta.wins || 0) >= 1,
      hands: 5,
      discards: 3,
      startCoins: 5,
      startRelics: ['operator-core'],
      buildCards(makeCard) {
        const cards = [];
        for (let n = 1; n <= 9; n++) {
          cards.push(makeCard('num', String(n), n === 8 || n === 9 ? 'foil' : null));
          cards.push(makeCard('num', String(n)));
        }
        ['+', '+', '+', '-', '-', '-', '×', '×', '×', '÷', '÷'].forEach((op) => cards.push(makeCard('op', op)));
        return cards;
      }
    }
  ];

  // Ante 1..8 base Small Blind targets (Big = 1.5x, Boss = 2.0x; Endless scales exponentially)
  const ANTE_BASE_TARGETS = [60, 140, 300, 620, 1250, 2400, 4500, 8200];

  function getBlindTarget(ante, blindIndex, bossId) {
    let base;
    if (ante <= ANTE_BASE_TARGETS.length) {
      base = ANTE_BASE_TARGETS[ante - 1];
    } else {
      const over = ante - ANTE_BASE_TARGETS.length;
      base = Math.round(8200 * Math.pow(2.15, over));
    }
    const mult = blindIndex === 0 ? 1 : blindIndex === 1 ? 1.5 : 2.0;
    let target = Math.round(base * mult);
    if (blindIndex === 2 && bossId === 'heavy-gravity') {
      target = Math.round(target * 1.5);
    }
    return target;
  }

  window.MathRogueData = {
    I18N,
    RELICS,
    BOSS_BLINDS,
    STARTER_DECKS,
    getBlindTarget,
    getRelicById(id) {
      return RELICS.find((r) => r.id === id) || null;
    },
    getBossById(id) {
      return BOSS_BLINDS.find((b) => b.id === id) || null;
    },
    getDeckById(id) {
      return STARTER_DECKS.find((d) => d.id === id) || STARTER_DECKS[0];
    }
  };
})();
