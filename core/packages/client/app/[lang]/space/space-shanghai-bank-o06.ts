import * as THREE from 'three';
import {
  between, front, length, localFace, onFace, planPoint, ribbon, type Face, type Plan, type Point,
} from './space-shanghai-block';
import {
  at, fillet, loop, mediaSite, move, shift, shop, signs, street, type Port,
} from './space-shanghai-qiantan-media-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Origin New Bund lot 08-02, the Linyao / Yaolong podium east of the hall.
// The city's photograph shows the white, stepped base of the raised event
// space. The west-bank aerial resolves two glazed storeys with rounded
// reveals, the oval east pavilion and its recessed concentric roof.
// https://www.kpf.com/project/origin-new-bund
// https://whlyj.sh.gov.cn/cysc/20260316/f051a768879d49b9b4b10b6e17e90dec.html
// https://wenhui.whb.cn/zhuzhan/cs/20230523/522605.html
// https://www.yichizhijian.com/NewsDetail/6167988.html
// Storey heights and glazing pitches are estimated from the adjacent
// buildings and photographs. The central span owns the raised gold hall.
const way = 1375762976;
const plaza = 11.81;

// Distribute mullions by arc length, including on the short rounded noses.
function course(p: Plan) {
  const distances = [0];
  for (let i = 1; i < p.length; i++) distances.push(distances[i - 1] + length(p[i - 1], p[i]));
  const span = distances[distances.length - 1];
  function point(u: number) {
    let i = 1;
    while (i + 1 < p.length && u > distances[i]) i++;
    return between(p[i - 1], p[i], (u - distances[i - 1]) / (distances[i] - distances[i - 1]));
  }
  return { span, distances, face: (u: number) => front(point(u - .03), point(u + .03)) };
}

function cap(k: Port, p: Plan, y: number, mat: THREE.Material, down = false) {
  const sign = down ? 1 : -1;
  const shape = new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, sign * z)));
  const geo = new THREE.ShapeGeometry(shape).rotateX(sign * Math.PI / 2);
  k.g.add(geo, mat, [0, y, 0]);
}

// One bay of glazing gives way to the set-back doors. The second layer
// carries the light of the far shop wall behind the transparent vestibule.
function portal(k: Port, f: Face, width: number, y: number, h: number, row: number) {
  const { m, box, panes } = k;
  const r = width / 2, d = -1.16;
  const run = (offset: number) => [planPoint(f, r, offset), planPoint(f, -r, offset)];
  panes(run(-4.13), y, h, m.retail, width / 4, row + 4);
  panes(run(d), y, h, m.clear, width / 4, row);
  for (const s of signs) {
    box(f, m.stone, [.16, h, 4.15], [s * (r - .075), y + h / 2, -2.055]);
    box(f, m.bronze, [.16, h, .25], [s * (r - .154), y + h / 2, d]);
    box(f, m.cove, [.081, 3.06, .081], [s * (r - .15), y + 1.53, d + .143]);
    box(f, m.bronze, [.081, 3.12, .129], [s * 1.55, y + 1.56, d]);
    box(f, m.gold, [.057, 1.24, .088], [s * .18, y + 1.39, d + .138]);
    for (const yoke of [.83, 1.95]) box(f, m.gold, [.05, .06, .106], [s * .18, y + yoke, d + .052]);
  }
  box(f, m.bronze, [.083, 3.13, .123], [0, y + 1.565, d]);
  box(f, m.bronze, [width - .16, .145, .244], [0, y + 3.12, d]);
  box(f, m.fin, [width - .31, .21, 2.19], [0, y + 3.46, -.169]);
  box(f, m.cove, [width - .46, .066, .132], [0, y + 3.327, .812]);
  box(f, m.cove, [width - .39, .09, .221], [0, y + h - .045, -3.68]);
}

