import * as THREE from 'three';
import { block, type Lot, type Plan, type Point } from './space-shanghai-block';
import { type MaterialFactory } from './space-shanghai-geometry';
import { studio } from './space-bund-regent-interiors-kit';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { reflectivePool } from './space-shanghai-glass';

// All coordinates are relative to the original Regent group. The west wall
// follows the actual three glazed bays below the tower. The lap pool is 25 m.
// Deck rise, tank depth, partitions and exact column spacing are inferred.
export const lobby = .18;
export const deck = 1.2;
export const ceiling = 4.405;
export const sill = -22.45;
export const end = -6.23, pitch = (9.45 - end) / 3;
export const swim: [number, number, number, number] = [-20.19, -10.96, -16.714, 14.04];
export const soak: [number, number, number, number] = [-14.821, -11.967, -11.943, -9.262];
export const riser = (deck - lobby) / 6;
export const stair = { x: -11.495, near: -8.811, far: -6.814, tread: .313 };
export const rect = (a: number, b: number, c: number, d: number): Plan =>
  [[a,b],[c,b],[c,d],[a,d]];
export const bob = (i: number) => .5 + .5 * Math.sin(2.413 * i + .709 * Math.cos(3.791 * i));
export type Mat = THREE.Material;
export type Wellness = ReturnType<typeof workshop>;

export function workshop(name: string, lots: Lot, material: MaterialFactory) {
  const site = block(name, [-1119.5,850], lots, material);
  const k = studio(site);
  const { finish } = site;
  const m = {
    ...k.m,
    jadeWall: regentFinish(finish('Serpentine panels',0x195e53,.057,.265,.49),'jade'),
    poolTile: regentFinish(finish('Celadon basin',0x43c6bb,.058,.238,.65),'solid'),
    wet: regentFinish(finish('Blue green stone',0x296c68,.055,.36,.44),'solid'),
    sprout: regentFinish(finish('Moss tips',0x809346,.027,.86,.47),'solid'),
    water: reflectivePool(finish('Blue water',0x2d9eac,.261,.118,.062)),
  };
  m.water.transparent = true;
  m.water.opacity = .514;
  m.water.depthWrite = false;

  // Partition, skirting and metal profiles rarely call for a fine grid.
  // Use the original interior kit's subdivided or rounded boxes on objects
  // inspected at arm's length, and spend the rest on curved surfaces.
  function board(mat: Mat, x: number, y: number, z: number, w: number, h: number, d: number,
    tilt = 0, roll = 0) {
    const geo = new THREE.BoxGeometry(w,h,d);
    if (tilt) geo.rotateX(tilt);
    if (roll) geo.rotateZ(roll);
    k.add(mat,geo,x,y,z);
  }
  function wall(mat: Mat, a: Point, b: Point, lo: number, hi: number, depth = .08) {
    k.span(a,b,w => board(mat,0,(lo+hi)/2,0,w,hi-lo,depth));
  }
  function recessed(x: number, y: number, z: number) {
    k.disc(m.smoke,x,y-.012,z,.076,.024,.076,1,10);
    k.disc(m.wick,x,y-.026,z,.048,.009,.048,1,10);
  }
  function finishGroup() {
    const group = site.group();
    bakeInterior(group,k.sources);
    for (const part of group.children as THREE.Mesh<THREE.BufferGeometry, Mat>[]) {
      if (part.material === m.water || part.material === m.glass) {
        part.castShadow = false;
      } else if (part.material === m.poolTile) {
        // Light ripples are stored in the existing ambient and bounce UVs.
        // Retain the glints and darker contact region under each column.
        const {position:p, normal:n, uv} = part.geometry.attributes;
        for (let i=0;i<p.count;i++) {
          if (n.getY(i)<.94) continue;
          const x=p.getX(i),z=p.getZ(i);
          const line = Math.abs(Math.sin(5.26*x+2.48*z+Math.sin(4.86*z)*1.81)
            + .74*Math.cos(8.59*z-1.96*x+.73*Math.sin(6*x)));
          const sparkle = Math.pow(Math.max(0,1-line),4);
          const lobe = Math.max(0,Math.cos(2*Math.PI*(z-end)/pitch));
          uv.setXY(i,.86+.14*sparkle,.063+.3*sparkle+.126*lobe);
        }
      }
    }
    return group;
  }
  return { ...k, m, board, wall, recessed, finishGroup };
}
