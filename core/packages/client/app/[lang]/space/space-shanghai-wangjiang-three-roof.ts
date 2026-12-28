import type { Material } from 'three';
import type { Vec3 } from './space-state';
import { drop, lerp, mix, type Station } from './space-shanghai-wangjiang-three-kit';

// Measured against the studio's 1:100 roof plan and two sections. The two
// rear eaves end at different heights. Their joint closes at the skylight.
const nw:Vec3=[-8.4,5.548,-5.7], ne:Vec3=[8.4,4.485,-5.7];
const sw:Vec3=[-8.4,3.245,5.49], se:Vec3=[8.4,4.128,5.7];
const west:Vec3=[-.125,2.767,5.49], east:Vec3=[-.125,3.328,5.7];
const left:Vec3=[-3.65,4.421,-2.633], right:Vec3=[2.45,4.104,-2.633];
const point:Vec3=[-.015,3.565,-.277];
const thickness=.189, glulam=.255;

type Triangle=[Vec3,Vec3,Vec3];
function sample(a:Vec3,b:Vec3,c:Vec3,x:number,z:number) {
  const dx=b[0]-a[0], dz=b[2]-a[2], ex=c[0]-a[0], ez=c[2]-a[2];
  const area=dx*ez-dz*ex;
  const u=((x-a[0])*ez-(z-a[2])*ex)/area;
  const v=((z-a[2])*dx-(x-a[0])*dz)/area;
  if (u>=-1e-6 && v>=-1e-6 && u+v<=1.000001)
    return a[1]+(b[1]-a[1])*u+(c[1]-a[1])*v;
}

