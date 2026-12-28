import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { bankKit, seq } from './space-bund-indochine-kit';
import { heritageFinish } from './space-bund-heritage-finish';
import { type block, type Face, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

// Within the gallery +x is south, +d west. The desk faces west towards
// the seating. The street facade has a third-floor sill at local Y 14.093.
export const level = 13.28;
export const half = 4.11, eastEnd = 8.93, westEnd = 31.69;
export const soffit = 4.398, dado = 3.079;
export const pitch = (westEnd-eastEnd)/10;
export const deskD = 19.053, screenD = 14.873;
export const groups = [22.935,28.224] as const;
export const recess = (groups[0]+groups[1])/2;
type Material = THREE.Material;
export function galleryKit(site: ReturnType<typeof block>, font: Font) {
  const k=bankKit(site,font), finish=site.finish;
  const wood = (name:string, color:number) =>
    heritageFinish(finish(name,color,.072,.378,.167),'wood');
  const m={
    timber:wood('Red teak wall linings',0x723d29),
    dark:wood('Ebonised mouldings',0x40241d),
    roll:wood('Teak quarter rounds',0x8b5339),
    wall:finish('Warm plaster',0xe4d5bf,.029,.75,.214),
    white:finish('Cornice plaster',0xf5efe4,.03,.628,.24),
    floor:heritageFinish(finish('Pale terrazzo',0xc5baaa,.082,.401,.19),'granite'),
    steel:k.m.zinc,
    metal:finish('Blued steel',0x3d3c3a,.518,.356,.092),
    gilt:finish('Old gold',0xc29a5b,.541,.282,.168),
    glass:regentGlass(finish('Clear barrel glazing',0xb1cad4,.103,.135,.002)),
    shade:finish('Linen sun shades',0xd2cec4,.025,.786,.339),
    stone:heritageFinish(finish('Polished dark marble',0x36312e,.215,.165,.186),'granite'),
    calcite:finish('Ivory calcite',0xcabc9e,.183,.234,.128),
    quartz:finish('Warm marble veins',0x897969,.194,.201,.161),
    leather:finish('Black buttoned leather',0x211f20,.062,.338,.182),
    welt:finish('Stitched leather piping',0x3c3634,.084,.388,.154),
    green:finish('Dark foliage',0x244733,.055,.474,.154),
    jade:finish('Young leaves',0x708749,.045,.476,.182),
    petal:finish('Hydrangea florets',0xc3cd5c,.031,.731,.232),
    shadeLight:finish('Lit frosted diffusers',0xffe3b2,.05,.272,1.29),
    violet:finish('Purple acrylic',0x843089,.159,.243,.284),
    plum:finish('Plum creases',0x532049,.164,.23,.218),
    coral:finish('Vermilion inlay',0xe6464a,.112,.382,.341),
    flame:finish('Amber inlay',0xf48e42,.102,.376,.323),
  };
  m.green.side=m.jade.side=m.shade.side=THREE.DoubleSide;
  // A one-piece mitred moulding. Each change of projection is a separate
  // bevel, so even a shallow teak panel can catch a narrow highlight.
  function frame(f:Face,x:number,y:number,z:number,w:number,h:number,rail:number,
    projection:number,mat:Material=m.roll) {
    const points:number[]=[],indices:number[]=[],uv:number[]=[];
    const profile:Point[]=[[0,-.12],[.19,.61],[.38,1],[.71,.84],[1,-.053]];
    for(const [j,[margin,depth]] of profile.entries()) {
      const u=w/2-rail*margin,v=h/2-rail*margin;
      for(const [a,b] of [[-u,-v],[u,-v],[u,v],[-u,v]]) {
        points.push(a,b,projection*depth);
        uv.push(a,b);
      }
      if(!j)continue;
      for(let i=0;i<4;i++) {
        const a=(j-1)*4+i,b=(j-1)*4+(i+1)%4;
        indices.push(a,b,a+4,b,b+4,a+4);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    k.place(f,geo,[x,y,z],mat);
  }
  function cushion(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,r:number,
    mat:Material=m.leather,tilt=0) {
    k.place(f,new RoundedBoxGeometry(w,h,d,1,r).rotateX(tilt),[x,y,z],mat);
  }
  function beam(f:Face,a:Vec3,b:Vec3,w:number,mat:Material=m.metal,round=false) {
    k.g.beam(f(...a),f(...b),w,mat,w,round);
  }
  // The face function keeps an arbitrary height offset, unlike lathe()
  // profiles written in the coordinate system of the main building.
  function profile(f:Face,p:Point[],a:Vec3,mat:Material,n=12) {
    k.place(f,new THREE.LatheGeometry(p.map(v=>new THREE.Vector2(...v)),n),a,mat);
  }
  return {...k,m,frame,cushion,beam,profile};
}
export type Gallery = ReturnType<typeof galleryKit>;
export { seq };
