// WebAudio-synthesised sounds for SUNSPROUT GARDEN: no audio files, every effect is
// an oscillator or a burst of filtered noise built at play time. A quiet plucked
// melody loops behind the garden while it plays; M mutes everything.

/** Notes of the garden's little loop, in hertz, with their beat lengths. */
const MELODY = [
  [523.25, 0.5], [659.25, 0.5], [783.99, 0.5], [659.25, 0.5],
  [587.33, 0.5], [698.46, 0.5], [880.0, 1.0], [783.99, 0.5],
  [659.25, 0.5], [587.33, 0.5], [523.25, 1.0], [0, 0.5],
];

/** Build the sound board. It stays silent until the player first interacts. */
export function createAudio() {
  let context = null;
  let master = null;
  let melodyGain = null;
  let muted = false;
  let melodyTimer = null;
  let melodyStep = 0;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      melodyGain = context.createGain();
      melodyGain.gain.value = 0.12;
      melodyGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  /** Resume the context after a user gesture (browsers start it suspended). */
  function unlock() {
    if (ensure() && context.state === 'suspended') void context.resume();
  }

  function tone(freq, seconds, type = 'sine', volume = 0.3, when = 0) {
    if (!ensure() || muted) return;
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function noise(seconds, filterFreq, volume = 0.2, when = 0) {
    if (!ensure() || muted) return;
    const start = context.currentTime + when;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  function melodyTick() {
    if (!context || muted) return;
    const [freq, beats] = MELODY[melodyStep % MELODY.length];
    melodyStep += 1;
    if (freq > 0) {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, context.currentTime);
      gain.gain.linearRampToValueAtTime(0.5, context.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + beats * 0.55);
      osc.connect(gain);
      gain.connect(melodyGain);
      osc.start();
      osc.stop(context.currentTime + beats * 0.6);
    }
    melodyTimer = window.setTimeout(melodyTick, beats * 560);
  }

  return {
    unlock,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    startMelody() {
      if (!ensure() || melodyTimer !== null) return;
      melodyTick();
    },
    stopMelody() {
      if (melodyTimer !== null) {
        window.clearTimeout(melodyTimer);
        melodyTimer = null;
      }
    },
    /** A soft thup as a seed goes into the soil. */
    plant() {
      tone(180, 0.12, 'sine', 0.35);
      noise(0.08, 900, 0.12);
    },
    /** Falling droplets, three quick pattering bursts. */
    water() {
      noise(0.18, 2400, 0.22);
      noise(0.14, 3000, 0.15, 0.09);
      noise(0.12, 2600, 0.12, 0.18);
    },
    /** A bright pluck when a crop is picked. */
    harvest() {
      tone(880, 0.12, 'triangle', 0.3);
      tone(1318.5, 0.18, 'triangle', 0.25, 0.07);
    },
    /** Two coin dings when something sells. */
    coin() {
      tone(987.77, 0.1, 'sine', 0.3);
      tone(1318.5, 0.22, 'sine', 0.3, 0.09);
    },
    /** A dull buzz when an action cannot happen. */
    error() {
      tone(140, 0.18, 'square', 0.12);
    },
    /** A little pop for squishing an aphid. */
    squish() {
      tone(320, 0.07, 'square', 0.2);
      noise(0.06, 1200, 0.15, 0.02);
    },
    /** A warm chime when the day ends. */
    dayEnd() {
      tone(523.25, 0.25, 'triangle', 0.25);
      tone(659.25, 0.25, 'triangle', 0.25, 0.12);
      tone(783.99, 0.4, 'triangle', 0.25, 0.24);
    },
    /** A rising arpeggio when a season turns. */
    season() {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => tone(freq, 0.35, 'triangle', 0.25, i * 0.13));
    },
    /** A tiny bee hum, pitched high and short. */
    bee() {
      tone(2093, 0.08, 'sine', 0.06);
    },
  };
}
