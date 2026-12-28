import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { both, pi, seq, type Gallery } from './space-shanghai-north-shipping-gallery-kit';

const centre = 5.087, radius = 1.218;
const bend = 3.382, end = bend+radius*pi/2, span = end+6.245;
// The front LED canvas rolls around two radiused corners onto the flank
// walls. Parameter u is distance along the unfolded display in metres.
const screen: Face = (u,y,d=0) => {
  const t=Math.abs(u), sign=u<0?-1:1;
  if (t<bend) return [centre+u,y,-7.262+d];
  const a = Math.min(pi/2,(t-bend)/radius);
  return [centre+sign*(bend+(radius-d)*Math.sin(a)),y,
    -7.262+radius-(radius-d)*Math.cos(a)+Math.max(0,t-end)];
};

export function cinema(room: Gallery) {
  const { m, box, patch, light } = room;
  // A pale viewing floor in front of the glass, and an acoustic projection
  // booth behind the row. The floor-to-screen joint is free of barriers.
  box(m.dark,[5.114,2.12,3.988],[9.564,4.24,.091]);
  box(m.dark,[5.114,4.153,-1.655],[9.564,.213,11.39]);
  for (const x of [1.242,2.759,4.276,5.793,7.31,8.827]) {
    box(m.ink,[x,3.478,3.899],[1.507,.867,.163]);
    box(m.dawn,[x,3.476,3.814],[1.432,.812,.016]);
    box(m.glass,[x,3.476,3.797],[1.431,.81,.021]);
    for(const k of [-1,1]) box(m.alloy,[x+k*.717,3.476,3.776],[.022,.826,.029]);
  }
  for (const side of both) {
    const x=centre+side*4.608;
    box(m.ink,[x,2.012,.218],[.136,4.024,.125]);
    box(m.ink,[x+side*.119,2.011,-6.756],[.162,4.022,1.129]);
    box(m.ink,[x-side*.659,2.011,-7.338],[1.287,4.022,.082]);
    if (side<0) box(m.dark,[x-.069,2.018,.693],[.295,4.036,.883]);
    else box(m.dark,[x+.066,2.016,2.103],[.294,4.032,3.753]);
    for (const z of [-5.315,-2.744,-.681]) light([x-side*.452,2.813,z],.422);
  }
  patch(m.white,96,1,(u,v)=>screen(span*(2*u-1),3.989+v*.04,.024));
  for (const x of [2.48,5.087,7.693]) light([x,2.94,-6.814],.537);
  // Low haze at the skyline, then a sequence of swells in progressively
  // deeper blues. No film frames, external textures or animated shaders.
  const bounds = [(u:number)=>0*u,(u:number)=>1.193+.115*Math.cos(u*.717),
    (u:number)=>2.151+.056*Math.sin(u*1.188),(u:number)=>2.687+.013*Math.cos(u*1.07),
    (u:number)=>2.793+.013*Math.cos(u*1.07),(u:number)=>3.286+.069*Math.sin(u+.33),()=>4.025];
  for(const [i,mat] of [m.abyss,m.sea,m.blue,m.dawn,m.sea,m.abyss].entries()) {
    patch(mat,96,2,(a,b)=>{
      const u=(a*2-1)*span;
      return screen(u,(1-b)*bounds[i](u)+b*bounds[i+1](u));
    });
  }
  for(const j of seq(9)) {
    const width = j===3?.036:j<4?.016:.009;
    const phase=j*.24, delta=.016+.003*j;
    patch(j===3?m.white:j%2?m.line:m.dawn,157,1,(a,b)=>{
      const u=(a*2-1)*span;
      const y=.706+.242*Math.sin(u*1.882+phase)+.167*Math.sin(u*3.21-.2*phase)+.044*j;
      return screen(u,y+(b-.5)*width,delta);
    });
  }
  for(const j of seq(44)) {
    const u=span*Math.cos(57.127*j), y=1.259+1.34*(.5+.5*Math.sin(9.873*j));
    const w=.026+.137*(.5+.5*Math.sin(j*134.916));
    patch(j%4?m.dawn:m.line,2,1,(a,b)=>screen(u*(1-.021)+w*(a-.5),y+b*.012,.027));
  }
  vessel(room);
  row(room);
}

