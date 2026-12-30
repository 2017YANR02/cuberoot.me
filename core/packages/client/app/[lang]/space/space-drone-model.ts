import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CityGeometry } from './space-shanghai-geometry';
import { droneRadius } from './space-shanghai-flight-meshes';

type Point = [number, number, number];

// The outer front blade sweeps a 345 mm sphere in the design coordinates.
// Size both the airframe and its chase view to the existing collision hull.
export const airframeScale = droneRadius / .35;

// An exposure integrates many propeller turns. Fade the swept area at the tips
// and hub, leaving just a broad moving highlight instead of aliased blade edges.
function propellers() {
  const xyz: number[] = [], colors: number[] = [], indices: number[] = [];
  const rings = [[8, 0], [16, .37], [38, .19], [85, .10], [96, .16], [98, .23], [102, 0]];
  const segments = 48;
  const graphite = new THREE.Color(0x273343), amber = new THREE.Color(0xf7a64b);
  for (let i = 0; i < segments; i++) {
    const a = 2 * Math.PI * i / segments;
    for (const [j, [radius, opacity]] of rings.entries()) {
      xyz.push(radius * Math.cos(a), 0, radius * Math.sin(a));
      const c = radius >= 98 ? amber : graphite;
      const glint = Math.cos(2 * a + radius * .009);
      colors.push(c.r, c.g, c.b, opacity * (1 + .22 * glint));
      if (j === 0) continue;
      const p = i * rings.length + j, q = ((i + 1) % segments) * rings.length + j;
      indices.push(p - 1, q - 1, p, p, q - 1, q);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  geometry.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
  });
  const discs = new THREE.InstancedMesh(geometry, material, 4);
  discs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return discs;
}

