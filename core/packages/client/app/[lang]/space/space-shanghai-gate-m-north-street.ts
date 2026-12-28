import { front, length, sides, wordmark, type Plan, type Point } from './space-shanghai-block';
import { factoryGrade as grade } from './space-shanghai-gate-m-plan';
import { northBeds, northDeck, northFlight, northGallery as gallery, northPlan, northPoint,
  northRect, northRise, northRun } from './space-shanghai-gate-m-north-plan';
import { tree } from './space-shanghai-planting';
import type { NorthKit } from './space-shanghai-gate-m-north';
import type { Vec3 } from './space-state';

// Landscape masterplan by JCFO / THLA, as built:
// https://mooool.com/gate-m-west-bund-dream-center-by-tianhua-landscape.html
// The gallery steps and outdoor seating between nice rice and Tapa Tapa:
// https://sh.people.com.cn/n2/2024/1022/c134768-41016532.html
// https://www.ellechina.com/fashion/news/a62400376/gate-m-grand-opening/
const point = (u: number, y: number, v: number): Vec3 => {
  const [x,z]=northPoint(u,v);
  return [x,y,z];
};

function galleryLink(k: NorthKit, ring: Plan, j: number) {
  const {m,slab,paint}=k;
  const fascia = j===0 || j===3 ? paint.web : paint.jade;
  const bottom=gallery-1.106;
  slab(fascia,ring,bottom,gallery-.133);
  slab(m.granite,ring,gallery-.133,gallery);
  sides(ring,(a,b,i,w)=>{
    // Bridge ends butt into the two plinths. Leave the rail and trim open
    // across these shared edges and at the head of the flight.
    const link = j>=2;
    if (link && i%2!==0) return;
    const f=front(a,b),r=w/2;
    m.base.strut(f(-r,bottom-.066,-.189),f(r,bottom-.066,-.189),.557,4,.128);
    m.sill.strut(f(-r,bottom+.025,.019),f(r,bottom+.025,.019),.063,4,.064);
    m.light.strut(f(-r,bottom-.133,-.232),f(r,bottom-.133,-.232),.066,4,.037);
    if (link) {
      k.barrier([a,b],gallery);
      const n=Math.ceil(w/2.131);
      for(let q=0;q<n;q++){
        const u=(q+.5)*w/n-r;
        m.sill.strut(f(u,bottom-.086,-.327),f(u,bottom-.086,-1.47),.119,4,.159);
      }
      // Signage switches order on the reverse face.
      const labels=j===2 ? ['5','6'] : j===3 ? ['3','5'] : ['4','6'];
      const swap=(j===2)===(i===0);
      for (let t=0;t<2;t++) {
        const dir=t===0?-1:1;
        const u=dir*1.161,y=gallery-.588;
        wordmark(k.g,f,k.font,labels[swap?1-t:t],[u,y,.011],.317,.444,m.sign.material,{weight:0,depth:.045,curveSegments:2});
        wordmark(k.g,f,k.font,'NO',[u+.302,y+.074,.011],.217,.122,m.chalk.material,{weight:0,depth:.043,curveSegments:1});
        for (const s of [-1,1]) m.sign.strut(f(dir*.695,y,.048),f(dir*.548,y+s*.121,.048),.038);
      }
      m.sign.strut(f(-.67,gallery-.588,.048),f(.67,gallery-.588,.048),.034);
    }
  });
}

