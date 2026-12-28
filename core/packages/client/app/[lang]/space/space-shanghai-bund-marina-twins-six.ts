import { between, length, planPoint, type Plan, type Point } from './space-shanghai-block';
import { railing } from './space-shanghai-walkway';
import {
  box, column, deck, downlight, elevation, fillet, floor, pane, panel, second, xyz, type Twins,
} from './space-shanghai-bund-marina-twins-kit';

// The 27 April 2026 Hongkou revision supersedes the 2024 facade scheme.
// Keep the skew west wall and the notched atrium abutment. Heights follow
// the published 7.50 ground datum, +13.50 L2 and 4.40 typical floors.
const base:Plan = [
  [-19.52,-51.6],[4.05,-51.6],[4.05,-36],[0,-36],[0,-23.8],
  [-2.08,-23.8],[-2.08,-7.65],[-22.56,-7.65],[-25.25,-18.9],
];
const mezzanine:Plan = [
  [-20.39,-51.84],[4.05,-51.84],[4.05,-36],[0,-36],[0,-23.8],
  [-1.03,-23.8],[-1.03,-3.65],[-24.28,-3.65],[-26.94,-17.31],
];
const glass:Plan = [
  [-20.61,-51.94],[4.05,-51.94],[4.05,-36],[0,-36],[0,-12.74],
  [-.46,-12.74],[-.46,-.84],[-10.48,-.84],[-10.48,-1.92],
  [-14.15,-1.92],[-14.15,-.84],[-27.61,-.84],[-27.61,-14.33],[-29.19,-14.33],
];
const canopy:Plan = [
  [-21.21,-52.2],[4.05,-52.2],[4.05,-36],[0,-36],[0,-23.8],
  [.25,-23.8],[.25,.27],[-30.14,.27],[-30.14,-14.72],
];
const roof=deck+58.85, crest=deck+59.95;

function facade(k:Twins,plan:Plan,lo:number,hi:number,levels:number,first:number) {
  const {m}=k;
  const upper=plan===glass;
  for(let i=0;i<plan.length;i++) {
    const {face:f,span:w}=elevation(plan[(i+1)%plan.length],plan[i]);
    const n=Math.max(1,Math.round(w/1.46));
    const shaft=(i===1||i===2)&&upper;
    if (shaft) {
      const divide=floor(9);
      pane(m.office,f,0,w,lo,divide,0,n,6,22*i,first);
      pane(m.vent,f,0,w,divide,hi,0,n,4,22*i,8);
    } else pane(m.lowE,f,0,w,lo,hi,0,n,levels,22*i,first);
    for(let j=0;j<n;j++) {
      const x=j*w/n;
      const mat=shaft?m.zinc:upper?m.dark:m.champagne;
      panel(mat,f,[x,(lo+hi)*.5,.013],[shaft ? .154 : upper ? .033 : .082,hi-lo,shaft ? .247 : .046]);
    }
    if(shaft) {
      for(let row=0;row<levels*4;row++) {
        const y=lo+.19+row*1.1;
        if(y>=floor(9)) panel(m.silver,f,[w*.5,y,.078],[w,.122,.127]);
        else if(row%4===0) {
          panel(m.vent,f,[w*.5,y+.234,.049],[w,.923,.126]);
          panel(m.silver,f,[w*.5,y+.692,.114],[w,.058,.071]);
        }
      }
      continue;
    }
    for(let level=0;level<levels;level++) {
      const y=lo+level*(hi-lo)/levels;
      panel(m.zinc,f,[w*.5,y+.045,.045],[w,.12,.151]);
      if(!upper||w<3) continue;
      // Narrow vents sit high in alternate glazing bays. Their heads meet
      // the horizontal frame. Keep the intervening silicone joints flush.
      for(let j=1;j<n;j+=4) {
        const x=(j+.5)*w/n, left=x-.453, right=x+.453;
        m.silver.strut(f(left,y+3.024,.027),f(right,y+3.024,.027),.036);
        for(const s of [left,right]) m.silver.strut(f(s,y+3.02,.035),f(s,y+4.37,.033),.028);
      }
    }
  }
}

// Cantilevered slab returns. The wide decks at the south-west corner have
// a separate balustrade and an open underside visible above the pilotis.
function ledge(k:Twins,a:Point,b:Point,y:number,projection:number) {
  const {m,g}=k;
  const {face:f,span:w}=elevation(a,b), radius=Math.min(.624,projection*.48);
  const outline=fillet([
    planPoint(f,0,-.08),planPoint(f,w,-.08),planPoint(f,w,projection),planPoint(f,0,projection),
  ],[0,0,radius,radius],4);
  g.extrude({points:outline},y-.361,.344,m.champagne.material);
  const p=radius*.84;
  panel(m.stone,f,[w*.5,y-.201,projection+.006],[w-2*p,.183,.019]);
  panel(m.trim,f,[w*.5,y-.036,projection+.018],[w-2*p,.044,.044]);
}

