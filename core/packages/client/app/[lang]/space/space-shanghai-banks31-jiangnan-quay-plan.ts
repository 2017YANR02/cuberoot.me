import { localFace, planPoint, type Plan, type Point } from './space-shanghai-block';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Local X follows the long straight reach of way 71118319 downstream.
// Both landings use the surveyed river edge as their origin. Gangways
// extend towards negative V in the shared Nanmatou landing frame.
export const quayOrigin:Point=[-1800.3,6586.3];
export const quayAngle=Math.atan2(-125.2,500);
export const quayFrame=localFace(...quayOrigin,quayAngle);
export const quayPoint=(u:number,v:number)=>planPoint(quayFrame,u,v);
export const quayShore:Plan=[[-2300.3,6711.5],quayOrigin,[-1562.7,6539.7],[-1564.7,6522.6]];
export const dockShore:Plan=[quayShore[3],[-1571.9,6489.9],[-1493.3,6473.1],[-1484.4,6516.3],
  [-1425.6,6498.4],[-1420.4,6492.1],[-1369.8,6486.3],[-1360.2,6463]];
export const quayKey='jiangnanExpoQuay', wharfKey='jiangnanExpoWharf';
export const walkWidth=5.41, walkSlope=1.254, walkTop=.211, walkToe=-.048;
export const jogging:Plan=[
  [-515.44,-17.371],[-481.308,-17.495],[-462.121,-18.863],[-421.51,-18.801],[-409.891,-16.281],
  [-376.232,-16.512],[-321.778,-17.736],[-308.796,-17.303],[-290.267,-14.493],[-240.795,-14.592],
  [-230.019,-16.945],[-222.068,-23.128],[-216.686,-34.756],[-209.163,-40.575],[-194.333,-42.694],
  [-154.868,-44.866],[-137.968,-43.701],[-105.197,-42.594],[-95.108,-40.362],
  [-82.548,-31.101],[-70.311,-25.273],[12.192,-25.118],[24.105,-21.684],[33.878,-15.518],
  [54.172,-14.356],[112.31,-13.22],[136.048,-13.47],[150.99,-10.125],[202.784,-7.435],
  [223.221,-6.738],[228.192,-8.243],[232.224,-14.233],[233.457,-36.711],
  [234.428,-42.592],[236.688,-45.727],[239.619,-46.584],[243.791,-46.126],[247.17,-46.04],
];

export const sailPitch=12.036;
export const wharfPosts={w:.422,d:.429,h:7.812,angle:0};
export const wharfHeight=.073;
function pier(number:3|5,offset:number,x:number,z:number) {
  const first=quayShore[number===3?1:0],last=quayShore[number===3?2:1];
  const a=Math.atan2(last[1]-first[1],last[0]-first[0]);
  const angle=a+Math.PI;
  const origin=planPoint(localFace(...first,a),offset,0);
  const end=planPoint(localFace(...origin,angle),1,0);
  const supports=Array.from({length:20},(_,i)=>({
    ...wharfPosts,x:x+(i%5-2)*sailPitch,z:z+Math.floor(i/5)*sailPitch,
  }));
  return {key:'jiangnanExpoPier'+number,number,x,z,angle,origin,end,supports};
}

// The white sails each cover four by three square bays. The eastern
// complex has an open gallery between its two low auxiliary blocks.
// https://www.openstreetmap.org/node/699811779
// https://www.openstreetmap.org/node/699811616
export const pierThree=pier(3,180.823,2.754,21.614);
export const pierFive=pier(5,Math.hypot(500,125.2)-261.684,-.964,19.601);
export type ExpoPier=typeof pierThree;
export const galleryLeft=-25.563, galleryWidth=37.161, galleryDepth=67.673, galleryBack=75.717;
export const pierArcade=Array.from({length:10},(_,i)=>({
  x:galleryLeft+galleryWidth*i/9,z:galleryDepth,w:.539,d:.567,h:4.938,angle:0,
}));
export const pierHouses=[
  {x:-36.294,z:62.542,w:19.431,d:22.349,h:7.328,angle:0},
  {x:21.763,z:71.998,w:18.196,d:9.622,h:6.573,angle:0},
  {x:galleryLeft+galleryWidth/2,z:galleryBack-.152,w:galleryWidth+.496,d:.381,h:4.876,angle:0},
];
export const pierWestHall={x:-.736,z:66.229,w:50.165,d:15.614,h:6.963,angle:0};
export const pierVault={x:38.777,z:35.612,w:15.337,d:20.744,h:6.926,angle:0};
export const pierWorkshop={x:52.271,z:62.327,w:19.319,d:23.743,h:8.492,angle:0};
export const pierBuildings=[pierWestHall,pierVault,pierWorkshop];