function galleries(k: NorthKit) {
  northDeck.forEach((ring,i)=>galleryLink(k,ring,i));
  // The rails belong to the exposed gallery edges, not to the areas where
  // the metal veil and the upper storeys run down to the slab.
  const six=northDeck[1];
  k.barrier(six.slice(2,5),gallery);
  k.barrier(six.slice(5,8),gallery);
  k.barrier(six.slice(8,14),gallery);
  k.barrier(northPlan([[4,31.01],[4,8.94]]),gallery);
  k.barrier(northPlan([[4,5.11],[4,3.26]]),gallery);
  k.barrier(northPlan([[-53.92,9.45],[-53.92,4.65]]),gallery);
  k.barrier(northPlan([[-19.94,4.65],[-12.72,4.65],[-12.72,5.11]]),gallery);
  // The columns sit inside the returns at the edge of the deep overhang.
  for(const [x,z] of [[6.13,5.25],[18.51,5.25],[23.91,6.37],[24.37,16.05],[31.34,5.12],
    [31.34,15.97],[21.93,28.73],[34.47,34.95],[50.04,34.95],[-15.11,7.08],[-51.72,7.02]]){
    const base=northPoint(x,z);
    k.drum(k.paint.web,base,grade,gallery-1.102,.281,10);
    k.drum(k.m.base,base,grade,grade+.176,.34,10);
  }
  for(const [x,z] of [[16.13,7.04],[19.09,24.51],[22.87,23.86],[32.18,6.39]]){
    k.drum(k.paint.plaster,northPoint(x,z),gallery,11.119,.254,10);
  }
  // The bridge to No. 3 terminates at the second-floor entrance. The
  // other links open onto terraces, clear of the continuous shop glazing.
  const f=front(northPoint(-27.16,-7.54),northPoint(-23.59,-7.54));
  const {m,strip}=k;
  strip(m.reveal,f,-1.745,1.745,gallery+.023,gallery+3.689,.097);
  strip(m.shop,f,-1.607,1.607,gallery+.105,gallery+3.223,.127,0,0,2,1);
  strip(m.glass,f,-1.602,1.602,gallery+.127,gallery+3.218,.199);
  for (const u of [-1.641,0,1.641]) m.sill.strut(f(u,gallery,.213),f(u,gallery+3.271,.213),.067);
  for (const sign of [-1,1]) m.copper.strut(f(sign*.147,gallery+.916,.308),f(sign*.147,gallery+1.915,.308),.053);
  m.sill.strut(f(-1.751,gallery+3.389,.436),f(1.751,gallery+3.389,.436),.779,4,.211);
  m.light.strut(f(-1.684,gallery+3.275,.626),f(1.684,gallery+3.275,.626),.043);
}

function stairs(k: NorthKit) {
  const {m,paint,slab}=k;
  const {head,left,right,steps}=northFlight;
  for(let i=0;i<steps;i++){
    const a=head+northRun(i),b=head+northRun(i+1),y=northRise(i);
    const tread=northRect(a,left,b,right);
    slab(m.granite,tread,grade-.04,y);
    m.sill.strut(point(b-.043,y+.006,left+.049),point(b-.043,y+.006,right-.049),.037,4,.012);
    for(const s of [-1,1]){
      const z=s<0?left:right;
      if(i%2===0) m.light.strut(point(b+.011,y-.076,z-s*.36),point(b+.011,y-.076,z-s*.129),.037,4,.038);
    }
    if(i%3===0) {
      // Three risers per seat. Keep the wider central walk and the
      // intermediate landing continuous between the two dining terraces.
      for(const s of [-1,1]){
        const z=s<0?left+.914:right-.914;
        const last=head+northRun(i+3);
        const dy=northRise(i+2);
        slab(m.base,northRect(a+.026,z-.794,last-.112,z+.794),dy-.084,y+.127);
        for(let row=0;row<6;row++) {
          const x=last-.175-row*.127;
          paint.oak.strut(point(x,y+.153,z-.799),point(x,y+.153,z+.799),.119,4,.057);
        }
      }
    }
  }
  for (const v of [left+1.87,right-1.87]) {
    for (let j=0;j<2;j++){
      const start=j*steps/2, end=start+steps/2;
      for(let i=start;i<=end;i+=3) {
        const x=head+northRun(i)+(i===start && j===1?northFlight.landing:0);
        const y=northRise(i);
        m.base.strut(point(x,y-.017,v),point(x,y+1.086,v),.052,6);
      }
      for(const h of [.673,1.079]) {
        const a=head+northRun(start)+(j?northFlight.landing:0), b=head+northRun(end);
        m.sill.strut(point(a,northRise(start)+h,v),point(b,northRise(end)+h,v),.051,7);
        if(j===0) m.sill.strut(point(b,northRise(end)+h,v),point(b+northFlight.landing,northRise(end)+h,v),.051,7);
      }
    }
  }
}

