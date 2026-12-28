import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { bent, both, casework, pi, podium, type Exhibit, type Frame, type Paint, type Palette } from './space-shanghai-bund-consulate-gallery-kit';

// Individual white biscuit figurines, about half a metre high. The Paris
// service had fifteen sculptures. The Shanghai presentation has fourteen.
// Shape, gestures and drapery are approximations, not copies of one statuette.
type Gesture = 'veil' | 'stream' | 'cymbal' | 'song';
type Pose = [kind: Gesture, left: number, right: number, lean: number, yaw: number, twist: number];
const ensemble: Pose[] = [
  ['stream', .181, .399, -.028, -.55, .71],
  ['song', .284, .311, .021, .18, -.5],
  ['veil', .492, .422, .012, -.34, .41],
  ['stream', .387, .172, .029, .07, -.68],
  ['cymbal', .423, .379, -.031, -.1, .91],
  ['veil', .325, .485, -.019, .46, -.58],
  ['stream', .452, .228, -.025, .63, -.65],
  ['veil', .373, .478, -.025, -.31, .47],
  ['stream', .225, .445, .038, -.198, -.56],
  ['cymbal', .307, .433, .028, .35, .84],
  ['veil', .516, .498, -.015, .052, -.84],
  ['stream', .475, .267, .016, -.378, .56],
  ['song', .297, .358, -.03, .293, -.659],
  ['veil', .481, .359, .034, .67, .41],
];

