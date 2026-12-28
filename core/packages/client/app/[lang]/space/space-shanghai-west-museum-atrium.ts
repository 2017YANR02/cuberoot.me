import { BoxGeometry } from 'three';
import type { Plan } from './space-shanghai-block';
import { at, canopy, crown, crook, lobby, lower, lowerDoor, north, northCorner, park,
  piano, plan, rectangle, soffit, southCorner, stairE, stairN, westA, westB } from './space-shanghai-west-museum-plan';
import { edge, flight, type Studio } from './space-shanghai-west-museum-kit';

function entranceStair(k: Studio) {
  const {box,slab,g,m}=k;
  const {left,right,a,b}=stairN;
  const slot=rectangle(north,left,right,a,b);
  slab(m.honed,rectangle(north,0,49.5,-13.4,13.4),lower-.34,lower);
  slab(m.honed,rectangle(north,0,5.56,-13.42,13.42),-.38,0,[slot]);
  slab(m.honed,rectangle(north,0,49.46,-13.42,13.42),piano-.42,piano,[slot]);
  for (const [x,z] of [[.01,left],[right,5.55]]) {
    box(m.white,north,x,z,a,b,lower,14.22);
    box(m.shadow,north,x-.002,z+.002,a-.012,a+.065,lower,14.04);
    box(m.shadow,north,x-.002,z+.002,b-.061,b+.011,lower,14.04);
  }
  // Two runs are vertically stacked, with full depth landings at both
  // ends. The dogleg in the east wing offers a second way to all floors.
  const c=(left+right)/2, run = 4.24, landing = (b-a-run*3)/2;
  for(const base of [lower,0]) for(let j=0;j<3;j++) {
    const v=a+j*(run+landing), y=base+j*2;
    flight(k,at(north,c,v),at(north,c,v+run),right-left,y,y+2,12);
    if (j<2) box(m.honed,north,left,right,v+run,v+run+landing,y+1.706,y+2);
    for (const sign of [-1,1]) {
      const x=c+sign*((right-left)/2-.136);
      const top=north(x,y+3.02,v+run);
      g.beam(north(x,y+1.02,v),top,.052,m.silver,.052,true);
      if (j<2) g.beam(top,north(x,y+3.02,v+run+landing),.052,m.silver,.052,true);
      for(let i=0;i<=3;i++) {
        const h=y+i*2/3, s=v+i*run/3;
        box(m.edge,north,x,x+sign*.145,s-.035,s+.035,h+.981,h+1.01);
        if(i<3) {
          box(m.silver,north,x+sign*.116,x+sign*.14,s+.356,s+.608,h+.459,h+.568);
          box(m.light,north,x+sign*.104,x+sign*.121,s+.382,s+.584,h+.474,h+.509);
        }
      }
    }
  }
  const p=at(north,5.57,-13.42),q=at(north,5.57,13.42);
  k.portal(m.white,p,q,.28,lower,5.59,21.42,24.7,3.68);
  k.portal(m.white,p,q,.284,piano,14.19,21.52,24.83,4.16);
  box(m.white,north,5.38,5.79,-13.42,13.42,5.56,6.01);
  const f=edge(p,q).f;
  k.label(m.ink,f,'01',20.23,.163,7.94,1.56,.895);
  k.label(m.ink,f,'04',20.19,.166,-4.169,1.555,.88);
}

