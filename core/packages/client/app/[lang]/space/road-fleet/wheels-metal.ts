import * as THREE from 'three';
import { tau, turn } from '../cybercab/drive-machining';
import type { RoadKit } from './kit';
import { bead, type Axle } from './wheels-tires';

type Profile = [number, number][];
type Hole = [y: number, z: number, radius: number, segments: number];

export function add(group: THREE.Group, g: THREE.BufferGeometry, material: THREE.Material, name: string) {
  const mesh = new THREE.Mesh(g, material);
  mesh.name = name;
  group.add(mesh);
  return mesh;
}

// Make the YZ drawing face outwards along the half-shaft (+X). The other
// side of the car is obtained by rotating the completed assembly about Y.
export function press(shape: THREE.Shape, from: number, to: number, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: to - from - 2 * bevel, steps: 1, bevelEnabled: !!bevel,
    bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 3,
  });
  return g.translate(0, 0, from + bevel).applyMatrix4(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0),
  ));
}

export function plate(from: number, to: number, radius: number, bore: number, holes: Hole[]) {
  const shape = new THREE.Shape();
  const circle = (p: THREE.Path, y: number, z: number, r: number, n: number) => {
    // Clock each drill relative to its radius. Parallel chord endpoints on
    // adjacent holes can otherwise produce zero-area faces in the plate.
    const clock = y || z ? Math.atan2(z, y) * .5 + .073 : 0;
    p.moveTo(y + r * Math.cos(clock), z + r * Math.sin(clock));
    for (let i = 1; i < n; i++) {
      const a = clock + tau * i / n;
      p.lineTo(y + r * Math.cos(a), z + r * Math.sin(a));
    }
    p.closePath();
  };
  circle(shape, 0, 0, radius, 64);
  for (const [y, z, r, n] of [[0, 0, bore, 48], ...holes]) {
    const p = new THREE.Path();
    circle(p, y, z, r, n);
    shape.holes.push(p);
  }
  return press(shape, from, to);
}

export const spokeRoots = 5;

// PCD and hub bore are shared by the wheel face, hub flange and hardware.
// 6R 185 flanged option: 335 mm front and 275 mm rear bolt circles (Deere
// BL15106 / BL15127). The U9X bolt circle and hub depths are estimates.
function flange(k: RoadKit, a: Axle) {
  if (k.model === 'u9x') {
    return { face: .096, back: .052, radius: .079, pcd: .057, bore: .034, count: spokeRoots, drill: .0095 };
  }
  return a.z < 0
    ? { face: .079, back: .055, radius: .198, pcd: .1675, bore: .1405, count: 10, drill: .010 }
    : { face: .068, back: .044, radius: .231, pcd: .1375, bore: .1105, count: 8, drill: .010 };
}

function barrel(k: RoadKit, a: Axle) {
  const b = bead(k, a), r = a.rim, farm = k.model === 'tractor';
  const lip = farm ? .022 : .012, well = farm ? .033 : .020;
  const profile: Profile = k.ride ? [
    [-b, r + lip], [b, r + lip], [b, r], [b - lip, r - well],
    [-b, r - well], [-b, r + lip],
  ] : [
    [-b - .007, r - .004], [-b - .008, r + lip * .65], [-b - .003, r + lip],
    [-b + .003, r + lip], [-b + .004, r], [-b + .027, r],
    [-.55 * b, r - well + .009], [.55 * b, r - well + .009],
    [b - .027, r], [b - .004, r], [b - .003, r + lip],
    [b + .004, r + lip], [b + .008, r + lip * .8], [b + .008, r + .001],
    [b + .003, r - .008], [b - .029, r - .009], [.55 * b, r - well],
    [-.55 * b, r - well], [-b + .029, r - .009], [-b - .007, r - .004],
  ];
  return turn(profile, k.ride ? 24 : 64);
}

