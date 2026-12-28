import { localFace, type Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { arc, divisions, elevations, grade, lobby, office, path, pi, pitch, podium, roof, signs, tangent, type Kit } from './space-shanghai-jin-sui-kit';

// The mullion grid is set out in the projection of each bowed elevation.
// Count the panes by bay, independently of the amount of glass in a chord.
function panels(mat: Members, f: Face, a: number, b: number, lo: number, hi: number,
  u: number, v: number, rows: number, outset = 0) {
  const d = arc(a)+outset, e = arc(b)+outset;
  mat.quad(f(b,lo,e),f(b,hi,e),f(a,hi,d),f(a,lo,d),u+1,v,u,v+rows);
}

export function curvedBand(mat: Members, f: Face, l: number, r: number, y: number, h: number, out: number, depth: number) {
  const pts = path(l,r), a = y-h/2, b = y+h/2;
  for (let i = 1; i < pts.length; i++) {
    const x = pts[i-1], u = pts[i], z = arc(x)+out, w = arc(u)+out;
    const p = f(x,a,z), q = f(x,b,z), s = f(u,b,w), t = f(u,a,w);
    const P = f(x,a,z-depth), Q = f(x,b,z-depth), S = f(u,b,w-depth), T = f(u,a,w-depth);
    mat.quad(t,s,q,p,u,a,x,b);
    if (out > depth || y >= roof) mat.quad(P,Q,S,T,x,a,u,b);
    mat.quad(s,S,Q,q);
    mat.quad(p,P,T,t);
    if (i === 1) mat.quad(p,q,Q,P);
    if (i === pts.length-1) mat.quad(T,S,s,t);
  }
}

// Round metal medallions repeat on the bank and the double-height
// openings at the foot of the tower. They stand forward of the transom.
export function grille(k: Kit, f: Face, x: number, y: number, z: number, r: number) {
  const {m} = k;
  const point = (a: number, b: number) => f(x+a,y+b,z);
  const radial = (i: number, d: number) => point(d*Math.cos(i*pi/10),d*Math.sin(i*pi/10));
  for (let i=0; i<20; i++) {
    m.steel.quad(radial(i,r+.06),radial(i+1,r+.06),radial(i+1,r-.06),radial(i,r-.06));
  }
  m.steel.strut(point(-r,0),point(r,0),.088);
  m.pearl.strut(point(0,-r),point(0,r+.334),.13);
}

function lowerFloors(k: Kit, f: Face, side: number) {
  const {box,m} = k;
  const entry = side === 0;
  for (let i=1; i<divisions.length; i++) {
    const a = divisions[i-1], b = divisions[i];
    const door = entry && a >= -4.02 && b <= 4.02;
    const shop = entry && a >= -9.72 && b <= 9.72;
    const low = door ? 6.55 : side === 3 ? 4.9 : lobby;
    if (shop && !door) {
      panels(m.clear,f,a,b,lobby,5.25,i,0,1);
      panels(m.trade,f,a,b,5.25,podium,i+20*side,1,5);
    } else {
      panels(m.trade,f,a,b,low,podium,i+20*side,0,door ? 4 : 6);
    }
  }
  curvedBand(m.stone,f,-15.2,15.2,side === 3 ? 2.49 : .62,side === 3 ? 4.85 : 1.198,.032,.34);
  for (const y of [5.34, 9.22, 13.44, 17.72, 21.88, podium-.58]) {
    const full = (!entry && y===9.22) || y===17.72 || y>25;
    const start = full ? 0 : 4.02;
    const h = full ? 1.03 : .68;
    if (full) curvedBand(m.stone,f,-14.1,14.1,y,h,.232,.51);
    else for (const s of signs) curvedBand(m.stone,f,s<0 ? -14.1 : start,s<0 ? -start : 14.1,y,h,.118,.42);
    if (full) curvedBand(m.dark,f,-13.9,13.9,y-h/2,.073,.251,.094);
  }
  if (!entry) for (const y of [5.34,13.44,21.88]) curvedBand(m.stone,f,-4,4,y,.65,.118,.42);
  for (const s of signs) {
    for (const x of [5.88,7.74,9.72,11.7,13.5]) {
      const width = x===13.5 ? 1.17 : x===11.7 ? .77 : x===7.74 ? .622 : .367;
      const high = x===5.88 || x===9.72 ? 9.46 : podium;
      box(m.stone,0,(high+lobby)/2,.015,width,high-lobby,.647,tangent(f,x*s));
    }
    for (const y of [16.01,24.42]) {
      for (const x of [5.88,9.72]) grille(k,tangent(f,s*x),0,y,.368,1.076);
      if (!entry || y>20) grille(k,tangent(f,2.01*s),0,y,.359,1.102);
    }
    for (const y of [7.51,7.92,8.33,15.62,16.03,16.44,24.03,24.44,24.85]) {
      const w = y<9 ? 11.77 : 13.14;
      const l = y<9 ? 4.4 : 11.54;
      curvedBand(m.steel,f,s<0 ? -w : l,s<0 ? -l : w,y,.115,.322,.192);
    }
    if (entry) box(m.dark,0,3.4,-.149,.35,4.8,.33,tangent(f,s*9.59));
  }
  if (entry) {
    for (const x of [-2.01,0,2.01]) box(m.steel,x,8.12,arc(x)+.064,.071,3.15,.13);
    for (const y of [7.44,8.05]) curvedBand(m.steel,f,-3.8,3.8,y,.074,.09,.12);
    curvedBand(m.stone,f,-4.02,4.02,9.66,1.37,.343,.578);
  }
}

function corner(k: Kit, i: number) {
  const {m, box, cylinder} = k;
  const p = elevations[i](15.2,0,15.2);
  const f = localFace(p[0],p[2], i === 3 ? -3*pi/4 : i*pi/2-pi/4);
  const top = 106.71;
  // The pylons change from granite to metal at the bank roof. Beside
  // each, a slender vertical slit keeps its own reflection to the crown.
  for (const s of signs) {
    const edge = s > 0 ? elevations[(i+3)%4] : elevations[i];
    const end = tangent(edge,-s*13.54);
    box(m.stone,0,podium/2,.16,2.39,podium,.91,end);
    box(m.pearl,0,(top+podium)/2,.13,2.22,top-podium,.92,end);
    box(m.dark,-s*.87,64.43,.597,.44,68.21,.06,end);
    for (let j=0;j<7;j++) {
      const low = 30.57+j*9.68;
      m.blue.quad(end(-s*.87+.204,low,.632),end(-s*.87+.204,low+9.66,.632),
        end(-s*.87-.204,low+9.66,.632),end(-s*.87-.204,low,.632),i+1,j*3,i,j*3+3);
    }
    box(m.pearl,-s*.074,101.6,.75,2.55,10.22,.47,end);
    box(m.steel,-s*.066,106.76,.673,2.58,.127,.82,end);
  }
  box(m.stone,0,podium/2,-.24,2.37,podium,1.72,f);
  box(m.pearl,0,(podium+top)/2,-.15,2.33,top-podium,1.88,f);
  box(m.pearl,0,101.6,.744,2.5,10.22,.94,f);
  box(m.steel,0,106.76,.18,2.56,.126,2.11,f);
  const [x,,z]=f(0,0,-1.136);
  cylinder(m.steel,x,106.72,z,1.27,.67,1.21,18);
  cylinder(m.louver,x,107.33,z,1,.6,1,16);
  cylinder(m.pearl,x,107.66,z,1.087,.147,1.095,18);
  cylinder(m.exit,x,107.84,z,.126,.249,.172,8);
  const a=f(-1.22,96.54,1.2),b=f(1.22,96.54,1.2),c=f(0,95.25,.796);
  m.steel.triangle(a,b,c);
  m.steel.triangle(a,c,f(-1.165,96.52,.746));
  m.steel.triangle(c,b,f(1.165,96.52,.746));
}

function shaft(k: Kit, f: Face, side: number) {
  const {box,m,cylinder} = k;
  for (let j=1; j<divisions.length; j++) {
    const a = divisions[j-1], b = divisions[j], u = side*19+j;
    const glass = a>=-4.02 && b<=4.02 ? m.blue : m.sky;
    const vision = (side===0 || side===1) && a>=-11.7 && b<=11.7;
    if (vision) {
      panels(glass,f,a,b,podium,office,u,6,20);
      panels(m.clear,f,a,b,office,office+2.64,u,26,1);
      panels(glass,f,a,b,office+2.64,roof,u,26+2.64/pitch,2-2.64/pitch);
      const line = (h: number,thick: number,offset: number) => {
        m.steel.strut(f(a,office+h,arc(a)-offset),f(b,office+h,arc(b)-offset),thick);
      };
      line(.66,.085,.052);
      line(2.51,.123,.055);
      box(m.steel,0,office+1.269,-.045,.076,2.538,.128,tangent(f,a));
    } else panels(glass,f,a,b,podium,roof,u,6,22);
    if (Math.abs(a)>12) continue;
    // A handful of projecting awnings interrupt the blue reflectors.
    for (let level=2+(j+side)%4;level<20;level+=4) {
      if ((j*7+level*13+side*5)%9!==1) continue;
      const x = (a+b)/2, leaf = tangent(f,x), y = podium+level*pitch+1.38;
      const w = (b-a)*.66;
      m.sky.quad(leaf(w/2,y,.28),leaf(w/2,y+.52,.091),leaf(-w/2,y+.52,.091),leaf(-w/2,y,.28),u+.9,level+.2,u+.2,level+.45);
      box(m.dark,0,y,.275,w,.063,.109,leaf);
      for (const s of signs) m.dark.strut(leaf(s*w/2,y,.258),leaf(s*w/2,y+.517,.076),.051);
    }
  }
  for (const s of signs) {
    for (const x of [7.74,11.7]) {
      const post = tangent(f,x*s);
      const w = x===7.74 ? .67 : 1.18;
      box(m.pearl,0,(roof+podium)/2,.156,w,roof-podium+.63,.878,post);
      box(m.steel,-s*(w/2-.092),(roof+podium)/2,.607,.04,roof-podium,.063,post);
    }
    // Tubular shaft columns continue through the granite base beside
    // the entrance. Stop the four on the shared party wall at the roof.
    const bottom = side===1 ? podium-.34 : grade;
    const [x,,z] = f(s*4.02,0,arc(4.02)+.111);
    cylinder(m.pearl,x,(roof+.68+bottom)/2,z,.58,roof+.68-bottom,.58,16);
    cylinder(m.steel,x,bottom+.68,z,.637,1.36,.64,16);
    for (const y of [3,4.77,6.57,8.41,10.13,11.96,13.86,15.81,17.95,22.05,podium,roof+.46]) {
      if (y>bottom+1.4) cylinder(m.steel,x,y,z,.597,.052,.597,16);
    }
  }
  // Two storeys per pale outer frame. The tall central light skips the
  // upper floor lines. The last two levels form the deep top opening.
  for (const row of [0,1,2,4,6,8,10,12,14,16,18]) {
    const y = podium+row*pitch;
    const wide = row===0 || row===1 || row===2 || row===4 || row===6 || row===14;
    const h = row===2 ? 1.27 : .895;
    if (wide) curvedBand(m.pearl,f,-12.4,12.4,y,h,.428,.655);
    else for (const s of signs) curvedBand(m.pearl,f,s<0 ? -12.4 : 4,s<0 ? -4 : 12.4,y,h,.428,.655);
  }
  curvedBand(m.dark,f,-13.4,13.4,roof-.37,.297,.225,.39);
  curvedBand(m.pearl,f,-13.5,13.5,roof+.286,.985,.541,1.16);
  curvedBand(m.steel,f,-13.6,13.6,roof+.813,.12,.612,1.39);
}

export function elevationsAndBase(k: Kit) {
  elevations.forEach((f,i) => {
    if (i!==1) lowerFloors(k,f,i);
    shaft(k,f,i);
    corner(k,i);
  });
}
