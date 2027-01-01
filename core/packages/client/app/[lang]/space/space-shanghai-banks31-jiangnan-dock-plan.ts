import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Local x spans the beam of Yuanwang. The north-south courts and the
// two remaining docks are all surveyed in this same shipyard frame.
export const dockOrigin: Point = [-1382.4, 6271.6];
export const dockAngle = -.17378926424;
export const yuanwangKey = 'jiangnanYuanwang';
export const dockGroundKey = 'jiangnanDockGardens';

// Three narrow pitched roofs on the quay between the two dry docks.
// https://mt1.google.com/vt/lyrs=s&x=439068&y=214283&z=19
export const lobbyKey='jiangnanDockLobby';
export const lobbyTents=[
  {x:-29.9,z:13.191,w:9.638,d:19.83,h:4.694,angle:0},
  {x:-29.33,z:40.48,w:9.69,d:15.141,h:4.751,angle:0},
  {x:-28.85,z:67.51,w:9.72,d:14.161,h:4.617,angle:0},
];
export const lobbyBoard={x:-31.995,z:-2.031,w:3.834,d:.596,h:1.472,angle:0};
export const lobbyLantern={x:-24.753,z:-1.863,w:.419,d:.397,h:4.307,angle:0};
export const lobbyBoxes=[-1,1].flatMap(s=>[
  {x:lobbyTents[0].x+s*3.188,z:1.255,w:2.487,d:.754,h:.93,angle:0},
  {x:lobbyTents[0].x+s*2.482,z:.353,w:.974,d:.727,h:2.982,angle:0},
]).concat({x:-26.314,z:-2.121,w:2.487,d:.754,h:.93,angle:0});
export const lobbyHouse={x:-35.607,z:41.859,w:2.814,d:5.778,h:3.692,angle:0};

// No 3 has its own survey axis, skewed slightly away from No 2. Keep
// the two end ramps, their returns and the tray in that exact frame.
export const museumKey = 'jiangnanDockMuseum', museumWay = 1459898017;
export const museumBed = {
  x: .19, z: 37.3, w: 24.4, d: 81.83, top: .3625, wall: 12.04,
  entry: 3.13, ramp: 4.124, floor: .014,
};
export const museumWalks = [
  { z: 19.28, h: 7.64, heading: -1 },
  { z: 58.72, h: 8.16, heading: 1 },
];
// Seen from the river, the twin circular guards are at the near end.
// Both boarding bridges face east towards Yuanwang 1. The apparent
// pointed end of the mapped footprint is the inland bow, not the stern.
// https://www.21boya.cn/main/dianping/images/upload/15911684301233.jpg
export const boarding={inner:-5.36,outer:-7.2,run:5.99};
export function museumFrame(points:Plan):[Point,Point] {
  const stern=points.reduce((a,b)=>a[1]>b[1]?a:b);
  const bow=points.reduce((a,b)=>a[1]<b[1]?a:b);
  const dx=bow[0]-stern[0], dz=bow[1]-stern[1];
  // The hull centreline is a little east of the line between the tips.
  const r=-2*museumBed.x/Math.hypot(dx,dz);
  const shift=([x,z]:Point):Point=>[x+dz*r,z-dx*r];
  return [shift(stern),shift(bow)];
}
export function museumAxis(polygons: ShanghaiPolygon[]) {
  const points = polygons.find(p => p.id === 'way/' + museumWay)?.points;
  if (!points || points.length < 4) return;
  const [origin,[u,v]] = museumFrame(points);
  return { origin, angle: Math.atan2(v-origin[1], u-origin[0]) - Math.PI/2 };
}
export const museumWalls = [-1,1].flatMap(s => {
  const {x,z,d,entry,wall} = museumBed;
  return [
    { x:x+s*wall, z, w:.778, d, h:1.26, angle:0 },
    ...[-1,1].map(t => ({
      x:x+s*(wall+entry)/2, z:z+t*(d/2-.188), w:wall-entry, d:.376, h:.735, angle:0,
    })),
  ];
});
export function paveMuseum(terrain: ShanghaiTerrain) {
  const axis = museumAxis(terrain.polygons);
  if (!axis) return;
  const { origin:[ox,oz],angle } = axis;
  const c=Math.cos(angle), s=Math.sin(angle);
  const {x,z,w,d,top,entry,ramp,floor}=museumBed;
  function at(u:number,v:number): Point {
    return [ox+c*u-s*v,oz+s*u+c*v];
  }
  const a=z-d/2,b=z+d/2;
  terrain.addPaving([at(x-w/2,a),at(x+w/2,a),at(x+w/2,b),at(x-w/2,b)],()=>top-.65);
  for(const t of [-1,1]) {
    const k=z+t*d/2, n=k+t*ramp, start=k-.018*t;
    terrain.addPaving([at(x-entry,start),at(x+entry,start),at(x+entry,n),at(x-entry,n)],(u,v)=>{
      const gap=Math.max(0,((v-oz)*c-(u-ox)*s-k)*t);
      return top-.65+(floor-top)*gap/ramp;
    });
  }
}

