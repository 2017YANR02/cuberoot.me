import * as THREE from 'three';
import { front, localFace, onFace, panel, ribbon, roundedPlan, wall, type Face } from './space-shanghai-block';
import { atHeight, both, ceiling, loop, office, plate, printFace, type Magnolia } from './space-shanghai-white-magnolia-kit';

function perimeter({ g, m, rod }: Magnolia) {
  const low = plate(office), high = plate(ceiling);
  const edge = (y: number, scale: number) =>
    loop(plate(y).map(([x,z]) => atHeight([x * scale, z * scale], y)));
  g.extrude({ points: low }, office - .475, .475, m.carpet);
  g.extrude({ points: high }, ceiling, .352, m.ceiling);
  wall(g, low, office, ceiling, m.clear, high);
  for (let i = 0; i < low.length; i++) {
    g.beam(atHeight(low[i], office - .05), atHeight(high[i], ceiling + .12), .083, m.frame, .097);
  }
  for (const y of [office + .183, office + .914, ceiling - .098]) {
    const bottom = edge(y, .996);
    const top = edge(y + .047, .996);
    ribbon(g, top, bottom, m.rail);
    ribbon(g, top, edge(y + .047, 1.001), m.rail);
  }
  // Six perimeter columns per elevation. The central bay on the south face
  // remains unobstructed between the elevator hall and the Pudong view.
  for (const s of both) for (const u of [-18.38, -10.96, -3.65, 3.65, 10.96, 18.38]) {
    const d = s * (21.83 + .0038 * u * u);
    for (const [x,z] of [[u,d], [d,u]]) {
      rod(x, z, office - .02, ceiling + .044, .585, m.plaster, 18, true);
      rod(x, z, office - .01, office + .091, .606, m.frame, 12);
    }
  }
}

function core({ g, m, font }: Magnolia) {
  const back = 13.68;
  for (const s of both) {
    g.box([11.59, 3.168, back * 2], [s * 7.886, office + 1.55, 0], m.walnut);
    g.box([11.641, .126, back * 2 + .05], [s * 7.886, office + .058, 0], m.frame);
    for (let i = -7; i <= 7; i++) g.box([.019, 2.998, .018], [s * 13.69, office + 1.62, 1.708 * i], m.frame);
    for (const sign of both) {
      for (let i = 0; i <= 8; i++) g.box([.014, 3.037, .02], [s * (2.28 + i * 1.396), office + 1.61, sign * 13.687], m.frame);
      for (let i = 0; i < 4; i++) {
        const z = sign * (2.51 + i * 3.057);
        g.box([.09, 2.937, 2.23], [s * 2.08, office + 1.464, z], m.charcoal);
        for (const side of both) g.box([.037, 2.62, .973], [s * 2.032, office + 1.31, z + side * .498], m.rail);
        g.box([.055, .065, .19], [s * 2.018, office + 2.781, z], m.tube);
      }
    }
  }
  g.box([4.173, 3.13, 1.15], [0, office + 1.559, 0], m.plaster);
  for (let i = -6; i <= 6; i++) g.box([3.64, .061, .21], [0, ceiling - .027, i * 2.064], m.tube);
  g.add(printFace(font, '51', .884, .542), m.plaster, [3.096, office + 1.696, back + .027]);
  // Recessed linear fixtures and dark return air slots on a peripheral grid.
  for (const s of both) for (const d of [15.53, 19.59]) {
    for (let i = -4; i <= 4; i++) {
      for (const [x, z, a] of [[i * 4.62, s * d, 0], [s * d, i * 4.62, Math.PI / 2]]) {
        if (a && Math.abs(z) > 13.9) continue;
        const f = localFace(x, z, a);
        panel(g, f, [2.21, .047, .376], [0, ceiling - .017, 0], m.rail);
        panel(g, f, [2.108, .025, .293], [0, ceiling - .048, 0], m.tube);
        panel(g, f, [1.73, .026, .114], [0, ceiling - .007, .89], m.frame);
        if (!a && s > 0) {
          for (let j = -5; j <= 5; j++) {
            const v = j * .184;
            ribbon(g, [f(v, ceiling - .062, -.147), f(v, ceiling - .062, .147)],
              [f(v + .015, ceiling - .062, -.147), f(v + .015, ceiling - .062, .147)], m.frame);
          }
        }
      }
    }
  }
}

