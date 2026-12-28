import * as THREE from 'three';
import { both, floor, gallery, pi, type Frame, type House, type Paint } from './space-shanghai-bund-consulate-hall-kit';
import { pictureFrame } from './space-shanghai-bund-consulate-hall-house';

type Palette = House['m'];

function vase(f: Frame, m: Palette) {
  f.turn(m.lapis, 0, 0, 0, [[.071, 0], [.088, .018], [.072, .052], [.139, .159],
    [.141, .212], [.052, .317], [.062, .377], [.049, .377], [.037, .314]], 12);
  f.turn(m.gilding, 0, 0, 0, [[.058, .361], [.064, .375], [.059, .388], [.048, .388]], 12);
  for (let j = 0; j < 6; j++) {
    const a = f.at(0, 0, 0, j * pi / 3);
    a.ball(m.china, 0, .191, .135, .041, .064, .011);
  }
}

function fire(f: Frame, m: Palette) {
  f.box(m.inlay, 0, .026, .351, 2.482, .053, .736);
  f.box(m.dark, 0, .539, .136, 1.267, 1.045, .263);
  f.box(m.iron, 0, .517, .277, 1.145, .952, .047);
  for (const s of both) {
    f.box(m.tile, s * .762, .626, .202, .381, 1.167, .409);
    f.box(m.stair, s * .767, .132, .226, .439, .192, .469);
    f.box(m.mould, s * .775, 1.014, .24, .456, .151, .501);
    f.box(m.brass, s * .593, .523, .441, .045, .943, .072);
    f.box(m.brass, s * .445, .246, .513, .042, .413, .042);
    f.ball(m.gilding, s * .445, .464, .513, .054, .071, .054);
    for (let k = -1; k <= 1; k++) f.box(m.stair, s * .759 + k * .069, .603, .409, .031, .605, .024);
  }
  f.box(m.tile, 0, 1.116, .221, 1.899, .267, .427);
  f.box(m.gilding, 0, 1.224, .258, 2.036, .047, .512);
  f.box(m.tile, 0, 1.31, .272, 2.178, .128, .571);
  f.box(m.brass, 0, 1.01, .444, 1.251, .046, .071);
  for (let k = 0; k < 4; k++) f.box(m.iron, 0, .107 + k * .071, .498, .953, .023, .027);
  for (let k = -4; k <= 4; k++) f.line(m.iron, [k * .093, .091, .371], [k * .093, .316, .514], .027);
  const over = f.at(0, 2.671, .109);
  pictureFrame(over, m.timber, 1.956, 2.151, .129, .142);
  pictureFrame(over.at(0, 0, .052), m.gilding, 1.778, 1.969, .047, .084);
  over.box(m.green, 0, 0, -.033, 1.763, 1.965, .069);
  // Gilt foliage over the marble mantel is a low-relief motif, with no
  // external art or fabricated reflected scene behind the gilt surround.
  for (const angle of [0, .663, -.663]) {
    const stalk = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -.729, .016),
      new THREE.Vector3(Math.sin(angle) * .839, .021, .025),
      new THREE.Vector3(Math.sin(angle) * .926, Math.cos(angle) * .743, .028));
    over.shape(m.gilding, new THREE.TubeGeometry(stalk, 5, .013, 4, false));
    for (let j = 1; j < 5; j++) {
      const pt = stalk.getPoint(.192 * j);
      const sign = j % 2 ? 1 : -1;
      over.shape(m.gilding, new THREE.CircleGeometry(1, 8).scale(.136, .047, .011)
        .rotateZ(-sign * .657), pt.x - sign * .09, pt.y + .067, .026 + .011 * angle);
    }
  }
  for (const s of both) vase(f.at(s * .776, 1.374, .311), m);
}

