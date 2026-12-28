// Shallow-water height field in grid units. A tap displaces a small column
// and its surrounding rim. The returning jet excites successively weaker
// waves. All sources share this field, including the natural drops.
export function createWaveField(w: number, h: number, { damping = 0.99, edgeLoss = 0.36 } = {}) {
  const pad = 18;
  const stride = w + 2 * pad;
  const rows = h + 2 * pad;
  let current = new Float32Array(stride * rows);
  let previous = new Float32Array(current.length);
  const drag = new Float32Array(current.length);
  for (let y = 2; y < rows - 2; y++) {
    for (let x = 2; x < stride - 2; x++) {
      const edge = Math.min(x, stride - 1 - x, y, rows - 1 - y, pad) / pad;
      drag[y * stride + x] = damping - edgeLoss * (1 - edge) ** 2;
    }
  }
  const pulses: { x: number; y: number; age: number; strength: number }[] = [];
  const pressure: { i: number; weight: number }[] = [];
  let tick = 0;
  let accumulated = 0;
  let still = true;

  // Cache the pressure footprints only when the sources change. Removing
  // one stops the forcing without erasing any waves already in flight.
  function setSources(sources: { x: number; y: number; strength: number }[]) {
    pressure.length = 0;
    for (const { x, y, strength } of sources) {
      for (let row = Math.floor(y) - 7; row <= y + 7; row++) {
        for (let col = Math.floor(x) - 7; col <= x + 7; col++) {
          const r2 = (row - y) ** 2 + (col - x) ** 2;
          pressure.push({ i: (row + pad) * stride + col + pad, weight: strength * Math.exp(-r2 / 8.5) });
        }
      }
    }
    if (pressure.length) still = false;
    else tick = 0;
  }

  function disturb(x: number, y: number, strength: number, radius: number) {
    still = false;
    const range = Math.ceil(2.5 * radius);
    const inv = 1 / (radius * radius);
    for (let j = Math.floor(y) - range; j <= y + range; j++) {
      const dy = (j - y) ** 2;
      for (let i = Math.floor(x) - range; i <= x + range; i++) {
        const d = ((i - x) ** 2 + dy) * inv;
        const offset = strength * (1 - d) * Math.exp(-d);
        const index = (j + pad) * stride + i + pad;
        current[index] += offset;
        previous[index] += offset * 0.65;
      }
    }
  }

  function drop(x: number, y: number, strength: number) {
    pulses.push({ x, y, age: 0, strength });
    disturb(x, y, -strength, 2.65);
  }

  function step() {
    if (pressure.length) {
      // A shared phase keeps interference stable even when sources are
      // added at different times. Pressure is stronger on the downstroke.
      const phase = 2 * Math.PI * (tick % 32) / 32;
      const push = Math.min(1, tick / 36) * (Math.sin(phase) + 0.36 * Math.sin(2 * phase + 0.45));
      for (const { i, weight } of pressure) previous[i] -= push * weight;
      tick++;
    }
    for (let n = pulses.length - 1; n >= 0; n--) {
      const pulse = pulses[n];
      const { x, y, strength } = pulse;
      pulse.age++;
      if (pulse.age === 10) disturb(x, y, 0.8 * strength, 2.55);
      if (pulse.age === 20) disturb(x, y, -0.48 * strength, 2.45);
      if (pulse.age === 31) {
        disturb(x, y, 0.21 * strength, 2.35);
        pulses.splice(n, 1);
      }
    }
    // Gravity restores long waves, surface tension disperses shorter ones.
    // Fuse 0.24 * Laplacian9(h) - 0.03 * Laplacian5²(h) into one stencil.
    // Its largest restoring coefficient is 3.2, below 2*(1+drag) even
    // inside the absorbing border. Never scale these terms by frame time.
    for (let y = 2; y < rows - 2; y++) {
      const end = (y + 1) * stride - 2;
      for (let i = y * stride + 2; i < end; i++) {
        const z = current[i];
        const axial = current[i - 1] + current[i + 1] + current[i - stride] + current[i + stride];
        const diagonal = current[i - stride - 1] + current[i - stride + 1] + current[i + stride - 1] + current[i + stride + 1];
        const outer = current[i - 2] + current[i + 2] + current[i - 2 * stride] + current[i + 2 * stride];
        previous[i] = z + (z - previous[i]) * drag[i] + 0.4 * axial - 0.02 * diagonal - 0.03 * outer - 1.4 * z;
      }
    }
    const swap = previous;
    previous = current;
    current = swap;
  }

  return {
    stride, pad, drop, disturb, setSources,
    get driven() { return pressure.length > 0; },
    advance(dt: number) {
      if (!still) {
        accumulated += dt * 144;
        while (accumulated >= 1) {
          step();
          accumulated--;
        }
      }
      return current;
    },
  };
}
