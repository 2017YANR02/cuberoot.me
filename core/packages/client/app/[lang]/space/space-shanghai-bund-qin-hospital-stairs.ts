import type { Material } from 'three';
import type { Vec3 } from './space-state';
import { floors, sides, end, street, type Hospital } from './space-shanghai-bund-qin-hospital-kit';

export function flight(k:Hospital,from:Vec3,to:Vec3,w:number,n:number,step:Material,grip:Material) {
  const {m,bar,box,guard}=k;
  const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2];
  const along=dx!==0;
  const rise=dy/n;
  const at=(t:number,v:number,h=0):Vec3=>[from[0]+dx*t+(along?0:v),from[1]+dy*t+h,from[2]+dz*t+(along?v:0)];
  for(let i=0;i<n;i++){
    const run=Math.hypot(dx,dz)/n;
    const p=at((i+.5)/n,0,-.005);
    box(step,...p,along?run+.001:w,rise+.01,along?w:run+.001);
    const u=(i+.127)/n;
    bar(m.zinc,at(u,.465*w,rise*.873+.002),at(u,-.465*w,rise*.873+.002),.024,.007);
  }
  for(const s of sides){
    const v=(w*.5-.069)*s;
    bar(m.iron,at(0,v,-.122),at(1,v,-.129),.129,.259);
    guard([at(0,v,rise),at(1,v)],m.iron,.99,1.364,grip);
  }
}

export const stairsZ=-end-1.142;
export const startX=14.733,run=7.12,pad=1.624;
export const landingX=(level:number)=>startX-level*(run+pad);
export const doorX=(level:number)=>landingX(level)+.5*pad;

// The outdoor fire stair is visible on the north end wall in the street
// photograph. Landings terminate at real openings in the sash grid.
export function fireStair(k:Hospital){
  const {m,bar,box,guard}=k;
  const z=stairsZ;
  const a=landingX(3);
  for(let j=0;j<3;j++){
    const x=landingX(j),b=landingX(j+1),y=floors[j+1];
    flight(k,[x,floors[j],z],[x-run,y,z],1.783,28,m.cream,m.iron);
    box(m.cream,b+pad*.5,y-.117,-end-1.042,pad,.234,2.184);
    guard([[b,y,z-.853],[b+pad,y,z-.853]],m.iron,1.032,1.94);
    for(const v of [b+.052,b+pad-.054]){
      bar(m.cream,[v,y-1.341,-end+.023],[v,y-.183,z-.835],.164,.19);
      bar(m.cream,[v,y-.252,-end+.017],[v,y-.252,z-.835],.16);
    }
  }
  guard([[a,floors[3],z-.813],[a,floors[3],-end+.048]],m.iron,1.064);
  for(const x of [landingX(2),landingX(1)]){
    bar(m.zinc,[x,street,-end-.089],[x,14.871,-end-.089],.074,.074,7);
  }
}
