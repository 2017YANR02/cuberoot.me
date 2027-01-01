import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { lantingGarden, lantingServiceWall } from './space-shanghai-banks31-laobaidu-lanting-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import {
  block, front, localFace, panel, planPoint, sides, type Face, type Plan,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

const { key, way, anchor, heading, pool, stone, arch, walls } = lantingGarden;
const axis = localFace(0, 0, heading);
const side = (u: number, v: number, a = 0) => localFace(...planPoint(axis, u, v), heading + a);
const both = [-1, 1] as const;

function kit(site: ReturnType<typeof block>, font: Font) {
  const { g, finish } = site;
  const add = (m: Material) => new Members(g, m);
  const materials = {
    stone: add(exteriorFinish(finish('Paving', 0xbbafa2, .036, .756, .048), 'cladding')),
    ochre: add(exteriorFinish(finish('Yellow sandstone', 0xbc884d, .038, .722, .089), 'cladding')),
    pale: add(finish('Cream paint', 0xe4d8bd, .123, .58, .074)),
    frame: add(finish('Basalt', 0x2c2927, .223, .481, .042)),
    bronze: add(finish('Bronze', 0x765033, .245, .431, .059)),
    pane: add(curtain(finish('Green glazing', 0x4d6b70, .139, .317, .023), 'entrance')),
    green: add(bedding(finish('Garden', 0x465f39, .012, .867, .027))),
    red: add(finish('Crimson', 0x801712, .116, .62, .144)),
    water: add(reflectivePool(finish('Pool water', 0x30555b, .19, .273, .01))),
    lamp: add(finish('Lamps', 0xffe5c1, .093, .334, 1.563)),
  };
  const plant = courtyardTrees(site, 'Shade trees', 0x605082, .013, .576);
  function tree(u: number, v: number, height: number, w: number) {
    plant([...axis(u, -.038, v), height * .354, height * .646, w, w * .95, u - v * .43, 2]);
  }
  function box(m: Members, f: Face, u: number, out: number, y: number, width: number, depth: number, h: number) {
    panel(g, f, [width, h, depth], [u, y + h / 2, out], m.material);
  }
  function slab(m: Members, plan: Plan, y: number, height: number) {
    g.extrude({ points: plan }, y, height, m.material);
  }
  function sign(m: Members, f: Face, text: string, u: number, y: number, d: number, w: number, h: number) {
    printSign(g, f, font, text, [u, y, d], w, h, m.material);
  }
  function done() {
    for (const m of Object.values(materials)) m.flush();
    return site.group();
  }
  return { ...materials, box, tree, slab, sign, g, done };
}
type Kit = ReturnType<typeof kit>;

// Revolved rims and cladding. Omit the centre where a second vessel or
// the planting occupies it, keeping the inner coping visible from above.
function rim(m: Members, f: Face, profile: Plan, cap: boolean, n = 24) {
  const p = ([r, y]: [number, number], i: number) => f(r * Math.cos(i * 2 * Math.PI / n), y, r * Math.sin(i * 2 * Math.PI / n));
  for (let i = 0; i < n; i++) {
    for (let j = 1; j < profile.length; j++) {
      const a = profile[j - 1], b = profile[j];
      m.quad(p(a, i), p(b, i), p(b, i + 1), p(a, i + 1));
    }
    if (cap) {
      const top = profile[profile.length - 1];
      m.triangle(p(top, i), f(0, top[1]), p(top, i + 1));
    }
  }
}

function gateway(k: Kit) {
  const { box, frame, lamp, ochre, pale, bronze } = k;
  for (const [u, left, right] of walls) {
    const f = side(u, (left + right) / 2, Math.PI / 2);
    const width = right - left, count = Math.round(width / 4.173);
    box(ochre, f, 0, 0, -.44, width, .673, 1.799);
    box(frame, f, 0, .019, 1.351, width + .124, .812, .121);
    box(ochre, f, 0, 0, -.421, width + .161, .852, .906);
    box(frame, f, 0, 0, .476, width + .234, .899, .066);
    for (let i = 0; i <= count; i++) {
      const x = width * (i / count - .5);
      box(ochre, f, x, .008, -.429, .743, .811, 2.343);
      box(ochre, f, x, 0, 1.872, .911, .921, .205);
      box(frame, f, x, .416, 1.269, .289, .109, .501);
      sheet(lamp, f, 1.329, 1.72, x - .091, x + .091, .486);
      if (i === count) break;
      const m = x + width / (2 * count);
      for (let j = 0; j < 8; j++) {
        const a = Math.PI * j / 4;
        const at = (t: number, r: number) => f(m + r * Math.sin(t), .989 + r * Math.cos(t), .373);
        pale.strut(at(a, .237), at(a + Math.PI / 4, .237), .058);
        bronze.strut(at(a, .109), at(a, .254), .045);
      }
    }
  }
  // Keep both short flights beside the mapped, level entry path.
  for (const s of both) {
    for (let j = 0; j < 5; j++) {
      const d = 3.521 - j * .081;
      box(k.stone, axis, 5.978 + j * .359, s * (1.523 + d / 2), -.443, .363, d, .513 + j * .064);
    }
  }
}

