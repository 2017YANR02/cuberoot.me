import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { landing, type Hall } from './space-shanghai-regent-hall-kit';

const west = -4.83, east = .65, rear = -12.47;
const { throat, wall, sill, pier } = landing;
const h = 4.405 - .18, soffit = 3.052;
const run = throat - rear, mid = (rear + throat) / 2;
const left = -2.219, right = .296, lintel = 2.74;
const cx = (left + right) / 2;

// Physical walls to the two fitness spaces. The room-height backing closes
// the void above the guest lobby's lower ceiling right up to the slab.
function surround(k: Hall) {
  const { m, bar, plane, place, rod } = k;
  bar(m.washed, west + .061, h / 2, mid, .122, h, run);
  bar(m.washed, (wall + east) / 2, h / 2, mid, east - wall, h, run);
  bar(m.umber, sill - .142, soffit / 2, -8.417, .196, soffit, 5.983);
  for (const [a, b] of [[west + .122, left], [right, wall]]) {
    bar(m.umber, (a + b) / 2, h / 2, throat - .082, b - a, h, .088);
    bar(m.shell, (a + b) / 2, h / 2, throat - .021, b - a, h, .033);
    bar(m.umber, (a + b) / 2, .062, throat - .012, b - a, .123, .022);
    bar(m.gold, (a + b) / 2, .133, throat - .006, b - a, .012, .01);
  }
  bar(m.shell, cx, (lintel + h) / 2, throat - .063, right - left, h - lintel, .126);
  bar(m.bronze, cx, lintel - .017, throat - .072, right - left + .052, .035, .144);
  bar(m.umber, cx, lintel - .009, throat - .122, right - left + .022, .018, .142);
  bar(m.glow, cx, lintel - .019, throat - .151, right - left - .072, .009, .022);
  bar(m.bronze, cx, .004, throat - .044, right - left, .007, .086);
  for (const side of both) {
    const x = side < 0 ? left : right;
    bar(m.bronze, x, lintel / 2, throat - .075, .048, lintel, .149);
    bar(m.gold, x - side * .017, lintel / 2, throat - .007, .009, lintel, .014);
    bar(m.umber, x - side * .025, lintel / 2, throat - .099, .019, lintel, .119);
  }
  // The reveals over the fluted stone piers follow the three door axes.
  bar(m.umber, pier - .083, 2.763, -8.425, .124, .588, 5.99);
  for (const [i, z] of [-6.184, -8.335, -10.487].entries()) {
    place(pier - .012, 2.76, z, -pi / 2, () => {
      const w = i === 2 ? 1.851 : 1.962;
      plane(m.bronze, 0, .012, .002, w, .529, 'front');
      bar(m.umber, 0, 0, .007, .292, .481, .019);
      bar(m.piano, 0, 0, .017, .267, .458, .008);
      bar(i === 1 ? m.wick : m.shell, 0, -.018, .023, .011, .228, .004);
      for (const s of both) {
        rod(i === 1 ? m.wick : m.shell, [s * .036, .065, .024], [0, .092, .024], .008, .003, false);
      }
    });
  }
  bar(m.umber, pier - .072, soffit / 2, -11.946, .143, soffit, 1.042);
  plane(m.shell, pier - .361, 1.297, -11.428, .711, 2.593, 'back');
}

// Small rectangular stone inserts in staggered rows at the foot of the lifts.
// This is the G floor weave. The upper levels use much smaller square inserts.
function weave(k: Hall) {
  const { m, plane, add } = k;
  const depth = run - .077;
  const extent = wall - sill;
  plane(m.shell, (sill + wall) / 2, .002, mid - .0385, extent, depth, 'up', .169);
  const a: number[] = [], ix: number[] = [];
  const rows = 43, cols = 21;
  function chip(x: number, z: number, width: number, length: number) {
    const u = width / 2, v = length / 2;
    const n = a.length / 3;
    a.push(x - u, .0027, z - v, x - u, .0027, z + v,
      x + u, .0027, z + v, x + u, .0027, z - v);
    ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = sill + (i + .5 + .5 * (j % 2)) * extent / cols;
    const z = rear + (j + .5) * depth / rows;
    if (x + .061 > wall || (x > -.591 && z < -6.208 && z > -11.898)) continue;
    if (x < pier && ![-6.184, -8.335, -10.487].some(u => Math.abs(z - u) < .435)) continue;
    chip(x, z - .051, .111, .023);
    chip(x, z + .026, .046, .081);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(a.length / 3 * 2), 2));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  add(m.shale, geo);
}

// Mother-of-pearl squares laid over a continuous pale backing. Slightly tilted
// faces catch the lobby light from different positions as a guest passes.
function tesserae(k: Hall, length: number, height: number) {
  const { m, plane, add } = k;
  plane(m.gauze, 0, height / 2, 0, length, height, 'front', .154);
  const nx = Math.floor(length / .052), ny = Math.floor(height / .052);
  for (const [parity, material] of [m.crystal, m.shell].entries()) {
    const a: number[] = [], ix: number[] = [];
    const w = length / nx, d = height / ny;
    for (let j = 0; j < ny; j++) for (let i = j % 2; i < nx; i += 2) {
      const q = Math.sin(i * 83.11 + j * 17.923) * 11.392;
      if ((q - Math.floor(q) > .327 ? 1 : 0) !== parity) continue;
      const x = i * w - length / 2, y = j * d, n = a.length / 3;
      const tilt = .0015 * Math.sin(q * 3.51);
      a.push(x, y, .003 - tilt, x + w - .001, y, .003 + tilt,
        x + w - .001, y + d - .001, .003 + tilt, x, y + d - .001, .003 - tilt);
      ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    const panel = new THREE.BufferGeometry();
    panel.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
    panel.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(a.length / 3 * 2), 2));
    panel.setIndex(ix);
    panel.computeVertexNormals();
    add(material, panel);
  }
}

