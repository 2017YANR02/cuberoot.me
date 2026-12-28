import { vesselSpecs, type VesselKind } from './specs';

// Metres, measured from amidships. The upper rail of the berthed model in
// ../space-shanghai-star.ts runs from the stern, so z = 24.95 - station.
// Taizhou MSA sea trials: 49.90 x 14.00, forward/aft draught 1.50/1.60.
// https://js.msa.gov.cn/art/2024/4/16/art_290_1494350.html
// The offsets below are a fairing for display, not shipyard lines.
export type HullKind = VesselKind;
export type Section = readonly [
  z: number, deck: number, water: number, bilgeControl: number, flat: number, keel: number,
];

const star: Section[] = [
  [-24.95, .117, .059, .042, .019, 1.555],
  [-24.816, .728, .077, .06, .02, 1.394],
  [-24.365, 1.581, .105, .08, .035, .893],
  [-23.539, 2.761, .14, .128, .044, .105],
  [-23.3, 3.014, .235, .183, .055, -.14],
  [-22.198, 3.949, 1.47, .94, .116, -1.176],
  [-20.495, 4.981, 3.18, 2.49, .402, -1.483],
  [-18.522, 5.812, 4.557, 4.257, 1.12, -1.5],
  [-16.485, 6.402, 5.39, 5.276, 2.1, -1.507],
  [-15, 6.75, 5.939, 5.96, 2.997, -1.512],
  [-12.434, 6.969, 6.356, 6.281, 4.58, -1.519],
  [-9.67, 7, 6.542, 6.53, 5.1, -1.527],
  [0, 7, 6.582, 6.564, 5.388, -1.553],
  [10.95, 7, 6.564, 6.44, 5.2, -1.586],
  [14, 7, 6.505, 6.252, 4.667, -1.6],
  [16, 7, 6.461, 6.188, 4.529, -1.415],
  [18.2, 7, 6.396, 6.097, 4.494, -.848],
  [19.54, 7, 6.301, 6.132, 4.491, -.261],
  [20.32, 6.993, 6.267, 6.114, 4.445, -.079],
  [22.603, 6.948, 6.021, 5.983, 4.41, -.031],
  [23.224, 6.864, 5.887, 5.711, 4.419, .049],
  [24.071, 6.531, 5.44, 5.383, 4.23, .244],
  [24.778, 5.821, 4.86, 4.641, 3.951, .469],
  [24.95, 4.97, 4.354, 4.28, 3.822, .565],
];

// Length from the account of Shanghai's June 1999 pilotage of Antonis:
// https://www.cnss.com.cn/html/cnss/editor/article/2017/bda50928f421be1528168205bcf9797b.html
// Panamax proportions per DHI Additional Vessel Hull Data Sheets, Bul-06.
// https://manuals.mikepoweredbydhi.help/2017/Coast_and_Sea/DHI_Additional_Vessel_Hull_Data_Sheets.pdf#page=11
// Draft here represents the scene's partial load. The knuckle under the
// forefoot, stern aperture and exact section offsets are estimated.
const antonis: Section[] = [
  [-112.5, .1, .055, .048, .018, 8.82],
  [-112, 1.4, .095, .074, .039, 7.22],
  [-111, 2.437, .136, .106, .051, 3.13],
  [-110.2, 3.128, .179, .132, .058, .17],
  [-110, 3.3, .224, .211, .066, -.68],
  [-109.5, 3.718, .556, .531, .111, -2.781],
  [-108.5, 4.483, 1.073, 2.65, .343, -6.668],
  [-107, 5.6, 1.802, 3.773, .86, -8.04],
  [-104, 7.6, 3.356, 4.223, 1.417, -8.82],
  [-100, 9.9, 5.473, 5.697, 2.134, -9.14],
  [-95, 12.1, 8.066, 7.907, 3.535, -9.2],
  [-90, 14, 10.31, 9.893, 5.909, -9.2],
  [-84, 15.575, 12.992, 12.84, 8.77, -9.2],
  [-78, 16.1, 14.958, 14.9, 11.336, -9.2],
  [-68, 16.1, 16.033, 16.008, 13.139, -9.2],
  [-58, 16.1, 16.1, 16.1, 13.236, -9.2],
  [48, 16.1, 16.1, 16.1, 13.236, -9.2],
  [62, 16.1, 16.007, 15.976, 13.067, -9.2],
  [71, 16.1, 15.69, 15.361, 11.5, -9.2],
  [73, 16.1, 15.531, 15.109, 10.931, -9.2],
  [82, 16.02, 14.71, 13.516, 7.14, -9.173],
  [90, 15.7, 13.498, 9.754, 2.667, -8.887],
  [95, 15.338, 11.93, 4.807, .903, -7.764],
  [98, 15, 10.72, 1.735, .636, -6.496],
  [99.3, 14.842, 10.023, 1.245, .594, -5.406],
  [100.5, 14.671, 9.355, 2.096, .899, -3.183],
  [101.9, 14.433, 8.445, 5.434, 2.543, -1.247],
  [104, 14, 7.116, 6.238, 3.367, -.851],
  [107, 13.338, 6.338, 5.987, 3.593, -.551],
  [109, 12.5, 5.923, 5.754, 3.644, -.106],
  [111, 11.38, 5.575, 5.338, 3.719, .574],
  [112, 10.514, 5.201, 5.094, 3.862, 1.109],
  [112.5, 9.2, 4.947, 4.728, 3.915, 1.526],
];

