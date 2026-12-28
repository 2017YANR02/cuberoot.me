import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { lettering, localFace, onFace, panel, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import { tree } from './space-shanghai-planting';
import type { QuayPalette } from './space-bund-quay';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;
type World = (x:number,y:number,z:number)=>Vec3;
const seq=(n:number)=>Array.from({length:n},(_,i)=>i);

type GroundPoint = [number,number];
export type HuangpuGroundPatch = {
  points: GroundPoint[];
  surface: (x:number,z:number)=>number;
};

const frontageXs=[-1239.88,-1236.15,-1228,-1220,-1212,-1200.6,-1196,-1187,-1183.59] as const;
const frontageU=(x:number)=>THREE.MathUtils.clamp((-x-1200.6)/40.1,0,1);
const frontageZ=(x:number,t:number)=>THREE.MathUtils.lerp(
  812+(x+1240)*10.2/56.7+3.822,
  831-4.3*frontageU(x)-3.324,
  t,
);
const frontageY=(x:number,t:number)=>THREE.MathUtils.lerp(-.552,-.568+1.491*frontageU(x),t);
const frontageOutline:GroundPoint[]=[
  ...frontageXs.map(x=>[x,frontageZ(x,0)] as GroundPoint),
  ...[...frontageXs].reverse().map(x=>[x,frontageZ(x,1)] as GroundPoint),
];

const containsGroundPoint=(points:GroundPoint[],x:number,z:number)=>{
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const [ax,az]=points[i],[bx,bz]=points[j];
    const dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz;
    const t=THREE.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(len2||1),0,1);
    if(Math.hypot(x-(ax+t*dx),z-(az+t*dz))<.06)return true;
    if((az>z)!==(bz>z)&&x<ax+(bx-ax)*(z-az)/(bz-az))inside=!inside;
  }
  return inside;
};
const slabPatch=(points:GroundPoint[],y:number):HuangpuGroundPatch=>({
  points,
  surface:(x,z)=>containsGroundPoint(points,x,z)?y:-Infinity,
});

// Keep the CPU floor on the same shallow slabs as the visible Huangpu Road
// forecourt. These patches cover authored paving and leave the Astor shell
// outside the entrance seam as an ordinary collision wall.
export const huangpuGroundPatches:readonly HuangpuGroundPatch[]=[
  {
    points:frontageOutline,
    surface:(x,z)=>{
      if(!containsGroundPoint(frontageOutline,x,z))return -Infinity;
      const t=(z-frontageZ(x,0))/(frontageZ(x,1)-frontageZ(x,0)||1);
      return frontageY(x,THREE.MathUtils.clamp(t,0,1));
    },
  },
  slabPatch([[-1168.58,826.98],[-1166.8,809.69],[-1163.64,793.38],[-1149.94,784.83],
    [-1102,785.21],[-1080.6,792.51],[-1111.92,816.62],[-1118.58,821.17],
    [-1127.67,823.56],[-1154.38,827.49]],-.534),
  slabPatch([[-1161.25,802.38],[-1157.23,783.8],[-1143.07,774.23],[-1141.53,798.1],
    [-1152.63,812.6]],-.49),
  slabPatch([[-1163.87,825.26],[-1161.42,811.43],[-1151.4,809.2],[-1118.49,806.01],
    [-1114.83,815.31],[-1126.28,821.38]],-.39),
];

