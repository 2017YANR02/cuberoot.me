import { clamp, type Spot } from './corner-observation';
import { HIDDEN, SEAM, measureFrame, type Observation } from './pixels';
import type { PixelFrame } from './types';

/** The face order in the Skewb model is white, green, red, orange,
 * blue, yellow. Confidence and colour occupy one byte per pixel. A
 * sparse estimate of the white point compensates for warm lighting. */
export function skewbColors(src: PixelFrame) {
  const bins = new Uint32Array(768),
    data = src.data;
  let n = 0;
  for (let i = 0; i < data.length; i += 68) {
    bins[data[i]]++;
    bins[data[i + 1] + 256]++;
    bins[data[i + 2] + 512]++;
    n++;
  }
  const channels = [0, 256, 512].map((k) => {
    let count = 0;
    for (let i = 255; i >= 0; i--) if ((count += bins[k + i]) >= n * 0.007) return i;
    return 0;
  });
  const high = Math.max(...channels),
    gain = channels.map((c) => clamp((high / (c + 0.5)) ** 0.83, 1, 1.42));
  function neutral() {
    // Require a large, concentrated bright neutral mode. Separate channel
    // maxima can come from different brightly coloured objects.
    const ratio = new Uint32Array(3 * 128);
    let hit = 0;
    for (let i = 0; i < data.length; i += 68) {
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2],
        m = Math.max(r, g, b);
      if (m < high * 0.9 || !m || Math.min(r, g, b) < 0.48 * m || Math.abs(2 * g - r - b) > 0.15 * m) continue;
      ratio[Math.round((r / m) * 127)]++;
      ratio[128 + Math.round((g / m) * 127)]++;
      ratio[256 + Math.round((b / m) * 127)]++;
      hit++;
    }
    if (hit < 0.08 * n) return;
    function quantile(k: number, f: number) {
      let sum = 0;
      for (let i = 0; i < 128; i++) if ((sum += ratio[i + k]) >= hit * f) return i / 127;
      return 0;
    }
    const indices = [0, 128, 256];
    if (indices.some((k) => quantile(k, 0.8) - quantile(k, 0.2) > 0.085)) return;
    const white = indices.map((k) => high * quantile(k, 0.5));
    // A large area of fingertips can also have concentrated colour.
    // Trust a correction only if two marginal highlights corroborate
    // this estimate and a single channel is a clear outlier.
    const errors = channels.map((c, i) => Math.abs(c - white[i]) / high).sort((a, b) => a - b);
    if (errors[1] > 0.1 || errors[2] <= 0.12) return;
    const low = [0, 256, 512].map((k) => {
      let sum = 0;
      for (let i = 0; i < 256; i++) if ((sum += bins[k + i]) >= n * 0.007) return Math.min(i, high * 0.15);
      return 0;
    });
    return { low, scale: white.map((c, i) => clamp(high / (c - low[i]), 1, 2.4)) };
  }
  // Subtracting the black point as well as adapting white expands
  // saturation and moves the yellow/green boundary towards 90 degrees.
  const corrected = neutral();
  const warm = clamp((gain[2] - 1) * 4, 0, 1);
  // Warm light shifts yellow towards orange. Dim amber reflections
  // on fingertips should not count as a bright yellow sticker.
  const yellowHue = corrected ? 41 : Math.max(41, 45 - 6 * warm);
  function color(r: number, g: number, b: number) {
    // White adaptation can make fingertips look like white plastic.
    let skin: boolean;
    if (corrected) {
      const { scale, low } = corrected;
      r = Math.max(0, (r - low[0]) * scale[0]);
      g = Math.max(0, (g - low[1]) * scale[1]);
      b = Math.max(0, (b - low[2]) * scale[2]);
      skin = r > g * 1.14 && r > b * 1.14;
    } else {
      skin = r > g * 1.105 && r > b * 1.15 && g - b < 28;
      r *= gain[0];
      g *= gain[1];
      b *= gain[2];
    }
    const max = Math.max(r, g, b),
      min = Math.min(r, g, b),
      chroma = max - min;
    if (max < 34 || (max < 68 && chroma < 21)) return 0xff00 | SEAM;
    const saturation = chroma / max;
    if (saturation < 0.22 && max > 100) {
      const weight = clamp((0.235 - saturation) * 7.1, 0, 1) * clamp((max - 96) / 91, 0.12, 1);
      return Math.round(255 * weight * (skin ? 0.15 : 1)) << 8;
    }
    if (saturation < 0.21 || chroma < 26) return HIDDEN;
    const hue =
      max === r
        ? (60 * (g - b)) / chroma
        : max === g
          ? 120 + (60 * (b - r)) / chroma
          : 240 + (60 * (r - g)) / chroma;
    let label = 0,
      weight = 0;
    if (hue < (corrected ? 7 : 13) || hue > 320) {
      label = 2;
      weight = (saturation - (corrected ? 0.55 : 0.42)) * 3.7;
      if (hue > 8) weight *= 0.76;
    } else if (hue < yellowHue) {
      label = 3;
      weight = corrected ? (saturation - 0.63) * 7 : (saturation - (hue > 30 ? 0.62 : 0.74) - 0.1 * warm) * 7;
      if (max < 136) weight *= 0.085;
    } else if (hue < (corrected ? 92 : 73 - 9 * warm)) {
      label = 5;
      weight = (saturation - 0.28) * 4.2;
      if (hue < 47 || hue > (corrected ? 85 : 66)) weight *= 0.7;
      weight *= corrected ? clamp((max - 108) / 66, 0, 1) : clamp((max - 120) / 54, 0, 1);
    } else if (hue < 167) {
      label = 1;
      weight = (saturation - 0.21) * 4.4;
      if (hue < 73) weight *= 0.77;
    } else if (hue < 265) {
      label = 4;
      weight = (saturation - 0.31) * 4.2;
      if (hue > 245 || hue < 175) weight *= 0.69;
    }
    if (weight < 0.12) return HIDDEN;
    return (Math.round(255 * Math.min(1, weight) * Math.min(1, chroma / 60)) << 8) | label;
  }
  return measureFrame(src, 320, color);
}

