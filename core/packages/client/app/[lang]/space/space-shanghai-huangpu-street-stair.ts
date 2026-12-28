import type { Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { box, foot, mezzanine, pair, pane, run, shifted, type House } from './space-shanghai-huangpu-street-kit';
import { landing, landingHalf, sillY, headY, landingY } from './space-shanghai-huangpu-street-shell';

export const stairStart = -10.352;
const start = stairStart, going = .311, steps = 10, rise = (mezzanine-foot)/(2*steps);
const turn = start-going*steps;
type Profile = [number,number][];

function turning(m: Members, f: Face, x: number, y: number, z: number, h: number, r: number, profile: Profile, n: number) {
  const point=(i: number, j: number) => {
    const [height,scale]=profile[j], t=i*2*Math.PI/n;
    return f(x+r*scale*Math.cos(t),y+h*height,z+r*scale*Math.sin(t));
  };
  for (const i of run(n)) {
    const top=profile.length-1;
    for (let j=0;j<top;j++) m.quad(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j));
    m.triangle(point(i,top),f(x,y+h,z),point(i+1,top));
  }
}

function newel(k: House, x: number, y: number, d: number) {
  const {m,east:{f}}=k;
  const profile: Profile=[
    [0,.81],[.118,.81],[.148,.68],[.173,.74],[.214,.594],[.659,.56],[.693,.703],
    [.718,.713],[.731,.554],[.754,.784],[.803,.982],[.832,1],[.873,.897],
    [.888,.72],[.907,.788],[.925,.673],[.943,.777],[.974,.625],[1,.118],
  ];
  const h=1.208, r=.149;
  turning(m.wood,f,x,y,d,h,r,profile,16);
  // The chestnut terminals have a fluted stem, an acanthus cup and a
  // scalloped cap. Each carved leaf uses the profile of the turned newel.
  for (const i of run(12)) {
    const angle=i*Math.PI/6;
    const p=(a: number,b: number,c: number) => f(x+b*r*Math.cos(angle+c),y+a*h,d+b*r*Math.sin(angle+c));
    m.oak.strut(p(.23,.59,0),p(.657,.564,0),.009);
    const q=p(.762,.84,0), v=p(.862,.95,0);
    for (const s of pair) {
      const a=p(.81,1.01,s*.218), b=p(.84,1.002,s*.18);
      const mid=p(.826,1.08,0);
      if (s>0) {
        m.oak.triangle(q,mid,a); m.oak.triangle(a,mid,b); m.oak.triangle(mid,v,b);
      } else {
        m.oak.triangle(q,a,mid); m.oak.triangle(a,b,mid); m.oak.triangle(mid,b,v);
      }
    }
    m.oak.chain([p(.944,.784,0),p(.973,.644,0),p(1,.126,0)],.011);
  }
}

function balustrade(k: House, upper: boolean) {
  const {m,east:{f}}=k, x=upper?4.808:2.454, s=upper?1:-1;
  const base=upper?landingY:foot;
  const point=(i: number,h: number,across=x) => f(across,base+i*rise+h,(upper?turn:start)+s*i*going);
  for (const [y,w,d] of [[.102,.118,.137],[.19,.127,.047],[.904,.104,.082],[.97,.144,.062],[1.017,.107,.032]])
    m.wood.strut(point(0,y),point(steps,y),w,4,d);
  // Arched upper cut-outs sit on a level rail over three turned spindles
  // in each double tread. The two flights flank the original lift shaft.
  for (let i=0;i<steps;i+=2) {
    const mid=(upper?turn:start)+s*(i+1)*going, cy=base+rise*(i+1)+.476;
    if (i>0) m.wood.strut(point(i,.07),point(i,.94),.089);
    box(m.wood,f,x,cy,mid,.091,.061,2*going-.039);
    const arch=run(10).map(j=>{
      const a=j*Math.PI/9;
      return f(x,cy+.045+.215*Math.sin(a),mid+.221*Math.cos(a));
    });
    m.wood.chain(arch,.054);
    for (const end of pair)
      m.wood.strut(f(x,cy+.017,mid+.221*end),f(x,cy+.097,mid+.221*end),.048);
    for (const j of [-1,0,1]) {
      const t=i+1+.554*j, y=base+rise*t+.152;
      turning(m.wood,f,x,y,mid+s*j*.554*going,cy-y-.019,.047,
        [[0,.96],[.16,.85],[.26,.547],[.49,.687],[.64,1],[.76,.784],[.83,.53],[1,.85]],6);
    }
  }
  const wall=upper?6.63:.637;
  m.wood.strut(point(0,.266,wall),point(steps,.266,wall),.079,4,.146);
  m.oak.strut(point(0,.349,wall),point(steps,.349,wall),.096,4,.04);
}

