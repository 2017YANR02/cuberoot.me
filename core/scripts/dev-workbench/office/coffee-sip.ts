import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Relative to the espresso machine, in millimetres. The handle points slightly
// down the aisle so the reaching hand stays clear of the steam wand.
export const handleAngle = 0.52;
type Point = [x: number, y: number, z: number];
const skin = 0xf2b884,
  nail = 0xffd3b3,
  parka = 0x295c63,
  cuff = 0x1a3642;

function handModel() {
  const palm = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  const pieces: THREE.BufferGeometry[] = [];

  function add(g: THREE.BufferGeometry, tint: number) {
    const c = new THREE.Color(tint);
    const count = g.getAttribute('position').count;
    const color = new THREE.Float32BufferAttribute(new Float32Array(3 * count), 3);
    for (let i = 0; i < count; i++) color.setXYZ(i, c.r, c.g, c.b);
    g.setAttribute('color', color);
    pieces.push(g);
  }
  function oval(color: number, p: Point, size: Point, roll = 0, yaw = 0) {
    const g = new THREE.SphereGeometry(1, 16, 12)
      .scale(...size)
      .rotateZ(roll)
      .rotateY(yaw);
    add(g.translate(...p), color);
  }
  function curve(color: number, radius: number, points: Point[]) {
    const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    add(new THREE.TubeGeometry(path, points.length * 4, radius, 12), color);
    oval(color, points.at(-1)!, [radius, radius, radius]);
  }
  function combine() {
    const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
    pieces.length = 0;
    palm.add(mesh);
    return mesh;
  }

  // The wrist leads into the same petrol-green jacket as the plan visitor.
  const elbow = new THREE.Vector3(358, -117, 372);
  const axis = elbow.clone().normalize();
  const align = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
  const wrist = new THREE.Vector3(49, -14, 26);
  function sleeve(color: number, bands: [radius: number, offset: number][]) {
    add(
      new THREE.LatheGeometry(
        bands.map((p) => new THREE.Vector2(...p)),
        32
      )
        .applyQuaternion(align)
        .translate(...wrist.toArray()),
      color
    );
  }
  sleeve(parka, [
    [34, 50],
    [44, 69],
    [53, 82],
    [50, 110],
    [56, 127],
    [52, 154],
    [65, 270],
    [73, 545],
  ]);
  sleeve(cuff, [
    [23, 28],
    [38, 30],
    [40, 35],
    [40, 68],
    [43, 72],
    [45, 82],
  ]);
  sleeve(0xffedd0, [
    [40, 43],
    [41, 45],
    [41, 51],
    [40, 53],
  ]);
  sleeve(0xd9893d, [
    [40, 57],
    [41, 58],
    [41, 62],
    [40, 63],
  ]);
  oval(skin, [49, -16, 23], [45, 39, 25], -0.46, -0.65);
  oval(skin, [31, -11, 7], [27, 37, 26], 0.16);
  oval(skin, [27, 2, 24], [24, 26, 18], -0.44);
  combine();

  // The thumb rests on the upper curve. The index hooks behind it and the
  // lower fingers support the handle. Separate pivots keep the grip articulated.
  curve(skin, 11.3, [
    [35, 0, 29],
    [22, 12, 26],
    [9, 18, 15],
    [-6, 22, 4],
  ]);
  oval(nail, [-5, 32.3, 6.4], [7.5, 1.9, 5.2], -0.21, -0.49);
  const thumb = combine();
  for (let i = 0; i < 4; i++) {
    const radius = 8.4 - i * 0.48;
    const y = 8 - 15.4 * i;
    const x = i < 2 ? -9 : -6 + 9 * (i - 2);
    curve(skin, radius, [
      [30, y, 1],
      [19, y + 1, -18],
      [1 + i * 3, y, -21],
      [x, y - 4, -12],
      [x, y - 9, 1],
      [x + 9, y - 12, 10],
    ]);
    oval(nail, [x + 9, y - 12, 9 + radius], [5.5, 4.2, 1.5], -0.2);
  }
  const fingers = combine();
  return { palm, fingers, thumb };
}

/** One physical cup follows the hand out of the group head and back onto
 * its saucer. The camera stays at the 406 bar, eye at (0, 540, 830). */
export function createSip(parent: THREE.Group) {
  const { palm, thumb, fingers } = handModel();
  palm.visible = false;
  parent.add(palm);
  let consumed = 0;
  return (holder: THREE.Mesh, base: number, seconds: number, reduced: boolean, brewing: boolean) => {
    if (brewing) consumed = 0;
    palm.visible = seconds >= 0;
    if (!palm.visible) {
      holder.position.set(0, base, 120);
      holder.rotation.x = 0;
      return consumed;
    }
    const width = holder.scale.x,
      height = holder.scale.y;
    // Reduced motion uses two held poses without the near-camera sweep.
    const t = reduced ? (seconds < 4.23 ? 1.52 : 4.37) : seconds;
    const ramp = (a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b);
    const reach = ramp(0, 0.59) - ramp(4.32, 4.6);
    const close = ramp(0.38, 0.65) - ramp(4.27, 4.48);
    const clear = ramp(0.63, 1) - ramp(4.04, 4.32);
    const lift = ramp(0.81, 1.34) - ramp(3.75, 4.15);
    const near = ramp(1.85, 2.32) - ramp(3.1, 3.67);
    const tip = ramp(2.13, 2.38) - ramp(3.05, 3.36);
    const mouth = 48 * width;
    const swallowed = THREE.MathUtils.smoothstep(seconds, 2.3, 3.08);
    consumed = (height < 1 ? 22 : 17) * swallowed;
    const tilt = Math.atan(((2 + consumed) * height) / mouth) * tip;
    const sway = reduced ? 0 : Math.sin(6 * t) * (lift - near);
    const rim = 82 * height;
    const x = 29 * (lift - near) + sway * 2;
    // First slide the upright cup clear of the two nozzles. At the lips,
    // rotate about the near rim rather than about the bottom of the cup.
    const y =
      base +
      12 * clear +
      (355 - rim - base - 12) * lift +
      72 * near +
      (mouth * Math.sin(tilt) + rim * (1 - Math.cos(tilt))) +
      sway * 2;
    const z =
      120 + 113 * clear + 310 * lift + (749 - mouth - 543) * near + mouth * (1 - Math.cos(tilt)) - rim * Math.sin(tilt);
    holder.rotation.x = tilt;
    holder.position.set(x, y, z);
    palm.rotation.set(tilt, -handleAngle, 0);
    palm.position
      .set(76 * width, 54 * height, 0)
      .applyEuler(palm.rotation)
      .add(holder.position);
    palm.position.x += (1 - reach) * 229;
    palm.position.z += (1 - reach) * 453;
    palm.position.y += 38 * Math.sin(reach * Math.PI) - 91 * (1 - reach);
    thumb.rotation.z = -0.44 * (1 - close);
    fingers.rotation.y = -0.65 * (1 - close);
    // Curl the little finger under the smaller demitasse, above its saucer.
    fingers.scale.y = Math.min(1, height + 0.04);
    fingers.position.x = (1 - close) * 13;
    return consumed;
  };
}
