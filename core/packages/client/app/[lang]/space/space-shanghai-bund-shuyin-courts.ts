import { RIGHT, type Courtyard, type CourtFrame } from './space-shanghai-bund-shuyin-kit';
import { balcony, bracket, fret, lantern, lights, post, roof, sides } from './space-shanghai-bund-shuyin-timber';
import { screen, titleBoard } from './space-shanghai-bund-shuyin-carving';
import { books, readingDesk, armchair, table, tea, hangingScroll } from './space-shanghai-bund-shuyin-study';

const lower=.38, gallery=4.08;

function stair(f:CourtFrame) {
  const {m,slab,box,beam}=f;
  const z=15.78, tread=.27, rise=(gallery-lower)/20;
  // The flight occupies the west return of the upper gallery. Preserve a
  // complete stairwell, two landings and a one-metre clear lower approach.
  for(let i=0;i<20;i++) {
    const y=lower+(i+1)*rise, v=z-i*tread;
    box(m.wood,2.19,y-.036,v-tread/2,1.56,.072,tread+.009);
    box(m.frame,2.19,y-rise*.58,v-.035,1.49,rise-.017,.044);
  }
  for(const x of [1.4,2.98]) {
    beam(m.frame,[x,.32,15.79],[x,3.98,10.32],.128,.175);
    beam(m.strip,[x,1.42,15.8],[x,5.03,10.32],.083,.088);
    for(let i=0;i<=19;i+=2) {
      box(m.frame,x,lower+(i+1)*rise+.41,z-(i+.43)*tread,.064,1.045,.064);
    }
    box(m.frame,x,4.51,10.37,.098,1.025,.098);
  }
  slab(m.deck,.84,3.18,gallery-.19,gallery,9.267,10.38);
  slab(m.deck,.84,3.18,gallery-.19,gallery,15.78,16.612);
  slab(m.deck,.84,1.33,gallery-.19,gallery,10.38,15.78);
  balcony(f.sub(3.19,13.14,RIGHT),5.39,gallery,15);
  balcony(f.sub(2.256,15.824),1.853,gallery,6);
}

// Closely spaced lower lattice and an enclosed storey above. The two
// centre leaves stand open, so the visitor can pass between their stiles.
function ginkgo(f:CourtFrame) {
  const {m,box,sub}=f;
  for(const x of [-5.35,-1.79,1.79,5.35]) {
    box(m.frame,x,2.153,0,.194,3.56,.185);
    bracket(sub(x,0),0,3.754,x<0?1:-1,.615);
  }
  for(let i=-1;i<=1;i++) {
    const centre=i*3.56;
    const width=.838;
    for(let j=0;j<4;j++) {
      if(!i && (j===1||j===2)) {
        const sign=j===1?-1:1;
        const leaf=sub(sign*width,0,sign*1.32).sub(-sign*width/2,0);
        fret(leaf,width,lower,3.323,true);
      } else {
        fret(sub(centre+(j-1.5)*width,0),width,lower,3.323,i===0||j===1);
      }
    }
    lights(sub(centre,0),3.364,3.348,3.858,3);
  }
  box(m.strip,0,3.329,0,10.85,.098,.186);
  for(const dir of sides) screen(sub(dir*6.01,0),dir===1);
}

function halfSash(f:CourtFrame,w:number,bottom:number,top:number,panes:number) {
  const {m,box}=f;
  box(m.strip,0,bottom+.43,0,w,.861,.099);
  for(let i=1;i<panes;i++) box(m.frame,(i/panes-.5)*w,bottom+.435,.046,.033,.85,.036);
  box(m.frame,0,bottom+.881,0,w+.03,.084,.148);
  lights(f,w,bottom+.888,top,panes);
}

function openBay(f:CourtFrame,w:number,lo:number,hi:number) {
  const {box,m}=f;
  const span=(w-2.05)/2;
  for(const dir of sides) {
    const x=dir*(1.025+span/2);
    halfSash(f.sub(x,0),span,lo,hi,Math.ceil(span/.75));
    box(m.frame,dir*1.028,(lo+hi)/2,0,.132,hi-lo,.166);
  }
  box(m.frame,0,lo+2.578,0,2.11,.174,.196);
  if(hi>lo+2.72)lights(f.sub(0,.008),2.04,lo+2.65,hi,3);
}