// Walls are trimmed against the very same triangle strips as the roof.
// This keeps the sloped transoms tight, including the glazing below the
// light well where the visible construction depth increases.
export function canopy(k:Station) {
  const {m,patch,beam,disc}=k;
  const panels:Triangle[]=[];
  function face(a:Vec3,b:Vec3,c:Vec3,lining:Material) {
    if ((b[0]-a[0])*(c[2]-a[2])>(b[2]-a[2])*(c[0]-a[0])) [b,c]=[c,b];
    panels.push([a,b,c]);
    patch(m.copper,a,b,c);
    patch(lining,drop(a,thickness),drop(c,thickness),drop(b,thickness));
  }
  function top(x:number,z:number) {
    for (const f of panels) {
      const h=sample(...f,x,z);
      if(h!==undefined) return h;
    }
    const sky=sample(left,right,point,x,z);
    if(sky!==undefined) return sky;
    throw new Error('Outside the river pavilion roof '+x+', '+z);
  }
  function fan(a:Vec3,b:Vec3,c:Vec3,d:Vec3,n:number,lights:boolean) {
    const rib=(i:number)=>[mix(a,b,i/n),mix(c,d,i/n)] as const;
    for(let i=0;i<n;i++){
      const [p,r]=rib(i), [q,s]=rib(i+1);
      const lining=i%7===3?m.shade:m.board;
      face(p,q,r,lining);
      face(q,s,r,lining);
      // Twin 38 x 255 Douglas fir laminations under the 184 mm roof build-up.
      const [outside,inside]=rib(i+.5);
      const start=drop(mix(outside,inside,.013),thickness-.008);
      const end=drop(mix(outside,inside,.992),thickness-.008);
      beam(m.fir,start,end,.076,glulam);
      if (lights && i%3===1 && i>1) {
        const [u,v]=rib(i);
        for (const t of [.297,.688]) {
          const [x,y,z]=mix(u,v,t);
          disc(m.zinc,x,y-thickness-.024,z,.069,.066,10);
          disc(m.amber,x,y-thickness-.062,z,.054,.012,10);
        }
      }
    }
  }
  fan(nw,ne,left,right,24,true);
  fan(nw,sw,left,point,18,true);
  fan(ne,se,right,point,17,false);
  fan(sw,west,point,mix(point,west,.225),12,true);
  fan(se,east,point,mix(point,east,.225),12,false);

  // Fine copper-coloured standing seams run in three directions, unlike
  // the timber below. Keep their ends short of the drip and skylight frame.
  const seam=(a:Vec3,b:Vec3)=>{
    const p=mix(a,b,.006), q=mix(a,b,.994);
    const n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[2]-p[2])/.91));
    const at=(i:number):Vec3=>{
      const [x,,z]=mix(p,q,i/n);
      return [x,top(x,z)+.021,z];
    };
    for(let i=0;i<n;i++)beam(m.lip,at(i),at(i+1),.017,.028);
  };
  for(let i=1;i<50;i++){
    const x=lerp(nw[0],ne[0],i/50);
    const end=x<left[0]?mix(nw,left,(x-nw[0])/(left[0]-nw[0])):
      x>right[0]?mix(ne,right,(x-ne[0])/(right[0]-ne[0])):
        mix(left,right,(x-left[0])/(right[0]-left[0]));
    seam([x,0,nw[2]],end);
  }
  for(const [a,b,c,d,n] of [[nw,sw,left,west,33],[ne,se,right,east,34]] as const){
    for(let i=1;i<n;i++){
      const e=mix(a,b,i/n), z=e[2];
      const along=(u:Vec3,v:Vec3)=>mix(u,v,(z-u[2])/(v[2]-u[2]));
      if(z<=point[2]) seam(e,z<c[2]?along(a,c):along(c,point));
      else {
        const split=along(b,point);
        seam(e,split);
        seam(split,along(point,d));
      }
    }
  }
  const borders:[Vec3,Vec3][]=[[nw,ne],[ne,se],[se,east],[west,sw],[sw,nw]];
  for(const [a,b] of borders) {
    beam(m.lip,drop(a,-.016),drop(b,-.016),.046,.211);
    beam(m.copper,drop(a,-.034),drop(b,-.034),.067,.036);
  }
  const cut=mix(point,east,(west[2]-point[2])/(east[2]-point[2]));
  const side=(p:Vec3,d:number):Vec3=>[p[0]+d,p[1],p[2]];
  patch(m.lip,side(point,-.017),side(west,-.017),side(cut,-.017));
  patch(m.lip,side(point,.017),side(cut,.017),side(west,.017));
  patch(m.lip,side(cut,-.017),side(west,-.017),side(west,.017),side(cut,.017));
  beam(m.copper,point,west,.178,.148);
  beam(m.lip,point,east,.046,.199);
  beam(m.board,drop(point,.164),drop(west,.164),.174,.311);
  beam(m.fir,drop(point,.165),drop(east,.165),.158,.285);
  for(const [a,b] of [[nw,left],[ne,right],[left,point],[right,point]] as const)
    beam(m.copper,drop(a,-.041),drop(b,-.041),.069,.05);

  // Open triangular curb, two mullions and three pieces of laminated glass.
  const a=drop(left,.035), b=drop(right,.035), c=drop(point,.035);
  const p=mix(a,b,.29), q=mix(a,b,(c[0]-a[0])/(b[0]-a[0])),r=mix(a,c,.29*(b[0]-a[0])/(c[0]-a[0]));
  patch(m.pane,a,p,r);
  patch(m.pane,p,q,c,r);
  patch(m.pane,q,b,c);
  for(const [u,v] of [[a,b],[b,c],[c,a]] as const){
    beam(m.copper,drop(u,-.074),drop(v,-.074),.139,.249);
    beam(m.fir,drop(u,.156),drop(v,.156),.161,.313);
    beam(m.zinc,drop(u,-.018),drop(v,-.018),.156,.03);
  }
  for(const [u,v] of [[p,r],[q,c]] as const)
    beam(m.zinc,drop(u,-.022),drop(v,-.022),.063,.094);
  return (x:number,z:number)=>top(x,z)-thickness-glulam;
}
export type Soffit=ReturnType<typeof canopy>;
