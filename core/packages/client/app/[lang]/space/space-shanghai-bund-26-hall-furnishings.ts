import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pi, sides, type Finish, type Frame, type Hall } from './space-shanghai-bund-26-hall-kit';
import type { Plan } from './space-shanghai-block';

export function upholstered(h: Hall, f: Frame, colour: Finish, arms = true) {
  const { m } = h;
  for (const sx of sides) {
    for (const sz of sides) {
      const x = sx * .279, z = sz * .243;
      f.rod(m.dark, [x * 1.1, .025, z * 1.11], [x, .383, z], .054);
      f.disc(m.brass, x * 1.1, .028, z * 1.111, .043, .054, 8, .039);
    }
    f.box(m.walnut, sx * .277, .291, 0, .049, .128, .495);
    if (arms) {
      f.rod(m.walnut, [sx * .303, .358, .245], [sx * .329, .664, .267], .052);
      f.add(m.dark, new RoundedBoxGeometry(.088, .071, .595, 1, .02).rotateX(.069), sx * .328, .691, -.01);
      f.box(m.brass, sx * .325, .634, .27, .061, .031, .059);
    }
  }
  f.box(m.dark, 0, .33, 0, .666, .082, .567);
  f.add(colour, new RoundedBoxGeometry(.642, .143, .571, 2, .064), 0, .42, .023);
  // The concave back and its timber rim share a bowed and raked profile.
  const n = 10;
  const profile = (a: number, y: number, pad: number) => {
    const x = .32 * a;
    const z = -.327 + a * a * .085 - (y - .54) * .158 + pad;
    return new THREE.Vector3(x, y, z);
  };
  const top = (a: number) => .994 - .076 * a * a;
  const row = (i: number) => 2 * i / n - 1;
  const skin: number[] = [], uv: number[] = [], ids: number[] = [];
  const rail: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const a = row(i);
    rail.push(profile(a, top(a), 0));
    for (const [y, p] of [[.426, -.006], [.516, .047], [.744, .069], [top(a) - .061, .055],
      [top(a) - .01, 0], [top(a) - .042, -.038], [.692, -.046], [.44, -.041], [.426, -.006]]) {
      const k = skin.length / 3;
      skin.push(...profile(a, y, p).toArray()); uv.push(a, y);
      if (i && k % 9) ids.push(k - 10, k - 1, k, k - 10, k, k - 9);
    }
  }
  const back = new THREE.BufferGeometry();
  back.setAttribute('position', new THREE.Float32BufferAttribute(skin, 3));
  back.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  back.setIndex(ids); back.computeVertexNormals();
  f.add(colour, back);
  for (const s of sides) {
    f.rod(m.walnut, [s * .321, .32, -.235], profile(s, top(s), 0).toArray(), .069);
    f.ball(m.brass, ...profile(s, top(s) + .008, 0).toArray(), .04);
  }
  f.add(m.walnut, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), 10, .032, 6));
}

// Glazed foot, shoulder and lip with a cobalt band and painted petal panels.
// The 2014 bank account confirms a porcelain collection but not its designs.
export function porcelain(h: Hall, f: Frame, height: number, broad = false) {
  const { m } = h;
  const w = height * (broad ? .318 : .236);
  const lathe = (mat: Finish, path: Plan) =>
    f.turn(mat, 0, 0, 0, path.map(([r, y]) => [w * r, height * y]), 18);
  lathe(m.china, [[.641, 0], [.684, .071], [.567, .116], [.736, .238], [.913, .401], [1, .597],
    [.967, .664], [.731, .739], [.427, .801], [.39, .915], [.527, .973], [.524, 1],
    [.427, 1], [.317, .92], [.337, .81]]);
  f.disc(m.blue, 0, .813 * height, 0, .349 * w, .021, 14);
  lathe(m.blue, [[.656, .013], [.685, .055], [.677, .064]]);
  lathe(m.blue, [[.886, .362], [.924, .401]]);
  lathe(m.blue, [[1.008, .595], [.997, .633]]);
  lathe(m.blue, [[.485, .966], [.541, .983], [.54, .997]]);
  for (let i = 0; i < 12; i++) {
    const a = f.at(0, 0, 0, i * pi / 6);
    const petal: Plan = [[0, .409], [.134, .493], [.098, .534], [0, .58], [-.099, .526], [-.116, .495]];
    const outline = new THREE.Shape(petal.map(([x, y]) => new THREE.Vector2(x * w, y * height)));
    const geo = new THREE.ShapeGeometry(outline), p = geo.attributes.position;
    for (let j = 0; j < p.count; j++) p.setZ(j, w * (.922 + .437 * (p.getY(j) / height - .4)));
    geo.computeVertexNormals();
    a.add(m.blue, geo);
  }
}

