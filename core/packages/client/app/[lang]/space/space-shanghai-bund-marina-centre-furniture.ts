import { localFace, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { box, library, pane, pi, range, signs, type Jiayu } from './space-shanghai-bund-marina-centre-kit';

// Thin book spines are visible only from the aisle. Keep the bookcase,
// shelves and cabinet profiles volumetric; the books share their backing.
function sequence(k: Jiayu, f: Face, x: number, y: number, width: number, pitch: number,
  depth: number, seed: number, close: boolean) {
  const {m} = k;
  const paper = [m.crimson,m.cloth,m.white,m.marine,m.pine,m.plaster,m.walnut,m.dark,m.hide,m.white,m.brass];
  const n = Math.max(5,Math.floor(width/(close ? .077 : .122)));
  const step = width/n;
  const wave = (i: number) => Math.abs(Math.sin((seed+173+i*17.627)*26.117));
  for (const j of range(n)) {
    const h = pitch*(.571+wave(j)*.335);
    const a = x-width*.5+j*step, b = a+step-.006;
    const z = depth-.023*wave(j+7);
    const mat = paper[(Math.floor(wave(j-27)*8.6)+j+seed)%paper.length];
    const tilt = j===0 && seed%3===0 ? step*.654 : 0;
    if (tilt && n>10) continue;
    const lean = j===1 && seed%3===0 && n>10 ? -step*.888 : 0;
    mat.quad(f(b,y,z),f(b+lean,y+h,z),f(a+lean,y+h,z),f(a,y,z));
    if (close) {
      m.cloth.quad(f(a+lean,y+h,z-.101),f(a+lean,y+h,z),f(b+lean,y+h,z),f(b+lean,y+h,z-.101));
      if (j%5===3) pane(m.brass,f,a+.009,b-.009,y+h*.61,y+h*.66,z+.002);
      if (j%8===1 || lean) mat.quad(f(a,y,z-.102),f(a,y,z),f(a+lean,y+h,z),f(a+lean,y+h,z-.102));
    }
  }
}

export function casework(k: Jiayu, f: Face, x: number, base: number, w: number, h: number,
  count: number, seed: number, light = false, shelfLight = false) {
  const {m} = k;
  const frame = light ? m.plaster : m.walnut;
  const pitch = h/count;
  pane(light ? m.crimson : m.mahogany,f,x-w/2,x+w/2,base,base+h,-.265);
  for (const side of signs) {
    box(frame,x+side*(w-.066)*.5,base+h*.5,-.149,.062,h+.041,.387,f);
  }
  for (const row of range(count+1)) {
    const y = base+pitch*row;
    const a = x-(w-.087)/2, b = x+(w-.087)/2;
    // The sides terminate inside the uprights and the backs meet the
    // cabinet panel. Only the top, bottom and front lips can be seen.
    pane(frame,f,a,b,y-.019,y+.019,.046);
    frame.quad(f(a,y+.019,-.265),f(a,y+.019,.046),f(b,y+.019,.046),f(b,y+.019,-.265));
    frame.quad(f(a,y-.019,-.265),f(b,y-.019,-.265),f(b,y-.019,.046),f(a,y-.019,.046));
    if (shelfLight && row) pane(m.lamp,f,a+.031,b-.031,y-.037,y-.019,.044);
    if (row===count) continue;
    const inset = (seed*37+row*19)%9===2 ? .241*w : 0;
    sequence(k,f,x+inset*.5,y+.021,w-.173-inset,pitch,.014,seed*13+row,
      (seed<18 && row<4) || (shelfLight && row<2));
  }
}

export function chair(k: Jiayu, x: number, y: number, z: number, angle: number, office = false) {
  const {m} = k;
  const f = localFace(x,z,angle);
  const trim = office ? m.steel : m.mahogany;
  const seat = office ? m.dark : m.cloth;
  box(trim,0,y+.433,0,.517,.074,.493,f);
  box(seat,0,y+.493,.016,.496,.079,.476,f);
  for (const s of signs) {
    if (!office) {
      trim.strut(f(s*.239,y+.012,.236),f(s*.215,y+.419,.206),.041);
      trim.strut(f(s*.231,y+.015,-.26),f(s*.219,y+.42,-.211),.043);
      trim.chain([f(s*.221,y+.688,-.253),f(s*.259,y+.664,.169),f(s*.218,y+.43,.169)],.035);
    }
    trim.strut(f(s*.213,y+.438,-.214),f(s*.228,y+1.026,-.296),.047);
  }
  if (office) {
    m.steel.strut(f(0,y+.057),f(0,y+.414),.079,6);
    for (const j of range(4)) {
      m.frame.strut(f(0,y+.101),f(.31*Math.cos(j*pi/2),y+.031,.31*Math.sin(j*pi/2)),.046);
    }
  }
  box(trim,0,y+1.012,-.289,.509,.054,.069,f);
  box(seat,0,y+.809,-.251,.43,.358,.092,f);
  if (!office) box(m.brass,0,y+.603,-.233,.431,.018,.074,f);
}

function bankersLamp(k: Jiayu, x: number, y: number, z: number) {
  const {m,cylinder} = k;
  cylinder(m.brass,x,y+.028,z,.119,.051,.095,10);
  m.brass.strut([x,y+.034,z],[x,y+.325,z],.061,6);
  const end = .157;
  const arc = (s: number,i: number): Vec3 => [x+end*s,y+.328+.098*Math.sin(i*pi/7),z+.107*Math.cos(i*pi/7)];
  for (const s of signs) {
    m.brass.strut([x,y+.242,z],[x+s*.175,y+.275,z],.022);
    m.brass.strut([x+s*.175,y+.269,z],[x+s*.175,y+.357,z],.022);
    m.brass.strut([x+s*.175,y+.354,z],[x+s*.136,y+.354,z],.029);
  }
  for (let j=0;j<7;j++) {
    m.emerald.quad(arc(-1,j),arc(1,j),arc(1,j+1),arc(-1,j+1));
    for (const s of signs) {
      const p: Vec3 = [x+s*end,y+.328,z];
      m.emerald.triangle(p,arc(s,s>0?j+1:j),arc(s,s>0?j:j+1));
    }
  }
  m.lamp.quad(arc(-1,7),arc(1,7),arc(1,0),arc(-1,0));
}

export function desk(k: Jiayu, x: number, z: number) {
  const {m} = k, y = library;
  box(m.mahogany,x,y+.774,z,2.601,.082,1.145);
  box(m.walnut,x,y+.707,z,2.484,.076,1.068);
  box(m.mahogany,x,y+.896,z,2.426,.213,.138);
  box(m.brass,x,y+.996,z,2.489,.019,.163);
  for (const s of signs) {
    const side = x+s*1.102;
    box(m.mahogany,side,y+.399,z,.142,.628,.839);
    box(m.walnut,side,y+.092,z,.222,.17,1.009);
    box(m.brass,side,y+.181,z,.203,.025,.949);
    bankersLamp(k,x+s*.867,y+.817,z);
    for (const d of signs) {
      chair(k,x+d*.531,library,z+s*.846,s<0 ? 0 : pi);
    }
  }
  if (Math.abs(x*z)%2<1) {
    box(m.crimson,x-.437,y+.842,z+.321,.311,.034,.241);
    box(m.plaster,x-.432,y+.866,z+.317,.296,.021,.232);
    box(m.crimson,x-.437,y+.88,z+.321,.311,.009,.241);
  }
}
