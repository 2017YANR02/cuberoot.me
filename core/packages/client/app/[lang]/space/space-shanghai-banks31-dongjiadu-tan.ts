import type { Material } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import {
  east, first, level, north, porch, ring, roof, south, west, widthOf, type House, type Parcel,
} from './space-shanghai-banks31-dongjiadu-tan-plan';
import { flank, living, rear, type Paint } from './space-shanghai-banks31-dongjiadu-tan-windows';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { block, front, sides, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

type Site = ReturnType<typeof block>;

// Brick shafts, dark metal bay windows and staggered roof heights on
// the Zhonghua Road side. The garden has deeper projecting loggias.
// https://www.fang.com/xiaoqu/sh-1210082682/
export function tanPaint({ g, finish }: Site, colour: number): Paint {
  const batch = (m: Material) => new Members(g, m);
  return {
    brick: batch(heritageFinish(finish('Clay brick', colour, .055, .718, .077), 'brick')),
    apron: batch(heritageFinish(finish('Umber brick', 0x8d5140, .052, .701, .073), 'brick')),
    coping: batch(exteriorFinish(finish('Stone caps', 0xc4a78b, .066, .637, .083), 'cladding')),
    ceiling: batch(finish('Cream soffit', 0xd0b39b, .06, .712, .076)),
    dark: batch(finish('Bronze lintels', 0x533f37, .339, .461, .084)),
    metal: batch(finish('Bronze fittings', 0x877665, .391, .427, .126)),
    grille: batch(exteriorFinish(finish('Plant openings', 0x645950, .295, .563, .076), 'louvre')),
    glass: batch(curtain(finish('Bay windows', 0x757b81, .331, .234, .001), 'apartment')),
    green: batch(curtain(finish('Balcony doors', 0x606b71, .327, .257, .001), 'residence')),
    rail: batch(curtain(finish('Glass rails', 0x879690, .392, .224, .038), 'pleat')),
    door: batch(curtain(finish('Foyer doors', 0x495453, .335, .209, .001), 'entrance')),
    light: batch(finish('Porch lights', 0xffdaa1, .081, .413, 1.264)),
  };
}

function foyer(m: Paint, f: Face, w: number) {
  const width = widthOf(w), r = width / 2;
  box(m.coping, 0, level - .213, porch * .5 - .036, width + .742, .426, porch + .072, f);
  sheet(m.door, f, .066, 3.355, -r, r, .107, 0, 0, 5, 1);
  for (const s of both) {
    const x = s * (r + .043);
    box(m.apron, x, 1.789, .237, .391, 3.628, .562, f);
    box(m.coping, x, .365, .238, .486, .693, .713, f);
    box(m.dark, s * .909, 1.681, .158, .067, 3.274, .134, f);
    box(m.metal, s * .112, 1.461, .226, .039, .722, .043, f);
    for (const y of [1.116, 1.812])
      box(m.metal, s * .112, y, .197, .035, .035, .113, f);
    box(m.dark, x, 2.321, .558, .217, .758, .171, f);
    box(m.light, x, 2.324, .659, .124, .638, .127, f);
    m.metal.strut(f(s * (r - .208), 4.017, .049), f(s * (r - .208), 3.486, 2.291), .064, 5);
  }
  box(m.dark, 0, 3.369, 1.259, width + .568, .221, 2.635, f);
  box(m.coping, 0, 3.502, 1.273, width + .671, .103, 2.661, f);
  box(m.metal, 0, 2.766, .116, width, .102, .235, f);
  box(m.dark, -r, 1.321, .563, .267, .392, .099, f);
  panel(m.metal, -r, 1.318, .628, .213, .346, f);
  panel(m.door, -r, 1.399, .647, .147, .116, f);
  for (let j = -2; j <= 2; j++) box(m.light, j * .907, 3.249, 2.276, .137, .044, .126, f);
}

function ground(m: Paint, f: Face, w: number, service: boolean) {
  const count = Math.max(1, Math.round(w / 3.735));
  for (let i = 0; i < count; i++) {
    const u = w * ((i + .5) / count - .5), width = (w / count) * (service ? .556 : .714);
    const low = service ? .944 : .541, high = service ? 2.986 : 3.451;
    const a = turn(f, u, 0, 0);
    if (service && i === count - 1) {
      box(m.dark, 0, 1.271, .047, 1.708, 2.528, .124, a);
      panel(m.grille, 0, 1.33, .116, 1.496, 2.243, a);
      box(m.metal, -.067, 1.143, .166, .053, .223, .103, a);
      continue;
    }
    sheet(m.door, a, low, high, -width / 2, width / 2, .074, 0, 0, 3, 1);
    box(m.coping, 0, low, .102, width + .23, .146, .244, a);
    box(m.dark, 0, high, .126, width + .157, .093, .272, a);
    for (const s of both) panel(m.dark, s * width / 6, (low + high) / 2, .114, .055, high - low, a);
  }
}

function elevator(m: Paint, f: Face, h: number, span: number) {
  const w = Math.min(span - .958, 6.873), r = w / 2;
  box(m.brick, 0, h + 1.918, -4.289, w, 3.949, 6.872, f);
  box(m.apron, 0, h + 3.843, -4.341, w + .173, .217, 7.099, f);
  box(m.coping, 0, h + 4.047, -4.364, w + .422, .241, 7.34, f);
  box(m.dark, 0, h + 4.182, -4.337, w + .098, .083, 6.868, f);
  const screen = turn(f, 0, -.81, 0);
  panel(m.grille, 0, h + 2.651, .036, w * .634, 1.086, screen);
  for (const s of both) {
    const end = turn(f, s * r, -4.17, -s * Math.PI / 2);
    for (let j = -1; j <= 1; j++) {
      panel(m.dark, 1.621 * j, h + 2.131, .044, 1.23, 1.659, end);
      panel(m.grille, 1.621 * j, h + 2.147, .069, 1.134, 1.538, end);
    }
    m.metal.strut(f(s * .91 * r, h + 4.12, -1.47), f(s * .91 * r, h + 5.825, -1.47), .049);
    box(m.grille, s * .427 * r, h + 4.427, -4.225, w * .329, .454, 2.612, f);
    top(m.metal, s * r * .427 - .521, s * r * .427 + .519, -5.335, -3.233, h + 4.669, f);
  }
}

function tower(k: Site, m: Paint, h: House) {
  const points = ring(k.outline(h.way)), top = roof(h);
  k.g.extrude({ points }, -.425, top + .425, m.brick.material);
  k.g.extrude({ points }, top - .034, .113, m.metal.material);
  sides(points, (a, b, i, w) => {
    const f = front(a, b);
    const core = h.cores.includes(i), flankWall = h.flanks.includes(i), garden = h.living.includes(i);
    box(m.apron, 0, .137, .041, w + .079, .576, .161, f);
    box(m.coping, 0, first - .114, .027, w + .148, .148, .191, f);
    box(m.brick, 0, top + .373, -.094, w + .112, .864, .207, f);
    box(m.apron, 0, top + .821, -.044, w + .136, .174, .256, f);
    if (h.quiet.includes(i)) return;
    if (core) {
      foyer(m, f, w);
      elevator(m, f, top, w);
    } else ground(m, f, w, !garden);
    if (garden) living(m, f, h, w, i);
    else if (flankWall) flank(m, f, h, w, b[1] > a[1] ? 1 : -1);
    else rear(m, f, h, w, core);
    if (!core && w > 8.816) {
      const width = Math.min(w - 2.194, 10.628);
      box(m.coping, 0, top + .577, -1.248, width, 1.083, .493, f);
      for (const s of both) box(m.brick, s * width * .5, top + .564, -2.293, .264, 1.06, 2.479, f);
      box(m.grille, 0, top + .522, -2.383, width - 1.677, .904, 1.415, f);
      for (let j = -2; j <= 2; j++)
        box(m.dark, j * width / 7, top + 1.003, -2.369, width / 9, .118, 1.216, f);
    }
  });
}

function cluster(parcel: Parcel): ShanghaiSite {
  const colour = parcel === west ? 0xbb795b : parcel === north ? 0xc68866 : parcel === south ? 0xb5745b : 0xc58260;
  return {
    key: parcel.key, ways: parcel.houses.map(h => h.way),
    build(lots, material) {
      const k = block('Shanghai Tan ' + parcel.key.slice('dongjiaduShanghaiTan'.length), parcel.origin, lots, material);
      const m = tanPaint(k, colour);
      for (const h of parcel.houses) tower(k, m, h);
      for (const batch of Object.values(m)) batch.flush();
      return k.group();
    },
  };
}

export const tanWest = cluster(west);
export const tanNorth = cluster(north);
export const tanEast = cluster(east);
export const tanSouth = cluster(south);
