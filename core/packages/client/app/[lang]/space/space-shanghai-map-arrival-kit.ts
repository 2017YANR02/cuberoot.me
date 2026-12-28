import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, wall, wordmark } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { member } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

// The museum drawings have the main entrance at the lower right. Work in
// that frame: u runs along the east wall, d runs into the building from it.
// -d is our Z so that the final rotation preserves all triangle windings.
export const lobbyFloor = .136;
export const galleryFloor = 6.64;
export const ceiling = 6.34;
export const at = (u:number, d:number, y:number):Vec3 => [u,y,-d];

export function arrivalKit({g,finish}:ReturnType<typeof block>, font:Font) {
  const m = {
    plaster:finish('white plaster',0xf5f1e9,.049,.754,.396),
    stone:exteriorFinish(finish('ground granite',0xc8c7c3,.13,.493,.154),'promenade'),
    marble:exteriorFinish(finish('veined counters',0xe5d9c5,.085,.35,.246),'marble'),
    basalt:exteriorFinish(finish('polished basalt',0x28292b,.311,.217,.038),'marble'),
    white:finish('porcelain cabinets',0xeeeae2,.192,.411,.345),
    grey:finish('stone reveals',0xc3c0b8,.071,.66,.182),
    steel:finish('stainless sections',0xadaeaa,.632,.24,.146),
    bronze:finish('champagne edging',0xc3a477,.59,.34,.19),
    dark:finish('tracks and belts',0x202122,.202,.464,.028),
    shadow:finish('shadow gaps',0x555557,.22,.485,.065),
    recess:finish('auditorium lining',0x303338,.135,.625,.077),
    exterior:architecturalGlass(finish('street glazing',0x93b8ba,.413,.139,.001)),
    clear:regentGlass(finish('interior glazing',0x92a9ae,.35,.14,.001)),
    bulbs:finish('recessed lamps',0xfff2da,.047,.321,1.304),
    warm:finish('under shelf strips',0xffd5a2,.05,.33,.777),
    red:finish('vermilion print',0xb9313c,.051,.51,.222),
    orange:finish('tea caddies',0xe05b27,.135,.424,.293),
    khaki:finish('biscuit upholstery',0xc4a17d,.045,.73,.197),
    blue:finish('ink blue',0x223767,.094,.41,.149),
    teal:finish('celadon ware',0x47847b,.186,.33,.203),
    amber:finish('tea and gilt',0xdb9d3f,.322,.28,.287),
    walnut:finish('walnut',0x70452f,.118,.52,.143),
    page:finish('uncoated stock',0xfff9ef,.024,.646,.327),
    green:finish('illuminated indicator',0x67c39a,.09,.3,.882),
  };
  type Mat = THREE.Material;
  const box = (mat:Mat, u:number,d:number,y:number, w:number,l:number,h:number) =>
    g.box([w,h,l],at(u,d,y),mat);
  const slab = (mat:Mat, u0:number,u1:number,d0:number,d1:number,b:number,t:number) =>
    box(mat,(u0+u1)/2,(d0+d1)/2,(b+t)/2,u1-u0,d1-d0,t-b);
  const drum = (mat:Mat, u:number,d:number,y:number, r:number,h:number, bottom=r,n=12) =>
    g.add(new THREE.CylinderGeometry(r,bottom,h,n),mat,at(u,d,y));
  const bar = (mat:Mat,a:Vec3,b:Vec3,w:number,thickness=w,round=false) =>
    member(g,mat,a,b,w,thickness,round);
  const pane = (u0:number,d0:number,u1:number,d1:number,b:number,t:number,mat=m.clear) =>
    wall(g,[[u0,-d0],[u1,-d1]],b,t,mat,undefined,false);
  const label = (text:string,u:number,d:number,y:number,angle:number,w:number,h:number,
    mat:Mat=m.dark, depth=.012) =>
    wordmark(g,localFace(u,-d,angle),font,text,[0,y,0],w,h,mat,
      {depth,weight:0,curveSegments:h<.125?1:2,spacing:.043});

  // The black strips in Chen Hao's lobby and shop photographs contain
  // small round spots. Mount them to the soffit, leaving the lens exposed.
  function track(u:number,d:number,v:number,e:number,y:number,count:number,width=.19) {
    bar(m.dark,at(u,d,y-.026),at(v,e,y-.026),width,.058);
    for (let i=0;i<count;i++) {
      const f=(i+.5)/count, x=u+(v-u)*f,z=d+(e-d)*f;
      g.add(new THREE.CylinderGeometry(.058,.05,.023,8,1,true),m.shadow,at(x,z,y-.064));
      g.add(new THREE.CircleGeometry(.045,8).rotateX(Math.PI/2),m.bulbs,at(x,z,y-.076));
    }
  }
  return {g,m,box,slab,bar,pane,drum,label,track};
}

export type ArrivalKit = ReturnType<typeof arrivalKit>;
