import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, type Face, type Lot } from './space-shanghai-block';
import { printFace } from './space-shanghai-white-magnolia-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { galleryLight } from './space-shanghai-jinmao-light';

// Studio MH's section gives +300.900 for the transfer floor. The public
// experience guide rounds this to 301 m. The roof plant begins at +306.13.
export const datum = 300.9;
export const axisZ = 6.454;
export const both = [-1, 1] as const;
export const half = 3.085, depth = 2.47, soffit = 3.24;
export const neck = 2.075, near = .145, far = 2.063, end = 5.93;
export const arrival = 3.62;
export const east = 6.752, turn = 4.296, transfer = -2.731, car = (east + turn) / 2;

export function stageKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('White Magnolia Stage Transfer', [-521.54, 236.7], lots, material);
  const { g, finish } = site;
  const outline = site.outline(442978949);
  const extreme = (i: 0 | 1, s: number) => outline.reduce((a, b) => s * a[i] > s * b[i] ? a : b);
  const sw = extreme(0, -1), se = extreme(1, 1), nw = extreme(1, -1), ne = extreme(0, 1);
  const angle = Math.atan2(se[1] - sw[1] + ne[1] - nw[1], se[0] - sw[0] + ne[0] - nw[0]);

  // Illumination in these internal spaces remains visible in daylight.
  const lit = (name: string, rgb: number, glow: number, metal = .08, rough = .42) =>
    galleryLight(finish(name, rgb, metal, rough, glow));
  const m = {
    shadow: lit('Black reveals', 0x1b0e18, .083, .26, .36),
    soffit: lit('Claret plaster', 0x591117, .24, .06, .68),
    red: lit('Carmine lacquer', 0x95121d, .36, .47, .24),
    mirror: lit('Red mirror', 0x460e1a, .19, .68, .138),
    stone: exteriorFinish(finish('Wine terrazzo', 0x52141c, .081, .251, .18), 'marble'),
    carpet: lit('Woven garnet', 0xad131e, .357, .02, .867),
    cords: lit('Ribbed velvet', 0x820f1a, .293, .025, .84),
    crimson: lit('Crimson backlight', 0xdf1024, .751),
    coral: lit('Coral wash', 0xe62c28, .68),
    flame: lit('Vermilion wash', 0xec4931, .623),
    orange: lit('Lacquer orange', 0xee613a, .597),
    apricot: lit('Apricot wash', 0xf2824c, .565),
    peach: lit('Peach wash', 0xff9f62, .543),
    honey: lit('Honey wash', 0xffbe71, .631),
    strip: lit('Opal light lines', 0xffd2a6, 1.34),
    brass: lit('Satin champagne', 0xe3b984, .311, .574, .296),
    nickel: lit('Polished nickel', 0xb0aba7, .212, .671, .248),
    midnight: lit('Midnight mirror', 0x070f2c, .161, .64, .129),
    indigo: lit('Ultramarine liner', 0x101b54, .361, .147, .421),
    blue: lit('Cobalt lacquer', 0x134196, .443, .378, .261),
    led: lit('Blue light grid', 0x305bff, 1.016),
    opal: lit('Blue flutes', 0x3987da, .78, .177, .312),
    ice: lit('Cool diffusers', 0xbadaff, 1.022),
    night: exteriorFinish(finish('Sapphire terrazzo', 0x112958, .122, .277, .229), 'marble'),
  };
  function sign(f: Face, str: string, at: Vec3, w: number, h: number, mat: THREE.Material) {
    const a = f(0, 0), b = f(1, 0);
    g.add(printFace(font, str, w, h).rotateY(-Math.atan2(b[2]-a[2], b[0]-a[0])), mat, f(...at));
  }
  function line(a: Vec3, b: Vec3, d: number, mat: THREE.Material) {
    g.beam(a, b, d, mat, d, true);
  }
  function disc(f: Face, at: Vec3, r: number, d: number, mat: THREE.Material) {
    const a = f(0, 0), b = f(1, 0);
    const geo = new THREE.CylinderGeometry(r, r, d, 18).rotateX(Math.PI / 2);
    g.add(geo.rotateY(-Math.atan2(b[2]-a[2], b[0]-a[0])), mat, f(...at));
  }
  function rod(at: Vec3, r: number, h: number, mat: THREE.Material) {
    g.add(new THREE.CylinderGeometry(r, r, h, 16), mat, at);
  }
  // Several fine details have hundreds of instances on one surface.
  // Keep a single buffer per finish instead of one object per chip or thread.
  function triangles(coords: number[], mat: THREE.Material) {
    const geo = new THREE.BufferGeometry(), uv: number[] = [];
    for (let i = 0; i < coords.length; i += 9) uv.push(0, 0, 1, 0, 0, 1);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    g.add(geo, mat);
  }
  return { ...site, font, angle, m, sign, line, rod, disc, triangles };
}
export type Stage = ReturnType<typeof stageKit>;