// Narrow raised beds, timber seat lips and pollarded street trees. The tree
// cards use the same alpha cutout as the existing Huangpu park plantings.
function planting(k: NorthKit) {
  const {g,m,paint,slab}=k;
  for(const [j,[x,z]] of northBeds.entries()){
    const turn=j>=7 && j<=9 ? .137 : Math.PI/2+.137;
    const c=Math.cos(turn),s=Math.sin(turn);
    const at=(u: number,v: number): Point=>[x+c*u-s*v,z+s*u+c*v];
    const p=(u: number,y: number,v: number): Vec3=>[x+c*u-s*v,y,z+s*u+c*v];
    const bed=(a: number,b: number): Plan=>[at(-a,-b),at(a,-b),at(a,b),at(-a,b)];
    const y=grade+.362;
    slab(m.base,bed(2.172,.974),grade,y);
    slab(paint.sedge,bed(2.087,.902),y,y+.052);
    for(const sign of [-1,1]) {
      m.light.strut(p(-1.93,grade+.083,sign*.979),p(1.93,grade+.083,sign*.979),.024,4,.032);
      m.timber.strut(p(-2.197,y+.051,sign*.918),p(2.197,y+.051,sign*.918),.224,4,.086);
    }
    for(let n=0;n<51;n++) {
      const a=2.4*n+.21*j, u=Math.sin(3.13+a*1.63)*1.827, v=Math.cos(a*2.63)*.684;
      const h=.242+.121*Math.cos(a*4.245)+.116*Math.sin(a);
      const b=p(u-.059,y+.016,v),d=p(u+.057,y+.016,v);
      const tip=p(u+.19*Math.sin(a),y+h+.17,v+.216*Math.cos(a));
      const mat=n%3===2?paint.sedge:paint.grass;
      mat.triangle(b,tip,d);
      mat.triangle(p(u,y+.021,v-.056),tip,p(u,y+.021,v+.056));
    }
    const h=5.497+1.213*(.5+.5*Math.sin(j*9.1));
    tree(g,[x,y+.026,z],h,h*.313,m.timber.material,paint.leaf.material);
    for(let q=0;q<3;q++) {
      const a=2*q*Math.PI/3;
      m.timber.strut(p(.727*Math.cos(a),y,.727*Math.sin(a)),p(.086*Math.cos(a),y+1.673,.086*Math.sin(a)),.069,6);
    }
  }
}

function table(k: NorthKit,x: number,y: number,z: number) {
  const {m,paint}=k;
  k.drum(paint.oak,northPoint(x,z),y+.722,y+.804,.729,12);
  k.drum(m.base,northPoint(x,z),y+.013,y+.109,.442,10);
  m.base.strut(point(x,y+.083,z),point(x,y+.733,z),.122,6);
  for(let i=0;i<4;i++){
    const angle=i*Math.PI/2;
    const u=Math.cos(angle),v=Math.sin(angle);
    const at=(w:number,h:number,d:number)=>point(x+u*d-v*w,y+h,z+v*d+u*w);
    const color=i%3===1?paint.red:m.timber;
    for(const w of [-.206,.206]){
      m.base.strut(at(w,.013,.89),at(w,.476,.878),.038);
      m.base.strut(at(w,.013,1.31),at(w,.927,1.366),.039);
    }
    color.strut(at(-.248,.482,1.104),at(.248,.482,1.104),.476,4,.081);
    color.strut(at(-.242,.822,1.352),at(.242,.822,1.352),.076,4,.184);
  }
}