function awning({x,z,w,d}:typeof pierWestHall,reach:number,trim:number,h:number) {
  const width=w-trim, back=z-d/2+.015, count=Math.round(width/4.06);
  const feet=Array.from({length:count+1},(_,i)=>({
    x:x+width*(i/count-.5),z:back-reach,w:.231,d:.231,h,angle:0,
  }));
  return {x,z:back-reach/2,w:width,d:reach,h,feet};
}
export const eastAwning=awning(pierHouses[0],2.581,0,4.839);
export const westAwning=awning(pierWestHall,2.091,1.313,4.877);

export const shadeCentres=[-14.941,5.391],shadeZ=-13.838;
export const loungeFeet=shadeCentres.flatMap(x=>[-1,0,1].flatMap(i=>
  [-1,1].map(s=>({x:x+i*8.376,z:shadeZ+s*3.086,w:.228,d:.23,h:4.911,angle:0}))));
export const loungeSeats=shadeCentres.flatMap(x=>[-1,1].map(s=>({
  x:x+4.148*s,z:shadeZ-1.324,w:4.331,d:.692,h:.634,angle:0,
})));
export const wharfLights=[
  [-429.11,-22.932],[-402.728,-21.449],[-382.631,-21.568],[-359.624,-21.773],
  [-334.816,-21.886],[-318.714,-21.29],[-229.732,-23.697],[-200.611,-38.493],
  [-171.727,-39.362],[-142.873,-39.226],[-118.218,-39.332],[-92.572,-32.181],
  [-62.723,-21.075],[-35.231,-21.014],[-8.199,-20.94],[19.734,-18.539],[58.918,-10.57],
  [79.901,-9.907],[110.692,-9.202],[143.642,-7.591],[212.625,-2.777],[229.16,-3.289],
].map(([x,z])=>({x,z,w:.312,d:.312,h:6.481,angle:0}));
export const terraceBenches=[[-226.234,-27.716],[-47.081,-21.608],[27.593,-25.667],
  [45.374,-21.996],[109.555,-17.027]].map(([x,z])=>({x,z,w:3.921,d:.688,h:.549,angle:0}));
export const bollardBases=Array.from({length:9},(_,i)=>({
  x:-218.731+i*12.362,z:-8.187,w:1.572,d:1.276,h:.782,angle:0,
}));
export const arcadeSeats=Array.from({length:5},(_,i)=>({
  x:galleryLeft+(2*i+.5)*galleryWidth/9,z:galleryDepth+3.968,w:2.657,d:.703,h:.54,angle:0,
}));

// Keep the handrails and the gradient down to the running lane on
// the original shoreline. These heights are relative to the city base.
export function paveQuay(t:ShanghaiTerrain,linked:boolean) {
  const coast=linked?[...quayShore,...dockShore.slice(1)]:quayShore;
  const edge=(d:number)=>coast.map((_,i)=>offsetPoint(coast,i,-d));
  const top=edge(walkWidth),toe=edge(walkWidth+walkSlope);
  t.addLowRails([{path:edge(.27),top:.717,bottom:-.534,width:.394}]);
  for(let i=1;i<coast.length;i++) {
    const a=coast[i-1],b=coast[i],dx=b[0]-a[0],dz=b[1]-a[1];
    const span=Math.hypot(dx,dz);
    const h=i<quayShore.length?walkTop:.194;
    t.addPaving([a,b,top[i],top[i-1]],()=>h-.65);
    t.addPaving([top[i-1],top[i],toe[i],toe[i-1]],(x,z)=>{
      const d=((x-a[0])*dz-(z-a[1])*dx)/span;
      return h-.65-(d-walkWidth)*(h-walkToe)/walkSlope;
    });
  }
}
export function paveWharf(t:ShanghaiTerrain,{origin,angle,x,z}:ExpoPier) {
  const f=localFace(...origin,angle);
  const l=2*sailPitch+.8685,end=z+sailPitch*3+.524;
  const p:Plan=[[x-l,z-.524],[x+l,z-.524],[x+l,end],[x-l,end]];
  t.addPaving(p.map(([x,z])=>planPoint(f,x,z)),()=>wharfHeight-.65);
}