export function displayCase(h: Hall, f: Frame) {
  const { m } = h;
  f.box(m.dark, 0, .058, 0, .876, .116, .782);
  f.box(m.walnut, 0, .435, 0, .777, .68, .678);
  f.box(m.brass, 0, .759, 0, .823, .025, .723);
  f.box(m.dark, 0, .803, 0, .853, .064, .764);
  f.box(m.linen, 0, .835, 0, .752, .035, .668);
  for (const s of sides) {
    for (const t of sides) f.box(m.cast, s * .374, 1.376, t * .322, .026, 1.095, .026);
    f.sheet(m.glass, 0, 1.369, s * .323, .751, 1.081);
    f.at(s * .376, 1.369, 0, pi / 2).sheet(m.glass, 0, 0, 0, .649, 1.081);
  }
  f.box(m.walnut, 0, 1.945, 0, .819, .071, .708);
  f.box(m.brass, 0, 1.906, 0, .806, .013, .699);
  f.disc(m.light, 0, 1.884, 0, .113, .037);
  f.glow(0, 1.771, 0, .1);
  f.disc(m.dark, 0, .891, 0, .219, .081, 20, .199);
  porcelain(h, f.at(0, .93, 0), .697);
  f.add(m.china, new THREE.BoxGeometry(.199, .084, .008).rotateX(-.25), .217, .895, .224);
  for (let i = 0; i < 3; i++)
    f.box(i ? m.cast : m.blue, .201, .878 + i * .02, .239 - i * .005, .1 + .024 * i, .005, .004);
}

export function inkLandscape(h: Hall, f: Frame, w: number, height: number, phase = 0) {
  const { m } = h;
  f.box(m.dark, 0, 0, 0, w, height, .062);
  f.box(m.brass, 0, 0, .027, w - .074, height - .074, .025);
  f.box(m.linen, 0, 0, .037, w - .099, height - .099, .018);
  const width = w - .292, ht = height - .282;
  f.sheet(m.china, 0, 0, .049, width, ht);
  const sun = phase > 0 ? -.175 : .257, radius = (.068 + .026 * Math.cos(phase)) * ht;
  f.disc(m.red, sun * width, .282 * ht, .052, radius, .004, 24, radius, true);
  for (let i = 0; i < 3; i++) {
    const ridge: Plan = [];
    for (let j = 0; j <= 38; j++) {
      const t = j / 38, rise = Math.abs(Math.sin(6.25 * t + phase + i * .57) + .34 * Math.cos(13 * t + i));
      const high = -.106 - .166 * i + (.344 - .055 * i) * rise + .039 * Math.sin(31 * t + phase) + .014 * Math.cos(141 * t);
      ridge.push([width * (t - .5), ht * high]);
    }
    ridge.push([width / 2, -.5 * ht], [-width / 2, -.5 * ht]);
    f.mould([m.stone, m.onyx, m.blue][i], ridge, .058 + .004 * i);
  }
  f.box(m.red, width * .436, -.368 * ht, .071, .053, .083, .007);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 9 - 2 * i; j++)
      f.sheet(m.iron, -.412 * width - i * .038 + .006 * Math.sin(i + j), (.402 - j * .049) * ht,
        .073, .012 + .011 * Math.sin(j * 2.3) ** 2, .016 + .002 * (j % 5));
  }
}

export function leaves(h: Hall, f: Frame, height: number) {
  const { m } = h;
  f.disc(m.stone, 0, .219, 0, .208, .438, 16, .293);
  f.disc(m.onyx, 0, .445, 0, .305, .072, 16, .306);
  f.disc(m.dark, 0, .482, 0, .273, .018);
  for (let i = 0; i < 13; i++) {
    const a = f.at(0, .471, 0, i * 2.4);
    const top = (height - .45) * (.484 + .515 * (i % 4) / 3);
    const reach = .461 - .202 * (i % 4) / 3;
    a.rod(m.leaf, [0, 0, 0], [reach * .465, top * .606, 0], .013);
    const blade = new THREE.OctahedronGeometry(1).scale(.132, top * .326, .032);
    blade.rotateZ(-.36 - .091 * (i % 4)).rotateX(.222 * Math.sin(i));
    a.add(m.leaf, blade, reach * .703, top * .784, 0);
  }
}
