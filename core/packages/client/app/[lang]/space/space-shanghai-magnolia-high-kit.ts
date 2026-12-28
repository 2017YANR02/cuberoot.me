import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, roundedPlan, type Face, type Lot, type Point } from './space-shanghai-block';
import { floor, printFace } from './space-shanghai-white-magnolia-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// L and UL are the names on the lift buttons. The tower section labels the
// two sky-lobby datums 36F and 37F. All joinery is dimensioned above L.
export const datum = floor(36);
export const ul = floor(37) - datum;
export const next = floor(38) - datum;
export const soffit = next - .97;
export const axis = localFace(0, 0, 0);
export const both = [-1, 1] as const;

export function skyKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('White Magnolia Sky Lobby', [-521.54, 236.7], lots, material);
  const { g, finish } = site;
  // Fit the same two opposite edges as the parent. The shared parcel also
  // includes the retail links, so its centroid is not the shaft centre.
  const outline = site.outline(442978949);
  const extreme = (i: 0 | 1, s: number) => outline.reduce((a, b) => s * a[i] > s * b[i] ? a : b);
  const sw = extreme(0, -1), se = extreme(1, 1), nw = extreme(1, -1), ne = extreme(0, 1);
  const angle = Math.atan2(se[1] - sw[1] + ne[1] - nw[1], se[0] - sw[0] + ne[0] - nw[0]);
  const m = {
    glass: regentGlass(finish('Vision glass', 0xb8d1d8, .10, .126, .009)),
    frame: finish('Window aluminium', 0x56626a, .49, .29, .116),
    silver: finish('Satin lift trim', 0xb5bec1, .56, .34, .129),
    column: finish('Champagne casing', 0xd5d4c9, .42, .295, .157),
    joint: finish('Reveals and leather', 0x292c30, .17, .37, .105),
    brass: finish('Champagne brass', 0xbe9456, .62, .283, .229),
    tawny: exteriorFinish(finish('Smoked limestone', 0x998876, .084, .247, .174), 'marble'),
    floor: exteriorFinish(finish('Pearl limestone', 0xe3dcca, .052, .236, .15), 'marble'),
    plaster: galleryLight(finish('Oyster plaster', 0xf1eee6, .02, .59, .173)),
    ceiling: galleryLight(finish('Cloud soffits', 0xe7e8e5, .015, .61, .271)),
    cove: galleryLight(finish('Concealed coves', 0xffe5bf, .035, .39, 1.05)),
    silk: galleryLight(finish('Silk diffusers', 0xf7d9a9, .015, .491, .74)),
    amber: galleryLight(finish('Warm letter faces', 0xffc96b, .071, .31, 1.32)),
    porcelain: galleryLight(finish('Glazed porcelain', 0xf8f6ed, .034, .19, .168)),
    oak: finish('Oiled oak', 0xb07745, .061, .493, .209),
    jointOak: finish('Board edges', 0x8e5731, .047, .543, .19),
    coffee: finish('Roasted beans', 0x593928, .075, .405, .17),
    cream: finish('Crema and pastry', 0xd99955, .048, .443, .23),
    grey: finish('Dove upholstery', 0x86817c, .016, .76, .19),
    peacock: finish('Petrol velvet', 0x216578, .022, .773, .211),
    coral: finish('Vermilion felt', 0xc13f35, .025, .633, .244),
    blue: finish('Cornflower enamel', 0x87aecb, .016, .384, .27),
    olive: finish('Olive leaves', 0x516c3e, .015, .699, .178),
    leaf: finish('Palm fronds', 0x274838, .012, .641, .182),
  };
  m.leaf.side = m.olive.side = THREE.DoubleSide;

  function rod(x: number, z: number, y0: number, y1: number, r: number,
    mat: THREE.Material, count = 14, upper = r, open = false) {
    g.add(new THREE.CylinderGeometry(upper, r, y1 - y0, count, 1, open), mat, [x, (y0 + y1) / 2, z]);
  }
  function line(a: Vec3, b: Vec3, diameter: number, mat: THREE.Material) {
    g.beam(a, b, diameter, mat, diameter, true);
  }
  function pebble(at: Vec3, radii: Vec3, mat: THREE.Material, segments = 8, rings = 4) {
    g.add(new THREE.SphereGeometry(1, segments, rings).scale(...radii), mat, at);
  }
  function pad(f: Face, half: Point, at: number, height: number, mat: THREE.Material, power = 5, n = 16) {
    const p = roundedPlan(f, half[0], half[1], power, n);
    g.extrude({ points: p }, at, height, mat);
  }
  function sign(face: Face, label: string, at: Vec3, width: number, height: number, mat: THREE.Material) {
    const a = face(1, 0), b = face(0, 0);
    const yaw = -Math.atan2(a[2] - b[2], a[0] - b[0]);
    g.add(printFace(font, label, width, height).rotateY(yaw), mat, face(...at));
  }
  return { ...site, m, angle, line, rod, pebble, pad, sign };
}
export type Sky = ReturnType<typeof skyKit>;
