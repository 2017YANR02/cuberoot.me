import { front, length, localFace, type Plan, type Point } from './space-shanghai-block';
import { screen } from './space-shanghai-advert';
import type { Vec3 } from './space-state';
import type { Atrium } from './space-shanghai-super-brand-kit';
import {
  avenue, both, boulevard, cinemaEnd, cinemaWell, court, deck, doorZ, edge, entryR, entryX, escRun, familyEnd,
  levels, lightwell, neck, passage, plenum, publicPlate, stepsWell, upperX,
} from './space-shanghai-super-brand-plan';

const railHeight=1.127;
const at=([x,z]:Point,y:number):Vec3=>[x,y,z];
const raised=([x,y,z]:Vec3,h:number):Vec3=>[x,y+h,z];

// The same open-sided rail follows the rings, straight end returns and
// inclined bridges. Interpolate the mountings along the actual incline.
function guard({m}:Atrium,a:Vec3,b:Vec3) {
  const count=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/2.16);
  m.glass.quad(raised(a,.086),raised(a,1.096),raised(b,1.096),raised(b,.086));
  m.metal.strut(raised(a,railHeight),raised(b,railHeight),.085,4,.066);
  m.charcoal.strut(raised(a,.071),raised(b,.071),.099,4,.136);
  for(let i=0;i<count;i++){
    const u=(i+.44)/count;
    const pt:Vec3=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];
    m.metal.strut(raised(pt,.066),raised(pt,1.118),.047);
  }
}

function rim(k:Atrium,a:Point,b:Point,y:number,railed=true) {
  // Orient each flat casting toward the open court. Stand the light strip
  // and satin trim just proud of the cut edge, clear of the slab face.
  const f=front(b,a),r=length(a,b)*.5;
  k.pane(k.m.paint,f,-r,r,y-deck,y-.005,.023);
  k.pane(k.m.warm,f,-r,r,y-.299,y-.252,.033);
  k.pane(k.m.gold,f,-r,r,y-.072,y-.031,.035);
  if(railed)guard(k,at(a,y),at(b,y));
}

function ring(k:Atrium,i:number) {
  const plan=court(i),y=levels[i];
  for(let j=0;j<plan.length;j++){
    const a=plan[j],b=plan[(j+1)%plan.length];
    // Both runs terminate on the two flat slab returns.
    const end=Math.abs(a[1])===escRun && b[1]===a[1];
    rim(k,a,b,y,!end);
    if(j<16){
      const p=(t:number,r:number,h:number):Vec3=>[
        .9+(a[0]+(b[0]-a[0])*t-.9)*r, y-deck-h,
        (a[1]+(b[1]-a[1])*t)*r,
      ];
      // Curving light slot and paired downlights follow each changing
      // soffit. They terminate before the straight escalator returns.
      k.m.warm.quad(p(0,1.048,.011),p(1,1.048,.011),p(1,1.057,.011),p(0,1.057,.011));
      for(const t of [.293,.707]) {
        k.m.lamp.quad(p(t-.048,1.125,.017),p(t+.048,1.125,.017),
          p(t+.048,1.135,.017),p(t-.048,1.135,.017));
      }
    }
  }
}

const last=avenue.length-1;
function link(i:number,j:number,side:number):Vec3 {
  const z=avenue[j],f=(z-avenue[0])/(avenue[last]-avenue[0]);
  const lower=i<4;
  const bend=(i%2?1:-1)*(i===2?.414:lower?1.18:3.16);
  // Golden Boulevard's listed event zone is 67.15 by 9.74 m. The
  // section is skewed to the roof, so widen the X spans on its bend.
  const width=i===2?[4.87,5.168,5.49,5.612,5.62,5.78,5.844][j]:
    lower?2.035+(j===3?.91:0):1.688+(j===3?.434:0);
  const [x,v]=boulevard(j,(2*f-1)*bend+width*side);
  const elevation=lower?[0,.172,.402,.49,.628,.846,1][j]:f;
  return [x,levels[i]+elevation*(levels[i+1]-levels[i]),v];
}

