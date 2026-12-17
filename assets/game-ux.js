/* MathVoro Internal Game Page UX & Retention Kit (100% Static, localStorage only) */
(function () {
  "use strict";

  var path = window.location.pathname || "/";
  var isEs = /^\/es(\/|$)/i.test(path) || (document.documentElement.lang || "").toLowerCase().indexOf("es") === 0;

  var CATALOG_EN = [
    { slug: "mathrogue", url: "/games/mathrogue/", title: "MathRogue", cat: "Strategy", icon: "🃏", grad: "linear-gradient(135deg,#7c3aed,#ec4899)", desc: "Roguelike equation deckbuilder with relics, combos & endless mode." },
    { slug: "daily-challenge", url: "/games/daily-challenge/", title: "Daily Equation", cat: "Daily", icon: "☀️", grad: "linear-gradient(135deg,#f59e0b,#ef4444)", desc: "Crack today's hidden math equation in 6 attempts." },
    { slug: "block-cascade", url: "/games/block-cascade/", title: "Block Cascade", cat: "Puzzle", icon: "❖", grad: "linear-gradient(135deg,#06b6d4,#3b82f6)", desc: "8×8 glowing polyomino strategy with combo blasts & 15 missions." },
    { slug: "queens-unlimited", url: "/games/queens-unlimited/", title: "Queens Unlimited", cat: "Logic", icon: "👑", grad: "linear-gradient(135deg,#8b5cf6,#6366f1)", desc: "Place one queen per row, column & color region with zero touch." },
    { slug: "tango-unlimited", url: "/games/tango-unlimited/", title: "Tango Unlimited", cat: "Logic", icon: "🌗", grad: "linear-gradient(135deg,#f97316,#eab308)", desc: "Sun & Moon binary deduction puzzles — daily & unlimited." },
    { slug: "zip-unlimited", url: "/games/zip-unlimited/", title: "Zip Unlimited", cat: "Logic", icon: "⚡", grad: "linear-gradient(135deg,#10b981,#0ea5e9)", desc: "Connect every numbered dot in one continuous Hamiltonian path." },
    { slug: "cyber-sudoku", url: "/games/cyber-sudoku/", title: "Cyber Sudoku", cat: "Logic", icon: "🔢", grad: "linear-gradient(135deg,#2563eb,#06b6d4)", desc: "Fast 6×6 & classic 9×9 dark-mode Sudoku with smart notes." },
    { slug: "kakuro", url: "/games/kakuro/", title: "Kakuro", cat: "Math", icon: "➕", grad: "linear-gradient(135deg,#14b8a6,#0f766e)", desc: "Mathematical crosswords with 120+ logic-solvable boards." },
    { slug: "calcudoku", url: "/games/calcudoku/", title: "Calcudoku", cat: "Math", icon: "🧮", grad: "linear-gradient(135deg,#6366f1,#a855f7)", desc: "Sudoku meets arithmetic cages across 4×4, 5×5 & 6×6 grids." },
    { slug: "crossmath", url: "/games/crossmath/", title: "Crossmath", cat: "Math", icon: "✖️", grad: "linear-gradient(135deg,#0ea5e9,#2563eb)", desc: "Solve intersecting horizontal and vertical math equations." },
    { slug: "make-24", url: "/games/make-24/", title: "Make 24", cat: "Math", icon: "🎯", grad: "linear-gradient(135deg,#ef4444,#f97316)", desc: "Combine 4 numbers with +, −, ×, ÷ to hit exactly 24." },
    { slug: "equation-alchemy", url: "/games/equation-alchemy/", title: "Equation Alchemy", cat: "Math", icon: "⚗️", grad: "linear-gradient(135deg,#a855f7,#6366f1)", desc: "30 alchemy chapters of creative target-number crafting." },
    { slug: "flow-nexus", url: "/games/flow-nexus/", title: "Flow Nexus", cat: "Puzzle", icon: "🔗", grad: "linear-gradient(135deg,#06b6d4,#10b981)", desc: "Link matching energy nodes across 100% of the circuit board." },
    { slug: "neon-mines", url: "/games/neon-mines/", title: "Neon Mines", cat: "Logic", icon: "💣", grad: "linear-gradient(135deg,#ec4899,#f43f5e)", desc: "Modern dark-mode Minesweeper with guaranteed safe first click." },
    { slug: "neon-sum-grid", url: "/games/neon-sum-grid/", title: "Neon Sum Grid", cat: "Math", icon: "⚡", grad: "linear-gradient(135deg,#eab308,#10b981)", desc: "Toggle grid numbers to match every row & column sum target." },
    { slug: "pixel-nonogram", url: "/games/pixel-nonogram/", title: "Pixel Nonogram", cat: "Puzzle", icon: "🎨", grad: "linear-gradient(135deg,#f43f5e,#8b5cf6)", desc: "Reveal hidden pixel art using Picross number clues." },
    { slug: "2048-adventure", url: "/games/2048-adventure/", title: "2048 Adventure", cat: "Strategy", icon: "🎲", grad: "linear-gradient(135deg,#f59e0b,#d97706)", desc: "Classic 2048 merging with adventure milestones & modes." },
    { slug: "factor-surge", url: "/games/factor-surge/", title: "Factor Surge", cat: "Arcade", icon: "⚛️", grad: "linear-gradient(135deg,#0ea5e9,#6366f1)", desc: "Stabilize the reactor with primes, multiples & rapid math." },
    { slug: "meteor-ricochet", url: "/games/meteor-ricochet/", title: "Meteor Ricochet", cat: "Arcade", icon: "☄️", grad: "linear-gradient(135deg,#f97316,#dc2626)", desc: "Aim precision bank shots to shatter incoming numbered blocks." },
    { slug: "sky-hopper", url: "/games/sky-hopper/", title: "Sky Hopper", cat: "Arcade", icon: "🚀", grad: "linear-gradient(135deg,#38bdf8,#2563eb)", desc: "Endless vertical platformer with upgrades and 3,000m climbs." },
    { slug: "stack-surge", url: "/games/stack-surge/", title: "Stack Surge", cat: "Arcade", icon: "🏗️", grad: "linear-gradient(135deg,#10b981,#059669)", desc: "One-tap precision timing to build sky-high neon towers." },
    { slug: "perfectionist-test", url: "/games/perfectionist-test/", title: "Perfectionist Test", cat: "Arcade", icon: "🎯", grad: "linear-gradient(135deg,#eab308,#ef4444)", desc: "5 viral 60-second precision tests. Can you beat 95%?" },
    { slug: "math-rush", url: "/games/math-rush.html", title: "Math Rush", cat: "Math", icon: "⏱️", grad: "linear-gradient(135deg,#3b82f6,#8b5cf6)", desc: "100 stages of fast-paced mental arithmetic against the clock." },
    { slug: "math-memory", url: "/games/math-memory.html", title: "Math Memory", cat: "Memory", icon: "🧠", grad: "linear-gradient(135deg,#ec4899,#a855f7)", desc: "Match arithmetic expressions with their equal results." },
    { slug: "logic-master", url: "/games/logic-master.html", title: "Logic Master", cat: "Logic", icon: "💡", grad: "linear-gradient(135deg,#14b8a6,#2563eb)", desc: "Crack 100 progressive number sequence and pattern puzzles." },
    { slug: "number-merge", url: "/games/number-merge.html", title: "Number Merge", cat: "Strategy", icon: "🧩", grad: "linear-gradient(135deg,#f59e0b,#10b981)", desc: "100 structured tile-merging strategy stages." },
    { slug: "number-puzzle", url: "/games/number-puzzle.html", title: "Number Puzzle", cat: "Puzzle", icon: "🔲", grad: "linear-gradient(135deg,#6366f1,#0ea5e9)", desc: "Classic sliding tile puzzles across 100 difficulty stages." },
    { slug: "chrono-relics", url: "/games/chrono-relics/", title: "Chrono Relics", cat: "Strategy", icon: "⏳", grad: "linear-gradient(135deg,#d97706,#7c3aed)", desc: "Tactical turn-based dungeon puzzle across 5 ancient realms." },
    { slug: "hex-dominion", url: "/games/hex-dominion/", title: "Hex Dominion", cat: "Strategy", icon: "⬡", grad: "linear-gradient(135deg,#0284c7,#4f46e5)", desc: "Hex-grid tactical territory control against smart AI." },
    { slug: "orbital-pulse", url: "/games/orbital-pulse/", title: "Orbital Pulse", cat: "Arcade", icon: "🪐", grad: "linear-gradient(135deg,#7c3aed,#06b6d4)", desc: "Phase-flip timing action across 8 high-speed orbital sectors." },
    { slug: "prism-circuit", url: "/games/prism-circuit/", title: "Prism Circuit", cat: "Logic", icon: "💎", grad: "linear-gradient(135deg,#ec4899,#06b6d4)", desc: "Angle mirrors and blend RGB laser beams across 18 levels." }
  ];

  var CATALOG_ES = [
    { slug: "mathrogue", url: "/es/games/mathrogue/", title: "MathRogue", cat: "Estrategia", icon: "🃏", grad: "linear-gradient(135deg,#7c3aed,#ec4899)", desc: "Roguelike de cartas matemáticas con reliquias, combos y modo infinito." },
    { slug: "daily-challenge", url: "/es/games/daily-challenge/", title: "Reto Diario", cat: "Diario", icon: "☀️", grad: "linear-gradient(135deg,#f59e0b,#ef4444)", desc: "Descubre la ecuación oculta del día en solo 6 intentos." },
    { slug: "block-cascade", url: "/es/games/block-cascade/", title: "Block Cascade", cat: "Puzzle", icon: "❖", grad: "linear-gradient(135deg,#06b6d4,#3b82f6)", desc: "Estrategia espacial 8×8 con combos explosivos y 15 misiones." },
    { slug: "queens-unlimited", url: "/es/games/queens-unlimited/", title: "Queens Unlimited", cat: "Lógica", icon: "👑", grad: "linear-gradient(135deg,#8b5cf6,#6366f1)", desc: "Coloca una reina por fila, columna y región sin que se toquen." },
    { slug: "tango-unlimited", url: "/es/games/tango-unlimited/", title: "Tango Unlimited", cat: "Lógica", icon: "🌗", grad: "linear-gradient(135deg,#f97316,#eab308)", desc: "Puzzles diarios e ilimitados de Sol y Luna." },
    { slug: "zip-unlimited", url: "/es/games/zip-unlimited/", title: "Zip Unlimited", cat: "Lógica", icon: "⚡", grad: "linear-gradient(135deg,#10b981,#0ea5e9)", desc: "Conecta todos los puntos numerados en un solo camino continuo." },
    { slug: "cyber-sudoku", url: "/es/games/cyber-sudoku/", title: "Cyber Sudoku", cat: "Lógica", icon: "🔢", grad: "linear-gradient(135deg,#2563eb,#06b6d4)", desc: "Sudoku 6×6 rápido y 9×9 clásico en modo oscuro con notas." },
    { slug: "kakuro", url: "/es/games/kakuro/", title: "Kakuro", cat: "Matemáticas", icon: "➕", grad: "linear-gradient(135deg,#14b8a6,#0f766e)", desc: "Crucigramas matemáticos con más de 120 tableros de lógica." },
    { slug: "calcudoku", url: "/es/games/calcudoku/", title: "Calcudoku", cat: "Matemáticas", icon: "🧮", grad: "linear-gradient(135deg,#6366f1,#a855f7)", desc: "Sudoku con jaulas aritméticas en tableros 4×4, 5×5 y 6×6." },
    { slug: "crossmath", url: "/es/games/crossmath/", title: "Crossmath", cat: "Matemáticas", icon: "✖️", grad: "linear-gradient(135deg,#0ea5e9,#2563eb)", desc: "Resuelve crucigramas de ecuaciones horizontales y verticales." },
    { slug: "make-24", url: "/es/games/make-24/", title: "Juego del 24", cat: "Matemáticas", icon: "🎯", grad: "linear-gradient(135deg,#ef4444,#f97316)", desc: "Combina 4 números con +, −, ×, ÷ para llegar exactamente a 24." },
    { slug: "equation-alchemy", url: "/es/games/equation-alchemy/", title: "Equation Alchemy", cat: "Matemáticas", icon: "⚗️", grad: "linear-gradient(135deg,#a855f7,#6366f1)", desc: "30 capítulos de alquimia numérica y ecuaciones creativas." },
    { slug: "flow-nexus", url: "/es/games/flow-nexus/", title: "Flow Nexus", cat: "Puzzle", icon: "🔗", grad: "linear-gradient(135deg,#06b6d4,#10b981)", desc: "Conecta nodos de energía cubriendo el 100 % del circuito." },
    { slug: "neon-mines", url: "/es/games/neon-mines/", title: "Neon Mines", cat: "Lógica", icon: "💣", grad: "linear-gradient(135deg,#ec4899,#f43f5e)", desc: "Buscaminas moderno en neón con primer clic siempre seguro." },
    { slug: "neon-sum-grid", url: "/es/games/neon-sum-grid/", title: "Neon Sum Grid", cat: "Matemáticas", icon: "⚡", grad: "linear-gradient(135deg,#eab308,#10b981)", desc: "Activa números para igualar las sumas de cada fila y columna." },
    { slug: "pixel-nonogram", url: "/es/games/pixel-nonogram/", title: "Pixel Nonogram", cat: "Puzzle", icon: "🎨", grad: "linear-gradient(135deg,#f43f5e,#8b5cf6)", desc: "Descubre arte pixelado oculto con pistas de Picross." },
    { slug: "meteor-ricochet", url: "/es/games/meteor-ricochet/", title: "Meteor Ricochet", cat: "Arcade", icon: "☄️", grad: "linear-gradient(135deg,#f97316,#dc2626)", desc: "Calcula rebotes precisos para destruir bloques numerados." },
    { slug: "sky-hopper", url: "/es/games/sky-hopper/", title: "Sky Hopper", cat: "Arcade", icon: "🚀", grad: "linear-gradient(135deg,#38bdf8,#2563eb)", desc: "Salto infinito en plataformas con mejoras y récords de altura." },
    { slug: "stack-surge", url: "/es/games/stack-surge/", title: "Stack Surge", cat: "Arcade", icon: "🏗️", grad: "linear-gradient(135deg,#10b981,#059669)", desc: "Apila bloques con precisión milimétrica hasta el piso 50+." },
    { slug: "math-rush", url: "/es/games/math-rush.html", title: "Carrera Matemática", cat: "Matemáticas", icon: "⏱️", grad: "linear-gradient(135deg,#3b82f6,#8b5cf6)", desc: "100 etapas de cálculo mental veloz contrarreloj." },
    { slug: "math-memory", url: "/es/games/math-memory.html", title: "Memoria Matemática", cat: "Memoria", icon: "🧠", grad: "linear-gradient(135deg,#ec4899,#a855f7)", desc: "Empareja operaciones matemáticas con sus resultados exactos." },
    { slug: "logic-master", url: "/es/games/logic-master.html", title: "Maestro de Lógica", cat: "Lógica", icon: "💡", grad: "linear-gradient(135deg,#14b8a6,#2563eb)", desc: "Supera 100 etapas de secuencias y patrones numéricos." },
    { slug: "number-merge", url: "/es/games/number-merge.html", title: "Fusión Numérica", cat: "Estrategia", icon: "🧩", grad: "linear-gradient(135deg,#f59e0b,#10b981)", desc: "100 etapas estratégicas de fusión estilo 2048." },
    { slug: "number-puzzle", url: "/es/games/number-puzzle.html", title: "Rompecabezas Numérico", cat: "Puzzle", icon: "🔲", grad: "linear-gradient(135deg,#6366f1,#0ea5e9)", desc: "Clásico tablero de fichas deslizantes con 100 niveles." }
  ];

  var T = isEs
    ? {
        streak: "Racha",
        days: "d",
        workout: "Meta diaria",
        session: "Sesión",
        xp: "XP",
        focus: "Modo enfoque",
        exitFocus: "Salir enfoque",
        random: "Juego aleatorio",
        eyebrow: "SIGUE ENTRENANDO TU MENTE",
        shelfTitle: "Siguiente juego recomendado para ti",
        shelfSubDone: "¡Meta diaria completada (3/3)! Explora otro reto para sumar más XP.",
        shelfSub: "Juega 3 juegos distintos hoy para completar tu entrenamiento mental diario.",
        shuffle: "Cambiar sugerencias",
        allGames: "Ver todos →",
        playNow: "Jugar ahora →",
        playedToday: "✓ Jugado hoy",
        toastNewGame: "+10 XP · ¡Nuevo juego añadido a tu meta diaria!",
        toastWorkout: "🏆 ¡Meta diaria completada (3/3)! +50 XP extra",
        toastMinute: "+15 XP · ¡Gran concentración!",
        allUrl: "/es/#games"
      }
    : {
        streak: "Streak",
        days: "d",
        workout: "Daily Goal",
        session: "Session",
        xp: "XP",
        focus: "Focus Mode",
        exitFocus: "Exit Focus",
        random: "Random Game",
        eyebrow: "KEEP YOUR BRAIN WARM",
        shelfTitle: "Play Next — Recommended For You",
        shelfSubDone: "Daily Brain Workout complete (3/3)! Try another game to boost your XP.",
        shelfSub: "Play 3 different games today to complete your Daily Brain Workout.",
        shuffle: "Shuffle Picks",
        allGames: "All Games →",
        playNow: "Play Now →",
        playedToday: "✓ Played today",
        toastNewGame: "+10 XP · Added to your Daily Brain Workout!",
        toastWorkout: "🏆 Daily Brain Workout Complete (3/3)! +50 Bonus XP",
        toastMinute: "+15 XP · Great focus streak!",
        allUrl: "/#games"
      };

  var catalog = isEs ? CATALOG_ES : CATALOG_EN;

  function getCurrentSlug() {
    var m = path.match(/\/games\/([^\/]+?)(?:\.html|\/|$)/i);
    return m ? m[1].toLowerCase() : "";
  }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function yesterdayStr() {
    var d = new Date(Date.now() - 86400000);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function loadState() {
    var def = { streak: 1, lastDay: todayStr(), todayGames: [], xp: 0, workoutBonusDay: "" };
    try {
      var raw = window.localStorage.getItem("mv_ux_v1");
      if (!raw) return def;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return def;
      var today = todayStr();
      if (parsed.lastDay !== today) {
        if (parsed.lastDay === yesterdayStr()) {
          parsed.streak = (Number(parsed.streak) || 1) + 1;
        } else {
          parsed.streak = 1;
        }
        parsed.lastDay = today;
        parsed.todayGames = [];
      }
      if (!Array.isArray(parsed.todayGames)) parsed.todayGames = [];
      parsed.xp = Number(parsed.xp) || 0;
      return parsed;
    } catch (e) {
      return def;
    }
  }

  function saveState(st) {
    try {
      window.localStorage.setItem("mv_ux_v1", JSON.stringify(st));
    } catch (e) {}
  }

  var currentSlug = getCurrentSlug();
  var state = loadState();
  var justUnlockedNewGame = false;
  var justCompletedWorkout = false;

  if (currentSlug && state.todayGames.indexOf(currentSlug) === -1) {
    state.todayGames.push(currentSlug);
    state.xp += 10;
    justUnlockedNewGame = true;
    if (state.todayGames.length >= 3 && state.workoutBonusDay !== state.lastDay) {
      state.xp += 50;
      state.workoutBonusDay = state.lastDay;
      justCompletedWorkout = true;
    }
  }
  saveState(state);

  function showToast(msg) {
    var toast = document.getElementById("mvUxToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "mvUxToast";
      toast.className = "mv-ux-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add("is-visible");
    window.clearTimeout(toast._t);
    toast._t = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 3600);
  }

  function pickGames(offset) {
    var others = catalog.filter(function (g) {
      return g.slug !== currentSlug;
    });
    // Prioritize unplayed games today first, then deterministic rotation by offset
    var unplayed = others.filter(function (g) { return state.todayGames.indexOf(g.slug) === -1; });
    var played = others.filter(function (g) { return state.todayGames.indexOf(g.slug) !== -1; });
    var pool = unplayed.concat(played);
    var start = (offset * 6) % pool.length;
    var picked = [];
    for (var i = 0; i < Math.min(6, pool.length); i++) {
      picked.push(pool[(start + i) % pool.length]);
    }
    return picked;
  }

  function getRandomUrl() {
    var others = catalog.filter(function (g) { return g.slug !== currentSlug; });
    var unplayed = others.filter(function (g) { return state.todayGames.indexOf(g.slug) === -1; });
    var pool = unplayed.length ? unplayed : others;
    var pick = pool[Math.floor(Math.random() * pool.length)];
    return pick ? pick.url : T.allUrl;
  }

  function formatTime(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function buildBar() {
    var wrap = document.createElement("div");
    wrap.className = "mv-ux-bar-wrap";
    var doneCount = Math.min(3, state.todayGames.length);
    var pct = Math.round((doneCount / 3) * 100);
    var isDone = doneCount >= 3;

    wrap.innerHTML =
      '<div class="mv-ux-bar" aria-label="MathVoro Player HUD">' +
        '<div class="mv-ux-stats">' +
          '<span class="mv-ux-pill">🔥 ' + T.streak + ': <strong>' + state.streak + T.days + '</strong></span>' +
          '<span class="mv-ux-pill' + (isDone ? ' is-done' : '') + '">🎯 ' + T.workout + ': <strong>' + doneCount + '/3</strong>' +
            '<span class="mv-ux-progress-track"><span class="mv-ux-progress-fill" style="width:' + pct + '%"></span></span>' +
          '</span>' +
          '<span class="mv-ux-pill is-xp">⭐ <strong id="mvUxXp">' + state.xp + '</strong> ' + T.xp + '</span>' +
          '<span class="mv-ux-pill">⏱️ <strong id="mvUxTimer">00:00</strong></span>' +
        '</div>' +
        '<div class="mv-ux-actions">' +
          '<button type="button" class="mv-ux-btn" id="mvUxFocusBtn" aria-pressed="false">⛶ ' + T.focus + '</button>' +
          '<a class="mv-ux-btn is-primary" id="mvUxRandomBtn" href="' + getRandomUrl() + '">🎲 ' + T.random + '</a>' +
        '</div>' +
      '</div>';

    return wrap;
  }

  var shufflePage = 0;

  function renderCards(gridEl) {
    var items = pickGames(shufflePage);
    gridEl.innerHTML = "";
    items.forEach(function (g) {
      var played = state.todayGames.indexOf(g.slug) !== -1;
      var a = document.createElement("a");
      a.className = "mv-ux-card";
      a.href = g.url;
      a.innerHTML =
        '<div class="mv-ux-icon" style="background:' + g.grad + '" aria-hidden="true">' + g.icon + '</div>' +
        '<div class="mv-ux-card-body">' +
          '<div class="mv-ux-card-top">' +
            '<span class="mv-ux-card-title">' + g.title + '</span>' +
            '<span class="mv-ux-tag">' + g.cat + '</span>' +
          '</div>' +
          '<span class="mv-ux-card-desc">' + g.desc + '</span>' +
          '<span class="mv-ux-card-cta">' + (played ? T.playedToday + ' · ' : '') + T.playNow + '</span>' +
        '</div>';
      gridEl.appendChild(a);
    });
  }

  function buildShelf() {
    var sec = document.createElement("section");
    sec.className = "mv-ux-shelf";
    sec.setAttribute("aria-label", T.shelfTitle);
    var isDone = state.todayGames.length >= 3;

    sec.innerHTML =
      '<div class="mv-ux-shelf-head">' +
        '<div class="mv-ux-shelf-title-wrap">' +
          '<p class="mv-ux-eyebrow">' + T.eyebrow + '</p>' +
          '<h2 class="mv-ux-shelf-title">' + T.shelfTitle + '</h2>' +
          '<p class="mv-ux-shelf-sub">' + (isDone ? T.shelfSubDone : T.shelfSub) + '</p>' +
        '</div>' +
        '<div class="mv-ux-shelf-controls">' +
          '<button type="button" class="mv-ux-btn" id="mvUxShuffleBtn">🔀 ' + T.shuffle + '</button>' +
          '<a class="mv-ux-btn is-primary" href="' + T.allUrl + '">' + T.allGames + '</a>' +
        '</div>' +
      '</div>' +
      '<div class="mv-ux-grid" id="mvUxGrid"></div>';

    var grid = sec.querySelector("#mvUxGrid");
    renderCards(grid);

    sec.querySelector("#mvUxShuffleBtn").addEventListener("click", function () {
      shufflePage += 1;
      renderCards(grid);
    });

    return sec;
  }

  function init() {
    if (document.getElementById("mvUxMounted")) return;
    var marker = document.createElement("span");
    marker.id = "mvUxMounted";
    marker.hidden = true;
    document.body.appendChild(marker);

    // 1. Mount Engagement Bar cleanly at top of <main> (or right before <main>)
    var main = document.querySelector("main");
    var bar = buildBar();
    if (main && main.parentNode) {
      main.parentNode.insertBefore(bar, main);
    } else {
      document.body.insertBefore(bar, document.body.firstChild);
    }

    // 2. Mount "Play Next" Discovery Shelf right before <footer>
    var footer = document.querySelector("footer");
    var shelf = buildShelf();
    if (footer && footer.parentNode) {
      footer.parentNode.insertBefore(shelf, footer);
    } else if (main && main.parentNode) {
      main.parentNode.insertBefore(shelf, main.nextSibling);
    } else {
      document.body.appendChild(shelf);
    }

    // 3. Focus Mode toggle
    var focusBtn = document.getElementById("mvUxFocusBtn");
    if (focusBtn) {
      focusBtn.addEventListener("click", function () {
        var active = document.body.classList.toggle("mv-ux-focus");
        focusBtn.setAttribute("aria-pressed", active ? "true" : "false");
        focusBtn.textContent = (active ? "✕ " + T.exitFocus : "⛶ " + T.focus);
      });
      document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && document.body.classList.contains("mv-ux-focus")) {
          document.body.classList.remove("mv-ux-focus");
          focusBtn.setAttribute("aria-pressed", "false");
          focusBtn.textContent = "⛶ " + T.focus;
        }
      });
    }

    // 4. Random Game button picks a fresh random game on click
    var rndBtn = document.getElementById("mvUxRandomBtn");
    if (rndBtn) {
      rndBtn.addEventListener("click", function () {
        rndBtn.href = getRandomUrl();
      });
    }

    // 5. Session Timer & Active Play XP (+15 XP per minute of active play)
    var seconds = 0;
    var timerEl = document.getElementById("mvUxTimer");
    var xpEl = document.getElementById("mvUxXp");
    window.setInterval(function () {
      if (document.hidden) return;
      seconds += 1;
      if (timerEl) timerEl.textContent = formatTime(seconds);
      if (seconds > 0 && seconds % 60 === 0) {
        state.xp += 15;
        saveState(state);
        if (xpEl) xpEl.textContent = String(state.xp);
        if (seconds === 60 || seconds === 180) {
          showToast(T.toastMinute);
        }
      }
    }, 1000);

    // 6. Welcome milestone toast
    if (justCompletedWorkout) {
      window.setTimeout(function () { showToast(T.toastWorkout); }, 900);
    } else if (justUnlockedNewGame && state.todayGames.length > 1) {
      window.setTimeout(function () { showToast(T.toastNewGame); }, 900);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
