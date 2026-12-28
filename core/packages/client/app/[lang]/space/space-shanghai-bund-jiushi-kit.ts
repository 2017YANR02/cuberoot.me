import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, block, length, panel, wordmark, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { plantMaterial, tree } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pavement = .21, hall = .265;
export const floor = (n: number) => n === 1 ? hall : hall + 4 * n;
export const sill = floor(6), roof = floor(42), garden = floor(36);
export const sides = [-1, 1] as const;
export const recess = -3.36;
export const bays = 40;

// Axis X follows the chord joining the two stair noses. Negative Z faces
// the river. Fit the swept skin through both tips and the surveyed apex,
// leaving the tips independent of the two recessed return elevations.
export function jiushiKit(lots: Lot, material: MaterialFactory, font: Font) {
  const p = lots.get('way/206160228')!.points;
  const origin = between(p[0], p[3], .5);
  const bearing = Math.atan2(p[3][1] - p[0][1], p[3][0] - p[0][0]);
  const c = Math.cos(bearing), s = Math.sin(bearing);
  const { g, finish, outline, group } = block('Jiushi Tower', origin, lots, material);
  const local = ([x,z]: Point): Point => [x*c + z*s, z*c - x*s];
  const annex = outline(447024800).map(local);
  const half = length(p[0], p[3]) / 2;
  const sag = -Math.min(...outline(206160228).map(a => local(a)[1]));
  const radius = (half * half + sag * sag) / (2 * sag);
  const turn = 2 * Math.asin(half / radius) / bays;
  function arc(i: number, y: number, out = 0): Vec3 {
    const t = turn * (i - bays / 2);
    return [(radius + out) * Math.sin(t), y, radius - sag - (radius + out) * Math.cos(t)];
  }
  function point(i: number, out = 0): Point {
    const [x,,z] = arc(i, 0, out);
    return [x,z];
  }
  function faceAt(i: number, off = 0): Face {
    return (u, y, out = 0) => arc(i - u / ((radius + off) * turn), y, off + out);
  }
  function rim(a = 0, b = bays, off = 0): Plan {
    const count = Math.ceil(b - a);
    return Array.from({length:count+1}, (_,i) => point(a + i * (b-a)/count, off));
  }
  // The plan has two deep vertical slots behind the glazed tips, then
  // two diagonal office walls terminating against a projecting lift core.
  const tail: Plan = [[22.7, .56], [22.7, 3.56], [25.16, 4.07], [8.53, 19.78], [4.94, 19.78], [4.94, 21.6]];
  const mirror = (ring: Plan) => ring.slice().reverse().map(([x,z]): Point => [-x,z]);
  const rear: Plan = [...tail, ...mirror(tail)];
  const shape = [...rim(), ...rear];
  const baseTail: Plan = [[22.7, 2.35], ...tail.slice(1)];
  const base = [...rim(0, bays, recess), ...baseTail, ...mirror(baseTail)];

  const batch = (mat: THREE.Material) => new Members(g, mat);
  const light = (name: string, color: number, power: number) => {
    const mat = finish(name, color, .09, .36, power);
    galleryLight(mat);
    return batch(mat);
  };
  const m = {
    glass: batch(curtain(finish('Ventilated glass', 0x668c99, .37, .19, .001), 'laminate')),
    shade: batch(curtain(finish('Side lights', 0x496879, .32, .21, .001), 'bluecap')),
    shop: batch(curtain(finish('Shop windows', 0x47585b, .23, .23, .001), 'entrance')),
    skin: batch(curtain(finish('Outer ventilated panes', 0x638695, .32, .19, .001), 'pleat')),
    clear: batch(regentGlass(finish('Garden glazing', 0xa8c3c9, .13, .15, .001))),
    joint: batch(finish('Glazing gaskets', 0x1e2c30, .34, .4, .05)),
    frame: batch(finish('Grey anodised aluminium', 0x647073, .52, .32, .099)),
    silver: batch(finish('Satin stainless steel', 0xc7cbca, .6, .28, .144)),
    panel: batch(exteriorFinish(finish('Pale metal panels', 0xd6d7d5, .31, .425, .132), 'aluminium')),
    white: batch(finish('Ivory column casing', 0xf1eee5, .135, .51, .201)),
    vent: batch(exteriorFinish(finish('Plant grilles', 0x3e494b, .33, .474, .051), 'louvre')),
    paving: batch(exteriorFinish(finish('Courtyard flags', 0x98918c, .056, .7, .104), 'terrace')),
    tile: batch(exteriorFinish(finish('Basalt floor', 0x575658, .113, .35, .226), 'terrace')),
    stone: batch(exteriorFinish(finish('Light stone', 0xd9cfbd, .045, .41, .186), 'marble')),
    oak: batch(exteriorFinish(finish('Oak joinery', 0xa16b40, .04, .52, .235), 'timber')),
    seat: batch(finish('Lagoon upholstery', 0x31585e, .017, .78, .29)),
    linen: batch(finish('Oatmeal upholstery', 0xd5c1a4, .014, .74, .347)),
    orange: batch(finish('Orange lift lobby', 0xec511f, .148, .33, .281)),
    blue: batch(finish('Blue door enamel', 0x215392, .103, .45, .212)),
    gold: batch(finish('Brass and safety stripe', 0xeebc52, .333, .36, .29)),
    red: batch(finish('Red enamel', 0xce1c2a, .102, .36, .93)),
    turf: batch(bedding(finish('Grass and shrubs', 0x6d9234, .017, .81, .157))),
    leaves: batch(plantMaterial(finish('Winter garden trees', 0x81935b, .008, .827, .238))),
    letters: batch(finish('Crown letters', 0xf0f4fb, .108, .41, 2.02)),
    ice: batch(finish('Cool edge lights', 0x469fe5, .12, .36, 2.87)),
    ceiling: light('Painted soffits', 0xebe8e1, .294),
    lamp: light('Recessed lamps', 0xffddac, 1.91),
    glow: light('Warm uplights', 0xffb64f, 2.42),
  };
  // The outside reflection must not superimpose the inland skyline on
  // the view from a desk. The separate clear liner handles that direction.
  // The web profile computes opacity per view. Keep a nominal Blender alpha.
  m.skin.material.opacity = .54;
  function box(mat: Members, x: number, y: number, z: number, w: number, h: number, d: number) {
    g.box([w,h,d], [x,y,z], mat.material);
  }
  function rect(mat: Members, face: Face, u: number, y: number, out: number, w: number, h: number, d: number) {
    panel(g, face, [w,h,d], [u,y,out], mat.material);
  }
  function slab(mat: Members, points: Plan, bottom: number, top: number) {
    g.extrude({points}, bottom, top - bottom, mat.material);
  }
  function drum(mat: Members, x: number, z: number, bottom: number, h: number, r: number, r0 = r, n = 16) {
    g.add(new THREE.CylinderGeometry(r, r0, h, n), mat.material, [x,bottom+h/2,z]);
  }
  function sign(mat: Members, face: Face, text: string, at: Vec3, w: number, h: number, d: number) {
    // Finer subdivision of the small numbers collapses cap triangles
    // at the 36th floor once converted to float32 and welded for export.
    wordmark(g, face, font, text, at, w, h, mat.material, { depth:d, weight:0, curveSegments:2 });
  }
  function treeAt(x: number, y: number, z: number, h: number, r: number) {
    tree(g, [x,y,z], h, r, m.oak.material, m.leaves.material);
  }
  // A single sheet of glass. UV integers are actual bay and floor
  // boundaries in the laminate, bluecap and entrance shaders.
  function pane(mat: Members, face: Face, u: number, wide: number, lo: number, hi: number,
    out = 0, count = 1, rows = 1, seed = 0, level = 0) {
    const a = u + wide/2, b = u - wide/2;
    mat.quad(face(a,lo,out), face(a,hi,out), face(b,hi,out), face(b,lo,out),
      seed, level, seed + count, level + rows);
  }
  // Cross-sections are (radial offset, local Y). Sweep only the exposed
  // faces. Adjacent bays share their ends without interior caps.
  function band(mat: Members, section: Plan, start = 0, end = bays) {
    const n = Math.ceil(end-start);
    for (let i = 0; i < n; i++) {
      const a = start + (end-start)*i/n, b = start + (end-start)*(i+1)/n;
      for (let j = 1; j < section.length; j++) {
        const [d,y] = section[j-1], [e,t] = section[j];
        mat.quad(arc(a,y,d), arc(a,t,e), arc(b,t,e), arc(b,y,d), a, 0, b, 1);
      }
    }
  }
  function build() {
    for (const member of Object.values(m)) member.flush();
    const result = group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(-bearing);
    return result;
  }
  return {
    g, m, annex, half, turn, radius, tail, rear, shape, base, arc, point, faceAt, rim, box, rect, slab, drum,
    sign, treeAt, pane, band, build,
  };
}

export type Jiushi = ReturnType<typeof jiushiKit>;
