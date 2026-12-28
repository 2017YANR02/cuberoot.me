import * as T from 'three';
import { localFace, ribbon, type Face, type Plan } from './space-shanghai-block';
import { axis, bay, crown, floor, pair, pi, river, room, series, shop, type Kit, type Mat } from './space-shanghai-bund-waldorf-kit';

// The crossing bars sit on separate seats in the casting. The same WA
// interlock is fixed on the roof screen and on the street's stone wall.
export function monogram(k: Kit, f: Face, size: number, ink: Mat) {
  const {add}=shop(k,f);
  for (const [a,b,c,d,w,offset] of [
    [-.706,.5,-.254,-.5,.102,.001],[-.252,-.5,.203,.5,.041,.003],
    [-.355,.5,.097,-.5,.084,.007],[.098,-.5,.552,.5,.037,.01],
    [.203,.5,.657,-.5,.097,.015],[-.02,-.078,.462,-.078,.031,.021],
    [-.046,-.149,.465,-.149,.022,.02],
  ]) {
    const stroke=new T.BoxGeometry(size*Math.hypot(c-a,d-b),w*size,size*.037);
    add(ink,[size*(a+c)/2,size*(b+d)/2,size*offset],stroke.rotateZ(Math.atan2(d-b,c-a)));
  }
  for (const [x,y] of [[-.692,.495],[-.351,.495],[.557,.495],[.66,-.494]]) {
    add(ink,[x*size,y*size,size*.016],new T.BoxGeometry(.196*size,.023*size,.044*size));
  }
}

export type Bay = [centre: number, width: number, open?: boolean];
// Punch the full width of each bay, returning stone to the glazing line.
// The wider centre light has a high sill, with two low narrow sidelights.
// The river room is the only bay with real clear glass and a view through.
export function course(k: Kit, f: Face, width: number, y: number, h: number, holes: Bay[],
  row: number, first: number, high = false) {
  const {g,m}=k;
  const {skin,box}=shop(k,f);
  const sill=high ? .68 : .23, top=h-(high?.58:.596);
  skin(m.stone,0,y+sill*.5,0,width,sill);
  skin(m.stone,0,y+(h+top)*.5,0,width,h-top);
  let start=-width/2;
  const pier=(end:number) => {
    if (end-start > .0005) skin(m.stone,(end+start)/2,y+(top+sill)/2,0,end-start,top-sill);
  };
  for (const [i,[x,w,open]] of holes.entries()) {
    const l=x-w/2,r=x+w/2,lo=y+sill,hi=y+top;
    pier(l);
    const loop: Plan=[[l,lo],[r,lo],[r,hi],[l,hi],[l,lo]];
    const ring=(d:number)=>loop.map(([u,y])=>f(u,y,d));
    ribbon(g,ring(-.207),ring(0),m.stone);
    const bar=w*.256;
    if (open) {
      for (const a of [-bar,bar]) box(m.iron,x+a,(hi+lo)/2,-.17,.092,hi-lo,.154);
      for (const h of [hi-.039,lo+.038]) box(m.iron,x,h,-.171,w,.076,.172);
      for (const a of [l+.042,r-.042]) box(m.iron,a,(hi+lo)/2,-.171,.084,hi-lo,.16);
      for (const d of pair) skin(m.clear,x+d*(w/2+bar)/2,(hi+lo)/2,-.19,w/2-bar,hi-lo);
      skin(m.clear,x,(hi+y+.76)/2,-.19,2*bar,hi-y-.76);
      box(m.cream,x,y+.48,-.294,2*bar,.552,.242);
      box(m.iron,x,y+.778,-.265,2*bar,.071,.397);
      box(m.cream,x,y+.101,-.391,w,.258,.412);
    } else {
      skin(m.sash,x,(hi+lo)/2,-.207,w,hi-lo,first+i,row);
      for (const sign of pair) skin(m.iron,x+sign*bar,(hi+lo)/2,-.185,.084,hi-lo);
      skin(m.iron,x,hi-.033,-.187,w,.066);
    }
    if (!high) {
      const base=y+.736;
      skin(m.stone,x,(lo+base)/2,-.149,2*bar,base-lo);
      skin(m.iron,x,base+.022,-.12,2*bar,.066);
      skin(m.iron,x,(base+lo)/2,-.124,.291,base-lo);
      for (const sign of pair) skin(m.iron,x+sign*(w/2+bar)/2,y+.666,-.131,w/2-bar,.045);
    }
    start=r;
  }
  pier(width/2);
}

const tiers = [
  {from:0,to:6, projection:1.69},
  {from:6,to:13, projection:1.08},
  {from:13,to:17, projection:.54},
  {from:17,to:20, projection:0},
];

