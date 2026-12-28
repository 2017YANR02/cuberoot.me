import * as THREE from 'three';
import { type Face, type Plan, block, panel, planPoint, roundedPlan } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { Vec3 } from './space-state';

export type Surface = THREE.Material;
export type Store = ReturnType<typeof shopKit>;

export function shopKit(site:ReturnType<typeof block>) {
  const {g,finish}=site;
  const tint=(name:string,hex:number,glow=.37,role:Parameters<typeof regentFinish>[1]='solid',metal=.045,rough=.54)=>
    regentFinish(finish(name,hex,metal,rough,glow),role);
  const m={
    maple:tint('Honey parquet',0xd99d67,.43,'oak',.035,.41),
    timber:tint('Maple veneer',0xb16c42,.39,'walnut',.03,.46),
    bone:tint('Ivory lacquer',0xf4e6cf,.44,'lacquer'),
    blue:tint('Blue marble',0x275f9d,.65,'calacatta',.09,.22),
    brass:tint('Pale brass',0xd5a560,.37,'metal',.62,.28),
    graphite:tint('Graphite lacquer',0x212433,.24,'lacquer',.18,.34),
    indigo:tint('Night blue',0x253964,.43),
    teal:tint('Lagoon',0x319495,.43),
    crimson:tint('Red lacquer',0xc84246,.46,'lacquer'),
    rose:tint('Rose fabric',0xe1919b,.45,'cloth'),
    violet:tint('Lilac',0x8b7bba,.51),
    gold:tint('Ochre',0xefa646,.48),
    sky:tint('Pale blue',0x82b4d1,.53),
    strip:tint('Cyan inlay',0x75cdff,1.24,'shade'),
    lamp:tint('Warm reflector',0xffe0b5,1.76,'wick'),
    opal:tint('Frosted shade',0xffedcf,1.02,'shade'),
    glass:regentGlass(finish('Display glass',0xc2dfed,.13,.21,.003)),
  };
  const drum=(at:Vec3,diameter:number,height:number,surface:Surface,n=16,top=diameter)=>
    g.add(new THREE.CylinderGeometry(top*.5,diameter*.5,height,n),surface,at);
  const board=(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,surface:Surface)=>
    panel(g,f,[w,h,d],[x,y,z],surface);
  // Short chamfers and closed shelves are built in the plane of the counter.
  const shelf=(f:Face,w:number,d:number,y:number,h:number,surface:Surface,k=.059)=>{
    const points:Plan=[
      [-w/2+k,-d/2],[w/2-k,-d/2],[w/2,-d/2+k],[w/2,d/2-k],
      [w/2-k,d/2],[-w/2+k,d/2],[-w/2,d/2-k],[-w/2,-d/2+k],
    ].map(([x,z])=>planPoint(f,x,z));
    g.extrude({points},y,h,surface);
  };
  const ellipse=(f:Face,w:number,d:number,y:number,h:number,surface:Surface,n=32,power=2)=>
    g.extrude({points:roundedPlan(f,w/2,d/2,power,n)},y,h,surface);
  const glow:Vec3[]=[];
  return {g,m,board,drum,shelf,ellipse,glow};
}

// Modulate the existing indoor material's UV visibility and local-light
// channels from the real fixture locations. Exterior and glass UVs stay intact.
export function lightShop(group:THREE.Group,lights:Vec3[]) {
  for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry,Surface>[]) {
    const key=mesh.material.userData.spaceShaderKey;
    if (!key?.startsWith('bund-regent-') || mesh.material.transparent) continue;
    const {position:p,normal:n,uv}=mesh.geometry.attributes;
    for (let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const ny=n.getY(i), nx=n.getX(i), nz=n.getZ(i);
      let light=0;
      for(const [a,b,c] of lights) {
        const dx=a-x,dy=b-y,dz=c-z;
        const d2=dx*dx+dy*dy+dz*dz;
        if(d2>49)continue;
        const incidence=Math.max(0,dx*nx+dy*ny+dz*nz);
        light+=incidence*(1-d2/49)/((.52+.135*d2)*Math.sqrt(.017+d2));
      }
      const ambient=.91-.17*Math.max(0,-ny)-.21*Math.max(0,1-y*1.84)*(1-Math.abs(ny));
      uv.setXY(i,ambient,Math.min(.65,.074+.39*light/(1+light)));
    }
  }
}
