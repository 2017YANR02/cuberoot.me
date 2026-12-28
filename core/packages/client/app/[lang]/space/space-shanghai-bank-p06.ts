import { between, length } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { ground, lerp, sportsVenue, type Surface, type V } from './space-shanghai-oriental-sports-kit';

// Oriental Sports Mansion, the media centre on the north side of the Crown.
// gmp specifies an 80 m tower, 15 storeys and an 8.4 m structural grid.
// https://www.archdaily.com/151303/shanghai-oriental-sports-center-gmp-architekten
// The two river views and the 2024 on-site photo show the opaque corners,
// wave crests, inset corner entrance and roof screens.
// https://www.gmp.de/cn/projects/506/shanghai-oriental-sports-center
// https://finance.sina.cn/2024-04-29/detail-inatpert2913304.d.html
// Night occupancy reference, left of the arena in the aerial view:
// https://wenhui.whb.cn/third/yidian/201908/28/286035.html
const way = 447994737;
const grid = 8.4, lobby = 6.4, deck = 75.2, crown = 80;
const levels = 14, pitch = (deck - lobby) / levels;
const sides = [0, 1, 2, 3] as const;
type Side = typeof sides[number];

// Estimated elevations of the denser portions of the silver screen. Follow
// the pattern continuously over the NW, SW, SE and NE folds, with a control
// point half way along each face. Interior floor heights remain level.
const waves = [
  [6.4, 6.4, 6.4, 6.4, 6.4, 6.4, 6.4, 6.4],
  [16, 15, 14, 15, 16, 13, 11, 14],
  [22, 24, 27, 28, 23, 20, 24, 26],
  [33, 32, 28.6, 32, 38, 35, 30, 30.5],
  [37, 41, 44, 41, 42, 39, 44, 45],
  [51, 48, 46.5, 51, 52, 55, 49, 48],
  [56, 59, 63, 60, 57, 58, 60, 62],
  [68, 67, 64.5, 65, 69, 66, 63, 67],
  [72, 74, 76, 74, 75, 72, 71, 75],
  [80, 80, 80, 80, 80, 80, 80, 80],
];

function profile(track: number[], side: Side, t: number) {
  const a = track[side * 2], b = track[side * 2 + 1], c = track[(side * 2 + 2) % 8];
  return lerp(a, c, t) + (b - (a + c) / 2) * 4 * t * (1 - t);
}

