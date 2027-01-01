import type { Plan, Point } from './space-shanghai-block';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import type { Vec3 } from './space-state';

// A skew quadrilateral is not necessarily planar. Use the actual two
// triangles for both the mesh and wheel / foot contacts at the seam.
export type StreetGrade = [Vec3,Vec3,Vec3];
export type GradeCorner = [point: Point, height: number];
// The two independent point-in-polygon tests at a shared edge can
// round in opposite directions. Give constant-height seams a narrow
// contact strip without introducing a second rendered surface.
export function levelJoint(line:Plan):Plan {
  const side=(d:number)=>line.map((_,i)=>offsetPoint(line,i,d));
  return [...side(-.01),...side(.01).reverse()];
}
type Tangent = {slope:number;scale:number};
// A road segment ends perpendicular to its own heading. Cover only the
// triangular gap outside a bend, just below the original two road caps.
export function roadJoint([x,y,z]:Vec3,before:Tangent,after:Tangent,half:number):StreetGrade|undefined {
  const turn=before.slope-after.slope;
  if(Math.abs(turn)<.00001)return;
  const d=Math.sign(turn)*half;
  const edge=({slope,scale}:Tangent):Vec3=>[x+d/scale,y-.002,z-d*slope/scale];
  const a=edge(before),b=edge(after);
  return d<0?[[x,y-.002,z],a,b]:[[x,y-.002,z],b,a];
}
const xyz = ([[x,z],y]: GradeCorner): Vec3 => [x,y,z];
export function grades(...corners: GradeCorner[]): StreetGrade[] {
  const a = xyz(corners[0]), result: StreetGrade[] = [];
  for (let i = 2; i < corners.length; i++) {
    const b = xyz(corners[i-1]), c = xyz(corners[i]);
    const up = (b[2]-a[2])*(c[0]-a[0]) - (b[0]-a[0])*(c[2]-a[2]);
    result.push(up > 0 ? [a,b,c] : [a,c,b]);
  }
  return result;
}

// Join two north-to-south boundaries without inserting extra samples on
// either side. A long straight parcel can meet many short kerb segments.
export function stitchGrades(rim:GradeCorner[],inner:GradeCorner[]) {
  const faces:StreetGrade[]=[];
  for(let i=0,j=0;i+1<rim.length||j+1<inner.length;){
    const next=j+1===inner.length||(i+1<rim.length&&rim[i+1][0][1]<inner[j+1][0][1]);
    faces.push(...grades(rim[i],inner[j],next?rim[++i]:inner[++j]));
  }
  return faces;
}

// The top of a dropped kerb can meet its sole at either endpoint.
// Emit only the visible triangles. Sidewalls never become walking planes.
export function kerb(sides: StreetGrade[], base: number, start: GradeCorner, end: GradeCorner, reverse = false) {
  const first = xyz(reverse ? end : start), last = xyz(reverse ? start : end);
  const a: Vec3 = [first[0],base,first[2]], b: Vec3 = [last[0],base,last[2]];
  if (first[1] > base) sides.push([first,a,b]);
  if (last[1] > base) sides.push([first,b,last]);
}

export function registerGrade(terrain: Pick<ShanghaiTerrain,'addPaving'>, [a,b,c]: StreetGrade) {
  const x = b[0]-a[0], z = b[2]-a[2], u = c[0]-a[0], v = c[2]-a[2];
  const det = x*v-u*z;
  const dx = ((b[1]-a[1])*v-(c[1]-a[1])*z)/det;
  const dz = ((c[1]-a[1])*x-(b[1]-a[1])*u)/det;
  terrain.addPaving([[a[0],a[2]],[b[0],b[2]],[c[0],c[2]]],
    (px,pz) => a[1] + (px-a[0])*dx + (pz-a[2])*dz);
}

// Planting and street furniture are positioned once when their plot
// is built. Interpolate directly on the displayed triangle so inclined
// lawns never lift a tree stake above its footing.
export function streetFooting(faces:readonly {face:StreetGrade}[],[x,z]:Point) {
  for(const {face:[a,b,c]} of faces){
    const ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2],det=ux*vz-uz*vx;
    if(Math.abs(det)<1e-10)continue;
    const s=((x-a[0])*vz-(z-a[2])*vx)/det;
    if(s< -1e-8||s>1+1e-8)continue;
    const t=((z-a[2])*ux-(x-a[0])*uz)/det;
    if(t>= -1e-8&&s+t<=1+1e-8)return a[1]+s*(b[1]-a[1])+t*(c[1]-a[1]);
  }
  throw new Error('Missing street furniture footing at '+x+', '+z);
}

// A pump track may contain thousands of small sloping triangles within
// a single city tile. Keep the wheel query local to the relevant facets.
// Preserve the same diagonal, even on a banked corner or a ramp crest.
export function registerGradedMesh(terrain: Pick<ShanghaiTerrain,'addPaving'>,faces:StreetGrade[],cell=2) {
  if(!faces.length)return;
  type Facet={x:number;y:number;z:number;sx:number;sz:number;tx:number;tz:number;sy:number;ty:number};
  const bins=new Map<number,Facet[]>(),key=(i:number,j:number)=>i*65536+j;
  const index=(v:number)=>Math.floor(v/cell);
  let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
  for(const [[x,y,z],b,c] of faces){
    const bx=b[0]-x,bz=b[2]-z,cx=c[0]-x,cz=c[2]-z;
    const det=bx*cz-cx*bz;
    if(!Number.isFinite(det)||Math.abs(det)<1e-10)throw new Error('Invalid street grade at '+x+', '+z);
    const facet={x,y,z,sx:cz/det,sz:-cx/det,tx:-bz/det,tz:bx/det,sy:b[1]-y,ty:c[1]-y};
    const x0=Math.min(x,b[0],c[0])-.001,x1=Math.max(x,b[0],c[0])+.001;
    const z0=Math.min(z,b[2],c[2])-.001,z1=Math.max(z,b[2],c[2])+.001;
    west=Math.min(west,x0);east=Math.max(east,x1);north=Math.min(north,z0);south=Math.max(south,z1);
    for(let i=index(x0);i<=index(x1);i++)for(let j=index(z0);j<=index(z1);j++){
      const id=key(i,j),bin=bins.get(id);
      if(bin)bin.push(facet);
      else bins.set(id,[facet]);
    }
  }
  terrain.addPaving([[west,north],[east,north],[east,south],[west,south]],(x,z)=>{
    const bin=bins.get(key(index(x),index(z)));
    if(!bin)return -Infinity;
    let y=-Infinity;
    for(const t of bin){
      const u=x-t.x,v=z-t.z,s=u*t.sx+v*t.sz;
      if(s< -1e-8||s>1+1e-8)continue;
      const r=u*t.tx+v*t.tz;
      if(r>= -1e-8&&r+s<=1+1e-8)y=Math.max(y,t.y+t.sy*s+t.ty*r);
    }
    return y;
  });
}