function chair({ g, m }: Magnolia, face: Face, u: number, z: number, s: number) {
  const p = (x: number, y: number, dz: number) => face(u + x, office + y, z + s * dz);
  const cushion = roundedPlan((x, y, dz = 0) => face(u + x, y, z + dz), .268, .251, 4.87, 12);
  g.extrude({ points: cushion }, office + .417, .104, m.fabric);
  // The back follows the sitter's shoulders, with a slight rearward rake.
  onFace(g, (x, y, dz = 0) =>
    face(u + x * (1.01 - .29 * y), office + .784 + y, z + dz + s * (1.18 * x * x - .271 - y * .173)),
  new THREE.BoxGeometry(.498, .481, .054, 4), m.fabric);
  g.beam(p(0,.115,0), p(0,.42,0), .076, m.frame);
  g.beam(p(0,.374,-.157), p(0,.516,-.278), .052, m.frame);
  g.beam(p(0,.516,-.278), p(0,.758,-.311), .052, m.frame);
  for (const side of both) {
    g.beam(p(.222 * side, .47, -.196), p(.251 * side, .709, -.168), .023, m.rail);
    g.beam(p(.249 * side, .71, -.181), p(.249 * side, .71, .135), .033, m.charcoal);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * Math.PI / 5;
    const x = .292 * Math.cos(a), dz = .292 * Math.sin(a);
    g.beam(p(0, .134, 0), p(x, .067, dz), .038, m.frame);
    panel(g, face, [.052, .072, .053], [u + x, office + .037, z + s * dz], m.charcoal);
  }
}

function workstations(k: Magnolia, f: Face) {
  const { g, m } = k;
  const box = (u: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) =>
    panel(g, f, [w,h,d], [u,office+y,z], mat);
  box(0,.746,0,4.876,.064,1.56,m.plaster);
  box(0,.942,0,4.85,.343,.05,m.fabric);
  for (const u of [-2.24, 0, 2.24]) {
    box(u,.363,0,.072,.72,1.403,m.rail);
    box(u,.044,0,.154,.082,1.466,m.charcoal);
  }
  for (let i = -1; i <= 1; i++) {
    const u = 1.606 * i;
    for (const s of both) {
      chair(k, f, u + .11 * i, -s * (1.095 + .12 * i), s);
      box(u,.852,-s*.24,.055,.184,.063,m.rail);
      box(u,1.138,-s*.26,.684,.434,.053,m.charcoal);
      box(u,1.14,-s*.291,.641,.389,.016,i === 0 ? m.stair : m.fabric);
      box(u,.793,-s*.57,.413,.022,.152,m.frame);
      box(u+.354,.79,-s*.595,.062,.037,.092,m.rail);
      if (i !== 1) {
        box(u-.474,.796,-s*.588,.228,.034,.286,m.walnut);
        box(u-.481,.814,-s*.589,.218,.009,.264,m.plaster);
        box(u-.407,.823,-s*.589,.013,.012,.143,m.charcoal);
      }
    }
  }
}

