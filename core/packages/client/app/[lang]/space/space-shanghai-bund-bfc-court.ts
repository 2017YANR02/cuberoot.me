import { type Face, type Plan, planPoint, wordmark } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { box, cap, plaza, shift, signs, sitePlan, type Bfc } from './space-shanghai-bund-bfc-kit';

// The stair court is circled by OSM footway 745677069. Keep its whole
// 2 m width outside the opening. The cut in the city ground and the hole
// in the new pavement use the very same four corners.
const u = -125.261, v = -37.609;
const depth = 22.277, width = 10.895;
const a = depth/2, b = width/2;
export const courtEdge: Plan = [[u-a,v-b],[u+a,v-b],[u+a,v+b],[u-a,v+b]];
export const bundBfcCourt: Plan = courtEdge.map(([x,z]) => planPoint(sitePlan,x,z));
const rise = .17, steps = 30, tread = .354;
const floor = plaza-rise*steps;
const start = -.933, end = start-steps*tread;

function railing({m}: Bfc, f: Face, width: number) {
  const n = Math.ceil(width/1.89);
  box(f,m.shade,0,plaza+.109,0,width,.224,.166);
  box(f,m.frame,0,plaza+1.233,0,width,.116,.136);
  box(f,m.copper,0,plaza+1.294,0,width,.023,.117);
  sheet(m.clear,f,plaza+.182,plaza+1.194,-width/2,width/2,0);
  for (let i=0;i<=n;i++) box(f,m.frame,(i/n-.5)*width,plaza+.663,0,.092,1.127,.111);
}

function flight({m}: Bfc, f: Face, width: number, escalator: boolean) {
  const l = -width/2, r = width/2;
  const body = escalator ? m.shade : m.granite;
  box(f,body,0,plaza-.138,start/2,width,.276,-start);
  for (let i=0;i<steps;i++) {
    const y = plaza-i*rise, z = start-tread*i;
    const edge = z-tread;
    body.quad(f(l,y,z),f(r,y,z),f(r,y,edge),f(l,y,edge));
    body.quad(f(l,y,edge),f(r,y,edge),f(r,y-rise,edge),f(l,y-rise,edge));
    const stripe = escalator ? m.gold : i%5===0 ? m.led : m.coping;
    stripe.quad(f(l,y+.002,edge+.046),f(r,y+.002,edge+.046),f(r,y+.002,edge+.008),f(l,y+.002,edge+.008));
    for (const s of signs) {
      const x=s*r;
      const p=f(x,y,z), q=f(x,y,edge), c=f(x,y-rise,edge);
      if (s>0) body.triangle(q,p,c);
      else body.triangle(p,q,c);
    }
  }
  for (const s of signs) {
    const x = s*r;
    const p=f(x,plaza,start), q=f(x,floor,end), c=f(x,floor,start);
    if (s>0) body.triangle(q,p,c);
    else body.triangle(p,q,c);
    box(f,body,x,(plaza+floor)/2,start+.45,.094,plaza-floor,.902);
    const point = (y: number, d: number) => f(x,y,d);
    const h = escalator ? .989 : .937;
    const top = [[plaza,.521],[plaza,start],[floor,end],[floor,end-1.169]];
    for (let i=1;i<top.length;i++) {
      const [y0,d0] = top[i-1], [y1,d1] = top[i];
      m.clear.quad(point(y0,d0),point(y0+h,d0),point(y1+h,d1),point(y1,d1));
      m.frame.strut(point(y0+.036,d0),point(y1+.036,d1),.211,4,.25);
      m.frame.strut(point(y0+h,d0),point(y1+h,d1),escalator?.126:.074,6);
      if (escalator)
        m.led.strut(point(y0+h-.092,d0),point(y1+h-.092,d1),.036);
    }
    for (const [y,d] of [top[0],top[3]]) {
      m.copper.strut(point(y,d),point(y+h,d),escalator?.175:.079,6);
      if (!escalator) continue;
      // End caps wrap the return of the rubber belt on each landing.
      const side = d>0?1:-1;
      const p=point(y+h,d), q=point(y+h-.16,d+side*.187), c=point(y+.196,d+side*.187);
      m.frame.strut(p,q,.127,6);
      m.frame.strut(q,c,.127,6);
      m.frame.strut(c,point(y+.041,d),.127,6);
    }
  }
}

function storefront({m}: Bfc, f: Face, span: number, seed: number) {
  const top = plaza-.873;
  const n = Math.round(span/1.473);
  sheet(m.display,f,floor,top,-span/2,span/2,.024,seed,0,seed+n,1);
  box(f,m.bronze,0,top+.311,.069,span,.631,.222);
  box(f,m.pearl,0,top-.046,.126,span,.057,.081);
  for (let i=0;i<=n;i++)
    cap(f,m.copper,span*(i/n-.5),(floor+top)/2,.062,.092,top-floor,.168);
  for (const s of signs) box(f,m.gold,s*.141,floor+1.243,.168,.038,1.147,.066);
}

export function sunkenCourt(k: Bfc) {
  const {frame,m,g,font} = k;
  const f = frame(u+a,v,-Math.PI/2);
  box(f,m.marble,0,floor-.184,-a,width+.403,.368,depth+.387);
  const wallHead = plaza-.034;
  box(f,m.granite,0,(wallHead+floor)/2,.124,width+.25,wallHead-floor,.261);
  const foot = shift(f,0,-depth);
  box(foot,m.granite,0,(wallHead+floor)/2,-.14,width+.391,wallHead-floor,.281);
  railing(k,foot,width);
  storefront(k,foot,width-.807,125);
  wordmark(g,foot,font,'BFC',[0,plaza-.552,.211],1.658,.367,m.pearl.material,
    {weight:0,depth:.055,curveSegments:2});
  for (const s of signs) {
    const side = shift(f,s*b,-a,s*Math.PI/2);
    box(side,m.granite,0,(wallHead+floor)/2,-.146,depth,wallHead-floor,.293);
    railing(k,side,depth);
    storefront(k,shift(side,-s*6.573,0),7.962,134+s);
    box(side,m.copper,s*4.389,plaza-.744,.09,13.515,.174,.194);
    box(side,m.led,s*4.389,plaza-.839,.073,13.307,.061,.137);
    for (let j=0;j<4;j++)
      box(side,m.bronze,s*(.29+2.935*j),floor+2.332,.048,.451,4.675,.114);
  }
  // Escalator pair and a full parallel stair, with the lower landing
  // clear of the shops and of the glass wind screens at the foot.
  const lanes = [[-2.911,1.495],[-1.002,1.495],[1.718,3.153]];
  for (const [x,w] of lanes) flight(k,shift(f,x,0),w,w<2);
  for (const [l,r] of [[-b,-3.66],[-2.16,-1.75],[-.254,.141],[3.294,b]]) {
    const mid = (l+r)/2;
    railing(k,shift(f,mid,0),r-l);
  }
  for (let j=0;j<6;j++)
    box(f,m.gold,0,floor+.003,-13.944-1.306*j,width-.685,.006,.033);
}
