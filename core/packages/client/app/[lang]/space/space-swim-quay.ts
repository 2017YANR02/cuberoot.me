import { quayLightWidth, quayStoneWidth, shanghaiQuaySegments } from './space-shanghai-streets';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

type Direction={x:number;z:number};
export const stoneHalf=quayStoneWidth/2;
export const quayHalf=Math.max(quayStoneWidth,quayLightWidth)/2;
export const shoulderRadius=.24;
// The visible shoulders sit behind the eyes, not on the camera centre.
// Include the sleeve and elbow during a turn, retaining the existing frontal stop.
const shoulderBack=.225,shoulderSide=.193,shoulderPad=.14;
export const shoulderSweep=shoulderPad+Math.hypot(shoulderBack,shoulderSide);

// The central wall straddles the mapped shoreline. Keep the real openings
// and leave the two replacement promenades to their own authored geometry.
export type Quay={x:number;z:number;ux:number;uz:number;length:number;top:number};
const banks=new WeakMap<ShanghaiTerrain,Quay[]>();
export function swimQuays(terrain:ShanghaiTerrain) {
  const saved=banks.get(terrain);
  if (saved) return saved;
  const walls=shanghaiQuaySegments(terrain.polygons,new Set(['bundShiliupu','bundPromenade'])).map(
    ({a,b,length,top})=>({x:a[0],z:a[1],ux:(b[0]-a[0])/length,uz:(b[1]-a[1])/length,length,top}));
  banks.set(terrain,walls);
  return walls;
}

export function shoulderClearance(nx:number,nz:number,facing:Direction) {
  const back=nx*facing.x+nz*facing.z;
  const side=Math.abs(nx*facing.z-nz*facing.x);
  return Math.max(shoulderRadius,shoulderPad+shoulderBack*back+shoulderSide*side);
}

// Displacement from the nearest point of a finite quay box. Use the
// same sleeve radius for a predicted entry and for swimming past its tip.
export function quayEdge(q:Quay,end:number,outside:number,radius:number,facing?:Direction) {
  const distance=Math.hypot(end,outside);
  if (!distance || distance>=(facing ? shoulderSweep : radius)) return;
  const nx=(end*q.ux+outside*q.uz)/distance,nz=(end*q.uz-outside*q.ux)/distance;
  const pad=facing ? shoulderClearance(nx,nz,facing) : radius;
  if (distance<pad) return {nx,nz,depth:pad-distance};
}

// northQuays rail 96, including its graded approach. Match the
// surveyed centreline, never the colour or ordering of nearby props.
const railLine=[[-696.238,1226.993,1.66],[-712.7,1242.9,1.66],[-729.1,1271.9,.55],
  [-760.9,1343.9,.55],[-769.1,1341.8,.55],[-786.3,1387.7,.55],[-790.6,1386.8,.55],
  [-795.7,1407,.55],[-799.5,1431.1,.55],[-795.1,1432.3,.55],[-797.4,1453.1,.55],[-799,1489.9,.55],
  // The concrete ends before the last two spans of fuduPark rail 17.
  // The optional fourth coordinate is the lower, landward ground of this
  // approach to the endpoint. Keep the actual lawn below the ironwork.
  [-796.4,1532,.55],[-786.9,1579.9,.55],[-789,1583.9,.55],[-784.1,1605.7,.55],[-771.2,1634.1,.55],
  [-748.7,1624.4,.55,-.75],[-737.1,1649.3,.55,-.75]];
// Keep the fast path in sync when a new surveyed span crosses an old limit.
const railX=railLine.map(p=>p[0]),railZ=railLine.map(p=>p[1]);
const minX=Math.min(...railX),maxX=Math.max(...railX),minZ=Math.min(...railZ),maxZ=Math.max(...railZ);
const surveyed=railLine.slice(1).map(([a,b,h,lower],i)=>{
  const [x,z,base]=railLine[i],length=Math.hypot(a-x,b-z);
  return {x,z,ux:(a-x)/length,uz:(b-z)/length,length,base,lower,grade:(h-base)/length};
});
const railBanks=new WeakMap<ShanghaiTerrain,typeof surveyed>();
// Full stride while looking down, with room for the post base.
export const railRoom=.86;