// A large coloured mat can be mistaken for another face. Test whether
// each pixel keeps both its colour and brightness, so a moving sticker
// of the same hue remains visible. A single row of counters is enough.
function maskBackground(frames: Observation[], backdrop: number) {
  const width = frames[0].width;
  const count = new Uint8Array(width);
  const luminance = new Uint16Array(width);
  const n = Math.min(frames.length, 36);
  const samples = Array.from({ length: n }, (_, i) => frames[Math.floor(((i + 0.5) * frames.length) / n)]);
  for (let offset = 0; offset < frames[0].ink.length; offset += width) {
    count.fill(0);
    luminance.fill(0);
    for (const { ink, light } of samples) {
      for (let x = 0; x < width; x++) {
        const i = offset + x,
          v = ink[i],
          color = v & 15;
        if (color !== backdrop || v < 64) continue;
        count[x]++;
        luminance[x] += light[i];
      }
    }
    for (const { ink, light } of frames) {
      for (let x = 0; x < width; x++) {
        const i = offset + x,
          color = ink[i] & 15;
        if (color !== backdrop) continue;
        const hits = count[x];
        if (hits >= 0.5 * n && Math.abs(light[i] * hits - luminance[x]) <= 32 * hits) ink[i] = HIDDEN;
      }
    }
  }
}

/** Estimate the moving cube throughout a clip. Fixed objects (another
 * puzzle on the mat, a logo on a shirt) have temporally persistent hues. */
