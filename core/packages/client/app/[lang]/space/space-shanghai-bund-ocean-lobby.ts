import { front, length, localFace, type Plan, type Point } from './space-shanghai-block';
import { balcony, entry, pi, plan, signs, soffit, type Ocean } from './space-shanghai-bund-ocean-kit';
import { cornerGroup, downlights, lifts, lounge, table } from './space-shanghai-bund-ocean-rooms';
import { oceanVessel } from './space-shanghai-bund-ocean-vessel';
import type { Vec3 } from './space-state';

const head = -4.23, foot=-12.54, escalatorX=-7.29;
const opening:Plan=[[-9.57,-14.42],[9.57,-14.42],[9.57,head],[-9.57,head]];

function escalators(k:Ocean) {
  const {m,box} = k;
  const n=25, rise=(balcony-entry)/n, tread=(head-foot)/n;
  for (const s of signs) {
    const x=escalatorX+s*.698, a=x-.562,b=x+.562;
    box(m.sash,x,entry+.015,foot-.514,1.118,.027,.987);
    for(let j=0;j<n;j++) {
      const z=foot+tread*j, y=entry+rise*(j+1);
      m.sash.quad([a,y,z],[a,y,z+tread],[b,y,z+tread],[b,y,z]);
      m.dark.quad([a,y-rise,z],[a,y,z],[b,y,z],[b,y-rise,z]);
      m.brass.quad([a,y+.003,z+.012],[a,y+.003,z+.04],[b,y+.003,z+.04],[b,y+.003,z+.012]);
    }
    const ab:[number,number][]=[[foot,entry],[head,balcony],[head,balcony-.67],[foot,entry-.07]];
    for(const t of signs) {
      const edge=x+t*.563;
      const p=(i:number):Vec3=>[edge,ab[i][1],ab[i][0]];
      m.silver.quad(p(0),p(1),p(2),p(3));
      const rail=x+t*.611, join=entry+1.037;
      const path:Vec3[]=[[rail,entry+.162,foot-.892],[rail,join-.139,foot-.928],[rail,join,foot-.785],
        [rail,join,foot],[rail,balcony+.953,head],[rail,balcony+.953,head+.742],
        [rail,balcony+.787,head+.908],[rail,balcony+.137,head+.916]];
      m.dark.chain(path,.093);
      m.glass.quad([rail,entry,foot],path[3],path[4],[rail,balcony,head]);
      m.glass.quad(path[0],path[2],path[3],[rail,entry,foot]);
      m.glass.quad(path[4],path[5],path[7],[rail,balcony,head]);
      m.silver.strut([rail,entry+.134,foot],[rail,balcony+.083,head],.141);
      for (const z of [foot-.532,head+.531]) {
        const base=z<foot?entry:balcony;
        box(m.silver,rail,base+.095,z,.116,.201,1.047);
      }
    }
    m.silver.quad([a,entry-.07,foot],[b,entry-.07,foot],[b,balcony-.67,head],[a,balcony-.67,head]);
  }
  const guard=(a:Point,b:Point)=>{
    const f=front(a,b), w=length(a,b), count=Math.ceil(w/1.736);
    k.sheet(m.glass,f,w,balcony,balcony+1.061);
    k.part(m.sash,f,0,balcony+.076,0,w,.143,.117);
    k.part(m.brass,f,0,balcony+1.074,0,w,.061,.091);
    k.part(m.lamp,f,0,balcony-.156,.029,w,.04,.048);
    for (let i=0;i<count;i++) k.part(m.silver,f,w*((i+.5)/count-.5),balcony+.52,0,.06,1.058,.067);
  };
  guard(opening[0],opening[1]); guard(opening[1],opening[2]);
  guard(opening[2],[escalatorX+1.37,head]); guard([escalatorX-1.37,head],opening[3]); guard(opening[3],opening[0]);
}

