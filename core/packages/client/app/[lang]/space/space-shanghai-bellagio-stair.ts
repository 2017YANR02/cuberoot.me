import { length, ribbon, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { axis, gallery, ground, type Hotel } from './space-shanghai-bellagio-kit';

const count=32;
const inner=5.38, outer=8.08;
const angle=(i:number)=>-.469-1.87*i/count;
const height=(i:number)=>ground+(gallery-ground)*i/count;
function edge(i:number,r:number): Point {
  return [37+Math.cos(angle(i))*r,axis-.53+Math.sin(angle(i))*r];
}
function pt(i:number,r:number,y:number):Vec3 {
  const [x,z]=edge(i,r);
  return [x,Math.max(ground,y),z];
}

function bannister({g,m}:Hotel, r:number, sign:number) {
  const path=(offset:number,lift:number)=>Array.from({length:count+1},(_,i)=>pt(i,r+sign*offset,height(i)+lift));
  // Both sides of the black marble stringer are visible from the hall.
  for (const side of [-1,1]) {
    const lo=path(.064*side,-.443),hi=path(.064*side,.214);
    ribbon(g,side*sign>0?hi:lo,side*sign>0?lo:hi,m.black);
  }
  const across=(offset:number,lift:number,width:number,h:number,material:typeof m.gold)=>{
    const a=offset-width/2,b=offset+width/2;
    ribbon(g,path(sign*a,lift+h),path(sign*b,lift+h),material);
    ribbon(g,path(sign*b,lift),path(sign*a,lift),material);
    ribbon(g,path(sign*a,lift),path(sign*a,lift+h),material);
    ribbon(g,path(sign*b,lift+h),path(sign*b,lift),material);
  };
  ribbon(g,path(-.064*sign,.214),path(.064*sign,.214),m.black);
  across(0,.217,.15,.072,m.gold);
  across(0,1.193,.124,.082,m.gold);
  across(0,1.276,.128,.056,m.black);
  for (let i=0;i<count;i++) {
    const a=pt(i,r,height(i)+.264),b=pt(i+1,r,height(i+1)+1.227);
    g.beam(a,b,.031,m.gold);
    g.beam(pt(i,r,height(i)+1.22),pt(i+1,r,height(i+1)+.279),.029,m.chrome);
  }
  for (let i=0;i<=count;i+=4) {
    g.beam(pt(i,r,height(i)+.201),pt(i,r,height(i)+1.276),.062,m.gold);
  }
}

function balcony(h:Hotel) {
  const {g,m}=h;
  const a=edge(count,outer),b=edge(count,inner);
  // The two last tread corners are also the landing corners. There is no
  // gap or rectangular cap across the turn at the top of the stairs.
  const boundary:Plan=[[31.145,axis-9.72],[31.145,a[1]-.41],a,b,[31.752,b[1]+1.314],[31.752,axis+9.72]];
  const deck:Plan=[[19.37,axis-9.72],...boundary,[19.37,axis+9.72]];
  g.extrude({points:deck},gallery-.484,.484,m.black);
  for (let k=0;k<boundary.length-1;k++) {
    if (k===2) continue;
    const p=boundary[k],q=boundary[k+1],w=length(p,q);
    const pos=(t:number,rise:number):Vec3=>[p[0]+(q[0]-p[0])*t,gallery+rise,p[1]+(q[1]-p[1])*t];
    for(const dy of [-.407,.074,1.183]) g.beam(pos(0,dy),pos(1,dy),dy<0?.151:.085,dy<0?m.marble:m.gold);
    const n=Math.ceil(w/.553);
    for(let i=0;i<n;i++) {
      g.beam(pos(i/n,.089),pos((i+1)/n,1.184),.036,m.gold);
      g.beam(pos(i/n,1.184),pos((i+1)/n,.089),.031,m.chrome);
      if(i%3===0) g.beam(pos(i/n,.041),pos(i/n,1.16),.048,m.gold);
    }
  }
}

export function stair(h:Hotel) {
  const {g,m}=h;
  for(let i=0;i<count;i++) {
    const y=height(i+1);
    for(const [left,right] of [[inner,5.633],[5.633,5.697],[5.697,7.764],[7.764,7.828],[7.828,outer]]) {
      const material=left===5.697?m.black:left===5.633||left===7.764?m.gold:m.marble;
      const at=(r:number)=>[pt(i,r,y),pt(i+1,r,y)];
      const rise=(v:number)=>[pt(i,left,v),pt(i,right,v)];
      ribbon(g,at(left),at(right),material);
      ribbon(g,rise(y),rise(height(i)),material);
    }
  }
  const underside=(r:number)=>Array.from({length:count+1},(_,i)=>pt(i,r,height(i)-.372));
  ribbon(g,underside(outer),underside(inner),m.marble);
  for (const r of [inner,outer]) bannister(h,r,r===inner?-1:1);
  balcony(h);
}
