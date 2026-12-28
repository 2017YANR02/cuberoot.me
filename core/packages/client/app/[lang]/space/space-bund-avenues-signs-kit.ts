import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry } from './space-shanghai-geometry';
import type { block, Face, Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { galleryLight } from './space-shanghai-jinmao-light';

type Finish = ReturnType<typeof block>['finish'];
type Material = THREE.Material;

// Face coordinates read left to right, y up. A reversed plate needs its own
// printing, with the compass letters and the block limits swapped.
export function pivot(f: Face, x: number, y: number, z: number, turn = 0): Face {
  const c = Math.cos(turn), s = Math.sin(turn);
  return (u, h, out = 0) => f(x + c * u - s * out, h + y, z + s * u + c * out);
}

export function rounded(w: number, h: number, r: number, bottom = r) {
  const a = w * .5, b = h * .5;
  const p = new THREE.Shape().moveTo(-a + bottom, -b).lineTo(a - bottom, -b);
  if (bottom) p.quadraticCurveTo(a, -b, a, -b + bottom);
  p.lineTo(a, b - r).quadraticCurveTo(a, b, a - r, b)
    .lineTo(-a + r, b).quadraticCurveTo(-a, b, -a, b - r).lineTo(-a, bottom - b);
  if (bottom) p.quadraticCurveTo(-a, -b, -a + bottom, -b);
  return p.closePath();
}

export function signKit(g: CityGeometry, finish: Finish, font: Font) {
  const graphite = finish('Powder-coated steel', 0x323940, .39, .5, .13);
  const alloy = finish('Anodised aluminium', 0x9da3a5, .57, .39, .1);
  const rubber = finish('Seals and visors', 0x17191c, .08, .59, .05);
  const dark = finish('Dark signal glass', 0x15232a, .24, .21, .045);
  const white = finish('Reflective white sheeting', 0xf5f4ed, .04, .48, .36);
  const blue = finish('Road name blue', 0x034fb5, .05, .41, .35);
  const red = finish('Route ink and end dots', 0xd44131, .03, .51, .27);
  const lime = finish('Bus route headers', 0x9db932, .03, .45, .46);
  const teal = finish('Transit enamel', 0x246654, .08, .42, .43);
  // Only the non-mirror branch is used. Its existing constant day/night
  // output keeps the signals legible under the hoods, with no extra shader.
  const stop = galleryLight(finish('Pedestrian red LEDs', 0xff2818, .02, .28, 2.2));
  const go = galleryLight(finish('Through green LEDs', 0x00c955, .02, .34, 1.08));

  const add = (f: Face, geo: THREE.BufferGeometry, at: Vec3, m: Material) => {
    const a = f(0, 0), b = f(1, 0);
    geo.rotateY(-Math.atan2(b[2] - a[2], b[0] - a[0]));
    g.add(geo, m, f(...at));
  };
  const box = (f: Face, size: Vec3, at: Vec3, m: Material) =>
    add(f, new THREE.BoxGeometry(...size), at, m);
  const plate = (f: Face, [w, h, d]: Vec3, r: number, at: Vec3, m: Material) => {
    const geo = new THREE.ExtrudeGeometry(rounded(w, h, r),
      { depth: d, bevelEnabled: false, curveSegments: 2 });
    add(f, geo.translate(0, 0, -d / 2), at, m);
  };
  const ink = (f: Face, path: THREE.Shape | Plan, at: Vec3, m: Material) => {
    const shape = Array.isArray(path) ? new THREE.Shape(path.map(p => new THREE.Vector2(...p))) : path;
    add(f, new THREE.ShapeGeometry(shape, 3), at, m);
  };
  const disc = (f: Face, radius: number, at: Vec3, m: Material, sides = 14) =>
    add(f, new THREE.CircleGeometry(radius, sides), at, m);

  // Reflective film and printed timetables are flat. Preserve the typeface's
  // advances and baseline across each line, including punctuation in Rd.(E-1).
  const print = (f: Face, label: string, w: number, h: number, at: Vec3, m: Material) => {
    for (const c of label) {
      if (!font.data.glyphs[c]) throw new Error('Missing Bund road name glyph ' + c);
    }
    const geo = new THREE.ShapeGeometry(font.generateShapes(label, 1), h > .095 ? 2 : 1);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(Math.min(w / size.x, 1.2 * h / size.y), h / size.y, 1);
    const a = f(0, 0), b = f(1, 0);
    const dx = b[0] - a[0], dz = b[2] - a[2];
    geo.rotateY(-Math.atan2(dz, dx)).translate(...f(...at));
    // Printed glyphs use millimetre details up to 450 m from this origin.
    // Test winding in the printed plane *after* float32 placement: collinear
    // samples on straight strokes can otherwise leave inverted slivers.
    const p = geo.getAttribute('position'), index = geo.index!;
    const keep: number[] = [];
    const along = (i: number, j: number) =>
      (p.getX(j) - p.getX(i)) * dx + (p.getZ(j) - p.getZ(i)) * dz;
    for (let n = 0; n < index.count; n += 3) {
      const i = index.getX(n), j = index.getX(n + 1), k = index.getX(n + 2);
      const area = along(i, j) * (p.getY(k) - p.getY(i)) - along(i, k) * (p.getY(j) - p.getY(i));
      if (area > 1e-9) keep.push(i, j, k);
    }
    if (keep.length !== index.count) geo.setIndex(keep);
    g.add(geo, m);
  };
  return { g, graphite, alloy, rubber, dark, white, blue, red, lime, teal, stop, go, add, box, plate, ink, disc, print };
}

export type SignKit = ReturnType<typeof signKit>;
