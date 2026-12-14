import {
  BackSide, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Shape, SphereGeometry, Texture, Vector2, Vector3,
} from 'three';
import { ball, group, mesh, pulse, TAU, tube } from './kit';
import { b2Angle, cheek, section, shell, units } from './b2';
import { relief, tiles } from './tiles';
import curves from './tail.json';

const ink = 0x1b2030;
export const paint = new Texture();

// The original two B2 paths are closed solids with a rounded bevel.
function tailShape(bevel: number) {
  const scale = 2.19 * 180 / 321 / units;
  const outlines = curves.map((path, index) => {
    // Keep the superscript clear of the bevel on the long stroke.
    const coords = index === 1 ? path.map((v, i) => i % 2 ? 294 + (v - 294) * .84 : v + 9) : path;
    const outline = new Shape();
    outline.moveTo(coords[0] * scale, coords[1] * scale);
    for (let i = 2; i < coords.length; i += 6) {
      outline.bezierCurveTo(coords[i] * scale, coords[i+1] * scale, coords[i+2] * scale,
        coords[i+3] * scale, coords[i+4] * scale, coords[i+5] * scale);
    }
    outline.closePath();
    return outline;
  });
  return new ExtrudeGeometry(outlines, {
    curveSegments: 3, depth: .06, bevelSegments: 3, bevelSize: bevel, bevelThickness: bevel,
  }).translate(0, 0, -.03);
}
export const markShapes = [tailShape(.004), tailShape(.007)];
function tailMark(tail: Group) {
  mesh(tail, markShapes[0], 0x121831).material.roughness = .65;
  tail.add(new Mesh(markShapes[1], new MeshBasicMaterial({ color: 0x435071, side: BackSide })));
}

// Project the coloured face details onto the curved front. Each contour has
// its own depth and deforms in local space when blinking or changing expression.
function feature(parent: Group, color: number, depth: number, capsule = false) {
  // Vertical strips follow the cheek curvature and keep smiles concave.
  const geometry = new PlaneGeometry(2, 2, 18, 5);
  const point = new Vector3();
  const points = geometry.getAttribute('position');
  const circle = points.array.slice();
  for (let i = 0; i < points.count; i++) {
    const a = circle[i * 3] * Math.PI / 2;
    circle[i * 3] = Math.sin(a);
    circle[i * 3 + 1] *= Math.cos(a);
  }
  const mark = new Mesh(geometry, new MeshBasicMaterial({ color }));
  mark.frustumCulled = false;
  parent.add(mark);
  let previous: number[] = [];
  return (cx: number, cy: number, rx: number, ry: number, curve = 0, tilt = 0) => {
    mark.visible = ry > .0001;
    if (!mark.visible) return;
    if (previous[0] === cx && previous[1] === cy && previous[2] === rx &&
        previous[3] === ry && previous[4] === curve && previous[5] === tilt) return;
    previous = [cx, cy, rx, ry, curve, tilt];
    for (let i = 0; i < points.count; i++) {
      const u = circle[3 * i], v = circle[3 * i + 1];
      const round = capsule && ry < rx;
      const arc = round ? Math.max(-1, Math.min(1, 1.35 * u)) : u;
      const x = cx + (round ? (rx - ry) * arc + u * ry : u * rx);
      const y = cy - v * ry + arc * (tilt + arc * curve);
      cheek(point, x, y, depth + relief);
      points.setXYZ(i, point.x, point.y, point.z);
    }
    points.needsUpdate = true;
  };
}