function flight(k: House, upper: boolean) {
  const {m,east:{f}}=k, s=upper?1:-1;
  const center=upper?5.722:1.534;
  const z=upper?turn:start, y=upper?landingY:foot;
  const width=1.966;
  for (const i of run(steps)) {
    const v=y+(i+1)*rise, d=z+s*i*going;
    const front=d-.016*s;
    box(m.wood,f,center,v-rise/2-.018,d+s*.017,width,rise-.034,.038);
    box(m.oak,f,center,v-.03,d+s*(going/2-.012),width+.028,.06,going+.023);
    box(m.wood,f,center,v-.037,front,width+.046,.045,.026);
    for (const side of pair) {
      const x=center+side*width/2;
      const face=[f(x,v-.046,d),f(x,v-.046,d+s*going),
        f(x,v-.292,d+s*going),f(x,v-.292-rise,d)];
      if (side*s<0) face.reverse();
      m.wood.quad(face[0],face[1],face[2],face[3]);
    }
  }
  const left=center-width/2, right=center+width/2;
  const low=(x: number)=>f(x,y-.292,z), high=(x: number)=>f(x,y+rise*steps-.292,z+s*steps*going);
  m.wood.quad(low(s>0?left:right),low(s>0?right:left),high(s>0?right:left),high(s>0?left:right));
  balustrade(k,upper);
}

function grille(k: House, f: Face) {
  const {m}=k, h=sillY;
  for (const y of [.036,.348,.584,1.021])
    box(m.iron,f,0,h+y,.033,landingHalf*2,.028,.045);
  for (let i=-4;i<=4;i++)
    m.iron.strut(f(i*.247,h+.039,.038),f(i*.247,h+1.022,.038),.023);
  for (const x of [-.741,-.247,.247,.741]) {
    const point=(u: number,y: number): Vec3=>f(x+u,h+y,.061);
    for (const s of pair) {
      const arc=run(12).map(i=>{
        const t=i/11, angle=t*1.695*Math.PI-1.221, r=.105-.079*t;
        return point(s*(.117+r*Math.cos(angle)),.46+r*Math.sin(angle));
      });
      m.iron.chain([point(0,.066),point(s*.127,.176),point(s*.17,.29),...arc],.016);
      m.iron.chain([point(s*.213,.073),point(s*.121,.248),point(0,.348)],.019);
    }
  }
}

function openSash(k: House) {
  const {m}=k, f=shifted(k.edge(8).f,landing);
  const z=-.162, h=sillY, top=headY-.478;
  for (const s of pair) {
    box(m.wood,f,s*(landingHalf-.043),(headY+h)/2,z,.086,headY-h,.164);
    const half=landingHalf-.079;
    const leaf: Face=(x,y,d=0) => f(s*half+.376*x-s*.92662*d,y,z+s*.92662*x+.376*d);
    const l=s>0?-half:0, r=s>0?0:half;
    pane(m.clear,leaf,l,r,h+.017,top-.014,0);
    for (const x of [l+.037,r-.037])
      box(m.wood,leaf,x,(h+top)/2,0,.074,top-h-.028,.091);
    for (const i of run(5))
      box(m.wood,leaf,(l+r)/2,h+.048+(top-h-.096)*i/4,0,r-l-.123,i%4 ? .044 : .079,.086);
    box(m.brass,leaf,-s*(half-.102),h+.944,-.07,.036,.164,.049);
  }
  for (const y of [h,top,headY]) box(m.wood,f,0,y,z,2*landingHalf+.026,.095,.174);
  pane(m.clear,f,-landingHalf,landingHalf,top,headY,z);
  box(m.sill,f,0,h-.047,z,2*landingHalf+.291,.094,.511);
  grille(k,f);
}

export function staircase(k: House) {
  const {m,east:{f}}=k;
  box(m.wood,f,3.628,landingY-.091,(turn-16.121)/2,6.216,.182,turn+16.121);
  box(m.tile,f,3.628,landingY-.009,(turn-16.064)/2,6.029,.026,turn+15.988);
  for (const s of pair)
    box(m.wood,f,3.629+s*2.981,landingY+.181,(turn-16.037)/2,.089,.365,turn+16.037);
  flight(k,false); flight(k,true);
  newel(k,2.454,foot,start+.038);
  newel(k,2.454,landingY,turn-.041);
  newel(k,4.808,landingY,turn-.041);
  newel(k,4.808,mezzanine,start+.039);
  // The second-floor landing is bounded even at the open side of flight one.
  const end=start+.092;
  for (const y of [.119,.819,.963])
    box(m.wood,f,1.604,mezzanine+y,end,2.108,.084,.098);
  for (const i of run(11))
    turning(m.wood,f,.658+i*.173,mezzanine+.127,end,.793,.043,
      [[0,1],[.12,.85],[.22,.55],[.44,.61],[.62,1],[.77,.62],[1,.923]],6);
  openSash(k);
}
