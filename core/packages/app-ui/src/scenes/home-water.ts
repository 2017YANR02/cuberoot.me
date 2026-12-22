import type { SceneContext } from './home-scene-renderer';

// The colour map stays anchored. Two independent sets of caustics flex
// locally, then the simulated surface refracts the light above them.
function caustic(x: number, y: number) {
  const u = x + 0.32 * Math.sin(1.27 * y - 0.7);
  const v = y + 0.32 * Math.cos(1.58 * x + 1);
  x = u + 0.31 * Math.sin(1.52 * v + 1.28 * u + 0.63);
  y = v + 0.31 * Math.sin(1.32 * u - 1.7 * v + 0.49);
  return 0.84 * Math.cos(x + 0.48) + 0.78 * Math.cos(1.25 * y - 0.62) + 0.54 * Math.cos(x * 0.86 + y * 1.44 + 0.86);
}

// Precompute the narrow core and soft halo of a ray once per module.
const ray = Float32Array.from({ length: 768 }, (_, i) => {
  const z = i / 256;
  return 0.86 * Math.exp(-5.15 * z * z) + 0.24 * Math.exp(-1.21 * z * z);
});

function intensity(z: number) {
  return ray[Math.min(ray.length - 1, Math.round(Math.abs(z) * 256))];
}

function spot(x: number, y: number) {
  return Math.exp(-x * x - y * y);
}

function paintPool(image: ImageData, aspect: number, dark: boolean) {
  const { width, height, data } = image;
  const base = dark ? [5, 16, 28] : [247, 254, 251];
  const mint = dark ? [6, 110, 106] : [109, 226, 216];
  const blue = dark ? [3, 49, 117] : [90, 180, 241];
  const sun = dark ? [59, 147, 153] : [255, 254, 220];
  const light = dark ? [63, 202, 215] : [255, 255, 255];
  const primary = new Float32Array(width * height);
  const secondary = new Float32Array(width * height);
  const exposure = new Float32Array(width * height);
  const modeA = new Float32Array(width * height);
  const modeB = new Float32Array(width * height);
  for (let row = 0; row < height; row++) {
    const y = (row / height - 0.5) * Math.max(1, 1 / aspect);
    for (let col = 0; col < width; col++) {
      const x = (col / width - 0.5) * Math.max(1, aspect);
      const u = x * 0.978 - y * 0.208;
      const v = x * 0.208 + y * 0.978;
      const a = u + 0.027 * Math.sin(3 * v + 0.7);
      const b = v + 0.042 * Math.cos(4 * u + 0.53);
      const depth = Math.min(1, Math.max(0, 0.42 - 0.36 * b + 0.36 * a + 0.224 * Math.sin(3.6 * a + 1.87 * b + 0.51)));
      const tint = Math.min(1, Math.max(0, depth + 0.19 * Math.cos(5 * a + 3 * b - 0.28)));
      const sea = dark ? 0.73 * tint : 0.28 + 0.46 * tint;
      const sky = 0.76 * spot((a - 0.38) / 0.48, (b + 0.21) / 0.47);
      const gold = (dark ? 0.8 : 0.62) * spot((a + 0.32) / 0.38, (b + 0.32) / 0.28);
      const pixel = row * width + col;
      primary[pixel] = caustic(a * 14 + 1, b * 14 + 2);
      secondary[pixel] = caustic(14.5 * a + 12.2 * b + 8, -12.2 * a + 14.5 * b + 9);
      exposure[pixel] = (dark ? 0.16 + 0.34 * depth : 0.37 + 0.15 * depth) + 0.1 * gold;
      modeA[pixel] = Math.sin(11 * a + 7 * b + secondary[pixel]);
      modeB[pixel] = Math.cos(9 * b - 8 * a + primary[pixel]);
      const i = pixel * 4;
      for (let c = 0; c < 3; c++) {
        let value = base[c] + (mint[c] - base[c]) * sea;
        value += (blue[c] - value) * sky;
        value += (sun[c] - value) * gold;
        data[i + c] = value;
      }
      // Let the site's paper colour show through towards the bottom.
      const fade = Math.max(0, (row / height - 0.54) / 0.58);
      data[i + 3] = 248 - 190 * fade * fade * (3 - 2 * fade);
    }
  }
  return { primary, secondary, exposure, modeA, modeB, light };
}

export type Pool = ReturnType<typeof paintPool>;

// A small response texture shared by the GPU, 2D fallback and thumbnail.
// Horizontal axis = slope towards the light, vertical = surface curvature.
// Blue refracts more than red, reaching focus at a slightly flatter crest.
// Keep dispersion almost neutral except at strongly focused crests.
let cachedLight: { dark: boolean; values: Float32Array } | undefined;
function waterLight(dark: boolean) {
  if (cachedLight?.dark === dark) return cachedLight.values;
  const values = new Float32Array(256 * 256 * 4);
  const focus = (x: number) => 1 / (1 + x * x);
  for (let y = 0; y < 256; y++) {
    const curve = (y - 128) / 160;
    const band = (curve - 0.18) * 24;
    const energy = Math.min(1, Math.max(0, curve * 6));
    const caustic = energy * focus((curve - 0.13) * 16);
    const prism = Math.max(0, Math.min(1, (curve - 0.11) * 12));
    const red = prism * (focus(band - 0.5) - focus(band));
    const blue = prism * (focus(band + 0.55) - focus(band));
    for (let x = 0; x < 256; x++) {
      const slope = (x - 128) / 160;
      const shift = 1.08 * slope + 1.6 * curve;
      const shine = shift / (1 + 0.64 * Math.abs(shift));
      const glint = Math.min(1, Math.max(0, 2.15 * shine));
      const specular = Math.exp(-100 * (slope - 0.32) ** 2) * Math.max(0, slope) * 1.35;
      const i = (256 * y + x) * 4;
      const beam = (dark ? 64 : 26) * caustic + 82 * specular;
      values[i] = ((dark ? 52 : 130) * shine + 32 * glint + beam + 50 * red) / 255;
      values[i + 1] = ((dark ? 103 : 96) * shine + (dark ? 62 : 23) * glint + beam) / 255;
      values[i + 2] = ((dark ? 135 : 60) * shine + (dark ? 69 : 18) * glint + beam + 46 * blue) / 255;
    }
  }
  cachedLight = { dark, values };
  return values;
}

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