function balcony({m,g}:Twins,y:number,end:number,reach:number) {
  const pts=fillet([
    [-27.47,-14.263],[-27.47,-.809],[end,-.809],[end,.311],
    [reach,.311],[reach,-14.263],
  ],[0,0,0,.438,1.79,1.12],7);
  g.extrude({points:pts},y-.38,.395,m.champagne.material);
  const path=pts.slice(2);
  for(let j=1;j<path.length;j++) {
    const a=path[j-1],b=path[j];
    const run=length(a,b),n=Math.ceil(run/1.65);
    m.clear.quad(xyz(a,y+.03),xyz(a,y+1.064),xyz(b,y+1.064),xyz(b,y+.03));
    m.chrome.strut(xyz(a,y+1.073),xyz(b,y+1.073),.051);
    m.trim.strut(xyz(a,y+.053),xyz(b,y+.053),.089);
    m.stone.strut(xyz(a,y-.22),xyz(b,y-.22),.064,4,.168);
    if(run>1.8) {
      for(let i=1;i<n;i++) {
        const p=between(a,b,i/n);
        m.zinc.strut(xyz(p,y+.022),xyz(p,y+1.07),.033);
      }
    }
  }
}

function ribbons(k:Twins) {
  const {m}=k;
  const a=glass[0], b=glass[13];
  // The two sides of the centre recess deliberately miss one another on
  // several floors. Do not turn these interrupted bands into a level belt.
  const west=[
    [0,.266,[4,6,9,10,11,12]],
    [.266,.464,[3,5,7,11,12]],
    [.464,.602,[4,5,7,9,12]],
    [.602,.995,[4,6,7,8,12]],
  ] as const;
  for(const [start,finish,levels] of west) {
    for(const n of levels) ledge(k,between(a,b,start),between(a,b,finish),floor(n),.647);
  }
  for(let n=4;n<=12;n++) {
    const long=[4,6,8,9,10,12].includes(n);
    balcony(k,floor(n),long?-14.26:-24.52,n===10||n===6?-30.31:-29.62);
    if(![6,7].includes(n)) ledge(k,glass[7],glass[6],floor(n),1.085);
    if([4,6,8,10,12].includes(n)) {
      ledge(k,glass[6],glass[5],floor(n),.965);
      ledge(k,[0,-12.82],[0,-23.668],floor(n),.503);
    }
    if([5,7,8,11,12].includes(n)) ledge(k,[-14.13,-1.92],[-10.53,-1.92],floor(n),.682);
    if(n%2) ledge(k,[-4.26,-51.94],[-20.56,-51.94],floor(n),.693);
  }
  // Tall screened return at the service end of the tower.
  box(m.vent,[-.22,(deck+roof)*.5,-52.045],[8.53,roof-deck,.267]);
  for(let i=0;i<=23;i++) {
    const x=3.849-i*.353;
    box(m.champagne,[x,(deck+roof)*.5,-52.226],[.068,roof-deck,.125]);
  }
  for(let n=2;n<=13;n++) box(m.zinc,[-.22,floor(n),-52.228],[8.594,.139,.167]);
  for(let i=0;i<3;i++) {
    const d=i*.295, z=-52.359-i*.013;
    m.champagne.chain([[.17+d,deck,z],[.17+d,floor(6)-d,z],[3.39+d,floor(8)-d,z],[3.39+d,roof,z]],.156);
  }
}

function podium(k:Twins) {
  const {g,m}=k, soffit=floor(3)-.464;
  facade(k,base,deck,second-.214,1,0);
  g.extrude({points:mezzanine},second-.248,.249,m.stone.material);
  facade(k,mezzanine,second,soffit,1,1);
  const perimeter=fillet(canopy,[1.21,0,0,0,0,0,1.36,1.84,.94]);
  g.extrude({points:perimeter},soffit,.466,m.stone.material);
  for(let j=0;j<perimeter.length;j++) {
    const a=perimeter[j],b=perimeter[(j+1)%perimeter.length];
    m.champagne.strut(xyz(a,soffit+.29),xyz(b,soffit+.29),.069,4,.19);
    m.warm.strut(xyz(a,soffit+.089),xyz(b,soffit+.089),.047);
  }
  for (const x of [-26.16,-17.76,-9.36,-.96]) column(k,x,-2.195,soffit+.027,1.244,true);
  for (const z of [-8.4,-14.1]) column(k,-27.431,z,soffit+.029,1.153,true);
  for(let i=0;i<9;i++) downlight(k,-27.5+i*3.15,soffit-.012,-.77,.083);
  for(let i=0;i<4;i++) downlight(k,-28.9,soffit-.014,-4.04-i*2.83,.082);
  for(let i=0;i<6;i++) downlight(k,-21.06+i*3.344,second-.262,-5.019);
  // Bronze joints and recessed lines remain readable from under the plate.
  for(let i=0;i<24;i++) box(m.trim,[-29.06+i*1.227,soffit-.006,-1.778],[.021,.018,3.618]);
  for(const x of [-28.2,-19.98,-11.76,-3.54]) {
    box(m.warm,[x,soffit-.016,-1.098],[2.056,.042,.089]);
  }
  for(const z of [-5.18,-8.14,-11.1]) box(m.trim,[-27.75,soffit-.006,z],[4.619,.016,.023]);
  // Enclosed, recessed ground-floor front beneath the open double-height
  // gallery. The hotel conversion does not imply an operational entrance.
  const {face:f}=elevation(base[7],base[6]);
  for(let i=0;i<3;i++) {
    const x=4.1+i*6.27;
    panel(m.trim,f,[x,deck+2.124,.164],[5.93,4.282,.26]);
    pane(m.office,f,x-2.84,x+2.84,deck+.101,deck+4.124,.346,4,1,8*i);
    for(const s of [-1,1]) {
      panel(m.champagne,f,[x+s*2.806,deck+2.126,.351],[.095,4.097,.136]);
      panel(m.dark,f,[x+s*1.397,deck+.107,.37],[2.778,.113,.092]);
    }
    panel(m.warm,f,[x,deck+4.149,.354],[5.579,.023,.064]);
    panel(m.silver,f,[x,deck+.041,.411],[5.894,.081,.289]);
    for(const j of [-1,0,1]) panel(m.champagne,f,[x+j*1.396,deck+2.126,.368],[.055,4.098,.071]);
    panel(m.champagne,f,[x,deck+3.401,.363],[5.715,.086,.083]);
    for(const d of [-1,1]) {
      const u=x+d*.104;
      m.chrome.strut(f(u,deck+.955,.468),f(u,deck+1.912,.468),.033,8);
      for(const h of [.986,1.872]) m.chrome.strut(f(u,deck+h,.342),f(u,deck+h,.477),.032,6);
    }
  }
}

