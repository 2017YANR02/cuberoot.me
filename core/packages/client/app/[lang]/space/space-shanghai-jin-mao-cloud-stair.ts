import type { Face, Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { at, mezzanine as high, wing, type Cloud } from './space-shanghai-jin-mao-cloud-kit';

// The upper bar is in a single double-height bay. Leave the inner
// promenade open beneath it and keep every support on the old setback.
const n = 9, rise = high/(2*n), going = .318, run = n*going;
const lower = 15.557, middle = lower + run, upper = middle + 1.462;
const end = upper + run;
export const stair = { x:-5.072, n, rise, going, lower, middle, upper, end };
const left=-6.042, right=6.004, reveal=-4.052, front=17.105, back=25.366;

function flight(k: Cloud, f: Face) {
  const { m, beam, box, wire } = k;
  for(let j=0;j<n;j++) {
    const y=(j+1)*rise, z=j*going;
    box(m.wood,f,[0,y-.044,z+going/2],[1.793,.088,going-.003]);
    box(m.gunmetal,f,[0,y-.138,z+.063],[1.734,.117,.063]);
    box(m.chrome,f,[0,y-.018,z+.009],[1.815,.036,.027]);
    box(m.amber,f,[0,y-.106,z+.027],[1.462,.019,.019]);
    for(const s of [-1,1]) {
      box(m.trim,f,[s*.664,y+.001,z+.044],[.387,.007,.021]);
    }
  }
  for(const s of [-1,1]) {
    const x=s*.821;
    beam(m.gunmetal,f(x,-.048,0),f(x,high/2-.039,run),.097,4,.222);
    beam(m.chrome,f(s*.897,-.022,0),f(s*.897,high/2-.037,run),.028,4,.209);
    for (const t of [0,3,6,9]) {
      const y=rise*t, z=t*going;
      beam(m.chrome,f(x,y-.081,z),f(x,y+1.075,z),.054,8);
      beam(m.trim,f(x,y+.195,z),f(x-s*.067,y+.195,z),.047,6);
      if(!t)continue;
      const a=f(x-s*.069,y-3*rise+.146,z-3*going+.021);
      const b=f(x-s*.069,y-3*rise+.94,z-3*going+.021);
      const c=f(x-s*.069,y+.94,z-.021);
      const d=f(x-s*.069,y+.146,z-.021);
      wire(m.glass).quad(a,b,c,d);
      beam(m.rim,b,c,.017);
      beam(m.gunmetal,a,d,.032);
    }
    beam(m.chrome,f(x,1.068,0),f(x,high/2+1.068,run),.076,8);
    beam(m.trim,f(x,.983,0),f(x,high/2+.983,run),.026,6);
  }
}

function landing(k: Cloud, f: Face) {
  const { m, beam, box, wire }=k;
  const y=high/2, z=(middle+upper)/2;
  box(m.wood,f,[stair.x,y-.051,z],[1.797,.102,upper-middle]);
  box(m.gunmetal,f,[stair.x,y-.154,z],[1.712,.122,upper-middle-.011]);
  for (const s of [-1,1]) {
    const x=stair.x+s*.821;
    beam(m.chrome,f(x,0,z),f(x,y-.136,z),.124,8);
    beam(m.chrome,f(x,y+1.068,middle),f(x,y+1.068,upper),.076,8);
    beam(m.trim,f(x,y+.983,middle),f(x,y+.983,upper),.026,6);
    const a=x-s*.069;
    wire(m.glass).quad(f(a,y+.146,middle+.019),f(a,y+.94,middle+.019),
      f(a,y+.94,upper-.019),f(a,y+.146,upper-.019));
    beam(m.rim,f(a,y+.94,middle),f(a,y+.94,upper),.017);
    beam(m.chrome,f(x,y-.105,middle-.16),f(x,y-.105,upper+.16),.091,4,.181);
  }
}

// Freestanding laminated panels and rails only at the balcony edge.
// Stop the return rail precisely at the stair landing.
function guard(k: Cloud, f: Face, [x,z]: Point2, [u,v]: Point2) {
  const { m, wire, beam }=k;
  const count=Math.ceil(Math.hypot(u-x,v-z)/1.241);
  const p=(j:number,y:number):Vec3=>f(x+(u-x)*j/count,high+y,z+(v-z)*j/count);
  for(let j=1;j<=count;j++) {
    wire(m.glass).quad(p(j-.981,.088),p(j-.981,1.018),p(j-.019,1.018),p(j-.019,.088));
    beam(m.chrome,p(j,0),p(j,1.078),.052,8);
    beam(m.rim,p(j-.981,1.023),p(j-.019,1.023),.017,4,.021);
  }
  for(const h of [.078,1.069])beam(h<1?m.gunmetal:m.chrome,p(0,h),p(count,h),h<1?.09:.067,h<1?4:8);
}
type Point2=[number,number];

export function splitLevel(k: Cloud) {
  const {m, pad, box, beam, spot, turn}=k;
  const f=wing(2), plate:Plan=[[reveal,front],[right,front],[right,back],[left,back],[left,end],[reveal,end]];
  pad(m.gunmetal,f,plate,high-.047,.185);
  pad(m.wood,f,plate,high,.058);
  for (let j=1;j<plate.length;j++) {
    const [x,z]=plate[j-1], [u,v]=plate[j];
    beam(m.chrome,f(x,high-.136,z),f(u,high-.136,v),.084,4,.149);
  }
  const loop:Plan=[[reveal,end],[reveal,front],[right,front],[right,back],[left,back],[left,end]];
  for(let j=1;j<loop.length;j++) guard(k,f,loop[j-1],loop[j]);
  const x=stair.x;
  flight(k,at(f,x,lower));
  landing(k,f);
  flight(k,at(f,x,upper,0,high/2));
  for(const q of [x-.821,x+.821]) {
    const j=q<x?left:reveal;
    beam(m.chrome,f(j,high+1.069,end),f(q,high+1.069,end),.067,8);
    beam(m.chrome,f(q,.043,lower-.24),f(q,1.067,lower-.24),.062,8);
    beam(m.chrome,f(q,1.067,lower-.24),f(q,1.068,lower),.076,8);
  }
  // Structural posts avoid the main stair, tables and panoramic seats.
  for(const [x,z] of [[-3.835,17.364],[5.77,17.364],[-5.747,24.935],[5.77,24.935]]) {
    turn(m.stone,f,x,z,[[0,.228],[.139,.228],[.179,.187]],12);
    turn(m.chrome,f,x,z,[[.168,.15],[2.547,.15],[2.721,.241],[2.782,.241]],12);
    turn(m.gold,f,x,z,[[2.466,.157],[2.51,.157]],12,0);
  }
  for(const z of [17.451,20.756,24.92]) {
    const x=z>22?left+.147:reveal+.148;
    box(m.wood,f,[(x+right)/2,2.708,z],[right-x,.156,.273]);
    box(m.amber,f,[(x+right)/2,2.632,z+.149],[right-x-.044,.032,.039]);
  }
  for(const x of [-2.726,.749,4.584])
    for(const z of [18.641,22.176,24.161]) spot(f,x,z,high-.232,.084);
}
