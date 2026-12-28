import type { Font } from 'three/addons/loaders/FontLoader.js';
import { localFace, roundedPlan, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { sportsVenue, at, blend, distance, ground, rise, type Surface, type V } from './space-shanghai-oriental-sports-kit';
import { concourse, crownAngle, crownOrigin, deck, endSeat, lowerBack, lowerLip, upperBack, upperFloor, upperLanding, upperLip } from './space-shanghai-oriental-sports-plan';

export function bowlVenue(lots: Lot, factory: MaterialFactory, font: Font) {
  const k=sportsVenue('Crown Indoor Stadium bowl',crownOrigin,crownAngle,lots,factory,font);
  const f=k.surface;
  const m={
    concrete:f('concrete risers',0x75767a,.05,.8,.291),
    lining:f('fan folding acoustic baffles',0xc7cbd3,.08,.79,.281),
    ink:f('rear acoustic lining',0x1a202b,.05,.78,.211),
    pan:f('seat cushions',0x404554,.01,.73,.303),
    charcoal:f('charcoal shells',0x222632,.027,.628,.327),
    grey:f('slate shells',0x575d6a,.029,.624,.314),
    ivory:f('pearl shells',0xd7d9db,.036,.575,.287),
    graphite:f('suspended trusses',0x282c34,.38,.48,.143),
    steel:f('painted rails',0xb9bfc2,.4,.38,.328),
    glass:regentGlass(f('suite screens and boards',0xabc5cb,.14,.176,.021)),
    plank:f('maple parquet',0xd1a060,.09,.43,.351),
    sapwood:f('light maple',0xe5bb80,.063,.431,.347),
    paint:f('painted lane',0x216596,.13,.455,.401),
    blue:f('sideline and protective pads',0x112f53,.107,.423,.392),
    chalk:f('court lines',0xf1f5f5,.05,.46,.446),
    orange:f('orange basket rings',0xe05f21,.298,.397,.49),
    timber:f('box seats',0x9c694b,.107,.54,.317),
    screen:galleryLight(f('scoreboard displays',0x103762,.132,.34,.635)),
    ticker:galleryLight(f('ribbon board highlights',0x36b1de,.14,.254,.771)),
    light:galleryLight(f('floodlight banks',0xf6faff,.083,.238,1.293)),
    gold:galleryLight(f('lounge downlights',0xffd8a5,.06,.31,1.037)),
  };
  return {...k,m};
}
export type Bowl = ReturnType<typeof bowlVenue>;

function stands(k: Bowl, high: boolean) {
  const {m,quad,band,stick}=k;
  const front=high?upperLip:lowerLip, rear=high?upperBack:lowerBack;
  const bottom=high?upperFloor:ground, top=high?upperLanding:deck;
  const rows=high?15:22, riseCount=high?3:2;
  const rowH=(top-bottom)/rows;
  for (let i=0;i<rear.length;i++) {
    const p=(row: number,t: number,h: number) =>
      blend(endSeat(front,i,h,t),endSeat(rear,i,h,t),row/rows);
    const breadth=(r: number) => distance(p(r,0,0),p(r,1,0));
    const aisle=(r: number,side: number,y: number) => p(r,.5+side*.843/breadth(r),y);
    for (let r=0;r<rows;r++) {
      const low=bottom+rowH*r, h=low+rowH;
      for (let j=0;j<riseCount;j++) {
        const a=r+j/riseCount,b=r+(j+1)/riseCount;
        const y=low+(j+1)*rowH/riseCount;
        const l=aisle(a,-1,y), q=aisle(a,1,y);
        band(m.concrete,q,l,[0,-rowH/riseCount,0]);
        quad(m.concrete,l,q,aisle(b,1,y),aisle(b,-1,y));
        if (j===0 && r%3===0) {
          const aa=aisle(a+.05,-1,y), bb=aisle(a+.05,1,y);
          quad(m.ivory,rise(l,.008),rise(q,.008),rise(bb,.008),rise(aa,.008));
        }
      }
      // The two banks of seats terminate against continuous aisle cheeks.
      // Independent back shells retain the irregular grey/ivory pattern.
      for (const s of [-1,1]) {
        const side=(r: number,u: number,h: number) =>
          blend(aisle(r,s,h),p(r,(s+1)/2,h),u);
        const panel=(mat: Surface, a: number, h1: number, b: number, h2: number) =>
          quad(mat,side(a,0,h1),side(a,1,h1),side(b,1,h2),side(b,0,h2));
        const pad=h+.424;
        panel(m.pan,r,low,r,pad-.055);
        panel(m.pan,r,pad-.055,r+.613,pad);
        panel(m.ink,r+.613,pad,r+1,h);
        const l=side(r,0,low),q=side(r+1,0,h);
        quad(m.pan,l,rise(l,rowH+.369),side(r+.613,0,pad),q);
        const count=Math.max(2,Math.floor((breadth(r+.61)/2-.843)/.528));
        for (let n=0;n<count;n++) {
          const wave=Math.sin(5.47*i+.39*n+.517*r)+Math.cos(.744*n-.314*r+.8*s);
          const d=(Math.sin(39*i+13.08*n+9.671*r+s)*4593.13)%1;
          const value=.52*wave+d;
          const shell=value>(high?1.19:.92) ? m.ivory : value>.015 ? m.grey : m.charcoal;
          const a=(n+.029)/count, b=(n+.971)/count;
          quad(shell,side(r+.57,a,pad-.061),side(r+.57,b,pad-.061),
            side(r+.701,b-.064/count,pad+.424),side(r+.701,a+.064/count,pad+.424));
        }
      }
    }
    if (high) {
      const a=p(0,0,bottom), b=p(0,1,bottom);
      band(m.ink,rise(a,-.557),rise(b,-.557),[0,.756,0]);
      band(m.glass,rise(a,.196),rise(b,.196),[0,.944,0]);
      stick(m.steel,rise(a,1.14),rise(b,1.14),.083,.085,false);
      for (const t of [0,.25,.5,.75]) {
        const q=blend(a,b,t);
        stick(m.steel,rise(q,.08),rise(q,1.126),.066);
      }
    }
  }
}

function skyboxes(k: Bowl) {
  const {m,stick,quad,band}=k;
  const face=localFace(0,0,0), n=36;
  const inner=roundedPlan(face,42.19,27.98,4.55,n);
  const back=roundedPlan(face,53.28,37.65,4.36,n);
  const base=deck+3.84, top=upperFloor-.461;
  k.plate(m.ink,back,base,[inner]);
  k.plate(m.graphite,upperBack,top,[upperLip]);
  k.wall(m.ink,back,base,top);
  for (let i=0;i<n;i++) {
    const a=at(inner[i],base), b=at(inner[(i+1)%n],base), h=top-base;
    const c=at(back[i],base), d=at(back[(i+1)%n],base);
    band(m.ink,a,c,[0,h,0]);
    band(m.glass,rise(a,.831),rise(b,.831),[0,h-.831,0]);
    band(m.graphite,rise(a,-.695),rise(b,-.695),[0,1.56,0]);
    const outward: V=[(a[0]-c[0])*.003,0,(a[2]-c[2])*.003];
    const front=(p: V,t: number): V => [p[0]+outward[0],base+t,p[2]+outward[2]];
    quad(m.screen,front(a,-.643),front(a,.214),front(b,.214),front(b,-.643));
    const tickA=front(blend(a,b,.035),.136),tickB=front(blend(a,b,.9),.136);
    stick(i%4?m.ticker:m.light,tickA,tickB,.054,.052,false);
    stick(m.steel,rise(a,.8),rise(b,.8),.193,.076,false);
    for (const t of [0,.333,.667]) {
      const p=blend(a,b,t);
      stick(m.graphite,rise(p,.811),rise(p,h),.122,.099);
    }
    const line=(t: number,y: number) => rise(blend(blend(a,b,t),blend(c,d,t),.236),y);
    stick(m.gold,line(.171,h-.24),line(.832,h-.24),.156,.052);
    stick(m.timber,line(.161,.92),line(.84,.92),1.1,.125);
    for (const t of [.2,.4,.6,.8]) {
      const p=blend(blend(a,b,t),blend(c,d,t),.33);
      stick(m.timber,p,rise(p,1.236),.7,.68);
    }
  }
}

export function crownStands(k: Bowl) {
  const {m,stick,band}=k;
  stands(k,false);
  stands(k,true);
  skyboxes(k);
  k.plate(m.concrete,concourse,upperLanding,[upperBack]);
  k.plate(m.ink,concourse,upperLanding-.37,[upperBack]);
  for (let i=0;i<concourse.length;i++) {
    const a=at(upperBack[i],upperLanding), b=at(upperBack[(i+1)%concourse.length],upperLanding);
    band(m.ink,rise(a,-.37),rise(b,-.37),[0,.37,0]);
    const p=at(concourse[i],upperLanding+3.7), q=at(concourse[(i+1)%concourse.length],upperLanding+3.7);
    stick(m.steel,p,q,.308,.234,false);
  }
}