function arcade(k: Port, path: Plan, bottom: number, top: number, row: number) {
  const { g, m, panes, box } = k;
  const { span, face, distances } = course(path);
  const n = Math.round(span / (row ? 5.8 : 7.1)), bay = span / n;
  const h = top - bottom;
  const doors = new Set<number>();
  let start = 1, leading = path[0];
  for (let j = 1; j < path.length; j++) {
    const a = distances[j - 1], b = distances[j];
    if (b - a < 2.5 * bay) continue;
    const i = Math.floor((a + b) / (2 * bay));
    const f = face((i + .5) * bay);
    const left = planPoint(f, bay / 2), right = planPoint(f, -bay / 2);
    panes([leading, ...path.slice(start, j), left], bottom, h, m.retail, bay / 4, row);
    portal(k, f, bay, bottom, h, row);
    start = j;
    leading = right;
    doors.add(i);
    if (!row) landing(k, shift(f, 0, 1.48));
  }
  panes([leading, ...path.slice(start)], bottom, h, m.retail, bay / 4, row);
  // One continuous flared head is shared by the two adjoining windows.
  // The arched reveals are wider at ground level than at the gallery.
  const r = row ? .192 : .232, t = row ? .42 : .54;
  const profile = new THREE.Shape();
  profile.moveTo(-r, 0);
  profile.lineTo(r, 0);
  profile.lineTo(r, h - t);
  profile.quadraticCurveTo(r, h, r + t, h);
  profile.lineTo(-r - t, h);
  profile.quadraticCurveTo(-r, h, -r, h - t);
  profile.closePath();
  const jamb = new THREE.ExtrudeGeometry(profile, { depth: .47, bevelEnabled: false, curveSegments: 4 });
  jamb.translate(0, bottom, -.052);
  for (let i = 0; i < n; i++) {
    if (i) onFace(g, face(i * bay), jamb.clone(), m.fin);
    if (doors.has(i)) continue;
    for (let j = 1; j < 4; j++) {
      const f = face((i + j / 4) * bay);
      box(f, m.bronze, [.061, h, .114], [0, bottom + h / 2, .046]);
    }
  }
  jamb.dispose();
  k.band(path, top - .135, .135, m.fin, path.map((point, i) => {
    if (!i || i === path.length - 1) return point;
    const a = path[i - 1], b = path[i + 1];
    const w = length(a, b);
    return [path[i][0] + .414 * (b[1] - a[1]) / w, path[i][1] - .414 * (b[0] - a[0]) / w];
  }));
}

// Form the return at the underside of each fascia. Three round-edged
// white courses and the two narrow shadow lines remain distinct at dusk.
function fascia(k: Port, profiles: Plan[], top: number) {
  const { m, band } = k;
  const [a, b, c] = profiles;
  cap(k, c, top - 1.18, m.fin, true);
  band(c, top - 1.18, .126, m.fin, a);
  band(a, top - 1.054, .21, m.edge, b);
  band(b, top - .844, .066, m.cove);
  band(b, top - .778, .079, m.fin, a);
  band(a, top - .699, .195, m.edge);
  band(a, top - .504, .089, m.fin, b);
  band(b, top - .415, .063, m.rail);
  band(b, top - .352, .111, m.fin, a);
  band(a, top - .241, .241, m.edge);
  cap(k, a, top, m.stone);
  // Close only the difference in soffit height under the adjoining slab.
  band([a[a.length - 1], a[0]], top - 1.18, .66, m.fin);
}

function balustrade(k: Port, p: Plan, y: number) {
  const { m, box } = k;
  const { span, face } = course(p), count = Math.ceil(span / 2.55);
  k.rail(p, y, false, 1.16);
  for (let i = 0; i <= count; i++) {
    box(face(i * span / count), m.rail, [.051, 1.136, .065], [0, y + .568, 0]);
  }
}

function landing(k: Port, f: Face) {
  const { m, box } = k;
  // The short flights follow the straight street frontages. The bottom
  // tread and the full base both penetrate the street plane by 4 cm.
  for (let i = 0; i < 4; i++) {
    const h = street + .39 - i * .14, depth = i ? .39 : 1.13;
    const d = i ? 1.13 + (i - .5) * .39 : .565;
    box(f, m.stone, [12.7, h, depth], [0, h / 2 - .39, d]);
    // The light is a tilted insert in the riser. A horizontal box lip here
    // would create a false intermediate tread in the pedestrian mesh.
    const face = d + depth / 2;
    ribbon(k.g, signs.map(s => f(s * 6.11, h - .445, face + .009)),
      signs.map(s => f(s * 6.11, h - .476, face)), m.cove);
  }
}

