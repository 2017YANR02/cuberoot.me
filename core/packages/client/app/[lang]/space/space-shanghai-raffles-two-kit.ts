import type { Material, Mesh } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, type Face, type Lot, type Point } from './space-shanghai-block';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// Looking down, x follows the river frontage to the west, z goes inland.
// The drawing origin is the SE corner of the existing west tower. Floor
// numbers are the restaurant's public numbering, not structural ordinals.
export const floor = 231.35;
export const frontWidth = Math.hypot(69.2, 24.4);
export const southBay = frontWidth / 46;
export const eastBay = Math.hypot(11.1, 31.6) / 21;
export const jamb = (i: number) => i * southBay - .0655;
export const edge = jamb(24);
export const room1 = jamb(8), room2 = jamb(13), room3 = jamb(18);
export const hallX = (room3 + edge) / 2;
export const feast: Point = [5.43, 4.45];
export const zero = localFace(0, 0, 0);
export const tau = Math.PI * 2;
export const rotate = (f: Face, x: number, z: number, a: number): Face => {
  const [u,,v] = f(x,0,z), [s,,t] = f(x+1,0,z);
  return localFace(u,v,Math.atan2(t-v,s-u)+a);
};

export function duKit(lots: Lot, material: MaterialFactory, font: Font) {
  const ring = lots.get('relation/19215204')?.points;
  if (!ring || ring.length !== 10 || ring[0][0] !== 258.1 || ring[0][1] !== -111.9 ||
      ring[1][0] !== 327.3 || ring[1][1] !== -87.5 || ring[2][0] !== 338.4 || ring[2][1] !== -119.1) {
    throw Error('Review the SE corner of the west tower at Raffles City The Bund');
  }
  const anchor = ring[1];
  const { g, finish, group } = block('Raffles West Selection by Du', anchor, lots, material);
  const stone = (name: string, color: number, gloss: number, role: Parameters<typeof regentFinish>[1], glow: number) =>
    regentFinish(finish(name,color,.08,gloss,glow), role);
  const m = {
    nero: stone('Angola brown mirror stone',0x302428,.178,'calacatta',.11),
    onyx: stone('Milan honey onyx',0xdcb076,.26,'rose',.34),
    marble: stone('Royal white onyx',0xf0debf,.197,'calacatta',.39),
    jade: stone('Blue jade tea slab',0x638484,.19,'jade',.29),
    wall: stone('Pearl beige panels',0xdbc7ac,.48,'cloth',.34),
    rug: stone('Soft carpet',0x978272,.84,'rug',.215),
    sand: stone('Pleated sand silk',0xd7b8a0,.734,'cloth',.32),
    clay: stone('Cinnamon upholstery',0xc27d58,.791,'velvet',.26),
    wood: stone('Smoked walnut',0x704533,.43,'walnut',.23),
    crystal: stone('Pressed crystal petals',0xffedcf,.22,'crystal',.55),
    china: finish('White china',0xfcf8ef,.041,.26,.314),
    ceiling: finish('Ivory ceilings',0xeedec9,.027,.713,.351),
    bronze: finish('Pale champagne frames',0xc59668,.59,.285,.208),
    brass: finish('Polished brass',0xeab76c,.69,.2,.29),
    silver: finish('Silver settings',0xbac5c9,.681,.231,.23),
    iron: finish('Dark bronze reveals',0x433232,.282,.396,.071),
    shadow: finish('Obsidian',0x151318,.19,.244,.04),
    bottle: finish('Burgundy bottles',0x253428,.148,.225,.058),
    red: finish('Lacquer and foil',0x982d26,.193,.252,.192),
    green: finish('Tea leaves',0x486536,.021,.77,.175),
    lamp: regentFinish(finish('Jade backlight',0xffce84,.041,.233,1.02),'shade'),
    warm: regentFinish(finish('Crystal filaments',0xfff1d6,.086,.225,1.35),'shade'),
    clear: regentGlass(finish('River glazing',0xb6d2d7,.205,.148,.005)),
    white: regentFinish(finish('Porcelain light',0xc6e0ff,.051,.28,1.31),'wick'),
  };
  const batches = new Map<Material, Members>();
  function mesh(paint: Material) {
    let b=batches.get(paint);
    if (!b) { b=new Members(g,paint); batches.set(paint,b); }
    return b;
  }
  // Always work in the drawing frame, before applying the metre scale origin.
  function box(paint: Material,x:number,y:number,z:number,w:number,h:number,d:number,f:Face=zero) {
    const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,r=z-d/2,s=z+d/2;
    const A=f(a,l,s),B=f(b,l,s),C=f(b,t,s),D=f(a,t,s);
    const E=f(a,l,r),F=f(b,l,r),G=f(b,t,r),H=f(a,t,r);
    const geom=mesh(paint);
    geom.quad(A,B,C,D);geom.quad(F,E,H,G);
    geom.quad(B,F,G,C);geom.quad(E,A,D,H);
    geom.quad(D,C,G,H);geom.quad(E,F,B,A);
  }
  // Half-open profiles. Caps only on the exposed ends. Starting or
  // finishing at zero radius gives a true fan instead of collapsed quads.
  function lathe(paint: Material, x:number, z:number, profile:Point[], n=12, f:Face=zero, aspect=1) {
    const body=mesh(paint);
    const rings=profile.map(([r,y]) => Array.from({length:n},(_,i)=>{
      const angle=tau*i/n;
      return f(x+r*Math.cos(angle),y,z+r*aspect*Math.sin(angle));
    }));
    for (let j=1;j<profile.length;j++) {
      const lo=rings[j-1],hi=rings[j];
      for(let i=0;i<n;i++) {
        const k=(i+1)%n;
        if (!profile[j-1][0]) body.triangle(lo[i],hi[i],hi[k]);
        else if (!profile[j][0]) body.triangle(lo[i],hi[i],lo[k]);
        else body.quad(lo[i],hi[i],hi[k],lo[k]);
      }
    }
  }
  function disk(paint:Material,x:number,y:number,z:number,r:number,h:number,n=12,f:Face=zero,foot=r,aspect=1) {
    const lo=y-h/2,hi=y+h/2;
    lathe(paint,x,z,[[0,lo],[foot,lo],[r,hi],[0,hi]],n,f,aspect);
  }
  function line(paint:Material,a:Vec3,b:Vec3,width:number,depth=width) {
    mesh(paint).strut(a,b,width,4,depth);
  }
  function ceilingLight(x:number,z:number,y=3.148) {
    disk(m.iron,x,y,z,.051,.026,8);
    disk(m.warm,x,y-.0155,z,.039,.009,8);
  }
  function finishGroup() {
    const angle=Math.PI-Math.atan2(24.4,69.2);
    for(const batch of batches.values())batch.flush();
    const result=group();
    for(const part of result.children as Mesh[]) {
      const geo=part.geometry;
      const paint=part.material as Material;
      if (paint.userData.spaceShaderKey?.startsWith('bund-regent-') && paint !== m.clear) {
        // Regent materials read sky visibility and local accent from UVs.
        const uv=geo.getAttribute('uv'),p=geo.getAttribute('position');
        for(let i=0;i<p.count;i++) {
          const x=p.getX(i),z=p.getZ(i);
          const window=Math.max(0,1-Math.min(z,x)/7.8);
          const cone=Math.max(0,1-Math.hypot(x-feast[0],z-feast[1])/4);
          uv.setXY(i,.828+.16*window,.184+.102*window+.132*cone);
        }
      }
      geo.rotateY(angle);geo.translate(0,floor,0);
      geo.computeBoundingSphere();
    }
    return result;
  }
  return {g,m,font,mesh,box,lathe,disk,line,ceilingLight,finishGroup};
}
export type Du=ReturnType<typeof duKit>;
