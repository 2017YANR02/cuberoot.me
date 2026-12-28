// Both streams use 10 ms bins relative to the same movie-time start.
// No pixels or raw audio need to survive a decoder callback.
export const ticks = 100;
export const sampleWidth = 128;
export const sampleHeight = 72;

export function turnMotion() {
  const prev = new Uint8ClampedArray(sampleWidth * sampleHeight * 4);
  let fresh = true;
  return (rgba: Uint8ClampedArray) => {
    let changed = 0, motion = 0;
    for (let y = 0, i = 0; y < sampleHeight; y++) {
      for (let x = 0; x < sampleWidth; x++, i += 4) {
        const r = rgba[i] - prev[i], g = rgba[i + 1] - prev[i + 1], b = rgba[i + 2] - prev[i + 2];
        if (Math.abs(r + 2 * g + b) > 112) changed++;
        // Moving sticker boundaries have large chroma differences. Exposure
        // shifts and much of the hand/background motion cancel in R-G, B-G.
        const color = Math.max(0, Math.abs(r - g) + Math.abs(b - g) - 40);
        const center = x >= 22 && x < 106 && y >= 12 && y < 64;
        motion += (center ? 1 : .2) * Math.min(color, 300);
      }
    }
    prev.set(rgba);
    const cut = fresh || changed > sampleWidth * sampleHeight * .32;
    fresh = false;
    return cut ? 0 : motion / (sampleWidth * sampleHeight);
  };
}

// High-pass energy accentuates the short clicks of a layer settling. Retain
// filter history across adjacent AAC packets, never across gaps or edits.
export function turnAudio(length: number) {
  const energy = new Float64Array(length);
  const counts = new Uint32Array(length);
  let previous = 0, delta = 0, next = -Infinity;
  return {
    add(samples: Float32Array, hz: number, offset: number) {
      const continuous = Math.abs(offset - next) <= 1.5 / hz;
      for (let i = 0; i < samples.length; i++) {
        const d = samples[i] - previous, high = d - delta;
        previous = samples[i];
        delta = d;
        const k = Math.floor((offset + i / hz) * ticks);
        if ((!continuous && i < 2) || k < 0 || k >= length) continue;
        energy[k] += high * high;
        counts[k]++;
      }
      next = offset + samples.length / hz;
    },
    levels: () => energy.map((v, i) => 10 * Math.log10(1e-12 + v / Math.max(1, counts[i]))),
  };
}
