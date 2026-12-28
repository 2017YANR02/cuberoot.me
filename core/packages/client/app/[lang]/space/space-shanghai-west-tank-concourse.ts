import type { Plan, Point } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';
import { between, ease, half, mix, polar, polar3, right } from './space-xuhui-survey';
import { third, fourth, threeFront, fourFront, foyerFloor as floor, lobbyGlass } from './space-shanghai-west-tank-plan';
import { run } from './space-shanghai-west-tank-ramps';

type Drum=typeof third | typeof fourth;
const spine=73.2, desk=98.73, joint=32;
const west=lobbyGlass[0].from, south=lobbyGlass[1].to;

// A shallow double-curvature soffit below the old verge. The set-down leaves
// the original landscaped roof and its continuous walks intact.
export function ceiling(x:number,z:number) {
  const r=(d:Drum)=>Math.hypot(x-d.x,z-d.z);
  return 4.01 + 1.77*ease(19,12.48,r(third)) + 2.67*ease(24.75,16,r(fourth));
}

function side(p:Plot,from:Point,to:Point) {
  const n=Math.ceil(Math.hypot(from[0]-to[0],from[1]-to[1])*2);
  p.patch('gesso',n,3,(u,v)=>{
    const [x,z]=between(from,to,u);
    return [x,mix(ceiling(x,z)+.042,floor-.048,v),z];
  });
  p.stick('nickel',from,to,floor+.043,.083,.019);
}

function enclosure(p:Plot,d:Drum,outer:Plan,solid:number[]) {
  const {x,z,r}=d;
  const angle=([u,v]:Point)=>Math.atan2(u-x,v-z);
  const start=angle(outer[0]), end=angle(outer[outer.length-1]);
  const {half:opening,y}=d.n===3?threeFront:fourFront;
  const ring=(a:number,b:number,h:number)=>{
    p.lathe('milk',x,z,[[r-.006,floor-.038],[r-.006,h]],Math.ceil(40*(b-a)),a,b);
  };
  ring(start,-opening,d.base-.24);
  ring(-opening,opening,y-.105);
  ring(opening,end,d.base-.24);
  side(p,polar(x,z,r-.022,start),outer[0]);
  side(p,outer[outer.length-1],polar(x,z,r-.022,end));
  // The light slot around each drum is a diffusing inner reveal. No second
  // exterior roof is created. The original bank remains visible from the park.
  const count=Math.ceil((end-start)*40), h=ceiling(x,z);
  p.lathe('opal',x,z,[[r-.009,h-.027],[r+.384,h-.027]],count,start,end);
  p.lathe('milk',x,z,[[r+.382,h-.022],[r+.406,h-.124],[r+.49,h-.124],[r+.49,h+.016]],count,start,end);
  for(let i=1;i<outer.length;i++){
    const a=outer[i-1],b=outer[i];
    if(solid.includes(i))side(p,a,b);
    const delta=angle(b)-angle(a);
    if(Math.abs(delta)<.000001)continue; // the return along the northern wall
    const n=d.n===4&&i===5 ? joint : Math.ceil(Math.max(delta*51,Math.hypot(a[0]-b[0],a[1]-b[1])*1.65));
    const sample=(u:number,v:number):Point=>{
      const edge=between(a,b,u),t=angle(edge);
      return between(polar(x,z,r-.032,t),edge,v);
    };
    p.patch('gesso',n,22,(u,v)=>{
      const [px,pz]=sample(u,v);
      return [px,ceiling(px,pz),pz];
    });
    p.patch('resin',n,1,(u,v)=>{
      const [px,pz]=sample(u,1-v);
      return [px,floor,pz];
    });
  }
}