function concierge(k:Ocean) {
  const {m,box,part,label,plant,floor} = k;
  const z=-5.519,x=6.108;
  const wall=localFace(x,z,pi);
  box(m.walnut,x,entry+1.651,z,6.222,3.302,.271);
  for (let j=-18;j<=18;j++) {
    part(j%7===0?m.brass:m.walnut,wall,j*.164,entry+1.679,.171,.089,3.189,.159);
  }
  part(m.stone,wall,0,entry+2.039,.232,4.843,1.89,.134);
  part(m.brass,wall,0,entry+2.972,.311,4.872,.035,.047);
  label(m.cobalt,wall,'COSCO SHIPPING',[0,entry+1.783,.311],3.424,.236,.037);
  for(let j=-1;j<=1;j++) {
    const wave=Array.from({length:17},(_,i)=>wall((i-8)*.121,entry+2.245+.062*j+.054*Math.sin(i*.589),.338));
    m.display.chain(wave,.035);
  }
  m.brass.chain([wall(-.956,entry+2.538,.343),wall(-.233,entry+2.497,.343),
    wall(.313,entry+2.453,.343),wall(.753,entry+2.636,.343)],.072);
  const curve=(u:number,r:number):Point=>[x+r*Math.sin(u),-2.448-r*Math.cos(u)];
  const rim=(r:number)=>Array.from({length:25},(_,i)=>curve((i-12)*.044,r));
  const desk=(r:number,d:number)=>[...rim(r),...rim(r-d).reverse()];
  floor(m.dark,desk(5.936,.74),entry,.116);
  floor(m.walnut,desk(6.017,.852),entry+.103,.88);
  floor(m.brass,desk(6.044,.087),entry+.184,.049);
  floor(m.lamp,desk(6.049,.046),entry+.857,.051);
  floor(m.stone,desk(6.117,.977),entry+.963,.108);
  for(let i=-14;i<=14;i++) {
    const a=i*.036, [u,v]=curve(a,6.025);
    box(m.brass,u,entry+.522,v,.027,.566,.026,a);
  }
  for (const sign of signs) {
    const [u,v]=curve(.253*sign,5.567);
    const display=localFace(u,v,pi+.253*sign);
    part(m.sash,display,0,entry+1.218,0,.069,.322,.076);
    part(m.dark,display,0,entry+1.351,0,.644,.36,.066);
    part(m.display,display,0,entry+1.351,-.037,.604,.324,.013);
    part(m.silver,display,0,entry+1.358,.042,.119,.028,.023);
    plant(x+sign*3.51,entry,-6.65,.878);
  }
  // The turnstile islands leave the central lane and the ends open.
  for(const s of signs) {
    const u=s*1.216;
    box(m.sash,u,entry+.486,-4.249,.277,.971,1.392);
    box(m.silver,u,entry+.98,-4.249,.296,.094,1.413);
    box(m.dark,u,entry+1.034,-4.693,.218,.024,.423);
    box(m.opal,u,entry+1.05,-4.766,.158,.02,.036);
    box(m.brass,u,entry+.319,-4.956,.207,.562,.027);
  }
}

