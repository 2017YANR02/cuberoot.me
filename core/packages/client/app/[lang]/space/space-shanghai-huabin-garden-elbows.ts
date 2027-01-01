import type { Plan, Point } from './space-shanghai-block';
import { drives, gateLevel, lane, lawn, width } from './space-shanghai-huabin-garden-paths';
import { offsetPoint } from './space-shanghai-plan-path';
import type { Vec3 } from './space-state';
import { clamp } from './space-xuhui-survey';

// A surveyed edge and the normal pointing away from its carriageway.
type Axis=number|{path:Plan;span:number};
function edge(road:Axis,i:number,side:number) {
  const {path,span}=typeof road==='number'?{path:drives[road],span:width(road)}:road;
  const [x,z]=offsetPoint(path,i,side*span/2);
  const dx=path[i+1][0]-path[i][0],dz=path[i+1][1]-path[i][1];
  const s=side/Math.hypot(dx,dz);
  return {x,z,u:-dz*s,v:dx*s};
}
type Edge=ReturnType<typeof edge>;

// Intersect two lines offset by the radius. All three curves (asphalt,
// kerb and verge) then meet their straight edges on the same tangent.
function corner(a:Edge,b:Edge,r:number) {
  const k=a.u*b.v-a.v*b.u;
  const d=(b.x-a.x)*b.u+(b.z-a.z)*b.v+r;
  const x=a.x+(r*b.v-a.v*d)/k, z=a.z+(a.u*d-r*b.u)/k;
  const angle=Math.atan2(k,a.u*b.u+a.v*b.v),start=Math.atan2(a.v,a.u);
  return (t:number,inset:number):Point=>[
    x-(r-inset)*Math.cos(start+t*angle),z-(r-inset)*Math.sin(start+t*angle),
  ];
}

// Short tangent returns on the level drives by the entrance, the low
// hall and the island. Keep the inside arc on the grass side of the
// asphalt. At the acute western split only a short return fits between
// the first two bends of the loop.
type Kerb=[road:Axis,segment:number,side:-1|1];
export function levelCorner(first:Kerb,second:Kerb,r:number) {
  const a=edge(...first),b=edge(...second),at=corner(a,b,r);
  const arc=(d:number)=>Array.from({length:11},(_,i)=>at(i/10,d));
  const inner=arc(0);
  return {road:[corner(a,b,0)(0,0),...inner],curb:[...inner,...arc(.27).reverse()]};
}
export const courtTurns=[
  levelCorner([0,1,-1],[1,0,-1],2.44),
  levelCorner([3,6,1],[9,0,-1],2.54),
  levelCorner([3,6,1],[9,0,1],2.37),
  levelCorner([3,5,-1],[10,0,-1],1.94),
  levelCorner([3,6,-1],[10,0,1],2.02),
  levelCorner([3,8,-1],[8,0,-1],2.44),
  levelCorner([3,9,-1],[14,0,1],.94),
  levelCorner([3,10,-1],[14,21,1],.98),
  levelCorner([3,11,-1],[14,22,-1],1.47),
  levelCorner([8,0,1],[14,2,-1],.644),
];
export const cornerLevel=lane-.003,cornerKerb=lane-.016;

// The first eastward lane meets the gate ramp halfway down. Split its
// verge at the junction so neither the grass nor the kerb crosses the
// road. The same triangles carry the walking surface and the rendering.
type Face={key:'grass'|'curb'|'asphalt';points:[Vec3,Vec3,Vec3]};
type Section=[Vec3,Vec3,Vec3];
export const gateShoulders: Face[]=[];
function face(key:Face['key'],a:Vec3,b:Vec3,c:Vec3) {
  const det=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
  gateShoulders.push({key,points:det<0 ? [a,b,c] : [a,c,b]});
}
function panel(key:Face['key'],a:Vec3,b:Vec3,c:Vec3,d:Vec3) {
  face(key,a,b,c);
  face(key,a,c,d);
}
function verge(at:(d:number)=>Point,y:number):Section {
  const pt=(d:number,h:number):Vec3=>{
    const [x,z]=at(d);
    return [x,h,z];
  };
  return [pt(0,y),pt(.27,y-.018),pt(1.28,lawn+.005)];
}
const step=([x,y,z]:Vec3):Vec3=>[x,y-.018,z];
function shoulder(a:Section,b:Section) {
  panel('curb',step(a[0]),a[1],b[1],step(b[0]));
  panel('grass',a[1],a[2],b[2],b[1]);
}
function gateSection(i:number,s:number) {
  return verge(d=>offsetPoint(drives[0],i,s*(width(0)/2+d)),i ? lane : gateLevel);
}

function easternBranch(side:number) {
  const g=edge(0,0,1),b=edge(2,0,side);
  const arc=corner(g,b,2.14);
  const [x,z]=offsetPoint(drives[0],1,width(0)/2);
  const dx=x-g.x,dz=z-g.z;
  // Meet the level pavement before the first change of direction.
  const end=(d:number):Point=>[b.x+side*b.v*8.04+b.u*d,b.z-side*b.u*8.04+b.v*d];
  const [a,c]=end(0);
  const run=(a-g.x)*g.u+(c-g.z)*g.v;
  const rows=Array.from({length:11},(_,i)=>{
    const [u,v]=arc(i/10,0);
    const t=((u-g.x)*dx+(v-g.z)*dz)/(dx*dx+dz*dz);
    const f=clamp(((u-g.x)*g.u+(v-g.z)*g.v)/run);
    return verge(d=>arc(i/10,d),lane+(gateLevel-lane)*(1-t)*(1-f));
  });
  const last=verge(end,lane);
  rows.push(last);
  const [u,y,v]=last[2];
  face('grass',last[1],last[2],[u+side*b.v-b.u*1.01,y,v-side*b.u-b.v*1.01]);
  for(let i=1;i<rows.length;i++) shoulder(rows[i-1],rows[i]);
  return rows;
}
const north=easternBranch(-1),south=easternBranch(1);
shoulder(gateSection(0,-1),gateSection(1,-1));
shoulder(gateSection(0,1),south[0]);
shoulder(north[0],gateSection(1,1));
for(let i=1;i<north.length;i++)
  panel('asphalt',north[i-1][0],south[i-1][0],south[i][0],north[i][0]);
