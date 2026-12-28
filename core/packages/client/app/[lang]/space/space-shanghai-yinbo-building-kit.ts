import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, front, length, offsetPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';

export const floor = .231, second = 4.23, third = 7.68, pitch = 3.04;
export const roof = third + 8 * pitch;
export const pair = [-1, 1] as const;
export const run = (n: number) => Array.from({ length: n }, (_, i) => i);
export type Street = 'wusong' | 'bend' | 'tiantong' | 'east' | 'fude';
export type Edge = {
  name: Street;
  face: Face;
  width: number;
  bays: number;
  breaks: number[];
};

export function shift(f: Face, x: number, depth = 0): Face {
  return (u, y, d = 0) => f(x + u, y, d + depth);
}

// Lateral dimensions increase to the right when seen from the pavement.
// Keep the unit UV rectangle on each pane for the Bund window shader.
export function plane(m: Members, f: Face, a: number, b: number, bottom: number, top: number,
  d: number, upper = d) {
  m.quad(f(b, bottom, d), f(b, top, upper), f(a, top, upper), f(a, bottom, d));
}

// Continuous returns on the rounded corner. The planar sections share
// mitres, at the original OSM vertices, with the floor and roof plates.
export function strip(m: Members, e: Edge, a: number, b: number, low: number, high: number,
  depth: number, upper = depth) {
  for (const x of e.breaks) {
    if (x <= a + .0001 || x >= b - .0001) continue;
    plane(m, e.face, a, x, low, high, depth, upper);
    a = x;
  }
  plane(m, e.face, a, b, low, high, depth, upper);
}

export function lip(m: Members, e: Edge, a: number, b: number, low: number, high: number,
  depth: number, root = 0) {
  strip(m, e, a, b, low, low, root, depth);
  strip(m, e, a, b, low, high, depth);
  strip(m, e, a, b, high, high, depth, root);
}

export function jambs(m: Members, f: Face, a: number, b: number, low: number, high: number,
  d: number, root = 0) {
  m.quad(f(a, low, d), f(a, high, d), f(a, high, root), f(a, low, root));
  m.quad(f(b, low, root), f(b, high, root), f(b, high, d), f(b, low, d));
}

export function bar(m: Members, f: Face, u: number, y: number, z: number, w: number, h: number, t: number) {
  const a = u - w / 2, b = u + w / 2, c = y - h / 2, d = y + h / 2;
  const front = z + t / 2, back = z - t / 2;
  const p = f(a, c, front), q = f(b, c, front), r = f(b, d, front), s = f(a, d, front);
  const v = f(a, c, back), x = f(b, c, back), y1 = f(b, d, back), z1 = f(a, d, back);
  m.quad(q, r, s, p);
  m.quad(v, z1, y1, x);
  m.quad(x, y1, r, q);
  m.quad(p, s, z1, v);
  m.quad(y1, z1, s, r);
  m.quad(q, p, v, x);
}

