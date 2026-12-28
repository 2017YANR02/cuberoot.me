import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { block, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { exteriorFinish } from './space-shanghai-finishes';
import { curtain } from './space-shanghai-curtain';
import { reflectivePool, regentGlass } from './space-shanghai-glass';
import { logoLight } from './space-shanghai-super-cladding';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const ends = [-1, 1] as const;
export const lotId = 732026539;
export const centre: Point = [25, 66];
export const grade = .21;

// SOM ground plan, west at the top. X runs inland, Z towards Zhangjiabang.
// The axis of the glazed lobby is near the south end of the hotel bar.
// The service wing and outdoor event court continue past that end.
export const axis = 69.35;
export const north = 14;
export const pitch = 4.55;
export const width = 13 * pitch;
export const depth = 23.84;
export const podium = 22.38;
export const crown = 157.5;
export const level = (floor: number) => podium + (floor - 5) * 3.75;
export const room = { z: north + pitch * 6.5, y: level(32), half: pitch * .5, length: 10.78 };
export const bridges = [5.1, 10.15] as const;
export const top = level(11);
// The outside edge of the tower rakes back independently of the lobby lining.
export const south = (h: number) => north + width + 6.93 * Math.max(0, 1 - h / top);
export const throat = (h: number) => Math.max(.94, 10.04 - .203 * h);
export const riverFold = (t: number, h: number) =>
  Math.min(1, throat(h) * .34) * 1.56 * (.5 + .5 * Math.cos(pi * t));
export const beltTop = 2.96;
export const setback = .64;

type Mat = THREE.Material;
export function rect(x0: number, z0: number, x1: number, z1: number): Plan {
  return [[x0,z0], [x1,z0], [x1,z1], [x0,z1]];
}

export function marquis(lots: Lot, material: MaterialFactory, font: Font) {
  const [a,b] = lots.get('way/' + lotId)!.points;
  const yaw = Math.atan2(a[1]-b[1], b[0]-a[0]);
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const site = block('JW Marriott Marquis Shanghai Pudong',
    [a[0]+cs*centre[0]+sn*centre[1], a[1]-sn*centre[0]+cs*centre[1]], lots, material);
  const {g, finish} = site;
  const inside = (role: Parameters<typeof regentFinish>[1], name: string, color: number,
    emissive: number, rough = .66) => regentFinish(finish(name, color, .03, rough, emissive), role);
  const m = {
    panes: curtain(finish('Low E tilted guest bays',0x718495,.21,.236,.003),'guestbay'),
    publicGlass: curtain(finish('Public floor bays',0x526574,.215,.23,.003),'entrance'),
    clear: regentGlass(finish('Atrium and river view glass',0xc0d0d8,.12,.14,.001)),
    metal: exteriorFinish(finish('Brushed pearl aluminium',0xe4e2df,.27,.37,.119),'aluminium'),
    fold: finish('Fold returns',0xbcbcc0,.33,.375,.103),
    wash: finish('End wall grazing light',0xe1dfda,.216,.412,.475),
    vent: exteriorFinish(finish('Perforated reveals',0x73716c,.31,.55,.045),'louvre'),
    mullion: finish('Graphite frames',0x2c2929,.36,.34,.091),
    paving: exteriorFinish(finish('Granite plaza',0x918c88,.04,.69,.095),'court'),
    pool: reflectivePool(finish('Fountain water',0x395668,.28,.127,.027)),
    blue: finish('Blue cascade slots',0x406ae0,.17,.29,.99),
    letters: logoLight(finish('Channel letters',0xece5da,.32,.29,.002)),
    brass: finish('Satin warm metal',0xb58854,.57,.27,.263),
    chrome: finish('Polished nickel',0x8c9295,.65,.14,.16),
    mirror: regentFinish(finish('Vanity silvering',0xbebbb6,.88,.145,.121),'vanity'),
    plaster: inside('solid','Folded ivory GRC',0xf9f2eb,.49,.57),
    limestone: inside('calacatta','Pale stone',0xe5d6c3,.467,.37),
    black: inside('soot','Polished dark stone',0x494340,.4,.275),
    walnut: inside('walnut','Smoked walnut',0x563a30,.35,.525),
    oak: inside('oak','Honey oak veneer',0xb99a7a,.41,.54),
    wine: inside('velvet','Mulberry velvet',0x53435b,.35,.72),
    cloth: inside('cloth','Warm grey upholstery',0xc5b8a9,.395,.79),
    bed: inside('bed','Ivory cotton',0xfffaf4,.475,.71),
    carpet: inside('rug','Water pattern carpet',0x938d99,.34,.86),
    glow: inside('shade','Diffused cove glass',0xffdbac,.85,.43),
    leaves: finish('Evergreen foliage',0x586e3d,.04,.87,.208),
    flower: finish('Plum blossom',0xbb7180,.025,.71,.297),
  };

  // Bespoke folds and reveals are thin, joined faces. They use the same
  // city batches as the solid fit-out. One UV cell is one full glass lite.
  const sheets = new Map<Mat, { xyz: number[]; uv: number[] }>();
  function quad(mat: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3,
    u0 = 0, u1 = 1, v0 = 0, v1 = 1) {
    let batch = sheets.get(mat);
    if (!batch) {
      batch = { xyz: [], uv: [] };
      sheets.set(mat, batch);
    }
    batch.xyz.push(...a,...b,...d, ...b,...c,...d);
    batch.uv.push(u0,v0, u1,v0, u0,v1, u1,v0, u1,v1, u0,v1);
  }
  function primitives(origin: Vec3, angle: number) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const p = (x: number, y: number, z = 0): Vec3 =>
      [origin[0]+x*c+z*s, origin[1]+y, origin[2]-x*s+z*c];
    const add = (mat: Mat, at: Vec3, geo: THREE.BufferGeometry) => {
      if (angle) geo.rotateY(angle);
      g.add(geo, mat, p(...at));
    };
    function box(mat: Mat, at: Vec3, size: Vec3, radius = 0, tilt = 0, roll = 0) {
      const geo = radius ? new RoundedBoxGeometry(...size, 1, radius) : new THREE.BoxGeometry(...size);
      if (tilt) geo.rotateX(tilt);
      if (roll) geo.rotateZ(roll);
      add(mat,at,geo);
    }
    const rod = (mat: Mat, a: Vec3, b: Vec3, w: number, d = w, tube = false) =>
      g.beam(p(...a),p(...b),w,mat,d,tube);
    const drum = (mat: Mat, at: Vec3, radius: number, h: number, foot = radius, n = 12, ratio = 1) =>
      add(mat, at, new THREE.CylinderGeometry(radius,foot,h,n).scale(1,1,ratio));
    const oval = (mat: Mat, at: Vec3, radii: Vec3, n = 8) =>
      add(mat, at, new THREE.SphereGeometry(1,n,Math.max(4, Math.floor(n*.6))).scale(...radii));
    const panel = (mat: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3) =>
      quad(mat,p(...a),p(...b),p(...c),p(...d));
    return {p,add,box,rod,drum,oval,panel};
  }
  type Frame = ReturnType<typeof primitives> & { child(at: Vec3, yaw?: number): Frame };
  function frame(origin: Vec3 = [0,0,0], angle = 0): Frame {
    const local = primitives(origin,angle);
    return {...local,child: (at,yaw=0) => frame(local.p(...at),angle+yaw)};
  }
  const solid = (mat: Mat, points: Plan, lo: number, hi: number, holes?: Plan[]) =>
    g.extrude({points,holes},lo,hi-lo,mat);
  function group() {
    for (const [mat,{xyz,uv}] of sheets) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    sheets.clear();
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry, Mat>[]) {
      const geo = mesh.geometry;
      if (mesh.material.userData.spaceShaderKey?.startsWith('bund-regent-') && mesh.material !== m.clear) {
        const {position: pos, normal, uv} = geo.attributes;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
          const guest = y > 100;
          const daylight = guest ? Math.exp(-.24*x) : Math.exp(-.085*Math.min(x,65-x));
          const cove = Math.abs(Math.abs(z-axis)-throat(y));
          const lamp = guest ? Math.min(1,Math.exp(-Math.abs(x-3.4))) :
            Math.exp(-1.2*cove)*(.47+.53*Math.min(1,y/14));
          // Regent's weave and stone use metre coordinates; UV holds
          // ambient visibility and a warm cove contribution. MLD's upper
          // folds read much brighter at night than the check-in level.
          uv.setXY(i,.76+.09*normal.getY(i)+.125*daylight,.042+.111*lamp+(guest?0:.184*lamp));
        }
      }
      geo.translate(-centre[0],grade,-centre[1]).rotateY(yaw);
    }
    return result;
  }
  return {m,g,quad,solid,frame,font,group};
}

export type Marquis = ReturnType<typeof marquis>;
export type RoomFrame = ReturnType<Marquis['frame']>;
