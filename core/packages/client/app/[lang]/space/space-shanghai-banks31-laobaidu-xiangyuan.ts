import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { xiangyuanGate } from './space-shanghai-banks31-laobaidu-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import {
  between, block, front, length, localFace, panel, planPoint,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Xiangyuan, Lane 1228 Puming Road. Only the six western footprints.
// https://news.lianjia.com/sh/xiaoqu/5011000017300.html
// https://sh.jiwu.com/loupan/168621.html
const housing = [
  { key: 'tangqiaoXiangyuanWest', way: 369549479, name: 'West', h: 51.4, floors: 15, origin: [932.2, 4150.1] },
  { key: 'tangqiaoXiangyuanMiddle', way: 369549469, name: 'Middle', h: 51.2, floors: 15, origin: [992.8, 4161.1] },
  { key: 'tangqiaoXiangyuanEast', way: 369549461, name: 'East', h: 51.4, floors: 15, origin: [1047.6, 4163.4] },
  { key: 'tangqiaoXiangyuanCourt', way: 369549488, name: 'Court', h: 48, floors: 15, origin: [1020.8, 4212.9] },
  { key: xiangyuanGate.key, way: 369549440, name: 'Gate', h: 21.87, floors: 6, origin: [1020.1, 4255.7] },
  { key: 'tangqiaoXiangyuanSouth', way: 369549388, name: 'South', h: 19.76, floors: 6, origin: [1027.3, 4293.8] },
] as const;
const both = [-1, 1] as const;
const slab = .287, grade = .124;

function kit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const batch = (m: Material) => new Members(g, m);
  const materials = {
    masonry: batch(exteriorFinish(finish('Grey brick', 0x77716e, .016, .808, .028), 'cladding')),
    stone: batch(exteriorFinish(finish('Light grey render', 0xaaa69d, .013, .788, .022), 'cladding')),
    frame: batch(exteriorFinish(finish('White window sashes', 0xe0dcd1, .268, .472, .037), 'aluminium')),
    pane: batch(curtain(finish('House windows', 0x676d70, .169, .321, .005), 'apartment')),
    steel: batch(finish('Blackened rails', 0x343836, .42, .348, .028)),
    hall: batch(curtain(finish('Entrance glazing', 0x4b5858, .311, .292, .011), 'entrance')),
    clear: batch(architecturalGlass(finish('Guard glass', 0x5b795e, .233, .194, .003))),
    lamp: batch(outlineLight(finish('Door lights', 0xffe4b6, .116, .267, 1.928))),
    walk: batch(exteriorFinish(finish('Entry pavers', 0xb0a396, .029, .727, .037), 'cladding')),
    green: batch(bedding(finish('Courtyard planting', 0x4c5636, .034, .881, .026))),
  };
  const plant = courtyardTrees(site, 'Garden trees', 0x615b85, .012);
  function tree(f: Face, u: number, v: number, height: number, kind = 2) {
    plant([...f(u, grade, v), height * .33, height * .67, height * .349, height * .311, u + v, kind]);
  }
  function box(m: Members, f: Face, u: number, v: number, bottom: number, w: number, depth: number, h: number) {
    panel(g, f, [w, h, depth], [u, bottom + h / 2, v], m.material);
  }
  function done() {
    for (const m of Object.values(materials)) m.flush();
    return site.group();
  }
  return { ...materials, g, box, tree, done };
}
type Kit = ReturnType<typeof kit>;

function floorplate([a, b, c, d]: Plan, floors: number, height: number) {
  const span = (length(a, b) + length(c, d)) / 2;
  const depth = (length(b, c) + length(d, a)) / 2;
  const angle = Math.atan2(b[1] + c[1] - a[1] - d[1], b[0] + c[0] - a[0] - d[0]);
  const axis = localFace(...between(between(a, c, .5), between(b, d, .5), .5), angle);
  const tall = floors > 6, top = tall ? height - 5.421 : Math.min(18.518, height - 1.013);
  const pitch = (top - slab) / floors;
  return { axis, span, depth, top, pitch, floors, height, tall,
    north: front(a, b), south: front(c, d), ends: [front(b, c), front(d, a)] };
}
type House = ReturnType<typeof floorplate>;

