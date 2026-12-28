import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { between, block, length, localFace, type Face, type Lot, type Plan } from './space-shanghai-block';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';
import { charteredHallFinish } from './space-bund-chartered-hall-finish';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

// Room frame in metres: x toward the signed (south) door, z inland.
// The existing newsBuilding uses a different Y datum from block(). Its
// four 143 mm treads end 572 mm above the -440 mm Bund pavement.
export const datum = -.44 + 4 * .143;
export const north = -5.19, south = 7.64, east = 2.02, west = 12.40;
export const centre = (east + west) / 2, pier = 3.34, soffit = 4.30;
export const sides = [-1, 1] as const;
export const tau = Math.PI * 2;
export const count = (n: number) => Array.from({ length:n }, (_, i) => i);
export { localFace as wallFace };
export const atBack = localFace(0, west, Math.PI);
export type Finish = THREE.Material;
export type Hall = ReturnType<typeof newsHallKit>;

export function newsHallKit(lots: Lot, material: MaterialFactory) {
  const survey = lots.get('way/1196704497')!.points;
  const [se, ne] = [survey[2], survey[3]];
  const axis = (4.012 + length(se, ne) / 2) / 2;
  const angle = Math.atan2(se[1] - ne[1], se[0] - ne[0]);
  const { g, finish, group } = block('Bund 17 AIA Hall', between(se, ne, .5), lots, material);
  const surface = (name:string,color:number,role:Parameters<typeof regentFinish>[1],
    metal=.04,rough=.51,light=.32) => regentFinish(finish(name,color,metal,rough,light),role);
  const smalti = (name:string,color:number) =>
    charteredHallFinish(finish(name,color,.43,.28,.002),'smalti');
  const m = {
    bianco: surface('white marble',0xf4ecdd,'calacatta',.055,.29,.36),
    nero: surface('black marble',0x353536,'calacatta',.13,.235,.29),
    slate: surface('stone margins',0x595650,'calacatta',.09,.301,.34),
    lime: surface('cast plaster',0xf3e9d7,'solid',.03,.73,.39),
    shadow: surface('recessed stucco',0xcbb687,'solid',.03,.71,.32),
    iron: surface('brown black enamel',0x282325,'solid',.32,.31,.17),
    bronze: surface('antique bronze',0x946639,'metal',.49,.32,.31),
    gold: surface('polished brass',0xe9bf70,'metal',.53,.235,.42),
    amber: smalti('amber tesserae',0xbf762e),
    leaf: smalti('gold tesserae',0xdfa742),
    walnut: surface('walnut',0x784633,'walnut',.05,.37,.245),
    wine: surface('seal ground',0x5c211d,'solid',.12,.38,.32),
    hide: surface('oxblood leather',0x723931,'velvet',.08,.49,.31),
    linen: surface('folded damask',0xdfd3b8,'linen',.03,.78,.36),
    ink: surface('graphite',0x282729,'solid',.08,.53,.17),
    jade: surface('foliage',0x4a6242,'solid',.06,.60,.32),
    celadon: surface('celadon glaze',0x99afa1,'solid',.12,.22,.32),
    blossom: surface('silk petals',0xfff3de,'cloth',.02,.79,.34),
    opal: surface('opal glass',0xffe3b8,'shade',.043,.34,.39),
    glow: surface('frosted light',0xffdba9,'wick',.07,.31,.59),
    glass: regentGlass(finish('river window',0xbdd3d8,.15,.12,.001)),
  };
  // The pleats are visible both from the gallery and from the pavement.
  m.linen.side=THREE.DoubleSide;
  const sources: Source[] = [];
  function light(x:number,y:number,z:number,power:number) { sources.push({x,y,z,power}); }
  function box(mat:Finish, x:number,y:number,z:number, w:number,h:number,d:number,
    r=0, angleY=0, tilt=0) {
    const geometry = r ? new RoundedBoxGeometry(w,h,d,1,Math.min(r,.49*Math.min(w,h,d)))
      : new THREE.BoxGeometry(w,h,d);
    if (tilt) geometry.rotateX(tilt);
    if (angleY) geometry.rotateY(angleY);
    g.add(geometry,mat,[x,y,z]);
  }
  function frame(f:Face) {
    const a=f(0,0), b=f(1,0), theta=-Math.atan2(b[2]-a[2],b[0]-a[0]);
    const slab = (mat:Finish,u:number,y:number,out:number,w:number,h:number,d:number,r=0) =>
      box(mat,...f(u,y,out),w,h,d,r,theta);
    const face = (mat:Finish,u:number,y:number,out:number,w:number,h:number,pitch=Infinity) => {
      const nx=Math.max(1,Math.ceil(w/pitch)), ny=Math.max(1,Math.ceil(h/pitch));
      g.add(new THREE.PlaneGeometry(w,h,nx,ny).rotateY(theta),mat,f(u,y,out));
    };
    return { slab, face };
  }
  function deck(mat:Finish, left:number,right:number,start:number,end:number,y:number,
    down=false,pitch=Infinity) {
    const w=right-left, d=end-start;
    const segments=(a:number)=>Math.max(1,Math.ceil(a/pitch));
    g.add(new THREE.PlaneGeometry(w,d,segments(w),segments(d)).rotateX(down?Math.PI/2:-Math.PI/2),
      mat,[(left+right)/2,y,(start+end)/2]);
  }
  const drum = (mat:Finish,x:number,y:number,z:number,r:number,h:number,top=r,n=16) =>
    g.add(new THREE.CylinderGeometry(top,r,h,n),mat,[x,y,z]);
  const turn = (mat:Finish,x:number,z:number,profile:Plan,n=16) =>
    g.add(new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),n),mat,[x,0,z]);
  const oval = (mat:Finish,x:number,y:number,z:number,rx:number,ry:number,rz:number,
    rot=0,n=10,k=5) => g.add(new THREE.SphereGeometry(1,n,k).scale(rx,ry,rz).rotateZ(rot),mat,[x,y,z]);
  const ring = (mat:Finish,x:number,y:number,z:number,inner:number,outer:number,down=false,n=64) =>
    g.add((inner ? new THREE.RingGeometry(inner,outer,n) : new THREE.CircleGeometry(outer,n))
      .rotateX(down?Math.PI/2:-Math.PI/2),mat,[x,y,z]);
  const bar = (mat:Finish,a:Vec3,b:Vec3,width:number,round=false) => g.beam(a,b,width,mat,width,round);
  const spot = (x:number,z:number,y:number,r=.059) => {
    drum(m.bronze,x,y-.013,z,r*1.43,.028,r*1.31,12);
    ring(m.glow,x,y-.029,z,0,r,true,12);
    light(x,y-.128,z,.226);
  };
  function finishRoom() {
    const result=group();
    const meshes=result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[];
    // Regent and Chartered interior finishes read visibility and reflected
    // lamp light from UV0. Keep the separate environmental glass UV intact.
    for(const {geometry,material} of meshes) {
      if(material===m.glass) continue;
      const uv=geometry.attributes.uv;
      for(let i=0;i<uv.count;i++) uv.setXY(i,1,0);
    }
    bakeInterior(result,sources);
    for(const mesh of meshes) {
      const geo=mesh.geometry;
      geo.rotateY(-angle).translate(0,datum-result.position.y,0);
      geo.computeBoundingSphere();
      if(mesh.material===m.opal || mesh.material===m.glow) mesh.castShadow=false;
    }
    return result;
  }
  return { g, m, axis, box, frame, deck, drum, turn, oval, ring, bar, light, spot, finishRoom };
}
