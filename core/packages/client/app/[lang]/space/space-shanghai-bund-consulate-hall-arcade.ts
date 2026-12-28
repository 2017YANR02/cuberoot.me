import * as THREE from 'three';
import { both, floor, gallery, high, lid, lightWell, pi, type House, type Frame } from './space-shanghai-bund-consulate-hall-kit';
import { arc, pictureFrame } from './space-shanghai-bund-consulate-hall-house';

type Palette = House['m'];

// Ionic scrolls are part of the pilaster relief. The shaft stays shallow
// so the impost and the neck can project without narrowing the opening.
function ionic(f: Frame, m: Palette, h: number) {
  f.box(m.mould, 0, h * .5, .065, .418, h - .069, .129);
  for (const [v, w, ht, t] of [[.118, .654, .236, .225], [.268, .583, .068, .207],
    [.356, .512, .095, .189], [h - .442, .507, .055, .18], [h - .267, .684, .15, .221],
    [h - .143, .731, .093, .278], [h - .041, .78, .084, .294]]) {
    f.box(m.mould, 0, v, t / 2, w, ht, t);
  }
  for (const s of both) {
    const u = s * .234, v = h - .31;
    f.shape(m.gauze, new THREE.TorusGeometry(.097, .024, 4, 10), u, v, .24);
    f.ball(m.mould, u, v, .246, .067, .067, .052);
    f.ball(m.gilding, u, v, .295, .023, .023, .018);
  }
  for (let k = -2; k <= 2; k++) f.box(m.wall, k * .071, h / 2, .131, .028, h - .969, .016);
}

