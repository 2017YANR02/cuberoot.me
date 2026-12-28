import { front, length, scaled, type Face, type Plan, type Point } from './space-shanghai-block';
import { both, deck, eased, level, office, pitch, type TomsonCentre } from './space-shanghai-tomson-centre-kit';

// The typical plan shows two handed L-shaped wings and a separately
// serviced central tower. These stations are scaled from that plan to
// the surveyed podium, not three uniformly spaced residential slabs.
const wing: Plan = [
  [43,-18.92],[33.96,-18.92],[33.96,-18.41],[26.44,-18.41],
  [26.44,3.45],[18.36,3.45],[18.36,18.34],[36.48,18.34],
  [36.48,15.97],[43,15.97],
];
const sun: Plan = [
  [13.32,19.86],[13.32,3.72],[10.86,3.72],[10.86,.57],
  [9.04,-.94],[9.04,-3.85],[4.28,-3.85],[3.6,-4.59],
  [-3.6,-4.59],[-4.28,-3.85],[-9.04,-3.85],[-9.04,-.94],
  [-10.86,.57],[-10.86,3.72],[-13.32,3.72],[-13.32,19.86],
  [-3.23,19.86],[-3.23,16.12],[3.23,16.12],[3.23,19.86],
];
const leafCut = .62;
const left = -43 + leafCut;
const edge = -18.92 + leafCut;

// In the long east and west elevations, the opening lights repeat in two
// close pairs and two singles. Only a few project out on any one floor.
function openers(s: TomsonCentre, f: Face, span: number, bays: number, floors: number, index: number,
  westEdge: boolean, frontEdge: boolean) {
  const {m, plate} = s;
  const col = span / bays;
  const selected = span > 30 ? [3,5,14,16,21,bays-2] :
    span > 14 ? [1, Math.floor(bays / 2), bays-2] :
    span > 5 ? [Math.floor(bays*.58)] : [];
  for (let n = 0; n < floors; n++) {
    const y = level(n+5);
    for (const i of selected) {
      const left = -span/2 + i*col + .028, right = left + col - .056;
      const [x,,z] = f((left+right)/2,y);
      if (n === 17 && ((westEdge && z < -4.3) || (frontEdge && x < -33.52))) continue;
      const lo = y + .826, hi = y + 1.736;
      plate(m.shadow,f,left,right,lo,hi,.041);
      if ((n*11 + index*13 + i*5) % 17 === 2) {
        const a = f(right,lo,.357), b = f(left,lo,.357);
        m.sky.quad(a, f(right,hi,.06), f(left,hi,.06), b, i, n+.11, i+.95,n+.51);
        m.shadow.strut(a,b,.063);
        m.sill.strut(f(right,hi,.068),a,.045);
        m.sill.strut(f(left,hi,.068),b,.045);
        m.steel.strut(f(left,lo+.36,.052),f(left,lo+.212,.288),.031);
      }
    }
  }
}

function curtainWall(s: TomsonCentre, plan: Plan, floors: number, seed: number, towerC: boolean) {
  const {m, plate} = s;
  const roof = level(5 + floors);
  let col = seed;
  for (let i=0; i<plan.length; i++) {
    const a = plan[i], b = plan[(i+1)%plan.length], span = length(a,b);
    const f = front(a,b), count = Math.max(1, Math.round(span/1.214));
    const L = -span/2, R = span/2, [x,,z] = f(0,0);
    const westEdge = towerC && Math.abs(x+43)<.001 && span>30;
    const frontEdge = towerC && Math.abs(z+18.92)<.001 && span>7;
    const u = (n: number) => L + n*span/count;
    // The two windows of the west office floor are real gaps in the mass.
    // No opaque room shader sits between the occupied suites and the Bund.
    const clearWidth = westEdge ? -4.95 - edge : frontEdge ? -34.58 - left : 0;
    if (clearWidth > 0) {
      const split = L + clearWidth;
      plate(m.sky,f,L,R,deck,office,0,col,5,count,17);
      plate(m.sky,f,L,R,office+pitch,roof,0,col,23,count,floors-18);
      if (R - split > .0001) plate(m.sky,f,split,R,office,office+pitch,0,col,22,count*(R-split)/span);
      plate(m.sky,f,L,split,office,office+.849,0,col+count*(R-split)/span,22,count*clearWidth/span,.241);
      plate(m.sky,f,L,split,office+2.389,office+pitch,0,col+count*(R-split)/span,22.676,count*clearWidth/span,.324);
      plate(m.clear,f,L,split,office+.849,office+2.389,-.062);
      for (const at of [L+.033,split-.033]) m.steel.strut(f(at,office+.82,-.041), f(at,office+2.41,-.041), .102);
    } else plate(m.sky,f,L,R,deck,roof,0,col,5,count,floors);
    if (span > 1.1) {
      for (let j=0; j<count; j++) {
        const p = u(j);
        if(clearWidth && p < L + clearWidth){
          m.sill.strut(f(p,deck,.009),f(p,office+.847,.009),.036);
          m.sill.strut(f(p,office+2.39,.009),f(p,roof,.009),.036);
        } else m.sill.strut(f(p,deck,.009),f(p,roof,.009),.036);
      }
      for (let n=0; n<floors; n++) {
        const y=level(5+n);
        for (const h of [.806,1.755]) {
          const x = n===17 && h>1 ? L+clearWidth : L;
          if(R-x>.0001)plate(m.sill,f,x,R,y+h,y+h+.041,.021);
        }
        if (span>6) plate(m.sill,f,L,R,y+3.113,y+3.158,.024);
      }
      openers(s, f, span, count, floors, seed+i, westEdge, frontEdge);
    }
    col += count;
  }
}