// U9X anti-slip bead knurling, visible with the tyre removed. The pitch is
// illustrative. https://www.topgear.com/car-news/electric/ten-things-you-need-know-about-308mph-yangwang-u9-xtreme
function knurlSeats(g: THREE.BufferGeometry, r: number, finish: THREE.MeshStandardMaterial) {
  // Reserve V = 1..2 for the two bead seats. Elsewhere the shared wheel
  // finish clamps to the flat first row, including the spokes and hub face.
  const { position, normal, uv } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    if (!normal.getX(i) && Math.abs(Math.hypot(position.getY(i), position.getZ(i)) - r) < 1e-6) {
      uv.setY(i, uv.getY(i) + 1);
    }
  }
  if (finish.bumpMap) return;
  const data = new Uint8Array(64 * 32).fill(128);
  for (let y = 2; y < 30; y++) for (let x = 0; x < 64; x++) {
    data[y * 64 + x] = 128 + 112 * Math.cos(x * tau / 4) * Math.cos(y * tau / 4);
  }
  const grip = new THREE.DataTexture(data, 64, 32, THREE.RedFormat);
  grip.wrapS = THREE.RepeatWrapping;
  grip.repeat.x = 32;
  grip.offset.y = -1;
  grip.generateMipmaps = true;
  grip.minFilter = THREE.LinearMipmapLinearFilter;
  grip.magFilter = THREE.LinearFilter;
  grip.needsUpdate = true;
  finish.bumpMap = grip;
  finish.bumpScale = .65;
}

function valve(group: THREE.Group, k: RoadKit, a: Axle) {
  const root = new THREE.Group();
  group.add(root);
  root.position.set(bead(k, a) - .023, a.rim - .003, 0);
  root.rotation.z = -.88;
  add(root, turn([[0, .008], [.009, .009], [.015, .006], [.026, .005], [.026, 0]], 12), k.rubber, 'Valve boot');
  add(root, turn([[.025, .004], [.036, .004], [.036, 0]], 10), k.alloy, 'Valve');
  add(root, turn([[.034, .005], [.045, .005], [.046, .004], [.046, 0]], 10), k.black, 'Dust cap');
}