/** Viewport fractions keep the source and its hit area together on resize. */
export type WaterSource = { u: number; v: number };

export function createWater(ctx: SceneContext, width: number, height: number, dark: boolean) {
  // Square cells keep the wave speed isotropic. A padded, damped band absorbs
  // waves beyond the visible area, including drops at the very edge.
  const cell = Math.max(2.5, width / 460, height / 320, Math.min(width, height) / 225);
  const w = Math.max(1, Math.round(width / cell));
  const h = Math.max(1, Math.round(height / cell));
  if ('putImageData' in ctx) {
    ctx.canvas.width = w;
    ctx.canvas.height = h;
  }
  const waves = createWaveField(w, h);
  const { stride, pad } = waves;
  const frame = new ImageData(w, h);
  const fields = paintPool(frame, width / height, dark);
  const { primary, secondary, exposure, modeA, modeB, light } = fields;
  const optics = waterLight(dark);
  const gpu = 'water' in ctx ? ctx.water(fields, frame, optics, pad) : null;
  const pool = gpu ? frame.data : frame.data.slice();
  let time = 0;
  let nextDrop = 0.65;
  let dropIndex = 0;

  function shade(current: Float32Array) {
    const data = frame.data;
    // Standing modes change direction independently. There is no translation
    // by time or cursor position, even when the whole surface is active.
    const a = Math.sin(time * 1.08) * 0.34;
    const b = Math.sin(time * 0.83 + 1.8) * 0.32;
    const c = Math.sin(time * 1.37 + 2.7) * 0.42;
    const d = Math.sin(time * 1.56) * 0.36;
    if (gpu) return gpu(current, a, b, c, d);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y + pad) * stride + x + pad;
        const dx = current[i + 1] - current[i - 1];
        const dy = current[i + stride] - current[i - stride];
        const curve = 4 * current[i] - current[i - 1] - current[i + 1] - current[i - stride] - current[i + stride];
        // Shade the combined surface only once. At a node the signed
        // slopes cancel. At an antinode curvature still focuses the light.
        const slope = -0.62 * dx - 0.8 * dy;
        const sx = Math.max(0, Math.min(255, Math.round(128 + 160 * slope)));
        const sy = Math.max(0, Math.min(255, Math.round(128 + 160 * curve)));
        const lens = 4 * (sy * 256 + sx);
        const u = Math.max(0, Math.min(w - 1, Math.round(x - dx * 10)));
        const v = Math.max(0, Math.min(h - 1, Math.round(y - dy * 10)));
        const at = v * w + u;
        const rays = exposure[at] * (
          0.72 * intensity(primary[at] + modeA[at] * a + modeB[at] * b)
          + 0.28 * intensity(secondary[at] + modeB[at] * c + modeA[at] * d)
        );
        const from = at * 4;
        const to = (y * w + x) * 4;
        data[to] = pool[from] + (light[0] - pool[from]) * rays + 255 * optics[lens];
        data[to + 1] = pool[from + 1] + (light[1] - pool[from + 1]) * rays + 255 * optics[lens + 1];
        data[to + 2] = pool[from + 2] + (light[2] - pool[from + 2]) * rays + 255 * optics[lens + 2];
      }
    }
  }

  return {
    get driven() { return waves.driven; },
    setSources(sources: WaterSource[]) {
      waves.setSources(sources.map(({ u, v }) => ({ x: u * w, y: v * h, strength: 0.072 })));
      // Give the last ripples time to disperse before ambient rain resumes.
      nextDrop = time + 2;
    },
    input(x: number, y: number, tap: boolean, distance: number) {
      const u = x * w / width;
      const v = y * h / height;
      if (tap) waves.drop(u, v, 2.45);
      else waves.disturb(u, v, 0.4 * Math.min(1, distance / (cell * 2)), 2.55);
    },
    draw(dt: number, idle: number) {
      time += dt;
      // Start small waves in the open margins. Feed the same signed surface
      // as clicks, so an incoming wake can interact with an ambient ripple.
      if (!waves.driven && time >= nextDrop && idle > 0.8) {
        const side = 0.055 + 0.07 * ((dropIndex * 0.618) % 1);
        const x = dropIndex % 2 ? side : 1 - side;
        const y = 0.18 + 0.52 * ((dropIndex * 0.382 + 0.32) % 1);
        waves.drop(x * w, y * h, 0.92);
        // Occasional paired drops make interference visible even at rest.
        if (dropIndex % 3 === 0) waves.drop((x < 0.5 ? x + 0.16 : x - 0.16) * w, (y + 0.1) * h, 0.82);
        dropIndex++;
        nextDrop = time + 1.95 + 0.48 * Math.sin(dropIndex * 2.4);
      }
      shade(waves.advance(dt));
      if ('putImageData' in ctx) ctx.putImageData(frame, 0, 0);
    },
  };
}