function sash(k: Kit, f: Face, y: number, u: number, w: number, h: number, out: number, lights = 2) {
  const l = u - w / 2, r = u + w / 2;
  sheet(k.frame, f, y - .116, y + h + .079, l - .087, r + .087, out);
  sheet(k.pane, f, y, y + h, l, r, out + .062, 0, 0, lights, 1);
  if (w > 1.16) sheet(k.frame, f, y + h * .461, y + h * .461 + .072, l, r, out + .099);
}

function bay(k: Kit, house: House, u: number, w: number, projection: number) {
  const { pane, frame, masonry, stone } = k;
  const { top, pitch, floors, south: f } = house;
  const half = w / 2;
  // The long edge is split into three sashes. Two short glazed returns
  // and the splayed end panes wrap back to the brick wall.
  const outline: Plan = [[-half, .061], [-half, projection * .789], [-half * .41, projection],
    [half * .41, projection], [half, projection * .789], [half, .061]];
  let uv = 0;
  for (let i = 1; i < outline.length; i++) {
    const [x, z] = outline[i - 1], [p, q] = outline[i];
    const A = (h: number, m = 1) => f(u + x * m, h, z * m);
    const B = (h: number, m = 1) => f(u + p * m, h, q * m);
    const n = i === 3 ? 3 : i === 2 || i === 4 ? 2 : 1;
    pane.quad(B(slab), B(top), A(top), A(slab), uv + n, 0, uv, floors);
    uv += n;
    frame.strut(A(slab, 1.012), A(top, 1.012), .101);
    for (let j = 0; j <= floors; j++) {
      const y = slab + j * pitch;
      const high = j === 0 || j === floors ? .377 : .249;
      frame.quad(A(y - high, 1.04), B(y - high, 1.04), B(y, 1.04), A(y, 1.04));
      if (!j) continue;
      const sill = y - pitch + .624;
      if ((j + Math.round(u * 11)) % 3 === 0)
        stone.quad(A(y - pitch, 1.012), B(y - pitch, 1.012), B(sill, 1.012), A(sill, 1.012));
      stone.quad(A(sill - .081, 1.027), B(sill - .081, 1.027), B(sill, 1.027), A(sill, 1.027));
    }
    stone.triangle(A(top), B(top), f(u, top, .031));
    masonry.triangle(B(slab - .372), A(slab - .372), f(u, slab - .372, .031));
  }
}

function longFront(k: Kit, house: House) {
  const { south, span, pitch, floors, top } = house;
  for (const s of both) {
    for (const [step, width, d] of [[.075, .117, 1.341], [.229, .138, 1.869], [.414, .124, 1.533]])
      bay(k, house, span * s * step, span * width, d);
    for (const frac of [.148, .325]) {
      const centre = s * frac * span;
      for (let i = 0; i < floors; i++) {
        const y = slab + i * pitch;
        sash(k, south, y + .71, centre, 1.169, 1.564, .081);
        if (i % 3 === 1 && frac > .3) {
          k.box(k.stone, south, centre, .226, y + .117, .981, .536, .529);
          sheet(k.steel, south, y + .22, y + .53, centre - .42, centre + .42, .523);
        }
      }
    }
  }
  for (let i = 0; i < floors; i++) {
    const y = slab + i * pitch;
    sash(k, south, y + .819, 0, .757, 1.308, .089, 1);
  }
  k.box(k.frame, south, 0, .089, top - .361, span + .477, .669, .327);
}