// A concave pair of branches for each of the five roots. The back sweeps
// out early to clear the caliper bridge, then returns into the barrel.
function branch(dir: number, ride: boolean, roots: number) {
  const sweep: number[] = [];
  const positions: number[] = [], indices: number[] = [], uv: number[] = [];
  const steps = ride ? 3 : 9;
  // Normalised half-width and depth. Each bevel follows the full sweep
  // of the spoke, preserving a continuous highlight over the concave face.
  const section = ride
    ? [[-1, 0], [-.45, 0], [.1, 0], [.66, 0], [1, .16], [1, 1], [-1, 1]]
    : [[-1, .26], [-.84, .10], [-.58, .012], [-.34, 0], [-.12, 0, .0027], [.41, 0, .0027], [.78, .055],
      [1, .19], [.93, .86], [.71, 1], [-.78, 1], [-1, .87]];
  const point = (p: number, e: number) => {
    const t = p / steps, [w, d, cut = 0] = section[e];
    const r = .068 + .179 * t, width = .016 - .005 * Math.sin(Math.PI * t);
    const z = dir * (.016 + .042 * t + .0026 * Math.sin(tau * t) + w * width);
    const face = .096 + .055 * (1 - (1 - t) ** 3) - .011 * t ** 2;
    const i = positions.length / 3;
    // A shallow milled channel fades into the solid root and outer lip.
    const recess = cut * Math.sin(Math.PI * t);
    positions.push(face - (.032 - .015 * t) * d - recess, Math.sqrt(r * r - z * z), z);
    uv.push(t, w * .5 + .5);
    if (ride) {
      // At full exposure the two branches meet halfway between roots.
      // Keep the fraction of the sector actually occupied by metal.
      const centre = z * dir - w * width, sector = Math.PI / roots;
      const span = Math.asin((centre + width) / r) - Math.asin((centre - width) / r);
      sweep.push(dir * (w + 1) * sector / 2 - Math.asin(z / r), span / sector,
        (.022 * t - .165 * (1 - t) ** 2) / .179);
    }
    return i;
  };
  const tri = (a: number, b: number, c: number) => {
    if (dir > 0) indices.push(a, b, c);
    else indices.push(a, c, b);
  };
  for (let e = 0; e < section.length; e++) {
    for (let p = 0; p <= steps; p++) {
      const n = point(p, e);
      point(p, (e + 1) % section.length);
      if (p > 0) { tri(n - 2, n, n - 1); tri(n - 1, n, n + 1); }
    }
  }
  for (const p of [0, steps]) {
    const n = point(p, 0);
    for (let e = 1; e < section.length; e++) {
      const v = point(p, e);
      if (e > 1) {
        if (p) tri(n, v, v - 1);
        else tri(n, v - 1, v);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (ride) g.setAttribute('wheelSweep', new THREE.Float32BufferAttribute(sweep, 3));
  g.computeVertexNormals();
  return g;
}

function steelDish(k: RoadKit, a: Axle) {
  const { face, radius, back } = flange(k, a);
  const r = a.rim - .030;
  const sink = a.z < 0 ? .028 : -.035;
  const profile: Profile = k.ride ? [
    [back, radius - .003], [sink, r], [sink + .024, r],
    [face + .043, radius + .058], [face, radius - .003], [back, radius - .003],
  ] : [
    [back, radius - .001], [back + .004, radius + .015], [back + .034, radius + .038],
    [back + .038, radius + .055], [sink - .004, r - .045], [sink - .016, r - .034],
    [sink - .017, r], [sink + .033, r], [sink + .027, r - .012],
    [sink + .022, r - .029], [sink + .026, r - .041],
    [face + .029, radius + .067], [face + .032, radius + .064],
    [face + .031, radius + .061], [face + .034, radius + .058],
    [face + .041, radius + .051], [face + .040, radius + .042],
    [face + .034, radius + .033], [face + .005, radius + .011],
    [face, radius + .003], [face, radius - .001], [back, radius - .001],
  ];
  return turn(profile, k.ride ? 24 : 64);
}

export function rim(k: RoadKit, a: Axle, finish: THREE.Material) {
  const group = new THREE.Group(), farm = k.model === 'tractor';
  const { back, face, bore, radius, drill, count, pcd } = flange(k, a);
  const body = barrel(k, a);
  if (!k.ride && !farm && finish instanceof THREE.MeshStandardMaterial) knurlSeats(body, a.rim, finish);
  add(group, body, finish, 'Drop centre, flanges and bead seats');
  if (k.ride) {
    add(group, turn([[back, radius], [face, radius], [face, bore]], 24), finish, 'Mounting face');
  } else {
    const holes: Hole[] = [];
    for (let i = 0; i < count; i++) {
      const angle = i * tau / count;
      holes.push([pcd * Math.cos(angle), pcd * Math.sin(angle), drill, 12]);
    }
    if (farm && a.z > 0) {
      for (let i = 0; i < 3; i++) {
        const angle = (i + .5) * tau / 3;
        holes.push([.196 * Math.cos(angle), .196 * Math.sin(angle), .017, 18]);
      }
    }
    add(group, plate(back, face, radius, bore, holes), finish, 'Bore and stud holes');
    fasteners(k, a, group, 'rim');
    valve(group, k, a);
  }
  if (farm) {
    add(group, steelDish(k, a), finish, 'Pressed steel dish');
  } else {
    for (const dir of [-1, 1]) {
      const g = branch(dir, k.ride, count);
      for (let i = 0; i < count; i++) {
        add(group, g, finish, 'Forked spoke').rotation.x = tau * (i + .5) / count;
      }
    }
    if (!k.ride) {
      const b = bead(k, a), r = a.rim;
      add(group, turn([[b + .004, r + .0122], [b + .0083, r + .0098],
        [b + .0083, r + .008]], 80), k.alloy, 'Diamond-cut lip');
    }
  }
  return group;
}

function fasteners(k: RoadKit, a: Axle, group: THREE.Group, part: 'rim' | 'hub') {
  const { count, face, back, pcd, drill } = flange(k, a);
  const farm = k.model === 'tractor', d = farm ? .0175 : .012;
  // Removing a rim takes its nuts and seats off the studs. In the driving
  // model the closed caps stay in their existing alloy batch on the hub.
  const pieces: [THREE.BufferGeometry, THREE.Material, string][] = [];
  const tip = face + 1.18 * d;
  if (k.ride) {
    pieces.push([turn([[face, d], [face + d, d], [tip, .81 * d], [tip, 0]], 6), k.alloy, 'Wheel nut']);
  } else if (part === 'rim') {
    // The hexagon's apothem must clear the round stud between the corners.
    const base = face + .003;
    pieces.push([turn([[base, d], [face + d, d], [tip, .93 * d], [tip, 1.11 * drill],
      [tip - .0015, 1.05 * drill], [base, 1.05 * drill], [base, d]], 6), k.alloy, 'Wheel nut']);
    pieces.push([turn([[face, drill], [face, 1.22 * d], [base - .0008, 1.22 * d],
      [base, 1.12 * d], [base, drill], [face, drill]], 12), k.black, 'Lug seat']);
  } else {
    pieces.push([turn([[back, .9 * drill], [face + d * 1.32, .9 * drill],
      [face + d * 1.4, .75 * drill], [face + d * 1.4, 0]], 10), k.black, 'Threaded stud']);
  }
  for (let i = 0; i < count; i++) {
    const angle = tau * i / count;
    const y = pcd * Math.cos(angle), z = pcd * Math.sin(angle);
    for (const [geometry, material, name] of pieces) {
      const piece = add(group, geometry, material, name);
      piece.position.set(0, y, z);
      piece.rotation.x = angle;
    }
  }
}

export function hub(k: RoadKit, a: Axle) {
  const group = new THREE.Group(), farm = k.model === 'tractor';
  const { bore, back, pcd } = flange(k, a);
  const end = farm ? (a.z < 0 ? .191 : .169) : .102;
  const cover = bore - .003;
  const start = farm ? -.071 : -.081, bottom = farm ? -.045 : -.056;
  // Allow for the chord of the coarser driving mesh around the front shaft.
  const frontBore = k.ride ? .044 : .0433;
  const seat = farm ? (a.z < 0 ? frontBore : .0525) : .0245;
  const flangeRadius = pcd + .013;
  if (!k.ride) {
    // 6R pilot meets the rotating carrier through the fixed cover. The U9X
    // neck clears the caliper bracket and seats the bell on its rear face.
    const neck: Profile = farm
      ? [[start, .093], [-.068, .093], [-.068, cover * .9],
        [back - .033, cover * .9], [back - .030, flangeRadius]]
      : [[start, .0457], [-.067, .0457], [-.061, .058], [-.004, .058],
        [.001, .078], [.003, .078], [.003, flangeRadius]];
    add(group, turn([[start, seat], ...neck,
      [back, flangeRadius], [back, cover * .9],
      [back - .004, cover * .9], [back - .004, 0], [bottom, 0],
      [bottom, seat], [start, seat]], farm ? 36 : 48), farm ? k.paint : k.black, 'Hub flange');
  }
  // The driving hub and cap form one casting from the shaft to the wheel.
  const pilot = farm ? .070 : .043, shoulder = farm ? back - .024 : .034;
  const profile: Profile = k.ride
    ? [[start, seat], [start, pilot], [shoulder, pilot], [shoulder, flangeRadius],
      [back, flangeRadius], [back, cover], [end, cover], [end, 0],
      [bottom, 0], [bottom, seat], [start, seat]]
    : [[back - .001, cover], [end * .71, cover], [end * .76, cover * .95],
      [end * .82, cover * .95], [end * .90, cover * .91], [end * .96, cover * .87],
      [end, cover * .81], [end, 0]];
  add(group, turn(profile, k.ride ? 16 : 40), farm ? k.paint : k.black, 'Hub cap');
  if (!k.ride) {
    if (farm) {
      const plug = turn([[end - .002, .012], [end + .005, .012], [end + .005, 0]], 6);
      const count = a.z < 0 ? 8 : 6;
      for (let i = 0; i < count; i++) {
        const phi = tau * i / count;
        add(group, plug, k.alloy, 'Cover bolt').position.set(0,
          cover * .67 * Math.cos(phi), cover * .67 * Math.sin(phi));
      }
      add(group, turn([[end, .042], [end + .006, .042], [end + .010, .037],
        [end + .010, .026], [end + .007, .024], [end + .007, 0]], 24), k.paint, 'Planet carrier cover');
      add(group, turn([[end + .006, .013], [end + .012, .013], [end + .014, .011],
        [end + .014, .006], [end + .009, .006], [end + .009, 0]], 6), k.alloy, 'Oil plug');
    } else {
      add(group, turn([[end - .005, .0295], [end, .0295], [end + .001, .028],
        [end + .001, .026], [end, .025]], 32), k.alloy, 'Cap trim');
    }
  }
  fasteners(k, a, group, 'hub');
  return group;
}