export function concourse(p:Plot) {
  // Ray strips terminate at actual glazing, solid service-room returns and
  // the wall behind each switchback. At the spine the two strips share a seam.
  enclosure(p,third,[
    [west,third.z],[west,24],[spine,24],[spine,third.z],
    [61.4,third.z],polar(third.x,third.z,17.9,run.three.end),
  ],[1,4,5]);
  enclosure(p,fourth,[
    polar(fourth.x,fourth.z,20,run.four.end),[84.4,third.z],[spine,third.z],
    [spine,24],[82,24],[desk,24],polar(fourth.x,fourth.z,19.92,run.four.return),
  ],[1,2,6]);
  // Reception under the eastern leg of the L-shaped garden.
  p.patch('gesso',joint,22,(u,v)=>{
    const x=mix(82,desk,u),z=mix(24,south,v);
    return [x,ceiling(x,z),z];
  });
  p.quad('resin',[82,floor,24],[82,floor,south],[desk,floor,south],[desk,floor,24]);
  side(p,[desk,south],[desk,24]);
  side(p,[82,south],[desk,south]);

  // Shallow end returns around the original concrete piers.
  p.box('milk',81.52,1.867,23.946,1.09,4.301,.118);
  p.box('milk',82.051,1.867,24.512,.119,4.301,1.045);
  p.box('milk',west+.042,1.867,24.419,.122,4.301,.874);
  p.box('milk',82-.399,1.867,south-.028,.845,4.301,.114);
}

function light(p:Plot,x:number,z:number,r:number) {
  const y=ceiling(x,z)-.038;
  const at=(j:number)=>polar3(x,z,r,j*half/5,y);
  for(let i=0;i<10;i++)p.tri('opal',[x,y,z],at(i+1),at(i));
  p.lathe('nickel',x,z,[[r,y],[r+.018,y-.004],[r+.018,y+.097]],10);
}

export function supports(p:Plot) {
  const column=(x:number,z:number,r:number)=>{
    const h=ceiling(x,z);
    p.lathe('precast',x,z,[[r,floor-.052],[r,h+.126]],20);
    for(let y=1.16;y<h-.14;y+=1.36)p.band('lip',x,z,r+.003,y,.007,.009,20);
  };
  for(const x of [28.76,38.59,48.46,58.29,68.13,77.96])column(x,23.26,.238);
  for(const z of [25.65,35.38])column(82.73,z,.232);
  for(const x of [64.2,73.98])column(x,11.19,.307);
  column(28.81,13.91,.269);
  column(58.27,13.91,.275);
  // Raking, cast-in-place supports beside the dark stair to the fourth tank.
  column(...polar(fourth.x,fourth.z,16.24,-1.231),.264);
  for(const s of [-1,1]){
    const x=89.41,z=25.64+s*2.21,base=25.64+s*.266;
    const dh=ceiling(x,z)+.198-(floor-.19),dz=z-base,len=Math.hypot(dh,dz);
    const normal=(u:number):[number,number,number]=>{
      const a=u*2*half;
      return [Math.sin(a),-dz*Math.cos(a)/len,dh*Math.cos(a)/len];
    };
    const shaft=(k:string,r:number,a:number,b:number)=>{
      p.patch(k,36,1,(u,v)=>{
        const [nx,ny,nz]=normal(u),t=mix(a,b,v);
        return [x+r*nx,floor-.19+t*dh+r*ny,base+t*dz+r*nz];
      },undefined,normal);
    };
    shaft('precast',.289,0,1);
    for(let y=1.42;y<dh-.25;y+=1.36)shaft('lip',.292,y/dh,(y+.009)/dh);
  }
  for(const d of [third,fourth]){
    const a=d.n===3?-.98:-1.855,b=d.n===3?1.532:.238;
    for(const radius of [d.r+1.125,d.r+3.42]){
      const n=Math.ceil((b-a)*radius/2.99);
      for(let i=0;i<=n;i++)light(p,...polar(d.x,d.z,radius,mix(a,b,i/n)),.051);
    }
  }
  for(let i=0;i<18;i++)light(p,26.41+3.063*i,21.52,.047);
  for(let i=0;i<4;i++)for(const x of [85.4,91.26,96.37])light(p,x,26.29+3.08*i,.049);
  // Circular diffusers match the service-core plan positions. Flush luminous
  // faces substitute for light wells where the old planted roof is continuous.
  for(const [x,z] of [[65,6.09],[70.18,2.04],[76.49,6.2],[69.99,9.15],[79.14,9.27],
    [66.76,14.06],[73.65,13.26],[55.61,17.17],[26.32,4.63],[28.57,9.65],[31.3,16.19]]){
    const r=.863, y=ceiling(x,z)-.022;
    p.lathe('milk',x,z,[[r-.121,y+.012],[r-.037,y-.125],[r,y-.125],[r+.026,y+.098]],36);
    for(let i=0;i<36;i++){
      const at=(j:number)=>polar3(x,z,r-.103,j*right/9,y-.023);
      p.tri('opal',[x,y-.023,z],at(i+1),at(i));
    }
  }
}
