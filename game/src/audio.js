// All sound is synthesised with WebAudio: no audio files, no network.
// The crowd is a burst of filtered noise; the whistle is two tones.
export function createAudio() {
  let context = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(frequency, seconds, type, gainValue, when = 0) {
    const ctx = ensure();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(gainValue, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + seconds);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(ctx.currentTime + when);
    oscillator.stop(ctx.currentTime + when + seconds);
  }

  function noise(seconds, gainValue) {
    const ctx = ensure();
    if (!ctx) return;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.value = gainValue;
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  }

  return {
    unlock() {
      ensure();
    },
    /** A soft thump when a foot meets the ball. */
    kick() {
      tone(140, 0.09, 'sine', 0.25);
    },
    /** A short referee whistle: one blast for kick-off, two for full time. */
    whistle(blasts = 1) {
      for (let i = 0; i < blasts; i += 1) tone(2350, 0.28, 'square', 0.06, i * 0.36);
    },
    /** The crowd roars when the ball crosses the line. */
    cheer() {
      noise(1.4, 0.5);
      tone(660, 0.5, 'triangle', 0.05);
      tone(880, 0.5, 'triangle', 0.05, 0.12);
    },
  };
}