function crown(k:Twins) {
  const {g,m}=k;
  const terrace=fillet([
    [-21.78,-52.5],[4.08,-52.5],[4.08,-36],[.66,-36],[.66,.73],
    [-30.74,.73],[-30.74,-14.7],
  ],[1.52,.58,0,0,1.81,2.94,2.65],8);
  g.extrude({points:terrace},floor(13)-.453,.468,m.stone.material);
  const guard=[...terrace,terrace[0]].map(p=>xyz(between(p,[-13.72,-23],.008),floor(13)+.014));
  railing(g,m.silver.material,guard,1.107,1.881,m.clear.material);
  const top:Plan = [[-18.55,-50.91],[2.71,-50.91],[2.71,-36],[-1.5,-36],
    [-1.5,-1.73],[-13.06,-1.73],[-13.06,-4.21],[-26.17,-4.21],[-26.17,-14.2]];
  facade(k,top,floor(13),roof-.574,1,12);
  g.extrude({points:top},roof-.613,.487,m.kerb.material);
  const perimeter=fillet([
    [-22.18,-52.78],[4.26,-52.78],[4.26,-36],[.997,-36],[.997,1.083],
    [-31.226,1.083],[-31.226,-14.75],
  ],[2.16,.72,.41,.42,2.298,3.36,3.97],9);
  // The cap has a varying-depth fascia with an upswept leading edge.
  // Sample the long runs too, so the scooped west soffit has real relief.
  const profile=(p:Point) => {
    const [x,z]=p, u=Math.max(0,Math.min(1,(z+53)/54));
    const lift=.28*Math.sin(x*.19+u*2.4);
    const high=crest-.313+lift;
    const low=roof-.83+lift*.55+.875*Math.sin(Math.PI*u);
    return {high,low};
  };
  for(let i=0;i<terrace.length;i++) {
    m.champagne.strut(xyz(terrace[i],floor(13)-.131),xyz(terrace[(i+1)%terrace.length],floor(13)-.131),.076,4,.16);
  }
  for(let j=0;j<perimeter.length;j++) {
    const a=perimeter[j], b=perimeter[(j+1)%perimeter.length];
    const end=Math.ceil(length(a,b)/1.69);
    for(let i=0;i<end;i++) {
      const l=between(a,b,i/end),r=between(a,b,(i+1)/end);
      const h=profile(l),q=profile(r);
      const lower=xyz(l,h.low),upper=xyz(l,h.high),right=xyz(r,q.low),tip=xyz(r,q.high);
      m.champagne.quad(lower,upper,tip,right);
      m.chrome.strut(upper,tip,.08,4,.066);
      m.trim.strut(lower,right,.122,4,.062);
      const il=between(l,[-13.72,-23],.19), ir=between(r,[-13.72,-23],.19);
      m.stone.quad(lower,right,xyz(ir,roof-.336),xyz(il,roof-.336));
      m.trim.quad(upper,xyz(il,roof-.21),xyz(ir,roof-.21),tip);
    }
  }
  const roofPlate=perimeter.map(p=>between(p,[-13.72,-23],.184));
  g.extrude({points:roofPlate},roof-.351,.162,m.kerb.material);
  for(const z of [-42,-29,-16]) {
    box(m.vent,[-10.9,roof+.127,z],[6.51,.68,9.14]);
    for(let i=0;i<13;i++) box(m.silver,[-10.9,roof+.511,z-4.07+.68*i],[6.48,.148,.132]);
  }
}

export function six(k:Twins) {
  podium(k);
  facade(k,glass,floor(3),floor(13),10,2);
  ribbons(k);
  crown(k);
}