function stairTower(k: Kit, h: House, sign: number) {
  const { stone, masonry, frame, steel, pane, box } = k;
  const { north: f, height, top, pitch, floors, span } = h;
  const u = sign * span * .202;
  const lip = slab + 12 * pitch;
  box(stone, f, u, .849, -.349, 3.482, 2.663, lip + .346);
  box(masonry, f, u, .559, lip, 3.143, 2.333, height - lip);
  box(frame, f, u, .719, lip - .19, 3.686, 3.119, .291);
  for (let j = 0; j < floors + 1; j++) {
    const y = slab + j * pitch, z = j < 12 ? 2.214 : 1.763;
    sash(k, f, y + .756, u, 1.526, 1.184, z);
    if (j % 3 === 1) {
      const x = u + sign * 1.149;
      box(frame, f, x, z + .183, y + .34, .831, .607, .591);
      sheet(steel, f, y + .461, y + .811, x - .306, x + .306, z + .501);
    }
  }
  box(steel, f, u, .568, height, 3.211, 2.404, .135);
  box(masonry, f, u, -1.63, top, 5.492, 3.239, 3.695);
  sheet(pane, f, top + .395, top + 3.03, u - 2.529, u + 2.529, .061, 0, 0, 4);
  // Perforated roof blades and television aerials above the stair head.
  const p = u + 3.359 * sign;
  for (let j = 0; j < 6; j++) box(frame, f, p, 1.287 - .867 * j, height - .718, 5.431, .221, .173);
  for (const s of both)
    box(stone, f, p + s * 2.594, -.881, height - .921, .287, 4.741, .254);
  steel.strut(f(u, height, .334), f(u, height + 1.541, .334), .099);
  steel.strut(f(u - 1.849 * sign, top + 3.625, -1.573),
    f(u - 1.849 * sign, height + .489, -1.573), .114);
}

function longBack(k: Kit, h: House) {
  const { north, span, pitch, top, floors } = h;
  const { masonry, steel, pane, frame, stone, box, clear } = k;
  for (const s of both) {
    stairTower(k, h, s);
    const u = s * span;
    const edge = .458 * u;
    box(stone, north, edge, .366, slab, .087 * span, 1.592, top - slab);
    sheet(pane, north, slab, top - .027, edge - 1.454, edge + 1.454, 1.207, 0, 0, 3, floors);
    for (const d of both) box(frame, north, edge + 1.488 * d, 1.176, slab, .111, .152, top - slab);
    for (let j = 0; j < floors; j++) {
      const y = slab + j * pitch, x = .361 * u, centre = .127 * u;
      sash(k, north, y + .717, u * .278, 1.183, 1.327, .143);
      sash(k, north, y + .691, u * .042, 1.419, 1.438, .161);
      sash(k, north, y + .574, centre, 2.717, 1.886, .137, 3);
      box(frame, north, edge, .642, y + pitch - .287, .089 * span, 1.459, .29);
      const open = (j + (s < 0 ? 2 : 0)) % 4 === 0;
      sheet(pane, north, y, y + pitch, x - 1.569, x + 1.569, open ? .159 : .924, 0, 0, 3);
      box(stone, north, x, .592, y, 3.812, 1.323, .237);
      sheet(steel, north, y + .992, y + 1.086, x - 1.787, x + 1.787, 1.183);
      sheet(clear, north, y + .19, y + .991, x - 1.788, x + 1.788, 1.171);
      for (let p = -3; p <= 3; p++)
        sheet(steel, north, y + .212, y + 1.036, x + p * .494 - .027, x + p * .494 + .027, 1.19);
      if ((j + Math.round(u)) % 4 === 0) {
        box(frame, north, edge, 1.412, y + .338, .98, .496, .653);
        sheet(steel, north, y + .431, y + .864, edge - .359, edge + .359, 1.713);
      }
      for (const d of both) {
        const v = x + d * 1.749;
        frame.strut(north(v, y, 1.169), north(v, y + pitch, 1.169), .115);
      }
    }
    box(stone, north, edge, .524, top - .049, .098 * span, 2.183, .491);
    box(frame, north, edge, .487, top + .442, .109 * span, 2.49, .219);
  }
  for (let i = 1; i < floors - 1; i++) {
    const y = slab + i * pitch;
    sheet(steel, north, y + .518, y + pitch - .176, -.683, .683, .159);
    box(masonry, north, 0, .183, y + .186, 1.551, .28, .672);
    box(frame, north, 0, .192, y + .852, 1.592, .361, .132);
  }
  for (const j of [8, 12]) {
    const y = slab + j * pitch;
    box(masonry, north, 0, .741, y - .376, span * .374, 2.407, .365);
    box(stone, north, 0, 1.821, y - .017, span * .386, .293, 1.189);
    box(frame, north, 0, 1.824, y + 1.143, span * .39, .363, .132);
  }
  box(masonry, north, 0, -.097, top, 17.024, 2.012, 1.535);
  sheet(pane, north, top + .19, top + 1.431, -7.633, 7.633, .976, 0, 0, 12);
  box(frame, north, 0, -.119, top + 1.535, 17.373, 2.458, .143);
}