function archHead(f: Frame, m: Palette, r: number, h: number, spring: number, rise: number, depth: number) {
  const edge = arc(r, rise, spring, 20);
  f.relief(m.wall, [...edge, [r, h], [-r, h]], -depth / 2, depth);
  for (const sign of both) {
    const a = f.at(0, 0, sign * depth / 2, sign === 1 ? 0 : pi);
    // The projecting architrave has its own intrados. Lay the narrow
    // ochre fillet directly on the plaster without a second solid arch.
    const band = arc(r + .122, rise + .122, spring, 20);
    const gild = arc(r + .155, rise + .155, spring, 20);
    const strip = (mat: typeof m.wall, inner: typeof edge, outer: typeof edge, back: number, front: number) => {
      const xyz: number[] = [], uv: number[] = [];
      for (let i = 1; i < inner.length; ++i) {
        for (const [index, side] of [[i - 1, 0], [i, 0], [i - 1, 1], [i - 1, 1], [i, 0], [i, 1]]) {
          const [u, v] = (side ? outer : inner)[index];
          xyz.push(u, v, side ? front : back);
          uv.push(index / (inner.length - 1), side);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      a.shape(mat, geo);
    };
    strip(m.mould, edge, band, .082, .028);
    strip(m.mould, edge, edge, 0, .082);
    strip(m.gauze, band, gild, .027, .002);
    a.relief(m.mould, [[-.106, spring + rise - .033], [.106, spring + rise - .033],
      [.159, spring + rise + .244], [-.159, spring + rise + .244]], -.011, .171);
    for (const s of both) {
      a.box(m.mould, s * (r + .057), spring * .5, .037, .116, spring, .087);
      a.box(m.mould, s * (r + .091), spring - .051, .073, .239, .097, .154);
      a.box(m.stair, s * (r + .086), .127, .067, .182, .254, .142);
    }
  }
}

function screen(f: Frame, m: Palette, width: number, height: number, openings: [number, number][],
  ionicTrim: boolean, upperGuard: boolean, depth = .248) {
  let a = -width / 2;
  const pier = (b: number) => {
    if (b <= a) return;
    const w = b - a, x = (a + b) / 2;
    f.box(m.wall, x, height * .5, 0, w - .0008, height, depth);
    for (const s of both) {
      const face = f.at(x, 0, s * depth / 2, s === 1 ? 0 : pi);
      if (ionicTrim && w > 1.118) ionic(face, m, height - .51);
      else if (w > 1.33) {
        pictureFrame(face.at(0, 2.458, .04), m.mould, w - .646, 2.442, .049, .058);
        face.box(m.timber, 0, .094, .052, w, .188, .098);
      }
    }
  };
  for (const [x, r] of openings) {
    pier(x - r);
    const door = f.at(x, 0, 0);
    archHead(door, m, r, height, 2.69, r * .794, depth);
    if (upperGuard) {
      door.box(m.dark, 0, .993, 0, 2 * r + .011, .081, .11);
      door.box(m.gilding, 0, .94, 0, 2 * r, .026, .078);
      door.box(m.inlay, 0, .051, 0, 2 * r, .102, .134);
      const n = Math.ceil(2 * r / .185);
      for (let j = 1; j < n; j++) {
        const x = r * (2 * j / n - 1);
        door.box(m.iron, x, .512, 0, .032, .843, .032);
        if (j % 4 === 1) door.ball(m.brass, x, .609, 0, .061, .088, .051);
      }
    }
    a = x + r;
  }
  pier(width / 2);
  for (const s of both) {
    f.box(m.mould, 0, height - .304, s * (depth / 2 + .057), width, .162, .116);
    f.box(m.gauze, 0, height - .211, s * (depth / 2 + .071), width, .041, .157);
    f.box(m.mould, 0, height - .108, s * (depth / 2 + .102), width, .171, .208);
  }
}

function roof({ main, m }: House) {
  const axis = main.at(0, high, lightWell);
  // An inner secondary diffuser follows the barrel over the old light well.
  // The outer barrel is already in the estate and is never exported twice.
  const n = 16;
  const z = (i: number) => 3.665 * (i * 2 / n - 1);
  const y = (i: number) => -.157 - .765 * (z(i) / 3.665) ** 2;
  for (let i = 1; i <= n; i++) {
    const dz = z(i) - z(i - 1), dy = y(i) - y(i - 1);
    const sheet = new THREE.PlaneGeometry(10.049, Math.hypot(dz, dy)).rotateX(pi / 2 - Math.atan2(dy, dz));
    const d = z(i), h = y(i);
    axis.shape(m.diffuse, sheet, 0, (h + y(i - 1)) / 2, (d + z(i - 1)) / 2);
    if (i < n && i % 2 === 0) axis.box(m.brass, 0, h - .017, d, 10.037, .056, .053);
    for (let j = -4; j <= 4; j++) {
      const x = j * 1.232;
      axis.line(m.iron, [x, y(i - 1) - .041, z(i - 1)], [x, h - .041, d], .068);
    }
  }
  for (const sign of both) {
    axis.box(m.mould, 0, -.996, 3.571 * sign, 10.183, .176, .239);
    axis.box(m.mould, 4.965 * sign, -.546, 0, .139, 1.147, 7.334);
    axis.box(m.gilding, 0, -1.091, 3.523 * sign, 9.938, .054, .217);
  }
}

function pavement({ main, m }: House) {
  const p = main.at(0, floor, lightWell);
  const radius = 2.092;
  for (const [r, w, mat] of [[radius, .099, m.inlay], [radius - .144, .043, m.gauze], [radius - .226, .042, m.inlay],
    [.559, .083, m.inlay], [.387, .041, m.brass]] as const) {
    p.shape(mat, new THREE.RingGeometry(r - w / 2, r + w / 2, 64).rotateX(-pi / 2), 0, .003, 0);
  }
  // Radial stem, paired leaves and an ivory stone drop. Each inlay lies
  // in a single plane, a few millimetres above the load-bearing slab.
  for (let j = 0; j < 12; ++j) {
    const f = p.at(0, .005, 0, j * pi / 6);
    for (const sign of both) {
      const leaf = f.at(sign * .164, 0, 1.199, -sign * .372);
      leaf.shape(m.gauze, new THREE.CircleGeometry(1, 12).scale(.081, .317, 1).rotateX(-pi / 2));
    }
    f.tile(m.brass, 0, .0004, 1.114, .031, .837);
    f.shape(m.inlay, new THREE.CircleGeometry(1, 10).scale(.119, .196, 1).rotateX(-pi / 2), 0, .001, 1.611);
    f.tile(m.gauze, 0, .002, 1.615, .029, .201);
  }
  p.shape(m.brass, new THREE.CircleGeometry(.188, 24).rotateX(-pi / 2), 0, .005, 0);
}

export function arcade(h: House) {
  const { main, m } = h;
  const front: [number, number][] = [[-4.47, 1.17], [0, 1.461], [4.47, 1.17]];
  const rear: [number, number][] = [[-4.57, 1.032], [0, 1.413], [4.57, 1.032]];
  for (const upper of [false, true]) {
    const y = upper ? gallery : floor, ceiling = upper ? high : lid;
    const height = ceiling - y;
    screen(main.at(0, y, upper ? 15.706 : 16.286), m, 14.747, height, front, !upper, false);
    screen(main.at(0, y, 37.181), m, 14.766, height, rear, upper, false);
    for (const sign of both) {
      screen(main.at(0, y, lightWell + sign * 3.774), m, 10.416, height,
        [[-3.267, .977], [0, 1.269], [3.267, .977]], false, upper);
      screen(main.at(sign * 5.124, y, lightWell, pi / 2), m, 7.29, height,
        [[-1.774, 1.167], [1.774, 1.167]], false, upper);
    }
  }
  for (const sign of both) {
    main.box(m.mould, 0, gallery - .168, lightWell + sign * 3.673, 10.044, .343, .207);
    main.box(m.gilding, 0, gallery - .107, lightWell + sign * 3.559, 10.022, .029, .059);
    main.box(m.mould, sign * 5.009, gallery - .168, lightWell, .207, .344, 7.197);
    main.box(m.gilding, sign * 4.894, gallery - .107, lightWell, .059, .029, 7.191);
  }
  roof(h);
  pavement(h);
}
