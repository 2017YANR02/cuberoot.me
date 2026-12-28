import type { Plan, Point } from './space-shanghai-block';
import {
  along, clear, first, frame, pair, tau, theatre as f, rugHeight, type SocialKit,
} from './space-shanghai-pearl-lodge-social-kit';
import { cinemaU, seats } from './space-shanghai-pearl-lodge-social-seats';
import { waterBar } from './space-shanghai-pearl-lodge-social-bar';

// The two archive photos show opposite ends of this room. The bar and
// inverted glasses face the projection surface across a single round rug.
const wallR = 4.436, screenV = 3.552, lid = clear-.101;
const cut = Math.asin(screenV/wallR);
const rugV = .512, rugR = 2.238;
function room(k: SocialKit) {
  const { m, quad, beam, box, light } = k;
  function face(p: Point, q: Point, i: number, flat = false) {
    const t = along(f,p,q);
    const w = Math.hypot(q[0]-p[0],q[1]-p[1]);
    const side = (mat: typeof m.ink, lo: number, hi: number, d: number) =>
      quad(mat,t(-w/2,lo,d),t(w/2,lo,d),t(w/2,hi,d),t(-w/2,hi,d));
    side(m.black,0,.114,0);
    side(m.nickel,.114,.135,.001);
    side(m.acoustic,.135,lid-.161,0);
    side(m.soffit,lid-.161,clear-.002,0);
    side(m.cool,.061,.08,.003);
    side(m.cool,.096,.101,.003);
    side(m.warm,lid-.186,lid-.168,.004);
    beam(m.silver,t(-w/2,.142),t(-w/2,lid-.171),.007);
    if (flat || i%12===0) {
      box(t,m.nickel,[.058,lid-.165,.033],[-w/2,lid/2+.028,.013]);
      box(t,m.cool,[.024,lid-.179,.021],[-w/2,lid/2+.03,.038]);
      light(t(-w/2,1.248,.083));
    }
    // Flush acoustic grilles follow the curve, leaving the front unobstructed.
    if (!flat && [5,16,42,53].includes(i)) {
      box(t,m.velvet,[.222,.316,.019],[0,1.787,.004]);
      for (let j=0;j<8;j++) box(t,m.ink,[.176,.009,.008],[0,1.684+.029*j,.015]);
    }
  }
  const at = (i: number): Point => {
    const a = Math.PI-cut+(Math.PI+2*cut)*i/60;
    return [wallR*Math.cos(a),wallR*Math.sin(a)];
  };
  for (let i=0;i<60;i++) face(at(i),at(i+1),i);
  face(at(60),at(0),60,true);
  // A full-depth screen casing, soundbar, and upright stereo pair.
  // Keep the projection surface blank, without media, titles or logos.
  const screen = frame(f,cinemaU,0,screenV,Math.PI);
  box(screen,m.black,[2.571,1.489,.092],[0,1.344,.046],.022);
  box(screen,m.nickel,[2.486,1.407,.011],[0,1.344,.094]);
  box(screen,m.screen,[2.458,1.3825,.01],[0,1.344,.103]);
  box(screen,m.black,[1.201,.074,.093],[0,.463,.062],.027);
  box(screen,m.ink,[1.14,.046,.022],[0,.464,.112],.009);
  for (const s of pair) {
    const t = frame(screen,s*1.402,0,.057);
    box(t,m.velvet,[.107,.923,.088],[0,1.282,0],.037);
    for (const h of [.976,1.289,1.599]) {
      k.orb(t,m.black,[0,h,.046],[.042,.042,.009],12);
      k.orb(t,m.ink,[0,h,.052],[.028,.028,.007],10);
    }
  }
  // The stair lies outside the acoustic lining. The south-facing
  // opening aligns with both descending and ascending stair flights.
  const edge = frame(f,2.4,0,.28);
  for (const s of pair) {
    box(edge,m.ink,[.068,2.183,.086],[s*1.074,1.0915,0]);
    box(edge,m.cool,[.011,2.159,.008],[s*1.056,1.083,.045]);
  }
  box(edge,m.acoustic,[2.211,.354,.081],[0,2.365,0]);
  box(edge,m.silver,[2.106,.026,.067],[0,2.18,.011]);
  // Enclose the dark stair return on the two exposed sides.
  box(f,m.acoustic,[.059,lid,2.858],[1.267,lid/2,-1.153]);
  box(f,m.velvet,[.061,.125,2.858],[1.265,.063,-1.153]);
  box(f,m.cool,[.01,2.244,.021],[1.236,1.261,.213]);
  box(f,m.acoustic,[2.229,lid,.051],[2.386,lid/2,-2.61]);
}