// Use a closed circumference for each ring of cloth. A variable phase down
// the skirt joins the full, folded hem continuously to the high waist.
function dress(f: Frame, mat: Paint, lean: number, twist: number) {
  const profile = [
    [.025, .093, .062, -.89], [.031, .113, .069, -.85],
    [.055, .103, .066, -.7], [.099, .086, .056, -.06],
    [.191, .053, .04, .08], [.233, .046, .038, -.14],
    [.264, .039, .032, -.14], [.286, .032, .028, .11],
    [.293, .034, .029, .155], [.298, .03, .027, .185],
    [.314, .042, .036, .403], [.339, .053, .029, .636],
    [.352, .037, .021, .82], [.357, .013, .012, 1],
  ];
  const xyz: number[] = [], uv: number[] = [], index: number[] = [];
  const sides = 16;
  profile.forEach(([y, width, depth, weight], i) => {
    const t = Math.min(1, y / .29), drape = (1 - t) ** 1.5;
    for (let j = 0; j < sides; j++) {
      const a = 2 * pi * j / sides + (1 - t) * twist;
      const wave = Math.sin(5 * a + twist * t * 7) * (.028 + .146 * drape);
      const fold = Math.cos(3 * a - twist * t * 5) * .08;
      const x = lean * weight + Math.sin(a) * width * (1 + wave);
      const z = Math.cos(a) * depth * (1 + fold + wave) + .012 * Math.sin(t * pi) - drape * .011;
      const hem = .016 * Math.max(0, Math.sin(a) * Math.sign(twist)) * drape;
      xyz.push(x, y + hem, z); uv.push(j / sides, t);
      if (i) {
        const a = i * sides + j, b = i * sides + (j + 1) % sides;
        index.push(a - sides, b - sides, b, a - sides, b, a);
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  f.shape(mat, geo);
}

function veil(f: Frame, mat: Paint, hand: Vec3, elbow: Vec3, twist: number, up: boolean) {
  const side = Math.sign(hand[0]), length = .068 + Math.abs(twist) * .038;
  const shoulder = new THREE.Vector3(...elbow);
  const wrist = new THREE.Vector3(...hand);
  const edge = new THREE.Vector3(side * (.078 + length / 3), .038, -.017);
  const line = new THREE.CatmullRomCurve3([wrist, new THREE.Vector3(hand[0] + .026 * side, hand[1] - .044, hand[2] + .031),
    new THREE.Vector3(hand[0] * .8, hand[1] * .48, -.023), edge]);
  const inner = new THREE.CatmullRomCurve3([wrist.clone().lerp(shoulder, .16),
    shoulder.clone().add(new THREE.Vector3(0, -.014, -.004)),
    new THREE.Vector3(.071 * side, .193, up ? -.047 : .042), new THREE.Vector3(.052 * side, .057, -.028)]);
  const xyz: number[] = [], uv: number[] = [], index: number[] = [];
  const across = 4;
  for (let j = 0; j <= 10; j++) {
    const t = j / 10, start = inner.getPoint(t), end = line.getPoint(t);
    for (let i = 0; i <= across; i++) {
      const u = i / across, p = start.clone().lerp(end, u);
      const wave = Math.sin(2.6 * pi * u + twist * t * 3) * Math.sin(pi * t) * .018;
      xyz.push(p.x + wave * .48, p.y, p.z + wave);
      uv.push(u, t);
      const v = j * (across + 1) + i, last = v - across - 1;
      if (i && j) index.push(last - 1, last, v, last - 1, v, v - 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  f.shape(mat, geo);
  f.shape(mat, new THREE.TubeGeometry(line, 11, .0033, 4, false));
}

function figure(base: Frame, m: Palette, [kind, left, right, lean, yaw, twist]: Pose) {
  const f = base.at(0, 0, 0, yaw);
  const clay = m.relief;
  f.turn(clay, 0, 0, 0, [[.137, 0], [.138, .01], [.128, .015], [.129, .022], [.101, .031]], 16);
  f.shape(clay, new THREE.CircleGeometry(.103, 16).rotateX(-pi / 2), 0, .03, 0);
  dress(f, clay, lean, twist);
  f.ball(clay, lean, .364, 0, .013, .029, .014);
  const head = f.at(lean * 1.159, .391, .004, -twist * .56);
  head.ball(clay, 0, 0, 0, .026, .033, .026, 1);
  head.ball(clay, 0, .014, -.009, .029, .025, .028, 1);
  head.ball(clay, 0, .029, -.029, .017, .017, .018);
  head.ball(clay, 0, -.003, .025, .005, .008, .005);
  for (const s of both) {
    const y = s < 0 ? left : right;
    const reach = Math.sqrt(Math.max(.008, .176 ** 2 - (y - .332) ** 2));
    const shoulder: Vec3 = [lean * .69 + s * .038, .338, 0];
    const wrist: Vec3 = [shoulder[0] + s * reach * (kind === 'song' ? .49 : .93), y, .029 + lean * s];
    const elbow: Vec3 = [(shoulder[0] + wrist[0]) * .5 + .021 * s, .5 * (.322 + y), -.009];
    bent(f, clay, [shoulder, elbow, wrist], .012, 6, 6);
    bent(f, clay, [shoulder, new THREE.Vector3(...shoulder).lerp(new THREE.Vector3(...elbow), .56).toArray(),
      elbow], .018, 4, 6);
    f.ball(clay, wrist[0], y, wrist[2], .014, .012, .011);
    if (kind === 'veil' || kind === 'stream') veil(f, clay, wrist, elbow, twist, y > .39);
    if (kind === 'cymbal') {
      f.shape(clay, new THREE.CylinderGeometry(.038, .041, .005, 12)
        .rotateX(1.11).rotateY(-s * .551), wrist[0], y + .014, wrist[2] + .012);
      f.ball(clay, wrist[0], y + .014, wrist[2] + .016, .011, .014, .013);
    }
    if (kind === 'song') {
      f.box(clay, s * .039, y - .019, .079, .085, .082, .009);
      bent(f, clay, [wrist, [s * .084, y, .058], [s * .077, y, .076]], .006, 4, 4);
    }
  }
}

export function dancers(e: Exhibit) {
  const { room, m } = e;
  const cabinet = room.at(3.612, 0, 42.191, pi / 2);
  const top = casework(cabinet, e, {
    width: 5.312, depth: 1.439, bottom: .853, top: 2.182,
    label: 'DANSEUSES', fabric: m.wine, tiers: 4, quiet: true,
  });
  top.box(m.wine, 0, .174, -.362, 5.154, .348, .611);
  top.box(m.brass, 0, .343, -.361, 5.167, .021, .63);
  for (let i = 0; i < ensemble.length; ++i) {
    const rear = i > 6, x = ((i % 7) - 3) * .682 + (rear ? .124 : -.124);
    const p = top.at(x, rear ? .3535 : 0, rear ? -.354 : .291);
    const base = podium(p, m, .222, .109 + .019 * (i % 3), m.ink);
    figure(base, m, ensemble[i]);
  }
  // A pleated matte backdrop stops short of the period skirting, sconces
  // and old curtains. No representation of the archival film is included.
  const backdrop = cabinet.at(0, 0, -1.304);
  const fabric = new THREE.PlaneGeometry(6.337, 3.226, 76, 4);
  const v = fabric.getAttribute('position');
  for (let j = 0; j < v.count; j++) {
    const x = v.getX(j), y = v.getY(j);
    v.setZ(j, .056 * Math.sin(17.43 * x + .17 * y) * (1 - y / 7));
  }
  fabric.computeVertexNormals();
  backdrop.shape(m.wine, fabric, 0, 1.713, 0);
  for (const s of both) {
    backdrop.box(m.iron, s * 3.17, 1.694, 0, .042, 3.388, .047);
    backdrop.box(m.iron, s * 3.17, .024, 0, .214, .047, .587);
  }
  backdrop.box(m.brass, 0, 3.334, 0, 6.492, .07, .072);
}
