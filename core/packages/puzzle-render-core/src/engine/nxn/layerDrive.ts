import { Vector2, Vector3 } from 'three';
import { printDial, radial } from './gan16';
import { block, circle, coil, sheet } from './smartCore';
import { factoryDegrees } from '../turnFeel';
import { LC, LayerMold } from './layerMold';
import { keyedStem, miniFiveRibs, miniFourPlate } from './layerYJHub';
import { axes, type Mold, type Profile, turn, X, Y, Z } from './speedMold';

// Shared hardware in local Z, in the native render envelope for each order.
export function sphere(m: Mold, id: number, radius: number, center = new Vector3(), segments = 28) {
  const profile: Profile = [];
  for (let i = 0; i <= segments / 2; ++i) {
    const a = i * 2 * Math.PI / segments;
    profile.push([-radius * Math.cos(a), radius * Math.sin(a)]);
  }
  turn(m, Y, id, profile, segments, center, .68);
}

// A real recess. The polished annulus ends on the sloping sides of the cross.
export function screw(m: LayerMold, top: number, r: number, material: number = LC.steel, coated = false) {
  m.moving('screw', Z, () => {
    const keyed = material === LC.body && m.hw.id === '222-weipo-v5-ai';
    const gap = r * (material === LC.body ? .2 : .13), end = r * (keyed ? .47 : .64);
    const h = top - .34 * r;
    const cut = [[end,gap],[gap,gap],[gap,end],[-gap,end],[-gap,gap],[-end,gap],
      [-end,-gap],[-gap,-gap],[-gap,-end],[gap,-end],[gap,-gap],[end,-gap]];
    // The WeiPo's key has rounded lobes. Each lobe is a half-circle
    // with a short shoulder joining it to the next one.
    if (keyed) {
      cut.length = 0;
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        for (let j = -4; j <= 4; j++) {
          const u = end - .62 * gap + gap * Math.cos(j * Math.PI / 8);
          const v = gap * Math.sin(j * Math.PI / 8);
          cut.push([u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)]);
        }
      }
    }
    turn(m, Z, material, [[h - .65, r * .48], [h - .15, r * .48], [h, r * .96],
      [h + .06, r], [top - .13, r], [top - .04, r * .94], [top, r * .82]], 24);
    const outline = cut.map(([x, y]) => new Vector2(x, y));
    sheet(m, material, circle(new Vector2(), r * .82), [outline],
      p => new Vector3(p.x, p.y, top), Z, .76);
    for (let i = 0; i < cut.length; ++i) {
      const [x, y] = cut[i], [a, b] = cut[(i + 1) % cut.length];
      const n = new Vector3(y - b, a - x, r * .25).normalize();
      // The cross cuts through the face paint. Keep the exposed walls metallic.
      const wall = coated ? LC.steel : material;
      const high = m.vertex(new Vector3(x, y, top), n, wall, .51);
      const edge = m.vertex(new Vector3(a, b, top), n, wall, .51);
      const low = m.vertex(new Vector3(x * .78, y * .78, h), n, LC.ink, .28);
      const heel = m.vertex(new Vector3(a * .78, b * .78, h), n, LC.ink, .28);
      m.triangle(high, edge, heel);
      m.triangle(high, heel, low);
    }
    sheet(m, LC.seam, outline, [], p => new Vector3(p.x * .78, p.y * .78, h), Z, .42);
  });
}

export function spring(m: LayerMold, low: number, high: number, r: number, wire: number) {
  const turns = Math.max(2, Math.min(5, Math.floor((high - low - .44) / (wire * 2.65))));
  m.moving('coil', Z, () => coil(m, LC.steel, low, high, r, wire, turns), low, high);
  m.moving('washer', Z, () => {
    const z = high + wire;
    turn(m, Z, LC.steel, [[z, r * .67], [z, r + wire + .12], [z + .1, r + wire + .12],
      [z + .18, r + wire], [z + .18, r * .67], [z, r * .67]], 24);
  });
}

export function numberedRing(m: LayerMold, drive: 'travel' | 'tension' | 'magnet',
                             z: number, low: number, high: number, material: number, ink: number) {
  const count = m.hw.controls[drive];
  if (!count) return;
  const step = factoryDegrees(m.hw)[drive];
  if (!step) return;
  const stops = Math.round(360 / Math.abs(step));
  const width = high - low;
  const height = Math.min(width * .56, 4.3 * high / stops);
  m.moving(drive, Z, () => {
    turn(m, Z, material, [[z - .91, low], [z - .91, high - .08], [z - .79, high],
      [z - .12, high], [z, high - .12], [z, low + .1], [z - .1, low], [z - .91, low]], 36);
    for (let i = 0; i < stops; ++i) {
      const a = -i * step * Math.PI / 180;
      const tick = radial(a, 1);
      block(m, material, radial(a, high, z - .43), Z, tick, .34, Math.min(.76, 2 * high / stops), .61);
      printDial(m, ink, String(i % count + 1), a, (low + high) / 2, z + .025, height);
    }
  });
}