// Millimetres inside the airframe. The caller owns the unscaled, metre-space
// root and its yaw. The camera looks along -Z and pivots about local +X.
export function createDroneModel() {
  const root = new THREE.Group(), body = new CityGeometry(), camera = new CityGeometry();
  root.name = 'drone';
  const satin = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .46, metalness: .19, emissive: 0x202830,
  });
  const hardware = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .29, metalness: .56, emissive: 0x0d121a,
  });
  const lamps = new THREE.MeshBasicMaterial({ vertexColors: true });
  satin.name = 'drone-shell';
  hardware.name = 'drone-hardware';
  lamps.name = 'drone-position-lights';
  const pearl = 0xd9e0e1, slate = 0x56616a, carbon = 0x262e37, black = 0x101820;
  const alloy = 0x9caeb6, orange = 0xf07630, lens = 0x265778;
  function part(g: THREE.BufferGeometry, pos: Point, color: number, mat: THREE.Material, batch = body) {
    const c = new THREE.Color(color), rgb = new Float32Array(g.getAttribute('position').count * 3);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    g.deleteAttribute('uv');
    batch.add(g, mat, pos);
  }
  function box(size: Point, pos: Point, color: number, radius = 0, mat: THREE.Material = satin) {
    part(radius ? new RoundedBoxGeometry(...size, 1, radius) : new THREE.BoxGeometry(...size), pos, color, mat);
  }
  function drum(pos: Point, radius: number, height: number, color: number, mat: THREE.Material = hardware) {
    part(new THREE.CylinderGeometry(radius, radius, height, 12), pos, color, mat);
  }
  function glass(pos: Point, radius: number, depth: number, color: number, batch = body) {
    part(new THREE.CylinderGeometry(radius, radius, depth, 16).rotateX(Math.PI / 2), pos, color, hardware, batch);
  }

  // A narrowed nose and a slightly dropped tail keep the cover distinct from
  // the battery cartridge and the dark structural keel beneath it.
  const cover = new THREE.BufferGeometry(), skin: number[] = [], faces: number[] = [];
  // Cross sections run fore to aft. The end rings meet at their centres.
  const profile = [[-169, 0, 0, 0], [-166, 45, 12, 0], [-146, 52, 16, 0],
    [-64, 66, 20, 0], [62, 67, 20, 0], [148, 57, 17, -4], [166, 46, 12, -5], [169, 0, 0, -5]];
  const round = (v: number) => Math.sign(v) * Math.sqrt(Math.abs(v));
  for (const [j, [z, rx, ry, y]] of profile.entries()) {
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      skin.push(rx * round(Math.cos(a)), y + ry * round(Math.sin(a)), z);
      if (!j) continue;
      const p = j * 16 + i, q = j * 16 + (i + 1) % 16;
      if (j > 1) faces.push(p - 16, q - 16, p);
      if (rx) faces.push(p, q - 16, q);
    }
  }
  cover.setAttribute('position', new THREE.Float32BufferAttribute(skin, 3));
  cover.setIndex(faces);
  cover.computeVertexNormals();
  part(cover, [0, 26, 0], pearl, satin);
  box([122, 51, 212], [0, -8, 13], carbon, 17);
  box([95, 16, 154], [0, 41, 63], carbon, 7);
  box([91, 17, 149], [0, 46, 63], slate, 7);
  drum([0, 55, 86], 9, 2, black);
  for (const x of [-12, -4, 4, 12]) box([5, 1.6, 3], [x, 55, 105], 0xa2ffdc, 0, lamps);

  // The rear stereo pair is recessed into a dark band above the exhaust.
  box([106, 45, 77], [0, -9, 130], slate, 11);
  box([95, 23, 11], [0, -3, 165], black, 5);
  for (let i = -4; i <= 4; i++) box([5, 7, 4], [i * 8, -21, 167], black);
  box([34, 4, 2], [0, -3, 171], 0xb5f8ff, 0, lamps);
  for (const side of [-1, 1]) {
    const x = side * 33;
    glass([x, -3, 171], 9, 3, alloy);
    glass([x, -3, 173], 7.5, 2, black);
    glass([x, -3, 174], 5, 1.5, lens);
    box([7, 18, 51], [side * 49, 37, 47], orange, 3);
    box([13, 61, 19], [side * 43, -55, 100], carbon, 4);
    box([16, 7, 30], [side * 43, -87, 101], black, 3);
  }

  // Isolated camera cradle, cheek bearings and stepped optical barrel.
  box([80, 28, 66], [0, 1, -119], carbon, 7);
  for (const side of [-1, 1]) {
    box([9, 49, 18], [side * 32, -30, -135], slate, 4);
    part(new THREE.CylinderGeometry(11, 11, 14, 12).rotateZ(Math.PI / 2), [side * 31, -48, -136], alloy, hardware);
  }
  part(new RoundedBoxGeometry(49, 43, 41, 1, 8), [0, 0, 0], carbon, hardware, camera);
  glass([0, 0, -23], 19, 7, black, camera);
  glass([0, 0, -27], 17, 3, orange, camera);
  glass([0, 0, -30], 15, 4, black, camera);
  glass([0, 0, -32], 12, 1.5, lens, camera);
  glass([-3, 3, -33], 3, 1, alloy, camera);

  const hubs: Point[] = [];
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    const front = end < 0, x = side * (front ? 188 : 181), z = end * 145, y = front ? 18 : 10;
    const hinge = new THREE.Vector3(side * 52, 4, end * 65);
    const axis = new THREE.Vector3(x, y, z).sub(hinge);
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis.clone().normalize());
    const arm = (t: number, w: number, h: number, length: number, color: number) => {
      const pos = hinge.clone().addScaledVector(axis, t);
      part(new RoundedBoxGeometry(w, h, length, 1, 5).applyQuaternion(rotation), [pos.x, pos.y, pos.z], color, satin);
    };
    arm(.5, 25, 20, axis.length(), pearl);
    arm(.15, 30, 24, 23, slate);
    arm(.79, 27, 22, 13, orange);
    drum([hinge.x, 7, hinge.z], 18, 31, carbon);
    drum([x, y, z], 21, 22, slate, satin);
    drum([x, y + 14, z], 17, 12, black);
    drum([x, y + 22, z], 18, 5, alloy);
    drum([x, y + 29, z], 16, 10, carbon);
    drum([x, y + 38, z], 9, 10, black);
    drum([x, y + 44, z], 5, 3, alloy);
    drum([x, y - 12, z], 18, 5, front ? (side < 0 ? 0xff4534 : 0x45ff92) : 0xfff1d1, lamps);
    if (front) {
      box([13, 97, 18], [x, -39, z], slate, 5);
      box([16, 7, 26], [x, -87, z], black, 3);
    }
    hubs.push([x, y + 37, z]);
  }

  const frame = body.finish(), gimbal = camera.finish(), discs = propellers();
  frame.name = 'drone-airframe';
  gimbal.name = 'drone-gimbal';
  discs.name = 'drone-rotor-sweeps';
  gimbal.position.set(0, -48, -136);
  frame.scale.setScalar(.001 * airframeScale);
  frame.add(gimbal, discs);
  root.add(frame);
  // The moving airframe must not invalidate the cached city shadow map.
  const geometry = new Set<THREE.BufferGeometry>();
  frame.traverse(node => {
    if (node instanceof THREE.Mesh) {
      node.castShadow = node.receiveShadow = false;
      geometry.add(node.geometry);
    }
  });

  const transform = new THREE.Matrix4();
  let phase = 0;
  function positionSweeps() {
    for (let i = 0; i < hubs.length; i++) {
      const [x, y, z] = hubs[i];
      transform.makeRotationY(i * 1.7 + (x * z < 0 ? phase : -phase)).setPosition(x, y, z);
      discs.setMatrixAt(i, transform);
    }
    discs.instanceMatrix.needsUpdate = true;
  }
  positionSweeps();
  return {
    root,
    update(dt: number, lens: THREE.Quaternion, reduced: boolean) {
      // The three-axis gimbal stays level through yaw, bank and pitch,
      // even when the pilot aims vertically down during lateral flight.
      gimbal.quaternion.copy(root.quaternion).invert().multiply(lens);
      if (reduced || !Number.isFinite(dt) || dt <= 0) return;
      phase = (phase + Math.min(dt, .1) * 4.2) % (2 * Math.PI);
      positionSweeps();
    },
    dispose() {
      root.removeFromParent();
      discs.dispose();
      for (const g of geometry) g.dispose();
      for (const m of [satin, hardware, lamps, discs.material]) m.dispose();
      root.clear();
    },
  };
}