function vessel({ m, box, light }: Gallery) {
  // The stationary light drawing is a sectional elevation of a boxship.
  const at=(x:number,y:number,d=.064)=>screen(x,y,d);
  const hull=[[-2.938,2.122],[-2.796,1.826],[-2.695,1.623],[2.276,1.623],
    [2.527,1.853],[3.038,2.108],[2.22,2.108],[2.019,2.05],[-2.237,2.05],[-2.487,2.12]];
  const ring=hull.map(([x,y])=>at(x,y));
  m.line.chain(ring,.023,4,true);
  m.white.strut(at(-2.677,1.721),at(2.366,1.721),.012);
  for(const j of seq(16)) {
    const x=(j-7.5)*.28;
    if (j===3||j===4) continue;
    for (const k of seq(j<2||j>13?2:3)) {
      const y=2.133+.127*k;
      const line=j%3===1 ? m.white : m.line;
      line.chain([at(x-.123,y-.053),at(x+.123,y-.053),at(x+.123,y+.053),at(x-.123,y+.053)],.019,4,true);
    }
  }
  const tower=[[-1.478,2.058],[-1.478,2.645],[-1.602,2.721],[-1.602,2.788],
    [-.646,2.788],[-.646,2.721],[-.761,2.645],[-.761,2.058]];
  m.white.chain(tower.map(([x,y])=>at(x,y)),.019,4);
  for (const i of seq(4)) m.line.strut(at(-1.394,2.204+.103*i),at(-.845,2.204+.103*i),.018);
  for (const i of seq(6)) box(m.white,[-1.448+i*.128,2.742,.066],[.096,.041,.018],screen);
  m.line.strut(at(-1.106,2.794),at(-1.106,3.14),.026);
  m.white.strut(at(-1.346,2.982),at(-.866,2.982),.017);
  light(at(-1.169,2.223,.189),.365);
}

function row({ m, box, drum, cushion, light }: Gallery) {
  // One glass railing and an open end stair give a sightline across the
  // entry floor while leaving a walkable aisle in front of the chairs.
  box(m.gun,[6.244,.299,2.404],[7.02,.598,3.042]);
  box(m.cloud,[6.244,.632,2.405],[7.024,.068,3.044]);
  for (const i of seq(4)) {
    const x=1.637+i*.313, h=(i+1)*.1665;
    box(m.alloy,[x,(h-.021)/2,1.742],[.311,h-.021,1.271]);
    box(m.cloud,[x,h-.011,1.743],[.313,.022,1.272]);
    box(m.white,[x-.158,h-.028,1.743],[.012,.012,1.247]);
  }
  box(m.dark,[1.531,.412,3.163],[2.392,.824,1.565]);
  for (const i of seq(6)) {
    const x=2.747+i*1.16;
    const p=(x:number,y:number):Vec3=>[x,y,.796];
    m.glass.quad(p(x,.117),p(x,1.612),p(x+1.153,1.612),p(x+1.153,.117));
    box(m.gun,[x,.826,.795],[.039,1.633,.053]);
    box(m.alloy,[x+.577,1.608,.795],[1.162,.014,.023]);
    box(m.white,[x+.577,.197,.741],[.198,.033,.014]);
    box(m.gun,[x+.577,1.017,.794],[1.147,.044,.046]);
    box(m.alloy,[x+.577,.147,.793],[1.158,.088,.063]);
    for (const k of [.147,1.005])box(m.alloy,[x+k,.673,.784],[.047,.082,.066]);
  }
  box(m.gun,[9.707,.825,.794],[.043,1.635,.053]);
  box(m.line,[6.227,.182,.744],[6.932,.015,.016]);
  for(const i of seq(7)) {
    const x=3.234+i*.98;
    box(m.ink,[x,.749,2.876],[.781,.166,.872]);
    drum(m.gun,[x,.911,2.883],.219,.208,14,.262);
    cushion(m.chair,[x,1.076,2.829],[.656,.194,.734],.074,-.047);
    cushion(m.chair,[x,1.417,3.153],[.692,.737,.161],.073,.178);
    cushion(m.chair,[x,1.796,3.202],[.563,.299,.217],.104,.162);
    for(const s of both) {
      const u=x+s*.377;
      box(m.ink,[u,1.093,2.828],[.121,.327,.624]);
      cushion(m.chair,[u,1.279,2.812],[.158,.153,.653],.069,.073);
      drum(m.ink,[u,1.368,2.633],.043,.012,10);
      const path: Vec3[]=[[x+s*.276,1.198,3.017],[x+s*.301,1.388,3.034],[x+s*.289,1.671,3.081]];
      m.amber.chain(path,.009,5);
    }
    box(m.gun,[x,1.013,2.451],[.618,.206,.073]);
    box(m.ink,[x,1.021,2.406],[.481,.103,.024]);
    box(m.white,[x,3.979,2.798],[.19,.028,.048]);
    light([x,3.86,2.798],.236);
  }
}
