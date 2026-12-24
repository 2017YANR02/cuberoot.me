import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry } from './space-shanghai-geometry';
import { length, lettering, localFace, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import { tree } from './space-shanghai-planting';
import type { QuayPalette } from './space-bund-quay';
import labels from './space-shanghai-inscriptions.json';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;
type ThreePoint = (x:number,y:number,z:number)=>Vec3;
type ParkLamp = (p:Vec3,h?:number)=>void;
type ParkBench = (f:Face,u:number,h:number,v:number)=>void;
const seq=(length:number)=>Array.from({length},(_,i)=>i);
const pair=[-1,1];

// Streets, stairs and the planted threshold behind the floodwall. Preserve
// the Astor entrance view across Huangpu Road and both Regent drop-offs.
export function bankGardens(g:CityGeometry,font:Font,m:QuayPalette,lamp:ParkLamp,bench:ParkBench,
  world:ThreePoint,xy:(x:number,z:number)=>Point) {
  const section=(a:Point,b:Point)=>localFace(...xy((a[0]+b[0])/2,(a[1]+b[1])/2),Math.atan2(b[1]-a[1],b[0]-a[0]));
  const slab=(p:Plan,bottom:number,level:number,finish:Mat) => g.extrude({points:p.map(v=>xy(...v))},bottom,level-bottom,finish);
  const sq=(f:Face,u:number,h:number,v:number,w:number,t:number,d:number,finish:Mat) =>
    panel(g,f,[w,t,d],[u,h,v],finish);
  const pine=(p:Vec3,h:number,r:number) => tree(g,p,h,r,m.stem,m.branch);
  const ring=(p:Vec3,r:number,h:number,n:number,mat:Mat) => g.add(new THREE.CylinderGeometry(r,r,h,n),mat,p);
  const hedge=(a:Point,b:Point,h:number,w:number,top:number)=>{
    const f=section(a,b), d=length(a,b), n=Math.ceil(d/.617);
    sq(f,0,(h+top)/2,0,d,top-h,w,m.bed);
    sq(f,0,h-.032,0,d+.286,.106,w+.26,m.stone);
    for(const i of seq(n)) {
      const t=Math.sin(i*16.13+d);
      g.add(new THREE.IcosahedronGeometry(.348,1).scale(1.287,.577,w*1.44),
        (i%4)===1?m.bush:m.bed,f((i+.5)*d/n-d/2,top-.073+.039*t,.092*t));
    }
  };

  // Former service strip at the west end of the Regent. A flight of
  // broad steps climbs to the public observation walk between the lots.
  slab([[-1183.15,833.93],[-1152.43,834.3],[-1153.9,872.77],[-1166.4,880],
    [-1182.27,875.36]],-.761,-.509,m.paving);
  slab([[-1181.91,835.61],[-1172.4,835.3],[-1173.44,871.6],[-1180.4,872.12]],-.547,-.432,m.grass);
  slab([[-1167.2,839.5],[-1157.6,838.73],[-1158.8,857.7],[-1163.7,867.8],
    [-1168.5,866.2]],-.559,-.44,m.grass);
  const stairs=section([-1170.79,873.981],[-1168.24,834.393]);
  sq(stairs,0,-.511,0,40.49,.054,4.527,m.stone);
  for(const s of pair) {
    sq(stairs,0,-.434,s*2.207,40.29,.123,.17,m.basalt);
    sq(stairs,0,-.476,s*1.814,40.25,.031,.149,m.cement);
    for(const k of seq(6)) {
      const u=-16.741+k*6.61;
      ring(stairs(u,-.262,s*2.187),.104,.487,8,m.metal);
      ring(stairs(u,.018,s*2.187),.087,.085,8,m.lamp);
      ring(stairs(u,.081,s*2.187),.11,.045,8,m.bronze);
    }
  }
  const steps=localFace(...xy(-1170.82,875.28),.046);
  for(const i of seq(5)) {
    const h=-.316+i*.158;
    sq(steps,0,(h-.601)/2,-1.591+.45*i,5.307,h+.601,.461,m.paving);
    sq(steps,0,h+.007,-1.761+.45*i,5.261,.014,.088,m.basalt);
  }
  // Land on the river walk, spanning the angled bank steps. Its
  // outer two corners run into the +0.314 m path, not the lower apron.
  const landing:Plan=[[-1173.498,875.561],[-1168.231,875.801],[-1168.49,881.56],[-1173.673,879.856]];
  slab(landing,-.574,.329,m.paving);
  for(const [a,b] of [[landing[0],landing[3]],[landing[1],landing[2]]]) {
    const edge=section(a,b),d=length(a,b);
    sq(edge,0,.357,0,d,.066,.212,m.basalt);
    for(const k of [0,.5,1]) {
      const u=d*(k-.5);
      sq(edge,u,.811,0,.057,.928,.064,m.metal);
      sq(edge,u,.41,0,.149,.053,.148,m.cap);
    }
    for(const y of [.531,.723,.921,1.098])sq(edge,0,y,0,d,.019,.021,m.rope);
    sq(edge,0,1.277,0,d+.164,.084,.084,m.twig);
    sq(edge,0,.379,0,d-.13,.014,.22,m.led);
  }
  for(const x of [-2.49,0,2.49]) {
    for(const t of [-1.766,.387])
      g.beam(steps(x,-.529,t),steps(x,t<0?.625:1.259,t),.069,m.cap,.069,true);
    g.beam(steps(x,.625,-1.766),steps(x,1.259,.387),.076,m.metal,.076,true);
  }
  for(const [x,z,h,r] of [[-1176.4,840.81,7.42,2.197],[-1177.61,849.8,8.182,2.72],
    [-1176.94,859.3,8.533,2.462],[-1177.532,868.19,6.19,2.3],[-1162.14,846.72,7.4,1.978],
    [-1162.16,854.061,7.29,2.114],[-1164.21,862.193,6.537,2.926]])pine(world(x,-.443,z),h,r);
  for(const z of [838.681,853.006,868.82])lamp(world(-1173.4,-.45,z));
  hedge([-1180.713,836],[-1181.654,871.284],-.31,.782,.529);
  hedge([-1166.5,840.42],[-1167.4,865.19],-.309,.809,.23);
  hedge([-1157.44,841.317],[-1158.057,859.741],-.337,1.09,.396);
  for(const u of [-11.726,.814,11.323])bench(stairs,u,-.457,-3.727);

  // Warm white rebate lights along Huangpu Road. The authored road lies
  // above the captured paving, avoiding a second overlapping paint layer.
  const road:Plan=[[-1200.6,831],[-1172.5,830.8],[-1168.1,830.9],[-1154,831.1],[-1128.1,827.1],
    [-1122.3,826.2],[-1116.9,824.5],[-1109.4,819.5],[-1074.2,792.6]];
  for(let i=1;i<road.length;i++) {
    const a=road[i-1],b=road[i],d=length(a,b),f=section(a,b);
    sq(f,0,-.649-i*.0007,0,d+.315,.092,5.536,m.road);
    for(const s of pair) {
      const doorway=s===1&&(i===4 || i>=6);
      if(!doorway && i!==2) {
        sq(f,0,-.552-i*.001,s*3.483,d+.16,.185,1.429,m.paving);
        sq(f,0,-.504-i*.001,s*2.822,d+.039,.131,.155,m.blockwork);
      }
      sq(f,0,-.578-i*.001,s*2.547,d,.017,.071,m.white);
    }
    if(d>21) {
      const n=Math.round(d/15);
      for (const k of seq(n)) {
        const u=(k+.573)*d/n-d/2;
        lamp(f(u,-.458,-3.599),4.217);
        if(i>=4) {
          const point=f(u-2.782,-.444,-3.629);
          sq(f,u-2.782,-.464,-3.629,1.096,.083,1.128,m.dark);
          pine(point,6.81+.476*Math.cos(u),1.821);
        }
      }
    }
    if(i===1 || i===4) for (const k of seq(7))sq(f,i===1?d/2-3.731:-d/2+4.941,-.57,k*.695-2.082,2.316,.014,.312,m.white);
  }
  // Finish the previously open joint between the dropped kerb and
  // the north access to the garden. Keep an inset pedestrian strip
  // on the hotel side so people need not walk in the traffic lane.
  slab([[-1172.9,833.574],[-1153.82,833.801],[-1138.284,831.37],[-1138.083,833.243],
    [-1153.63,835.728],[-1172.97,835.468]],-.633,-.466,m.paving);
  for(const [a,b] of [[[-1172.9,833.642],[-1153.82,833.852]],[[-1153.82,833.852],[-1138.284,831.437]]] as [Point,Point][]) {
    const f=section(a,b),d=length(a,b);
    sq(f,0,-.495,0,d,.108,.155,m.blockwork);
    sq(f,0,-.458,.312,d,.015,.091,m.basalt);
  }
  for(const i of seq(5)) {
    const f=section([-1156.58,833.91],[-1152.61,833.91]);
    sq(f,0,-.455,.181+i*.345,3.898,.016,.141,m.cement);
  }
  const drive=section([-1153.98,833.42],[-1155.33,870]);
  sq(drive,0,-.582,0,36.692,.103,4.201,m.road);
  for(const s of pair)sq(drive,0,-.509,s*1.97,36.313,.047,.097,m.white);

  // Low planted bands retain an uninterrupted view from the cafe and
  // protect the short changes of level at each end of the loggia.
  slab([[-1175.24,874.603],[-1158.93,871.667],[-1144.56,874.034],[-1064.3,874.455],[-1049.2,882.89],[-1049.3,890.16],
    [-1098.2,881.43],[-1146.3,887.81],[-1169.49,881.59],[-1175.553,879.788]],-.693,-.492,m.paving);
  for(const [x,z,d] of [[-1149.61,878.59,18.58],[-1128.377,877.84,14.06],[-1111.8,876.67,11.29],
    [-1097.89,877.438,12.744],[-1081.362,878.86,12.835]]) {
    hedge([x,z],[x+d,z],-.408,.829,.224);
    const f=localFace(...xy(x+d/2,z),0);
    sq(f,0,-.411,0,d+.39,.19,1.297,m.cement);
    sq(f,0,-.269,.534,d+.184,.043,.054,m.led);
  }
  // Broad spring steps line up with the principal opening in the hedge.
  for(const [x,z] of [[-1147.63,884.97],[-1133.733,883.119]]) {
    const f=localFace(...xy(x,z),-.144);
    for(const i of seq(5)) {
      const h=.314-.158*i;
      sq(f,0,(h-.585)/2,-i*.455-.235,10.671,h+.585,.46,m.cement);
      sq(f,0,h+.009,-i*.455-.368,10.589,.019,.059,m.basalt);
    }
  }

  // The view upstream along Suzhou Creek is framed by low trees
  // and the existing garden in front of Broadway Mansions.
  slab([[-1332.2,814.832],[-1304.97,821.27],[-1280.61,827.817],[-1287.625,833.657],
    [-1303.792,837.12],[-1328.91,835.3]],-.706,-.454,m.grass);
  for(const [x,z,h,r] of [[-1328.186,823.129,8.681,3.12],[-1324.82,830,7.298,2.76],
    [-1318.212,824.671,6.214,2.79],[-1311.992,832.286,9.129,3.046],
    [-1307.538,825.203,6.553,2.15],[-1297.562,830.517,7.09,2.411],
    [-1290.31,831.23,5.603,1.877],[-1279.094,833.111,5.319,1.972]])pine(world(x,-.461,z),h,r);
  hedge([-1311.673,823.263],[-1289.187,829.610],-.39,.878,.178);
  const wayfinding=localFace(...xy(-1178.09,875.96),.258);
  sq(wayfinding,0,.276,0,2.97,1.743,.356,m.basalt);
  sq(wayfinding,0,.962,.184,2.976,.105,.083,m.bronze);
  lettering(g,wayfinding,font,labels.suzhou,[0,.578,.207],1.264,.314,m.white,.033);
  lettering(g,wayfinding,font,'SUZHOU CREEK',[0,.198,.208],1.982,.136,m.white,.031);
}
