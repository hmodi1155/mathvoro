/* MathRogue Web Audio API Synthesizer — zero external audio assets */
(() => {
  'use strict';

  const PORTAL_KEY = 'mathvoro_portal_v3';
  const AUDIO_KEY = 'mathrogue_muted_v1';

  let ctx = null;
  let muted = false;

  try {
    const savedMute = localStorage.getItem(AUDIO_KEY);
    if (savedMute !== null) {
      muted = savedMute === '1';
    } else {
      const portalRaw = JSON.parse(localStorage.getItem(PORTAL_KEY) || 'null');
      if (portalRaw && typeof portalRaw.sound === 'boolean') {
        muted = !portalRaw.sound;
      }
    }
  } catch (_) {}

  function ensureCtx() {
    if (muted) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function tone(freq, duration = 0.08, type = 'sine', volume = 0.06, delay = 0) {
    const ac = ensureCtx();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + duration);
    } catch (_) {}
  }

  window.MathRogueAudio = {
    isMuted() {
      return muted;
    },
    setMuted(next) {
      muted = Boolean(next);
      try {
        localStorage.setItem(AUDIO_KEY, muted ? '1' : '0');
        const raw = JSON.parse(localStorage.getItem(PORTAL_KEY) || 'null');
        if (raw && typeof raw === 'object') {
          raw.sound = !muted;
          localStorage.setItem(PORTAL_KEY, JSON.stringify(raw));
        }
      } catch (_) {}
      return muted;
    },
    toggleMute() {
      return this.setMuted(!muted);
    },
    cardTap() {
      tone(520, 0.05, 'triangle', 0.05);
    },
    cardRemove() {
      tone(340, 0.05, 'sine', 0.04);
    },
    discard() {
      tone(290, 0.07, 'sawtooth', 0.035, 0);
      tone(220, 0.08, 'sine', 0.035, 0.04);
    },
    combo() {
      tone(660, 0.08, 'triangle', 0.055, 0);
      tone(880, 0.11, 'triangle', 0.055, 0.06);
    },
    relic(stepIndex = 0) {
      tone(540 + Math.min(8, stepIndex) * 70, 0.09, 'sine', 0.06);
    },
    tallySlam() {
      tone(440, 0.07, 'triangle', 0.06, 0);
      tone(660, 0.08, 'triangle', 0.06, 0.05);
      tone(990, 0.14, 'sine', 0.07, 0.1);
    },
    coin() {
      tone(1046, 0.06, 'sine', 0.05, 0);
      tone(1318, 0.1, 'sine', 0.05, 0.05);
    },
    shopBuy() {
      tone(587, 0.07, 'triangle', 0.05, 0);
      tone(880, 0.11, 'triangle', 0.06, 0.06);
    },
    error() {
      tone(180, 0.12, 'sawtooth', 0.045);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.06, i * 0.08));
    },
    lose() {
      [330, 293, 246, 196].forEach((f, i) => tone(f, 0.18, 'sawtooth', 0.04, i * 0.1));
    }
  };
})();