function ceiling(k: SocialKit) {
  const { g, m, box, drum, strip, light } = k;
  const point = (x: number,v: number): Point => {
    const [u,,z]=f(x,0,v);
    return [u,z];
  };
  const outline: Plan = Array.from({length:70},(_,i)=>{
    const a = tau*i/70;
    return point(4.398*Math.cos(a),4.398*Math.sin(a));
  });
  const holes: Plan[] = [
    [[1.3,-2.58],[3.5,-2.58],[3.5,.28],[1.3,.28]].map(([a,b])=>point(a,b)),
    Array.from({length:40},(_,i)=>point(cinemaU+.816*Math.cos(i*tau/40),rugV+.816*Math.sin(i*tau/40))),
  ];
  g.extrude({points:outline,holes},first+lid,.074,m.soffit);
  const t = frame(f,cinemaU,0,rugV);
  drum(m.warm,t(0,lid+.073),.817,.012,40);
  drum(m.silver,t(0,lid+.024),.704,.042,40,.723);
  drum(m.acoustic,t(0,lid-.005),.691,.018,40);
  strip(t,m.warm,[0,lid-.016,0],.679,.028,40,0,tau,true);
  // Individual punched metal rosettes in the circular ceiling insert.
  for (let j=1;j<6;j++) {
    const count = 6*j;
    for (let i=0;i<count;i++) {
      const a = tau*i/count+.081*j;
      const p = frame(t,.114*j*Math.cos(a),0,.114*j*Math.sin(a),a);
      const w = i%3===1 ? .057 : .037;
      box(p,i%4 ? m.nickel : m.silver,[w,.004,.024],[0,lid-.015,0]);
    }
  }
  light(t(0,lid-.042));
  for (const [x,z] of [[-2.218,-1.81],[.36,-1.756],[-2.79,1.336],[.586,1.546],[1.933,1.586]]) {
    drum(m.nickel,f(x,lid-.019,z),.078,.039,12,.086);
    drum(m.warm,f(x,lid-.042,z),.053,.009,12);
    light(f(x,lid-.06,z));
  }
  for (let j=0;j<2;j++) {
    const p = frame(t,2.825,0,1.725+j*.28);
    box(p,m.nickel,[.772,.019,.172],[0,lid-.008,0]);
    for (let i=0;i<5;i++) box(p,m.black,[.692,.008,.012],[0,lid-.019,(i-2)*.028]);
  }
}

function rug(k: SocialKit) {
  const { m, batch, quad, strip } = k;
  const t = frame(f,cinemaU,0,rugV);
  const pos = (i: number,r: number,y=rugHeight) => t(r*Math.cos(i*tau/60),y,r*Math.sin(i*tau/60));
  // Radial divisions leave enough vertices for the pools beneath the chairs.
  for (let i=0;i<60;i++) {
    batch(m.velvet).triangle(t(0,rugHeight),pos(i+1,rugR/10),pos(i,rugR/10));
    for (let j=1;j<10;j++) {
      const a = j*rugR/10, b = (j+1)*rugR/10;
      quad(m.velvet,pos(i,a),pos(i+1,a),pos(i+1,b),pos(i,b));
    }
    quad(m.black,pos(i,rugR,0),pos(i,rugR),pos(i+1,rugR),pos(i+1,rugR,0));
  }
  for (let i=0;i<60;i++) {
    const a=i*tau/60,b=(i+1)*tau/60;
    strip(t,i<30 ? m.cool : m.lilac,[0,rugHeight+.002,0],rugR-.056,.022,1,a,b);
  }
  strip(t,m.nickel,[0,rugHeight+.001,0],rugR-.024,.009,60);
}

export function cinema(k: SocialKit) {
  room(k);
  ceiling(k);
  rug(k);
  seats(k);
  waterBar(k);
}