function eastStair(k: Studio) {
  const {box,m,slab,g,portal}=k;
  const {a,b,left,right,end}=stairE;
  const cut=rectangle(plan,left,right,a,end);
  slab(m.honed,rectangle(plan,11.5,38.7,-22.16,17.19),lower-.369,lower);
  slab(m.honed,rectangle(plan,11.5,16.43,-22.16,17.19),-.426,0,[cut]);
  box(m.honed,plan,16.43,38.43,-22.1,-15,-.409,0);
  slab(m.honed,rectangle(plan,11.5,38.6,-22.14,17.22),5.561,piano,[cut]);
  // Enclose the central service core, with a real door at the top of the
  // stair as well as the level gallery entrance nearer the south garden.
  const centre=(left+right)/2;
  for (const base of [lower,0,piano]) {
    const hi = base===piano ? 14.13 : base+5.61;
    portal(m.white,[11.593,-15],[11.593,1.25],.366,base,hi,2.3,6.95,3.91);
    portal(m.white,[11.593,1.25],[11.593,17.18],.34,base,hi,5.01,9.16,3.98);
    if (base!==piano)
      box(m.white,plan,11.416,11.774,-14.997,17.18,hi,hi+.404);
    if (base===piano) continue;
    box(m.white,plan,centre-.088,centre+.088,a,b,base,base+6.06);
    box(m.white,plan,left,right,end,end+.183,base,base+6.03);
    const half=(right-left)*.5-.09;
    for(let j=0;j<2;j++) {
      const x=j ? right-half/2 : left+half/2;
      const u=j?b:a, v=j?a:b, y=base+3*j;
      flight(k,[x,u],[x,v],half,y,y+3,18);
      for(const s of [-1,1]) {
        const p=x+s*(half/2-.102);
        g.beam([p,y+.98,u],[p,y+3.98,v],.048,m.silver,.048,true);
        for(let r=0;r<5;r++) {
          const t=.045+.22*r, z=u+(v-u)*t;
          box(m.silver,plan,p,p+s*.193,z-.023,z+.023,y+.94+t*3,y+.982+t*3);
          if(r%2===0)box(m.light,plan,p+s*.079,p+s*.112,z-.108,z+.108,y+.283+t*3,y+.337+t*3);
        }
      }
    }
    box(m.honed,plan,left,right,b,end,base+2.68,base+3);
  }
  box(m.white,plan,centre-.091,centre+.091,a,b,6,7.15);
  k.guard([left,a],[centre-.092,a],piano);
  k.guard([centre-.089,b],[centre-.089,end],piano);
  k.guard([left,end],[right,end],piano);
  box(m.white,plan,16,16.248,a,end+.02,lower,14.23);
  portal(m.field,[16.392,-15],[16.392,17.21],.346,lower,5.58,21.14,25.28,3.49);
  portal(m.white,[16.392,-15],[16.392,17.21],.328,piano,14.12,21.25,25.47,4.13);
  box(m.white,plan,16.221,16.586,-15,17.21,5.557,6.003);
  const f = edge([11.593,1.25],[11.593,17.18]).f;
  k.label(m.ink,f,'03',3.546,.191,7.978,1.61,.855);
  // A double-height slot of glazing looks down onto the little south court.
  k.screen([11.5,17.19],southCorner,lower,11.413,3);
  k.wall(m.white,[11.5,17.22],southCorner,.259,11.4,13.2);
}

function projectWing(k: Studio) {
  const {box,m,portal,screen}=k;
  box(m.honed,park,0,41.88,-12.18,12.18,-.447,0);
  box(m.honed,park,0,41.93,-12.19,12.19,5.553,6);
  for(const base of [0,piano]) {
    const top=base===0?5.568:13.014;
    portal(m.white,crook,westB,.313,base,top,6.21,9.84,base===0?3.46:4.03);
    screen(westB,at(park,0,12.17),base,top,5);
    const f=edge(crook,westB).f;
    k.label(m.ink,f,base===0 ? '00':'02',4.736,.176,base+1.938,1.552,.874);
    box(m.white,park,.11,41.767,-7.643,-7.306,base,top+.003);
  }
  box(m.white,park,-.151,.144,-12.25,12.2,5.565,piano);
  box(m.white,park,.134,41.79,-7.681,-7.298,13,14.192);
  k.wall(m.concrete,crook,southCorner,.391,lower,-.03);
  k.wall(m.concrete,crook,westB,.361,lower,-.047);
}