// The documented 3F and 4F inclined promenade is broader than the three
// higher crossings. Each is the visible walkable deck, not a helper plane.
function crossing(k:Atrium,i:number) {
  const {m}=k;
  if(i===2){
    // Finish both level aprons in the same inlaid stone, using the
    // existing flat plates as their walk surface.
    for(const j of [0,last]){
      const start=link(2,j,-1),end=link(2,j,1);
      const x=j===0?.61:28.686,z=j===0?-15.81:-75.5;
      const border=(t:number)=>[start[0]+(end[0]-start[0])*t,x+(t-.5)*(j===0?9.74:11.697)];
      for(const side of both){
        const p=(t:number,d:number,h:number):Vec3=>{
          const a=border(side<0?t:1-t);
          return [a[d],start[1]+h,d===0?start[2]:z];
        };
        m.gold.quad(p(.039,0,.007),p(.116,0,.007),p(.116,1,.007),p(.039,1,.007));
        m.charcoal.quad(p(.131,0,.008),p(.144,0,.008),p(.144,1,.008),p(.131,1,.008));
      }
    }
  }
  for(let j=1;j<=last;j++){
    const a=link(i,j-1,-1), b=link(i,j-1,1), c=link(i,j,1),d=link(i,j,-1);
    const bottom=(p:Vec3)=>raised(p,-.29);
    m.stone.quad(a,b,c,d);
    if(i===2){
      // Brass borders and inset rectangular tesserae follow the changing
      // width of the Golden Boulevard right up to its level landings.
      const tile=(s:number,t:number,drop:number):Vec3=>[
        (a[0]+(b[0]-a[0])*s)*(1-t)+(d[0]+(c[0]-d[0])*s)*t,
        a[1]+(d[1]-a[1])*t+drop,a[2]+(d[2]-a[2])*t,
      ];
      for(const side of [0,1]){
        const stripe=(m:typeof k.m.gold,l:number,r:number,v:number,w:number,h:number)=>{
          const x=side===0?l:1-r,y=side===0?r:1-l;
          m.quad(tile(x,v,h),tile(y,v,h),tile(y,w,h),tile(x,w,h));
        };
        stripe(m.gold,.039,.116,0,1,.007);
        stripe(m.charcoal,.131,.144,0,1,.008);
        for(let n=0;n<8;n++){
          const t=(n+.17)/8;
          stripe(n%3?m.timber:m.tread,.048,.104,t,t+.067,.011);
          stripe(m.gold,.057,.077,t+.017,t+.045,.014);
        }
      }
    }
    m.soffit.quad(bottom(d),bottom(c),bottom(b),bottom(a));
    for(const [l,r] of [[a,d],[c,b]]){
      m.gold.quad(l,r,bottom(r),bottom(l));
      m.warm.strut(raised(l,-.227),raised(r,-.227),.048);
      guard(k,l,r);
    }
  }
}

function lane(k:Atrium,i:number){
  const y=levels[i];
  for(const side of both){
    for(let j=1;j<=last;j++){
      const a=edge(j-1,side),b=edge(j,side);
      if(side<0)rim(k,a,b,y);
      else rim(k,b,a,y);
    }
  }
  for(const j of [0,last]){
    const a=edge(j,-1),b=edge(j,1),id=j===0?i:i-1;
    const gap=id>=2&&id<=6;
    const f=(a:Point,b:Point)=>j===0?rim(k,b,a,y):rim(k,a,b,y);
    if(!gap)f(a,b);
    else {
      const l=link(id,j,-1),r=link(id,j,1);
      f(a,[l[0],l[2]]);f([r[0],r[2]],b);
    }
  }
  if(i>=2&&i<=6)crossing(k,i);
}

function columns(k:Atrium) {
  const {m,drum}=k;
  // The round, gold-striped pillars frame the drum and continue alongside
  // the galleries. The corridor is deliberately offset at the upper entry.
  const posts:Plan=[[-16.76,-8.73],[-16.8,8.45],[-6.97,17.38],[12.42,14.17],
    [17.78,4.12],[16.91,-8.4],[9.6,-16.42],[-6.8,-17.62],
    [-10.38,-29.6],[13.07,-29.66],[-1.65,-47.2],[23.66,-47.49],
    [7.16,-61.8],[32.73,-61.86]];
  for(const [i,[x,z]] of posts.entries()) {
    const r=i<8?.617:.483,n=i<8?14:12;
    drum(m.paint,x,z,levels[0]-.017,plenum-levels[0]-.042,r,r,20,true);
    for(let j=0;j<8;j++){
      const t=j*Math.PI/4;
      const line=(y:number):Vec3=>[x+r*Math.sin(t),y,z+r*Math.cos(t)];
      m.gold.strut(line(levels[0]+.04),line(plenum-.11),.046);
    }
    for(const [j,y] of levels.entries()){
      const soffit=j===7?plenum-.08:levels[j+1]-deck;
      drum(m.gold,x,z,y+.003,.138,r+.058,r+.032,n,true);
      drum(m.metal,x,z,soffit-.25,.247,r+.045,r+.237,n,true);
      drum(m.warm,x,z,soffit-.282,.037,r+.052,r+.052,n,true);
    }
  }
}

