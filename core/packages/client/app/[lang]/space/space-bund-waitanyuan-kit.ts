import * as THREE from 'three';
import { block, localFace, onFace, panel, type Face, type Lot, type Point, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { plantMaterial } from './space-shanghai-planting';
import type { Vec3 } from './space-state';
import { waitanyuanFinish, type WaitanyuanSurface } from './space-bund-waitanyuan-finish';

export const pair = [-1,1];
export const base = -.65;
export const pitch = 3.168;
export const archRadius = 1.128;
export const middle = -.69;
export const bay = 3.313;
export const sides = 2.5*pitch;
export const frontage = sides + 4*bay;
export const lower = 1.122, belt = 6.173, coping = 11.74;
export type Mat = THREE.Material;

// Keep the original Bund No. 33 root. Authoring coordinates turn through
// half a revolution to face the river, so the right wing is the north wing.
export function estate(lots: Lot, material: MaterialFactory) {
  const way=lots.get('way/160152535')!;
  const [b,a] = way.points.slice(5,7);
  const origin:Point=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const rotation=-Math.atan2(b[1]-a[1],b[0]-a[0]);
  const {g,finish,group}=block('Former British Consulate',origin,lots,material);
  g.group.position.y=0;
  g.group.rotation.y=rotation;
  const texture=(name:string,color:number,role:WaitanyuanSurface,night=.033,rough=.8,metal=.04)=>
    waitanyuanFinish(finish(name,color,metal,rough,night),role);
  const m={
    ashlar:texture('warm ochre render',0xd1b994,'render',.019),
    arch:texture('radiating voussoirs',0xd4bd9a,'arch'),
    brick:texture('grey fair face',0x867f73,'brick',.019),
    red:texture('red brick arches',0xad5d43,'red',.049),
    carved:texture('cut limestone',0xe6d5b6,'trim',.043),
    rail:texture('turned balusters',0xd5bf9c,'rail',.076),
    granite:texture('steps and plinths',0xc2b298,'paving'),
    tiles:texture('butterfly tiles',0x57524c,'tile',.041,.732,.125),
    copper:finish('weathered rainwater goods',0x433b32,.43,.57,.043),
    dark:finish('rustication joints',0x493d33,.073,.8,.013),
    reveal:finish('porch shadows',0x726252,.038,.84,.053),
    bronze:finish('antique brass',0xbd8955,.574,.334,.167),
    shutter:texture('folding louvres',0x914c42,'blind',.062,.65),
    oak:texture('varnished frames',0x673a2c,'wood',.081,.55),
    sash:finish('painted sash',0xf6eddf,.059,.642,.268),
    clear:texture('glass',0x263037,'pane',.089,.242,.451),
    glow:texture('warm glazing',0x604838,'pane',.294,.237,.302),
    lamp:finish('opal lamps',0xffd997,.054,.36,2.196),
    turf:texture('garden lawn',0x638044,'lawn',.023),
    leaf:plantMaterial(finish('camphor and ginkgo',0x647545,.01,.927,.004)),
    bark:texture('tree bark',0x5a4a3f,'wood',.069),
    hedge:texture('boxwood',0x365127,'bed',.061),
    young:texture('magnolia tips',0x577536,'bed',.067),
    bloom:finish('red flowers',0xde2c51,.025,.724,.15),
    lilac:finish('lilac hydrangeas',0xaa8bc9,.022,.773,.086),
    sunflower:finish('golden petals',0xffbd28,.026,.694,.099),
    pots:finish('lead planters',0x303b35,.28,.68,.071),
    path:texture('gravel and paving',0xb5aa99,'paving',.021),
    gate:finish('wrought iron',0x1c2927,.472,.593,.086),
  };
  const place=(x:number,y:number,z:number):Vec3=>[-x,base+y,-z];
  const plane=(x:number,z:number,angle=0): Face=>{
    const turn=localFace(x,z,angle);
    return (u,h,d=0)=>place(...turn(u,h,d));
  };
  const move=(f:Face,x:number,z=0): Face=>(u,y,d=0)=>f(x+u,y,z+d);
  const box=(f:Face,u:number,y:number,d:number,w:number,h:number,t:number,mat:Mat)=>
    panel(g,f,[w,h,t],[u,y,d],mat);
  const rod=(f:Face,a:Vec3,b:Vec3,width:number,mat:Mat,round=false)=>
    g.beam(f(...a),f(...b),width,mat,width,round);
  function slab(f:Face, points:Plan, back:number, front:number, mat:Mat) {
    const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:front-back,bevelEnabled:false,steps:1});
    onFace(g,f,geo.translate(0,0,back),mat);
  }
  function lathe(f:Face,x:number,y:number,z:number,profile:Plan,mat:Mat,count=10) {
    const geo=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),count);
    g.add(geo,mat,f(x,y,z));
  }
  function ellipsoid(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat,n=1) {
    const geo=new THREE.IcosahedronGeometry(1,n);
    if(n===0&&(mat===m.young||mat===m.hedge))geo.setAttribute('normal',geo.getAttribute('position').clone());
    g.add(geo.scale(w,h,d),mat,f(x,y,z));
  }
  // Continuous pitch profile, including the corner returns. The gaps below
  // the top rail are real openings, even when the camera is at eye height.
  function balusters(f:Face,u:number,y:number,d:number,w:number,h:number,spacing=.235) {
    const n=Math.max(2,Math.floor(w/spacing)), span=w/n;
    box(f,u,y+.085*h,d,w,.17*h,.268,m.rail);
    box(f,u,y+.919*h,d,w,.162*h,.317,m.carved);
    box(f,u,y+.818*h,d,w,.041*h,.244,m.rail);
    const turned:Plan=[[.087,.161*h],[.062,.266*h],[.092,.347*h],
      [.047,.565*h],[.039,.684*h],[.083,.82*h]];
    for(let i=0;i<n;i++)lathe(f,u+span*(i+.5-n/2),y,d,turned,m.rail,5);
  }
  // Coaxial elliptic arches share their curve between stone, shadow joints,
  // and the hardwood frame. Flat pieces above the spring remain cut through.
  function arc(x:number,y:number,r:number,h:number,count=18):Plan {
    return Array.from({length:count+1},(_,j)=>[x-r*Math.cos(Math.PI*j/count),y+h*Math.sin(Math.PI*j/count)]);
  }
  function arch(f:Face,x:number,spring:number,r:number,rise:number,depth:number,thick:number,
    projection:number,mat:Mat) {
    const inner=arc(x,spring,r,rise);
    const outer=arc(x,spring,r+thick,rise+thick);
    slab(f,[...inner,...outer.reverse()],depth,depth+projection,mat);
  }
  function lamp(f:Face,u:number,ceiling:number,d:number) {
    box(f,u,ceiling-.041,d,.288,.08,.288,m.rail);
    rod(f,[u,ceiling-.08,d],[u,ceiling-.42,d],.043,m.copper,true);
    lathe(f,u,ceiling-.53,d,[[.162,.009],[.123,.088],[.045,.138]],m.bronze);
    ellipsoid(f,u,ceiling-.632,d,.148,.174,.148,m.lamp);
  }
  return {g,m,group,place,plane,move,box,rod,slab,lathe,ellipsoid,balusters,arc,arch,lamp};
}

export type Estate=ReturnType<typeof estate>;