function atrium(k:Ocean) {
  const {m,box} = k;
  const z=-10.188;
  const dial=(r:number,t:number,h=entry+.006):Vec3 => [r*Math.sin(t),h,z+r*Math.cos(t)];
  for(let i=0;i<64;i++) {
    const t=i*pi/32,next=(i+1)*pi/32;
    for(const [inner,outer] of [[1.751,1.789],[2.085,2.235],[2.273,2.311]]) {
      const finish=inner===2.085 ? m.leather : m.brass;
      finish.quad(dial(inner,t),dial(outer,t),dial(outer,next),dial(inner,next));
    }
    const r=i%8===0 ? 1.803 : i%2===0 ? 1.898 : 1.991;
    m.brass.triangle(dial(r,t),dial(2.061,t-.018),dial(2.061,t+.018));
  }
  for(let j=0;j<8;j++) {
    const t=j*pi/4, p=dial(j%2?1.229:1.659,t);
    m.brass.triangle(dial(0,0),dial(.391,t-pi/8),p);
    m.leather.triangle(dial(0,0),p,dial(.391,t+pi/8));
  }
  // A group of stepped brass hoops hangs from thin tension rods.
  for (let j=0;j<4;j++) {
    const r=2.631-j*.49, h=6.894-j*.619;
    const levels=(i:number)=>.229*Math.sin(pi*i/9+j*.61);
    const points=Array.from({length:36},(_,i)=>dial(r,i*pi/18,h+levels(i)));
    m.brass.chain(points,.093,4,true);
    for (let i=0;i<points.length;i++) {
      const a=points[i],b=points[(i+1)%points.length];
      const p:Vec3=[a[0],a[1]-.087,a[2]], q:Vec3=[b[0],b[1]-.087,b[2]];
      m.lamp.strut(p,q,.087);
      if (i%9===0) m.sash.strut(a,[a[0],soffit,a[2]],.022);
    }
  }
  for(let j=0;j<5;j++) for(const sign of signs) {
    const x=sign*(3.83+j*1.096);
    box(m.walnut,x,soffit-.086,-9.658,.124,.172,9.154);
    box(m.lamp,x,soffit-.181,-9.658,.072,.027,9.028);
  }
}

export function oceanLobby(k:Ocean) {
  const {floor,m,cylinder,box,plant} = k;
  floor(m.stone,plan,0,entry);
  floor(m.stone,plan,balcony-.267,.267,[opening]);
  lifts(k,entry,balcony-entry-.267);
  lifts(k,balcony,soffit-balcony);
  escalators(k);
  concierge(k);
  oceanVessel(k);
  atrium(k);
  for(const [x,z] of [[-10.536,-13.062],[10.536,-13.062],[-10.536,-4.092],[10.536,-4.092],[-10.536,5.655],[10.536,5.655],[-3.746,12.241],[5.604,12.241]]) {
    cylinder(m.stone,x,soffit/2,z,.424,soffit,.437,16);
    for(const y of [entry,balcony]) {
      cylinder(m.plinth,x,y+.111,z,.459,.226,.469,16);
      cylinder(m.brass,x,y+.238,z,.462,.052,.462,16);
      cylinder(m.brass,x,y+3.539,z,.524,.142,.472,16);
    }
  }
  for (const y of [entry,balcony]) {
    const ceiling=y===entry?balcony-.267:soffit;
    cornerGroup(k,8.887,y,9.551,1);
    cornerGroup(k,-6.46,y,9.214,-1);
    for(const sign of signs) {
      const x=sign*8.42;
      for(const z of [1.43,10.96]) downlights(k,x,ceiling,z,4,2.923);
      for(const z of [-12.51,-8.014,-4.331]) downlights(k,sign*12.413,ceiling,z,2,2.039);
      plant(sign*12.473,y,1.318,1.458);
      plant(sign*6.714,y,4.559,1.044);
      for (const offset of [-.146,.146]) {
        box(offset<0?m.plinth:m.brass,sign*(2.338+offset),y+.007,5.031,offset<0?.166:.046,.013,19.291);
      }
      lounge(k,sign*11.925,y,-8.937,pi);
      lounge(k,sign*11.925,y,-11.769,0);
      table(k,sign*11.925,y,-10.304);
    }
    // Only the southeast corner has the full square bay for this sideboard.
    box(m.walnut,12.371,y+.321,14.238,3.752,.636,.791);
    box(m.stone,12.371,y+.669,14.238,3.868,.088,.923);
    plant(12.632,y+.715,14.239,.851);
    box(m.brass,0,y+.007,14.732,5.011,.015,.069);
    for (const z of [7.631,13.399]) downlights(k,0,ceiling,z,2,1.872);
  }
}