function sides(k: Kit, h: House) {
  const { ends, depth, pitch, top, floors, tall } = h;
  for (const f of ends) {
    if (tall) {
      for (let j = 0; j < floors; j++) {
        const y = slab + j * pitch;
        for (const s of both) sash(k, f, y + .886, depth * .125 * s, .816, .964, .146, 1);
      }
      k.box(k.frame, f, 0, .091, slab + 12 * pitch - .313, depth + .239, .388, .238);
    }
    for (const s of both) {
      const u = s * (depth / 2 - .514);
      k.box(k.stone, f, u, .091, -.304, 1.193, .383, top + .361);
      k.box(k.frame, f, u - s * .654, .229, .273, .154, .194, top - .412);
    }
    k.box(k.frame, f, 0, .142, top - .184, depth + .624, .536, .213);
  }
}

function terrace(k: Kit, h: House) {
  const { axis, span, depth, top, tall, height } = h;
  const { walk, stone, steel, pane, frame, box } = k;
  box(walk, axis, 0, 0, top - .018, span + .297, depth + .312, .133);
  for (const s of both) {
    box(stone, axis, 0, s * depth / 2, top, span, .198, .552);
    box(stone, axis, s * span / 2, 0, top, .199, depth - .194, .555);
    const x = span * .313 * s;
    if (tall) {
      box(stone, axis, x, .597, top + .063, 4.116, 3.437, 1.998);
      sheet(pane, axis, top + .319, top + 1.741, x - 1.658, x + 1.658, 2.344, 0, 0, 3);
      box(frame, axis, x, .661, top + 2.061, 4.518, 3.829, .163);
      for (let j = 0; j < 2; j++) {
        const u = s * (3.664 - j * 2.256);
        box(steel, axis, u, .948, top + .112, 1.987, 2.987, .412);
        for (let t = -1; t <= 1; t++)
          box(frame, axis, u, .948 + t * .834, top + .517, 1.835, .379, .087);
      }
    } else {
      const w = span * .385, u = s * span * .238, rise = height - top;
      box(stone, axis, u, -.127, top, w, depth * .676, rise);
      box(frame, axis, u, -.154, height, w + .612, depth * .718, .187);
      for (const d of both) {
        const f = d < 0 ? h.north : h.south;
        sheet(pane, f, top + .206, height - .164, u - w * .411, u + w * .411, -.145 * depth, 0, 0, 10);
        box(steel, f, u, -.127 * depth, top + .258, w * .857, .184, .074);
      }
    }
  }
}

function walkup(k: Kit, h: House) {
  const { south: f, north, span, pitch, top, floors } = h;
  const { stone, steel, pane, frame, clear, box } = k;
  for (const s of both) {
    for (const fraction of [.119, .377]) {
      const x = s * span * fraction, width = span * .111;
      const l = x - width / 2, r = x + width / 2;
      for (let j = 0; j < floors; j++) {
        const y = slab + pitch * j;
        const open = j % 3 === (s > 0 ? 1 : 2);
        sheet(pane, f, y + .163, y + pitch - .173, l, r, open ? .142 : 1.331, 0, 0, 4);
        box(frame, f, x, .776, y - .056, width + .637, 1.809, .316);
        for (const side of both) {
          const u = x + side * (width / 2 + .095);
          box(stone, f, u, .707, y + .257, .24, 1.55, pitch - .282);
        }
        sheet(clear, f, y + .251, y + 1.051, l, r, 1.548);
        box(steel, f, x, 1.567, y + 1.047, width + .272, .105, .091);
        for (let i = -4; i <= 4; i++) {
          const u = x + width * i / 9;
          steel.strut(f(u, y + .216, 1.576), f(u, y + 1.051, 1.576), .052);
        }
        sash(k, north, y + .694, x, 2.217, 1.577, .162, 3);
        if (j % 2 === 1) {
          box(stone, north, x, .264, y - .021, .878, .662, .639);
          sheet(steel, north, y + .116, y + .549, x - .36, x + .36, .617);
        }
      }
      box(frame, f, x, .749, top - .14, width + .741, 1.977, .316);
    }
    for (let i = 0; i < floors; i++) {
      const y = slab + pitch * i;
      sash(k, f, y + .661, s * span * .249, 2.231, 1.589, .153, 3);
      if (i) sash(k, north, y + .759, s * span * .249, 1.468, 1.318, .147);
      sash(k, f, y + .672, s * span * .028, 1.126, 1.463, .163, 2);
    }
  }
}