// A continuous upholstered tub back rises out of two tapered arms. A
// revolved profile alone would leave the front of the chair closed.
function armchair(f: Frame, m: Palette, cloth: Paint) {
  for (const s of both) for (const t of both) {
    f.line(m.timber, [s * .333, .008, t * .297], [s * .304, .301, t * .251], .062);
  }
  const base = new THREE.CylinderGeometry(.411, .366, .143, 12).scale(1, 1, .956);
  f.shape(m.dark, base, 0, .29, -.031);
  f.ball(cloth, 0, .411, .018, .41, .114, .389, 1);
  const ring = 14, points: number[] = [], uv: number[] = [], ix: number[] = [];
  const profile = [[.395, 0], [.457, .136], [.469, .91], [.426, 1], [.355, .953], [.321, .24], [.343, .058]];
  for (let i = 0; i <= ring; ++i) {
    const u = i / ring, a = (u - .5) * 4.30;
    const rise = .395 + .316 * Math.sin(pi * u) ** 3;
    for (let k = 0; k < profile.length; ++k) {
      const [r, t] = profile[k], v = i * profile.length + k;
      points.push(r * Math.sin(a), .308 + rise * t, -.013 - r * Math.cos(a) - t * .041);
      uv.push(u, t);
      if (k && i) {
        const p = v - profile.length;
        ix.push(p - 1, p, v, p - 1, v, v - 1);
      }
    }
  }
  for (let j = 1; j < profile.length - 1; j++) {
    const end = ring * profile.length;
    ix.push(0, j + 1, j, end, end + j, end + j + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  f.shape(cloth, geo);
  f.shade(.593);
}

function table(f: Frame, m: Palette, tea: boolean) {
  f.turn(m.timber, 0, .004, 0, [[.365, 0], [.361, .054], [.273, .086], [.086, .164],
    [.111, .237], [.086, .361], [.341, .431], [.458, .442]], 12);
  f.turn(m.brass, 0, 0, 0, [[.451, .434], [.482, .454], [.484, .477]], 16);
  f.shape(m.dark, new THREE.CylinderGeometry(.495, .487, .041, 20), 0, .488, 0);
  if (tea) {
    for (const s of both) {
      const c = f.at(s * .226, .509, s * .117, s * .812);
      c.turn(m.china, 0, 0, 0, [[.027, 0], [.083, .01], [.091, .029], [.068, .023],
        [.033, .014], [.031, .018], [.038, .038], [.046, .086], [.04, .086]], 10);
      c.shape(m.dark, new THREE.CircleGeometry(.04, 10).rotateX(-pi / 2), 0, .08, 0);
      c.shape(m.gilding, new THREE.TorusGeometry(.021, .0047, 4, 9), .047, .061, 0);
    }
    f.turn(m.china, 0, .51, -.146, [[.054, 0], [.078, .021], [.082, .069], [.061, .11], [.047, .13]], 12);
    f.turn(m.gilding, 0, .64, -.146, [[.058, 0], [.049, .012], [.014, .023]], 10);
    f.ball(m.lapis, 0, .672, -.146, .018, .018, .018);
    f.shape(m.china, new THREE.TorusGeometry(.051, .009, 5, 12), .078, .592, -.146);
    f.shape(m.china, new THREE.CylinderGeometry(.014, .033, .115, 8).rotateZ(.892), -.106, .601, -.146);
  } else {
    const book = f.at(.107, .511, .044, .274);
    book.box(m.red, 0, .009, 0, .327, .018, .265);
    book.box(m.china, 0, .034, .003, .311, .034, .256);
    book.box(m.red, 0, .056, 0, .327, .011, .265);
    book.box(m.gilding, 0, .063, -.023, .159, .003, .008);
    book.box(m.gilding, 0, .063, .009, .105, .003, .006);
    vase(f.at(-.221, .509, -.062), m);
  }
  f.shade(.442);
}

function palm(f: Frame, m: Palette) {
  f.turn(m.lapis, 0, .003, 0, [[.187, 0], [.223, .053], [.196, .149], [.32, .533],
    [.312, .608], [.286, .629], [.254, .601], [.257, .54]], 12);
  f.turn(m.gilding, 0, 0, 0, [[.323, .516], [.319, .548]], 12);
  f.shape(m.dark, new THREE.CircleGeometry(.264, 12).rotateX(-pi / 2), 0, .59, 0);
  for (let j = 0; j < 17; ++j) {
    const d = .39 + (j % 7) * .058, h = 1.667 + .324 * Math.sin(2.27 * j);
    const leaf = f.at(0, 0, 0, 2.398 * j);
    const p = (t: number, u = 0) => [d * t, .583 + t * (h - .583) + .384 * Math.sin(pi * t) - Math.abs(u) * .351, u];
    const xyz: number[] = [], uv: number[] = [];
    for (let i = 0; i <= 5; i++) {
      const t = i / 5, breadth = .004 + .083 * Math.sin(pi * t);
      for (const u of [-breadth, 0, breadth]) { xyz.push(...p(t, u)); uv.push(t, u); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const ix: number[] = [];
    for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) {
      const a = 3 * i + k;
      ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
    }
    geo.setIndex(ix);
    geo.computeVertexNormals();
    leaf.shape(m.leaf, geo);
  }
  f.shade(.418);
}

function drape(f: Frame, m: Palette, height: number) {
  const geo = new THREE.PlaneGeometry(1, 1, 16, 5);
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), v = p.getY(i) + .5;
    const gather = 1 - .517 * Math.exp(-52 * (v - .36) ** 2);
    p.setXYZ(i, x * gather * (.68 + .268 * (1 - v)), .058 + height * v, .095 * Math.cos(8 * pi * x) + .048 * Math.sin(pi * v));
  }
  geo.computeVertexNormals();
  f.shape(m.gauze, geo);
  f.box(m.gilding, 0, height * .4 + .039, .118, .49, .052, .049);
}

export function salon({ main, m }: House) {
  for (const s of both) {
    // The east chimney stacks in the retained roof sit over this line.
    fire(main.at(s * 7.34, floor, 12.37, s * pi / 2), m);
    const centre = main.at(s * 4.148, floor, 12.471);
    table(centre, m, s === 1);
    armchair(centre.at(-s * 1.188, 0, -.274, -s * 1.291), m, m.green);
    armchair(centre.at(s * .611, 0, 1.007, s * 2.579), m, m.red);
    armchair(centre.at(s * .729, 0, -.972, s * .637), m, m.green);
    for (const x of [1.584, 4.752]) drape(main.at(s * x, floor, 9.537), m, 4.07);
    palm(main.at(s * 6.749, floor, 14.951, s * .51), m);
    palm(main.at(s * 6.453, floor, 38.459, s * .971), m);
    for (const z of [40.25, 44.153]) armchair(main.at(s * 5.592, floor, z, s * pi / 2), m, m.green);
    table(main.at(s * 5.819, floor, 42.051, s * pi / 2), m, false);
    for (const z of [27.173, 31.054]) {
      const at = main.at(s * 6.939, gallery, z, s * pi / 2);
      at.box(m.timber, 0, .782, 0, 1.159, .087, .477);
      for (const side of both) {
        at.box(m.dark, side * .509, .391, 0, .059, .782, .387);
        at.box(m.gilding, side * .509, .713, 0, .068, .039, .399);
      }
      vase(at.at(0, .826, 0), m);
    }
  }
}
