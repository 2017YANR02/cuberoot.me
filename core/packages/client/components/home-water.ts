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

export function createWater(ctx: CanvasRenderingContext2D, width: number, height: number, dark: boolean) {
  // Square cells keep the wave speed isotropic. A padded, damped band absorbs
  // waves beyond the visible area, including drops at the very edge.
  const cell = Math.max(2.5, width / 460, height / 320, Math.min(width, height) / 225);
  const w = Math.max(1, Math.round(width / cell));
  const h = Math.max(1, Math.round(height / cell));
  ctx.canvas.width = w;
  ctx.canvas.height = h;
  const pad = 12;
  const stride = w + 2 * pad;
  const rows = h + 2 * pad;
  let current = new Float32Array(stride * rows);
  let previous = current.slice();
  const drag = new Float32Array(current.length);
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < stride - 1; x++) {
      const edge = Math.min(x, stride - 1 - x, y, rows - 1 - y, pad) / pad;
      drag[y * stride + x] = 0.982 - 0.38 * (1 - edge) ** 2;
    }
  }
  const frame = ctx.createImageData(w, h);
  const { primary, secondary, exposure, modeA, modeB, light } = paintPool(frame, width / height, dark);
  const pool = frame.data.slice();
  const pulses: { x: number; y: number; age: number }[] = [];
  let accumulated = 0;
  let time = 0;
  let nextDrop = 0.65;
  let dropIndex = 0;

  function disturb(x: number, y: number, strength: number, radius: number) {
    const range = Math.ceil(2.5 * radius);
    for (let j = Math.floor(y) - range; j <= y + range; j++) {
      for (let i = Math.floor(x) - range; i <= x + range; i++) {
        const d = ((i - x) ** 2 + (j - y) ** 2) / (radius * radius);
        const offset = strength * (1 - d) * Math.exp(-d);
        const index = j * stride + i;
        current[index] += offset;
        previous[index] += offset * 0.72;
      }
    }
  }

  function step() {
    for (let n = pulses.length - 1; n >= 0; n--) {
      const pulse = pulses[n];
      pulse.age++;
      if (pulse.age === 9) disturb(pulse.x, pulse.y, -1.6, 3.5);
      if (pulse.age === 18) {
        disturb(pulse.x, pulse.y, 0.78, 3.5);
        pulses.splice(n, 1);
      }
    }
    // Linear, signed wave equation. Sum heights before lighting, so opposite
    // phases cancel and crossing ripples leave one another intact.
    for (let y = 1; y < rows - 1; y++) {
      const end = (y + 1) * stride - 1;
      for (let i = y * stride + 1; i < end; i++) {
        const z = current[i];
        const axial = current[i - 1] + current[i + 1] + current[i - stride] + current[i + stride];
        const diagonal = current[i - stride - 1] + current[i - stride + 1] + current[i + stride - 1] + current[i + stride + 1];
        const laplacian = (4 * axial + diagonal - 20 * z) / 6;
        previous[i] = z + (z - previous[i]) * drag[i] + 0.42 * laplacian;
      }
    }
    [current, previous] = [previous, current];
  }

  function shade() {
    const data = frame.data;
    // Standing modes change direction independently. There is no translation
    // by time or cursor position, even when the whole surface is active.
    const a = Math.sin(time * 1.08) * 0.34;
    const b = Math.sin(time * 0.83 + 1.8) * 0.32;
    const c = Math.sin(time * 1.37 + 2.7) * 0.42;
    const d = Math.sin(time * 1.56) * 0.36;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y + pad) * stride + x + pad;
        const dx = current[i + 1] - current[i - 1];
        const dy = current[i + stride] - current[i - stride];
        const curve = 4 * current[i] - current[i - 1] - current[i + 1] - current[i - stride] - current[i + stride];
        const shine = -0.62 * dx - 0.8 * dy + 0.66 * curve;
        const glint = Math.min(1, Math.max(0, 3 * shine));
        const u = Math.max(0, Math.min(w - 1, Math.round(x - dx * 7)));
        const v = Math.max(0, Math.min(h - 1, Math.round(y - dy * 7)));
        const at = v * w + u;
        const rays = exposure[at] * (
          0.72 * intensity(primary[at] + modeA[at] * a + modeB[at] * b)
          + 0.28 * intensity(secondary[at] + modeB[at] * c + modeA[at] * d)
        );
        const from = at * 4;
        const to = (y * w + x) * 4;
        data[to] = pool[from] + (light[0] - pool[from]) * rays + (dark ? 51 : 115) * shine + 32 * glint;
        data[to + 1] = pool[from + 1] + (light[1] - pool[from + 1]) * rays + (dark ? 108 : 82) * shine + (dark ? 64 : 23) * glint;
        data[to + 2] = pool[from + 2] + (light[2] - pool[from + 2]) * rays + (dark ? 148 : 49) * shine + (dark ? 75 : 18) * glint;
      }
    }
  }

  return {
    input(x: number, y: number, tap: boolean, distance: number) {
      const u = pad + x * w / width;
      const v = pad + y * h / height;
      if (tap) pulses.push({ x: u, y: v, age: 0 });
      disturb(u, v, tap ? 2.7 : 0.46 * Math.min(1, distance / (cell * 2)), tap ? 3.5 : 2.8);
    },
    draw(dt: number, idle: number) {
      time += dt;
      // Start small waves in the open margins. Feed the same signed surface
      // as clicks, so an incoming wake can interact with an ambient ripple.
      if (time >= nextDrop && idle > 0.8) {
        const side = 0.055 + 0.07 * ((dropIndex * 0.618) % 1);
        const x = dropIndex % 2 ? side : 1 - side;
        const y = 0.18 + 0.52 * ((dropIndex * 0.382 + 0.32) % 1);
        disturb(pad + x * w, pad + y * h, 1.45, 3.8);
        dropIndex++;
        nextDrop = time + 1.95 + 0.48 * Math.sin(dropIndex * 2.4);
      }
      accumulated += dt * 110;
      while (accumulated >= 1) {
        step();
        accumulated--;
      }
      shade();
      ctx.putImageData(frame, 0, 0);
    },
  };
}
