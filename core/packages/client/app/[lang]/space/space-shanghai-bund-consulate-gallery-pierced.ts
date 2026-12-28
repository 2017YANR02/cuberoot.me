import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { bent, both, casework, pi, podium, stamp, type Exhibit, type Frame, type Palette } from './space-shanghai-bund-consulate-gallery-kit';
import { finial } from './space-shanghai-bund-consulate-gallery-service';

// Two families of porcelain strands run between the feet and collar.
// Each lozenge is an opening, with no opaque cylinder hidden behind it.
function cage(f: Frame, m: Palette, count: number, h: number, r: number, wide: boolean) {
  for (const side of both) for (let i = 0; i < count; i++) {
    const spiral = f.at(0, 0, 0, pi * 2 * (i + (side < 0 ? .6 : 0)) / count);
    const path: Vec3[] = [];
    for (let j = 0; j <= 6; j++) {
      const s = j / 6;
      const a = side * (s - .5) * (wide ? 1.15 : .889);
      const radius = r * (1 + (wide ? .281 : .138) * Math.sin(pi * s)) + side * .0015;
      path.push([Math.sin(a) * radius, s * h, Math.cos(a) * radius]);
    }
    bent(spiral, m.china, path, wide ? .0064 : .0054, 8, 5);
  }
}

function tall(f: Frame, m: Palette) {
  f.turn(m.cobalt, 0, 0, 0, [[.119, 0], [.127, .017], [.098, .034], [.067, .062],
    [.077, .098], [.149, .146], [.163, .171]], 24);
  f.turn(m.gilding, 0, 0, 0, [[.125, .009], [.128, .019], [.103, .034]], 24);
  f.turn(m.gilding, 0, 0, 0, [[.153, .152], [.165, .17], [.151, .183]], 24);
  f.shape(m.china, new THREE.CircleGeometry(.153, 24).rotateX(-pi / 2), 0, .175, 0);
  cage(f.at(0, .174, 0), m, 18, .251, .157, true);
  f.turn(m.cobalt, 0, 0, 0, [[.158, .419], [.169, .436], [.162, .478],
    [.135, .524], [.092, .574], [.077, .608], [.082, .624]], 24);
  f.shape(m.china, new THREE.CircleGeometry(.158, 24).rotateX(pi / 2), 0, .424, 0);
  f.turn(m.gilding, 0, 0, 0, [[.161, .416], [.1697, .437], [.167, .452]], 24);
  for (let j = 0; j < 12; j++) {
    const a = f.at(0, .512, 0, j * pi / 6);
    a.shape(m.relief, new THREE.IcosahedronGeometry(1).scale(.016, .049, .012)
      .rotateX(-.607), 0, 0, .145);
    a.ball(m.gilding, 0, -.042, .166, .011, .011, .012);
  }
  finial(f.at(0, .619, 0), m, m.china);
}

function small(f: Frame, m: Palette, style: number) {
  const colour = style < 0 ? m.jade : m.rose;
  f.turn(colour, 0, 0, 0, [[.078, 0], [.074, .018], [.056, .058], [.097, .088],
    [.111, .157], [.113, .197], [.104, .229]], 20);
  f.turn(m.gilding, 0, .212, 0, [[.111, 0], [.108, .021], [.099, .032]], 20);
  f.shape(m.china, new THREE.CircleGeometry(.102, 20).rotateX(-pi / 2), 0, .235, 0);
  for (let i = 0; i < 10; i++) {
    const t = f.at(0, .154, 0, pi * i / 5);
    for (const s of both) {
      stamp(t.at(s * .011, .009, .114), m.china, .009, .031, 7, s * .34);
    }
    t.ball(m.relief, 0, -.028, .108, .009, .011, .008);
  }
  cage(f.at(0, .238, 0), m, 11, .131, .097, false);
  f.turn(colour, 0, .362, 0, [[.097, 0], [.108, .011], [.102, .031],
    [.092, .032], [.091, .022], [.095, .009]], 22);
  f.turn(m.gilding, 0, .392, 0, [[.103, 0], [.102, .008], [.092, .009]], 22);
}

// Small landscape plaques. Use original, shallow relief studies rather than
// reproducing any of the paintings on loan for the temporary exhibition.
function paysage(f: Frame, m: Palette, index: number) {
  f.box(m.dark, 0, 0, -.037, .83, .717, .072);
  f.box(m.gilding, 0, 0, 0, .754, .641, .022);
  f.box(m.silk, 0, 0, .009, .726, .612, .017);
  f.box(m.celadon, 0, 0, .018, .554, .448, .009);
  const t = index * .056;
  stamp(f.at(-.062 + t, .111, .024), m.silk, .046, .046, 12);
  for (let k = 0; k < 3; ++k) {
    const h = .066 - k * .061;
    const p: [number, number][] = [[-.277, -.221]];
    for (let j = 0; j <= 10; j++) {
      const a = j * .809 + index * 1.13 + k * 1.71;
      p.push([-.277 + j * .0554, h + .041 * Math.sin(a) + .013 * Math.sin(5 * a)]);
    }
    p.push([.277, -.221]);
    f.relief([m.jade, m.green, m.ink][k], p, .027 + .003 * k, .002);
  }
  for (let i = 0; i < 4; i++) {
    f.box(m.gilding, -.069 * Math.sin(i * 1.383 + index), -.103 - i * .026, .036, .211 - i * .031, .004, .0014);
  }
}

export function westCases(e: Exhibit) {
  const { room, m } = e;
  const table = casework(room.at(-3.591, 0, 42.191, -pi / 2), e, {
    width: 3.997, depth: 1.151, bottom: .836, top: 2.222, label: 'AJOUR', fabric: m.ink, tiers: 3,
  });
  tall(podium(table, m, .304, .261, m.celadon), m);
  for (const s of both) {
    small(podium(table.at(s * 1.202, 0, .041), m, .237, .404, m.celadon), m, s);
  }
  const wall = room.at(-6.449, 0, 42.211, -pi / 2);
  wall.box(m.ink, 0, 1.514, 0, 4.87, 3.028, .103);
  wall.box(m.brass, 0, 3.017, 0, 4.906, .027, .164);
  for (const s of both) wall.box(m.iron, s * 2.154, .029, 0, .176, .058, .687);
  for (let i = -1; i <= 1; i++) {
    paysage(wall.at(i * 1.4, 1.619, .116), m, i);
    wall.box(m.dark, i * 1.4, 2.39, .18, .62, .071, .274);
    wall.box(m.lamp, i * 1.4, 2.349, .244, .552, .021, .065);
    wall.glow(i * 1.4, 2.277, .274);
  }
}
