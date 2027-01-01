import { localFace, planPoint, type Plan, type Point } from './space-shanghai-block';

// Track the 232 m straight section of Jiangbin Road (way 232359138).
export const bundOrigin:Point=[-2910.38,6630.24];
export const bundAngle=Math.atan2(41.4,228.7);
export const bundFrame=localFace(...bundOrigin,bundAngle);
export const bundPoint=(u:number,v:number)=>planPoint(bundFrame,u,v);
export const jiangbinWay=822355186, officeA=350260808, officeB=350277174, financeA=350277175;
export const riHuiNorth=350277177, riHuiSouth=350277185;
export const jiangbinKey='jiangnanJiangbin99';
export const jiangbinPierFeet=[[-6.473,21.821],[3.821,22.806],[28.107,25.128],[36.387,25.925]]
  .map(([x,z])=>({x,z,w:.711,d:.711,h:4.79,angle:.0957}));

export const courtRoofKey='jiangnanBinfenCourts';
export const courtLinkKey='jiangnanBinfenGalleries';
// The ring columns straddle the two curved entries of way 350260799.
// Dimensions refer to the support circle, not the drip edge.
export const courts=[
  {x:-19.688,z:-70.68,r:21.693,n:16,angle:Math.PI/16,top:16.772,cloth:true},
  {x:1.838,z:-151.023,r:14.31,n:8,angle:0,top:16.137,cloth:false},
];
export type Court=typeof courts[number];
export function courtAt(c:Court,a:number,r=c.r):Point {
  return [c.x+r*Math.cos(a),c.z+r*Math.sin(a)];
}
export const courtPiers=courts.flatMap(c=>Array.from({length:c.n},(_,i)=>{
  const angle=c.angle+2*Math.PI*i/c.n;
  const [x,z]=courtAt(c,angle);
  return {x,z,w:.787,d:.787,h:c.top,angle};
}));

// Retail fronts turn around both courts. Keep the five footprints
// separate so the cross passages, including 350260799, stay open.
export const binfenWestKey='jiangnanBinfenWest',binfenEastKey='jiangnanBinfenEast';
export const binfenTerraceKey='jiangnanBinfenTerrace';
export const podiumHeight=14.965;
export const binfenWest:Plan=[
  [-84.012,-43.92],[-45.863,-50.254],[-39.893,-55.272],[-35.287,-50.628],
  [-28.525,-46.933],[-22.136,-45.536],[-14.907,-38.64],[-10.163,-25.462],
  [-47.815,-3.275],[-70.523,-3.216],
];
export const binfenCorner:Plan=[
  [-32.861,-92.104],[-25.151,-95.138],[-22.539,-111.277],[-16.968,-130.054],
  [-21.341,-133.841],[-50.728,-115.204],[-43.723,-102.016],
];
export const binfenEast:Plan=[
  [-7.103,-92.047],[-1.687,-87.807],[2.468,-81.832],[4.715,-75.287],
  [5.101,-68.003],[3.201,-61.347],[-0.528,-54.996],[6.718,-41.517],
  [23.461,-30.872],[40.171,-26.413],[25.918,-71.232],[14.334,-120.773],
  [3.717,-129.005],[0.473,-127.173],[-3.011,-110.148],
];
export const binfenDapu:Plan=[
  [19.721,-153.21],[46.956,-169.685],[74.296,-181.369],[92.447,-181.526],
  [98.407,-164.191],[72.071,-147.323],[24.118,-134.771],[14.05,-137.228],
  [18.21,-143.768],
];
export const binfenTerrace:Plan=[
  [73.577,-33.346],[82.48,-41.774],[138.467,-51.013],[148.172,-21.892],
  [156.667,12.146],[105.441,15.513],[77.663,11.69],[71.937,5.391],
  [79.814,-7.317],
];
export const binfenBuildings=[
  {key:binfenWestKey,wings:[binfenWest,binfenCorner]},
  {key:binfenEastKey,wings:[binfenEast,binfenDapu]},
  {key:binfenTerraceKey,wings:[binfenTerrace]},
];

// Entries in quarter bays, ascending across each court. A gallery
// reaches a single specified shop/tower facade at these bearings.
export const upperLinks=[
  [
    {start:15,end:23,face:binfenWest},{start:27,end:38,face:officeA},
    {start:41,end:43,face:binfenCorner},{start:52,end:69,face:binfenEast},
  ],[
    {start:0,end:4,face:binfenDapu},{start:7,end:8,face:binfenEast},
    {start:14,end:15,face:officeB},{start:24,end:26,face:financeA},
  ],
];
