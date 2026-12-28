import { CylinderGeometry } from 'three';

import { between, localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { at, box, deck, edge, outlet, paneRail, quay, water, xy, type Basin } from './space-shanghai-bund-marina-kit';
import { gates, lifeRing } from './space-shanghai-bund-marina-piers';
import { land, stop, trackHalf } from './space-shanghai-bund-marina-quays';

function leaf(site:Basin, direction:number) {
  const {m}=site;
  const f:Face=(x,y,d=0)=>xy(direction*x,y,direction*d);
  const bed=(d:number)=>[f(.006,quay,d),f(stop-.009,quay,d)];
  deck(m.track,bed(-trackHalf),bed(trackHalf),.424);
  box(m.zinc,[.312,.068,6.317],[stop-.158,quay-.019,0],f);
  box(m.steel,[.069,.035,6.401],[.057,quay-.013,0],f);
  for(let j=0;j<8;j++)box(m.frame,[.214,.17,6.36],[.413+j*1.176,quay-.487,0],f);
  for(const s of [-1,1]) {
    // Paired rolled webs curl above each pivot. Swept flanges and the
    // yellow rams are on the outside of the stainless safety rails.
    const d=s*3.379;
    const point=(i:number,high:number,side:number)=>{
      const u=i/14, h=quay-.527+3.32*u**2.19+high*(.734+.351*u);
      return f(.029+11.01*u,h,d+side*.169);
    };
    for(let j=0;j<14;j++) {
      const a=point(j,0,-1),b=point(j,1,-1),c=point(j+1,1,-1),e=point(j+1,0,-1);
      const A=point(j,0,1),B=point(j,1,1),C=point(j+1,1,1),E=point(j+1,0,1);
      m.red.quad(a,b,c,e); m.red.quad(A,E,C,B);
      m.red.quad(b,B,C,c); m.red.quad(a,e,E,A);
      m.red.strut(b,c,.11,4,.068); m.red.strut(B,C,.11,4,.068);
      if(j%2===0)m.light.strut(point(j,.87,s*1.018),point(j+1,.87,s*1.018),.027);
      if(j===0)m.red.quad(a,A,B,b);
      if(j===13)m.red.quad(e,c,C,E);
    }
    for(const j of [4,6,8,10,12,14]) {
      m.red.strut(point(j,0,s*1.067),point(j,1,s*1.067),.093,4,.053);
    }
    for(const h of [.114,.336,.571,.828,1.112]) {
      m.steel.strut(f(.026,quay+h,s*3.106),f(13.92,quay+h,s*3.106),h===1.112?.071:.029);
    }
    for(let j=0;j<10;j++) {
      const x=.427+1.483*j;
      m.frame.strut(f(x,quay,s*3.106),f(x,quay+1.117,s*3.106),.059);
    }
    box(m.zinc,[4.94,quay+.314,2.186],[11.526,(quay-.314)*.5,s*4.239],f);
    box(m.yellow,[1.738,.354,.91],[10.752,quay+.167,s*3.941],f);
    const bearing=(u:number,y:number,r:number)=>{
      m.frame.strut(f(u,y,s*3.148),f(u,y,s*4.192),r,12);
      m.steel.strut(f(u,y,s*4.186),f(u,y,s*4.254),r*.65,10);
    };
    for(const x of [5.419,6.637,7.854,9.072]) {
      const top=quay-.452+3.32*((x-.029)/11.01)**2.19;
      m.red.strut(f(x,quay-.261,d),f(x,top,d),.172,4,.238);
      m.red.strut(f(x-1.19,quay-.261,d),f(x,top,d),.105,4,.162);
    }
    bearing(8.796,quay+.661,.886);
    bearing(10.401,quay+3.173,.513);
    m.yellow.strut(f(8.892,quay+.491,s*3.94),f(10.398,quay+3.157,s*3.94),.371,7);
    m.frame.strut(f(11.39,quay+.312,s*3.831),f(10.889,quay+1.825,s*3.831),.333,8);
    m.steel.strut(f(10.889,quay+1.825,s*3.831),f(10.401,quay+3.157,s*3.831),.179,7);
    box(m.yellow,[.71,1.165,.644],[13.168,quay+.58,s*3.935],f);
    m.frame.strut(f(13.166,quay+1.153,s*3.936),f(13.166,quay+3.458,s*3.936),.088);
    box(m.frame,[.232,.731,.361],[13.166,quay+3.228,s*3.936],f);
    for(let j=0;j<2;j++) {
      const y=quay+3.075+.326*j;
      (j?m.red:m.signal).strut(f(13.259,y,s*3.936),f(13.328,y,s*3.936),.215,9);
    }
    // Raising barrier in its vertical position; keep the deck passable.
    box(m.yellow,[.117,3.74,.133],[14.208,quay+2.357,s*3.343],f);
    for(let j=0;j<5;j++)box(m.frame,[.124,.283,.141],[14.208,quay+.963+j*.691,s*3.343],f);
    box(m.zinc,[.436,1.154,.434],[14.211,quay+.559,s*3.343],f);
  }
}

function chamber(site:Basin,east:boolean) {
  const {g,m}=site, sign=east?1:-1;
  const a=edge[east?7:6], b=outlet[east?1:0], side=land[east?0:land.length-1];
  const wall=(z:number):Point=>between(a,b,(z-a[1])/(b[1]-a[1]));
  const x=sign*14.894;
  // Exactly match the mouth of the mapped basin. The hydraulics are seated
  // on the abutments; the long vertical fenders stop short of the outer gate.
  const back:Plan=east?[a,side,[9.57,-trackHalf]]:[a,side,[-10.437,-trackHalf]];
  g.extrude({points:[...back,[sign*stop,-trackHalf],[sign*stop,trackHalf],[x,trackHalf],[x,39.464],b]},
    -.345,quay+.331,m.kerb.material);
  const route=(z:number,d=.17):Point=>[wall(z)[0]+d*sign,z];
  const rail=[route(5.424),route(37.048)];
  paneRail(site,rail,quay-.014,1.1,2.15);
  const first=route(4.021,-.073),end=route(38.149,-.073);
  for(const h of [.341,.992])m.yellow.strut(at(first,h),at(end,h),.144,4,.117);
  for(let j=0;j<12;j++) {
    const z=5.17+j*2.867;
    const p=route(z,-.124);
    m.rubber.strut(at(p,.109),at(p,1.177),.265);
    if(j%3===0) {
      const q=route(z,.565);
      m.frame.strut(at(q,quay-.014),at(q,quay+.238),.21,8);
      m.frame.strut(at(q,quay+.213),at(q,quay+.294),.312,8);
    }
  }
  for(const z of [7.316,32.706]) {
    const p=route(z,.181);
    lifeRing(site,localFace(p[0],p[1],-sign*Math.PI/2),0,quay+.572,.104);
  }
  const p=route(36.64,.898);
  box(m.zinc,[.995,.981,1.06],[p[0],quay+.47,p[1]]);
  m.steel.strut(at(p,quay+.906),at(p,quay+3.074),.113);
  m.red.strut(at(p,quay+2.979),at(p,quay+3.282),.233,8);
}

function outerGate(site:Basin) {
  const {m}=site;
  // Closed gates and the inner crossing are a single static operating
  // state. No hull or new water surface is placed in the navigation lock.
  box(m.zinc,[16.981,.978,.449],[.069,water+.326,-.733]);
  box(m.steel,[18.844,1.582,2.38],[.246,quay-.802,38.617]);
  box(m.paving,[18.81,.085,2.289],[.246,quay-.027,38.617]);
  for(let j=0;j<21;j++) {
    const x=-8.931+j*.92;
    m.zinc.strut([x,.11,39.843],[x,quay,39.843],.127,4,.182);
    if(j%3===0)box(m.yellow,[.287,.133,.083],[x,quay-.227,39.938]);
  }
  for(const d of [37.574,39.667]) {
    for(const y of [.165,.492,.819,1.113])m.steel.strut([-9.17,quay+y,d],[9.57,quay+y,d],y>1?.082:.033);
    for(let j=0;j<=12;j++)m.frame.strut([-9.128+j*1.551,quay,d],[-9.128+j*1.551,quay+1.113,d],.064);
  }
}

const terrace=quay+4.14, roof=terrace+3.86;

// Two horizontal glazed bands and a projecting corner stair. The flight is
// cut through the upper slab, and the north entrance opens into the gallery.
// The operational equipment behind the west partitions is not a public route.
function pavilion(site:Basin) {
  const {m,g}=site;
  box(m.stone,[25.563,quay+.34,23.42],[27.682,(quay-.34)*.5,25.447]);
  const facade=(f:Face,l:number,y:number,h:number,n:number,door=-1,screen=false)=>{
    for(let j=0;j<n;j++) {
      const u=l*j/n, v=l*(j+1)/n;
      if(j!==door) {
        m.glass.quad(f(u,y),f(v,y),f(v,y+h),f(u,y+h));
        m.zinc.strut(f(u,y+h*.752,.024),f(v,y+h*.752,.024),.063);
      } else {
        m.frame.strut(f(u,y+2.724),f(v,y+2.724),.103);
        m.light.strut(f(u,y+2.673),f(v,y+2.673),.026);
        m.glass.quad(f(u,y+2.78),f(v,y+2.78),f(v,y+h),f(u,y+h));
      }
      m.frame.strut(f(u,y),f(u,y+h),.104,4,.129);
      if(screen) for(let k=0;k<5;k++) {
        const a=u+(k+.5)*(v-u)/5;
        m.zinc.strut(f(a,y,.143),f(a,y+h,.143),.071,4,.202);
      }
    }
    m.frame.strut(f(l,y),f(l,y+h),.089);
  };
  facade(localFace(38,15.21,Math.PI),22.65,quay,3.78,10,5);
  facade(localFace(15.35,15.21,Math.PI/2),19.63,quay,3.78,9);
  facade(localFace(15.35,34.84,0),22.65,quay,3.78,10,6);
  facade(localFace(38,34.84,-Math.PI/2),7.668,quay,3.78,4,-1,true);
  facade(localFace(38,27.172,-Math.PI/2),11.962,quay,3.78,5);
  box(m.kerb,[.297,3.787,12.42],[22.266,quay+1.89,23.922]);
  box(m.frame,[5.85,3.781,.28],[18.927,quay+1.89,22.26]);
  box(m.teak,[1.061,.879,4.275],[23.518,quay+.438,23.71]);
  box(m.stone,[1.149,.081,4.366],[23.518,quay+.915,23.71]);
  for(const z of [22.718,24.549]) {
    box(m.frame,[.282,.038,.425],[23.364,quay+.974,z]);
    box(m.steel,[.078,.169,.103],[23.369,quay+1.029,z]);
    box(m.frame,[.069,.637,.948],[23.381,quay+1.347,z]);
    box(m.visor,[.073,.541,.847],[23.396,quay+1.345,z]);
    m.signal.strut([23.43,quay+1.056,z+.307],[23.433,quay+1.056,z+.399],.013);
  }
  // A schematic at the desk is derived from this basin footprint. The
  // coloured marks are the five actual water-side landings and the bridge.
  box(m.teak,[.077,3.358,5.699],[22.443,quay+1.937,23.721]);
  box(m.visor,[.046,2.223,4.692],[22.497,quay+2.181,23.716]);
  const panel=([x,z]:Point)=>xy(22.54,quay+1.661-z*.0159,23.716-(x-42)*.017);
  m.steel.chain(edge.map(panel),.026,4,true,.017);
  for(const gate of gates) {
    const [,h,z]=panel(gate.end);
    m.yellow.strut([22.511,h,z],[22.579,h,z],.069,6);
  }
  m.red.strut(panel([-11,0]),panel([11,0]),.047);
  for(const x of [-9.11,9.11])m.steel.strut(panel([x,1]),panel([x,19]),.019);
  for(const [x,z,u,v] of [[-62,-33,-62,-62],[-31,-78,-1,-81],[5,-64,36,-65],
    [151,-88,143,-28],[29,-14,143,-12]])m.yellow.strut(panel([x,z]),panel([u,v]),.037);
  for(const z of [21.091,26.353])m.light.strut([22.487,quay+.456,z],[22.487,quay+3.468,z],.046);
  for(const x of [18.61,27.24,34.59]) for(const z of [18.42,29.13]) {
    if(x>32&&z<23)continue;
    g.add(new CylinderGeometry(.246,.264,3.844,10),m.steel.material,[x,quay+1.892,z]);
  }
  // Pier-side office and river-facing dining gallery. The orange fascia is
  // also the drip edge, interrupted on the east where the stair comes out.
  const slab:Plan=[[13.722,14.566],[38.711,14.566],[38.711,35.776],[13.722,35.776]];
  // Leave a full landing between the first tread and the north glazing.
  const flight=17.023, run=.327, n=24, end=flight+n*run;
  const cut:Plan=[[31.981,flight-.012],[34.917,flight-.012],[34.917,end+.003],[31.981,end+.003]];
  g.extrude({points:slab,holes:[cut]},terrace-.411,.411,m.paving.material);
  const stairs=(centre:number, width:number, start:number, top:number, direction:number)=>{
    const left=centre-width*.5+.012, right=centre+width*.5-.012;
    const origin=direction>0?flight:end;
    const dz=direction*run, rise=(top-start)/n;
    for(let j=0;j<n;j++) {
      const z=origin+(j+.5)*dz, h=start+(j+1)*rise;
      box(m.stone,[width,.217,run+.001],[centre,h-.1085,z]);
      m.steel.strut([left,h+.005,z-direction*.143],[right,h+.005,z-direction*.143],.031,4,.018);
    }
    for(const x of [left,right]) {
      m.zinc.strut([x,start-.05,origin],[x,top-.172,origin+n*dz],.129,4,.241);
      m.steel.strut([x,start+1.047,origin],[x,top+1.025,origin+n*dz],.069);
      for(let j=0;j<=n;j+=4) {
        const z=origin+j*dz, h=start+j*rise;
        m.steel.strut([x,h+.015,z],[x,h+1.04,z],.051);
      }
    }
  };
  stairs(33.45,2.5,quay,terrace,1);
  stairs(36.506,1.847,terrace,roof,-1);
  paneRail(site,[[31.866,end],[31.866,flight-.116],[35.018,flight-.116],[35.018,end]],terrace);
  const level=(x:number,z:number,a:number,b:number,y:number)=>{
    for(const side of [-1,1]) {
      box(m.teak,[a,.654,.213],[x,y-.265,z+side*b*.5]);
      box(m.teak,[.199,.654,b-.205],[x+side*a*.5,y-.265,z]);
      m.light.strut([x-a*.5,y-.514,z+side*(b*.5+.124)],[x+a*.5,y-.514,z+side*(b*.5+.124)],.067,4,.043);
      if(side<0 || y===terrace) m.light.strut([x+side*(a*.5+.116),y-.513,z-b*.5],[x+side*(a*.5+.116),y-.513,z+b*.5],.058);
    }
  };
  level(26.217,25.171,24.989,21.211,terrace);
  paneRail(site,[...slab,slab[0]],terrace);
  facade(localFace(31.1735,17.517,Math.PI),16.5235,terrace,3.501,7,1);
  facade(localFace(14.65,17.517,Math.PI/2),11.61,terrace,3.501,5);
  facade(localFace(14.65,29.127,0),16.5235,terrace,3.501,7,4);
  facade(localFace(31.1735,29.127,-Math.PI/2),11.61,terrace,3.501,5,2);
  // Glass return on the east elevation. Its switchback discharges onto a
  // sheltered landing beside the upper terrace, clear of the service grilles.
  const core=(y:number,h:number,upper:boolean)=>{
    facade(localFace(38,15.21,Math.PI),6.8265,y,h,3);
    facade(localFace(38,27.172,-Math.PI/2),11.962,y,h,5);
    facade(localFace(31.1735,27.172,0),6.8265,y,h,3,upper?-1:1);
    facade(localFace(31.1735,15.21,Math.PI/2),2.307,y,h,1);
  };
  core(terrace,roof-terrace,false);
  core(roof,3.015,true);
  facade(localFace(31.1735,17.517,Math.PI/2),9.655,roof,3.015,4,0);
  const landing:Plan=[[31.1735,15.243],[37.982,15.243],[37.982,flight+.001],
    [35.334,flight+.001],[35.334,20.063],[31.1735,20.063]];
  g.extrude({points:landing},roof-.293,.293,m.paving.material);
  paneRail(site,[[31.218,20.02],[35.274,20.02],[35.274,17.19]],roof);
  box(m.steel,[7.042,.187,12.184],[34.586,roof+3.108,21.191]);
  for(const x of [31.179,37.987]) {
    m.steel.strut([x,roof,15.214],[x,roof,27.172],.197);
    m.light.strut([x+(x<35?.18:-.18),roof+2.932,15.4],[x+(x<35?.18:-.18),roof+2.932,26.923],.057);
  }
  box(m.kerb,[17.795,.415,13.519],[22.276,roof-.2075,23.255]);
  level(22.276,23.255,17.795,13.519,roof);
  // Recessed light strips and upper roof blades are static nocturnal
  // fixtures. They do not add real-time lights to the riverfront.
  for(const y of [terrace-.458,roof-.445])for(const x of [17.36,21.67,25.97,29.24]) {
    m.light.strut([x,y,18.482],[x,y,28.305],.069,4,.039);
  }
  for(let j=0;j<7;j++)box(m.frame,[4.86,.093,.128],[17.466,roof+.144,17.17+j*.175]);
  for(const [x,z] of [[16.982,29.089],[22.115,29.089],[27.637,29.089],[21.124,17.35],[25.413,17.35]]) {
    box(m.teak,[2.237,.432,.654],[x,roof+.214,z]);
    box(m.hedge,[2.123,.29,.571],[x,roof+.556,z]);
    m.light.strut([x-1.063,roof+.368,z+(z<24?.34:-.34)],[x+1.063,roof+.368,z+(z<24?.34:-.34)],.031);
  }
  paneRail(site,[[31.032,20.029],[31.032,29.876],[13.521,29.876],[13.521,16.64],[31.032,16.64],[31.032,17.384]],roof,.981,2.46);
  // The roof terrace and lounge use real seats and tables at both levels.
  for(const [y,x,z,shade] of [[quay,27.41,28.78,0],[quay,31.449,28.78,0],
      [terrace,18.44,22.7,0],[terrace,23.47,22.7,0],[terrace,28.01,22.7,0],
      [terrace,17.582,32.43,1],[terrace,22.648,32.43,0],[terrace,28.478,32.43,1],
      [terrace,35.28,32.43,0],[roof,16.967,25.796,1],[roof,22.41,25.796,1],
      [roof,27.788,25.796,0],[roof,16.967,20.961,0]]) {
    m.frame.strut([x,y,z],[x,y+.762,z],.122,6);
    g.add(new CylinderGeometry(.311,.327,.042,8),m.frame.material,[x,y+.022,z]);
    g.add(new CylinderGeometry(.684,.672,.076,12),m.teak.material,[x,y+.772,z]);
    if(shade) {
      m.steel.strut([x,y+.771,z],[x,y+3.329,z],.049);
      const fold=(j:number,t:number)=>{
        const r=t===0?(j%2===0?.308:.203):t===1?.145:.043;
        return xy(x+r*Math.cos(j*Math.PI/8),y+1.512+t*.876+(t===0&&j%2?.068:0),z+r*Math.sin(j*Math.PI/8));
      };
      for(let k=0;k<16;k++)for(let t=0;t<2;t++) {
        m.navy.quad(fold(k,t),fold(k,t+1),fold(k+1,t+1),fold(k+1,t));
      }
      m.hide.strut([x,y+2.332,z],[x,y+2.417,z],.313,10);
    }
    for(let i=0;i<4;i++) {
      const f=localFace(x,z,i*Math.PI*.5);
      for(const a of [-1,1])for(const b of [-1,1]) {
        m.frame.strut(f(.244*a,y,1.116+.215*b),f(.187*a,y+.419,1.116+.171*b),.044);
      }
      box(m.hide,[.559,.119,.546],[0,y+.47,1.116],f);
      const back:Face=(u,h,d=0)=>f(u,h,d+.172*(h-y-.51));
      box(m.hide,[.553,.452,.096],[0,y+.736,1.349],back);
    }
  }
}

export function lock(site:Basin) {
  for(const d of [-1,1])leaf(site,d);
  chamber(site,false);
  chamber(site,true);
  outerGate(site);
  pavilion(site);
}