export function northRail(t:ShanghaiTerrain,x:number,y:number,z:number,radius=railRoom) {
  if (t.passThrough || x<minX-radius || x>maxX+radius || z<minZ-radius || z>maxZ+radius || y<-.75 || y>1.985) return;
  let walls=railBanks.get(t);
  if (!walls) {
    // The uppermost mapped wall starts 24 mm inside the first post.
    const quays=swimQuays(t);
    walls=surveyed.filter(w=>quays.some(q=>Math.hypot(w.x-q.x,w.z-q.z)<.026 &&
      Math.hypot(w.x+w.length*w.ux-q.x-q.length*q.ux,w.z+w.length*w.uz-q.z-q.length*q.uz)<.002));
    railBanks.set(t,walls);
  }
  let nearest;
  for (const q of walls) {
    const dx=x-q.x,dz=z-q.z,u=dx*q.ux+dz*q.uz;
    const side=dx*q.uz-dz*q.ux,end=u-Math.max(0,Math.min(u,q.length));
    const base=q.base+(u-end)*q.grade;
    const below=y<base-.325;
    if (y>base+.325 || (below && (q.lower===undefined || y<q.lower))) continue;
    const d=Math.hypot(side,end);
    if (d>=radius-1e-7 || (nearest && d>=nearest.d)) continue;
    const nx=end ? (side*q.uz+end*q.ux)/d : q.uz;
    const nz=end ? (end*q.uz-side*q.ux)/d : -q.ux;
    nearest={d,nx,nz,u,q,below,cap:base+1.10-.032+.069/2};
  }
  return nearest;
}

// Only repair a preset or a pre-guard saved position. The walking solver
// removes incoming normal motion without moving a stationary character.
export function railStand(t:ShanghaiTerrain,p:[number,number,number]) {
  let [x,y,z]=p;
  for (let i=0;i<6;i++) {
    const r=northRail(t,x,y,z);
    if (!r) break;
    x+=r.nx*(railRoom-r.d); z+=r.nz*(railRoom-r.d);
    const h=t.footLevel(x,z,y);
    if (h===null || Math.abs(y-h)>.325) return p;
    y=h;
  }
  return [x,y,z] as [number,number,number];
}

// Intent is tested against the actual normal. A glancing approach keeps
// its tangent, including at a bend. Verify a clear arc to open water.
export function railFlight(t:ShanghaiTerrain,p:[number,number,number],v:Direction,water:number) {
  const [x,y,z]=p,r=northRail(t,x,y,z,1.68);
  // At lawn level this is a high retaining wall. A swimmer can use the
  // stone lip from outside, but a standing jump cannot clear the full wall.
  if (!r || r.below || r.d<railRoom-.001) return;
  const speed=Math.hypot(v.x,v.z),ux=v.x/speed,uz=v.z/speed;
  const vn=-ux*r.q.uz+uz*r.q.ux,run=r.d/vn;
  if (!(speed>=.4 && vn>=.8 && run<=1.68)) return;
  const u=r.u+run*(ux*r.q.ux+uz*r.q.uz);
  if (u<railRoom || u>r.q.length-railRoom) return;
  // A fully tucked shoe is 43 cm above the standing reference. The
  // projected heel and beam can overlap 46.5 cm before or after the apex.
  const cap=r.q.base+u*r.q.grade+1.10-.032+.069/2;
  const rise=(cap-y-.40+Math.abs(r.q.grade)*.75)/(1-(.465/r.d)**2);
  const travel=run*(1+Math.sqrt(1+(y-water)/rise));
  const n=Math.ceil(travel/.09);
  for (let i=1;i<=n;i++) {
    const a=i*travel/n,px=x+ux*a,pz=z+uz*a;
    const near=northRail(t,px,y,pz,railRoom);
    if (near && near.q!==r.q) return;
    const column=t.jumpColumn(px,pz,y);
    if (!column || (a>run+.08 ? !column.water : column.floor>y+.015+Math.abs(r.q.grade)*run)) return;
  }
  if (northRail(t,x+ux*travel,y,z+uz*travel,railRoom)) return;
  return {ux,uz,rise,run};
}