function diffuser(k:Atrium) {
  const {m,circle,drum}=k;
  // The solid drum above carries the air handlers. A luminous segmented
  // bowl beneath it is independent of the genuine glass roof further west.
  const profile=[[.95,36.42],[3.3,36.39],[7.76,36.279],[10.99,36.086],[13.3,35.734]];
  const centre=1.51;
  const p=(i:number,j:number):Vec3=>{
    const [r,y]=profile[i],a=2*Math.PI*j/40;
    return [centre+r*Math.cos(a),y,r*Math.sin(a)];
  };
  for(let j=0;j<40;j++)for(let i=1;i<profile.length;i++){
    const a=p(i-1,j),b=p(i,j),c=p(i,j+1),d=p(i-1,j+1);
    const surface=(i===4?m.paint:m.sky);
    surface.quad(a,b,c,d);
    if(j%2===0||i>=3)m.gold.strut(raised(a,-.027),raised(b,-.027),.098);
  }
  for(const [r,y] of profile){
    drum(m.metal,centre,0,y-.082,.111,r+.011,r+.011,40,true);
    circle(m.warm,centre,0,y-.081,r+.062,.139,40);
  }
  drum(m.lamp,centre,0,36.3,.126,.946,.946,40);
  drum(m.paint,centre,0,35.708,.862,13.29,13.29,40,true);
  // Indirect ring outside the lip closes the low ceiling return.
  circle(m.paint,centre,0,35.714,13.94,.681,40);
  drum(m.paint,centre,0,35.715,.848,13.937,13.937,40,true);
  circle(m.warm,centre,0,35.704,13.815,.075,40);
}

function roof(k:Atrium){
  const {m,slab}=k;
  const ring=lightwell(-.044),h=36.526;
  slab(m.soffit,publicPlate(7),h+.08,.08,[ring,cinemaWell()]);
  // Carry the stone reveals through the roof thickness. The old steel
  // framing and vented sides are already present in the exterior.
  for(let j=0;j<ring.length;j++){
    const a=ring[j],b=ring[(j+1)%ring.length];
    m.paint.quad(at(a,h),at(b,h),at(b,37.44),at(a,37.44));
    m.metal.strut(at(a,h),at(b,h),.117);
    m.gold.strut(at(a,37.42),at(b,37.42),.164);
  }
  for(let j=1;j<last;j++){
    const a=edge(j,-1),b=edge(j,1);
    m.paint.strut(at(a,36.399),at(b,36.399),.212,4,.249);
    m.warm.strut(at(a,36.27),at(b,36.27),.087);
  }
  diffuser(k);
}

export function galleryPlates(k:Atrium){
  const {m,slab,box}=k;
  for(const [i,y] of levels.entries()){
    const holes=i===0?[]:[court(i),lightwell()];
    if(i===4)holes.push(stepsWell);
    slab(m.stone,publicPlate(i),y,i===0?.044:deck,holes);
    if(i) {
      ring(k,i);
      lane(k,i);
    }
    if(passage(i)){
      const x=entryX(i),ceiling=levels[i+1]-deck;
      const start=i===0?familyEnd:cinemaEnd;
      box(m.soffit,[x,ceiling+.092,(start+doorZ)/2],[entryR(i)*2,.184,doorZ-start]);
      const d=i===0?.031:.064;
      box(m.charcoal,[i===0?x+1.525:upperX,y-d*.5+.006,doorZ-.086],
        [i===0?2.892:1.823,d,.693]);
    }
  }
  box(m.soffit,[0,levels[5]-deck+.093,(neck+cinemaEnd)/2],[31.5,.186,cinemaEnd-neck]);
  columns(k);
  roof(k);
  // Published 15.5 by 9.7 m transparent display position is approximate.
  // Preserve uninterrupted walking space below it and behind it.
  const facade=localFace(1.01,12.584,Math.PI);
  screen(k.g,facade,0,19.395,15.5,9.7,.094,m.belt.material,m.screen.material,2);
  for(const u of [-6.49,6.49]){
    for(const y of [14.684,19.241,23.702]){
      m.metal.strut(facade(u,y-.122,-.044),facade(u,y-.122,-2.63),.116);
    }
  }
}