function porch(k: Kit, h: House, u: number) {
  const f = h.north, w = h.tall ? 4.824 : 3.829;
  const { stone, steel, frame, hall, lamp, box } = k;
  box(steel, f, u, .193, grade, w, .879, 2.917);
  sheet(hall, f, grade + .174, 2.792, u - w * .41, u + w * .41, .663, 0, 0, 4);
  box(frame, f, u, .774, grade + .155, .069, .132, 2.515);
  for (const side of both) {
    const x = u + side * (w / 2 - .251);
    box(stone, f, x, .549, grade, .626, 1.489, 2.806);
    box(frame, f, x, .531, grade, .793, 1.647, .438);
    box(lamp, f, x, 1.325, 1.136, .147, .112, .907);
    box(steel, f, u + side * .137, .867, .984, .076, .165, .856);
    box(frame, f, u + side * w * .236, .735, grade + .236, .106, .136, 2.498);
  }
  box(stone, f, u, 1.221, 2.843, w + .593, 2.736, .303);
  box(frame, f, u, 1.271, 3.128, w + .752, 2.891, .136);
  box(lamp, f, u, 2.081, 2.751, w * .741, .137, .097);
  if (!h.tall) {
    const d = 2.554, rise = 4.341;
    stone.triangle(f(u - w / 2, 3.231, d), f(u + w / 2, 3.231, d), f(u, rise, d));
    for (const s of both) {
      frame.strut(f(u + s * w * .575, 3.161, d), f(u, rise + .031, d), .228);
      const x = u + s * w * .539;
      if (s > 0) steel.quad(f(u, rise, d), f(x, 3.191, d), f(x, 3.191), f(u, rise));
      else steel.quad(f(x, 3.191, d), f(u, rise, d), f(u, rise), f(x, 3.191));
    }
  }
  box(k.walk, f, u, 1.047, -.419, w + .591, 2.282, .766);
  box(k.walk, f, u, 2.435, -.376, w + .79, .677, .62);
  box(steel, f, u, 1.457, .339, w * .621, 1.071, .031);
}

function garden(k: Kit, h: House) {
  const { north: f, span, tall } = h;
  const { box, walk, green, steel, lamp, tree } = k;
  box(walk, f, 0, 5.486, -.414, span + .665, 11.089, .533);
  box(steel, f, 0, 9.728, .107, span + .236, .127, .025);
  for (const s of both) {
    const x = span * .381 * s, centre = span * .124 * s;
    for (const u of [x, centre]) {
      box(green, f, u, 3.851, .115, span * .143, 4.257, .158);
      box(green, f, u, 5.641, .262, span * .145, .668, .589);
      box(steel, f, u, 6.459, .116, .191, .188, .582);
      box(lamp, f, u, 6.459, .698, .182, .176, .217);
    }
    tree(f, x, 4.204, 6.761 + s * .634, s < 0 ? 1 : 2);
    if (tall) tree(f, centre, 3.289, 5.996 - s * .417, s > 0 ? 8 : 1);
    const edge = span / 2 - 3.193;
    box(green, h.south, s * edge, 3.136, -.408, 5.713, 1.286, .937);
    const u = span * .283 * s;
    box(walk, h.south, u, 6.673, -.412, 5.742, 3.068, .639);
    box(green, h.south, u, 6.673, .213, 5.58, 2.94, .399);
    tree(h.south, u, 6.617, 7.746 + .513 * s, s < 0 ? 2 : 8);
    for (const x of [u - 2.117, u + 1.637])
      box(green, h.south, x, 6.531, .595, 1.114, 1.726, .529);
  }
  box(walk, h.south, 0, 2.461, -.418, span + .463, 5.182, .535);
  box(green, h.south, 0, 2.91, -.412, span * .54, 1.478, 1.067);
  tree(h.south, span * .128, 3.404, 6.831, 1);
  if (tall) tree(h.south, -span * .142, 3.414, 7.123, 2);
  if (tall) porch(k, h, 0);
  else for (const s of both) porch(k, h, span * .249 * s);
}