function pearlWalls(k: Hall) {
  const { m, bar, place, plane } = k;
  place(wall - .011, .062, mid - .06, pi / 2, () => {
    tesserae(k, run - .122, soffit - .064);
    bar(m.glow, 0, -.018, .009, run - .125, .027, .017);
    bar(m.bronze, 0, -.046, .011, run - .128, .028, .028);
  });
  // Backlit woven shades sit inside the existing north perimeter.
  const centre = (wall + pier) / 2;
  const span = wall - pier;
  plane(m.gauze, centre, soffit / 2, rear + .028, span, soffit, 'front', .117);
  for (let i = 1; i < 12; i++) {
    bar(m.crystal, centre, i * soffit / 12, rear + .038, span, .004, .003);
  }
  for (const s of both) {
    bar(m.bronze, centre + s * .694, soffit / 2, rear + .044, .023, soffit, .032);
    bar(m.reed, centre + s * 1.476, soffit / 2, rear + .052, .038, soffit, .051);
  }
  place(centre, .048, rear + .089, 0, () => {
    bar(m.umber, 0, 1.497, -.023, 1.39, 2.999, .041);
    tesserae(k, 1.354, 2.994);
    bar(m.glow, 0, -.015, .008, 1.352, .018, .017);
    bar(m.gold, 0, -.036, .01, 1.387, .022, .034);
  });
}

function lantern(k: Hall) {
  const { m, bar, disc, ring, dot, place, turn } = k;
  place(-1.989, 0, -12.125, 0, () => {
    for (const s of both) for (const t of both) {
      bar(m.umber, s * .133, .438, t * .133, .014, .871, .014);
    }
    for (const y of [.028, .854]) {
      bar(m.umber, 0, y, 0, .279, .037, .281);
      if (y < .1) bar(m.gold, 0, y + .023, 0, .261, .012, .263);
    }
    for (const s of both) {
      bar(m.glass, 0, .439, s * .133, .252, .782, .004);
      bar(m.glass, s * .133, .439, 0, .004, .782, .252);
    }
    disc(m.gold, 0, .875, 0, .048, .026);
    ring(m.umber, 0, .947, 0, .061, .006, .063, true, 16);
    dot(m.gold, 0, .886, 0, .009, .019);
    disc(m.glow, 0, .246, 0, .081, .377);
    turn(m.wick, 0, .435, 0, [[.007, 0], [.012, .017], [.006, .047], [.001, .059]], 1, 9);
  });
}

function cluster(k: Hall, z: number) {
  const { m, bar, disc, ring, rod, add, place } = k;
  place(-1.871, soffit, z, pi / 4, () => {
    bar(m.umber, 0, -.018, 0, .405, .036, .404);
    bar(m.bronze, 0, -.043, 0, .388, .017, .387);
    for (let i = 0; i < 5; i++) {
      const x = i ? (i % 2 ? -.11 : .11) : 0, v = i ? (i <= 2 ? -.11 : .11) : 0;
      const length = i ? .232 : .307;
      disc(m.gold, x, -.065, v, .049, .035);
      disc(m.wick, x, -.076 - length / 2, v, .018, length);
      add(m.glass, new THREE.CylinderGeometry(.071, .072, length, 18, 1, true),
        x, -.078 - length / 2, v);
      ring(m.crystal, x, -.078 - length, v, .072, .0034, .072, false, 16);
      for (let q = 0; q < 12; q++) {
        const a = 2 * pi * q / 12, u = x + .071 * Math.cos(a), b = v + .071 * Math.sin(a);
        rod(m.crystal, [u, -.078, b], [u, -.079 - length, b], .008, .006, false);
      }
    }
  });
}

function ceiling(k: Hall) {
  const { m, plane, bar, vent, ball, disc, pin } = k;
  plane(m.shale, (pier + wall) / 2, soffit, mid, wall - pier, run, 'down', .217);
  bar(m.shale, pier + .001, 2.789, mid, .023, .53, run - .003);
  bar(m.umber, (pier + wall) / 2, 2.89, throat - .132, wall - pier, .328, .019);
  vent(-.932, soffit, mid, run - .148, 5);
  for (const z of [-10.487, -8.335, -6.184]) cluster(k, z);
  for (const z of [-11.735, -8.829, -5.901]) {
    pin(-.332, soffit, z);
    pin(-.211, soffit, z);
  }
  disc(m.umber, .289, soffit - .026, -11.923, .059, .052);
  ball(m.piano, .289, soffit - .051, -11.923, .044, .047, .044, 9);
}

export function liftShell(k: Hall) {
  surround(k);
  weave(k);
  pearlWalls(k);
  lantern(k);
  ceiling(k);
}
