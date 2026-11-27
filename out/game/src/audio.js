// All sound is synthesised with WebAudio — no audio files, no network. Every call is
// guarded, so a browser without audio (or a headless run) never breaks the game.
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let step = 0;

  // Gentle autumn loop: a low bass walk under a pentatonic pluck.
  const BASS = [130.81, 98.0, 110.0, 130.81, 146.83, 130.81, 98.0, 87.31];
  const PLUCK = [523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25];

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.09;
      musicGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!ctx || muted) return;
    try {
      const t0 = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* sound is never fatal */ }
  }

  function musicStep() {
    if (!ctx || muted) return;
    const i = step % 8;
    tone(BASS[i], 0.24, 'triangle', 0.5);
    if (step % 2 === 0) tone(PLUCK[i], 0.22, 'sine', 0.35);
    step += 1;
  }

  return {
    unlock() {
      if (ensure() && !musicTimer) {
        musicTimer = window.setInterval(() => musicStep(), 240);
      }
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
    jump() { tone(280, 0.16, 'square', 0.16, 0, 620); },
    dash() { tone(900, 0.12, 'sawtooth', 0.1, 0, 300); },
    pickup() { tone(880, 0.09, 'sine', 0.22); tone(1318, 0.14, 'sine', 0.18, 0.07); },
    golden() { tone(659, 0.1, 'sine', 0.22); tone(880, 0.1, 'sine', 0.22, 0.08); tone(1318, 0.2, 'sine', 0.22, 0.16); },
    bell() { tone(1568, 0.5, 'sine', 0.2); tone(2093, 0.4, 'sine', 0.12, 0.02); },
    hit() { tone(160, 0.25, 'sawtooth', 0.3, 0, 60); tone(90, 0.3, 'square', 0.2, 0.02, 40); },
    hide() { tone(500, 0.12, 'sine', 0.14, 0, 900); },
    alarm() { tone(1046, 0.1, 'square', 0.12); tone(1046, 0.1, 'square', 0.12, 0.14); },
    stageClear() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.22, i * 0.11));
    },
    win() {
      [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.28, 'triangle', 0.22, i * 0.13));
    },
    lose() {
      [392, 370, 349, 311].forEach((f, i) => tone(f, 0.32, 'sawtooth', 0.14, i * 0.22));
    },
    click() { tone(700, 0.06, 'sine', 0.16); },
  };
}