// Inward canted shoulder glazing and the glazed lift overruns seen above
// each wing. The central screen rises above the paired shoulders.
function cap(s: TomsonCentre, plan: Plan, centre: Point, y: number, height: number, scale: number) {
  const {m, slab} = s;
  const top = scaled(plan,scale,centre);
  for (let i=0;i<plan.length;i++) {
    const j = (i+1) % plan.length;
    const [x,z] = plan[i], [u,v] = plan[j];
    const [x1,z1] = top[i], [u1,v1] = top[j];
    const n=Math.max(1,Math.round(length(plan[i],plan[j])/1.214));
    m.sky.quad([x,y,z],[x1,y+height,z1],[u1,y+height,v1],[u,y,v],0,27,n,27+height/pitch);
    m.sill.strut([x1,y+height,z1],[u1,y+height,v1],.085);
    for (let k=0; k<n; k++) {
      const t=k/n;
      m.sill.strut([x+(u-x)*t,y,z+(v-z)*t],[x1+(u1-x1)*t,y+height,z1+(v1-z1)*t],.051);
    }
  }
  slab(m.sill, top, y+height+.045,.128);
}

function machinery(s: TomsonCentre, x: number, z: number, y: number, w: number, d: number, h: number) {
  const {m,box,disc,band} = s;
  const ring = eased([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],.45);
  for (let i=0; i<ring.length; i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],f=front(a,b),span=length(a,b);
    s.plate(m.sky,f,-span/2,span/2,y,y+h,0,i,26,Math.max(1,Math.round(span/1.24)),h/1.95);
    m.sill.strut(f(-span/2,y,.023),f(-span/2,y+h,.023),.056);
  }
  cap(s,ring,[x,z],y+h,.38,.94);
  const top=y+h+.48;
  for (const sign of both) {
    const a=x+sign*w*.23;
    disc(m.shadow,a,top,z,.883,.166,12);
    band(m.steel,a,top+.092,z,.786,.066);
    for (let k=-3;k<=3;k++) {
      const dx = k*.19;
      box(m.sill,a+dx,top+.113,z,.063,.051,2*Math.sqrt(.83**2-dx**2));
    }
  }
  m.steel.strut([x,y+h,z+d*.4],[x,top+1.68,z+d*.4],.066,6);
  disc(m.scarlet,x,top+1.668,z+d*.4,.094,.143,8);
}

export function tomsonTowers(s: TomsonCentre) {
  const {m, box} = s;
  for (const sign of both) {
    const outline = eased(wing.map(([x,z])=>[x*sign,z]),leafCut);
    const y=level(26);
    curtainWall(s,outline,21,sign===1?0:121, sign<0);
    cap(s,outline,[sign*32,5],y,.74,.965);
    machinery(s,sign*30.05,8.18,y+.775,8.15,7.6,5.14);
    box(m.zinc,sign*34.71,y+1.642,-6.229,5.33,1.78,8.14);
    for (let j=-1;j<2;j++) {
      box(m.sill,sign*34.71,y+2.566,-6.229+j*2.58,4.66,.242,1.955);
      for (const q of both) s.disc(m.shadow,sign*34.71+q*1.077,y+2.741,-6.229+j*2.58,.742,.136);
    }
  }
  const central=eased(sun,.43);
  const y=level(29);
  curtainWall(s,central,24,268,false);
  cap(s,central,[0,8],y,.64,.976);
  for (const sign of both) {
    machinery(s,sign*5.69,8.98,y+.685,5.75,7.44,4.48);
    box(m.zinc,sign*5.74,y+1.29,2.871,3.69,1.3,3.4);
    for(let k=0;k<4;k++) {
      const x=sign*(3.63+1.52*k);
      m.steel.strut([x,y+4.17,5.32],[x,y+6.01,4.88],.062,6);
    }
  }
}