function rock(k: Kit, f: Face) {
  // Left, right and thickness vary at each split. Leave a smooth strip
  // between the two central ridges for the recessed courtyard name.
  const courses = [
    [.774, -1.083, .826, .419], [1.128, -1.391, .913, .557],
    [1.399, -1.425, 1.234, .498], [1.706, -1.447, 1.217, .498], [1.979, -1.387, 1.313, .498],
    [2.135, -1.083, 1.406, .363], [2.244, -.917, .468, .417],
    [2.434, -.703, .582, .294], [2.573, -.795, .411, .462],
    [2.924, -.547, .048, .231], [3.098, -.361, -.174, .119],
  ];
  const rings = courses.map(([y, l, r, d], i) => {
    const notch = Math.sin(i * 3.416) * .137;
    return [f(l, y, d * .478), f(l * .786, y, d), f(r * .806, y, d), f(r, y + notch, d * .48),
      f(r * .871, y, -d * .656), f(r * .49, y + notch, -d), f(l * .666, y, -d * .91), f(l * .922, y, -d * .56)];
  });
  rings.forEach((ring, i) => {
    for (let j = 0; j < ring.length; j++) {
      const r = (j + 1) % ring.length;
      if (i > 0) {
        const last = rings[i - 1];
        const m = i === 8 || (i + j * 5) % 11 === 0 ? k.stone : k.pale;
        m.quad(last[j], last[r], ring[r], ring[j]);
      }
      if (i === rings.length - 1) k.pale.triangle(ring[j], ring[r], f(-.249, 3.156, 0));
    }
  });
  k.stone.triangle(f(-.571, 1.253, .556), f(.174, 1.449, .504), f(.093, 1.464, .506));
  k.stone.triangle(f(-.821, 1.397, .505), f(-.263, 1.343, .52), f(-.221, 1.366, .521));
  k.stone.triangle(f(.268, 1.882, .503), f(.402, 1.908, .504), f(.938, 2.095, .429));
}

function marker(k: Kit) {
  const { ochre, bronze, green, frame, red, sign } = k;
  const { u, v, radius } = stone;
  const f = side(u, v, Math.PI / 2);
  rim(ochre, f, [[radius, -.434], [radius, .567], [1.82, .694], [1.794, .739]], true);
  rim(frame, f, [[1.943, .539], [1.982, .582], [1.939, .643]], false);
  rim(green, f, [[1.683, .686], [1.634, .834]], true);
  for (let i = 0; i < 57; i++) {
    const a = i * 2.39996, radius = 1.374 + .129 * Math.sin(i);
    const f = side(u + radius * Math.cos(a), v + radius * Math.sin(a), a);
    const height = .961 + .054 * Math.cos(i * 7.719);
    rim(red, f, [[.136, .826], [.179, height - .057], [.081, height]], true, 5);
  }
  rock(k, f);
  const names = ['滨', '江', '兰', '庭'] as const;
  names.forEach((ch, i) => {
    const x = (i - 1.5) * .496;
    if (ch === '庭') glyph(red, f, ch, x, 1.701, .523, .396);
    else sign(red, f, ch, x, 1.701, .523, .386, .397);
  });
  for (const s of both) {
    const x = s * 1.215;
    bronze.strut(f(x, .834, .523), f(x, 1.037, .523), .096);
    k.box(frame, f, x, .521, 1.011, .167, .153, .151);
    sheet(k.lamp, f, 1.042, 1.124, x - .047, x + .047, .61);
  }
}