function hall(k:Courtyard,z0:number,z1:number,north:boolean) {
  const { m, frame }=k;
  const f=frame(), {box,slab,beam} = f;
  const centre=(z0+z1)/2;
  slab(m.floor,.87,25.68,.198,lower,z0,z1);
  slab(m.deck,.87,25.68,gallery-.209,gallery,z0,z1);
  for(const x of [1.03,5.3,9.38,13,16.62,20.7,25.5]) {
    beam(m.frame,[x,3.81,z0],[x,3.81,z1],.166,.246);
    beam(m.frame,[x,7.204,z0],[x,7.204,z1],.205,.236);
    box(m.frame,x,8.286,centre,.174,1.972,.171);
  }
  const front=frame(13,north?z1-.081:z0+.081,north?0:Math.PI);
  const back=frame(13,north?z0+.083:z1-.087,north?Math.PI:0);
  if(north) ginkgo(front);
  else openBay(front,13.26,lower,3.88);
  halfSash(front.sub(0,.04),13.25,gallery,7.348,21);
  for(const level of [lower,gallery]){
    const top=level===lower?3.825:7.284;
    if(!north) {
      const rear=back.sub(0,.016);
      if(level===lower) openBay(rear,13.26,level,top);
      else balcony(rear,13.23,gallery,32);
    }
    for(const x of [-10.79,-7.58,-5.41,-1.8,1.8,5.41,7.58,10.79]) {
      post(front,x,-1.333,level,top,.117);
    }
    for(const dir of sides) {
      // Internal partitions stop short of the galleries. All four corners
      // keep a return route at both storeys.
      const x=dir*7.582;
      const door=front.sub(x,-(z1-z0)/2,dir*RIGHT);
      openBay(door,z1-z0-3.06,level,top);
      front.box(m.frame,dir*6.578,(top+level)/2,.028,.182,top-level,.201);
    }
  }
  for(const v of [-1.33,-(z1-z0)+1.4]) {
    for(const y of [3.738,7.22]) front.box(m.frame,0,y,v,24.34,.221,.203);
  }
  for(const side of sides) {
    const x=side>0?25.544:1.027;
    slab(m.lime,x-.094,x+.094,lower,7.429,z0,z1);
    const end=frame(x,centre,RIGHT);
    end.elevation(m.lime,[[-(z1-z0)/2,7.32],[0,9.66],[(z1-z0)/2,7.32]],-.092,.184);
  }
  if(north){
    slab(m.lime,.91,25.59,lower,7.433,z0,z0+.189);
  } else {
    box(m.frame,13,4.008,z1-.05,24.1,.256,.206);
    titleBoard(frame(13,z1+.079),3.511,true);
    const colonnade=frame(13,z1-.353);
    colonnade.box(m.frame,0,7.161,0,13.359,.209,.165);
    for(const x of [-5.411,-1.79,1.79,5.411]) {
      post(colonnade,x,0,lower,3.892,.122);
      post(colonnade,x,0,gallery,7.202,.125);
      bracket(colonnade,x,7.094,-Math.sign(x),.787);
    }
    for(const x of [3.61,22.84]) openBay(frame(x,z1-.08),5.363,gallery,7.28);
  }
  roof(frame(13.305,centre),24.89,z1-z0+.966,7.376,2.31,{rolls:.262});
  for(const dz of [-.23,.23]) box(m.frame,13.27,9.186,centre+dz,24.82,.201,.201);
  for(const side of sides) box(m.strip,13.28,7.329,centre+side*(z1-z0)*.5,24.88,.227,.255);
}

