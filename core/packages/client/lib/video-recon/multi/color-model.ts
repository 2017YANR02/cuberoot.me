import weights from './color-weights.json';

export const SEAM = 254;
export const OCCLUDED = 255;
export type ColorClassifier = ((r:number, g:number, b:number) => number) & {
  /** Marginal over possible labels. Used on sparse frame samples only. */
  logEvidence?: (r: number, g: number, b: number) => number;
};

/** Fit on Blender takes and labeled RGB patches in scripts/video-recon-data/color-fit.mts.
 * Each component stores its mean, symmetric RGB covariance and population
 * weight. Compile the covariance once, outside the pixel loop. */
function mixture(rows: number[][]) {
  const components = new Float64Array(rows.length * 10);
  rows.forEach(([r,g,b,rr,rg,rb,gg,gb,bb,w], i) => {
    const a = gg*bb - gb*gb, d = rr*bb - rb*rb, f = rr*gg - rg*rg;
    const c = rg*gb - rb*gg, e = rg*rb - rr*gb, h = rb*gb - rg*bb;
    const det = rr*a + rg*h + rb*c;
    if (!(det > 0 && w > 0)) throw new Error('Invalid sticker covariance');
    components.set([r,g,b,a/det,2*h/det,2*c/det,d/det,2*e/det,f/det,w/Math.sqrt(det)], i*10);
  });
  return components;
}

function density(c: Float64Array, r: number, g: number, b: number) {
  let sum = 0;
  for (let i = 0; i < c.length; i += 10) {
    const x = r - c[i], y = g - c[i+1], z = b - c[i+2];
    const d = x*(x*c[i+3] + y*c[i+4] + z*c[i+5]) + y*(y*c[i+6] + z*c[i+7]) + z*z*c[i+8];
    if (d < 32) sum += c[i+9] * Math.exp(-.5*d);
  }
  return sum;
}

/** Returns (confidenceByte << 8) | paletteIndex. Indices 254 and 255
 * mean dark seam, and hand/background respectively. Confidence refers
 * to local color evidence, not the probability of a correct move. */
export function createColorModel(
  palette: readonly string[],
  bank: Readonly<Record<string, number[][]>> = weights,
): ColorClassifier {
  const labels = palette.map(value => value.replace(/^#/, '').toLowerCase());
  // The downstream observation packs 14 colors and two sentinels in four bits.
  if (!labels.length || labels.length > 14 || new Set(labels).size !== labels.length ||
      labels.some(label => !/^[0-9a-f]{6}$/.test(label) || !bank[label])) {
    throw new RangeError('No trained sticker model for this palette');
  }
  const colors = labels.map(label => mixture(bank[label]));
  const seam = mixture(bank.seam);
  const hidden = mixture([...bank.hand, ...bank.background]);
  // A 6-bit/channel lookup table uses 512 KiB per active palette. Only
  // evaluate occupied cells, including at startup on a short recording.
  const cache = new Uint16Array(64 ** 3);
  function classify(r: number, g: number, b: number) {
    const key = (r >> 2) << 12 | (g >> 2) << 6 | b >> 2;
    if (cache[key]) return cache[key];
    r = (r & 252) + 1.5; g = (g & 252) + 1.5; b = (b & 252) + 1.5;
    // A uniform outlier density prevents a confident nearest-color guess
    // far outside every observed class.
    const other = density(hidden, r, g, b) + 2e-7;
    const edge = density(seam, r, g, b);
    let best = Math.max(other, edge), label = other >= edge ? OCCLUDED : SEAM;
    let total = other + edge;
    for (let i=0; i<colors.length; i++) {
      const s = density(colors[i], r, g, b);
      total += s;
      if (s > best) { best = s; label = i; }
    }
    return cache[key] = (Math.round(255 * best / total) << 8) | label;
  }
  return Object.assign(classify, {
    logEvidence(r: number, g: number, b: number) {
      let total = density(hidden, r, g, b) + density(seam, r, g, b) + 2e-7;
      for (const color of colors) total += density(color, r, g, b);
      return Math.log(total);
    },
  });
}