// Full-length side walls have no crossing roads. Leave both ends of
// the haulage track open to walking, aligned with the exhibition ramps.
export const dockLips=[-1,1].map(s=>{
  const x=-54.9+s*16.65;
  const path:Plan=[[x,11.53],[x+2.15,167.64]];
  const [a,b]=path;
  return {s,path,wall:{x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,w:1.107,
    d:Math.hypot(b[0]-a[0],b[1]-a[1]),h:1.478,angle:Math.atan2(a[0]-b[0],b[1]-a[1])}};
});
export const quayWalls=[-1,1].map(s=>({x:s*15.93,z:95.63,w:.67,h:1.105,d:189.44,angle:0}));
export const quayEnd={x:0,z:1.109,w:32.373,h:1.337,d:.382,angle:0};

// Four service roofs west of No 3. Retain the open space between the
// pairs. The 2020 height raster overshoots the two eastern roofs.
// https://www.openstreetmap.org/node/9551554976
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214283/439067
export const annexKey='jiangnanDockServices';
export const annexes=[
  {x:-110.973,z:49.168,w:13.787,d:18.534,h:8.567,angle:.021,role:'front'},
  {x:-110.847,z:65.513,w:13.581,d:10.779,h:4.634,angle:.021,role:'wc'},
  {x:-138.562,z:37.483,w:14.149,d:16.32,h:8.955,angle:.038,role:'north'},
  {x:-139.738,z:62.68,w:13.685,d:14.276,h:8.593,angle:.038,role:'south'},
] as const;
export const waterPedestal={x:-101.862,z:49.901,w:.614,d:1.182,h:1.066,angle:0};

export const padelKey = 'jiangnanDockCourts';
export const padelGround: Plan = [[29.52,30.77],[29.44,125.54],[47.73,125.56],[47.81,30.78]];
export const padelAxis = 38.61;
export const padelNets = [42.547,66.289,90.031,113.773];
export const padelSide = 5.057, padelEnd = 10.057, padelEntry = 1.884;

export const padelFences = padelNets.flatMap(z=>{
  const pieces=[{x:padelAxis,z,w:2*padelSide,d:.106,h:.923,angle:0}];
  for(const s of [-1,1]) {
    pieces.push({x:padelAxis,z:z+s*padelEnd,w:2*padelSide,d:.117,h:4.011,angle:0});
    for(const v of [-1,1])pieces.push({
      x:padelAxis+v*padelSide,z:z+s*(padelEntry+padelEnd)/2,
      w:.116,d:padelEnd-padelEntry,h:3.063,angle:0,
    });
  }
  return pieces;
});

// The OSM roof has its own frame. Its long eastern edge runs from
// points 0 to 1, with its midpoint at (0,0). The former dock wall now
// carries two storeys of sports rooms and a curved shopfront.
export const dockRoofKey='jiangnanDockStage';
export const dockRoofWay=441878356;
export const mastX=-18.87, mastZ=11.19, mastBase=1.04;
export const shoe={x:-.529,w:2.91,d:2.06};
export const arcadeSpan=36, arcadeBays=32;
export const arcadeRear=-27.462;
export const arcadeWall:Plan=Array.from({length:arcadeBays+1},(_,i)=>{
  const t=2*i/arcadeBays-1;
  return [-55.86+25*t*t,t*arcadeSpan];
});
export const dockArcade:Plan=[...arcadeWall,[arcadeRear,arcadeSpan],[arcadeRear,-arcadeSpan]];
export const arcadeCrown=10.951;