// The six steel balls under the MGC4 Speed Micro Actuator cap run in an
// annular cage. The count and spacing are from the product close-up.
function bearing(m: LayerMold, top: number, radius: number) {
  const r = radius * .131;
  turn(m, Z, LC.brass, [[top - 2 * r, radius * .53], [top - 2 * r, radius],
    [top - .36 * r, radius], [top - .28 * r, radius * .93], [top - .28 * r, radius * .88],
    [top - 1.48 * r, radius * .88], [top - 1.48 * r, radius * .64], [top - .28 * r, radius * .64],
    [top - .28 * r, radius * .53], [top - 2 * r, radius * .53]], 32);
  for (let j = 0; j < 6; ++j) sphere(m, LC.steel, r, radial(j * Math.PI / 3, radius * .76, top - r), 12);
}

// On the odd puzzles the screw and its seat belong to the central cubie.
// On even puzzles the same assembly is keyed to the hidden six-arm spider.
function headPaint(m: LayerMold, axis?: Vector3): number {
  // The stickered four has a dark centre gap. The head in this deep
  // bore catches very little of the studio light, even face on.
  if (m.hw.id === '444-warrior' && m.hw.edition === 'black') return LC.iron;
  if (!axis) return LC.steel;
  // YuFeng close-ups show one red cross and the bare white-face screw.
  if (m.hw.id === '444-yufeng' && axis.x > 0) return LC.enamelRed;
  if (m.hw.id !== '444-aosu-v7') return LC.steel;
  if (!m.core) return LC.iron;
  // On the V7 ball core the R, F and B heads match their faces. Infer
  // the same convention for the hidden pair, leaving U unpainted.
  return axis.x ? axis.x > 0 ? LC.enamelRed : LC.enamelOrange
    : axis.z ? axis.z > 0 ? LC.enamelGreen : LC.enamelBlue
      : axis.y < 0 ? LC.enamelYellow : LC.steel;
}

export function boltSeat(m: LayerMold, top: number, radius: number, material?: number, axis?: Vector3) {
  const bearingVersion = m.hw.id === '444-mgc4' && m.hw.edition === 'bearing';
  const tint = material ?? (m.hw.id === '555-gan562-m' ? LC.nut : LC.body);
  const r = m.hw.id === '444-yufeng' ? radius * .738 : Math.min(radius * .62, 1.87 * m.scale);
  const floor = top - (bearingVersion ? .86 : .69);
  turn(m, Z, tint, [[floor - .17, r * .68], [floor - .17, radius * .98], [top - .21, radius],
    [top - .12, radius * .94], [top - .12, r + .19], [top - .22, r + .09],
    [floor, r + .09], [floor, r * .68]], 28);
  if (bearingVersion) bearing(m, top - .14, radius * .96);
  const head = headPaint(m, axis);
  screw(m, top + (bearingVersion ? .28 : .08), r, head, head !== LC.steel && head !== LC.iron);
  if (m.hw.id === '444-yufeng') for (const sign of [-1, 1]) {
    block(m, tint, new Vector3(0, sign * (r + .46), top + .21), Z, X, .38, .57, .78);
  }
}

// Narrow bridges tie each pair of adjacent shafts together. Their open
// triangular centres distinguish a moulded six-arm core from a ball.
export function hubBraces(m: LayerMold, extent: number) {
  const width = extent * .083;
  for (let i = 0; i < 3; ++i) for (const x of [-1, 1]) for (const y of [-1, 1]) {
    const u = axes[i].clone().multiplyScalar(x), v = axes[(i + 1) % 3].clone().multiplyScalar(y);
    const n = u.clone().sub(v).normalize();
    const center = u.add(v).multiplyScalar((extent + 1.76) / 2);
    const span = (extent - 1.76) / Math.SQRT2;
    turn(m, n, LC.hub, [[-span, width * 1.4], [-span + .51, width], [span - .51, width],
      [span, width * 1.4]], 9, center);
  }
}