export const bankP06: ShanghaiSite = {
  key: 'bankP06',
  ways: [way],
  build(lots, material, font) {
    const [sw, se, ne] = lots.get('way/' + way)!.points;
    const angle = -Math.atan2(se[1] - sw[1], se[0] - sw[0]);
    const halfX = length(sw, se) / 2, halfZ = length(se, ne) / 2;
    const k = sportsVenue('Oriental Sports Mansion', between(sw, ne, .5), angle, lots, material, font);
    const { box, quad, stick, surface } = k;
    // Use the existing fine mesh finish for the sub-pixel perforations.
    const pearl = exteriorFinish(surface('Pearl ripple crests', 0xf1f2ec, .21, .46, .084), 'aluminium');
    const silver = exteriorFinish(surface('Fine perforated aluminium', 0xe0e4e5, .23, .54, .071), 'bronze');
    const mist = exteriorFinish(surface('Open perforated aluminium', 0xc6cfd6, .29, .5, .053), 'bronze');
    const glass = curtain(surface('Recessed office curtain', 0x8da3b6, .34, .23, .014), 'laminate');
    const clear = architecturalGlass(surface('Glass entrance doors', 0x9ebdc5, .25, .18, .004));
    const steel = surface('Silver stanchions and caps', 0xb9c5cb, .44, .37, .065);
    const dark = surface('Blue graphite spandrels', 0x485865, .31, .38, .022);
    const amber = surface('Meeting room diffusers', 0xffdaa0, .04, .36, 1.18);
    const cool = surface('Workroom light', 0xd9f4ff, .04, .42, .92);
    const paving = exteriorFinish(surface('Pale entrance apron', 0xb4b6b3, .06, .76, .048), 'promenade');

    // Each local x runs rightwards from the outside. Zero setback is the
    // mapped envelope, with the insulated glazing a full maintenance bay in.
    const span = (s: Side) => s % 2 ? halfX : halfZ;
    function at(s: Side, x: number, y: number, setback = 0): V {
      const h = y + ground;
      if (s === 0) return [-halfX + setback, h, x];
      if (s === 1) return [x, h, halfZ - setback];
      if (s === 2) return [halfX - setback, h, -x];
      return [-x, h, -halfZ + setback];
    }
    function strip(m: Surface, s: Side, a: number, b: number, lo: number, hi: number, d: number) {
      quad(m, at(s, a, lo, d), at(s, b, lo, d), at(s, b, hi, d), at(s, a, hi, d));
    }
    function beam(m: Surface, s: Side, a: number, b: number, h: number, d: number, w: number, rise: number) {
      stick(m, at(s, a, h, d), at(s, b, h, d), w, rise, false);
    }
    const toe = -1.06 - k.g.group.position.y;
    box(paving, [0, (toe + ground) / 2, 0], halfX * 2 + 5.86, ground - toe, halfZ * 2 + 6.24);
    box(dark, [0, ground + deck / 2, 0], 28.25, deck, 28.18);

    // A flat perforated rainscreen. Vary the open fraction along the ripple
    // paths, leaving real slots to the office glass. At river distance the
    // different densities still read without transparency or a texture atlas.
    function skin(s: Side) {
      const half = span(s), count = 16;
      const tint = [pearl, silver, silver, mist, mist, mist, silver, pearl];
      const opening = [.022, .079, .157, .286, .359, .301, .133, .041];
      for (let col = 0; col < count; col++) {
        const a = col / count, b = (col + 1) / count;
        const x0 = (a * 2 - 1) * half, x1 = (b * 2 - 1) * half;
        for (let i = 0; i < waves.length - 1; i++) {
          const l = profile(waves[i], s, a), r = profile(waves[i], s, b);
          const L = profile(waves[i + 1], s, a), R = profile(waves[i + 1], s, b);
          // The lower screen is much denser than the office levels.
          const density = i < 2 ? .26 : i === 8 ? .69 : 1;
          function edge(t: number, j: number, y: number, top: number) {
            const phase = (s + t) * Math.PI * 2;
            const flow = .81 + .19 * Math.sin(phase + i * 1.63);
            return lerp(y, top, (j + 1 - opening[j] * density * flow) / 8);
          }
          for (let j = 0; j < 8; j++) {
            const metal = i < 2 && tint[j] === mist ? silver : tint[j];
            quad(metal, at(s, x0, lerp(l, L, j / 8)), at(s, x1, lerp(r, R, j / 8)),
              at(s, x1, edge(b, j, r, R)), at(s, x0, edge(a, j, l, L)));
          }
        }
        strip(steel, s, x0, x0 + .038, lobby, crown, -.026);
      }
      // The corner folds and fasteners follow the square survey edge. Keep
      // the strips separate from the recessed floor grid behind the skin.
      for (const sign of [-1, 1]) {
        const x = (half - .124) * sign;
        strip(pearl, s, x - .124, x + .124, lobby, crown, -.043);
        strip(steel, s, x - .015, x + .015, lobby, crown, -.059);
      }
      for (let i = 0; i < 67; i++) {
        const y = lobby + (crown - lobby) * (i + .5) / 67;
        strip(silver, s, -half, half, y - .023, y + .023, -.012);
      }
    }

    // The 8.4 m structure sits behind six lights per bay, with shadow gaps
    // between adjacent floor edges. The illuminated pockets seen from the
    // west bank are concentrated on a few occupied floors.
    for (const s of sides) {
      const half = span(s), plane = 1.3, w = half - plane;
      skin(s);
      for (let i = 0; i < levels; i++) {
        const y = lobby + pitch * i, a = y + .31, b = y + pitch - .68;
        const u = 40 * s + 213;
        quad(glass, at(s, -w, a, plane), at(s, w, a, plane), at(s, w, b, plane), at(s, -w, b, plane),
          [[u, i], [u + 26, i], [u + 26, i + 1], [u, i + 1]]);
        beam(dark, s, -w, w, y - .185, 1.05, .78, 1.01);
        beam(steel, s, -w - .78, w + .78, y + .018, .645, 1.21, .19);
        strip(steel, s, -w, w, y + 3.52, y + 3.613, 1.21);
        for (let bay = 0; bay < 4; bay++) {
          const x = (bay - 1.5) * grid;
          stick(steel, at(s, x, y, .06), at(s, x, y, 1.02), .134, .13, false);
          const lit = (i === 6 && bay !== 1) || (i === 8 && bay < 2) ||
            (i === 4 && bay === 3) || (i === 11 && bay === (s + 1) % 4);
          if (!lit) continue;
          const tone = (s + bay + i) % 3 === 1 ? cool : amber;
          for (let j = 0; j < 6; j++) {
            if ((s * 17 + j * 11 + bay * 5 + i) % 7 < 2) continue;
            const centre = x + (j - 2.5) * grid / 6;
            strip(tone, s, centre - .6, centre + .6, y + 1.19, y + 3.42, plane - .021);
            strip(steel, s, centre - .6, centre + .6, y + 2.86, y + 2.927, plane - .037);
          }
        }
      }
      for (let j = -12; j <= 12; j++) {
        const x = grid * j / 6;
        stick(j % 6 ? steel : pearl, at(s, x, lobby, 1.184), at(s, x, deck, 1.184),
          j % 6 ? .077 : .23, j % 6 ? .086 : .23, false);
      }
      // Deep metal return above the top office and the parapet head.
      strip(dark, s, -w, w, deck - .69, crown - .06, plane);
      beam(pearl, s, -half, half, crown - .084, .61, 1.26, .168);
      for (let j = 0; j < 14; j++) beam(steel, s, -w, w, deck + .19 + .292 * j, .83, .33, .103);
    }

    // In the 2024 photograph the pale outer layer folds back at the plaza
    // corner. An opaque, ribbed return on the south side meets the glass
    // doors on the arena side under the same shallow canopy.
    for (const s of sides) {
      const half = span(s), door = s === 1 || s === 2;
      const left = s === 2 ? -half + 12.55 : -half;
      const right = s === 1 ? half - 12.55 : half;
      strip(dark, s, -half + 1.3, half - 1.3, 0, lobby, 1.3);
      for (let j = 0; j < 11; j++) {
        const y = j * lobby / 11;
        strip(j % 4 === 0 ? pearl : silver, s, left, right, y, y + lobby / 11 - .024, 0);
      }
      const panels = Math.round((right - left) / 1.46);
      for (let j = 0; j < panels; j++) {
        const x = lerp(left, right, j / panels);
        strip(steel, s, x, x + .025, 0, lobby, -.02);
      }
      beam(steel, s, left, right, .123, .58, 1.23, .246);
      if (!door) continue;
      const a = s === 1 ? right : -half, b = s === 1 ? half : left;
      const start = s === 1 ? a : a + 1.2, end = s === 1 ? b - 1.2 : b;
      beam(pearl, s, a, b, lobby - .253, .62, 1.46, .506);
      beam(amber, s, a, b, lobby - .54, .575, .115, .074);
      const jamb = s === 1 ? a : b;
      quad(steel, at(s, jamb, 0), at(s, jamb, lobby), at(s, jamb, lobby, 1.26), at(s, jamb, 0, 1.26));
      if (s === 1) {
        const reveal = lerp(start, end, .75);
        strip(silver, s, start, reveal, .16, 5.88, 1.2);
        for (let j = 0; j < 45; j++) {
          const x = lerp(start, reveal, (j + .5) / 45);
          stick(steel, at(s, x, .16, 1.159), at(s, x, 5.86, 1.159), .047, .063, false);
        }
        beam(dark, s, start, reveal, .31, 1.15, .127, .22);
      }
      for (let j = 0; j < 8; j++) {
        if (s === 1 && j < 6) continue;
        const x = lerp(start, end, j / 8), v = lerp(start, end, (j + 1) / 8);
        strip(clear, s, x, v, 0, 5.91, 1.2);
        stick(steel, at(s, x, 0, 1.18), at(s, x, 5.93, 1.18), .08, .094);
        strip(j % 3 === 1 ? cool : steel, s, x + .21, v - .22, 4.69, 4.83, 1.278);
        if (j === 3 || j === 4) {
          const u = j === 3 ? v - .15 : x + .15;
          stick(steel, at(s, u, .81, 1.04), at(s, u, 1.98, 1.04), .045);
        }
      }
      const frame = s === 1 ? lerp(start, end, .75) : start;
      beam(steel, s, frame, end, 3.11, 1.16, .127, .115);
      beam(steel, s, frame, end, 5.04, 1.16, .122, .09);
    }
    box(pearl, [halfX - 6.12, ground + 5.99, halfZ - 6.17], 13.06, .33, 13.18);
    for (let i = 0; i < 3; i++) {
      box(paving, [halfX - 4.62, ground + .04 * (i + 1), halfZ - 4.69],
        14.91 - .56 * i, .08, 15.09 - .56 * i);
    }

    // The top plant is recessed. Only the slim poles and maintenance
    // parapet interrupt the nearly level line seen above the river.
    box(paving, [0, ground + deck - .18, 0], 2 * halfX - .94, .36, 2 * halfZ - .94);
    box(steel, [0, ground + deck + 1.49, 0], 13.4, 2.98, 12.61);
    box(pearl, [0, ground + deck + 3.04, 0], 13.87, .16, 13.02);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * (halfX - .52), z = sz * (halfZ - .53);
      box(steel, [x, ground + crown + .49, z], .092, 1.31, .092);
      box(cool, [x, ground + crown + 1.19, z], .186, .143, .186);
      const cx = sx * 3.08, cz = sz * 3.08;
      box(dark, [cx, ground + deck + 3.19, cz], 5.35, .17, 5.08);
      for (let j = 0; j < 12; j++) box(steel, [cx + (j - 5.5) * .425, ground + deck + 3.31, cz], .17, .105, 4.96);
    }
    return k.complete();
  },
};