function dining(k: NorthKit) {
  const {m,paint}=k;
  // Cantilevered glass canopy over the river restaurant and the shop
  // next door. The shade umbrellas and table fronts are outside the glass.
  const a=northPoint(52.18,3.08),b=northPoint(52.18,36.53);
  const f=front(a,b),r=length(a,b)/2;
  m.glass.quad(f(-r,4.154,.04),f(-r,3.984,2.36),f(r,3.984,2.36),f(r,4.154,.04));
  m.sill.strut(f(-r,3.978,2.348),f(r,3.978,2.348),.109);
  for(let i=0;i<=18;i++){
    const x=r*(i/9-1);
    m.sill.strut(f(x,4.129,.06),f(x,3.954,2.351),.079);
  }
  wordmark(k.g,f,k.font,'6',[r-.836,5.348,.861],.43,.66,m.sign.material,{weight:0,depth:.083,curveSegments:2});
  for (const [j,z] of [6.55,11.243,15.934,22.461,27.149,31.841].entries()) {
    const x=55.949, y=grade;
    const radial=(i:number,h:number,r:number)=>point(x+r*Math.cos(i*Math.PI/4),y+h,z+r*Math.sin(i*Math.PI/4));
    const top=radial(0,3.316,0);
    const cloth=j===0 || j===4 ? paint.red : m.chalk;
    m.base.strut(point(x,y+.772,z),top,.052,6);
    for(let i=0;i<8;i++){
      const p=radial(i,2.661,1.937),q=radial(i+1,2.661,1.937);
      cloth.triangle(top,q,p);
      m.timber.triangle(radial(0,3.276,0),radial(i,2.621,1.937),radial(i+1,2.621,1.937));
      cloth.quad(p,q,radial(i+1,2.568,1.937),radial(i,2.568,1.937));
      m.copper.strut(top,p,.032);
    }
    table(k,x,y,z);
  }
  // Low waterside seating along the south corner, clear of the timber walk.
  for(let i=0;i<3;i++){
    const u=54.077+1.302*i;
    k.slab(m.base,northRect(u,35.634,u+1.231,37.111),grade,grade+.366);
    for(let j=0;j<7;j++)m.timber.strut(point(u-.022,grade+.418,35.741+.2*j),point(u+1.254,grade+.418,35.741+.2*j),.184,4,.105);
  }
}

function terraces(k: NorthKit) {
  const {m,paint}=k;
  for (const z of [5.551,9.668,16.715,20.757,25.681,30.241]) table(k,49.129,gallery,z);
  for (const z of [15.31,19.782,24.503,28.382]) table(k,10.431,gallery,z);
  for (const u of [5.182,51.868]) {
    for (const z of [14.534,21.743,28.927]) {
      const y=gallery+.491;
      k.slab(m.base,northRect(u-.46,z-2.477,u+.46,z+2.477),gallery,y);
      k.slab(paint.sedge,northRect(u-.39,z-2.393,u+.39,z+2.393),y,y+.047);
      for(let j=0;j<34;j++) {
        const x=u+.214*Math.sin(j*2.293),v=z+2.21*Math.cos(j*.91);
        const tip=point(x+.252*Math.sin(j),y+.391+.176*Math.cos(j*3.43),v+.127*Math.cos(j));
        paint.grass.triangle(point(x-.107,y,v),point(x+.107,y,v),tip);
        paint.sedge.triangle(point(x,y,v-.114),point(x,y,v+.114),tip);
      }
      for (let j=0;j<4;j++){
        const x=u+(u<20?1:-1)*(.46+.112*j);
        m.timber.strut(point(x,y+.031,z-2.447),point(x,y+.031,z+2.447),.103,4,.094);
      }
    }
  }
}

export function publicSpace(k: NorthKit) {
  galleries(k);
  stairs(k);
  planting(k);
  dining(k);
  terraces(k);
}