// The hidden centre of each even puzzle slides over a spring and washer.
// Teardowns of GAN460, Vin4, the two 7504A bodies and QiYi M Pro show
// a square flange with softened corners, not just a round screw boss.
// The thin retaining lip clears the four moving carriers on its diagonals.
function evenSeat(m: LayerMold, axis: Vector3, keyed = false) {
  const four = m.order === 4, moSheng = m.hw.id === '444-mosheng';
  const miniFour = keyed && m.hw.id === '444-zhilong';
  const green = m.hw.id === '666-qiyi-m-pro';
  const colored = m.hw.id === '666-mosheng';
  const natural = m.dark && ['444-mgc4', '444-zhilong', '666-mgc6'].includes(m.hw.id);
  const tint = m.hw.id === '666-shadow-v3' ? LC.nut : green ? LC.sleeveGreen : moSheng && m.magnetic ? LC.sleeveYellow
    : natural ? LC.cap : !colored ? LC.body : axis.x ? axis.x > 0 ? LC.sleeveRed : LC.sleeveOrange
      : axis.y ? axis.y > 0 ? LC.cap : LC.sleeveYellow : axis.z > 0 ? LC.sleeveGreen : LC.sleeveBlue;
  const end = four ? 19.69 : 21.4;
  const top = end - (four ? .50 : .46), base = top - (four ? 1.94 : 1.26);
  const seat = four ? 2.98 : 2.24;
  const bearingVersion = m.hw.id === '444-mgc4' && m.hw.edition === 'bearing';
  const shaft = four ? .87 : .72;
  const collar = moSheng ? 2.29 : four ? 2.12 : 1.83;
  const bore = four ? 1.77 : 1.52;
  const low = end - (four ? 6.81 : 7.23);
  const springTip = end - (miniFour ? 1.64 : four ? 1.01 : .79);
  turn(m, Z, LC.steel, [[7.74, shaft], [springTip + .14, shaft]], 16);
  spring(m, low, springTip, four ? 1.37 : 1.13, four ? .185 : .16);
  turn(m, Z, tint, [[8.12, shaft + .1], [8.12, keyed ? collar : collar - .16], [8.31, collar], [base - .63, collar],
    [base, seat * .90], [base + .28, seat * .90], [base + .28, bore], [low - .18, bore],
    [low - .18, shaft + .1], [8.12, shaft + .1]], 24);
  const broad = moSheng || m.hw.id === '444-zhilong' || m.hw.id === '444-vin-v2';
  const width = four ? broad ? 5.86 : 5.44 : green ? 3.48 : 3.31;
  const flare = four ? broad ? .57 : .43 : green ? .35 : .29;
  const outline: Vector2[] | undefined = miniFour ? [] : undefined;
  let prev: number[] = [];
  for (const [z, r, f, slope] of [
    [base, seat * .82, 0, Math.PI], [base + .15, width - .25, flare * .93, 2.9],
    [base + .38, width, flare, 2.12], [top - .35, width, flare, 1.46],
    [top - .14, width - .12, flare * .94, .59], [top, width - .31, flare * .88, .13],
    [top, seat + .20, 0, 0], [top - .09, seat + .05, 0, -.67],
    [top - .52, seat + .05, 0, -1.57], [top - .52, bore, 0, 0], [base + .24, bore, 0, -1.57],
  ]) {
    const row = Array.from({ length: 40 }, (_, i) => {
      const a = i * Math.PI / 20, radius = r - f * Math.cos(4 * a);
      const out = new Vector3(Math.cos(a), Math.sin(a), 0);
      const point = out.clone().multiplyScalar(radius).setZ(z);
      if (outline && z === top) outline.push(new Vector2(point.x, point.y));
      const tangent = new Vector3(-out.y, out.x, 0);
      const normal = out.addScaledVector(tangent, -4 * f * Math.sin(4 * a) / radius)
        .normalize().multiplyScalar(Math.sin(slope)).setZ(Math.cos(slope));
      return m.vertex(point, normal, tint, .66);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
    if (outline && z === top) {
      miniFourPlate(m, tint, outline, top, base, bore, axis);
      return screw(m, top - .16, 1.86);
    }
  }
  // The green collar on the QiYi has four radial ribs. The coloured
  // faces of the 7506A and the natural shoulders of the VIN stay plain.
  if (green) for (let j = 0; j < 4; ++j) {
    const a = (2 * j + 1) * Math.PI / 4;
    block(m, tint, radial(a, 2.77, top + .04), Z, radial(a, 1), 1.19, .21, .25);
  }
  boltSeat(m, end, seat, bearingVersion || moSheng && m.magnetic ? undefined : tint, axis);
}

// GAN, VIN4 and the two QiYi sevens have exposed spokes. The JingHong has
// twelve extra edge poles. Socket depths are estimated from the close-ups.
export function bigHub(m: LayerMold) {
  const jing = m.hw.id === '444-jinghong';
  const mini = m.hw.id === '777-smc';
  // The 7807A-1 cutaway has six tubular stems that meet directly.
  const cross = m.hw.id === '777-xiaosheng';
  const qiyi = m.hw.id.includes('-m-pro') || m.hw.brand === 'X-Man Design';
  const spider = m.gan || jing || mini || m.hw.id === '444-vin-v2' || (qiyi && m.order === 7);
  const globe = m.core && !spider;
  const keyed = !m.core && ['444-mgc4', '444-mgc4-elite', '444-zhilong'].includes(m.hw.id);
  const miniFive = !m.core && m.hw.id === '555-zhilong';
  const hub = LC.hub;
  const covered = globe && m.hw.brand === 'MoYu';
  const zhiBall = globe && m.hw.id === '444-zhilong';
  const radius = covered ? 7.52 : globe ? 6.86 : jing ? 4.63 : mini ? 4.06 : 3.24;
  if (m.core) {
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
      const d = new Vector3(x, y, z).normalize();
      if (covered) {
        turn(m, d, LC.body, [[7.24, 1.46], [7.56, 1.31], [7.62, 1.19], [7.62, .86], [7.35, .72]], 18);
        turn(m, d, LC.pole, [[6.35, 1.28], [7.31, 1.27], [7.31, 0]], 16);
      } else {
        turn(m, d, zhiBall ? LC.steel : hub, [[radius - .76, 1.88], [6.75, 1.76], [7.41, 1.72], [7.58, 1.55],
          [7.58, 1.2], [7.44, 1.16]], 20);
        turn(m, d, LC.pole, [[7.26, 1.2], [7.55, 1.17], [7.62, 1.09], [7.62, 0]], 18);
      }
    }
    if (jing) for (let i = 0; i < 3; i++) for (const x of [-1, 1]) for (const y of [-1, 1]) {
      const d = axes[i].clone().multiplyScalar(x).addScaledVector(axes[(i + 1) % 3], y).normalize();
      turn(m, d, hub, [[radius - .47, 1.88], [6.4, 1.69], [7.22, 1.65],
        [7.44, 1.48], [7.44, 1.14]], 18);
      turn(m, d, LC.steel, [[7.21, 1.16], [7.51, 1.09], [7.51, 0]], 16);
    }
  }
  if (miniFive) miniFiveRibs(m);
  else if (!keyed) {
    if (!cross) sphere(m, hub, radius, undefined, 36);
    if (!globe && (m.hw.brand === 'YJ' || qiyi || mini)) hubBraces(m, qiyi ? 6.64 : 5.47);
  }
  if (globe) turn(m, Y, hub, [[-.19, radius - .06], [-.11, radius + .06],
    [.11, radius + .06], [.19, radius - .06]], 42);
  for (const axis of [X, Y, Z]) for (const sign of [-1, 1]) {
    const n = axis.clone().multiplyScalar(sign);
    m.along(n, () => {
      if (keyed) {
        keyedStem(m, m.dark ? LC.cap : LC.body, n);
        return evenSeat(m, n, true);
      }
      if (cross) {
        turn(m, Z, hub, [[0, 2.12], [7.23, 2.12], [7.78, 1.94], [7.82, 1.09], [7.63, .97], [7.42, .97]], 24);
        turn(m, Z, LC.steel, [[7.32, .98], [14.33, .9], [14.33, 0]], 16);
        spring(m, 8.06, 13.76, 1.45, .2);
        return;
      }
      const even = m.order % 2 === 0;
      const z0 = globe ? 6.41 : 2.38;
      const shaft = qiyi && globe ? LC.nut : m.hw.id === '555-vin' || covered || zhiBall ? LC.cap : LC.hub;
      if (miniFive) turn(m, Z, hub, [[0, 1.78], [7.91, 1.78], [8.04, 1.65], [8.04, 1.01], [7.83, .91]], 24);
      else turn(m, Z, shaft, [[z0, 2.09], [7.78, 2.08], [8.04, 1.89],
        [8.04, 1.68], [7.89, 1.53], [7.89, .9]], 18);
      if (even) return evenSeat(m, n);
      turn(m, Z, LC.steel, [[7.74, .91], [14.33, .91], [14.33, 0]], 16);
      spring(m, 8.33, 13.72, 1.47, .21);
    });
  }
}
