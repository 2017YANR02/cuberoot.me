import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { tree } from './space-shanghai-planting';
import { grade, signs, type Kit } from './space-shanghai-jin-sui-kit';

// Specimen plants and low planters need real folded leaves at eye level.
// The taller camphors use the city's packed branch atlas.
export function foliage(k: Kit, x: number, y: number, z: number, scale: number, count = 20, narrow = false) {
  for (let i=0; i<count; i++) {
    const a = i*2.399+x*.413+z, c=Math.cos(a), s=Math.sin(a);
    const t = i/count, spread = .413*(1-t*.58), rise = narrow ? .32+t*.421 : .163+t*.291;
    const w = narrow ? .026 : .069;
    const point = (r: number, h: number, b = 0): Vec3 => [x+scale*(c*r-s*b),y+h*scale,z+scale*(s*r+c*b)];
    const mat = (i%4 || t<.16) ? k.m.leaf : k.m.lime;
    for (const sign of signs) {
      const lip = point(spread*.592,rise*.817,w*sign);
      const fold = point(spread*.577,rise*.966);
      mat.triangle(point(0,0),lip,fold);
      mat.triangle(fold,lip,point(spread,rise*(.469+t*.747)));
    }
  }
}

export function yucca(k: Kit, x: number, y: number, z: number, size: number) {
  const {m,cylinder} = k;
  cylinder(m.ash,x,y+.211*size,z,.218*size,.422*size,.178*size,12);
  cylinder(m.ink,x,y+.424*size,z,.206*size,.018*size,.208*size,12);
  m.walnut.strut([x,y+.409*size,z],[x+.021*size,y+.699*size,z],size*.067,6);
  for (const s of signs) {
    const p: Vec3 = [x+s*size*.127,y+size*(s>0 ? 1.156 : .879),z+s*size*.038];
    m.walnut.strut([x+.021*size,y+.699*size,z],p,size*.054,6);
    foliage(k,...p,.66*size,26,true);
  }
}

function hedge(k: Kit, x: number, z: number, w: number, d: number) {
  const {m,box,g} = k;
  box(m.stone,x,grade+.142,z,w+.21,.293,d+.21);
  box(m.leaf,x,grade+.39,z,w,.356,d);
  const n = Math.ceil(Math.max(w,d)/.911);
  for (let i=0;i<n;i++) {
    const u = w>d ? w*((i+.5)/n-.5) : 0;
    const v = w>d ? 0 : d*((i+.5)/n-.5);
    const radius = Math.min(w,d)*.527;
    const spray = new THREE.IcosahedronGeometry(1,0).scale(w>d ? .72 : radius,.379,w>d ? radius : .72);
    g.add(spray,m.leaf.material,[x+u,grade+.571+.047*Math.sin(i*5.92),z+v]);
    foliage(k,x+u,grade+.633,z+v,.791,9);
  }
}

export function forecourt(k: Kit) {
  const {g,m,box,cylinder,slab} = k;
  // Keep the two longitudinal gaps at the paths crossing the planted
  // strip. The paved arrival returns stop before Yinzhou and Dongcheng.
  slab(m.plaza,[[-59.82,-21.65],[23.82,-23.89],[25.72,22.54],[22.79,27.878],
    [4.457,27.245],[4.753,41.734],[-6.676,43.695],[-6.827,26.762],
    [-51.963,25.628],[-56.643,22.318],[-58.075,17.907]],0,grade);
  for (const s of signs) {
    const x=7.329*s;
    cylinder(m.stone,x,grade+.378,20.367,.707,.755,.482,12);
    cylinder(m.dark,x,grade+.712,20.367,.738,.117,.726,12);
    cylinder(m.leaf,x,grade+.787,20.367,.659,.186,.649,12);
    const globe = new THREE.IcosahedronGeometry(.804,1).scale(1,.841,1);
    g.add(globe,m.leaf.material,[x,grade+1.461,20.367]);
    for (let i=0;i<11;i++) {
      const a = i*2*Math.PI/11;
      foliage(k,x+.551*Math.cos(a),grade+1.54+.122*Math.sin(i*8),20.367+.551*Math.sin(a),.77,11);
    }
    for (let i=0; i<4; i++) box(m.stone,s*(1.84+i*1.225),grade+.004,24.534,.047,.009,4.148);
    for (const i of [0,1]) {
      const x = s*(5.34+i*3.01), z = 25.728;
      cylinder(m.steel,x,grade+.348,z,.094,.696,.116,10);
      cylinder(m.dark,x,grade+.55,z,.102,.134,.102,10);
      cylinder(m.strip,x,grade+.651,z,.096,.051,.099,10);
    }
    for (const i of [0,1,2]) box(m.dark,s*4.91,.215,26.571+.065*i,.727,.014,.033);
    hedge(k,s*11.93,19.69,6.773,1.236);
    hedge(k,s*9.13,26.078,6.183,.902);
  }
  for (const [x,z] of [[-52.087,21.989],[-21.14,23.519],[17.959,22.17],[21.485,-2.45],[-8.692,-21.03],[-43.81,-19.567]]) {
    cylinder(m.stone,x,grade+.093,z,1.411,.191,1.425,12);
    cylinder(m.leaf,x,grade+.162,z,1.291,.083,1.294,12);
    tree(g,[x,grade+.193,z],7.43+Math.sin(x),2.41+.323*Math.sin(z),m.walnut.material,m.crown.material);
  }
  hedge(k,-45.94,23.77,6.137,1.149);
  hedge(k,-23.58,21.258,5.338,1.186);
  hedge(k,21.15,7.939,1.328,12.25);
  for (const x of [-54.65,-15.89,15.188]) {
    const z = x< -40 ? 21.79 : 25.864;
    cylinder(m.dark,x,grade+1.972,z,.054,3.945,.093,10);
    cylinder(m.steel,x,grade+.226,z,.163,.459,.198,10);
    cylinder(m.steel,x,grade+4.033,z,.515,.273,.179,14);
    cylinder(m.strip,x,grade+4.29,z,.42,.283,.434,14);
    cylinder(m.dark,x,grade+4.482,z,.172,.134,.545,14);
  }
}
