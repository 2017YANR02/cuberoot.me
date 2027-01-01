import type { Material, Mesh } from 'three';
import {
  bearing, door, first, podium, radius, rise, roof, rounded, setback, sill, towers, type Tower,
} from './space-shanghai-banks31-dongjiadu-lanting-plan';
import { course, towerSkin, type Paint } from './space-shanghai-banks31-dongjiadu-lanting-skin';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { zhongfuWay } from './space-shanghai-banks31-dongjiadu-yuelai-plan';
import { block, front, localFace, sides, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export type Site = ReturnType<typeof block>;
export function colours({ g, finish }: Site): Paint {
  const batch = (m: Material) => new Members(g, m);
  return {
    stone: batch(exteriorFinish(finish('Flamed granite', 0x535356, .092, .552, .075), 'cladding')),
    pale: batch(finish('Ivory aluminium', 0xe2d6ba, .379, .362, .055)),
    bronze: batch(finish('Burnished bronze', 0x715e54, .427, .357, .055)),
    iron: batch(finish('Mullions', 0x373338, .448, .328, .052)),
    gold: batch(finish('Satin gold', 0xb08c61, .522, .323, .074)),
    glass: batch(curtain(finish('Residence glazing', 0x6c808e, .432, .196, .001), 'apartment')),
    lobby: batch(curtain(finish('Foyer glazing', 0x647176, .385, .203, .001), 'entrance')),
    rail: batch(architecturalGlass(finish('Glass balustrades', 0xb6c8c6, .358, .207, .001))),
    louvre: batch(exteriorFinish(finish('Louvres', 0x695f56, .376, .438, .053), 'louvre')),
    slab: batch(finish('Soffit', 0x988977, .138, .674, .049)),
    glow: batch(finish('Crown reflectors', 0xd7a459, .324, .427, .882)),
    light: batch(finish('Eaves light', 0xffd38e, .088, .395, 1.813)),
  };
}

// Dark granite columns, bronze reveals and a lit return along the
// entrance canopy. The two units in the longer building have separate doors.
// https://static.goa.com.cn/f1f1fa3f4f0f48678bd5322c6b330f9b.jpg
function porch(m: Paint, t: Tower, u: number) {
  const g = door(t, u), s = t.toSouth ? 1 : -1;
  const f = localFace(u, s * (t.d / 2 - setback), s > 0 ? 0 : Math.PI);
  const w = g.w, reach = g.d, h = g.h;
  box(m.slab, 0, h - .266, reach / 2, w, .42, reach, f);
  box(m.iron, 0, h - .201, reach / 2, w + .122, .279, reach + .056, f);
  box(m.gold, 0, h - .037, reach / 2, w + .184, .083, reach + .143, f);
  panel(m.light, 0, h - .373, reach + .021, w, .051, f);
  box(m.stone, 0, -.144, 1.986, w + .421, .573, 4.029, f);
  for (const side of both) {
    const x = side * 3.342;
    box(m.bronze, x, 1.941, 3.059, .381, 3.794, .369, f);
    for (const y of [.168, 3.631])
      box(m.gold, x, y, 3.059, .477, .192, .445, f);
    jamb(m.stone, f, side * 2.825, .084, h - .041, 1.051, .472, -.051);
    for (const j of [0, 1]) {
      const dx = side * 2.961, v = 1.633 + .727 * j;
      m.light.strut(f(dx, v, .541), f(dx, v + .683, .541), .124, 9);
      for (const y of [v - .01, v + .695]) box(m.gold, dx, y, .538, .172, .047, .196, f);
    }
    panel(m.iron, side * 1.024, 1.886, .167, .098, 3.411, f);
    box(m.gold, side * .131, 1.415, .216, .043, .975, .062, f);
    for (const z of [.716, 2.173, 3.287]) {
      box(m.gold, side * 1.77, h - .469, z, .263, .078, .235, f);
      box(m.light, side * 1.77, h - .502, z, .191, .052, .184, f);
    }
  }
  sheet(m.lobby, f, .145, h - .524, -2.402, 2.402, .129, 0, 0, 4, 1);
  panel(m.iron, 0, 1.587, .154, .077, 2.897, f);
  panel(m.bronze, 0, 3.035, .184, 4.548, .132, f);
  panel(m.gold, 0, .218, .164, 4.522, .163, f);
}

function ground(k: Site, m: Paint, t: Tower) {
  const points = podium(t);
  k.g.extrude({ points }, -.391, .387 + first, m.stone.material);
  sides(points, (a, b, _, w) => {
    const f = front(a, b);
    const n = Math.max(1, Math.round(w / 1.722));
    sheet(m.lobby, f, sill + .191, first - .284, -w / 2, w / 2, .041, 0, 0, n, 1);
    panel(m.iron, 0, 3.39, .126, w + .042, .133, f);
    panel(m.gold, 0, .337, .09, w + .074, .071, f);
    const main = t.toSouth ? a[1] > t.d / 2 - 1 : a[1] < -t.d / 2 + 1;
    for (let j = 0; j < n; j++) {
      const u = w * (j / n - .5);
      if (main && w > 20 && t.cores.some(x => Math.abs(u - x) < 4.065)) continue;
      const solid = w > 3 && j % 4 === 2;
      jamb(solid ? m.stone : m.iron, f, u, .199, first - .235, solid ? .642 : .113, solid ? .367 : .158);
      if (solid) {
        box(m.bronze, u, .242, .194, .809, .297, .483, f);
        box(m.gold, u, first - .431, .171, .783, .102, .536, f);
        panel(m.gold, u, 2.387, .38, .107, 3.995, f);
        if (j % 8 === 2) box(m.light, u, 2.26, .394, .093, 1.061, .083, f);
      }
    }
  });
  for (const u of t.cores) porch(m, t, u);
  k.g.extrude({ points: rounded(t.w, t.d, radius, 5, .207) }, first - .279, .35, m.slab.material);
}

function lifts(m: Paint, f: Face, w: number) {
  const y = roof + .149;
  box(m.slab, 0, y + .773, 0, w, 1.663, 6.141, f);
  box(m.stone, 0, y + 1.628, 0, w + .3, .215, 6.498, f);
  for (const s of both) {
    const x = s * (w * .5 - 1.28);
    box(m.louvre, x, y + 2.062, 0, 2.14, .681, 5.81, f);
    for (let j = -3; j <= 3; j++) top(m.iron, x - .925, x + .925,
      j * .737 - .114, j * .737 + .114, y + 2.431, f);
  }
  for (let i = -2; i <= 2; i++) {
    box(m.stone, 0, y + 1.988, i * 1.127, w - 5.211, .531, 1.004, f);
    box(m.louvre, 0, y + 2.258, i * 1.127, w - 5.366, .156, .873, f);
    for (const s of both)
      box(m.bronze, s * (w / 2 - 2.908), y + 2.331, i * 1.127, .172, .091, .822, f);
  }
}

function crown(k: Site, m: Paint, t: Tower) {
  k.g.extrude({ points: rounded(t.w, t.d, radius, 4, .19) }, roof - .15, .349, m.slab.material);
  const low = roof + .154;
  const rim = rounded(t.w, t.d, radius, 3, 1.105);
  sides(rim, (a, b, _, w) => {
    const f = front(a, b);
    sheet(m.louvre, f, low, rise - .146, -w / 2, w / 2, 0, 0, 0, w, rise - low);
    panel(m.bronze, 0, (low + rise) / 2, .058, w, rise - low, turn(f, 0, -.016, Math.PI));
    for (let j = 0; j < 8; j++) {
      panel(m.glow, 0, low + .176 + .394 * j, .044, w + .012, .228, f);
      box(m.gold, 0, low + .35 + .394 * j, .066, w + .021, .093, .154, f);
    }
    const n = Math.max(1, Math.round(w / 5.145));
    for (let i = 0; i < n; i++) {
      const x = w * (i / n - .5);
      jamb(m.bronze, f, x, low, rise - .114, .189, .189);
      panel(m.pale, x, (low + rise) / 2, .204, .131, rise - low, f);
    }
  });
  course(t, rise, radius, 3, [
    [1.49, -.314, m.slab], [.456, -.314, m.slab],
    [.382, -.228, m.gold], [.382, -.068, m.light], [.462, 0, m.pale],
    [1.428, 0, m.bronze], [1.488, -.328, m.iron],
  ]);
  for (const x of t.cores) {
    const f = localFace(x, 0, 0);
    lifts(m, f, t.cores.length === 2 ? 12.218 : 11.621);
    for (const s of both) {
      const g = turn(f, s * 9.431, 0, Math.PI / 2);
      box(m.stone, 0, low + .283, 0, 6.511, .719, 4.251, g);
      box(m.slab, 0, low + .671, 0, 6.842, .219, 4.531, g);
      for (let i = -1; i <= 1; i++) {
        box(m.iron, i * 2.097, low + .861, 0, 1.987, .217, 3.933, g);
        for (let j = -3; j <= 3; j++)
          top(m.bronze, i * 2.097 - .936, i * 2.097 + .936, j * .523 - .126, j * .523 + .126, low + 1.015, g);
      }
    }
  }
}

export function bake(k: Site, m: Paint, angle: number) {
  for (const batch of Object.values(m)) batch.flush();
  const g = k.group();
  for (const mesh of g.children as Mesh[]) mesh.geometry.rotateY(-angle);
  return g;
}

// These four 29-storey buildings postdate the available OSM building
// layer. The neighbouring way is only a local presence check.
// https://www.goa.com.cn/project/greentown-the-bund-garden
export const lantingTowers: ShanghaiSite[] = towers.map(t => ({
  key: t.key, ways: [], requires: [zhongfuWay],
  build(lots, material) {
    const b = bearing(t);
    const k = block('Lanting ' + t.key.slice('dongjiaduLanting'.length), b.centre, lots, material);
    const m = colours(k);
    ground(k, m, t);
    towerSkin(m, t);
    crown(k, m, t);
    return bake(k, m, b.angle);
  },
}));
