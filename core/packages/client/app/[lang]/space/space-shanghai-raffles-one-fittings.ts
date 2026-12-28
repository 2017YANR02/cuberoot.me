import type { Face, Point } from './space-shanghai-block';
import { box, ellipse, loft, pad, panel, pi, plain, post, profile, rounded, signs, turn, upright,
  type Paint, type Studio } from './space-shanghai-raffles-one-kit';
import type { Vec3 } from './space-state';

// The workstation chair has an open white frame. The boardroom takes a
// graphite variant on chromed bases with a taller upholstered shell.
export function swivel(k: Studio, f: Face, office = false) {
  const {m} = k;
  const frame = office ? m.porcelain : m.nickel;
  post(m.charcoal,0,.258,0,.048,.302,7,.036,f);
  post(frame,0,.345,0,.034,.165,7,.035,f);
  for (let leg=0; leg<5; leg++) {
    const g=turn(f,0,0,leg*2*pi/5);
    frame.strut(g(0,.148,.026),g(0,.071,.274),.044,4,.03);
    post(m.ink,0,0,0,.042,.046,8,.042,(u,y,z=0)=>g(y,.042+u,.279-z));
    box(m.ink,0,.069,.272,.052,.047,.053,g);
  }
  loft(m.leather,f,0,0,rounded(.508,.483,.099,3),[[.391,.88],[.43,1],[.474,.973]]);
  const back: Point[] = Array.from({length:7},(_,j) => {
    const t = (j-3)*.221;
    return [.42*Math.sin(t),-.298+.351*(1-Math.cos(t))];
  });
  upright(m.leather,f,back,.505,office ? .925 : 1.125,.049,-.066);
  const h = office ? .928 : 1.122;
  if (office) {
    const rim = back.map(([x,z]):Vec3=>f(x,h,z-.069));
    frame.chain(rim,.028);
    frame.strut(f(0,.414,-.164),f(0,.595,-.321),.066,4,.049);
  } else {
    for (const y of [.617,.763,.908,1.032]) {
      m.charcoal.chain(back.map(([x,z])=>f(x,y,z+.025-(y-.505)*.106)),.009);
    }
  }
  for (const s of signs) {
    const x=.271*s;
    frame.chain([f(x*.79,.405,-.073),f(x,.492,-.121),f(x,.682,-.084)],.031);
    box(m.ink,x,.687,-.038,.057,.032,.256,f);
    if (!office) frame.strut(f(.19*s,.407,-.196),f(.189*s,.659,-.288),.036);
    if (office) {
      frame.strut(f(0,.58,-.326),f(.209*s,.729,-.308),.035);
      frame.strut(f(.209*s,.725,-.308),f(.249*s,.926,-.294),.032);
    }
  }
}

export function lounge(k: Studio, f: Face, fabric: Paint) {
  const {m}=k;
  post(m.charcoal,0,.019,0,.296,.038,16,.268,f);
  post(m.nickel,0,.18,0,.048,.34,8,.056,f);
  pad(fabric,f,0,.363,0,.719,.171,.657,16);
  const shell: Point[]=[];
  for (let i=0; i<=12; i++) {
    const a=(i-6)*.309;
    shell.push([.361*Math.sin(a),-.318*Math.cos(a)]);
  }
  upright(fabric,f,shell,.28,.657,.098,-.068);
  pad(fabric,f,0,.649,-.28,.594,.344,.175);
}

export function screen(k: Studio, f: Face, w: number, h: number, y: number, active = false) {
  const {m} = k;
  box(m.ink,0,y,0,w,h,.038,f);
  panel(m.screen,0,y,.021,w-.032,h-.038,f);
  box(m.nickel,0,y-h*.5+.008,.021,w-.017,.014,.007,f);
  box(m.opal,w*.407,y-h*.5+.008,.026,.014,.004,.004,f);
  if (!active) return;
  // Anonymous chart graphics, without client or market data.
  const start = -w*.423, step = w*.85/23;
  const left = y-h*.219;
  for (const line of [.155,.318,.481,.644,.807]) {
    panel(m.charcoal,0,y+h*(line-.5),.023,w*.913,.002,f);
  }
  const curve: Vec3[]=[];
  for (let i=0; i<24; i++) {
    const x=start+i*step, v=i/23;
    const j=Math.sin(16.8*v)*.061+Math.sin(36*v)*.042;
    const a = left + h*(.108+.337*v+j);
    curve.push(f(x,a,.028));
    const d=(.065+.092*Math.abs(Math.sin(i*1.86)))*h;
    panel(i%4<2?m.cyan:m.coral,x,left-.035*h-d*.5,.026,.64*step,d,f);
  }
  m.amber.chain(curve,Math.max(.0027,h*.007));
  for (const [i,d] of [[0,.091],[1,.132],[2,.081]]) {
    panel(i===1?m.coral:m.cyan,w*(-.367+.176*i),y+h*.368,.026,w*d,h*.026,f);
  }
}

