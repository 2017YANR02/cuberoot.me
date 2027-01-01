import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { floor, podium, type Pujiang } from './space-shanghai-banks31-shiliupu-pujiang-kit';

function core(k: Pujiang, f: Face, w: number) {
  const { pier, flats, limestone, dark, parapet, count } = k;
  const mid = (parapet + podium) / 2;
  box(f, pier, 0, mid + .874, .558, w * .28, parapet - podium + 1.863, 1.206);
  box(f, limestone, 0, parapet + 1.809, .639, w * .284, .228, 1.418);
  for (const s of [-1, 1]) {
    box(f, limestone, w * .108 * s, mid, 1.133, .491, parapet - podium, .457);
    const x = s * w * .315, l = x - .073 * w, r = x + .073 * w;
    sheet(flats, f, podium, parapet, l, r, .066, 0, 0, 3, count);
    for (const x0 of [l, r]) box(f, pier, x0, mid, .382, .371, parapet - podium, .881);
    for (let j = 0; j < count; j++) {
      const y = podium + j * floor, u = s * w * .053;
      sheet(flats, f, y + .572, y + 2.236, u - .652, u + .652, 1.197, 0, 0, 2, 1);
      for (const t of [.185, .447]) {
        const p = s * w * t;
        const pane = Math.sin(7.66 * p - j * 1.279) > .839 ? k.blinds : flats;
        sheet(pane, f, y + .704, y + 2.475, p - .647, p + .647, .038, 0, 0, 1, 1);
      }
      sheet(pier, f, y - .071, y + .417, l, r, .749);
      sheet(dark, f, y + 1.135, y + 1.194, l, r, .729);
      pier.quad(f(r, y - .071, .748), f(l, y - .071, .748), f(l, y - .071, .081), f(r, y - .071, .081));
      sheet(k.clear(), f, y + .388, y + 1.154, l, r, .697);
      if (Math.sin(j * 2.911 + s) > .172) {
        const t = x + w * .043 * s;
        sheet(k.frame, f, y + .361, y + 1.132, t - .544, t + .544, .757);
        sheet(k.plant, f, y + .446, y + 1.044, t - .413, t + .413, .799);
      }
    }
  }
  const y = parapet;
  box(f, pier, 0, y + 1.536, -3.281, 7.241, 3.132, 6.916);
  box(f, k.roof, 0, y + 3.151, -3.281, 7.674, .239, 7.211);
  for (const x of [-1.655, 1.655]) {
    box(f, k.plant, x, y + 3.638, -3.351, 2.512, .924, 3.112);
    box(f, k.roof, x, y + 4.104, -3.351, 2.775, .166, 3.323);
    sheet(dark, f, y + 3.447, y + 3.937, x - 1.014, x + 1.014, -1.741);
  }
  for (const s of [-1, 1]) {
    const u = s * w * .263;
    box(f, k.plant, u, y + .716, -4.315, 2.376, 1.512, 4.622);
    box(f, k.frame, u, y + 1.484, -4.315, 2.479, .193, 4.754);
    box(f, k.roof, u, y + .132, -7.743, 2.529, .33, 1.594);
    for (const z of [-3.186, -5.547]) {
      const edge = (j: number, r: number) => f(u + r * Math.cos(j * Math.PI / 6),
        y + 1.597, z + r * Math.sin(j * Math.PI / 6));
      for (let j = 0; j < 12; j++) dark.triangle(f(u, y + 1.597, z), edge(j + 1, .895), edge(j, .895));
      for (const d of [-.424, 0, .424])
        k.frame.strut(f(u - .834, y + 1.641, z + d), f(u + .834, y + 1.641, z + d), .078);
    }
    const vent = shift(f, s * 2.636, -3.465);
    k.frame.chain([vent(0, y + 3.151), vent(0, y + 4.728), vent(.512 * s, y + 4.724)], .166, 6);
    k.frame.chain([f(u, y + .877, -6.564), f(u, y + .864, -7.881),
      f(u - 1.556 * s, y + .864, -8.461), f(2.86 * s, y + .864, -8.465),
      f(2.86 * s, y + .864, -6.514)], .265, 6);
    for (const d of [-7.126, -8.109]) box(f, dark, u, y + .577, d, .339, .536, .158);
  }
}

export function northFace(k: Pujiang, f: Face, w: number) {
  const span = w / k.units;
  for (let i = 0; i < k.units; i++) core(k, shift(f, (i + .5 - k.units / 2) * span, 0), span);
}

export function endWall(k: Pujiang, f: Face, w: number, left: boolean) {
  const { pier, flats, dark, parapet, count } = k;
  // The northwest wing meets the taller block at a skew angle. Omit
  // projecting equipment and keep a clear joint between the two walls.
  const short = left ? k.way === 447024816 : k.way === 447024810;
  for (const s of [-1, 1]) {
    const x = w * .241 * s;
    box(f, pier, x, (podium + parapet) / 2, .059, 1.367, parapet - podium, .182);
    for (let j = 0; j < count; j++) {
      if (short && j < 14) continue;
      const y = podium + j * floor;
      sheet(flats, f, y + .862, y + 2.293, x - .438, x + .438, .182);
      sheet(dark, f, y + .758, y + .86, x - .5, x + .5, .211);
    }
  }
  for (let j = 1; j < count; j += 5) {
    const y = podium + j * floor;
    sheet(k.roof, f, y - .089, y + .088, -w / 2, w / 2, .068);
  }
}
