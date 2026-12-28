import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  block, localFace, planPoint, wordmark, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import type { Vec3 } from './space-state';

export type Mat = THREE.Material;
export type Hotel = ReturnType<typeof oceanStudio>;
export const pi = Math.PI;
export const hands = [-1, 1] as const;
export const xy = localFace(0, 0, 0);
export const apron = .21, lobby = apron + .42;
export const podium = lobby + 12.2, transfer = lobby + 21.2, rooms = lobby + 23.2;
export const roomRow = 16, suite = rooms + 3 * roomRow;
export const eaves = lobby + 83.5, parapet = lobby + 85.7;
export const dining = lobby + 92.76, crown = apron + 105.3;
export const half = 5.6, joint = 10.1, pitch = 3.9, span = 15.6, stair = 3.3;
export const depth = 16.2, splay = pi / 12, stem = 8.25, rear = -35.5;
export const wing = (side: number) => localFace(side * half, joint, side * splay);
export const edge = (side: number, dz: number): Point => planPoint(wing(side),side*(span+stair),dz);
export const neck = joint - depth/Math.cos(splay) + (stem-half)*Math.tan(splay);
export const guestX = -pitch*2;
export const guest = turn(wing(-1),guestX,0);

// Coordinates in the published plan. +z points out of the entrance and
// the first pair of wings meet the 11.2 m wide lift core at 15 degrees.
export function turn(f: Face, u: number, out: number, angle = 0): Face {
  const local = localFace(u,out,angle);
  return (x,y,z=0) => f(...local(x,y,z));
}
export const centreRing = (theta: number, r: number) =>
  localFace(Math.sin(theta)*r, Math.cos(theta)*r, -theta);
export const yPlan: Plan = [
  [-stem,rear],[stem,rear],[stem,neck],edge(1,-depth),edge(1,0),
  [half,joint],[-half,joint],edge(-1,0),edge(-1,-depth),[-stem,neck],
];