// The right-hand paving, street furniture and drainage are modelled at eye
// level. The gaps at Jinshan Road and the service entrances are intentional.
export function huangpuRoad(g:CityGeometry,font:Font,m:QuayPalette,world:World,
  xy:(x:number,z:number)=>Point,lamp:(p:Vec3,h?:number)=>void,bench:(f:Face,u:number,h:number,v:number)=>void,signal:Mat) {
  const point=(x:number,z:number,y:number)=>world(x,y,z);
  const sq=(f:Face,u:number,h:number,d:number,w:number,t:number,b:number,finish:Mat)=>
    panel(g,f,[w,t,b],[u,h,d],finish);
  const slab=(p:Plan,y:number,finish:Mat)=>g.extrude({points:p.map(([x,z])=>xy(x,z))},-.751,.751+y,finish);
  const cyl=(a:Vec3,b:Vec3,r:number,mat:Mat)=>g.beam(a,b,2*r,mat,2*r,true);
  const roadFace=(x:number,z:number,a:number)=>localFace(...xy(x,z),a);

  // Taper the entrance forecourt between the museum sill (-.52) and
  // the ramp. No floating curbs or gap where the two gradients meet.
  const frontage = (x:number,t:number,dy=0):Vec3=>{
    return point(x,frontageZ(x,t),frontageY(x,t)+dy);
  };
  const xs=frontageXs;
  const strip=(a:number,b:number,y:number,m:Mat)=>ribbon(g,xs.map(x=>frontage(x,a,y)),xs.map(x=>frontage(x,b,y)),m);
  strip(0,1,0,m.paving);
  strip(.863,.947,.004,m.basalt);
  for(const x of xs.slice(1,-1)){
    ribbon(g,[frontage(x,0,.003),frontage(x,1,.003)],[frontage(x-.054,0,.003),frontage(x-.054,1,.003)],m.blockwork);
  }
  for (const t of [0,1]) {
    const top=xs.map(x=>frontage(x,t));
    const foot=top.map(([x,,z]):Vec3=>[x,-.676,z]);
    ribbon(g,t?foot:top,t?top:foot,m.stone);
  }
  for(const [x,west] of [[xs[0],1],[xs.at(-1)!,0]]){
    const top=[frontage(x,0),frontage(x,1)],foot=top.map(([x,,z]):Vec3=>[x,-.71,z]);
    ribbon(g,west?top:foot,west?foot:top,m.blockwork);
  }
  const posts=(at:Vec3) => {
    const [x,y,z]=at;
    const h=(dy:number):Vec3=>[x,y+dy,z];
    cyl(h(-.08),h(.723),.062,m.metal);
    cyl(h(.636),h(.671),.064,m.white);
    cyl(h(.075),h(.091),.081,m.bronze);
    g.add(new THREE.SphereGeometry(.063,12,8),m.cap,h(.712));
  };
  for(const x of [-1237,-1234.5,-1232,-1229.5,-1210,-1207.5,-1205,-1202.5,-1200,-1197,-1194,-1191,-1188,-1185])
    posts(frontage(x,.813));
  for(const x of [-1238.1,-1225.9,-1201.32,-1189.84]){
    const p=frontage(x,.49);
    tree(g,p,9.03+1.23*Math.sin(x),2.731+.256*Math.sin(2*x),m.stem,m.branch);
  }

  // A paved link between the two hotel drives opposite the river. Thin
  // bands of dark stone mark each break in the plane-tree beds.
  slab([[-1168.58,826.98],[-1166.8,809.69],[-1163.64,793.38],[-1149.94,784.83],
    [-1102,785.21],[-1080.6,792.51],[-1111.92,816.62],[-1118.58,821.17],
    [-1127.67,823.56],[-1154.38,827.49]],-.534,m.paving);
  slab([[-1161.25,802.38],[-1157.23,783.8],[-1143.07,774.23],[-1141.53,798.1],
    [-1152.63,812.6]],-.49,m.blockwork);
  slab([[-1163.87,825.26],[-1161.42,811.43],[-1151.4,809.2],[-1118.49,806.01],
    [-1114.83,815.31],[-1126.28,821.38]],-.39,m.grass);

  function border(f:Face,span:number,depth:number) {
    sq(f,0,-.472,0,span,.238,depth,m.stone);
    sq(f,0,-.354,0,span+.046,.078,depth+.052,m.blockwork);
    sq(f,0,-.296,0,span-.23,.049,depth-.2,m.stem);
    for(const j of seq(Math.floor(span*1.48))) {
      const x=(j+.5)*span/Math.floor(span*1.48)-span/2;
      const h=.292+.09*Math.cos(2.743*j);
      g.add(new THREE.IcosahedronGeometry(1,1).scale(.495,h,.459),j%3?m.bed:m.bush,f(x,-.144+.123*h,.04*Math.sin(3.52*j)));
      for(const k of seq(5)){
        const it=j*12.72+k*21.187;
        g.add(new THREE.DodecahedronGeometry(.043,0),k%3?m.orange:m.white,f(x+.317*Math.cos(it),h-.151+.067*Math.cos(it*1.5),.34*Math.sin(it)));
      }
    }
    for(const d of [-1,1])sq(f,0,-.506,d*(depth/2+.142),span+.573,.08,.236,m.basalt);
  }
  for(const [x,z,a,w] of [[-1156.2,825.2,.011,12.3],[-1142.85,823.218,-.152,8.1],
    [-1130.53,821.32,-.152,9.29],[-1117.34,816.492,-.581,6.15],[-1105.13,809.66,-.65,10.57]]) {
    const f=roadFace(x,z,a);
    border(f,w,1.241);
    for(const s of [-1,1])tree(g,f(s*(w*.5-1.216),-.285,0),7.22+1.681*Math.cos(s+x),2.18+.31*Math.sin(s+z),m.stem,m.branch);
  }
  for(const [x,z] of [[-1160.3,816.37],[-1153.06,817.53],[-1142.77,813.218],[-1129.7,812.32],[-1120.14,810.126]]){
    tree(g,world(x,-.388,z),8.2+1.08*Math.cos(x),3.27+.482*Math.cos(z),m.stem,m.branch);
  }
  for(const [x,z] of [[-1166,823.82],[-1149,824.37],[-1136.67,822.132],[-1122.62,820.2],[-1110.96,813.72],[-1097.38,803.38]])
    lamp(world(x,-.544,z),4.75);
  for(const [x,z] of [[-1157,826.69],[-1143.55,824.879],[-1131.7,822.783]])
    bench(roadFace(x,z,x<-1150?.01:-.152),0,-.533,0);
  for(const [x,z] of [[-1165.2,826.95],[-1150.73,826.84],[-1136.61,824.473],[-1123.428,822.438]]) {
    const f=roadFace(x,z,-.152);
    sq(f,0,-.55,0,.651,.104,.345,m.metal);
    for(const i of seq(12))sq(f,(i-5.5)*.051,-.494,0,.032,.009,.296,m.dark);
  }

  // Traffic signal, junction countdown housings, hoods, banding,
  // separate green lenses and the municipal speed disc.
  const mast=roadFace(-1237.81,822.33,Math.PI/2+.1);
  cyl(mast(0,-.70),mast(0,7.48),.101,m.metal);
  cyl(mast(0,.12),mast(0,1.437),.155,m.metal);
  for(const h of [1.11,1.246,6.483,6.813])cyl(mast(0,h),mast(0,h+.076),.163,m.cap);
  cyl(mast(-.11,6.731),mast(8.147,6.731),.079,m.metal);
  cyl(mast(.096,5.738),mast(2.706,6.731),.048,m.metal);
  for(const u of [4.03,6.774]){
    sq(mast,u,6.118,.068,.461,1.14,.342,m.dark);
    sq(mast,u,6.635,0,.058,.251,.06,m.metal);
    for(const j of seq(3)) {
      const y=6.451-j*.331;
      onFace(g,mast,new THREE.CylinderGeometry(.139,.144,.063,20).rotateX(Math.PI/2).translate(u,y,.246),m.metal);
      onFace(g,mast,new THREE.CircleGeometry(.118,20).translate(u,y,.281),j===2?signal:m.dark);
      sq(mast,u,y+.139,.366,.262,.024,.228,m.metal);
    }
  }
  onFace(g,mast,new THREE.CylinderGeometry(.386,.386,.101,40).rotateX(Math.PI/2).translate(2.056,6.554,.104),m.orange);
  onFace(g,mast,new THREE.CircleGeometry(.31,40).translate(2.056,6.554,.156),m.white);
  lettering(g,mast,font,'30',[2.056,6.554,.167],.458,.268,m.dark,.014);
}