export function skewbSpots(frames: Observation[]) {
  const { width: W, height: H } = frames[0];
  const skip = Math.max(1, Math.round(Math.max(W, H) / 112));
  const w = Math.floor(W / skip),
    h = Math.floor(H / skip),
    stride = w + 1,
    n = (w + 1) * (h + 1);
  const m = w * h;
  const staticCount = new Uint16Array(m * 6);
  const pixel = Uint32Array.from(
    { length: m },
    (_, i) => (Math.floor(i / w) * skip + (skip >> 1)) * W + (i % w) * skip + (skip >> 1),
  );
  function countPersistent() {
    for (const { ink } of frames)
      for (let i = 0; i < m; i++) {
        const v = ink[pixel[i]],
          id = v & 15;
        if (id < 6 && v >= 80) staticCount[i + id * m]++;
      }
  }
  countPersistent();
  // Repeated saturated colour over a fifth of the frame suggests a
  // coloured backdrop. Mask only that hue. Discarding all recurring
  // colours would erase the evidence for real undo pairs on the puzzle.
  for (let color = 1; color < 6; color++) {
    let area = 0;
    for (let i = 0; i < m; i++) if (2 * staticCount[i + color * m] >= frames.length) area++;
    if (area < m * 0.2) continue;
    maskBackground(frames, color);
    staticCount.fill(0);
    countPersistent();
    break;
  }
  const integral = new Float32Array(n * 6),
    row = new Float32Array(6);
  const prior = new Float32Array(m * 6);
  for (let i = 0; i < prior.length; i++)
    prior[i] = 1 - 0.87 * clamp((staticCount[i] / frames.length - 0.12) * 2.3, 0, 1);
  const palette = [0.52, 1, 1, 0.83, 0.95, 1];
  function propose({ ink }: Observation) {
    const sums = new Float32Array(6);
    for (let y = 0, i = 0; y < h; y++) {
      row.fill(0);
      for (let x = 0; x < w; x++, i++) {
        const v = ink[pixel[i]],
          id = v & 15;
        if (id < 6) row[id] += ((v >>> 4) / 15) * prior[i + id * m];
        const index = (y + 1) * stride + x + 1;
        for (let k = 0, p = index; k < 6; k++, p += n) integral[p] = integral[p - stride] + row[k];
      }
    }
    for (let k = 0; k < 6; k++) {
      const density = integral[(k + 1) * n - 1] / m;
      sums[k] = palette[k] * clamp(0.064 / density, 0.22, 1);
    }
    const peak: Spot[] = [];
    const narrow = Math.min(w, h);
    for (let d = Math.max(7, narrow / 12); d <= narrow * 1.05; d *= 1.23) {
      const side = Math.max(8, Math.round(d / 2) * 2),
        radius = side / 2,
        outer = Math.round(radius * 1.55);
      const area = side * side,
        step = Math.max(2, Math.round(side / 5.5));
      const scale = (side / narrow) ** 0.33;
      for (let y = Math.floor(0.7 * radius); y < h - 0.7 * radius; y += step) {
        const y0 = Math.max(0, y - radius) * stride,
          y1 = Math.min(h, y + radius) * stride;
        const ay = Math.max(0, y - outer) * stride,
          by = Math.min(h, y + outer) * stride;
        for (let x = Math.floor(0.7 * radius); x < w - 0.7 * radius; x += step) {
          const x0 = Math.max(0, x - radius),
            x1 = Math.min(w, x + radius);
          const ax = Math.max(0, x - outer),
            bx = Math.min(w, x + outer);
          let total = 0,
            diverse = 0,
            border = 0,
            paint = 0;
          for (let k = 0, p = 0; k < 6; k++, p += n) {
            const inside =
              integral[p + y1 + x1] - integral[p + y1 + x0] - integral[p + y0 + x1] + integral[p + y0 + x0];
            const outside =
              integral[p + by + bx] -
              integral[p + by + ax] -
              integral[p + ay + bx] +
              integral[p + ay + ax] -
              inside;
            const v = (sums[k] * Math.max(0, inside)) / area;
            total += v;
            diverse += Math.sqrt(v);
            if (k) paint += v;
            border += (sums[k] * outside) / area;
          }
          if (paint < 0.055) continue;
          const dc = ((x - w / 2) ** 2 + (y - h / 2) ** 2) / (narrow * narrow);
          const score =
            (0.6 * total + 0.4 * diverse) *
            scale *
            clamp(1.08 - 0.27 * border, 0.65, 1) *
            (1 - 0.65 * Math.min(0.62, dc));
          if (score > 0.045) peak.push({ x: x * skip, y: y * skip, size: side * skip, score });
        }
      }
    }
    peak.sort((a, b) => b.score - a.score);
    const spots: Spot[] = [];
    for (const p of peak) {
      if (spots.some((q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) + Math.abs(p.size - q.size) < 0.36 * p.size))
        continue;
      spots.push(p);
      if (spots.length === 20) break;
    }
    if (!spots.length) spots.push({ x: W / 2, y: H / 2, size: Math.min(W, H) / 3, score: 0 });
    return spots;
  }
  const raw = frames.map(propose);
  const sizes = raw.map((a) => a[0].size).sort((a, b) => a - b);
  const side = sizes[Math.floor(sizes.length * 0.65)];
  const small = side < 44;
  type Step = { p: Spot; score: number; prev?: Step };
  let best: Step[] = [];
  for (const [j, spots] of raw.entries()) {
    const fresh: Step[] = [];
    for (const p of spots) {
      const s = Math.log(p.size / side);
      const score = p.score - 0.16 * s * s;
      if (!j) {
        fresh.push({ p, score });
        continue;
      }
      let total = -Infinity,
        prev: Step | undefined;
      for (const a of best) {
        const q = a.p;
        const d = Math.hypot(q.x - p.x, q.y - p.y) / side;
        const ds = Math.log(p.size / q.size);
        const val = a.score + score - Math.min(1.27, 0.42 * d * d + 0.11 * d) - 0.1 * ds * ds;
        if (val > total) {
          total = val;
          prev = a;
        }
      }
      fresh.push({ p, score: total, prev });
    }
    for (const a of best.slice(0, 3)) fresh.push({ p: { ...a.p, score: 0 }, score: a.score + 0.078, prev: a });
    best = fresh.sort((a, b) => b.score - a.score);
  }
  const spots: Spot[] = [];
  for (let r: Step | undefined = best[0]; r; r = r.prev) spots.push(r.p);
  spots.reverse();
  // On small targets a single centre often wins the salience score.
  // Bound the correction both by observed windows and by projection.
  const estimate = small ? Math.min(side * 1.35, sizes[Math.floor(sizes.length * 0.9)]) : side;
  return { side: estimate, spots, small };
}