export const deckTop = (kind: HullKind) => vesselSpecs[kind].deck;
const stations = { star, antonis };

// Shape preserving Hermite interpolation keeps the rail fair, even around
// the shoulders of the parallel midbody and the very short last stations.
function fair(rows: Section[], i: number, column: number, t: number) {
  const slope = (j: number) => (rows[j + 1][column] - rows[j][column]) / (rows[j + 1][0] - rows[j][0]);
  const tangent = (j: number) => {
    if (!j) return slope(0);
    if (j === rows.length - 1) return slope(j - 1);
    const a = slope(j - 1), b = slope(j);
    return a * b > 0 ? 2 * a * b / (a + b) : 0;
  };
  const a = rows[i], b = rows[i + 1], u = 1 - t;
  return a[column] * u * u * (1 + 2 * t) + b[column] * t * t * (1 + 2 * u)
    + t * u * (b[0] - a[0]) * (u * tangent(i) - t * tangent(i + 1));
}

export function section(kind: HullKind, z: number): Section {
  const rows = stations[kind];
  if (z <= rows[0][0]) return rows[0];
  const i = rows.findIndex(row => row[0] > z) - 1;
  if (i < 0) return rows[rows.length - 1];
  const t = (z - rows[i][0]) / (rows[i + 1][0] - rows[i][0]);
  const value = (c: number) => fair(rows, i, c, t);
  const deck = kind === 'antonis' && z >= -90 && z <= -78
    ? 16.1 - 2.1 * ((z + 78) / 12) ** 2 : value(1);
  return [z, deck, value(2), value(3), value(4), value(5)];
}

// Use the very same longitudinal samples for shell plates, cap rails,
// deck edge and hull lining. On the overhang the "water" chine rises too.
export const chine = (s: Section) => Math.max(0, s[5] + .022);

export function halfBeam(kind: HullKind, s: Section, y: number = deckTop(kind)) {
  const [, deck, water, control, flat, base] = s;
  const line = chine(s);
  if (y >= line) {
    const t = Math.min(1, (y - line) / (deckTop(kind) - line));
    return water + (deck - water) * t * (.72 + .28 * t);
  }
  if (y < base) return 0;
  const t = Math.sqrt((y - base) / (line - base)), u = 1 - t;
  return flat * u * u + 2 * control * t * u + water * t * t;
}

// Sweep the submerged section forward without a separate overlapping bulb.
// The longitudinal map is strictly increasing at fixed y.
export function hullZ(kind: HullKind, z: number, y: number) {
  if (kind === 'star' || z >= -97 || y >= -.8) return z;
  const t = Math.min(1, (-y - .8) / 6), v = Math.min(1, (-z - 97) / 11);
  return z - 3.56 * v * v * (3 - 2 * v) * t * (2 - t);
}

export function hullX(kind: HullKind, z: number, y?: number) {
  if (Math.abs(z) > vesselSpecs[kind].length / 2) return 0;
  if (y !== undefined && kind === 'antonis' && z < -97 && y < -.8) {
    let a = z, b = z + 3.56;
    for (let i = 0; i < 15; i++) {
      const mid = (a + b) / 2;
      if (hullZ(kind, mid, y) < z) a = mid;
      else b = mid;
    }
    z = (a + b) / 2;
  }
  return halfBeam(kind, section(kind, z), y);
}

export function offsets(kind: HullKind, detail: boolean): Section[] {
  const rows = stations[kind];
  if (!detail) return rows;
  const dense: Section[] = [rows[0]];
  for (let i = 1; i < rows.length; i++) {
    const z = rows[i - 1][0], span = rows[i][0] - z;
    const n = span > 40 ? 1 : Math.max(3, Math.ceil(span / (kind === 'star' ? .95 : 1.5)));
    for (let j = 1; j < n; j++) dense.push(section(kind, z + span * j / n));
    dense.push(rows[i]);
  }
  return dense;
}