function arch(k: Kit, f: Face) {
  const { frame, steel, hall, box } = k;
  const r = 1.591, y = 4.236;
  sheet(hall, f, .702, y, -r, r, .089, 0, 0, 4, 2);
  box(frame, f, 0, .217, .628, 3.697, .402, .177);
  box(frame, f, 0, .196, y - .089, 3.432, .207, .171);
  for (const s of both) box(frame, f, s * (r + .084), .201, .724, .181, .236, y - .725);
  for (const j of [-1, 0, 1]) box(frame, f, .806 * j, .152, .727, .089, .122, y - .729);
  const station = (j: number, d: number, z: number) => f(d * Math.cos(j * Math.PI / 16), y + d * Math.sin(j * Math.PI / 16), z);
  for (let j = 0; j < 16; j++) {
    hall.triangle(f(0, y, .089), station(j, r, .089), station(j + 1, r, .089));
    frame.quad(station(j, r, .321), station(j, r + .211, .321),
      station(j + 1, r + .211, .321), station(j + 1, r, .321));
    frame.quad(station(j, r + .211, 0), station(j + 1, r + .211, 0),
      station(j + 1, r + .211, .321), station(j, r + .211, .321));
    if (j && j % 4 === 0) frame.strut(f(0, y, .148), station(j, r, .148), .126);
  }
  box(steel, f, 0, .222, 1.886, 3.089, .098, .078);
}