function pond(k: Kit) {
  const { frame, stone, water, bronze, pale } = k;
  const { u, v, radius } = pool;
  const f = side(u, v);
  rim(frame, f, [[radius - .114, -.438], [radius - .114, .369], [radius, .431], [radius, .517],
    [radius - .18, .522], [radius - .219, .357]], false);
  rim(water, f, [[1.575, .318], [1.575, .431]], true);
  rim(stone, f, [[.316, .405], [.376, .576], [.164, .707], [.143, .794]], true, 12);
  for (let i = 0; i < 8; i++) {
    const p = (r: number, y: number) => f(r * Math.cos(i * Math.PI / 4), y, r * Math.sin(i * Math.PI / 4));
    bronze.strut(p(1.287, .372), p(1.287, .574), .059, 6);
    pale.chain(Array.from({ length: 8 }, (_, j) => {
      const t = j / 7;
      return p(1.287 - 1.022 * t, .578 + .119 * t + 1.702 * t * (1 - t));
    }), .014);
  }
}

function palm(k: Kit, u: number, v: number, h: number) {
  const { bronze, green } = k;
  const f = side(u, v, u - v);
  bronze.strut(f(0, -.439), f(.183, h * .643), .308, 9);
  bronze.strut(f(.183, h * .643), f(.208, h), .247, 9);
  for (let i = 0; i < 7; i++) {
    const t = .692 + .044 * i;
    bronze.strut(f(.189, h * t), f(.19, h * t + .064), .286 + i * .009, 8);
  }
  for (let j = 0; j < 12; j++) {
    const a = 2.39996 * j, rise = (j % 4) / 3;
    const sz = (2.603 - .573 * rise) * h / 5;
    const frond = (t: number, s: number): Vec3 => {
      const r = t * sz, spread = s * .143 * sz * Math.sin(.038 + 3.049 * t);
      const y = t * (1.269 * rise - .613) + 2.641 * t * (1 - t) - .582 * Math.abs(spread);
      return f(.207 + r * Math.cos(a) - spread * Math.sin(a), h + y, r * Math.sin(a) + spread * Math.cos(a));
    };
    for (let i = 0; i < 5; i++) {
      for (const s of both) {
        const t = i / 5, b = (i + 1) / 5;
        const p = frond(t, 0), q = frond(t, s), r = frond(b, s), e = frond(b, 0);
        green.quad(p, q, r, e);
        green.quad(p, e, r, q);
        if (i > 0) {
          const tip = frond(b - .084, s * (1.42 + .157 * Math.sin(j + i)));
          green.triangle(q, tip, r);
          green.triangle(q, r, tip);
        }
      }
    }
  }
}

function arbor(k: Kit) {
  const { box, pale, ochre, green } = k;
  const { u, v, bays, pitch, radius } = arch;
  const point = (i: number, j: number): Vec3 => {
    const a = Math.PI * j / 10;
    return axis(u + pitch * i, 2.238 + radius * Math.sin(a) * .602, v + radius * Math.cos(a));
  };
  for (let i = 0; i <= bays; i++) {
    const x = u + pitch * i;
    for (const s of both) {
      const z = v + s * radius;
      box(ochre, axis, x, z, -.438, .43, .431, .817);
      for (const d of both) pale.strut(axis(x + d * .093, .317, z), axis(x + d * .093, 2.287, z), .057);
      for (let j = 0; j < 7; j++) {
        const y = .377 + j * .268, d = .09 * (j % 2 === 0 ? 1 : -1);
        pale.strut(axis(x + d, y, z), axis(x - d, y + .268, z), .031);
      }
    }
    pale.chain(Array.from({ length: 11 }, (_, j) => point(i, j)), .087);
    if (i === bays) continue;
    for (let j = 0; j <= 10; j += 2) {
      pale.strut(point(i, j), point(i + 1, j), .059);
      if (j === 0 || j === 10 || (i + j) % 3 > 0) {
        const [a, h, b] = point(i, j);
        const [c, , d] = point(i + 1, j);
        green.strut([a, h + .113, b], [c, h + .084, d], .241 + .127 * Math.cos(i + j), 5);
        const z = v + radius * Math.cos(Math.PI * j / 10);
        for (let leaf = 0; leaf < 14; leaf++) {
          const t = (leaf + .5) / 14, q = i * 7.918 + j * 2.61 + leaf * 2.396;
          const along = x + t * pitch, s = Math.sign(z - v);
          const opening = i === 3 && (j === 0 || j === 10) && t > .13 && t < .87;
          const l = opening ? -.114 : .176 + .135 * Math.sin(q) + (j === 0 || j === 10 ? .218 : 0);
          const offset = .191 + .174 * Math.cos(q);
          const top = axis(along, h + .106, z);
          const mid = axis(along + .12 * Math.cos(q), h + .125 - l * .37, z + s * offset);
          const tip = axis(along + Math.sin(q) * .154, h + .017 - l, z + s * (offset + .177));
          for (const a of both) {
            const edge = axis(along + a * (.138 + .05 * Math.sin(q)), h + .048 - l * .48, z + s * (offset + .031));
            green.quad(mid, top, edge, tip);
            green.quad(mid, tip, edge, top);
          }
        }
      }
    }
  }
}

