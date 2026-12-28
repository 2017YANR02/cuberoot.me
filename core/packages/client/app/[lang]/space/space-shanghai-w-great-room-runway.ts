import { planPoint, type Face, type Plan } from './space-shanghai-block';
import { at, perimeter } from './space-shanghai-w-hotel-kit';
import type { Events } from './space-shanghai-w-great-room-kit';
import { great, greatY } from './space-shanghai-w-great-room-plan';

export const show=at(great,37.81,-31.63);

function stage(k: Events) {
  const {g,box,m,batch}=k;
  const edge: Plan=[[-24.617,-1.942],[-7.461,-1.942],[-2.759,-3.886],[-.892,-10.393],
    [.892,-10.393],[2.759,-3.886],[7.461,-1.942],[24.618,-1.942]];
  const star=[...edge,...edge.slice().reverse().map(([x,z]):[number,number]=>[x,-z])];
  const lip=(d: number)=>perimeter(star,d).map(([x,z])=>planPoint(show,x,z));
  g.extrude({points:lip(.374)},greatY-.005,.156,m.runway);
  g.extrude({points:lip(-.041)},greatY+.15,.057,m.pearl);
  g.extrude({points:lip(.013)},greatY+.206,.117,m.runway);
  // Split portals at the head of the central runway. The gap between
  // the fabric wings leads behind the entrance, clear of the back wall.
  const frame=at(show,-24.269,0,-Math.PI/2);
  for(const s of [-1,1]) {
    box(frame,[5.372,4.549,.372],[s*4.478,2.282,0],m.runway);
    box(frame,[.119,4.047,.238],[s*1.912,2.352,.263],s>0?m.blue:m.pink);
    box(frame,[6.893,4.753,.189],[s*3.494,2.382,-1.549],m.black);
    for(let i=0;i<10;i++) {
      const x=s*(2.333+i*.478);
      const f=at(frame,x,.211,s*.418);
      box(f,[.234,4.073,.096],[0,2.319,0],i%2?m.mirror:m.ivory);
      batch(m.gold).strut(f(-.091,.291,.079),f(-.091,4.356,.079),.035);
    }
  }
  box(frame,[14.337,.683,.383],[0,4.769,0],m.runway);
  box(frame,[14.119,.089,.225],[0,4.463,.244],m.pearl);
}

function bench(k: Events,f: Face,w: number,plinth: number) {
  const {box,m,batch}=k;
  box(f,[w-.15,.147+plinth,.491],[0,.073+plinth/2,0],m.mirror);
  box(f,[w-.059,.245,.554],[0,.243+plinth,0],m.ivory);
  box(f,[w,.102,.607],[0,.409+plinth,0],m.runway);
  for(let i=1;i<5;i++) {
    const u=(i-2.5)*w/5;
    batch(m.silk).strut(f(u,.462,-.291),f(u,.462,.291),.013);
  }
}

function spotlight(k: Events,f: Face,blue: boolean) {
  const {box,batch,m,disc}=k;
  box(f,[.447,.128,.381],[0,.063,0],m.black);
  for(const s of [-1,1])box(f,[.046,.231,.098],[s*.157,.215,0],m.black);
  const barrel=batch(m.black);
  barrel.strut(f(0,.197,-.092),f(0,.489,.179),.267,8);
  const lamp=batch(blue?m.blue:m.pink), origin=f(0,.498,.188);
  const rim=(i: number)=>f(.106*Math.cos(i*Math.PI/4),.498+.072*Math.sin(i*Math.PI/4),.188-.079*Math.sin(i*Math.PI/4));
  for(let i=0;i<8;i++)lamp.triangle(origin,rim(i),rim(i+1));
  disc(f(0,.351,-.132),.047,.041,m.mirror,6);
}

export function runway(k: Events) {
  stage(k);
  for(const s of [-1,1]) {
    for(const [j,x] of [-19.864,-14.267,-8.76,8.76,14.267,19.864].entries()) {
      const yaw=(Math.abs(x)<10?-.274:0)*Math.sign(x)*s;
      for(let row=0;row<3;row++) {
        const z=s*((Math.abs(x)<10?5.375:4.673)+row*1.289);
        bench(k,at(show,x,z,yaw),4.648,row*.066);
      }
      spotlight(k,at(show,x-1.822,s*(Math.abs(x)<10?3.292:2.962),s>0?Math.PI:0),j%2===0);
      spotlight(k,at(show,x+1.777,s*(Math.abs(x)<10?3.292:2.962),s>0?Math.PI:0),j%2===0);
    }
    for(const x of [-1,1]) for(let j=0;j<2;j++) {
      const f=at(show,x*(4.36+j*1.322),s*9.223,Math.PI/2+x*s*.228);
      bench(k,f,4.031,.092*j);
    }
    for(const [j,x] of [-23.838,-15.249,-6.218,3.23,12.404,21.253].entries()) {
      // Perimeter uplights share the same physical lens and cradle.
      spotlight(k,at(show,x,s*16.849,s<0?Math.PI:0),j%2===0);
    }
  }
}
