import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, wordmark, type Lot, type Plan, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// Read x to the right, z down, as on the museum's 1F/5F visitor plans.
// Measured from the centre of the existing stone volume, not the tower.
// The river openings are aligned with the café and sculpture floors.
export const levels = [.18, 4.02, 8.12, 12.22, 16.32, 20.42];
export const turn = 62 * Math.PI / 180;
export const well = { x: 5.82, z: 8.16, inner: 4.24, outer: 5.88 };
export const tau = Math.PI * 2;
export type Finish = THREE.Material;

export function atelier(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, finish, group } = block('Aurora Museum galleries', [-374, 1829], lots, material);
  const m = {
    alabaster: finish('ivory plaster', 0xdbd9d1, .018, .73, .24),
    ash: finish('warm grey panels', 0xa9aaab, .065, .57, .23),
    limestone: finish('pale stair stone', 0xcec6b6, .03, .48, .24),
    slate: finish('polished floor', 0x70716f, .09, .31, .145),
    basalt: finish('basalt shadows', 0x41403d, .075, .61, .115),
    ink: finish('charcoal frames', 0x252827, .3, .47, .11),
    steel: finish('brushed nickel', 0xbcc2c3, .56, .24, .255),
    bronze: finish('brushed brass', 0xc1a16f, .57, .3, .25),
    oak: finish('pale oak', 0xb99364, .04, .55, .22),
    walnut: finish('walnut', 0x624332, .08, .43, .18),
    track: finish('warm led', 0xffe5b0, .03, .36, 1.25),
    cove: finish('daylight cove', 0xf4f4ff, .03, .43, .94),
    pane: regentGlass(finish('clear glazing', 0xc4e1e5, .06, .12, .001)),
    paper: finish('porcelain and card', 0xe7e3d5, .095, .34, .29),
    cobalt: finish('underglaze cobalt', 0x21466e, .07, .34, .27),
    jade: finish('celadon', 0x9eac86, .09, .245, .34),
    serpent: finish('spinach green', 0x435947, .07, .25, .235),
    blush: finish('clay wash', 0xb88e86, .049, .67, .23),
    clay: finish('buff terracotta', 0xaf7551, .025, .77, .23),
    vermilion: finish('red pigment', 0x994636, .04, .62, .26),
    ochre: finish('sandstone', 0xb28657, .044, .651, .325),
    loess: finish('limestone sculpture', 0x978673, .04, .76, .31),
    teal: finish('smoked cabinet lining', 0x505d61, .075, .56, .18),
    gold: finish('gilt details', 0xc8a058, .52, .34, .34),
  };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, mat: Finish) =>
    g.box([w, h, d], [x, y, z], mat);
  const slab = (x0: number, x1: number, z0: number, z1: number, y: number, h: number, mat: Finish) =>
    box((x0+x1)/2, y-h/2, (z0+z1)/2, x1-x0, h, z1-z0, mat);
  const post = (x: number, y: number, z: number, r: number, h: number, mat: Finish, n = 12, bottom = r) =>
    g.add(new THREE.CylinderGeometry(r,bottom,h,n), mat, [x,y,z]);
  const beam = (a: Vec3, b: Vec3, w: number, mat: Finish, d = w) => g.beam(a,b,w,mat,d);
  const panel = (p: Vec3, w: number, h: number, yaw: number, mat: Finish) =>
    g.add(new THREE.PlaneGeometry(w,h).rotateY(-yaw), mat, p);
  const text = (name: string, at: Vec3, yaw: number, width: number, height: number, mat: Finish) => {
    wordmark(g, localFace(at[0],at[2],yaw),font,name,[0,at[1],0],width,height,mat,
      { weight: 0, depth: .014, curveSegments: 2 });
  };
  const profile = (x: number, y: number, z: number, radii: Point[], mat: Finish, n = 12) => {
    // Hollow necks, turned posts and vessel feet all use the same meridian.
    g.add(new THREE.LatheGeometry(radii.map(([r,h]) => new THREE.Vector2(r,h)), n),mat,[x,y,z]);
  };
  const disk = (x: number, y: number, z: number, r: number, mat: Finish, n=12) =>
    g.add(new THREE.CircleGeometry(r,n).rotateX(-Math.PI/2),mat,[x,y,z]);
  const egg = (at: Vec3, size: Vec3, mat: Finish, angle = 0, n = 0, yaw = 0) =>
    g.add(new THREE.IcosahedronGeometry(1,n).scale(...size).rotateZ(angle).rotateY(yaw),mat,at);
  const solid = (p: Plan, y: number, h: number, mat: Finish) => g.extrude({ points: p },y-h,h,mat);
  const done = () => {
    const result = group();
    // Rotate the vertex data into the established Shanghai axes. The parent
    // is translation only so the Blender and browser meshes agree.
    for (const mesh of result.children as THREE.Mesh[]) {
      mesh.geometry.rotateY(-turn);
      mesh.geometry.computeBoundingSphere();
    }
    return result;
  };
  return { g, font, m, box, slab, post, beam, panel, profile, text, disk, egg, solid, done };
}

export type Atelier = ReturnType<typeof atelier>;