function meeting(k: Magnolia) {
  const { g, m, rod } = k;
  // The glazed meeting-room partition stops at the open doorway.
  const path: [number, number][] = [[-21.38,13.69], [-4.74,13.69], [-4.74,15.41]];
  for (const run of [path, [[-4.74,17.68],[-4.74,22.81]]] as [number,number][][]) {
    wall(g, run, office, ceiling, m.clear, run, false);
    for (const p of run) g.beam(atHeight(p, office), atHeight(p, ceiling), .054, m.frame);
    for (let i = 1; i < run.length; i++) {
      const face = front(run[i - 1], run[i]);
      const length = Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]);
      for (const y of [.07, 1.375, 3.05])
        panel(g, face, [length, y === 1.375 ? .058 : .085, .04], [0, office + y, 0], m.rail);
    }
  }
  g.box([2.997, 1.687, .123], [-10.15, office + 1.716, 13.821], m.charcoal);
  g.box([2.88, 1.574, .021], [-10.15, office + 1.716, 13.886], m.fabric);
  const f = localFace(-12.01, 18.032, 0);
  const slab = roundedPlan(f, 3.634, .916, 3.65, 32);
  g.extrude({ points: slab }, office + .711, .077, m.walnut);
  for (const s of both) {
    rod(-12.01 + s * 2.173, 18.032, office, office + .726, .287, m.frame);
    for (const u of [-2.43,-1.215,0,1.215,2.43]) chair(k, f, u, -s * 1.228, s);
  }
  panel(g, f, [4.62,.017,.184], [0, office + .795, 0], m.frame);
  for (const u of [-1.861, -.595, .595, 1.861]) {
    panel(g, f, [.29,.017,.155], [u, office + .806, 0], m.rail);
    panel(g, f, [.139,.008,.082], [u, office + .817, 0], m.charcoal);
  }
  // Raised display, keyboard tray and notebook at the river end.
  panel(g, f, [.349,.017,.233], [2.28, office + .799, -.514], m.charcoal);
  panel(g, f, [.318,.007,.132], [2.28, office + .81, -.47], m.rail);
  g.add(new THREE.BoxGeometry(.349, .213, .014).rotateX(.228), m.frame, f(2.28, office + .912, -.383));
  g.add(new THREE.BoxGeometry(.332, .196, .008).rotateX(.228), m.fabric, f(2.28, office + .914, -.393));
  for (const s of both) {
    for (const i of [-2,-1,0,1,2]) {
      const x = -12.01 + i * 1.215 + .391 * s, z = 18.032 + s * .396;
      rod(x, z, office + .788, office + .799, .074, m.frame, 8);
      rod(x, z, office + .799, office + .928, .049, m.clear, 8);
    }
  }
  for (const u of [-2.42, 2.42]) g.beam(f(u, ceiling, 0), f(u, office + 2.47, 0), .021, m.frame);
  panel(g, f, [5.25,.065,.114], [0,office + 2.49,0], m.frame);
  panel(g, f, [5.134,.026,.087], [0,office + 2.45,0], m.tube);
}

function lounge({ g, m, rod, planter }: Magnolia, x: number, z: number) {
  for (const s of both) {
    const at = z + s * 1.52;
    g.box([2.64, .304, .865], [x, office + .211, at], m.walnut);
    g.box([2.69, .185, .923], [x, office + .384, at], m.fabric);
    g.box([2.684, .556, .19], [x, office + .649, at + s * .393], m.fabric);
    for (const u of both) g.box([.178, .356, .875], [x + u * 1.249, office + .53, at], m.fabric);
  }
  rod(x, z, office, office + .38, .269, m.frame);
  rod(x, z, office + .359, office + .424, .658, m.plaster, 24);
  planter(x + 2.353, z - 1.384, office, .99);
}

export function magnoliaOffice(k: Magnolia) {
  perimeter(k);
  core(k);
  meeting(k);
  workstations(k, localFace(9.88, 17.28, 0));
  workstations(k, localFace(17.59, 4.59, Math.PI / 2));
  lounge(k, 17.886, 17.19);
  lounge(k, -17.83, -.73);
  lounge(k, 17.54, -10.14);
  const { g, m, planter } = k;
  // A short pantry and banquettes across the quieter north-facing bays.
  for (const s of both) {
    g.box([8.49,.975,.745], [s * 8.64, office + .482, -14.105], m.walnut);
    g.box([8.65,.077,.913], [s * 8.64, office + .996, -14.105], m.plaster);
    g.box([8.448,.79,.425], [s * 8.64, office + 2.237, -13.903], m.walnut);
    g.box([8.41,.038,.07], [s * 8.64, office + 1.831, -14.095], m.tube);
    lounge(k, s * 8.32, -18.56);
  }
  planter(4.27, 14.798, office);
  planter(-18.84, 14.52, office);
}
