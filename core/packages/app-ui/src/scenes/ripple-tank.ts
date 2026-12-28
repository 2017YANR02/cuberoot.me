import { createWaveField } from './wave-field';
import type { WaterSource } from './home-water';

// Observe the same water from a low camera, with a diffuse white screen
// under the tank. Grid units are independent of the viewport and device DPR.
export function createRippleTank(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, width: number, height: number) {
  const aspect = width / height;
  const w = Math.max(154, Math.min(432, Math.round(228 * aspect ** 0.56)));
  const h = Math.max(1, Math.min(320, Math.round(w * 1.65 / aspect)));
  const distance = 0.54;
  const screenX = (u: number, v: number) => w * (0.5 + (u - 0.5) / (1 + distance * v));
  const screenY = (v: number) => h * (1 + distance) * v / (1 + distance * v);

  // Keep the original pair running when the user adds or removes sources.
  const x0 = screenX(0.475, 0.139);
  const y0 = screenY(0.139);
  const half = Math.min(29, w * 0.18);
  const waves = createWaveField(w, h, {
    damping: 0.9976, edgeLoss: 0.096, // Weak returns from the tank walls.
  });
  const dippers = [
    { x: x0 - half, y: y0 - 0.9, strength: 0.035 },
    { x: x0 + half, y: y0 + 0.9, strength: 0.035 * 0.93 },
  ];
  function setSources(sources: WaterSource[]) {
    waves.setSources([...dippers, ...sources.map(({ u, v }) => ({
      x: screenX(u, v), y: screenY(v), strength: 0.035,
    }))]);
  }
  setSources([]);
  const { stride, pad } = waves;

  // Precompute the intersection of each camera ray with the receiving
  // plane. The same inverse perspective locates a tap in the wave field.
  const scale = Math.min(1, 640 / width, 480 / height);
  const cols = Math.max(1, Math.round(width * scale));
  const rows = Math.max(1, Math.round(height * scale));
  ctx.canvas.width = cols;
  ctx.canvas.height = rows;
  const image = new ImageData(cols, rows);
  const size = rows * cols;
  const index = new Int32Array(size);
  const fx = new Float32Array(size);
  const fy = new Float32Array(size);
  const base = new Float32Array(size);
  const gain = new Float32Array(size);
  const light = new Float32Array(stride * (h + 2 * pad));
  for (let row = 0, p = 0; row < rows; row++) {
    const v = (row + 0.5) / rows;
    const y = screenY(v);
    for (let col = 0; col < cols; col++, p++) {
      const u = (col + 0.5) / cols;
      const x = screenX(u, v);
      index[p] = (Math.floor(y) + pad) * stride + Math.floor(x) + pad;
      fx[p] = x % 1;
      fy[p] = y % 1;
      // The reflection of a broad lamp feathers out toward the edges.
      const r2 = ((u - 0.46) * Math.min(1.55, aspect)) ** 2 + (v - 0.48) ** 2;
      const reflection = Math.exp(-10 * r2);
      base[p] = 194 - 6 * r2 - 44 * (1 - v) ** 8 + 7 * reflection;
      gain[p] = 0.30 + 1.35 * reflection;
      image.data[p * 4 + 3] = 255;
    }
  }

  function shade(z: Float32Array) {
    // Small-slope Snell refraction. The change in beam area is the
    // determinant of I + depth * (1 - 1/n) * Hessian(surface height).
    const k = 32 * (1 - 1 / 1.333);
    for (let row = 0; row <= h; row++) {
      const start = (row + pad) * stride + pad;
      for (let i = start; i <= start + w; i++) {
        const xx = z[i + 1] + z[i - 1] - 2 * z[i];
        const yy = z[i + stride] + z[i - stride] - 2 * z[i];
        const xy = 0.25 * (z[i + stride + 1] - z[i + stride - 1] - z[i - stride + 1] + z[i - stride - 1]);
        const area = (1 + k * xx) * (1 + k * yy) - k * k * xy * xy;
        const focus = 1 / Math.sqrt(area * area + 0.09) - 1 / Math.sqrt(1.09);
        const tilt = (z[i + stride] - z[i - stride]) * 0.5;
        const side = (z[i + 1] - z[i - 1]) * 0.5;
        const delta = 170 * focus - 1370 * tilt + side * (110 - 3900 * tilt);
        light[i] = delta / (1 + 0.007 * Math.abs(delta));
      }
    }
    const data = image.data;
    for (let p = 0; p < size; p++) {
      const i = index[p];
      const a = light[i] + fx[p] * (light[i + 1] - light[i]);
      const b = light[i + stride] + fx[p] * (light[i + stride + 1] - light[i + stride]);
      const value = gain[p] * (a + fy[p] * (b - a));
      const level = base[p] + value * (0.81 + 0.0022 * value);
      data[p * 4] = level;
      data[p * 4 + 1] = level - 0.5;
      data[p * 4 + 2] = level - 4;
    }
    ctx.putImageData(image, 0, 0);
  }

  return {
    setSources,
    input(x: number, y: number) {
      waves.drop(screenX(x / width, y / height), screenY(y / height), 0.78);
    },
    draw(dt: number) {
      shade(waves.advance(dt * 0.72));
    },
  };
}