function steppedWings(k: Kit) {
  const {m}=k, {box,plate}=shop(k);
  // The two north bays cantilever over the setback in the podium below.
  plate(m.stone,[[24.997,-19.15],[26.926,-19.15],[26.926,-11.261],[24.997,-11.261]],floor(0)+.082,.081);
  for (const {from,to,projection:p} of tiers) {
    const west=1.74-p, east=river+p, mid=(west+east)*.5, width=east-west;
    const bottom=floor(from),top=floor(to);
    const height=top-bottom;
    for (const d of pair) {
      const north=d<0;
      const side=localFace(mid,axis+d*bay*4,north ? pi : 0);
      const window: Bay[]=[[-width/2+3.94,3.592],[north ? 1.03:-1.03,1.61],[width/2-3.94,3.592]];
      for (let j=from; j<to; j++) course(k,side,width,floor(j),3.2,window,j,north?34:41);
    }
    for (const d of pair) {
      const eastward=d>0, x=eastward?river:1.74;
      const angle=-d*pi/2, centre=localFace(x,axis,angle);
      for (let j=from; j<to; j++) {
        const windows: Bay[]=series(4).map(i=>[(i-1.5)*bay,3.618,eastward && i===2 && j===room.row]);
        course(k,centre,4*bay,floor(j),3.2,windows,j,eastward?2:12);
      }
      for (const q of pair) {
        const z=axis+q*bay*3, f=localFace(x+d*p,z,angle);
        const win: Bay[]=[[-bay*.5,3.541],[bay*.5,3.541]];
        for (let j=from; j<to; j++) course(k,f,2*bay,floor(j),3.2,win,j,22+5*d+2*q);
        if (p===0) continue;
        box(m.stone,x+d*p/2,bottom+height/2,axis+q*(bay*2+.083),p+.009,height,.166);
        const line=shop(k,f);
        line.box(m.trim,0,top-.018,-.278,2*bay+.027,.152,.652);
        line.box(m.stone,0,top+.156,-.06,2*bay,.192,.151);
        line.box(m.line,0,top+.247,-.14,2*bay-.15,.045,.043);
        line.box(m.trim,0,top+.492,-.067,2*bay,.124,.224);
        for (const i of series(6)) line.box(m.stone,(i-2.5)*1.748,top+.348,-.067,.156,.212,.141);
      }
    }
  }
}

function roof(k: Kit) {
  const {m}=k;
  const {box, drum}=shop(k);
  const cap=floor(20), centre=(1.74+river)/2;
  box(m.grill,centre,cap-.11,axis,river-1.74,.224,8*bay);
  for (const q of pair) {
    const x=centre+q*(river-1.74)/2;
    box(m.stone,x-q*.104,cap+.35,axis,.218,.774,8*bay);
    box(m.iron,x-q*.086,cap+.756,axis,.254,.052,8*bay+.022);
    box(m.line,x+q*.025,cap+.575,axis,.031,.044,8*bay-.14);
    box(m.stone,centre,cap+.358,axis+q*(4*bay-.11),river-1.89,.739,.216);
    box(m.bronze,centre,cap+.726,axis+q*(4*bay-.112),river-1.9,.047,.273);
  }
  // Lift overrun, paired ventilation plenums and the shallow open screen
  // behind the east-facing monogram. No occupied floor above the parapet.
  box(m.stone,9.33,cap+3.467,axis,6.04,6.934,12.74);
  box(m.trim,9.33,crown-.044,axis,6.17,.088,12.86);
  for (const side of pair) {
    const z=axis+side*11.52;
    box(m.grill,10.32,cap+1.323,z,6.82,2.653,6.472);
    box(m.trim,10.32,cap+2.685,z,6.934,.135,6.62);
    for (let j=0;j<3;j++) {
      const x=8.247+j*2.069;
      drum(m.steel,x,cap+2.824,z,.886,.177,.924,12);
      drum(m.iron,x,cap+2.924,z,.79,.032,.792,12);
      for (let i=0;i<5;i++) box(m.grill,x+(i-2)*.26,cap+2.946,z,.058,.04,1.114);
    }
    for (const x of [16.37,18.23]) {
      box(m.grill,x,cap+.597,axis+side*5.026,1.66,1.21,3.692);
      box(m.steel,x,cap+1.232,axis+side*5.026,1.743,.068,3.817);
    }
    const sign=localFace(side>0 ? 21.56:4.54,axis,-side*pi/2);
    const board=shop(k,sign);
    board.box(m.stone,0,cap+4.029,-.236,17.625,1.17,.48);
    board.box(m.trim,0,cap+4.631,-.223,17.678,.131,.516);
    for (const j of series(9)) {
      const u=(j-4)*2.133;
      board.box(m.stone,u,cap+1.709,-.242,.299,3.442,.493);
      board.rod(m.grill,[u,cap+4.162,-.411],[u,cap+.09,-2.348],.085);
    }
    monogram(k,(u,y,v=0)=>sign(u,y+cap+2.953,v+.081),3.114,m.iron);
    monogram(k,(u,y,v=0)=>sign(u,y+cap+2.953,v+.222),2.979,m.steel);
  }
}

export function upperTower(k: Kit) {
  steppedWings(k);
  roof(k);
}

