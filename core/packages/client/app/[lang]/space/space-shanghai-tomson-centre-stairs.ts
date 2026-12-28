import type { Plan, Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { balcony, both, hall, lifts, pi, type TomsonCentre } from './space-shanghai-tomson-centre-kit';
import type { Vec3 } from './space-state';

// Both flights turn toward the glass entrance at their feet. A station
// controls the two tread edges, continuous stringers and sloping handrails.
const join = 3.17, run = .359, radius = 2.47, half = 1.147;
const z = -6.61, turn = join + run * 17;
const rise = (balcony - hall) / 27;
export function stairPoint(side: number, i: number, w=0): Point {
  if(i<=17) return [side*(join+run*i), z+w];
  const a=(i-17)*pi/20;
  return [side*(turn+(radius+w)*Math.sin(a)), z-radius+(radius+w)*Math.cos(a)];
}

function grandFlight(s: TomsonCentre, side: number) {
  const {m} = s;
  const p = (i:number,w:number,y:number):Vec3=>{
    const [x,z]=stairPoint(side,i,w);
    return [x,y,z];
  };
  const face=(b:Members,a:Vec3,u:Vec3,c:Vec3,d:Vec3)=>{
    if(side===1)b.quad(a,u,c,d); else b.quad(d,c,u,a);
  };
  const bottom=(i:number)=>Math.max(hall-.006,balcony-i*rise-.791);
  for(let i=0;i<27;i++){
    const y=balcony-rise*(i+1);
    face(m.cream,p(i,-half,y),p(i,half,y),p(i+1,half,y),p(i+1,-half,y));
    face(m.cream,p(i,-half,y),p(i,-half,y+rise),p(i,half,y+rise),p(i,half,y));
    m.sand.strut(p(i+1,-half,y-.021),p(i+1,half,y-.021),.034);
    const low=bottom(i), next=bottom(i+1);
    face(m.wall,p(i,-half,low),p(i+1,-half,next),p(i+1,half,next),p(i,half,low));
    for(const dir of both){
      const h=dir*half;
      const a=p(i,h,low),b=p(i,h,y),c=p(i+1,h,y),d=p(i+1,h,next);
      if (dir===-1)face(m.wall,a,b,c,d); else face(m.wall,d,c,b,a);
      if (i<23) {
        m.wall.strut(p(i,h,low+.094),p(i+1,h,next+.094),.106);
        m.cream.strut(p(i,h,low+.226),p(i+1,h,next+.226),.074);
      }
      const w=dir*(half-.059);
      m.ink.strut(p(i,w,y+rise+.937),p(i+1,w,y+.937),.074);
      m.brass.strut(p(i,w,y+rise+.884),p(i+1,w,y+.884),.029);
      for(const t of [.164,.69]) {
        const top=y+rise*(1-t)+.931;
        m.ink.strut(p(i+t,w,y),p(i+t,w,top),.032);
      }
    }
  }
  for(const dir of both) {
    const [x,cz]=stairPoint(side,27,dir*(half-.059));
    s.disc(m.ink,x,hall+.486,cz,.053,.987,8);
    s.disc(m.brass,x,hall+.969,cz,.081,.068,8);
  }
}

function gallery(s: TomsonCentre) {
  const {slab, m, box, disc} = s;
  const landing:Plan=Array.from({length:13},(_,i)=>{
    const x=join*(i/6-1);
    return [x,z-half-.518*(1-(x/join)**2)];
  });
  const rear=-4.563;
  const inside:Plan=[
    [-13.941,-19.23],[13.941,-19.23],[13.941,-5.633],[12.402,rear],
    [join,rear],[join,z+half],...landing.slice().reverse(),[-join,z+half],[-join,rear],[-12.402,rear],[-13.941,-5.633],
  ];
  const outer:Plan=[[-18.08,-19.75],[-14.42,-21.98],[14.42,-21.98],[18.08,-19.75],[18.08,4.275],[-18.08,4.275]];
  slab(m.wall,outer,balcony,.694,[inside]);
  for (const side of both) {
    box(m.sand,side*join,balcony+.512,z-half,.354,1.06,.354);
    box(m.ink,side*join,balcony+.063,z-half,.392,.121,.391);
    box(m.gold,side*join,balcony+1.075,z-half,.387,.052,.387);
    disc(m.ink,side*join,balcony+1.241,z-half,.044,.318,8);
    disc(m.lamp,side*join,balcony+1.409,z-half,.129,.175,10,.094);
    disc(m.brass,side*join,balcony+1.506,z-half,.141,.042,10);
  }
  for (let i=0;i<inside.length;i++){
    const [x0,z0] = inside[i], [x1,z1] = inside[(i+1)%inside.length];
    // Two gaps are the heads of the grand stairs.
    if(x0===x1 && Math.abs(x0)===join && Math.abs(z0-z1)>2)continue;
    const at=(t:number,h:number):Vec3=>[x0+(x1-x0)*t,balcony+h,z0+(z1-z0)*t];
    m.ink.strut(at(0,1.034),at(1,1.034),.067);
    m.brass.strut(at(0,.992),at(1,.992),.026);
    m.cream.strut(at(0,-.441),at(1,-.441),.095);
    m.wall.strut(at(0,-.622),at(1,-.622),.141);
    const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/.225);
    for (let j=0;j<n;j++){
      const b=j%4===0;
      m.ink.strut(at(j/n,0),at(j/n,1.032),b?.038:.026);
      if(b)m.brass.strut(at(j/n,.613),at(j/n,.717),.054);
    }
  }
}

function liftTreads(s: TomsonCentre) {
  const {slab,box,m} = s;
  // The five low risers are bowed outward, independent of the two side
  // flights. The lift landing runs below the central balcony.
  const arc=(n:number):Plan=>Array.from({length:17},(_,i)=>{
    const x=3.953*(i/8-1);
    return [x,-4.716-.336*n-.33*(1-(x/3.953)**2)];
  });
  for(let i=0;i<5;i++){
    const points=[...arc(5-i),...arc(4-i).reverse()];
    const y=hall+(lifts-hall)*(i+1)/5;
    slab(m.cream,points,y,y-hall+.003);
    for(let k=0;k<16;k++) {
      const [x,z]=points[k],[u,v]=points[k+1];
      m.sand.strut([x,y-.024,z],[u,y-.024,v],.031);
    }
  }
  slab(m.cream,[...arc(0),[3.953,8.575],[-3.953,8.575]],lifts,lifts-hall+.018);
  for(const side of both) {
    const x=side*4.39;
    box(m.ink,x,hall+.479,-5.7,1.084,.958,1.137);
    box(m.sand,x,3.001,-5.7,1.053,2.427,1.104);
    box(m.brass,x,4.227,-5.7,1.252,.137,1.235);
    box(m.gold,x,4.358,-5.7,1.417,.139,1.324);
    box(m.wall,x,4.526,-5.7,1.443,.225,1.37);
    box(m.brass,x,2.956,-6.267,.765,1.823,.044);
    box(m.lamp,x,2.956,-6.293,.662,1.72,.019);
    for(const u of [-.218,0,.218]) box(m.gold,x+u,2.956,-6.308,.017,1.73,.023);
    for(const y of [2.353,3.559]) box(m.gold,x,y,-6.324,.686,.024,.022);
  }
}

export function tomsonStairs(s: TomsonCentre) {
  for(const sign of both) grandFlight(s,sign);
  gallery(s);
  liftTreads(s);
}
