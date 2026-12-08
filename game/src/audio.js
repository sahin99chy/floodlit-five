// All sound is synthesised with WebAudio: no audio files, nothing to load.
// Kick thump, pass tick, referee whistle, crowd cheer (filtered noise) and a
// UI click. The context starts on the first user gesture; M toggles mute.

export function createAudio() {
  let context = null;
  let muted = false;
  let cheerNodes = null;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return context;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    return context;
  }

  function tone(freq, duration, type, gainValue, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  }

  function noise(duration, filterFreq, gainValue) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (muted && cheerNodes) {
        try { cheerNodes.gain.gain.setTargetAtTime(0, context.currentTime, 0.05); } catch { /* already stopped */ }
        cheerNodes = null;
      }
      return muted;
    },
    isMuted() {
      return muted;
    },
    kick(power) {
      tone(150 + power * 60, 0.12, 'sine', 0.5, 55);
      noise(0.06, 900, 0.25);
    },
    pass() {
      tone(320, 0.07, 'triangle', 0.25, 180);
    },
    bounce() {
      tone(180, 0.05, 'sine', 0.15, 120);
    },
    whistle(long) {
      if (muted) return;
      const ctx = ensure();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = 2350;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 28;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain).connect(osc.frequency);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
      const dur = long ? 0.9 : 0.35;
      gain.gain.setValueAtTime(0.12, ctx.currentTime + dur - 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      lfo.start();
      osc.stop(ctx.currentTime + dur + 0.02);
      lfo.stop(ctx.currentTime + dur + 0.02);
    },
    cheer() {
      noise(1.6, 1100, 0.5);
      noise(1.2, 2400, 0.25);
    },
    save() {
      tone(880, 0.09, 'triangle', 0.3, 660);
      tone(660, 0.12, 'triangle', 0.25, 520);
    },
    click() {
      tone(660, 0.05, 'triangle', 0.18, 520);
    },
  };
}