export function workstation(k: Studio, f: Face, desk: number, index: number) {
  const {m}=k;
  const stand = index%3===1 ? m.nickel : m.charcoal;
  box(stand,0,desk+.012,0,.221,.024,.158,f);
  box(stand,0,desk+.164,-.028,.048,.313,.047,f);
  box(m.ink,0,desk+.264,.017,.087,.095,.078,f);
  screen(k,turn(f,0,.061,0),index%3===2 ? .643 : .603,.355,desk+.343,index%7===2);
  box(m.charcoal,0,desk+.011,.316,.397,.022,.124,f);
  for(let i=0; i<4; i++) {
    box(m.ink,0,desk+.024,.275+i*.026,.371,.005,.019,f);
  }
  loft(m.charcoal,f,.312,.302,ellipse(.068,.103,8),[[desk+.001,1],[desk+.031,.766]]);
  if (index%4===1) {
    mug(k,f,-.391,desk,.284,m.porcelain);
  } else if (index%3===2) {
    const pad = turn(f,-.459,.201,.116);
    box(m.wenge,0,desk+.013,0,.137,.025,.206,pad);
    box(m.stone,.003,desk+.026,.002,.123,.006,.188,pad);
    box(m.bronze,.032,desk+.034,.006,.009,.009,.129,pad);
  }
}

export function mug(k: Studio, f: Face, x: number, y: number, z: number, ceramic: Paint) {
  const {m} = k;
  post(ceramic,x,y+.046,z,.036,.092,11,.044,f);
  post(m.wenge,x,y+.093,z,.036,.003,10,.036,f);
  const path:Vec3[]=[];
  for (let i=0; i<=5; i++) {
    const t = i*pi/5;
    path.push(f(x+.035+Math.sin(t)*.033,y+.049+Math.cos(t)*.027,z));
  }
  ceramic.chain(path,.008,5);
}

export function volume(k: Studio, f: Face, x: number, y: number, z: number, i: number) {
  const {m}=k;
  const p=[m.stone,m.coral,m.amber,m.ink,m.ivory,m.cyan,m.taupe][i%7];
  const h=.217+(i%3)*.04;
  box(p,x,y+h/2,z,.049,h,.19,f);
  panel(m.bronze,x,y+h*.719,z+.096,.033,.018,f);
  panel(m.nickel,x,y+.027,z+.096,.039,.009,f);
}

// The tree crowns consist of folded, double-sided lanceolate leaves rather
// than scaled spheres. Deterministic whorls keep the silhouette repeatable.
export function tree(k: Studio, x: number, y: number, z: number, h: number, pot: Paint, twigs = 7) {
  const {m} = k;
  const ox = (a:number,b:number,c:number):Vec3 => [x+a*h,y+b*h,z+c*h];
  const r = .119*h, hyd = .241*h;
  loft(pot,plain,x,z,ellipse(r*2,r*2,16),[[y,.814],[y+.021*h,.892],[y+hyd*.96,1],[y+hyd,1.005]]);
  post(m.wenge,x,y+hyd+.001,z,.949*r,.004,14);
  const fork = ox(.012,.525,-.016);
  m.wenge.strut(ox(0,.23,0),fork,h*.022,6);
  for (let i=0; i<twigs; i++) {
    const angle=i*2.3996;
    const c = Math.cos(angle), s = Math.sin(angle);
    const span=.097+.028*(i%5), sky=.724+.043*(i%6);
    const start=ox(c*span*.62,.644+.023*(i%4),s*span*.62);
    const tip=ox(c*span,sky,s*span);
    m.wenge.strut(fork,start,.012*h,5); m.wenge.strut(start,tip,.008*h);
    m.wenge.strut(ox(c*span,sky-.076,s*span),ox(c*span,sky+.076,s*span),.005*h);
    for (let j=0; j<11; j++) {
      const a=angle+j*2.4, u=Math.cos(a), v=Math.sin(a);
      const b=sky+(j-5)*.0147;
      const d=(.082+.017*(j%4)), slope=.096*Math.sin(j*1.519+i);
      const stem=ox(c*span,b,s*span);
      const left=ox(c*span+d*.5*u-.022*v,b+slope*.75+.009,s*span+d*.5*v+.022*u);
      const right=ox(c*span+d*.5*u+.022*v,b+slope*.75+.005,s*span+d*.5*v-.022*u);
      const spine=ox(c*span+d*.45*u,b+slope*.72+.028,s*span+d*.45*v);
      const end=ox(c*span+d*u,b+slope,s*span+d*v);
      m.leaf.quad(spine,stem,left,end); m.leaf.quad(spine,end,right,stem);
    }
  }
}

export function vase(k: Studio, x: number, y: number, z: number, size: number) {
  const {m}=k;
  loft(m.ivory,plain,x,z,ellipse(size*.485,size*.485,16),
    [[y,.63],[y+size*.217,1],[y+size*.45,.706],[y+size*.527,.338]]);
  for (let i=0; i<5; i++) {
    const a=i*2.391, u=Math.cos(a),v=Math.sin(a),b=.918+.126*(i%3);
    const f=profile(x,z,a);
    m.leaf.strut([x,y+size*.42,z],[x+size*.399*u,y+size*b,z+size*.399*v],.008);
    for (const s of signs) {
      m.leaf.quad(f(size*.213,y+size*(b-.205),0),f(size*.235,y+size*(b-.06),s*.123*size),
        f(size*.351,y+size*(b-.018),s*.251*size),f(size*.31,y+size*(b-.163),s*.097*size));
    }
    post(i%2===0?m.rust:m.amber,x+size*.394*u,y+size*b,z+size*.394*v,.027*size,.103*size,6,.067*size);
  }
}
