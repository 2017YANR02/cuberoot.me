import { surfaceAt } from './layout.ts';
import type { Point } from './navigation.ts';

// A single mono bank, 8640 samples per take at 24 kHz. Web Audio resamples
// during decode, so address the regions in seconds rather than sample indices.
const length = 0.36;
const takes = {
  wood: 0,
  rug: 5,
  tile: 10,
  open: 15,
  close: 16,
  coffee: 17,
  bonk: 18,
  brew: 19,
  pistol: 27,
  laser: 28,
  reload: 30,
  spawn: 31,
  page: 34,
  settle: 36,
  sip: 38,
};
type Cue = Exclude<keyof typeof takes, 'wood' | 'tile' | 'rug'>;
const spans: Partial<Record<Cue, number>> = { brew: 8, laser: 2, spawn: 3, page: 2, settle: 2, sip: 2 };
const levels: Partial<Record<Cue, number>> = {
  close: 0.52,
  brew: 0.43,
  pistol: 0.76,
  laser: 0.55,
  reload: 0.58,
  spawn: 0.46,
  page: 0.58,
  settle: 0.49,
  sip: 0.68,
};

export function createFoley(signal: AbortSignal) {
  let enabled = true;
  try {
    enabled = localStorage.getItem('office.foley') !== 'off';
  } catch {
    /* The embedded view can run without persistent storage. */
  }
  let ctx: AudioContext | undefined, bank: AudioBuffer | undefined, bus: GainNode | undefined;
  let idle = 0;
  let motor: AudioBufferSourceNode | undefined;
  let last = -Infinity,
    left = false,
    previous = -1;

  function prepare() {
    if (!enabled || ctx || !window.AudioContext) return;
    try {
      const audio = new AudioContext({ latencyHint: 'interactive' });
      ctx = audio;
      bus = audio.createGain();
      bus.gain.value = 0.58;
      bus.connect(audio.destination);
      if (audio.state === 'running') void audio.suspend().catch(() => {});
      void fetch('/office-foley.wav', { signal })
        .then((r) => r.arrayBuffer())
        .then((bytes) => audio.decodeAudioData(bytes))
        .then((decoded) => {
          if (!signal.aborted) bank = decoded;
        })
        .catch(() => {
          /* Stay playable if the output device or sound bank is unavailable. */
        });
    } catch {
      /* No audio device. */
    }
  }
  function releaseLater() {
    clearTimeout(idle);
    idle = window.setTimeout(() => {
      void ctx?.suspend().catch(() => {});
    }, 4000);
  }
  function unlock() {
    if (!enabled) return;
    prepare();
    if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {});
    releaseLater();
  }
  prepare();
  for (const key of ['pointerdown', 'keydown', 'click'])
    window.addEventListener(key, unlock, { capture: true, signal });
  signal.addEventListener('abort', () => {
    clearTimeout(idle);
    void ctx?.close().catch(() => {});
  });

  function sample(slot: number, pan: number, level: number, rate: number, span = 1) {
    if (!enabled || !ctx || !bank || !bus || document.hidden) return;
    releaseLater();
    const source = ctx.createBufferSource();
    source.buffer = bank;
    source.playbackRate.value = rate;
    const gain = ctx.createGain();
    gain.gain.value = level;
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = Math.max(-1, Math.min(1, pan));
    source.connect(gain).connect(stereo).connect(bus);
    if (slot === takes.brew) {
      motor?.stop();
      motor = source;
    }
    source.start(ctx.currentTime, slot * length, length * span);
  }

  return {
    get enabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      if (enabled) unlock();
      if (ctx && bus) bus.gain.setTargetAtTime(enabled ? 0.58 : 0, ctx.currentTime, 0.006);
      try {
        localStorage.setItem('office.foley', enabled ? 'on' : 'off');
      } catch {
        /* Session only. */
      }
    },
    play(cue: Cue, pan: number) {
      sample(takes[cue], pan, levels[cue] ?? 1, 0.975 + Math.random() * 0.05, spans[cue]);
    },
    step(p: Point, pan: number, running: boolean, surface: 'wood' | 'rug' | 'tile' = surfaceAt(p)) {
      const now = performance.now();
      if (now - last < 110) return;
      last = now;
      const base = takes[surface];
      // The next foot never repeats the take we just played.
      let index = Math.floor(Math.random() * (previous < 0 ? 5 : 4));
      if (previous >= 0 && index >= previous) index++;
      previous = index;
      left = !left;
      sample(
        base + index,
        pan + (left ? -0.075 : 0.075),
        (running ? 0.98 : 0.82) - Math.random() * 0.1,
        (running ? 1.04 : 0.95) + Math.random() * 0.08
      );
    },
  };
}