/** Track colour displacement plus changes in brightness. Static holds
 * need occasional observations, fast sweeps need every frame. */
export function skewbMotion(frames: Observation[], spots: Spot[], side: number) {
  const { width: w, height: h } = frames[0],
    stride = Math.max(1, Math.round(side / 64));
  const movement: number[] = [0];
  for (let j = 1; j < frames.length; j++) {
    const a = frames[j - 1],
      b = frames[j];
    const cx = 0.5 * (spots[j].x + spots[j - 1].x),
      cy = 0.5 * (spots[j].y + spots[j - 1].y);
    const r = 0.67 * side;
    const x0 = Math.max(0, Math.round(cx - r)),
      x1 = Math.min(w, Math.round(cx + r));
    const y0 = Math.max(0, Math.round(cy - r)),
      y1 = Math.min(h, Math.round(cy + r));
    let mass = 0,
      change = 0;
    for (let y = y0; y < y1; y += stride)
      for (let x = x0; x < x1; x += stride) {
        const i = x + y * w,
          v = a.ink[i],
          q = b.ink[i];
        const av = v & 15,
          bv = q & 15;
        if (av >= 6 && bv >= 6) continue;
        const reliability = Math.max(av < 6 ? v >>> 4 : 0, bv < 6 ? q >>> 4 : 0) / 15;
        const color = av === bv ? 0 : av >= 6 || bv >= 6 ? 0.49 : 1;
        const luma = Math.min(0.7, Math.max(0, Math.abs(a.light[i] - b.light[i]) - 5) / 100);
        mass += reliability;
        change += (0.6 * color + 0.4 * luma) * reliability;
      }
    movement.push(change / Math.max((side / stride) ** 2 * 0.15, mass));
  }
  return movement;
}
export function activeFrames(movements: number[], times: number[], small = false) {
  const n = times.length;
  const selected: number[] = [];
  let activity = 0;
  for (let j = 0; j < n; j++) {
    const last = selected.at(-1) ?? 0;
    const elapsed = times[j] - times[last];
    activity += movements[j];
    const stable = movements[j] < 0.032;
    if (
      j === 0 ||
      j === n - 1 ||
      elapsed > 0.19 ||
      activity >= (small ? 0.125 : 0.175) ||
      (!stable && elapsed > 0.082)
    ) {
      selected.push(j);
      activity = 0;
    }
  }
  return selected;
}
