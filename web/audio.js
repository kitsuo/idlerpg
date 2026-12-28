// Synthétiseur Web Audio zéro-asset pour les bruitages médiévaux et magiques de Valbrume.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, endFreq, dur, type = 'triangle', gainPeak = 0.08, delay = 0) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.015, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, gainPeak = 0.06, cutoff = 1200, delay = 0) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const size = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, size, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / size);
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoff, t0);
    const g = c.createGain();
    g.gain.setValueAtTime(gainPeak, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(c.destination);
    src.start(t0);
  }

  return {
    unlock: ensure,
    setMuted(v) {
      muted = Boolean(v);
    },
    isMuted() {
      return muted;
    },
    hit(crit = false) {
      if (crit) {
        tone(220, 90, 0.14, 'sawtooth', 0.08);
        tone(520, 260, 0.12, 'triangle', 0.07, 0.02);
        noise(0.09, 0.06, 2200);
      } else {
        tone(170, 80, 0.08, 'triangle', 0.05);
        noise(0.05, 0.035, 1400);
      }
    },
    monsterHit() {
      tone(120, 62, 0.1, 'square', 0.035);
    },
    kill(boss = false) {
      if (boss) {
        tone(196, 98, 0.35, 'sawtooth', 0.08);
        tone(293.66, 587.33, 0.35, 'triangle', 0.08, 0.12);
        tone(440, 880, 0.45, 'triangle', 0.07, 0.25);
      } else {
        tone(340, 520, 0.14, 'triangle', 0.05);
      }
    },
    sell() {
      tone(784, 784, 0.09, 'sine', 0.06, 0);
      tone(1046.5, 1046.5, 0.14, 'sine', 0.07, 0.06);
      tone(1318.5, 1318.5, 0.2, 'triangle', 0.05, 0.11);
    },
    craft(highRarity = false) {
      tone(680, 420, 0.09, 'square', 0.05, 0);
      tone(920, 560, 0.11, 'square', 0.045, 0.09);
      if (highRarity) {
        tone(523.25, 1046.5, 0.35, 'triangle', 0.07, 0.18);
        tone(659.25, 1318.5, 0.4, 'sine', 0.06, 0.24);
      }
    },
    upgrade() {
      tone(440, 554, 0.12, 'triangle', 0.06, 0);
      tone(659, 880, 0.22, 'triangle', 0.065, 0.09);
    },
    levelUp() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        tone(f, f, 0.28, 'triangle', 0.075, idx * 0.08);
      });
    },
    potion() {
      tone(420, 840, 0.18, 'sine', 0.055);
      tone(630, 960, 0.18, 'triangle', 0.04, 0.08);
    },
    spell(id) {
      switch (id) {
        case 0: // Étincelle
          tone(760, 320, 0.13, 'triangle', 0.06);
          break;
        case 1: // Soin
          tone(440, 660, 0.22, 'sine', 0.06, 0);
          tone(554, 880, 0.25, 'sine', 0.055, 0.08);
          break;
        case 2: // Boule de feu
          tone(280, 75, 0.28, 'sawtooth', 0.065);
          noise(0.28, 0.08, 950);
          break;
        case 3: // Lance de givre
          tone(1100, 480, 0.2, 'sine', 0.06);
          noise(0.16, 0.04, 3400, 0.04);
          break;
        case 4: // Égide
          tone(330, 495, 0.3, 'triangle', 0.07);
          tone(495, 660, 0.35, 'sine', 0.05, 0.06);
          break;
        case 5: // Éclairs
          tone(980, 140, 0.22, 'sawtooth', 0.07);
          noise(0.18, 0.085, 2800);
          break;
        case 6: // Tempête de lames
          for (let i = 0; i < 4; i++) noise(0.08, 0.05, 2600, i * 0.08);
          tone(620, 290, 0.28, 'triangle', 0.05);
          break;
        case 7: // Pluie de météores
          for (let i = 0; i < 3; i++) {
            tone(190 - i * 25, 55, 0.35, 'sawtooth', 0.07, i * 0.14);
            noise(0.32, 0.09, 680, i * 0.14 + 0.08);
          }
          break;
        case 8: // Jugement céleste
          tone(261.63, 523.25, 0.55, 'triangle', 0.08);
          tone(523.25, 1046.5, 0.55, 'sine', 0.065, 0.05);
          noise(0.35, 0.06, 1800, 0.1);
          break;
        case 9: // Supernova astrale
          tone(110, 440, 0.35, 'sawtooth', 0.065);
          tone(220, 52, 0.68, 'sawtooth', 0.09, 0.32);
          noise(0.65, 0.11, 1100, 0.32);
          break;
        default:
          tone(520, 320, 0.12, 'triangle', 0.05);
      }
    },
  };
}