// Nested, shallow ellipsoids. The white follows the cheek, the iris
// follows the cornea and the small catchlight sits on the iris. Gaze and
// eyelids deform the same closed surfaces, including their hidden backs.
function eyeLens(body: Group, side: number) {
  const layers = [0xf9f6f4, ink, 0xffffff].map((color, i) => {
    const g = new SphereGeometry(1, i === 2 ? 20 : 40, i === 2 ? 12 : 24);
    const lens = mesh(body, g, color);
    lens.frustumCulled = false;
    lens.material.roughness = i === 1 ? .73 : .6;
    lens.material.emissive.setHex(color).multiplyScalar(i === 2 ? .6 : .12);
    return { lens, g, positions: g.attributes.position, unit: g.attributes.position.array.slice() };
  });
  const pt = new Vector3(), cx = side * 254.5;
  let lastX = NaN, lastY = NaN, lastH = NaN;
  return (px: number, py: number, h: number) => {
    if (lastX === px && lastY === py && lastH === h) return;
    const lidsChanged = h !== lastH;
    lastX = px; lastY = py; lastH = h;
    const lensHeight = (x: number, y: number, rx: number, ry: number) =>
      Math.sqrt(Math.max(0, 1 - (x / rx) ** 2 - (y / (ry * h)) ** 2));
    const shape = [
      [cx, 499, 73, 78, .039],
      [px, py, 47, 63, .014],
      [px - 15, py - 28 * h, 15, 19, .006],
    ];
    layers.forEach(({ lens, g, positions, unit }, i) => {
      if (i === 0 && !lidsChanged) return;
      lens.visible = h > 0;
      if (!lens.visible) return;
      const [mx, my, rx, ry, depth] = shape[i];
      for (let j = 0; j < positions.count; j++) {
        const x = mx + rx * unit[3*j], y = my - ry * h * unit[3*j+1];
        let lift = relief + depth * unit[3*j+2];
        if (i > 0) lift += .039 * lensHeight(x-cx, y-499, 73, 78);
        if (i > 1) lift += .014 * lensHeight(x-px, y-py, 47, 63);
        cheek(pt, x, y, lift);
        positions.setXYZ(j, pt.x, pt.y, pt.z);
      }
      positions.needsUpdate = true;
      g.computeVertexNormals();
    });
  };
}

function eye(body: Group, side: number) {
  const lens = eyeLens(body, side);
  const blink = feature(body, ink, .013);
  const brow = feature(body, ink, .015);
  const blush = feature(body, 0xff91ab, .012);
  return (r: Rig) => {
    const x = side * 254.5;
    const h = 1 - Math.min(1, Math.max(0, r.lids + (side === -1 ? r.wink : 0)));
    const visible = h < .24 ? 0 : h;
    const px = x + r.lookX * 15, py = 499 - r.lookY * 12 * h;
    lens(px, py, visible);
    blink(x, 499, 57, visible ? 0 : 9, -23);
    brow(x, 400, 60, 8 * Math.abs(r.brow), 7, -side * r.brow * 23);
    blush(x, 598, 48, 19 * r.blush);
  };
}

// Revolve a single rounded profile so the toes and the back of the
// paw form one volume. The two grooves follow its front surface.
function paw(actor: Group, rear: boolean, side: number) {
  const joint = group(actor);
  const node = group(joint);
  node.rotation.y = side * .08;
  node.scale.setScalar(rear ? .9 : 1);
  if (!rear) node.scale.y = .94;
  const blue = rear ? 0x005dcc : 0x008df4;
  const profile = [
    [0, -.151], [.083, -.149], [.135, -.14], [.17, -.121], [.193, -.094],
    [.202, -.063], [.203, -.027], [.197, .01], [.186, .043], [.169, .082],
    [.155, .13], [.136, .163], [.102, .185], [.066, .198], [0, .202],
  ];
  mesh(node, new LatheGeometry(profile.map(([radius,y]) => new Vector2(radius,y)), 36), blue);
  for (const s of [-1, 1]) {
    tube(node, 0x084caa, [[s*.076, -.146, .085], [s*.086, -.123, .148],
      [s*.083, -.09, .176], [s*.07, -.058, .192]], .0085);
  }
  if (!rear) {
    tube(node, 0x78ceff, [[-.143, .005, .139], [-.122, .038, .148],
      [-.09, .06, .161], [-.063, .072, .161]], .019);
  }
  return joint;
}

