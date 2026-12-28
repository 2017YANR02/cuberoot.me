import * as THREE from 'three';
import { pi, sides, type Frame, type Hall } from './space-shanghai-bund-peninsula-hall-kit';

// Two ranks of folded leaves grow out of the same cane. Give each strip
// a midrib and a drooping tip instead of crossing two foliage billboards.
function blade(f: Frame, mat: THREE.Material, length: number, rise: number, tip: number, width: number) {
  const geo = new THREE.PlaneGeometry(1, 1, 2, 4);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const s = 2 * p.getX(i), t = .5 + p.getY(i);
    const span = width * (.074 + Math.sin(pi * t) ** .76);
    p.setXYZ(i, length * t, rise * t * (1 - t) * 4 + t * tip - Math.abs(s) * span * .486, span * s);
  }
  geo.computeVertexNormals();
  f.add(mat, geo);
}

function palm(h: Hall, f: Frame, reverse: number) {
  const { m } = h;
  h.contact(f, .613, .57);
  f.turn(m.ash, 0, 0, 0, [[.316, .006], [.362, .064], [.463, .683], [.472, .769], [.433, .823]], 16);
  f.disc(m.gold, 0, .717, 0, .466, .062, .474, 16, true);
  f.disc(m.ink, 0, .801, 0, .437, .036, .426, 16);
  for (let j = 0; j < 7; j++) {
    const p = f.at(0, .69, 0, j * 2.4 * reverse);
    const reach = .126 + j * .032;
    const y = 2.43 - .178 * j;
    p.bar(m.leaf, [0, 0, 0], [reach, y, 0], .034);
    for (let k = 0; k < 6; k++) {
      const q = p.at(reach, y, 0, k * 1.0472 + j * .7);
      const r = .597 + .238 * Math.sin(k * 11.83 + j);
      blade(q, (k + j) % 5 === 0 ? m.lime : m.leaf, r, .219, .409 - .154 * k, .079);
      if (k === 3 || k === 4)
        blade(q.at(.063, .062, 0, .4181), m.leaf, r * 1.149, .238, -.352, .062);
    }
  }
}

function hydrangea(f: Frame, mat: THREE.Material, accent: THREE.Material) {
  f.oval(mat, 0, 0, 0, .161, .135, .145);
  // Little four-lobed florets face radially out from the head.
  for (let i = 0; i < 11; i++) {
    const a = 2.4 * i, v = .96 - i * .127;
    const w = Math.sqrt(1 - v * v);
    const q = f.at(.142 * w * Math.cos(a), .13 * v, .142 * w * Math.sin(a), a);
    const p = new THREE.CircleGeometry(.059, 12);
    const vertices = p.attributes.position;
    for (let j = 1; j < vertices.count; j++) {
      const s = j % 3 === 1 ? .482 : 1;
      vertices.setXYZ(j, vertices.getX(j) * s, vertices.getY(j) * s, .02 * s);
    }
    p.computeVertexNormals();
    p.rotateX(-Math.asin(v)).rotateY(pi / 2);
    q.add(i % 4 === 0 ? accent : mat, p);
  }
}

function flowers(h: Hall, f: Frame) {
  const { m } = h;
  h.contact(f, 1.103);
  f.box(m.ash, 0, .863, 0, 3.406, .098, 1.052);
  f.box(m.gold, 0, .825, 0, 3.409, .043, 1.063);
  f.box(m.ink, 0, .793, 0, 3.417, .028, 1.067);
  for (const s of sides) {
    f.box(m.ash, s * 1.173, .41, 0, .174, .772, .68);
    f.box(m.ink, s * 1.173, .056, 0, .397, .093, .873);
    f.box(m.gold, s * 1.173, .138, 0, .198, .067, .701);
    const edge = f.at(0, .824, s * .533, s === 1 ? 0 : pi);
    for (let i = -17; i <= 17; i++) edge.sheet(m.bronze, i * .094, 0, 0, .009, .043);
    for (const j of sides) {
      f.bar(m.ink, [.39 * s, .911, .334 * j], [.49 * s, 1.505, .382 * j], .024);
      f.bar(m.ink, [.231 * s, .911, .338 * j], [.334 * s, 1.498, .396 * j], .016);
    }
  }
  f.box(m.bronze, 0, .943, 0, .934, .062, .814);
  f.turn(m.gilt, 0, .951, 0, [[.224, 0], [.311, .049], [.362, .176], [.392, .389],
    [.432, .502], [.426, .559], [.351, .582]], 18);
  for (let i = 0; i < 54; i++) {
    const a = 2 * pi * i / 54;
    const t = f.at(0, 1.488, 0, a);
    const reach = .719 + .104 * Math.cos(19.97 * i);
    blade(t, i % 4 ? m.lime : m.leaf, reach + .094, .144, -.123 - .078 * Math.sin(i * 2.48), .094);
    t.oval(i % 3 === 2 ? m.china : m.lime, reach - .051, .056, 0, .086, .067, .102);
    t.oval(i % 5 === 0 ? m.china : m.lime, reach - .038, .115, .047, .034, .049, .042);
  }
  for (let i = 0; i < 19; i++) {
    const a = 2.4 * i, r = .523 * Math.sqrt((i + 1) / 19);
    const colour = [m.blush, m.violet, m.red, m.leaf][i % 4];
    const stem = f.at(.107 * Math.cos(a), 1.428, .107 * Math.sin(a), a);
    const y = .457 - .535 * r * r;
    stem.bar(m.leaf, [0, 0, 0], [r, y, 0], .014);
    hydrangea(stem.at(r, y, 0), colour, i % 3 ? m.blush : m.violet);
  }
  for (let i = 0; i < 21; i++) {
    const a = 2.4 * i, r = .52 * Math.sqrt((i + 1) / 21);
    const p = f.at(0, 1.453, 0, a);
    const height = 1.518 - .323 * r - .165 * Math.sin(i * 8);
    p.bar(m.ash, [0, 0, 0], [.172, .735, 0], .014);
    p.bar(m.ash, [.172, .735, 0], [r, height, 0], .011);
    for (const j of sides) {
      const tip = r + j * .117;
      p.bar(m.leaf, [(r + .172) / 2, (height + .735) / 2, 0], [tip, height - .137, .065 * j], .008);
      p.oval(i % 2 ? m.china : m.lime, tip, height - .139, .065 * j, .028, .049, .031);
    }
    blade(p.at(.132, .422, 0, .494), m.leaf, .267, .1, .283, .054);
  }
}

export function planting(h: Hall) {
  const { main, m, cx } = h;
  m.leaf.side = m.lime.side = THREE.DoubleSide;
  for (const s of sides) {
    for (const z of [-17.588, -29.15]) palm(h, main.at(cx + 8.557 * s, 0, z), s);
  }
  flowers(h, main.at(cx, 0, -10.615));
}