function skylight(k: Studio) {
  const {box,m,slab,column,g}=k;
  const clear = rectangle(plan,-6.23,6.23,-9.997,9.997);
  slab(m.white,canopy,soffit,crown,[clear]);
  slab(m.shadow,canopy,crown-.047,crown+.066,[clear]);
  for(let i=0;i<canopy.length;i++) {
    k.wall(m.edge,canopy[i],canopy[(i+1)%canopy.length],.081,crown-.045,crown+.091);
  }
  // Two tapered piers stand outside the thresholds. The river pier is
  // beyond the terrace parapet, just as in the Simon Menges esplanade view.
  for(const [x,z,r,r1] of [[-5.45,-28.2,.728,1.304],[-21.04,35.35,.421,.72]]) {
    column(m.white,[x,z],-.13,soffit,r,r1,36);
    column(m.concrete,[x,z],-.066,.14,r+.043,r+.031,32);
    column(m.shadow,[x,z],soffit-.062,soffit+.008,r1+.016,r1+.016,36);
  }
  for (const sign of [-1,1]) {
    const span=Math.hypot(6.4,1.372);
    const shape=new BoxGeometry(span,.106,20.41).rotateZ(-sign*Math.atan2(1.372,6.4));
    g.add(shape,m.sea,[sign*3.2,14.01,0]);
    box(m.white,plan,sign*6.15,sign*6.4,-10.24,10.24,11.19,13.429);
  }
  box(m.edge,plan,-.092,.092,-10.35,10.35,14.66,14.81);
  for(let j=0;j<=8;j++) {
    const v=-10+j*2.5;
    for(const t of [-1,1]) g.beam([0,14.697,v],[6.437*t,13.318,v],.147,m.silver,.147);
    box(m.white,plan,-6.25,6.25,v-.097,v+.097,11.19,11.611);
  }
  for(let j=0;j<=5;j++) {
    const x=-6.23+j*2.492;
    box(m.white,plan,x-.089,x+.089,-10.07,10.07,11.12,11.59);
  }
  box(m.sky,plan,-6.27,6.27,-10.04,10.04,11.62,11.735);
  for(const v of [-10,10]) {
    box(m.white,plan,-6.33,6.33,v-.136,v+.136,11.283,13.48);
    const sign = Math.sign(v);
    k.quad(m.edge,[-6.329*sign,13.46,v],[6.329*sign,13.46,v],
      [.072*sign,14.705,v],[-.072*sign,14.705,v]);
  }
  for(const side of [-1,1]) {
    const x = side*6.23;
    for(let i=0;i<=8;i++){
      const v=-10+2.5*i;
      box(m.white,plan,x-.214,x+.214,v-.214,v+.214,0,soffit+.01);
      box(m.edge,plan,x-.224,x+.224,v-.224,v+.224,0,.078);
    }
    for(let i=1;i<=4;i++) {
      const x0=-6.23+i*2.492, v=10*side;
      box(m.white,plan,x0-.215,x0+.215,v-.215,v+.215,0,soffit+.006);
      box(m.edge,plan,x0-.224,x0+.224,v-.224,v+.224,0,.078);
    }
    k.guard([x,-9.92],[x,9.92],piano,1.144);
    k.guard([-6.212,10*side],[6.212,10*side],piano,1.144);
    for(const y of [5.572,11.09]){
      box(m.light,plan,x*1.048-.025,x*1.048+.025,-9.93,9.93,y,y+.032);
      box(m.light,plan,-6.039,6.039,side*10.291-.028,side*10.291+.028,y-.003,y+.032);
    }
  }
}

function halls(k: Studio) {
  const {box,m,slab,screen}=k;
  const voidPlan: Plan = rectangle(plan,-6.15,6.15,-9.91,9.91);
  slab(m.honed,lobby,lower-.369,lower);
  slab(m.honed,lobby,-.388,0);
  slab(m.honed,lobby,5.613,piano,[voidPlan]);
  k.wall(m.concrete,westA,westB,.266,lower,0);
  screen(westA,westB,0,5.62,4,[2.63,5.82],m.ink);
  screen(westA,westB,piano,soffit,4);
  screen(northCorner,lowerDoor,lower,-.372,5,[4.39,7.59],m.silver);
  for(const y of [0,piano]){
    const top=y?soffit:5.632;
    screen(northCorner,lowerDoor,y,top,5);
    screen(lowerDoor,[11.5,-15],y,top,9,[9.38,13.54],m.silver);
    const roofY = top-.058;
    for(const [x,v] of [[-10.39,-11.3],[-9,0],[-12,10.68],[-12.32,17.78],
      [-1,13.43],[5.7,15.98],[8.96,8.62],[8.96,-.6],[8.96,-11.88],[-.14,-12.56]]) {
      box(m.shadow,plan,x-.876,x+.876,v-.081,v+.081,roofY,roofY+.134);
      box(m.light,plan,x-.792,x+.792,v-.043,v+.043,roofY-.009,roofY+.01);
    }
  }
  // Downlights under the street canopy and in the café-side entrance.
  for(const [x,v] of [[-19,32.1],[-17.7,28.2],[-4.2,-20.68],[4.73,-20.68],[-4.2,-24.83],[4.73,-24.83]]){
    k.column(m.shadow,[x,v],soffit-.042,soffit+.035,.213,.211);
    k.column(m.light,[x,v],soffit-.049,soffit-.038,.154,.156);
  }
}

export function atrium(k: Studio) {
  entranceStair(k);
  eastStair(k);
  projectWing(k);
  halls(k);
  skylight(k);
}
