import type { Material } from 'three';
import type { Vec3 } from './space-state';
import type { Point } from './space-shanghai-block';
import { galleryY, sides, type Stage } from './space-shanghai-mifa-stage-kit';

// White narrow numerals on the upturned seats. These line paths are in
// the chair's own plane, including the backward tilt of the cushion.
const numerals: Point[][] = [
  [[.26,0],[.02,.31],[0,1.61],[.26,2],[.73,2],[1,1.67],[1,.33],[.74,0],[.26,0]],
  [[.19,1.66],[.58,2],[.58,0]],
  [[0,1.71],[.24,2],[.76,2],[1,1.71],[1,1.4],[0,0],[1,0]],
  [[.02,1.86],[.39,2],[.8,1.92],[.98,1.61],[.87,1.28],[.44,1.01],[.87,.88],[1,.49],[.83,.13],[.45,0],[.03,.12]],
  [[.76,0],[.76,2],[0,.57],[1.03,.57]],
  [[1,2],[.08,2],[.02,1.13],[.63,1.2],[.94,1.02],[1,.54],[.85,.19],[.54,0],[.05,.12]],
  [[.85,2],[.42,1.78],[.07,1.26],[0,.5],[.23,.08],[.65,0],[.97,.31],[.97,.85],[.67,1.11],[.25,1.08],[.04,.84]],
  [[0,2],[1,2],[.24,0]],
  [[.5,1],[.06,1.32],[.06,1.76],[.33,2],[.7,2],[.97,1.76],[.95,1.34],[.07,.74],[.04,.32],[.32,0],[.71,0],[.99,.31],[.97,.69],[.5,1]],
  [[.08,0],[.64,.36],[.97,.96],[.97,1.61],[.73,1.99],[.28,2],[.04,1.73],[.04,1.24],[.3,.96],[.7,.98],[.96,1.26]],
];

type ChairPoint = (u: number, y: number, v: number) => Vec3;
function printNumber(k: Stage, p: ChairPoint, number: number) {
  for (let letter=0; letter<2; letter++) {
    const path = numerals[letter ? number%10 : Math.floor(number/10)];
    const edges = path.map(([x,y],i) => {
      const [a,b]=path[Math.max(0,i-1)], [c,d]=path[Math.min(path.length-1,i+1)];
      const r=.047/Math.hypot(c-a,d-b);
      const point = (t:number) => {
        const h=.378+.124*(y+t*(c-a)*r);
        return p(.56*.123-letter*.139-(x-.5-t*(d-b)*r)*.123,h,-.132+.043*h);
      };
      return [point(-1),point(1)];
    });
    for (let i=1;i<edges.length;i++) {
      k.quad(k.m.stencil,edges[i-1][0],edges[i][0],edges[i][1],edges[i-1][1]);
    }
  }
}

// Both shell and hinged pad have end caps. Each run shares an arm between
// neighbours. Full-depth arms on the gallery give the loose VIP chairs
// clearance to turn towards the proscenium.
function chair(k: Stage, x:number, h:number, z:number, n:number, yaw:number, pitch:number, start:boolean) {
  const { m, quad, triangle } = k;
  const c=Math.cos(yaw), s=Math.sin(yaw);
  const p: ChairPoint = (u,y,v) => [x+u*c+v*s,h+y,z-u*s+v*c];
  const panel=(mat:Material, a:Vec3[], b:Vec3[])=>{
    for (let j=1; j<a.length-1; j++) {
      triangle(mat,a[0],a[j+1],a[j]);
      triangle(mat,b[0],b[j],b[j+1]);
    }
    for (let i=0;i<a.length;i++) {
      const j=(i+1)%a.length;
      quad(mat,a[i],a[j],b[j],b[i]);
    }
  };
  const w = Math.min(.258,pitch/2-.033);
  const back = (v:number) => [
    p(-w,.23,v+.033),p(w,.23,v+.033),p(w,.858,v+.117),
    p(w-.042,.908,v+.129),p(.042-w,.908,v+.129),p(-w,.858,v+.117),
  ];
  panel(m.pad,back(.014),back(.113));

  const hinge = (v:number) => [
    p(-w+.006,.195,v+.00839),p(w-.006,.195,v+.00839),
    p(w-.006,.742,v+.03191),p(-w+.006,.742,v+.03191),
  ];
  if (n) {
    panel(m.seat,hinge(-.128),hinge(-.003));
    printNumber(k,p,n);
  } else {
    const cushion=(v:number)=>[p(-w,.344,v),p(w,.344,v),p(w,.461,v),p(-w,.461,v)];
    panel(m.seat,cushion(-.414),cushion(.096));
  }
  // A folded steel bracket and a tapered armrest form one bent member.
  for(const side of sides) {
    if (side<0 && !start) continue;
    const edge=side*pitch/2;
    const cheek=(u:number)=>[p(u,0,.095),p(u,.63,.136),p(u,.63,-.227),p(u,.566,-.227),p(u,.54,.008),p(u,0,-.014)];
    const a=cheek(edge-.022), b=cheek(edge+.022);
    quad(m.iron,a[0],a[1],a[4],a[5]);
    quad(m.iron,a[1],a[2],a[3],a[4]);
    quad(m.iron,b[0],b[5],b[4],b[1]);
    quad(m.iron,b[1],b[4],b[3],b[2]);
    for (let j=0;j<5;j++) quad(j===1?m.pad:m.iron,a[j],b[j],b[j+1],a[j+1]);
  }
}