function eastPavilion(k: Port, axis: Face) {
  const { g, m, plate, band } = k;
  // The long axis follows Yaolong Road. The whole pavilion lies beyond
  // the 28 m clear section reserved for the overhanging events room.
  const oval = shift(axis, 37.1, 9.2, 1.164);
  const sides = 72, theta = (i: number) => i * Math.PI * 2 / sides;
  function outline(d: number): Plan {
    return Array.from({ length: sides }, (_, i) =>
      planPoint(oval, (13.33 + d) * Math.cos(theta(i)), (6.19 + d) * Math.sin(theta(i))));
  }
  const head = plaza + 5.11;
  const toe = outline(-.73), rim = outline(-.16), eave = outline(.11);
  plate(toe, plaza + .19, .19, m.rail);
  // The glazing leans out from the sill. Keep the lit inner wall behind
  // it so the reveal and the metal blades retain their depth at night.
  const inner = loop(outline(-2.12));
  k.panes(inner, plaza + .19, head - plaza - .19, m.retail, course(inner).span / 36, 2);
  ribbon(g, at(loop(toe), plaza + .19), at(loop(rim), head), m.clear);
  const bulkhead = loop(outline(-1.31));
  band(bulkhead, head - .67, .135, m.cove);
  band(bulkhead, head - .535, .535, m.bronze);
  ribbon(g, at(inner, head - .67), at(bulkhead, head - .67), m.gold);
  const shoulder = outline(-.64), brow = outline(-.064);
  for (let i = 0; i < sides; i++) {
    const [a, z] = shoulder[i], [b, w] = brow[i];
    g.beam([a, plaza + .17, z], [b, head, w], i % 3 === 0 ? .154 : .079,
      i % 4 === 0 ? m.rail : m.bronze, .23);
  }
  const sill = loop(outline(-.231));
  band(loop(outline(-.311)), head - 1.253, .033, m.rail, sill);
  band(sill, head - 1.22, .089, m.rail);
  band(sill, head - 1.131, .032, m.rail, loop(outline(-.296)));
  band(loop(rim), head - .139, .139, m.cove, loop(eave));
  plate(eave, head + .251, .251, m.bronze);
  plate(outline(-.125), head + .292, .041, m.stone);
  const ridge = outline(-1.04);
  plate(ridge, head + .433, .141, m.bronze, [outline(-1.44)]);
  band(loop(ridge), head + .433, .037, m.gold, loop(outline(-1.18)));
}

function court(k: Port, axis: Face) {
  const { m, plate } = k;
  // Low curved islands surround the eastern end of the third-floor deck.
  // Keep the central transverse path level with the adjoining public plaza.
  for (const [x, z, angle, w, h] of [[32.51, -12.46, -.39, 4.06, 3.16], [36.61, 30.5, -.58, 7.74, 3.62]]) {
    const f = shift(axis, x, z, angle);
    const rim: Plan = Array.from({ length: 30 }, (_, i) => {
      const a = i * Math.PI / 15;
      return planPoint(f, w * Math.cos(a), h * Math.sin(a) * (1 + .215 * Math.cos(a)));
    });
    plate(rim, plaza + .172, .172, m.fin);
    plate(move(rim, -.13), plaza + .256, .084, m.moss);
  }
}

export const bankO06: ShanghaiSite = {
  key: 'bankO06',
  ways: [way],
  build(lots, material, font) {
    const k = mediaSite(lots, material, font, 'Origin New Bund east gallery and oval pavilion', [-2724, 10218]);
    const { m, outline } = k;
    const ring = outline(way);
    const [a, b] = [ring[7], ring[6]];
    const yaw = Math.atan2(a[0] - b[0], b[1] - a[1]);
    const axis = localFace(a[0], a[1], yaw);
    // OSM vertices 7 and 6 share the exact 45.69 m chord with the hall
    // podium (way/1375762977). Leave its three slab edges open at the joint.
    const path = (d: number, join = true) => {
      const p = move(ring, -d);
      if (join) {
        p[7] = a;
        p[6] = b;
      }
      const line = fillet(p, [3.92, 6.8, 3.55, 3.75, 3.61, 5.28, 0, 0], 6);
      return [line[line.length - 1], ...line.slice(0, -1)];
    };
    const base = path(0);
    cap(k, base, -.39, m.stone, true);
    k.band(base, -.39, street + .39, m.stone);
    cap(k, base, street, m.stone);
    for (const [row, y, top, depth, reveal] of [[0, street, shop, .09, 1.48], [1, shop, plaza, 2.39, 3.58]]) {
      const profiles = [0, .114, .209].map(d => path(depth + d));
      fascia(k, profiles, top);
      arcade(k, path(reveal), y, top - 1.18, row);
    }
    balustrade(k, path(.32, false), shop);
    // Align the roof guard with the east part only. Nothing on the west
    // side may project through the gold shell carried by the central span.
    const east = (p: Point) => (p[0] - a[0]) * Math.cos(yaw) + (p[1] - a[1]) * Math.sin(yaw);
    const outer = path(2.68, false);
    const edge: Plan = [];
    for (let i = 1; i < outer.length; i++) {
      const p = outer[i - 1], q = outer[i], x = east(p), z = east(q);
      if ((x < 28.25) !== (z < 28.25)) edge.push(between(p, q, (28.25 - x) / (z - x)));
      if (z >= 28.25) edge.push(q);
    }
    balustrade(k, edge, plaza);
    court(k, axis);
    eastPavilion(k, axis);
    return k.group();
  },
};
