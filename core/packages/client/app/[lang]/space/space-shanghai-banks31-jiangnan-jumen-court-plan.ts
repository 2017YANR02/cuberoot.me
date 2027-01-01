import { localFace } from './space-shanghai-block';
import type { ParkedCar } from './space-shanghai-banks31-jiangnan-vehicles';
import { palace } from './space-shanghai-banks31-jiangnan-jumen-plan';

export const courtKey='jiangnanJumenCourt',parkingKey='jiangnanJumenParking';

// The three private parking areas along the former Expo grounds.
// https://www.openstreetmap.org/way/981106907
// https://www.openstreetmap.org/way/981106906
// https://www.openstreetmap.org/way/442024451
export const parkingRows=[
  [-239.811,-123.762,10,1,[0,1,5,6,8]],
  [-239.814,-111.819,10,-1,[2,3,4,6,9]],
  [-239.816,-106.481,10,1,[0,1,5,6]],
  [-239.692,-94.115,10,-1,[3,8]],
  [-179.693,-124.675,28,1,[1,5,8,11,12,14,22,25]],
  [-179.693,-111.764,28,-1,[3,5,6,9,12,14,17,23,25]],
  [-179.693,-106.323,28,1,[0,1,5,13,20,27]],
  [-177.413,-95.747,27,-1,[1,5,8,20]],
  [-138.247,-81.227,11,1,[3,5]],
] as const;
export const easternRows=[
  [66.241,-109.323,17,-1,[0,1,5,8,15]],
  [77.913,-109.328,17,1,[1,2,5,7]],
  [83.421,-109.336,17,-1,[0,2,6,9]],
  [95.664,-113.217,16,1,[2,4,5,8]],
  [101.091,-113.221,16,-1,[0,1,11]],
] as const;
export const bayPitch=2.649,parkingAxis=localFace(0,0,Math.PI/2);
function parked(x:number,z:number,face:number,i:number):ParkedCar {
  const h=[1.513,1.773,1.454,1.58,1.477][i%5];
  const d=[4.621,4.834,4.781,4.674][i%4];
  return {x,z,d,w:1.844,h,face:i%7===3?-face:face};
}
export const northCars=parkingRows.flatMap(([u,v,,s,bays])=>bays.map(i=>parked(v,-u-i*bayPitch,s,i)));
export const eastCars=easternRows.flatMap(([u,v,,s,bays])=>bays.map(i=>parked(u,v+i*bayPitch,s,i)));
export const parkingFeet=[
  ...northCars.map(p=>({...p,x:-p.z,z:p.x,angle:0})),
  ...eastCars.map(p=>({...p,w:p.d,d:p.w,angle:0})),
];

// Matched planters either side of the wedding aisle. Keep the centre
// clear in front of the four separate portico shafts.
export const tubs=[-1,1].flatMap(s=>[0,1,2,3].map(i=>({
  x:palace.l-9.863-1.941*i,z:palace.z+s*(3.991+.282*i),w:1.144,d:1.159,h:1.684,angle:0,
})));
export const roseArbor=[-87.341,-82.573].flatMap(x=>[-100.127,-96.323,-92.519].map(z=>({
  x,z,w:.173,d:.173,h:3.288,angle:0,
})));
export const aisleRopes=[-1,1].map(s=>({
  x:palace.l-11.297,z:palace.z+s*1.978,w:4.82,d:.262,h:1.084,angle:0,
}));
export const vases=[-1,1].flatMap(s=>[-1,1].map(t=>({
  x:-312.363+s*4.657,z:-116.522+t*15.311,w:1.064,d:1.138,h:1.844,angle:0,
})));
export const southLamps=[-79.817,-69.884,-59.879,-49.931,-39.906,-29.962,-20.003,-10.083,-.103,9.938,19.927,29.954].map(x=>({
  x,z:-43.867,w:.268,d:.287,h:3.747,angle:0,
}));
export const posts=[[-357.496,-131.853,-326.714,-132.339],[-299.937,-132.664,-272.798,-133.146],
  [-356.731,-100.393,-328.963,-100.329],[-301.644,-99.811,-275.343,-99.199],
  [-73.321,-47.266,-38.55,-47.341],[-31.113,-47.244,-16.316,-47.296],
  [-9.486,-47.291,30.481,-47.367]].map(([x,z,u,v])=>({
    x:(x+u)/2,z:(z+v)/2,w:Math.hypot(u-x,v-z),d:.438,h:1.876,angle:Math.atan2(v-z,u-x),
  }));
export const westGate=[[-258.941,-128.789],[-256.938,-126.009],[-203.911,-117.139]].map(([x,z])=>({
  x,z,w:1.185,d:1.162,h:1.517,angle:0,
}));
export const courtFeet=[...tubs,...vases,...southLamps,...posts,...westGate,...roseArbor,...aisleRopes];