function returnWing(k:Courtyard,east:boolean) {
  const {frame,m}=k;
  const a=east?19.68:.864,b=east?25.68:6.32;
  const { slab }=frame();
  slab(m.floor,a,b,.194,lower,9.267,16.612);
  slab(m.deck,east?a:3.18,b,gallery-.191,gallery,9.267,16.612);
  const x=east?a+.069:b-.069;
  const f=frame(x,12.938,east?RIGHT:-RIGHT);
  openBay(f,7.34,lower,3.825);
  balcony(f.sub(0,.018),7.31,gallery,21);
  for(const u of [-3.599,0,3.599]) {
    post(f,u,-.082,gallery,7.235,.111);
    f.box(m.frame,u,7.11,-2.628,.163,.211,5.45);
  }
  f.box(m.frame,0,3.842,0,7.356,.16,.185);
  f.box(m.strip,0,7.156,0,7.354,.184,.188);
  f.box(m.lime,0,3.944,a-b+.155,7.36,7.178,.164);
  roof(frame((a+b)/2,12.938,RIGHT),7.391,b-a+.612,7.254,1.157,{rolls:.31});
}

// The library court has three sides. Its galleries terminate at the
// ceremonial wall, whereas the rear court has a full four-sided circuit.
function frontWing(k:Courtyard,east:boolean) {
  const a=east?19.68:.871,b=east?25.682:6.322;
  const {m,slab}=k.frame();
  const f=k.frame(east?a+.089:b-.089,29.067,east?RIGHT:-RIGHT);
  slab(m.floor,a,b,.201,lower,24.992,33.184);
  slab(m.deck,a,b,gallery-.195,gallery,24.992,33.182);
  f.box(m.lime,0,3.775,a-b+.148,8.15,6.899,.233);
  f.box(m.wood,0,3.813,-.014,8.262,.201,.255);
  f.box(m.strip,0,6.978,.008,8.162,.184,.197);
  balcony(f.sub(0,.023),8.09,gallery,23);
  for(const u of [-3.97,-1.31,1.31,3.97]){
    post(f,u,-.041,lower,3.772,.112);
    post(f,u,-.056,gallery,7.064,.101);
    f.box(m.frame,u,6.924,-2.614,.14,.22,5.368);
    f.box(m.frame,u,3.746,-2.614,.14,.25,5.37);
    if(u<3.9)bracket(f,u,3.763,1,.634);
  }
  for(const u of [-2.64,2.64]) halfSash(f.sub(u,-.057),2.516,lower,3.732,4);
  roof(k.frame((a+b)/2,29.019,RIGHT),8.225,b-a+.735,7.139,1.24,{rolls:.31});
}

export function innerCourt(k:Courtyard) {
  const f=k.frame(), {m}=f;
  hall(k,2.198,9.267,true);
  hall(k,16.612,24.992,false);
  returnWing(k,false);
  returnWing(k,true);
  stair(f);
  for(const dir of [false,true]) frontWing(k,dir);

  // Books lie flat under cloth covers. Fittings are a restrained evocation
  // of the use of the two halls, not an inventory of surviving furniture.
  books(k.frame(18.613,19.672,RIGHT),gallery,2.21);
  books(k.frame(9.02,19.48),gallery,2.05);
  readingDesk(k.frame(14.225,22.56),gallery);
  armchair(k.frame(14.09,21.51),gallery);
  hangingScroll(k.frame(13,2.418),gallery);
  table(k.frame(13,3.222),gallery,2.29,.623);
  f.box(m.frame,13.55,7.222,22.56,7.641,.143,.159);
  lantern(f,14.225,6.676,22.56,7.212,.243);
  lantern(f,13,3.117,21.53,3.796);
  lantern(f,13,3.153,5.521,3.862);
  hangingScroll(k.frame(13,2.418),lower);
  table(k.frame(13,3.247),lower,2.91,.692);
  for(const x of [10.2,15.8]) armchair(k.frame(x,4.228),lower);
  tea(k.frame(13,3.285),lower+.836);
  table(k.frame(11.73,20.406),lower,1.38,.716);
  books(k.frame(17.104,19.4),lower,2.254);
  armchair(k.frame(4.23,30.08,-RIGHT),lower,true);
  table(k.frame(4.22,28.76,-RIGHT),lower,1.196,.611);
  tea(k.frame(4.22,28.76,-RIGHT),lower+.836);
  f.box(m.sill,13,.235,28.75,2.42,.062,7.499);
}