function gardens(k: Kit) {
  const { box, green, tree, stone } = k;
  for (const [x, z, w, d] of [
    [5.26, -14.447, 1.358, 17.651], [5.26, 16.343, 1.358, 13.847],
    [12.284, -12.673, 6.792, 18.176], [25.719, -19.836, 17.733, 7.679],
    [44.539, -18.713, 10.271, 6.473], [19.052, 15.729, 17.783, 8.715],
    [36.92, 11.613, 8.383, 7.481], [49.728, 11.613, 9.672, 7.481],
    [59.113, -14.274, 7.384, 14.371],
  ]) {
    box(stone, axis, x, z, -.444, w, d, .569);
    box(green, axis, x, z, .108, w - .268, d - .273, .134);
    for (const s of both) {
      box(green, axis, x, z + s * (d / 2 - .716), .222, w - 1.117, .623, .156);
    }
  }
  for (const [u, v, h] of [[14.223, -7.028, 5.718], [11.371, -12.556, 5.346],
    [13.841, 13.27, 5.92], [18.273, 14.731, 5.06], [22.777, 15.149, 5.666]]) palm(k, u, v, h);
  for (const [u, v] of [[11.983, -18.864], [19.902, -19.75], [27.623, -19.27], [33.512, -18.461],
    [41.316, -18.07], [49.629, -17.53], [59.636, -18.52], [57.097, -9.787],
    [33.823, 12.022], [38.196, 11.102], [46.414, 10.166], [51.866, 9.761]]) {
    tree(u, v, 8.312 + Math.cos(v), 2.91 + .346 * Math.sin(u));
  }
}

// Small detached building beside the east drive. The street map supplies
// its folded outline, but the storey count and cladding are estimates.
function eastWing(k: Kit, plan: Plan) {
  const { box, slab, pane, frame, stone, pale, bronze } = k;
  const h = 8.043;
  slab(stone, plan, -.437, h + .433);
  slab(pale, plan, h - .027, .261);
  sides(plan, (a, b, _, w) => {
    const f = front(a, b);
    const entry = w > 10.9 && f(0, 0, 1)[2] < f(0, 0)[2];
    const n = Math.max(2, Math.floor(w / 1.301)), l = -w / 2 + .32, r = -l;
    sheet(pane, f, entry ? .201 : .951, 3.54, l, r, .046, 0, 0, n, 1);
    sheet(pane, f, 4.747, 7.069, l, r, .047, 0, 1, n, 2);
    box(bronze, f, 0, .114, 3.657, w, .287, .227);
    box(frame, f, 0, .102, 7.132, w, .232, .139);
    box(frame, f, 0, .034, h + .161, w, .143, .407);
    for (let j = 0; j <= n; j++) {
      const u = l + j * (r - l) / n;
      frame.strut(f(u, .233, .052), f(u, 7.152, .052), .081);
    }
    if (entry) {
      box(bronze, f, 0, .739, 3.562, 3.989, 1.464, .148);
      box(k.lamp, f, 0, 1.249, 3.541, 3.673, .122, .042);
      for (const s of both) bronze.strut(f(.146 * s, .757, .184), f(.146 * s, 1.654, .184), .039);
    }
  });
}

export const lantingCourt: ShanghaiSite = {
  key, ways: [way],
  build(lots, material, font) {
    const site = block('Binjiang Lanting Garden', anchor, lots, material);
    const k = kit(site, font);
    eastWing(k, lantingServiceWall(site.outline(way), anchor[0]));
    gateway(k);
    marker(k);
    pond(k);
    arbor(k);
    gardens(k);
    return k.done();
  },
};