// Keep the entire paw against the shell, without stretching a leg between
// the body and a distant target. Find the closest point on the lower rings.
const sockets = Array.from({ length: 24 }, (_, i) => {
  const row = 360 + i * 17;
  return { ...section(row), y: (409 - row) / units };
});
function shortPaw(actor: Group, skin: Group, body: Group, foot: Group, rear: boolean) {
  const wrist = ball(actor, rear ? 0x1257bc : 0x0782f3, 0, 0, 0, .144, .144, .144);
  const orientation = new Quaternion(), inverse = new Quaternion();
  const pt = new Vector3(), anchor = new Vector3(), delta = new Vector3();
  return () => {
    wrist.visible = foot.visible;
    if (!foot.visible) return;
    orientation.multiplyQuaternions(body.quaternion, skin.quaternion);
    pt.subVectors(foot.position, body.position).applyQuaternion(inverse.copy(orientation).invert());
    let best = Infinity;
    for (const s of sockets) {
      const k = Math.max(1, ((pt.x / s.rx) ** 4 + ((pt.z - s.center) / s.rz) ** 4) ** .25);
      delta.set(pt.x / k, s.y, s.center + (pt.z - s.center) / k);
      const distance = delta.distanceToSquared(pt);
      if (distance < best) { best = distance; anchor.copy(delta); }
    }
    anchor.applyQuaternion(orientation).add(body.position);
    delta.subVectors(foot.position, anchor).clampLength(0, .226);
    foot.position.copy(anchor).add(delta);
    wrist.position.copy(anchor).addScaledVector(delta, .42);
  };
}

export class Rig {
  stage = new Group();
  actor = group(this.stage);
  body = group(this.actor);
  skin = group(this.body);
  tail = group(this.skin, 0, .715, -.69);
  left = paw(this.actor, false, -1);
  right = paw(this.actor, false, 1);
  backLeft = paw(this.actor, true, -1);
  backRight = paw(this.actor, true, 1);
  sky = group(this.stage, 0, 1.16, 0);
  span = 3.65;
  lookX = 0;
  lookY = 0;
  lids = 0;
  wink = 0;
  smile = 0;
  open = 0;
  brow = 0;
  blush = 0;

  private eyes = [eye(this.skin, -1), eye(this.skin, 1)];
  private mouth = feature(this.skin, ink, .012, true);
  private tongue = feature(this.skin, 0xff8791, .018);
  private feet = [this.left, this.right, this.backLeft, this.backRight];
  private joints = this.feet.map((f, i) => shortPaw(this.actor, this.skin, this.body, f, i > 1));

  constructor() {
    const base = mesh(this.skin, shell, 0xfffcf9);
    base.material.emissive.setScalar(.15);
    const coat = mesh(this.skin, tiles, 0xffffff);
    coat.material.map = coat.material.emissiveMap = paint;
    coat.material.emissive.setScalar(.29);
    coat.material.roughness = .79;
    this.tail.scale.set(1, 1.16, .84);
    tailMark(this.tail);
  }

  reset(t: number) {
    this.tail.position.x = 0;
    this.skin.rotation.set(0, 0, 0);
    this.actor.position.set(0, 0, 0);
    this.actor.rotation.set(0, -b2Angle, 0);
    this.actor.scale.setScalar(1);
    this.body.position.set(0, .94 + .014 * Math.sin(TAU * t), 0);
    this.body.rotation.set(.024 * Math.sin(TAU * t), 0, 0);
    this.tail.rotation.set(-.24 + .1 * Math.sin(TAU * t), 0, .083 * Math.sin(TAU * t));
    this.feet.forEach((foot, i) => {
      const side = i % 2 ? 1 : -1;
      if (i < 2) foot.position.set(side * .464, .142, .945);
      else foot.position.set(side * .727, .136, -.51);
      foot.rotation.set(0, 0, 0);
    });
    this.lookX = this.lookY = this.brow = this.open = this.blush = this.wink = 0;
    this.smile = .98;
    this.lids = pulse(.79, .816, .85, t);
  }

  finish() {
    for (const attach of this.joints) attach();
    for (const display of this.eyes) display(this);
    const h = this.open * 39;
    this.mouth(0, 573, 43 - h * .12, 8 + h, -16 * this.smile);
    this.tongue(0, 573 + .64 * h, 26, 13 * this.open, -9 * this.smile);
  }
}
