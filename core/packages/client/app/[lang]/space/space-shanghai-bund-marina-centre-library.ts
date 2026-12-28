import { localFace, type Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { box, facing, glassLine, library, nave, pane, pi, range, signs, type Jiayu } from './space-shanghai-bund-marina-centre-kit';
import { casework, desk } from './space-shanghai-bund-marina-centre-furniture';

const rear = -17.71, head = glassLine-.221, rise = 9.151, radius = 4.849;
const length = head-rear;

// Intrados and mouldings are separate bands. In the principal room four
// coffered bays span the documented 14 m high central nave, with painted
// green ribs and a pair of lower side galleries.
export function vault(k: Jiayu, f: Face, from: number, to: number, height: number, r: number,
  bays: number, main = false) {
  const {m} = k;
  const n = main ? 20 : 10;
  const low = library+height;
  const p = (i: number,z: number,d: number): Vec3 => f((r-d)*Math.cos(i*pi/n),low+(r-d)*Math.sin(i*pi/n),z);
  function band(mat: Members, a: number, b: number, d: number) {
    for (const i of range(n)) mat.quad(p(i,a,d),p(i,b,d),p(i+1,b,d),p(i+1,a,d));
  }
  function rim(mat: Members, z: number, outside: number, inside: number, s: number) {
    for (const i of range(n)) {
      const j = s>0 ? i : n-i;
      mat.quad(p(j,z,outside),p(j+s,z,outside),p(j+s,z,inside),p(j,z,inside));
    }
  }
  band(m.plaster,from,to,0);
  const unit = (to-from)/bays;
  for (let j=0;j<=bays;j++) {
    const z = from+j*unit;
    const w = main ? .14 : .078, d = main ? .235 : .109;
    band(m.white,z-w,z+w,d);
    if (main) band(m.pine,z-w*.571,z+w*.571,d+.008);
    for (const s of signs) rim(m.plaster,z+s*w,0,d,s);
    if (j===bays) break;
    if (main) {
      // Cross battens meet the longitudinal plaster coffers at the ribs.
      for (let i=1;i<5;i++) {
        const c = z+unit*i/5;
        band(m.white,c-.075,c+.075,.082);
        for (const s of signs) rim(m.plaster,c+s*.075,0,.082,s);
      }
      for (let i=1;i<n;i++) {
        m.white.strut(p(i,z+.097,.042),p(i,z+unit-.097,.042),.144,4,.103);
      }
      for (const i of [2.5,5.5,8.5,11.5,14.5,17.5]) {
        for (const t of [.1,.5,.9]) {
          const a = z+unit*t;
          m.lamp.quad(p(i-.097,a-.075,.035),p(i-.097,a+.075,.035),
            p(i+.097,a+.075,.035),p(i+.097,a-.075,.035));
        }
      }
    } else {
      const a = z+unit/2;
      m.lamp.quad(p(4.883,a-.074,.046),p(4.883,a+.074,.046),p(5.117,a+.074,.046),p(5.117,a-.074,.046));
    }
  }
}

function stacks(k: Jiayu) {
  const {m} = k, y = library;
  const pitch = (length-1.161)/6;
  for (const s of signs) {
    const f = localFace(s*4.492,(rear+head)/2,s*pi/2);
    box(m.plaster,0,y+4.59,-.495,length,9.18,.271,f);
    for (const u of signs) {
      const x = u*(length-.537)/2;
      box(m.plaster,x,y+4.62,-.114,.516,9.24,.647,f);
      for (let j=0;j<4;j++) box(m.pine,x,y+1.166+j*2.254,.221,.347,2.068,.034,f);
      box(m.white,x,y+8.92,.119,.788,.304,.512,f);
    }
    for (let i=0;i<6;i++) {
      const x = (i-2.5)*pitch;
      const id = i+(s>0?0:9);
      // Twelve cabinet fronts, six per side, with recessed green grilles.
      box(m.walnut,x,y+.381,-.084,pitch-.049,.763,.357,f);
      for (const t of signs) {
        box(m.mahogany,x+t*pitch*.237,y+.389,.088,pitch*.421,.573,.063,f);
        box(m.walnut,x+t*pitch*.237,y+.387,.126,pitch*.393,.508,.028,f);
        box(m.brass,x+t*.109,y+.503,.154,.042,.068,.037,f);
      }
      casework(k,f,x,y+.764,pitch-.088,2.913,7,id);
      box(m.pine,x,y+4.061,.028,pitch-.064,.741,.193,f);
      const count = 12, h = .641, width = pitch-.231;
      for (let r=0;r<=count;r++) {
        const u = width*(r/count-.5);
        for (const d of signs) {
          const du = Math.min(h*.4,width*.5-u);
          if (du>.01) m.mahogany.strut(f(x+u,y+4.061-d*h/2,.132),
            f(x+u+du,y+4.061+d*(du*2.5-h/2),.132),.015);
        }
      }
      casework(k,f,x,y+4.845,pitch-.147,3.254,7,id+20,true);
    }
    for (const i of range(7)) {
      const x = (i-3)*pitch;
      box(m.walnut,x,y+2.22,.042,.172,4.441,.203,f);
      box(m.pine,x,y+2.199,.153,.099,3.045,.021,f);
      box(m.mahogany,x,y+.21,.074,.224,.42,.239,f);
      box(m.plaster,x,y+6.503,.022,.212,3.612,.249,f);
      box(m.white,x,y+8.299,.087,.338,.236,.345,f);
    }
    for (const h of [.104,3.701,4.445,4.561,4.768]) box(m.mahogany,0,y+h,.082,length-.651,.087,.281,f);
    box(m.walnut,0,y+4.543,.19,length-.995,.235,.541,f);
    for (const h of [4.695,5.212,5.493]) m.mahogany.strut(f(-3*pitch,y+h,.441),f(3*pitch,y+h,.441),.046);
    for (const i of range(65)) {
      const u = pitch*6*(i/64-.5);
      m.mahogany.strut(f(u,y+4.66,.441),f(u,y+5.503,.441),i%8===0 ? .047 : .018);
    }
    for (const h of [8.158,8.371,8.719,8.912]) box(m.plaster,0,y+h,.039,length,.128,.494,f);
    box(m.lamp,0,y+8.819,.129,length,.048,.204,f);
    box(m.brass,0,y+8.548,.256,length,.042,.047,f);
    for (const x of [3.814,3.935]) box(m.walnut,s*x,y+.006,(rear+head)/2,.049,.01,length);
  }
}

// The large arc belongs to the plasterwork. The considerably smaller
// Roman clock sits in the upper lights of the central arched window.
function clock(k: Jiayu) {
  const {m} = k;
  const y = library+9.042, z = rear+.675;
  const radial = (a: number,r: number,d=0): Vec3 => [r*Math.sin(a),y+r*Math.cos(a),z+d];
  for (const r of [.714,1.035,1.116]) {
    const pts = range(40).map(i=>radial(i*pi/20,r));
    m.dark.chain(pts,r===1.116 ? .076 : .041,4,true);
  }
  for (const j of range(60)) {
    const a = j*pi/30;
    m.brass.strut(radial(a,j%5===0 ? .994 : 1.036),radial(a,1.103),j%5===0 ? .022 : .013);
  }
  const numbers = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  for (const [i,number] of numbers.entries()) {
    const a = i*pi/6;
    const mark = (u: number,v: number): Vec3 => {
      const r = .878+v;
      return [r*Math.sin(a)+u*Math.cos(a),y+r*Math.cos(a)-u*Math.sin(a),z+.021];
    };
    const line = (u: number,v: number,b: number,w: number) => m.dark.strut(mark(u,v),mark(b,w),.033);
    for (let j=0;j<number.length;j++) {
      const c = number[j], off = (j-(number.length-1)*.5)*.091;
      if (c==='I') line(off,-.117,off,.117);
      else for (const t of signs) line(off+t*.04,.117,c==='X'?off-t*.04:off,-.117);
    }
    m.dark.strut(radial(a,.14,.051),radial(a,.711,.051),.016);
  }
  for (const [a,r] of [[-pi/3,.538],[pi/3,.897]]) {
    m.brass.strut(radial(a,-.128,.117),radial(a,r,.117),.073,6);
  }
  m.brass.strut(radial(0,0,-.358),radial(0,0,.155),.164,10);
}

function clerestory(k: Jiayu) {
  const {m} = k, z = rear+.216;
  const spring = library+8.468, base = library+4.301;
  const arch = (t: number,r: number,d: number): Vec3 => [r*Math.cos(t),spring+r*Math.sin(t),z+d];
  const ring = (mat: Members, r0: number, r1: number, d: number) => {
    for (const j of range(36)) {
      const a = pi*j/36, b = pi*(j+1)/36;
      mat.quad(arch(a,r1,d),arch(b,r1,d),arch(b,r0,d),arch(a,r0,d));
    }
  };
  for (const s of signs) {
    box(m.plaster,s*3.494,spring-.099,z+.014,2.615,.312,.318);
    for (const ax of [2.948,4.021]) {
      const x = ax*s;
      pane(m.enamel,facing,x-.386,x+.386,base,spring-.217,z,0,2,0,2);
      for (const u of signs) {
        box(m.white,x+u*.436,(base+spring)/2,z+.027,.096,spring-base,.163);
        for (const j of range(11))
          pane(m.pine,facing,x+u*.44-.041,x+u*.44+.041,base+.35*j,base+.16+.35*j,z+.116);
      }
      for (const j of range(4)) box(m.frame,x,base+.792+j*.821,z+.043,.787,.043,.049);
      pane(m.glass,facing,x-.39,x+.39,base,spring-.20,z+.086);
    }
    box(m.white,s*2.123,(spring+base)/2,z+.053,.239,spring-base,.373);
    box(m.pine,s*1.979,(spring+base)/2,z+.168,.069,spring-base,.115);
  }
  // A dark leaded fanlight and paired narrow mirrors flank the dial.
  const r = 1.984;
  pane(m.steel,facing,-r,r,base,spring,z);
  for (const i of range(24))
    m.steel.triangle(arch(0,0,0),arch(pi*i/24,r,0),arch(pi*(i+1)/24,r,0));
  for (let j=-3;j<=3;j++) {
    const x = j*r/3, h = spring+Math.sqrt(Math.max(0,r*r-x*x));
    box(m.dark,x,(base+h)/2,z+.085,.059,h-base,.082);
  }
  for (let i=0;i<=5;i++) {
    const y = base+.841*i;
    box(m.dark,0,y,z+.097,3.986,.046,.068);
  }
  for (let i=1;i<8;i++)
    m.dark.strut(arch(0,0,.095),arch(pi*i/8,r,.095),.041);
  pane(m.glass,facing,-r,r,base,spring,z+.141);
  ring(m.dark,1.945,2.046,.174);
  ring(m.white,2.046,2.449,.178);
  ring(m.lamp,2.453,2.49,.145);
  ring(m.pine,2.547,2.609,.138);
  ring(m.mahogany,3.759,3.812,.138);
  ring(m.white,3.857,3.994,.171);
  for (const j of range(9)) {
    const a = (j+.5)*pi/9;
    const [x,y] = arch(a,3.177,0);
    const coin = (i: number): Vec3 => [x+.364*Math.cos(pi*i/7),y+.364*Math.sin(pi*i/7),z+.115];
    for (const i of range(14)) m.cloth.triangle([x,y,z+.115],coin(i),coin(i+1));
    const t = j*pi/9;
    if (j) m.pine.strut(arch(t,2.638,.144),arch(t,3.719,.144),.066);
  }
  clock(k);
}

function doors(k: Jiayu) {
  const {m} = k, y = library;
  const h = 3.107, r = 1.361;
  for (const s of signs) {
    const x = s*(nave+r)/2;
    box(m.plaster,x,y+h/2,rear,nave-r,h,.257);
    box(m.mahogany,s*(r+.097),y+1.645,rear+.126,.187,3.29,.183);
    // Open leaves reveal a continuous route from the cream arched gallery.
    const f = localFace(s*(r-.074),rear+.161,-s*1.427);
    box(m.walnut,-s*.603,y+1.524,0,1.221,3.041,.1,f);
    for (const t of signs) {
      box(m.mahogany,-s*.603,y+1.524,t*.06,1.054,2.801,.027,f);
      box(m.brass,-s*1.06,y+1.351,t*.114,.042,.679,.036,f);
    }
    casework(k,localFace(x,rear+.365,0),0,y+.52,2.784,2.411,6,s+62);
    box(m.walnut,x,y+.255,rear+.19,2.901,.511,.517);
  }
  box(m.plaster,0,y+(14.174+h)/2,rear,2*nave,14.174-h,.263);
  box(m.mahogany,0,y+h+.117,rear+.163,3.056,.27,.177);
  box(m.mahogany,0,y+3.831,rear+.437,9.689,1.031,.832);
  box(m.brass,0,y+4.337,rear+.834,9.751,.062,.057);
  for (const j of range(8)) {
    const x = (j-3.5)*1.166;
    box(m.walnut,x,y+3.844,rear+.86,1.116,.872,.044);
    pane(m.pine,facing,x-.492,x+.492,y+3.462,y+4.22,rear+.887);
  }
  for (let i=0;i<=36;i++) {
    const x = (i-18)*.257;
    m.mahogany.strut([x,y+4.249,rear+.81],[x,y+5.228,rear+.81],.031);
  }
  box(m.mahogany,0,y+5.219,rear+.81,9.481,.074,.061);
  clerestory(k);
}

export function biographyHall(k: Jiayu) {
  const {m} = k, y = library;
  vault(k,facing,rear,head,rise,radius,4,true);
  stacks(k);
  doors(k);
  for (const s of signs) {
    box(m.plaster,s*4.976,y+6.479,(rear+head)/2,.239,12.947,head-rear+.094);
    for (const z of [-5.321,-8.994,-12.667]) desk(k,s*2.252,z);
    box(m.walnut,s*3.58,y+.358,glassLine-.928,.327,.714,.484);
    box(m.mahogany,s*3.58,y+.758,glassLine-.928,.426,.107,.563);
  }
  for (const z of [rear+1.718,glassLine-1.799]) box(m.walnut,0,y+.006,z,7.671,.011,.058);
  pane(m.glass,facing,-nave,nave,y+.024,y+.665,glassLine-.447);
  m.steel.strut([-nave,y+.692,glassLine-.447],[nave,y+.692,glassLine-.447],.042);
}