const head = 9.16, row = .949, rise = .199;
export const stallsAisle = 4.8425;
export const backStart = 22.82;
export const tier = (i:number)=> head + i*row + (i>=12 ? 1.25 : 0);
export const level = (i:number)=>.366+i*rise;

function bank(k:Stage, h:number, d:number, center:number, outer:number, pitch:number, gap:number) {
  const { box, m }=k;
  const mid=(center-1)/2;
  for(let j=0;j<center;j++) {
    const offset=j-mid;
    const n=offset>0?2*offset:1-2*offset;
    chair(k,offset*pitch,h,d,n,0,pitch,j===0);
  }
  box(m.iron,0,h+.091,d+.087,center*pitch,.115,.147);
  for (const side of sides) {
    for (let j=0;j<outer;j++) {
      const x=side*((center/2+j+.5)*pitch+gap);
      const n=center+1+2*j+(side<0?1:0);
      chair(k,x,h,d,n,0,pitch,side>0 ? j===0 : j===outer-1);
    }
    box(m.iron,side*((center+outer)*pitch/2+gap),h+.091,d+.087,outer*pitch,.115,.147);
  }
}

function tread(k:Stage, w:number, start:number, end:number, prev:number, h:number, base:number) {
  const { quad,m }=k;
  quad(m.floor,[-w,h,start],[-w,h,end],[w,h,end],[w,h,start]);
  quad(m.graphite,[-w,prev,start],[-w,h,start],[w,h,start],[w,prev,start]);
  quad(m.shadow,[-w,base,start],[-w,base,end],[-w,h,end],[-w,h,start]);
  quad(m.shadow,[w,base,end],[w,base,start],[w,h,start],[w,h,end]);
}

export function seating(k: Stage) {
  const { m, box, span, quad }=k;
  // Seventeen banks, 7 / 15 / 7. Leave the forecourt empty as in the
  // operator's unfolded-house photographs, with the mobile chairs stowed.
  const edge=9.612;
  for (let i=0;i<17;i++) {
    const d=tier(i), next=tier(i+1), h=level(i);
    tread(k,edge,d,next,i?level(i-1):0,h,0);
    bank(k,h,d+.59,15,7,.565,1.21);
    for(const side of sides) {
      const x=side*stallsAisle;
      if(!i) {
        span(m.graphite,x-.53,x+.53,0,.183,d-.345,d-.003);
        box(m.guide,x,.186,d-.327,.89,.006,.032);
      }
      box(m.stencil,x,h+.003,d+.033,.96,.006,.058);
      box(m.guide,x+side*.493,h+.008,d+.056,.024,.014,.095);
      // Independent side frames let the platform telescope into its bay.
      const v=side*(edge-.041);
      box(m.iron,v,h+.823,(d+next)/2,.046,.043,next-d-.024);
      box(m.iron,v,h+.044,(d+next)/2,.029,.029,next-d-.018);
      const n = i===11?9:5;
      for(let j=0;j<=n;j++) {
        box(m.iron,v,h+.411,d+.027+j*(next-d-.054)/n,.024,.822,.023);
      }
    }
  }
  const rear=tier(17);
  quad(m.graphite,[-edge,0,rear],[edge,0,rear],[edge,level(16),rear],[-edge,level(16),rear]);
  // Covered cross-aisle behind the last stalls. Half-height treads
  // in each gallery aisle keep a 320 mm row rise walkable.
  const bw=8.411;
  span(m.floor,-edge,edge,.007,level(16),rear+.002,27.92);
  for(let i=0;i<4;i++) {
    const d=backStart+i*1.032, h=galleryY+i*.32;
    if(i) {
      tread(k,bw,d,d+1.032,h-.32,h,galleryY);
      for(const side of sides) {
        const x=side*4.37;
        span(m.graphite,x-.498,x+.498,h-.32,h-.16,d-.444,d-.004);
        box(m.stencil,x,h-.156,d-.408,.925,.008,.055);
        box(m.guide,x,h+.004,d+.027,.91,.008,.049);
      }
    }
    bank(k,h,d+.59,13,5,.586,1.12);
  }
  span(m.graphite,-bw,bw,galleryY,galleryY+.96,backStart+4.128,28.59);
  for(const side of sides) {
    for(let i=0;i<20;i++) {
      const d=4.65+i*.776;
      chair(k,side*9.46,galleryY,d,0,side*Math.PI/2,.62,true);
    }
  }
}
