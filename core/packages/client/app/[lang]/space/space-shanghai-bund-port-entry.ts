import { type Face, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { apron, arc, canopyY, doorZ, hall, pairs, point, seq, spring,
  type Port } from './space-shanghai-bund-port-kit';
import { elephants } from './space-shanghai-bund-port-sculpture';

function court({m,slab,drum,box,bow,street}: Port) {
  // Clip the forecourt to the west side of Taiping Road. The turning
  // circle is flush, with alternating light stone and dark fan-shaped setts.
  const lot: Plan = [[-26,-43.5],[9,-43.5],[24.82,-27.71],[24.82,-4.1],[-26,-4.1]];
  slab(lot,0,apron,m.pavers);
  const z = -31.83;
  const ring = (i: number, radius: number, y: number): Vec3 => {
    const turn=i*Math.PI/36;
    return [radius*Math.cos(turn),y,z+radius*Math.sin(turn)];
  };
  const courses = [0,4.46,4.63,7.68,8.6,10.06,10.19];
  for (const i of seq(72)) {
    const y=apron+.005;
    m.marble.triangle([0,y,z],ring(i+1,courses[1],y),ring(i,courses[1],y));
    for (let k=1; k<courses.length-1; k++) {
      const a=courses[k], b=courses[k+1];
      const mat = k===2 ? m.pavers : k===4 && i%3!==0 ? m.satin : m.basalt;
      mat.quad(ring(i,a,y),ring(i+1,a,y),ring(i+1,b,y),ring(i,b,y));
    }
  }
  for (const k of pairs) {
    for (const j of seq(5)) {
      const x=k*(12.13+1.52*j);
      drum(m.edge,[x,apron+.316,-21],.119,.632,.115,10);
      drum(m.lamp,[x,apron+.57,-21],.121,.038,.121,10);
    }
    for (const j of seq(3)) {
      const x=k*(2.51+3.02*j);
      box(m.basalt,[x,apron+.002,-21.07],[.47,.009,.83]);
      for (let n=0; n<4; n++) box(m.edge,[x-.156+n*.104,apron+.009,-21.07],[.054,.009,.804]);
    }
  }
  // A short rise and an uninterrupted stone landing carry both drums
  // and the threshold of the central automatic door.
  const floor = bow.slice(0,-1).concat(street.slice(0,14),[[-11.68,-20.64],[11.68,-20.64]],street.slice(31,-1));
  slab(floor,0,hall,m.marble);
  box(m.basalt,[0,.252,-20.81],[23.32,.084,.36]);
  box(m.edge,[0,hall-.018,-20.657],[23.31,.028,.047]);
  for (const i of seq(11)) {
    box(m.satin,[(i-5)*2.4,hall+.001,-5.12],[.017,.004,26.3]);
    box(m.satin,[0,hall+.002,-17.12+i*2.4],[24.03,.004,.017]);
  }
}

function canopy({m,shade,box,sign}: Port) {
  const edge=arc([shade[0],...shade.slice(10).reverse()],20);
  const back=arc(shade.slice(3,8),20);
  // The fascia is visibly shallower than the OSM roof projection. Trim
  // the rafters at the lobby glazing, keeping the central canopy open.
  for (const p of back) p[1]=doorZ+.122+.22*Math.max(0,Math.abs(p[0])-10.59);
  // The survey's subsidiary outline is the overhead canopy. The space
  // directly beneath it remains open for drop-off and foot traffic.
  for (const i of seq(21)) {
    const a=edge[i], b=back[i];
    const y=canopyY;
    m.edge.strut(point(a,y-.14),point(b,y-.14),.185,4,.448);
    if (i===20) break;
    const c=edge[i+1], d=back[i+1];
    m.silver.strut(point(a,y),point(c,y),.604,4,.626);
    m.slate.strut(point(a,y-.244),point(c,y-.244),.629,4,.091);
    m.skin.quad(point(a,y+.117),point(b,y+.117),point(d,y+.117),point(c,y+.117));
    if (i%2) m.warm.strut(point(a,y-.373),point(b,y-.373),.04,4,.045);
  }
  const fascia: Face = (x,y,out=0) => [-x,y,-23.463+.0072*x*x-out];
  const signBase=canopyY+.48;
  for (const i of seq(6)) {
    const x=(i-2.5)*3.37;
    for (const k of pairs) {
      const u=x+.59*k;
      m.edge.strut(fascia(u,canopyY+.27,-.16),fascia(u,signBase+1.39,-.146),.071);
      m.edge.strut(fascia(u,signBase+1.08,-.15),fascia(u,canopyY+.05,-1.04),.064);
    }
  }
  sign(fascia,'国际港务大厦',[0,signBase+1.287,-.102],20.18,2.514,.22,m.blue);
  for (const k of pairs) box(m.slate,[k*10.58,5.286,doorZ],[.247,9.79,.361]);
  m.edge.strut(point(back[0],canopyY-.131),point(back[4],canopyY-.131),.477,4,.538);
  m.edge.strut(point(back[16],canopyY-.131),point(back[20],canopyY-.131),.477,4,.538);
  box(m.edge,[0,canopyY-.131,doorZ+.127],[21.54,.543,.496]);
}

function revolvingDoor({m,drum}: Port, x: number) {
  const y=hall, h=y+2.842, r=1.734;
  drum(m.edge,[x,h+.054,doorZ],r+.077,.181,r+.077,28);
  drum(m.dark,[x,h-.049,doorZ],r+.05,.041,r+.05,28);
  drum(m.silver,[x,y+1.42,doorZ],.064,2.84,.064,8);
  // Open arcs on the approach and lobby sides. Thin swing leaves meet
  // their centre post, separate from the accessible sliding entrance.
  const at = (a: number, y: number, t=r): Vec3 => [x+t*Math.cos(a),y,doorZ+t*Math.sin(a)];
  for (const phase of [0,Math.PI]) {
    for (const j of seq(7)) {
      const a=phase-.866+j*1.732/7, b=a+1.732/7;
      m.lowIron.quad(at(a,y),at(a,h),at(b,h),at(b,y));
      m.silver.strut(at(a,y+.055),at(b,y+.055),.087);
      m.blue.quad(at(a,y+1.03,r+.007),at(a,y+1.12,r+.007),at(b,y+1.12,r+.007),at(b,y+1.03,r+.007));
    }
    for (const k of pairs) {
      const a=phase+.866*k;
      m.edge.strut(at(a,y),at(a,h),.052);
    }
  }
  for (const i of seq(4)) {
    const a=.72+i*Math.PI/2;
    const top=at(a,h-.12,r-.085), base=at(a,y+.063,r-.085);
    m.lowIron.quad([x,y+.063,doorZ],[x,h-.12,doorZ],top,base);
    m.edge.strut(base,top,.044);
    m.edge.strut([x,y+.064,doorZ],base,.065);
    m.edge.strut([x,y+1.05,doorZ],at(a,y+1.05,r-.084),.05,6);
  }
}

function entrance(port: Port) {
  const {m,box} = port;
  const top=hall+2.987;
  const pane = (x0: number, x1: number, bottom: number, high: number, z: number) => {
    m.lowIron.quad([x0,bottom,z],[x0,high,z],[x1,high,z],[x1,bottom,z]);
  };
  for (const k of pairs) {
    revolvingDoor(port,k*6.54);
    for (const [a,b] of [[1.409,4.806],[8.274,10.56]]) pane(a*k,b*k,hall,top,doorZ);
    pane(1.409*k,2.846*k,hall,top-.18,doorZ-.087);
    for (const x of [1.409,2.846,4.806,8.274]) box(m.edge,[x*k,(hall+top)/2,doorZ],[.064,top-hall,.086]);
    box(m.dark,[1.46*k,hall+1.21,doorZ-.18],[.027,.794,.047]);
    box(m.blue,[2.154*k,hall+1.097,doorZ-.1],[1.418,.077,.016]);
    box(m.blue,[3.84*k,hall+1.097,doorZ-.011],[1.914,.077,.017]);
    box(m.blue,[9.424*k,hall+1.097,doorZ-.011],[2.237,.077,.017]);
  }
  box(m.edge,[0,top-.03,doorZ],[21.28,.129,.223]);
  box(m.slate,[0,top-.122,doorZ-.035],[5.768,.112,.216]);
  box(m.warm,[0,top-.189,doorZ-.07],[4.91,.033,.077]);
  // Cable net, clamps and the two arms of each spider fitting.
  pane(-10.581,10.581,top,canopyY,doorZ);
  for (const i of seq(11)) {
    const x=(i-5)*1.975;
    m.edge.strut([x,top,doorZ+.061],[x,canopyY,doorZ+.061],.022);
    for (const y of [top+2.29,top+4.58]) {
      for (const k of pairs) m.edge.strut([x-.132,y-k*.121,doorZ+.024],[x+.132,y+k*.121,doorZ+.024],.039);
      if (!i) m.edge.strut([-10.6,y,doorZ+.062],[10.6,y,doorZ+.062],.021);
    }
  }
}

function groundGlazing({m,street,river,drum}: Port) {
  const glaze=(path: Plan, high: number) => {
    for (let i=0;i<path.length-1;i++) {
      const a=path[i], b=path[i+1];
      m.lowIron.quad(point(a,hall),point(a,high),point(b,high),point(b,hall));
      m.edge.strut(point(a,hall+.103),point(b,hall+.103),.227,4,.206);
      if (i%2===0) m.edge.strut(point(a,hall),point(a,high),.064);
      for (const y of [3.52,6.63,9.71]) m.edge.strut(point(a,y),point(b,y),.048);
    }
  };
  const window=seq(65).map(i=>river(i,-1.75*Math.min(1,i/3,(64-i)/3)));
  glaze(window,spring);
  glaze(street.slice(0,14).concat([[-10.6,doorZ]]),canopyY);
  glaze([[10.6,doorZ],...street.slice(31)],canopyY);
  for (const k of pairs) {
    for (const [x,z] of [[3.36,-15.24],[9.65,-15.24],[17.21,-12.93],[20.47,-7.89]]) {
      drum(m.marble,[x*k,(spring+hall)/2,z],.73,spring-hall,.73,16);
      for (const h of [hall+.1,2.51,4.6,6.675,8.75,10.842]) drum(m.satin,[x*k,h,z],.736,.024,.736,16);
    }
  }
  // Forked legs carry the triangular grid down to the plaza. A second,
  // heavier pair of leaning columns occurs every third fork.
  for (const j of seq(10)) {
    const i=5+6*j, base=point(river(i,-.36),hall), fork=point(river(i,.12),7.67);
    m.edge.strut(base,fork,.493,8);
    for (const k of pairs) {
      const head=point(river(i+3*k,.28),spring);
      m.silver.strut(fork,head,.337,8);
      if ((j+1)%3===0) m.edge.strut(point(river(i+3*k,-.38),hall),point(river(i,.24),spring),.6,8);
    }
  }
  for (const i of [0,64]) m.silver.strut(point(window[i],hall),point(window[i],spring),.53,8);
}

export function entry(port: Port) {
  court(port);
  canopy(port);
  groundGlazing(port);
  entrance(port);
  elephants(port);
}