export function oceanStudio(lots: Lot, material: MaterialFactory, font: Font) {
  // The survey includes the round crown in the roof trace. Use the
  // north-east gable to orient the measured Y instead of extruding it.
  const anchor: Point = [628.3,-136.9];
  const site = block('Ocean Hotel Shanghai',anchor,lots,material);
  const {g,finish} = site;
  const plot = site.outline(310766269);
  const azimuth = Math.atan2(plot[17][1]-plot[16][1],plot[17][0]-plot[16][0]);
  function inside(name: string, role: PeaceInteriorRole, colour: number, rough = .65, metal = .021) {
    return peaceInteriorFinish(finish(name,colour,metal,rough,.103),role);
  }
  const m = {
    ivory: exteriorFinish(finish('Ivory rainscreen',0xd3c5af,.065,.63,.193),'cladding'),
    trim: exteriorFinish(finish('Pale vertical fins',0xefe3d2,.084,.47,.427),'cladding'),
    air: exteriorFinish(finish('Recessed intake grilles',0x343d41,.265,.401,.025),'louvre'),
    steel: finish('Aluminium ribs',0x99a7ad,.548,.314,.136),
    dark: finish('Bronze mullions',0x332e2b,.41,.382,.061),
    copper: finish('Champagne bronze',0xba8650,.49,.322,.295),
    panes: curtain(finish('Smoky blue casements',0x36536b,.35,.251,.026),'room'),
    azure: curtain(finish('Sky drum glazing',0x456884,.32,.244,.024),'laminate'),
    clear: regentGlass(finish('Low iron plate',0x94b6c7,.125,.111,.014)),
    paving: heritageFinish(finish('Forecourt flags',0xbab2a0,.075,.76,.082),'paving'),
    cove: finish('Amber bands',0xd19b5e,.251,.295,5.01),
    neon: finish('Crimson hotel letters',0xff3621,.086,.318,4.41),
    beam: finish('Blue tracery',0x368ffb,.17,.271,2.49),
    leaf: finish('Boxwood',0x496532,.013,.752,.15),
    cream: inside('Ivory plaster','plaster',0xfff0dd),
    white: inside('Porcelain and cotton','silk',0xfffaf4,.795),
    black: inside('Black veined marble','nero',0x292328,.292,.112),
    marble: inside('Champagne stone','marble',0xe6d1b7,.321,.083),
    oak: inside('Honey veneer','walnut',0xc88950,.427),
    walnut: inside('Dark joinery','walnut',0x62362b,.411),
    brass: inside('Brushed gold','brass',0xcca06a,.266,.525),
    opal: inside('Opal diffusers','opal',0xffdda4,.33),
    claret: inside('Plum flower carpet','carpet',0x552d3e,.835),
    cinnabar: inside('Crimson flower carpet','carpet',0xb11e2e,.817),
    linen: inside('Straw damask','silk',0xefd17f,.786),
    blue: inside('Sapphire velvet','silk',0x196691,.775),
    wool: inside('Fawn wool','silk',0xb89478,.832),
    green: inside('Celadon upholstery','silk',0x9caa96,.73),
  };
  const bins = new Map<Mat,Members>();
  function parts(mat: Mat) {
    let bin = bins.get(mat);
    if (!bin) { bin = new Members(g,mat); bins.set(mat,bin); }
    return bin;
  }
  // Explicit front orientation and UV addresses keep each hotel window
  // on a single cell even where the guest floor has cut-out openings.
  function plane(f: Face, mat: Mat, left: number, right: number, bottom: number, top: number,
    out = 0, u = 0, v = 0, du = 1, dv = 1) {
    parts(mat).quad(f(right,bottom,out),f(right,top,out),f(left,top,out),f(left,bottom,out),u+du,v,u,v+dv);
  }
  function shelf(f: Face, mat: Mat, left: number, right: number, y: number, back: number, out: number) {
    parts(mat).quad(f(left,y,out),f(right,y,out),f(right,y,back),f(left,y,back));
  }
  function solid(f: Face, mat: Mat, x: number, y: number, z: number,
    w: number, h: number, d: number, bevel = 0, lean = 0, roll = 0) {
    if (bevel || lean || roll) {
      const geo = bevel ? new RoundedBoxGeometry(w,h,d,1,bevel) : new THREE.BoxGeometry(w,h,d);
      const a = f(0,0), b = f(1,0);
      geo.rotateX(lean).rotateZ(roll).rotateY(-Math.atan2(b[2]-a[2],b[0]-a[0]));
      g.add(geo,mat,f(x,y,z));
      return;
    }
    // Use eight shared positions for small rectangular fittings.
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,p=z-d/2,q=z+d/2;
    const a=f(l,b,q), j=f(r,b,q), c=f(r,t,q), e=f(l,t,q);
    const A=f(l,b,p), J=f(r,b,p), C=f(r,t,p), E=f(l,t,p);
    const bin = parts(mat);
    bin.quad(j,c,e,a); bin.quad(A,E,C,J); bin.quad(a,e,E,A);
    bin.quad(J,C,c,j); bin.quad(e,c,C,E); bin.quad(A,J,j,a);
  }
  function disc(f: Face, mat: Mat, x: number, y: number, z: number,
    r: number, h: number, top = r, n = 14, open = false) {
    g.add(new THREE.CylinderGeometry(top,r,h,n,1,open), mat, f(x,y,z));
  }
  function oval(f: Face, mat: Mat, x: number, y: number, z: number,
    rx: number, ry: number, rz: number, detail = 0) {
    const a=f(0,0), b=f(1,0);
    const geo = new THREE.IcosahedronGeometry(1,detail).scale(rx,ry,rz);
    geo.rotateY(-Math.atan2(b[2]-a[2],b[0]-a[0]));
    g.add(geo,mat,f(x,y,z));
  }
  function sign(f: Face, text: string, pos: Vec3, w: number, h: number, mat: Mat, d = .04) {
    wordmark(g,f,font,text,pos,w,h,mat,{depth:d,weight:0,spacing:.083,curveSegments:h<.25 ? 1 : 2});
  }
  function grid(f: Face, mat: Mat, y: number, x: number, z: number, w: number, d: number, step: number) {
    const nx=Math.ceil(w/step),nz=Math.ceil(d/step);
    for (let i=0;i<nx;i++) for (let j=0;j<nz;j++)
      shelf(f,mat,x+w*(i/nx-.5),x+w*((i+1)/nx-.5),y,z+d*(j/nz-.5),z+d*((j+1)/nz-.5));
  }

  // The interior shader accepts sky visibility and warm lamp bounce in
  // UVMap. Only the three fitted floors receive these channels. A small
  // analytic contact patch avoids baking a city-sized voxel volume.
  const lamps: {x:number; y:number; z:number; power:number}[] = [];
  const contacts: {x:number; y:number; z:number; rx:number; rz:number}[] = [];
  function light([x,y,z]: Vec3, power = 1) { lamps.push({x,y,z,power}); }
  function contact([x,y,z]: Vec3, rx: number, rz = rx) { contacts.push({x,y,z,rx,rz}); }
  function complete() {
    for (const bin of bins.values()) bin.flush();
    const result=site.group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      const geo=mesh.geometry;
      if (mesh.material.userData.spaceShaderKey?.startsWith('bund-peace-interior-')) {
        const {position:p, normal:n, uv} = geo.attributes;
        for (let k=0;k<p.count;k++) {
          const x=p.getX(k),y=p.getY(k),z=p.getZ(k),ny=n.getY(k);
          const floor=y>88 ? dining : y>58 ? suite : lobby;
          let pass=.775 + .081*ny - .137*Math.exp(-3.9*Math.abs(y-floor));
          if (ny>.72 && Math.abs(y-floor)<.07) {
            let shade=0;
            for (const q of contacts) {
              if (Math.abs(y-q.y)>.08) continue;
              const d2=((x-q.x)/q.rx)**2+((z-q.z)/q.rz)**2;
              if (d2<4.5) shade=Math.max(shade,.62*Math.exp(-d2));
            }
            pass*=1-shade;
          }
          let irradiance=.047;
          for (const q of lamps) {
            const dy=q.y-y;
            if (Math.abs(dy)>4.8) continue;
            const dx=q.x-x,dz=q.z-z,r2=dx*dx+dy*dy+dz*dz;
            if (r2>23) continue;
            const cos=n.getX(k)*dx+ny*dy+n.getZ(k)*dz;
            irradiance+=q.power*Math.max(0,cos)*(1-r2/23)/((r2+.29)*Math.sqrt(.29+r2));
          }
          uv.setXY(k,pass,Math.min(.81,irradiance/(1+irradiance)));
        }
      }
      geo.rotateY(-azimuth);
    }
    return result;
  }
  return { g,m,parts,plane,shelf,solid,disc,oval,sign,grid,contact,light,complete };
}