// The northwest round is not a quarter-circle. Interpolate its five survey
// points, using the two street directions as the first and last tangents.
function footprint(p: Plan) {
  const segment = (i: number, t: number): Point => {
    const a = p[i], b = p[i + 1], h = length(a, b) / 3;
    const tangent = (j: number): Point => {
      const from = p[j === 6 ? j : j - 1], to = p[j === 2 ? j : j + 1];
      const k = h / length(from, to);
      return [(to[0] - from[0]) * k, (to[1] - from[1]) * k];
    };
    const [ax, az] = tangent(i), [bx, bz] = tangent(i + 1);
    const left: Point = [a[0] + ax, a[1] + az], right: Point = [b[0] - bx, b[1] - bz];
    const mid = between(left, right, t);
    return between(between(between(a, left, t), mid, t), between(mid, between(right, b, t), t), t);
  };
  const arc = run(20).map(i => segment(2 + Math.floor(i / 5), (i % 5) / 5));
  const ring = [p[0], p[1], ...arc, p[6], p[7]];
  const chain = [ring[ring.length - 1], ...ring, ring[0]];
  const out = (i: number, d: number) => offsetPoint(chain, i + 1, -d);
  const offset = (d: number) => ring.map((_, i) => out(i, d));
  function edge(name: Street, start: number, end: number, bays: number): Edge {
    const indices = run(end - start + 1).map(i => (end - i) % ring.length);
    const stations = [0];
    for (let j = 1; j < indices.length; j++) {
      stations.push(stations[j - 1] + length(ring[indices[j - 1]], ring[indices[j]]));
    }
    const width = stations[stations.length - 1];
    const line = front(ring[start], ring[end % ring.length]);
    const face: Face = (u, y, d = 0) => {
      if (indices.length === 2 && u > .00001 && u < width - .00001) return line(u - width / 2, y, d);
      let j = 1;
      while (j < stations.length - 1 && u > stations[j]) j++;
      const t = (u - stations[j - 1]) / (stations[j] - stations[j - 1]);
      const [x, z] = between(out(indices[j - 1], d), out(indices[j], d), t);
      return [x, y, z];
    };
    return { name, face, width, bays, breaks: stations.slice(1, -1) };
  }
  const west = edge('wusong', 1, 2, 6), bend = edge('bend', 2, 22, 5);
  const north = edge('tiantong', 22, 23, 5);
  return { ring, offset, west, bend, north,
    edges: [west, bend, north, edge('east', 23, 24, 9), edge('fude', 0, 1, 7)] };
}

export function workshop(lots: Lot, factory: MaterialFactory, font: Font) {
  const site = block('Yinbo Building', [-1303, 664], lots, factory);
  const { g, finish } = site;
  const plain = (name: string, color: number, metal: number, rough: number, light = 0) =>
    new Members(g, finish(name, color, metal, rough, light));
  const bund = (role: Parameters<typeof heritageFinish>[1], name: string, color: number,
    metal = .03, rough = .73, light = .018) =>
    new Members(g, heritageFinish(finish(name, color, metal, rough, light), role));
  const m = {
    wall: new Members(g, exteriorFinish(finish('Ivory render', 0xe5d8c2, .03, .82, .018), 'dash')),
    stone: bund('trim', 'Cast sills and bands', 0xeadfc8, .04, .65, .037),
    lining: bund('trim', 'Reveals', 0xb5a995, .02, .71, .013),
    granite: bund('granite', 'Bush hammered granite', 0x95887e, .044, .59),
    pale: new Members(g, exteriorFinish(finish('Limestone entrance piers', 0xc8baab, .051, .64), 'cladding')),
    plinth: bund('granite', 'Polished base', 0x494746, .17, .31),
    pavement: bund('paving', 'Street paving', 0xada8a0, .03, .84, 0),
    shadow: plain('Recesses and gaskets', 0x273135, .057, .7),
    alloy: plain('Aluminium windows', 0xb3bcba, .57, .32),
    frame: plain('Dark anodised metal', 0x485359, .54, .36),
    bright: plain('Brushed stainless steel', 0xc4c8c5, .72, .265),
    bronze: bund('bronze', 'Door stiles', 0x947558, .59, .31),
    window: bund('window', 'Grey blue lights', 0x627780, .25, .197, .131),
    blind: bund('window', 'Partly drawn blinds', 0x889496, .19, .266, .059),
    occupied: bund('window', 'Lit office windows', 0x74858b, .21, .226, .462),
    stair: bund('window', 'Recessed glazing', 0x354852, .246, .182, .074),
    pane: bund('window', 'Street glass', 0x384e58, .264, .157, .182),
    shade: plain('Roller shades', 0xbbbbb0, .05, .76, .048),
    blue: plain('Enamel address plate', 0x204167, .16, .39),
    roof: plain('Roof flashings', 0x898c8c, .27, .574),
    lamp: plain('Canopy lights', 0xffe9c6, .093, .22, .948),
    strip: new Members(g, outlineLight(finish('Concealed linear lighting', 0xffdb9e, .01, .47, .758))),
  };
  const group = () => {
    for (const member of Object.values(m)) member.flush();
    return site.group();
  };
  return { g, m, font, group, ...footprint(site.outline(446937835)) };
}

export type Kit = ReturnType<typeof workshop>;
