import * as THREE from 'three';
import { front, length, localFace, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import { either, offset, type Hotel } from './space-bund-peninsula-kit';
import { type Bay, type Facades } from './space-bund-peninsula-front';

const rotunda: Point = [-72.793, -19.993];
const radius = 8.004;
const podiumTop = 12.27;

// At Yuanmingyuan Road the gallery follows the first bend in the old
// footway. Its round corner is a retail pavilion under a shallow dome.
export function podium(site: Hotel, facades: Facades) {
  const { g, outline, m, box, rect, cap } = site;
  const { base, coping, sconce, lightwell } = facades;
  const p = outline(177929846);
  const arc: Plan = [];
  for (let i = 0; i <= 24; i++) {
    const a = 2.345 + (5.406 - 2.345) * i / 24;
    arc.push([rotunda[0] + radius * Math.cos(a), rotunda[1] + radius * Math.sin(a)]);
  }
  const ring: Plan = [p[0], ...p.slice(4, 8), ...arc, ...p.slice(18, 25), [-2.08, -35.2],
    [-1.848, -2.7], p[27]];
  cap(ring, podiumTop - .037, m.roof);

  function bays(f: Face, w: number, n: number, garden = false) {
    const pitch = w / n;
    const shops: Bay[] = Array.from({ length: n }, (_, j) => [(j + .5 - n / 2) * pitch, pitch * .635]);
    if (garden) {
      // The three western bays face the dining room. Keep the two eastern
      // display windows and the original granite piers between all five.
      const glass = regentGlass(site.finish('garden windows', 0xbcd4da, .12, .145, .002));
      base(offset(f, -1.5 * pitch), pitch * 2, [[-pitch / 2, shops[0][1]], [pitch / 2, shops[1][1]]], 8.213, true);
      for (const [x, sw] of shops.slice(2)) {
        for (const s of either) rect(f, x + s * (pitch + sw) / 4, -.38, 8.213, (pitch - sw) / 2, 0, m.stone);
        rect(f, x, -.38, .22, sw, 0, m.base);
        rect(f, x, 7.48, 8.213, sw, 0, m.stone);
        lightwell(f, x, .22, 7.48, sw, glass, 0, .444, .126, 3.4);
      }
    } else base(f, w, shops, 8.213, true);
    rect(f, 0, 8.213, podiumTop, w, 0, m.stone);
    for (let j = 1; j < n; j++) {
      const x = pitch * (j - n / 2);
      box(f, x, 4.581, .044, .799, 7.583, .197, m.shaft);
      box(f, x, .465, .076, .989, 1.112, .26, m.base);
      if (j % 2) sconce(f, x, 3.363);
    }
    for (const [x, sw] of shops) {
      rect(f, x, 8.368, 8.747, sw + .145, .022, m.brass);
      for (let j = 0; j < 7; j++) rect(f, x + j * .115 - .345, 8.384, 8.745, .044, .049, m.dark);
    }
    rect(f, 0, 9.192, 10.798, w, .047, m.metal);
    for (let i = 0; i < n * 2; i++) {
      const x = (i + .5 - n) * pitch / 2;
      rect(f, x, 9.31, 10.686, pitch / 2 - .123, .086, m.glass[i % 5 ? 0 : 2]);
    }
    coping(f, w, 9.209);
    coping(f, w, podiumTop, true);
  }

  function side(a: Point, b: Point, n = 0) {
    const w = length(a, b), f = front(a, b);
    if (n) bays(f, w, n);
    else {
      rect(f, 0, -.38, 1.073, w, 0, m.base);
      rect(f, 0, 1.073, podiumTop, w, 0, m.stone);
      coping(f, w, podiumTop, true);
    }
  }
  side(p[4], p[5], 2);
  side(p[5], p[6]);
  side(p[6], p[7], 6);
  side(p[7], arc[0]);
  side(arc[24], p[18]);
  side(p[18], p[19], 5);
  side(p[19], p[20]);
  side(p[20], p[21], 1);
  side(p[21], p[22]);
  side(p[22], p[23]);
  side(p[23], p[24]);
  const north: Point = [-2.08, -35.2];
  bays(front(p[24], north), length(p[24], north), 5, true);
  side([-2.08, -35.2], [-1.848, -2.7]);
  side(p[27], p[0], 5);
  // Only the short step west of the apartments is exposed.
  side(p[0], p[1]);
  const arcWall = (a: Point, b: Point, i: number) => {
    const f = front(a, b), w = length(a, b);
    const opening = i % 6 > 0 && i % 6 < 5;
    rect(f, 0, -.38, .213, w, 0, m.base);
    if (opening) {
      lightwell(f, 0, .213, 9.377, w, m.shop, 0, .116, .041, 2.563);
      rect(f, 0, 3.614, 4.064, w, -.041, m.metal);
      rect(f, 0, 6.644, 6.754, w, -.051, m.brass);
      box(f, 0, 3.027, .288, w + .073, .26, .931, m.awning);
    } else {
      rect(f, 0, .213, 9.377, w, 0, m.shaft);
      if (i % 6 === 0) sconce(f, -.362, 3.377);
    }
    rect(f, 0, 9.377, 12.4, w, 0, m.stone);
    coping(f, w + .029, 9.753);
    coping(f, w + .031, 12.406, true);
  };
  for (let i = 0; i < arc.length - 1; i++) arcWall(arc[i], arc[i + 1], i);
  dome(site);

  // The shallow arcade between the porte-cochère and the east wing sits
  // one storey lower than the main entrance and the pool behind it.
  const link: Plan = [[-2.047, -8.81], [24.704, -8.814], [24.704, -10.675],
    [39.073, -10.645], [38.641, -2.7], [-1.848, -2.7]];
  const linkFace = front(link[4], link[5]);
  const linkWidth = length(link[4], link[5]);
  const shops: Bay[] = [-16.943, -10.994, -5.05, 1.945, 8.031, 14.128].map(x => [x, 3.367]);
  base(linkFace, linkWidth, shops, 8.345);
  coping(linkFace, linkWidth, 8.345, true);
  for (const x of [-13.96, -1.594, 11.055]) sconce(linkFace, x, 3.534);
  cap(link, 8.301, m.roof);
  const lantern: Plan = [[-30.61, -10.01], [-10.934, -10.01], [-10.934, -1.917], [-30.61, -1.917]];
  cap(lantern, 13.597, m.roof);
  sides(lantern, (a, b, i, w) => {
    if (i === 2) return;
    const f = front(a, b);
    rect(f, 0, i ? -.37 : podiumTop - .1, 13.64, w, 0, m.stone);
    coping(f, w, 13.64, true);
  });
  for (const [a, b] of [[-41, -30.61], [-10.934, -1.848]]) {
    const f = localFace((a + b) / 2, -2.7, 0), span = b - a;
    rect(f, 0, -.38, 1.1, span, 0, m.base);
    rect(f, 0, 1.1, podiumTop, span, 0, m.stone);
    for (const s of either) {
      const x = s * (span / 2 - 1.36);
      box(f, x, 5.723, .101, .799, 11.595, .258, m.shaft);
      for (const j of [-1, 0, 1]) rect(f, x + j * .132, .935, 11.162, .034, .237, m.reveals);
    }
    coping(f, span, podiumTop, true);
  }
  for (const x of [-59.473, -17.42]) {
    g.box([23.73, .114, 2.778], [x, 12.277, -26.076], m.wood);
  }
  roofGarden(site);
}

function dome(site: Hotel) {
  const { g, drum, m } = site;
  const [cx, cz] = rotunda;
  const y = 12.314;
  drum(cx, cz, y - .109, y + .12, radius + .173, m.trim, radius + .166, 36);
  // The glass cap is a shallow spherical segment. Its radial ribs start at
  // a central boss, clear of the singularity at the pole.
  const cap = new THREE.SphereGeometry(1, 36, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  g.add(cap.scale(radius, 3.593, radius), m.roof, [cx, y + .115, cz]);
  const point = (a: number, b: number): [number, number, number] => [cx + radius * Math.cos(a) * Math.sin(b),
    y + .139 + 3.593 * Math.cos(b), cz + radius * Math.sin(a) * Math.sin(b)];
  for (let j = 0; j < 18; j++) {
    const a = j * Math.PI / 9;
    for (let k = 0; k < 7; k++) {
      const t0 = k ? k * Math.PI / 14 : .024;
      g.beam(point(a, t0), point(a, (k + 1) * Math.PI / 14), .044, m.reveals, .041);
    }
  }
  for (let k = 2; k <= 6; k += 2) {
    const b = k * Math.PI / 14, r = Math.sin(b) * radius;
    g.add(new THREE.TorusGeometry(r, .033, 4, 36).rotateX(Math.PI / 2), m.reveals,
      [cx, y + .135 + 3.593 * Math.cos(b), cz]);
  }
  drum(cx, cz, y + 3.67, y + 3.798, .257, m.brass, .195);
}

function roofGarden(site: Hotel) {
  const { g, m, drum, oval, rect, box, quad } = site;
  const y = podiumTop;
  // Twin barrel lights over the spa and an oval lantern on the west wing.
  for (const [x, z, span, r] of [[-17.912, -19.467, 23.08, 5.394], [-54.552, -5.248, 18.616, 3.927]]) {
    g.box([span + .495, .882, r * 2 + .24], [x, y + .361, z], m.reveals);
    function vault(u: number, j: number): [number, number, number] {
      const t = (j / 8 - .5) * Math.PI;
      return [x + u, y + .807 + .394 * r * Math.cos(t), z + r * Math.sin(t)];
    }
    for (let j = 0; j < 8; j++) {
      const half = span / 2;
      quad(m.glass[0], vault(-half, j), vault(-half, j + 1), vault(half, j + 1), vault(half, j));
      if (j) g.beam(vault(-half, j), vault(half, j), .057, m.metal);
      for (let i = 0; i <= 10; i++) {
        const u = span * (i / 10 - .5);
        g.beam(vault(u, j), vault(u, j + 1), .124, m.metal);
      }
    }
    for (const s of either) g.add(new THREE.CircleGeometry(1, 8, 0, Math.PI)
      .scale(r, r * .394, 1).rotateY(s * Math.PI / 2), m.glass[1], [x + s * span / 2, y + .807, z]);
  }
  drum(-40.19, -23.68, y - .095, y + .49, 3.155, m.trim, 3.108, 20);
  g.add(new THREE.SphereGeometry(1, 20, 4, 0, 2 * Math.PI, 0, Math.PI / 2)
    .scale(3.06, .83, 3.06), m.glass[2], [-40.19, y + .489, -23.68]);
  const parapet = localFace(-74.261, -.745, Math.PI / 2 - .132);
  const shade = localFace(-55.227, -25.08, Math.PI + .132);
  for (const f of [parapet, shade]) {
    box(f, 0, y + .782, -1.037, 19.673, 1.629, 2.054, m.stone);
    box(f, 0, y + 1.776, -1.037, 20.14, .458, 2.497, m.trim);
    rect(f, 0, y + .219, y + 1.46, 19.286, .038, m.dark);
    for (let k = -7; k <= 7; k++) rect(f, k * 1.276, y + .227, y + 1.451, 1.159, .059, m.glass[k % 4 ? 0 : 1]);
  }
  for (let j = 0; j < 5; j++) {
    const x = -41.438 - 4.261 * j, z = -29.647 + .563 * j;
    drum(x, z, y - .047, y + .551, .497, m.base, .614, 8);
    g.beam([x, y + .442, z], [x, y + 1.808, z], .099, m.metal);
    oval([x, y + 1.993, z], .879, .907, .961, j % 2 ? m.shoot : m.leaf, 1);
  }
  g.box([22.116, .216, 9.512], [-55.762, y + .038, 19.601], m.wood);
  for (const s of either) for (let i = 0; i < 6; i++)
    oval([-46.52 - 3.568 * i, y + .484, 19.611 + 3.865 * s], 2.178, .837, .99, m.leaf);
}
