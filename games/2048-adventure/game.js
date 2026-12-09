/* ==========================================================================
   2048 Adventure — Core Game Engine, Audio, Storage & UI Controller
   ========================================================================== */

(function (root) {
  'use strict';

  const BOARD_SIZE = 4;
  const STORAGE_KEY = 'adventure2048_save_v1';
  const MAX_HISTORY_EASY = 50;
  const WIN_VALUE = 2048;

  const DIFFICULTIES = Object.freeze({
    easy: Object.freeze({
      key: 'easy',
      label: 'Easy',
      spawnTwoChance: 0.95,
      startTiles: 2,
      maxUndos: Infinity,
      description: 'Easy · 95% 2s spawn · Unlimited Undos'
    }),
    normal: Object.freeze({
      key: 'normal',
      label: 'Normal',
      spawnTwoChance: 0.9,
      startTiles: 2,
      maxUndos: 5,
      description: 'Normal · Classic 90/10 spawn · 5 Undos'
    }),
    hard: Object.freeze({
      key: 'hard',
      label: 'Hard',
      spawnTwoChance: 0.65,
      startTiles: 3,
      maxUndos: 2,
      description: 'Hard · 65/35 spawn · 3 Start Tiles · 2 Undos'
    })
  });

  const MILESTONES = Object.freeze([
    Object.freeze({ value: 128, title: 'Trailblazer' }),
    Object.freeze({ value: 256, title: 'Crystal Seeker' }),
    Object.freeze({ value: 512, title: 'Sunforge Master' }),
    Object.freeze({ value: 1024, title: 'Sky Guardian' }),
    Object.freeze({ value: 2048, title: 'Legend of 2048' }),
    Object.freeze({ value: 4096, title: 'Cosmic Sovereign' })
  ]);

  const MILESTONE_VALUES = new Set(MILESTONES.map((m) => m.value));

  /* ========================================================================
     StorageManager — Safe localStorage persistence
     ======================================================================== */

  class StorageManager {
    constructor(storageImpl) {
      this.storage = storageImpl || this.resolveStorage();
      this.memoryFallback = null;
    }

    resolveStorage() {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          const probe = '__adventure2048_probe__';
          window.localStorage.setItem(probe, '1');
          window.localStorage.removeItem(probe);
          return window.localStorage;
        }
      } catch (_err) {
        return null;
      }
      return null;
    }

    getDefaultData() {
      return {
        bestScores: { easy: 0, normal: 0, hard: 0 },
        achievements: [],
        muted: false,
        difficulty: 'normal'
      };
    }

    load() {
      const defaults = this.getDefaultData();
      try {
        const raw = this.storage ? this.storage.getItem(STORAGE_KEY) : this.memoryFallback;
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        const bestScores = {
          easy: Number.isFinite(parsed?.bestScores?.easy) ? Math.max(0, Math.floor(parsed.bestScores.easy)) : 0,
          normal: Number.isFinite(parsed?.bestScores?.normal) ? Math.max(0, Math.floor(parsed.bestScores.normal)) : 0,
          hard: Number.isFinite(parsed?.bestScores?.hard) ? Math.max(0, Math.floor(parsed.bestScores.hard)) : 0
        };
        const achievements = Array.isArray(parsed?.achievements)
          ? Array.from(new Set(parsed.achievements.filter((v) => MILESTONE_VALUES.has(v)))).sort((a, b) => a - b)
          : [];
        const difficulty = DIFFICULTIES[parsed?.difficulty] ? parsed.difficulty : 'normal';
        const muted = Boolean(parsed?.muted);
        return { bestScores, achievements, muted, difficulty };
      } catch (_err) {
        return defaults;
      }
    }

    save(data) {
      try {
        const serialized = JSON.stringify({
          bestScores: {
            easy: Math.max(0, Math.floor(data.bestScores?.easy || 0)),
            normal: Math.max(0, Math.floor(data.bestScores?.normal || 0)),
            hard: Math.max(0, Math.floor(data.bestScores?.hard || 0))
          },
          achievements: Array.from(new Set((data.achievements || []).filter((v) => MILESTONE_VALUES.has(v)))).sort((a, b) => a - b),
          muted: Boolean(data.muted),
          difficulty: DIFFICULTIES[data.difficulty] ? data.difficulty : 'normal'
        });
        if (this.storage) {
          this.storage.setItem(STORAGE_KEY, serialized);
        } else {
          this.memoryFallback = serialized;
        }
      } catch (_err) {
        // Ignore quota or privacy mode errors gracefully
      }
    }
  }

  /* ========================================================================
     SoundEngine — Self-contained Web Audio API Synthesizer
     ======================================================================== */

  class SoundEngine {
    constructor(initialMuted = false) {
      this.muted = Boolean(initialMuted);
      this.ctx = null;
    }

    ensureContext() {
      if (this.muted || typeof window === 'undefined') return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        try {
          this.ctx = new AudioCtx();
        } catch (_err) {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
    }

    playTone({ type = 'sine', freq = 440, endFreq = null, duration = 0.12, gain = 0.1, delay = 0 }) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
      }

      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.linearRampToValueAtTime(gain, start + Math.min(0.014, duration * 0.25));
      amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(amp);
      amp.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + duration + 0.02);
    }

    playSlide() {
      this.playTone({
        type: 'triangle',
        freq: 230,
        endFreq: 145,
        duration: 0.065,
        gain: 0.055
      });
    }

    playMerge(maxMergedValue) {
      const level = Math.max(2, Math.min(12, Math.round(Math.log2(maxMergedValue || 4))));
      // Pentatonic upward scaling so higher merges sound progressively brighter
      const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const base = scale[Math.min(scale.length - 1, level - 2)];

      this.playTone({
        type: 'triangle',
        freq: base,
        endFreq: base * 1.03,
        duration: 0.13,
        gain: 0.11
      });
      this.playTone({
        type: 'sine',
        freq: base * 1.5,
        duration: 0.14,
        gain: 0.055,
        delay: 0.02
      });
    }

    playMilestone() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        this.playTone({
          type: 'triangle',
          freq,
          duration: 0.22,
          gain: 0.1,
          delay: idx * 0.075
        });
      });
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      notes.forEach((freq, idx) => {
        this.playTone({
          type: 'triangle',
          freq,
          duration: idx === notes.length - 1 ? 0.38 : 0.18,
          gain: 0.12,
          delay: idx * 0.085
        });
      });
    }

    playUndo() {
      this.playTone({ type: 'sine', freq: 420, endFreq: 310, duration: 0.09, gain: 0.075 });
      this.playTone({ type: 'sine', freq: 310, endFreq: 250, duration: 0.1, gain: 0.06, delay: 0.055 });
    }

    playInvalid() {
      this.playTone({ type: 'sine', freq: 130, endFreq: 92, duration: 0.075, gain: 0.06 });
    }

    playGameOver() {
      const notes = [349.23, 311.13, 261.63];
      notes.forEach((freq, idx) => {
        this.playTone({
          type: 'sine',
          freq,
          duration: 0.24,
          gain: 0.09,
          delay: idx * 0.13
        });
      });
    }

    playClick() {
      this.playTone({ type: 'sine', freq: 540, endFreq: 620, duration: 0.045, gain: 0.045 });
    }
  }

  /* ========================================================================
     GameEngine — Pure 4x4 2048 Logic (Strict No Double-Merging)
     ======================================================================== */

  class GameEngine {
    constructor(options = {}) {
      this.size = BOARD_SIZE;
      this.rng = typeof options.rng === 'function' ? options.rng : Math.random;
      this.nextTileId = 1;

      this.difficulty = DIFFICULTIES[options.difficulty] ? options.difficulty : 'normal';
      this.bestScores = {
        easy: options.bestScores?.easy || 0,
        normal: options.bestScores?.normal || 0,
        hard: options.bestScores?.hard || 0
      };
      this.achievements = new Set((options.achievements || []).filter((v) => MILESTONE_VALUES.has(v)));

      this.grid = this.createEmptyGrid();
      this.score = 0;
      this.moves = 0;
      this.history = [];
      this.undosRemaining = this.getDifficultyConfig().maxUndos;
      this.hasWon = false;
      this.keepPlaying = false;
      this.isGameOver = false;
    }

    getDifficultyConfig() {
      return DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;
    }

    createEmptyGrid() {
      return Array.from({ length: this.size }, () => Array(this.size).fill(null));
    }

    cloneGrid(grid) {
      return grid.map((row) =>
        row.map((tile) =>
          tile
            ? { id: tile.id, value: tile.value, row: tile.row, col: tile.col }
            : null
        )
      );
    }

    getBestScore(diff = this.difficulty) {
      return this.bestScores[diff] || 0;
    }

    getHighestTile() {
      let maxVal = 0;
      for (let r = 0; r < this.size; r++) {
        for (let c = 0; c < this.size; c++) {
          const tile = this.grid[r][c];
          if (tile && tile.value > maxVal) {
            maxVal = tile.value;
          }
        }
      }
      return maxVal;
    }

    getAllTiles() {
      const tiles = [];
      for (let r = 0; r < this.size; r++) {
        for (let c = 0; c < this.size; c++) {
          if (this.grid[r][c]) tiles.push(this.grid[r][c]);
        }
      }
      return tiles;
    }

    getEmptyCells() {
      const cells = [];
      for (let r = 0; r < this.size; r++) {
        for (let c = 0; c < this.size; c++) {
          if (!this.grid[r][c]) cells.push({ row: r, col: c });
        }
      }
      return cells;
    }

    spawnTile(forcedValue = null) {
      const empty = this.getEmptyCells();
      if (empty.length === 0) return null;

      const pickIdx = Math.floor(this.rng() * empty.length);
      const cell = empty[Math.min(empty.length - 1, Math.max(0, pickIdx))];
      const cfg = this.getDifficultyConfig();
      const value = forcedValue !== null
        ? forcedValue
        : (this.rng() < cfg.spawnTwoChance ? 2 : 4);

      const tile = {
        id: this.nextTileId++,
        value,
        row: cell.row,
        col: cell.col
      };
      this.grid[cell.row][cell.col] = tile;
      return tile;
    }

    startNewGame(difficulty = this.difficulty) {
      if (DIFFICULTIES[difficulty]) {
        this.difficulty = difficulty;
      }
      const cfg = this.getDifficultyConfig();
      this.grid = this.createEmptyGrid();
      this.score = 0;
      this.moves = 0;
      this.history = [];
      this.undosRemaining = cfg.maxUndos;
      this.hasWon = false;
      this.keepPlaying = false;
      this.isGameOver = false;

      const spawned = [];
      for (let i = 0; i < cfg.startTiles; i++) {
        const tile = this.spawnTile();
        if (tile) spawned.push(tile);
      }

      return { spawned };
    }

    /**
     * Load an explicit numeric 4x4 matrix (useful for deterministic testing).
     */
    loadMatrix(matrix) {
      this.grid = this.createEmptyGrid();
      for (let r = 0; r < this.size; r++) {
        for (let c = 0; c < this.size; c++) {
          const val = matrix[r][c];
          if (val && val > 0) {
            this.grid[r][c] = {
              id: this.nextTileId++,
              value: val,
              row: r,
              col: c
            };
          }
        }
      }
      this.isGameOver = !this.hasAvailableMoves();
    }

    toMatrix() {
      return this.grid.map((row) => row.map((tile) => (tile ? tile.value : 0)));
    }

    canUndo() {
      return this.history.length > 0 && this.undosRemaining > 0;
    }

    pushHistorySnapshot() {
      const snapshot = {
        grid: this.cloneGrid(this.grid),
        score: this.score,
        moves: this.moves,
        hasWon: this.hasWon,
        keepPlaying: this.keepPlaying
      };
      this.history.push(snapshot);
      if (this.history.length > MAX_HISTORY_EASY) {
        this.history.shift();
      }
    }

    undo() {
      if (!this.canUndo()) {
        return { undone: false };
      }
      const prev = this.history.pop();
      this.grid = this.cloneGrid(prev.grid);
      this.score = prev.score;
      this.moves = prev.moves;
      this.hasWon = prev.hasWon;
      this.keepPlaying = prev.keepPlaying;
      this.isGameOver = false;

      if (Number.isFinite(this.undosRemaining)) {
        this.undosRemaining = Math.max(0, this.undosRemaining - 1);
      }

      return { undone: true };
    }

    /**
     * Execute a directional slide ('up' | 'down' | 'left' | 'right').
     * Strictly prevents any tile from merging more than once per move.
     */
    move(direction, options = {}) {
      const validDirs = ['up', 'down', 'left', 'right'];
      if (!validDirs.includes(direction)) {
        return { moved: false };
      }
      if (this.isGameOver) {
        return { moved: false };
      }

      const prevSnapshot = {
        grid: this.cloneGrid(this.grid),
        score: this.score,
        moves: this.moves,
        hasWon: this.hasWon,
        keepPlaying: this.keepPlaying
      };

      const nextGrid = this.createEmptyGrid();
      const merges = [];
      let moved = false;
      let scoreGain = 0;

      for (let lineIndex = 0; lineIndex < this.size; lineIndex++) {
        // Build ordered slot coordinates from destination edge to far edge
        const coords = [];
        for (let step = 0; step < this.size; step++) {
          if (direction === 'left') coords.push({ row: lineIndex, col: step });
          else if (direction === 'right') coords.push({ row: lineIndex, col: this.size - 1 - step });
          else if (direction === 'up') coords.push({ row: step, col: lineIndex });
          else coords.push({ row: this.size - 1 - step, col: lineIndex });
        }

        // Collect existing tiles along the line in traversal order
        const tilesInLine = [];
        for (const coord of coords) {
          const tile = this.grid[coord.row][coord.col];
          if (tile) tilesInLine.push(tile);
        }

        // Compact and merge at most once per tile pair
        let i = 0;
        let writeIdx = 0;
        while (i < tilesInLine.length) {
          const target = coords[writeIdx];
          const current = tilesInLine[i];
          const next = i + 1 < tilesInLine.length ? tilesInLine[i + 1] : null;

          if (next && current.value === next.value) {
            const mergedValue = current.value * 2;
            const mergedTile = {
              id: this.nextTileId++,
              value: mergedValue,
              row: target.row,
              col: target.col
            };
            nextGrid[target.row][target.col] = mergedTile;
            merges.push({
              tile: mergedTile,
              sources: [
                { ...current, toRow: target.row, toCol: target.col },
                { ...next, toRow: target.row, toCol: target.col }
              ]
            });
            scoreGain += mergedValue;
            moved = true;
            i += 2; // Advance past both source tiles — prevents double merging
            writeIdx += 1;
          } else {
            const movedTile = {
              id: current.id,
              value: current.value,
              row: target.row,
              col: target.col
            };
            if (current.row !== target.row || current.col !== target.col) {
              moved = true;
            }
            nextGrid[target.row][target.col] = movedTile;
            i += 1;
            writeIdx += 1;
          }
        }
      }

      if (!moved) {
        return {
          moved: false,
          scoreGain: 0,
          merges: [],
          spawned: null,
          unlockedMilestones: [],
          justWon: false,
          isGameOver: this.isGameOver
        };
      }

      // Commit history snapshot before applying the new board
      this.history.push(prevSnapshot);
      if (this.history.length > MAX_HISTORY_EASY) {
        this.history.shift();
      }

      this.grid = nextGrid;
      this.score += scoreGain;
      this.moves += 1;

      if (this.score > this.bestScores[this.difficulty]) {
        this.bestScores[this.difficulty] = this.score;
      }

      // Check newly unlocked milestones from merged tiles
      const unlockedMilestones = [];
      let justWon = false;
      for (const merge of merges) {
        const val = merge.tile.value;
        if (MILESTONE_VALUES.has(val) && !this.achievements.has(val)) {
          this.achievements.add(val);
          unlockedMilestones.push(val);
        }
        if (val >= WIN_VALUE && !this.hasWon) {
          this.hasWon = true;
          justWon = true;
        }
      }
      unlockedMilestones.sort((a, b) => a - b);

      // Spawn a new tile unless explicitly suppressed (for unit tests)
      const spawned = options.skipSpawn ? null : this.spawnTile();

      // Check Game Over after spawn
      this.isGameOver = !this.hasAvailableMoves();

      return {
        moved: true,
        scoreGain,
        merges,
        spawned,
        unlockedMilestones,
        justWon,
        isGameOver: this.isGameOver
      };
    }

    hasAvailableMoves() {
      for (let r = 0; r < this.size; r++) {
        for (let c = 0; c < this.size; c++) {
          const tile = this.grid[r][c];
          if (!tile) return true;
          if (r + 1 < this.size) {
            const down = this.grid[r + 1][c];
            if (!down || down.value === tile.value) return true;
          }
          if (c + 1 < this.size) {
            const right = this.grid[r][c + 1];
            if (!right || right.value === tile.value) return true;
          }
        }
      }
      return false;
    }

    continueAfterWin() {
      this.keepPlaying = true;
    }
  }

  /* ========================================================================
     GameUI — DOM Renderer, Smooth Animations, Touch/Keyboard & Notifications
     ======================================================================== */

  class GameUI {
    constructor(engine, sound, storage) {
      this.engine = engine;
      this.sound = sound;
      this.storage = storage;

      this.tileElements = new Map(); // tileId -> DOM element
      this.cleanupTimer = null;
      this.shakeTimer = null;
      this.lastTouchEndTime = 0;
      this.overlayMode = null; // null | 'victory' | 'gameover'

      this.dom = {
        scoreValue: document.getElementById('score-value'),
        scoreDeltaLayer: document.getElementById('score-delta-layer'),
        bestLabel: document.getElementById('best-label'),
        bestValue: document.getElementById('best-value'),
        diffButtons: Array.from(document.querySelectorAll('.diff-btn')),
        btnUndo: document.getElementById('btn-undo'),
        undoBadge: document.getElementById('undo-badge'),
        btnRestart: document.getElementById('btn-restart'),
        btnMute: document.getElementById('btn-mute'),
        iconSoundOn: document.getElementById('icon-sound-on'),
        iconSoundOff: document.getElementById('icon-sound-off'),
        muteLabel: document.getElementById('mute-label'),
        modeDescription: document.getElementById('mode-description'),
        movesValue: document.getElementById('moves-value'),
        maxTileValue: document.getElementById('max-tile-value'),
        boardStage: document.getElementById('game-board'),
        tileLayer: document.getElementById('tile-layer'),
        fxLayer: document.getElementById('fx-layer'),
        boardOverlay: document.getElementById('board-overlay'),
        overlayBadge: document.getElementById('overlay-badge'),
        overlayTitle: document.getElementById('overlay-title'),
        overlayMessage: document.getElementById('overlay-message'),
        overlayScore: document.getElementById('overlay-score'),
        overlayHighest: document.getElementById('overlay-highest'),
        btnKeepPlaying: document.getElementById('btn-keep-playing'),
        btnOverlayUndo: document.getElementById('btn-overlay-undo'),
        btnOverlayRestart: document.getElementById('btn-overlay-restart'),
        milestonesGrid: document.getElementById('milestones-grid'),
        milestoneProgress: document.getElementById('milestone-progress'),
        milestoneProgressbar: document.getElementById('milestone-progressbar'),
        milestoneBarFill: document.getElementById('milestone-bar-fill'),
        toastContainer: document.getElementById('toast-container')
      };

      this.renderMilestonesScaffold();
      this.bindEvents();
      this.updateMuteButton();
      this.updateDifficultyButtons();
      this.startFreshGame(this.engine.difficulty, { silent: true });
    }

    persistState() {
      this.storage.save({
        bestScores: this.engine.bestScores,
        achievements: Array.from(this.engine.achievements),
        muted: this.sound.muted,
        difficulty: this.engine.difficulty
      });
    }

    bindEvents() {
      // Difficulty tabs
      this.dom.diffButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextDiff = btn.dataset.difficulty;
          if (!DIFFICULTIES[nextDiff]) return;
          this.sound.playClick();
          this.startFreshGame(nextDiff, { silent: false });
          this.showToast({
            icon: nextDiff === 'easy' ? '🌿' : nextDiff === 'hard' ? '🔥' : '🧭',
            title: `${DIFFICULTIES[nextDiff].label} Mode`,
            text: DIFFICULTIES[nextDiff].description
          });
        });
      });

      // Undo button
      this.dom.btnUndo.addEventListener('click', () => this.handleUndo());

      // Restart button
      this.dom.btnRestart.addEventListener('click', () => {
        this.sound.playClick();
        this.startFreshGame(this.engine.difficulty, { silent: false });
        this.showToast({
          icon: '✨',
          title: 'New Adventure Started',
          text: `${this.engine.getDifficultyConfig().label} board reset and ready.`
        });
      });

      // Mute button
      this.dom.btnMute.addEventListener('click', () => this.handleToggleMute());

      // Overlay actions
      this.dom.btnKeepPlaying.addEventListener('click', () => {
        this.sound.playClick();
        this.engine.continueAfterWin();
        this.hideOverlay();
      });

      this.dom.btnOverlayUndo.addEventListener('click', () => this.handleUndo());

      this.dom.btnOverlayRestart.addEventListener('click', () => {
        this.sound.playClick();
        this.startFreshGame(this.engine.difficulty, { silent: false });
      });

      // Keyboard controls (Arrow keys, WASD, Z, R, M, Enter)
      window.addEventListener('keydown', (e) => this.handleKeyDown(e));

      // Mobile touch swipe controls
      let touchStartX = 0;
      let touchStartY = 0;
      let touchTracking = false;

      this.dom.boardStage.addEventListener(
        'touchstart',
        (e) => {
          if (this.overlayMode || e.touches.length !== 1) return;
          const touch = e.touches[0];
          touchStartX = touch.clientX;
          touchStartY = touch.clientY;
          touchTracking = true;
        },
        { passive: true }
      );

      this.dom.boardStage.addEventListener(
        'touchmove',
        (e) => {
          if (!touchTracking) return;
          if (e.cancelable) e.preventDefault();
        },
        { passive: false }
      );

      this.dom.boardStage.addEventListener(
        'touchend',
        (e) => {
          if (!touchTracking) return;
          touchTracking = false;
          this.lastTouchEndTime = Date.now();

          if (!e.changedTouches || e.changedTouches.length === 0) return;
          const touch = e.changedTouches[0];
          const dx = touch.clientX - touchStartX;
          const dy = touch.clientY - touchStartY;
          const threshold = 24;

          if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return;

          if (Math.abs(dx) > Math.abs(dy)) {
            this.handleMove(dx > 0 ? 'right' : 'left');
          } else {
            this.handleMove(dy > 0 ? 'down' : 'up');
          }
        },
        { passive: true }
      );

      this.dom.boardStage.addEventListener(
        'touchcancel',
        () => {
          touchTracking = false;
        },
        { passive: true }
      );

      // Mouse drag swipe convenience on desktop
      let mouseStartX = 0;
      let mouseStartY = 0;
      let mouseTracking = false;

      this.dom.boardStage.addEventListener('mousedown', (e) => {
        if (Date.now() - this.lastTouchEndTime < 500) return;
        if (this.overlayMode || e.button !== 0) return;
        if (e.target.closest('.board-overlay')) return;
        mouseStartX = e.clientX;
        mouseStartY = e.clientY;
        mouseTracking = true;
      });

      window.addEventListener('mouseup', (e) => {
        if (!mouseTracking) return;
        mouseTracking = false;
        const dx = e.clientX - mouseStartX;
        const dy = e.clientY - mouseStartY;
        const threshold = 32;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return;

        if (Math.abs(dx) > Math.abs(dy)) {
          this.handleMove(dx > 0 ? 'right' : 'left');
        } else {
          this.handleMove(dy > 0 ? 'down' : 'up');
        }
      });
    }

    handleKeyDown(e) {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      const key = e.key;
      const lower = key.toLowerCase();

      // Ctrl+Z or Cmd+Z for Undo
      if ((e.ctrlKey || e.metaKey) && lower === 'z') {
        e.preventDefault();
        this.handleUndo();
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (lower === 'm') {
        e.preventDefault();
        this.handleToggleMute();
        return;
      }

      if (lower === 'r') {
        e.preventDefault();
        this.sound.playClick();
        this.startFreshGame(this.engine.difficulty, { silent: false });
        return;
      }

      if (lower === 'z') {
        e.preventDefault();
        this.handleUndo();
        return;
      }

      if (this.overlayMode) {
        if (key === 'Enter' && this.overlayMode === 'victory') {
          e.preventDefault();
          this.engine.continueAfterWin();
          this.hideOverlay();
        }
        return;
      }

      let direction = null;
      if (key === 'ArrowUp' || lower === 'w') direction = 'up';
      else if (key === 'ArrowDown' || lower === 's') direction = 'down';
      else if (key === 'ArrowLeft' || lower === 'a') direction = 'left';
      else if (key === 'ArrowRight' || lower === 'd') direction = 'right';

      if (direction) {
        e.preventDefault();
        this.handleMove(direction);
      }
    }

    handleToggleMute() {
      const nextMuted = !this.sound.muted;
      this.sound.setMuted(nextMuted);
      this.updateMuteButton();
      this.persistState();
      if (!nextMuted) {
        this.sound.playClick();
      }
    }

    startFreshGame(difficulty, { silent = false } = {}) {
      this.clearPendingAnimations();
      this.hideOverlay();
      const { spawned } = this.engine.startNewGame(difficulty);
      this.persistState();

      this.dom.tileLayer.innerHTML = '';
      this.tileElements.clear();

      for (const tile of spawned) {
        const el = this.createTileElement(tile, 'tile-new');
        this.dom.tileLayer.appendChild(el);
        this.tileElements.set(tile.id, el);
      }

      this.updateDifficultyButtons();
      this.updateHUD();
      this.updateMilestonesUI([]);

      if (!silent) {
        this.sound.playSlide();
      }
    }

    handleUndo() {
      if (!this.engine.canUndo()) return;
      this.clearPendingAnimations();
      this.hideOverlay();

      const result = this.engine.undo();
      if (!result.undone) return;

      this.sound.playUndo();
      this.rebuildTilesFromGrid('tile-undo');
      this.updateHUD();
    }

    handleMove(direction) {
      if (this.overlayMode) return;

      // Flush previous move's transient merge sources cleanly before rendering the next move
      this.clearPendingAnimations();

      const result = this.engine.move(direction);
      if (!result.moved) {
        this.sound.playInvalid();
        this.triggerBoardShake();
        return;
      }

      this.renderMoveResult(result);
      this.updateHUD();
      this.persistState();

      if (result.scoreGain > 0) {
        this.spawnScoreDelta(result.scoreGain);
      }

      // Sound feedback
      if (result.justWon) {
        this.sound.playVictory();
      } else if (result.unlockedMilestones.length > 0) {
        this.sound.playMilestone();
      } else if (result.merges.length > 0) {
        const highestMerged = Math.max(...result.merges.map((m) => m.tile.value));
        this.sound.playMerge(highestMerged);
      } else {
        this.sound.playSlide();
      }

      // Milestone updates & celebratory toasts
      if (result.unlockedMilestones.length > 0) {
        this.updateMilestonesUI(result.unlockedMilestones);
        result.unlockedMilestones.forEach((val) => {
          const info = MILESTONES.find((m) => m.value === val);
          this.showToast({
            type: 'achievement',
            icon: String(val),
            title: 'Milestone Unlocked!',
            text: `${val} · ${info ? info.title : 'Adventure Milestone'}`
          });
        });
      }

      // Victory or Game Over overlay
      if (result.justWon && !this.engine.keepPlaying) {
        window.setTimeout(() => {
          if (this.engine.hasWon && !this.engine.keepPlaying) {
            this.showOverlay('victory');
          }
        }, 240);
      } else if (result.isGameOver) {
        window.setTimeout(() => {
          if (this.engine.isGameOver) {
            this.sound.playGameOver();
            this.showOverlay('gameover');
          }
        }, 260);
      }
    }

    clearPendingAnimations() {
      if (this.cleanupTimer) {
        window.clearTimeout(this.cleanupTimer);
        this.cleanupTimer = null;
      }
      const transientSources = this.dom.tileLayer.querySelectorAll('.tile-merging-source');
      transientSources.forEach((node) => node.remove());

      this.tileElements.forEach((el) => {
        el.classList.remove('tile-new', 'tile-merged', 'tile-undo');
      });
    }

    renderMoveResult(result) {
      const mergedTileIds = new Set(result.merges.map((m) => m.tile.id));
      const transientSourceElements = [];

      // 1. Slide merging source tiles into their destination cells
      for (const merge of result.merges) {
        for (const src of merge.sources) {
          let srcEl = this.tileElements.get(src.id);
          if (!srcEl) {
            srcEl = this.createTileElement(src);
            this.dom.tileLayer.appendChild(srcEl);
          }
          srcEl.classList.remove('tile-new', 'tile-merged', 'tile-undo');
          srcEl.classList.add('tile-merging-source');
          this.setTileCoords(srcEl, src.toRow, src.toCol);
          this.tileElements.delete(src.id);
          transientSourceElements.push(srcEl);
        }
      }

      // 2. Slide surviving tiles to their new coordinates, and create newly merged tiles
      const activeIds = new Set();
      for (const tile of this.engine.getAllTiles()) {
        activeIds.add(tile.id);

        if (result.spawned && tile.id === result.spawned.id) {
          continue; // Spawned tile is created right after
        }

        const existingEl = this.tileElements.get(tile.id);
        if (existingEl) {
          this.setTileCoords(existingEl, tile.row, tile.col);
        } else if (mergedTileIds.has(tile.id)) {
          const mergedEl = this.createTileElement(tile, 'tile-merged');
          this.dom.tileLayer.appendChild(mergedEl);
          this.tileElements.set(tile.id, mergedEl);
          this.spawnMergeSparks(tile.row, tile.col, tile.value);
        } else {
          const fallbackEl = this.createTileElement(tile);
          this.dom.tileLayer.appendChild(fallbackEl);
          this.tileElements.set(tile.id, fallbackEl);
        }
      }

      // 3. Create newly spawned tile with scale-in animation
      if (result.spawned) {
        const spawnEl = this.createTileElement(result.spawned, 'tile-new');
        this.dom.tileLayer.appendChild(spawnEl);
        this.tileElements.set(result.spawned.id, spawnEl);
      }

      // 4. Prune any orphaned tile nodes
      for (const [id, el] of Array.from(this.tileElements.entries())) {
        if (!activeIds.has(id)) {
          el.remove();
          this.tileElements.delete(id);
        }
      }

      // 5. Remove merged source tiles once the 125ms slide transition finishes
      if (transientSourceElements.length > 0) {
        this.cleanupTimer = window.setTimeout(() => {
          transientSourceElements.forEach((el) => el.remove());
          this.cleanupTimer = null;
        }, 145);
      }
    }

    rebuildTilesFromGrid(animClass = '') {
      this.dom.tileLayer.innerHTML = '';
      this.tileElements.clear();
      for (const tile of this.engine.getAllTiles()) {
        const el = this.createTileElement(tile, animClass);
        this.dom.tileLayer.appendChild(el);
        this.tileElements.set(tile.id, el);
      }
    }

    createTileElement(tile, extraClass = '') {
      const el = document.createElement('div');
      const valueClass = tile.value <= 4096 ? `tile-v-${tile.value}` : 'tile-v-super';
      const digits = String(tile.value).length;
      const digitClass = digits >= 5 ? 'tile-digits-5' : digits === 4 ? 'tile-digits-4' : digits === 3 ? 'tile-digits-3' : '';

      el.className = ['tile', valueClass, digitClass, extraClass].filter(Boolean).join(' ');
      el.dataset.id = String(tile.id);
      el.dataset.value = String(tile.value);
      el.dataset.row = String(tile.row);
      el.dataset.col = String(tile.col);
      this.setTileCoords(el, tile.row, tile.col);

      const inner = document.createElement('div');
      inner.className = 'tile-inner';
      inner.textContent = String(tile.value);
      el.appendChild(inner);

      return el;
    }

    setTileCoords(el, row, col) {
      el.style.setProperty('--row', String(row));
      el.style.setProperty('--col', String(col));
      el.dataset.row = String(row);
      el.dataset.col = String(col);
    }

    spawnMergeSparks(row, col, value) {
      const sparkCount = value >= 128 ? 8 : 5;
      const centerX = ((col + 0.5) / BOARD_SIZE) * 100;
      const centerY = ((row + 0.5) / BOARD_SIZE) * 100;

      const palette =
        value >= 2048
          ? ['#fde047', '#fb923c', '#f472b6', '#38bdf8']
          : value >= 128
            ? ['#34d399', '#38bdf8', '#a78bfa', '#fde047']
            : ['#fde68a', '#fb923c', '#fb7185'];

      for (let i = 0; i < sparkCount; i++) {
        const spark = document.createElement('span');
        spark.className = 'fx-spark';
        const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() * 0.4 - 0.2);
        const dist = 20 + Math.random() * (value >= 128 ? 26 : 16);
        spark.style.left = `${centerX}%`;
        spark.style.top = `${centerY}%`;
        spark.style.background = palette[i % palette.length];
        spark.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
        spark.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
        this.dom.fxLayer.appendChild(spark);
        window.setTimeout(() => spark.remove(), 460);
      }
    }

    spawnScoreDelta(points) {
      const pop = document.createElement('span');
      pop.className = 'score-delta';
      pop.textContent = `+${points}`;
      this.dom.scoreDeltaLayer.appendChild(pop);
      window.setTimeout(() => pop.remove(), 750);
    }

    triggerBoardShake() {
      this.dom.boardStage.classList.remove('shake');
      // Force reflow so rapid invalid moves re-trigger the micro-shake
      void this.dom.boardStage.offsetWidth;
      this.dom.boardStage.classList.add('shake');
      if (this.shakeTimer) window.clearTimeout(this.shakeTimer);
      this.shakeTimer = window.setTimeout(() => {
        this.dom.boardStage.classList.remove('shake');
        this.shakeTimer = null;
      }, 260);
    }

    updateHUD() {
      const cfg = this.engine.getDifficultyConfig();
      this.dom.scoreValue.textContent = this.engine.score.toLocaleString('en-US');
      this.dom.bestLabel.textContent = `BEST · ${cfg.label.toUpperCase()}`;
      this.dom.bestValue.textContent = this.engine.getBestScore().toLocaleString('en-US');
      this.dom.modeDescription.textContent = cfg.description;
      this.dom.movesValue.textContent = String(this.engine.moves);
      this.dom.maxTileValue.textContent = String(this.engine.getHighestTile() || 2);

      // Undo button state & badge
      const canUndo = this.engine.canUndo();
      this.dom.btnUndo.disabled = !canUndo;
      this.dom.undoBadge.textContent = Number.isFinite(this.engine.undosRemaining)
        ? String(this.engine.undosRemaining)
        : '∞';
    }

    updateDifficultyButtons() {
      this.dom.diffButtons.forEach((btn) => {
        const isActive = btn.dataset.difficulty === this.engine.difficulty;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });
    }

    updateMuteButton() {
      const muted = this.sound.muted;
      this.dom.btnMute.classList.toggle('muted', muted);
      this.dom.btnMute.setAttribute('aria-pressed', String(muted));
      this.dom.btnMute.setAttribute('aria-label', muted ? 'Unmute sound effects' : 'Mute sound effects');
      this.dom.iconSoundOn.classList.toggle('hidden', muted);
      this.dom.iconSoundOff.classList.toggle('hidden', !muted);
      this.dom.muteLabel.textContent = muted ? 'Muted' : 'Sound';
    }

    renderMilestonesScaffold() {
      this.dom.milestonesGrid.innerHTML = '';
      MILESTONES.forEach((milestone) => {
        const item = document.createElement('div');
        item.className = 'milestone-item';
        item.dataset.milestone = String(milestone.value);

        const chip = document.createElement('div');
        chip.className = `milestone-chip chip-${milestone.value}`;
        chip.textContent = String(milestone.value);

        const meta = document.createElement('div');
        meta.className = 'milestone-meta';

        const name = document.createElement('span');
        name.className = 'milestone-name';
        name.textContent = milestone.title;

        const status = document.createElement('span');
        status.className = 'milestone-status';
        status.textContent = 'Locked';

        meta.appendChild(name);
        meta.appendChild(status);
        item.appendChild(chip);
        item.appendChild(meta);
        this.dom.milestonesGrid.appendChild(item);
      });
    }

    updateMilestonesUI(newlyUnlocked = []) {
      const unlockedSet = this.engine.achievements;
      const newlySet = new Set(newlyUnlocked);
      const count = unlockedSet.size;
      const total = MILESTONES.length;

      this.dom.milestoneProgress.textContent = `${count} / ${total}`;
      this.dom.milestoneProgressbar.setAttribute('aria-valuenow', String(count));
      this.dom.milestoneBarFill.style.width = `${(count / total) * 100}%`;

      MILESTONES.forEach((milestone) => {
        const card = this.dom.milestonesGrid.querySelector(`[data-milestone="${milestone.value}"]`);
        if (!card) return;
        const isUnlocked = unlockedSet.has(milestone.value);
        card.classList.toggle('unlocked', isUnlocked);

        const statusEl = card.querySelector('.milestone-status');
        if (statusEl) {
          statusEl.textContent = isUnlocked ? 'Unlocked' : 'Locked';
        }

        if (newlySet.has(milestone.value)) {
          card.classList.remove('just-unlocked');
          void card.offsetWidth;
          card.classList.add('just-unlocked');
        }
      });
    }

    showOverlay(mode) {
      this.overlayMode = mode;
      this.dom.boardOverlay.classList.remove('hidden');
      this.dom.overlayScore.textContent = this.engine.score.toLocaleString('en-US');
      this.dom.overlayHighest.textContent = String(this.engine.getHighestTile());

      if (mode === 'victory') {
        this.dom.overlayBadge.textContent = '🏆';
        this.dom.overlayTitle.textContent = '2048 Victory!';
        this.dom.overlayMessage.textContent = 'You forged the 2048 relic! Continue onward to unlock the 4096 milestone.';
        this.dom.btnKeepPlaying.classList.remove('hidden');
        this.dom.btnOverlayUndo.classList.add('hidden');
      } else {
        this.dom.overlayBadge.textContent = '🧭';
        this.dom.overlayTitle.textContent = 'Out of Moves';
        this.dom.overlayMessage.textContent = 'No more valid merges remain on the board.';
        this.dom.btnKeepPlaying.classList.add('hidden');
        this.dom.btnOverlayUndo.classList.toggle('hidden', !this.engine.canUndo());
      }
    }

    hideOverlay() {
      this.overlayMode = null;
      this.dom.boardOverlay.classList.add('hidden');
    }

    showToast({ type = 'info', icon = '✨', title = '', text = '' }) {
      const toast = document.createElement('div');
      toast.className = `toast ${type === 'achievement' ? 'toast-achievement' : ''}`.trim();

      const iconEl = document.createElement('div');
      iconEl.className = 'toast-icon';
      iconEl.textContent = icon;

      const body = document.createElement('div');
      body.className = 'toast-body';

      const titleEl = document.createElement('div');
      titleEl.className = 'toast-title';
      titleEl.textContent = title;

      const textEl = document.createElement('div');
      textEl.className = 'toast-text';
      textEl.textContent = text;

      body.appendChild(titleEl);
      body.appendChild(textEl);
      toast.appendChild(iconEl);
      toast.appendChild(body);

      // Keep at most 2 visible toasts stacked cleanly
      while (this.dom.toastContainer.children.length >= 2) {
        this.dom.toastContainer.firstElementChild.remove();
      }
      this.dom.toastContainer.appendChild(toast);

      const lifetime = type === 'achievement' ? 3200 : 2100;
      window.setTimeout(() => {
        toast.classList.add('toast-leaving');
        window.setTimeout(() => toast.remove(), 240);
      }, lifetime);
    }
  }

  /* ========================================================================
     Bootstrap in Browser & Export for Node Automated Tests
     ======================================================================== */

  function initApp() {
    if (typeof document === 'undefined') return;
    const board = document.getElementById('game-board');
    if (!board) return;

    const storage = new StorageManager();
    const saved = storage.load();
    const sound = new SoundEngine(saved.muted);
    const engine = new GameEngine({
      difficulty: saved.difficulty,
      bestScores: saved.bestScores,
      achievements: saved.achievements
    });
    const ui = new GameUI(engine, sound, storage);

    root.Adventure2048 = {
      engine,
      ui,
      sound,
      storage,
      DIFFICULTIES,
      MILESTONES,
      GameEngine,
      StorageManager
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      GameEngine,
      StorageManager,
      SoundEngine,
      DIFFICULTIES,
      MILESTONES
    };
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initApp);
    } else {
      initApp();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
