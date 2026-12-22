// A short impact followed by the rising resonance of a trapped bubble.
// Reuse one mono sample. Each drop only needs a source and a pan position.
function raindrop(ctx: AudioContext) {
  const rate = ctx.sampleRate;
  const sample = ctx.createBuffer(1, Math.ceil(rate * 0.2), rate);
  const data = sample.getChannelData(0);
  let phase = 0;
  let splash = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate;
    const age = Math.max(0, t - 0.006);
    phase += (2 * Math.PI / rate) * (1590 - 820 * Math.exp(-age * 66));
    const bubble = Math.sin(phase) + 0.14 * Math.sin(2.05 * phase) * Math.exp(-age * 95);
    splash += 0.38 * (Math.random() * 2 - 1 - splash);
    const impact = 0.48 * Math.sin(2 * Math.PI * 485 * t) + 0.45 * splash;
    data[i] = 0.09 * (
      impact * (1 - Math.exp(-t * 1600)) * Math.exp(-t * 182)
      + bubble * (1 - Math.exp(-age * 630)) * Math.exp(-age * 42)
    );
  }
  return sample;
}

export function createDropSound() {
  let ctx: AudioContext | undefined;
  let sample: AudioBuffer | undefined;
  let timer: number | undefined;
  let last = -Infinity;

  function close() {
    window.clearTimeout(timer);
    void ctx?.close().catch(() => {});
    ctx = sample = undefined;
  }

  return {
    close,
    dispose() {
      // A card can unmount the landing page before the 200 ms sample finishes.
      if (!ctx) return;
      window.clearTimeout(timer);
      const remaining = 300 - (performance.now() - last);
      if (remaining > 0) timer = window.setTimeout(close, remaining);
      else close();
    },
    play(x: number, y: number) {
      const now = performance.now();
      if (now - last < 70 || typeof AudioContext === 'undefined') return;
      last = now;
      try {
        ctx ??= new AudioContext({ latencyHint: 'interactive' });
        if (ctx.state !== 'running') void ctx.resume().catch(() => {});
        sample ??= raindrop(ctx);
        const source = ctx.createBufferSource();
        source.buffer = sample;
        source.playbackRate.value = 1.12 - 0.26 * y + 0.06 * (Math.random() - 0.5);
        if (ctx.createStereoPanner) {
          const pan = ctx.createStereoPanner();
          pan.pan.value = (x - 0.5) * 1.3;
          source.connect(pan).connect(ctx.destination);
        } else source.connect(ctx.destination);
        source.start();
        window.clearTimeout(timer);
        timer = window.setTimeout(close, 3000);
      } catch {
        // Audio can be unavailable in embedded browsers. Keep the water responsive.
        close();
      }
    },
  };
}
