import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { back, crest, grade, pair, pi, shoulder, south, type CenturyKit } from './space-shanghai-century-finance-kit';

// The old branch building still carries its red coin and black lettering
// in the west and south reference photographs. The building name changed.
function lettering(k: CenturyKit) {
  const { m, seal, print, initials, box } = k;
  const west = localFace(0, back/2, pi/2);
  seal(west, 0, crest-3.63, .066, 2.21);
  initials(west, 0, crest-7.34, .073, 5.6, 1.75, .253);
  initials(south, 15.85, crest-3.36, .071, 10.37, 3.16, .234);
  seal(south, 24.98, crest-3.36, .085, 2.39);
  print(m.seal, south, '中国工商银行', [41.85, crest-3.36, .065], 24.72, 3.54, .26);
  for (let i = 0; i < 13; i++) {
    const x = 8.96 + 3.84*i;
    box(m.alloy, x, crest-6.02, .366, .43, .149, .746);
    box(m.night, x, crest-5.932, .57, .369, .04, .266);
  }
}

function plant(k: CenturyKit) {
  const { m, box, cylinder, g } = k;
  const y = crest - 1.41;
  box(m.vent, shoulder/2, y-.24, back/2, shoulder-.26, .48, -back-.28);
  for (const x of [12.6, 20.1, 42.5, 50]) {
    box(m.alloy, x, y+.642, -3.73, 5.12, 1.31, 3.76);
    for (const s of pair) {
      box(m.vent, x, y+.668, -3.73+s*1.89, 4.84, .96, .056);
      const u = x+s*1.186;
      cylinder(m.steel, u, y+1.491, -3.73, 1.107, .406, 14, 1.138);
      cylinder(m.seal, u, y+1.69, -3.73, 1.02, .061, 14);
      cylinder(m.alloy, u, y+1.76, -3.73, .249, .119, 10);
      for (let j = 0; j < 6; j++) {
        const a = j*pi/3;
        m.blade.triangle([u,y+1.756,-3.73],
          [u+Math.cos(a),y+1.743,-3.73+Math.sin(a)],
          [u+.886*Math.cos(a+.58),y+1.795,-3.73+.886*Math.sin(a+.58)]);
      }
    }
  }
  // Cable duct, HVAC bridges and the service walkway in the recessed crown.
  for (const z of [-.8, -6.69]) {
    m.steel.strut([1.26,y+.596,z], [63.7,y+.596,z], .309, 8);
    for (let i = 0; i < 16; i++) {
      box(m.alloy, 1.34 + i*4.12, y+.276, z, .318, .558, .506);
    }
  }
  box(m.alabaster, 31.43, y+.89, back/2, 8.93, 1.82, 3.89);
  box(m.seal, 31.43, y+1.86, back/2, 9.22, .135, 4.08);
  box(m.vent, 31.43, y+.868, -1.833, 7.64, 1.31, .081);
  for (const [x, z, yaw] of [[4.11,-2.76,-.53], [7.34,-4.36,.39], [54.96,-2.46,-.52]]) {
    cylinder(m.alloy, x, y+.842, z, .143, 1.706);
    const dish = new THREE.SphereGeometry(1.68, 12, 4, 0, 2*pi, 0, .773);
    dish.scale(1, .48, 1).translate(0, -.844, 0).rotateX(-.874).rotateY(yaw);
    g.add(dish, m.blade.material, [x, y+1.72, z]);
    m.steel.strut([x,y+1.726,z], [x+.644*Math.sin(yaw),y+2.37,z+.644*Math.cos(yaw)], .098);
  }
}

function aerial(k: CenturyKit) {
  const { m, box, cylinder } = k;
  const x = 60.36, z = -3.83, y = crest+.31;
  const top = grade+168;
  box(m.vent, x, y-.929, z, 4.26, 1.883, 4.267);
  box(m.alloy, x, y+.043, z, 4.368, .16, 4.37);
  cylinder(m.seal, x, y+.674, z, .726, 1.113, 12, 1.008);
  cylinder(m.steel, x, y+7.77, z, .258, 13.74, 10, .391);
  for (let i = 0; i < 4; i++) {
    const a = pi/4+i*pi/2;
    const axis = (h: number, j: number, r = 1.679-.093*h) =>
      [x+r*Math.cos(a+j*pi/2), y+h, z+r*Math.sin(a+j*pi/2)] as [number,number,number];
    m.alloy.strut(axis(.105,0), axis(12.7,0), .117);
    for (let j = 0; j < 6; j++) {
      const h = .32+2.026*j;
      m.seal.strut(axis(h,0), axis(h,1), .092);
      m.steel.strut(axis(h,j%2), axis(h+2.026,1-j%2), .069);
    }
  }
  for (const h of [6.62, 12.69, 16.8]) {
    const r = h < 10 ? 1.349 : .825;
    cylinder(m.seal, x, y+h, z, r, .143, 12);
    for (let i = 0; i < 3; i++) {
      const a = 2*pi*i/3;
      box(m.alabaster, x+r*.86*Math.cos(a), y+h+.698, z+r*.86*Math.sin(a), .196, 1.262, .219);
    }
  }
  cylinder(m.alloy, x, y+21.107, z, .111, 13.148, 10, .216);
  cylinder(m.steel, x, (y+27.52+top)/2, z, .05, top-y-27.52, 8, .103);
  for (const h of [19, 24, 30, 34]) cylinder(m.vermilion, x, y+h, z, h < 27 ? .209 : .103, .932, 10);
  cylinder(m.vermilion, x, top-.158, z, .129, .316, 10);
}
export function centuryCrown(k: CenturyKit) {
  lettering(k);
  plant(k);
  aerial(k);
}