function gateway(k: Kit, origin: Point, font: Font) {
  const { centre, bearing, offset, width, depth, post, island, radius } = xiangyuanGate;
  const { masonry, stone, steel, frame, green, lamp, walk, box } = k;
  const f = localFace(centre[0] - origin[0], centre[1] - origin[1], bearing);
  const outer = depth / 2;
  box(walk, f, 0, -8.65, -.412, 26.869, 34.013, .543);
  const apron: Plan = [[1049, 4225.1], [1049.6, 4237.2], [1037.3, 4237.7], [996.9, 4228.2],
    [998.6, 4222.1], [1037.8, 4231], [1047.1, 4226]];
  k.g.extrude({ points: apron.map(([x, z]) => [x - origin[0], z - origin[1]]) }, -.42, .526, walk.material);
  for (const s of both) {
    const u = s * offset;
    box(masonry, f, u, 0, -.42, width, depth, 7.077);
    box(stone, f, u, 0, 6.657, width + .623, depth + .654, .368);
    box(frame, f, u, 0, 7.025, width + 1.062, depth + 1.075, .184);
    const x = (a: number, b: number) => f(u + (width / 2 + .278) * a, 7.209, (outer + .275) * b);
    const cap = f(u, 8.746, 0);
    for (const n of both) {
      steel.triangle(x(-n, n), x(n, n), cap);
      steel.triangle(x(n, n), x(n, -n), cap);
    }
    for (const angle of [0, s * Math.PI / 2, Math.PI]) {
      const a = angle === Math.PI ? -outer : angle === 0 ? outer : 0;
      const [px, pz] = planPoint(f, a ? u : u - s * width / 2, a);
      arch(k, localFace(px, pz, bearing + angle));
    }
    const g = s * post;
    box(masonry, f, g, 0, -.419, 1.278, 1.118, 3.147);
    box(stone, f, g, 0, 2.728, 1.436, 1.253, .229);
    box(frame, f, g, 0, 2.957, 1.551, 1.356, .124);
    box(lamp, f, g, .625, 1.118, .448, .14, .756);
    box(steel, f, g, .598, 2.192, 1.096, .122, .423);
    printSign(k.g, f, font, '1228', [g, 2.397, .691], .898, .287, frame.material);
    for (let j = 0; j < 6; j++) {
      const t = g + s * (.707 + .206 * j);
      steel.strut(f(t, .217, 0), f(t, 1.792, 0), .092);
      for (const a of both) frame.strut(f(t, .979 + a * .627, .07), f(t + .213 * s, .979 - a * .627, .07), .049);
    }
    box(green, f, u, -13.77, -.301, 3.778, 19.851, .816);
    box(green, f, u, 5.26, -.302, 4.427, 3.936, 1.282);
    box(steel, f, u - s * 1.833, 5.29, .781, .328, .331, .971);
    box(lamp, f, u - s * 1.833, 5.29, 1.752, .316, .317, .351);
    for (const d of [-7.65, -14.99, -21.09]) k.tree(f, u, d, 7.11 + .65 * Math.cos(d), 5);
    box(stone, f, s * 3.263, 3.661, .117, 2.247, .174, .048);
    frame.strut(f(s * 3.263, .159, 2.424), f(s * 3.263, .159, 5.697), .081, 4, .134);
    for (let j = 0; j < 8; j++)
      box(masonry, f, 4.361 * s, -8.129 + 1.702 * j, .121, .099, .971, .022);
    for (let j = 0; j < 3; j++) box(stone, f, 2.29 * s, 6.354 + j * .441, .122, 4.403, .216, .03);
  }
  const circle = (r: number) => Array.from({ length: 16 }, (_, j) =>
    planPoint(f, r * Math.sin(j * Math.PI / 8), island - r * Math.cos(j * Math.PI / 8)));
  k.g.extrude({ points: circle(radius) }, -.421, .988, stone.material);
  k.g.extrude({ points: circle(radius - .171) }, .564, .421, green.material);
  // The entrance roundel has two contrasting bands of paving.
  for (const r of [radius + .753, radius + 2.971]) {
    for (let j = 0; j < 32; j++) {
      const pt = (i: number, d: number) =>
        f(d * Math.sin(i * Math.PI / 16), .147, island - d * Math.cos(i * Math.PI / 16));
      masonry.quad(pt(j, r), pt(j + 1, r), pt(j + 1, r + .248), pt(j, r + .248));
    }
  }
  for (const [x, z, r, h, shift] of [[-.664, -.17, 1.041, 3.012, .134], [.547, -.084, .834, 3.84, -.627],
    [.264, .761, .749, 2.118, .299]]) {
    const point = (j: number, level: number) => {
      const n = j % 9, t = level / 5;
      const a = n * Math.PI * 2 / 9 + .171 * level;
      const w = r * (1 - .631 * t) * (1 + .274 * Math.sin(1.728 * n + h * level));
      const y = .917 + (h - 1.138) * t + .146 * Math.cos(n + 3.127 * level);
      return f(x + w * Math.sin(a) + t * shift, y, island + z - w * Math.cos(a));
    };
    for (let j = 0; j < 9; j++) {
      for (let p = 0; p < 5; p++) {
        const m = (p + j) % 5 === 2 ? masonry : stone;
        m.quad(point(j, p), point(j, p + 1), point(j + 1, p + 1), point(j + 1, p));
      }
      stone.triangle(point(j, 5), f(x + shift, h, island + z), point(j + 1, 5));
    }
  }
}

export const xiangyuanSites: ShanghaiSite[] = housing.map(({ key, way, origin, floors, name, h }) => ({
  key, ways: [way],
  build(lots, material, font) {
    const anchor: Point = [...origin];
    const site = block('Xiangyuan ' + name, anchor, lots, material);
    const k = kit(site);
    const lot = floorplate(site.outline(way), floors, h);
    k.box(k.masonry, lot.axis, 0, 0, -.424, lot.span, lot.depth, lot.top + .424);
    k.box(k.stone, lot.axis, 0, 0, -.412, lot.span + .341, lot.depth + .381, slab + .427);
    if (lot.tall) {
      longFront(k, lot);
      longBack(k, lot);
    } else walkup(k, lot);
    sides(k, lot);
    terrace(k, lot);
    garden(k, lot);
    if (key === xiangyuanGate.key) gateway(k, anchor, font);
    return k.done();
  },
}));
