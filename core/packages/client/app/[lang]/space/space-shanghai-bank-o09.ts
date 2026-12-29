import { block, front, length, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// Qianyao Road 185, Friendship Park gate 1. The store pin, 121.469028 E
// 31.162376 N, lies at the north end of this footprint by the black portal.
// https://www.openstreetmap.org/way/865188880
// https://coffeemap.city/shop/yi-chi-hua-yuan-qian-tan
// One Step's opening photos show a single floor, two square parasols,
// eleven clear river bays and a raised service court behind the shop.
// https://www.yichizhijian.com/NewsDetail/6167988.html
// https://gcdn.meidianbang.cn/comdata/83439/202511/2025110714131255c739.jpg
// Infer heights from the west elevation, not the map's 12 m fallback.
// The 350 m² public space occupies the front of the 469 m² roof plan.
const way = 865188880;
const floor = -.065;
const ceiling = 4.83;
const eave = 5.95;
const rear = 14.32;
const signs = [-1, 1] as const;

function palette({g,finish}: ReturnType<typeof block>) {
  return {
    steel: new Members(g,finish('Black portal and joinery',0x202528,.54,.34,.028)),
    roof: new Members(g,finish('Roof membrane and dark flags',0x4c5152,.12,.67,.03)),
    stone: new Members(g,exteriorFinish(finish('Grey path flags',0x95918b,.025,.78,.064),'promenade')),
    linen: new Members(g,finish('Ivory coping and parasols',0xe9ddc9,.04,.7,.087)),
    glass: new Members(g,architecturalGlass(finish('River glazing',0x5ba99d,.14,.19))),
    teal: new Members(g,finish('Opaque aqua glass',0x438886,.27,.22,.072)),
    oak: new Members(g,exteriorFinish(finish('White oak',0xbd8854,.04,.57,.117),'timber')),
    cedar: new Members(g,exteriorFinish(finish('Pine scales and shelving',0x9c5029,.05,.54,.36),'timber')),
    warm: new Members(g,finish('Shelf and pendant lamps',0xffc47e,.015,.41,1.24)),
    leaf: new Members(g,bedding(finish('Tea hedges',0x627b40,.01,.91,.044))),
  };
}
type Cafe = ReturnType<typeof palette>;

// Positive x heads south along the window wall. Positive d heads out to
// the Huangpu. All four edges share the same surveyed west tangent.
function turn(f: Face, x: number, d: number, angle: number): Face {
  const c = Math.cos(angle), s = Math.sin(angle);
  return (u,h,v=0) => f(x+c*u-s*v,h,d+s*u+c*v);
}

function pane(m: Members, f: Face, a: number, b: number, low: number, high: number, z: number) {
  m.quad(f(b,low,z),f(b,high,z),f(a,high,z),f(a,low,z),0,0,b-a,high-low);
}

function shell(m: Cafe, f: Face, half: number, depth: number) {
  const start = -5.95, stop = half-.82;
  const pitch = (stop-start)/11;
  const pier = -10.28;
  const left = pier-1.85, right = pier+1.85;
  solid(m.roof,f,[0,eave-.205,-depth/2],[2*half,.41,depth]);
  solid(m.linen,f,[0,ceiling+.055,-(rear+1.64)/2],[2*half-.24,.11,rear-1.64]);
  solid(m.linen,f,[(half+right)/2,ceiling+.055,-.82],[half-right-.1,.11,1.64]);
  solid(m.steel,f,[0,eave-.056,.025],[2*half,.112,.22]);
  solid(m.steel,f,[(half+right)/2,.048,.018],[half-right,.096,.176]);
  for (let i=0; i<=11; i++) {
    const x = start + i*pitch;
    solid(m.steel,f,[x,eave/2,-.085],[.061,eave,.235]);
    if (i===11) break;
    pane(m.glass,f,x,x+pitch,.096,ceiling,-.045);
    pane(m.teal,f,x,x+pitch,ceiling,eave-.105,-.065);
    solid(m.steel,f,[x+pitch/2,ceiling,-.06],[pitch,.052,.128]);
    // Clear glass fins behind the fine exterior joint.
    m.glass.quad(f(x,.096,-.12),f(x,ceiling,-.12),f(x,ceiling,-.42),f(x,.096,-.42));
  }
  // Recessed entrance at the north end. The steel reveal is taller than
  // the glazed leaves. Their open angles leave a view of the reading room.
  for (const s of signs) {
    const j = pier+s*1.63;
    solid(m.steel,f,[j,eave/2,-.37],[.44,eave,2.52]);
    solid(m.steel,f,[pier+s*1.06,1.35,-1.44],[.72,2.7,.28]);
    const door = turn(f,pier+s*.716,-1.38,-s*1.14);
    pane(m.glass,door,Math.min(-s*.714,0),Math.max(-s*.714,0),.015,2.65,0);
    for (const u of [0,-s*.71]) solid(m.linen,door,[u,1.33,0],[.033,2.64,.043]);
    for (const h of [.04,2.64]) solid(m.steel,door,[-s*.355,h,0],[.71,.045,.043]);
    solid(m.linen,door,[-s*.59,1.12,.059],[.034,.76,.037]);
    const sign = pier+s*2.07;
    solid(m.steel,f,[sign,.66,1.15],[.48,1.32,.26]);
    for (let j=0;j<4;j++) pane(m.linen,f,sign-.16,sign+.14,1.18-j*.073,1.205-j*.073,1.29);
  }
  solid(m.steel,f,[pier,4.13,-1.44],[2.84,2.86,.28]);
  solid(m.steel,f,[pier,eave-.23,-.37],[2.83,.46,2.52]);
  solid(m.linen,f,[pier,eave+.025,-.37],[3.71,.05,2.54]);
  solid(m.warm,f,[pier,2.716,-1.276],[1.56,.036,.065]);
  solid(m.teal,f,[(start+right)/2,eave/2,-.106],[start-right,eave,.085]);
  solid(m.steel,f,[(start+right)/2,eave/2,-.032],[.076,eave,.089]);
  solid(m.teal,f,[(left-half)/2,eave/2,-.115],[left+half,eave,.082]);
  solid(m.steel,f,[half-.41,eave/2,-1.05],[.82,eave,2.46]);
  solid(m.linen,f,[half-.41,eave+.027,-1.05],[.85,.054,2.48]);

  // Narrow end elevations. Return the glass around the pavilion before
  // meeting the darker service volume below the raised roof curb.
  for (const s of signs) {
    const side = turn(f,s*half,-2.26,-s*Math.PI/2);
    const span = rear-2.26;
    for (let j = 0; j < 8; j++) {
      const x = j*span/8, y = (j+1)*span/8;
      const a = s>0 ? x : -y, b = s>0 ? y : -x;
      pane(j<6 ? m.glass : m.teal,side,a,b,.11,ceiling,0);
      pane(m.teal,side,a,b,ceiling,eave-.13,0);
      solid(m.steel,side,[s*x,eave/2,-.055],[.088,eave,.19]);
    }
    for (const h of [.08,ceiling,eave-.086]) solid(m.steel,side,[s*span/2,h,-.04],[span,.15,.175]);
    solid(m.steel,side,[s*(span+.027),eave/2,-.055],[.18,eave,.19]);
    solid(m.steel,side,[s*(span+.5*(depth-rear)),eave/2,-.13],[depth-rear,eave,.26]);
    solid(m.steel,side,[-s*1.13,eave/2,-.11],[2.26,eave,.22]);
  }

  // The wet roof in the opening photograph has a raised rear curb,
  // shallow seams and a blue hatch facing the river.
  const plant = depth-rear, middle = -(depth+rear)/2;
  solid(m.steel,f,[0,eave/2,-depth+.12],[2*half-.52,eave,.24]);
  solid(m.roof,f,[0,ceiling/2,-rear-.18],[2*half,ceiling,.36]);
  for (const s of signs) {
    solid(m.steel,f,[s*(half-.095),eave+.08,-rear/2],[.19,.23,rear]);
    solid(m.roof,f,[s*(half-.095),eave+.495,middle],[.19,1.04,plant]);
    solid(m.stone,f,[s*(half-.095),eave+1.052,middle],[.24,.075,plant]);
    solid(m.steel,f,[s*(half-2.4),eave+.054,-6.83],[.075,.09,13.42]);
  }
  for (const z of [-depth+.105,-rear-.105]) {
    solid(m.roof,f,[0,eave+.5,z],[2*half-.38,1,.21]);
    solid(m.stone,f,[0,eave+1.046,z],[2*half-.40,.092,.226]);
  }
  for (let i=1;i<13;i++) {
    const z = -rear*i/13;
    solid(m.steel,f,[0,eave+.009,z],[2*half-.44,.018,.031]);
  }
  solid(m.stone,f,[3.5,eave+.652,middle],[2.64,1.304,2.71]);
  solid(m.teal,f,[3.5,eave+1.355,middle],[2.38,.102,2.45]);
  for (const x of [-8.8,10.1]) {
    solid(m.steel,f,[x,eave+.48,middle],[2.38,.96,2.32]);
    for (let j=-6;j<=6;j++) solid(m.roof,f,[x+j*.162,eave+1,middle],[.096,.08,2.21]);
    const back = turn(f,x,-depth,Math.PI);
    solid(m.roof,back,[0,1.23,.026],[2.34,2.46,.07]);
    for (let j=0;j<16;j++) solid(m.steel,back,[0,.18+.134*j,.094],[2.12,.076,.086]);
  }
}

// Staggered scales cover a timber reading nook. Keep a real opening in
// the four lower courses facing the river.
function pinecone(m: Cafe, f: Face) {
  const levels = [[.07,1.29],[.55,1.64],[1.12,1.89],[1.72,1.94],[2.32,1.83],
    [2.86,1.6],[3.28,1.19],[3.56,.67],[3.68,.22]];
  const angle = Math.PI/12;
  const p = (j: number, y: number, r: number) => f(r*Math.sin(j*angle),y,r*Math.cos(j*angle));
  for (let i=1;i<levels.length;i++) {
    const [low,r] = levels[i-1], [high,R] = levels[i];
    const step = i>4 && i%2 ? .5 : 0;
    for (let j=-12;j<12;j++) {
      if (i<=4 && (j===-1 || j===0)) continue;
      const a = j+step, b = a+1, mid = a+.5;
      const l = p(a,low,r), q = p(mid,low-.065,r+.073), t = p(b,low,r);
      const u = p(a,high,R-.046), v = p(b,high,R-.046);
      const wood = (j+2*i)%4 === 0 ? m.oak : m.cedar;
      wood.triangle(l,q,u);
      wood.triangle(q,v,u);
      wood.triangle(q,t,v);
      m.steel.triangle(l,t,q);
      m.cedar.quad(p(a,low,r-.089),p(a,high,R-.089),p(b,high,R-.089),p(b,low,r-.089));
      if (i===levels.length-1) m.cedar.triangle(u,v,f(0,3.72,0));
    }
  }
  for (const s of signs) solid(m.cedar,f,[s*.501,1.18,1.726],[.112,2.36,.34]);
  solid(m.cedar,f,[0,2.337,1.737],[1.09,.144,.23]);
  solid(m.oak,f,[0,.21,0],[2.12,.42,1.76]);
  solid(m.cedar,f,[0,.98,-.92],[1.74,1.27,.13]);
  solid(m.warm,f,[0,.63,-.61],[.46,.36,.31]);
}

function readingRoom(m: Cafe, f: Face) {
  const width = 1.54;
  // The back-lit book wall is visible through the west windows from the
  // opposite bank. Leave two unlit bays for the service door and counter.
  solid(m.cedar,f,[0,2.37,-rear+.11],[23.31,4.74,.19]);
  for (let i=0;i<15;i++) {
    const x = (i-7)*width;
    solid(m.oak,f,[x-width/2,2.37,-rear+.31],[.068,4.74,.56]);
    if (i===2 || i===12) {
      solid(m.roof,f,[x,1.375,-rear+.31],[1.427,2.75,.33]);
      continue;
    }
    for (let j=0;j<8;j++) {
      const y = .275+j*.537;
      solid(m.cedar,f,[x,y,-rear+.364],[1.48,.052,.51]);
      pane(m.warm,f,x-.722,x+.722,y+.388,y+.463,-rear+.557);
      for (let k=0;k<5;k++) {
        const seed = 53*i+17*j+31*k;
        const l = x-.69+k*.275, h = .191+.026*(seed%6);
        const mat = [m.linen,m.oak,m.teal,m.stone,m.roof,m.cedar][seed%6];
        pane(mat,f,l,l+.222,y+.026,y+h,-rear+.49);
      }
    }
  }
  for (const x of [7.93,8.68]) m.oak.strut(f(x,0,-11.49),f(x,3.51,-13.71),.085);
  for (let j=1;j<10;j++) solid(m.oak,f,[8.305,j*.34,-11.49-j*.215],[.71,.051,.13]);
  for (let i=-4;i<=4;i++) {
    const x = i*2.55;
    solid(m.steel,f,[x,ceiling-.043,-6.86],[.068,.086,12.18]);
    for (const z of [-2.94,-6.44,-10.54]) {
      solid(m.steel,f,[x,ceiling-.173,z],[.158,.20,.16]);
      solid(m.warm,f,[x,ceiling-.277,z],[.13,.018,.135]);
    }
  }
  for (const z of [-2.1,-9.2]) {
    solid(m.warm,f,[0,ceiling-.068,z],[24.91,.064,.107]);
  }
  solid(m.linen,f,[-8.76,.49,-7.13],[3.1,.98,6.16]);
  solid(m.stone,f,[-8.76,1.033,-7.13],[3.24,.106,6.29]);
  solid(m.cedar,f,[-9.72,1.4,-6.26],[1.11,.64,1.96]);
  for (let i=0;i<5;i++) {
    const x = -3.46+i*1.42;
    const y = 2.37+(i%3)*.286;
    m.steel.strut(f(x,y,-10.53),f(x,ceiling,-10.53),.024);
    for (let n=0;n<8;n++) {
      const p = (j:number,h:number,r:number) => f(x+Math.cos(j*Math.PI/4)*r,y+h,-10.53+Math.sin(j*Math.PI/4)*r);
      m.oak.quad(p(n,0,.38),p(n,.37,.135),p(n+1,.37,.135),p(n+1,0,.38));
      m.warm.triangle(p(n,0,.38),p(n+1,0,.38),f(x,y-.15,-10.53));
    }
  }
  solid(m.oak,f,[-.62,.8,-10.53],[7.84,.136,1.34]);
  for (const s of signs) solid(m.cedar,f,[-.62+s*3.62,.37,-10.53],[.17,.74,1.07]);
  pinecone(m,turn(f,2.54,-6.68,-.21));
}

function table(m: Cafe, f: Face, x: number, z: number, outside: boolean) {
  solid(m.oak,f,[x,.769,z],[1.07,.07,1.71]);
  for (const s of signs) {
    const a = x + s*.432;
    m.steel.strut(f(a,.096,z),f(a,.732,z),.076);
    solid(m.steel,f,[a,.058,z],[.118,.086,1.27]);
    for (const t of signs) {
      const u = x + s*.771, v = z+t*.428;
      const frame = outside ? m.steel : m.cedar;
      solid(m.oak,f,[u,.45,v],[.478,.063,.454]);
      solid(outside ? m.oak : m.teal,f,[u+s*.222,.717,v],[.046,.226,.463]);
      for (const r of signs) {
        const foot = v+r*.205;
        frame.strut(f(u-s*.193,0,foot),f(u-s*.192,.423,foot),.037);
        frame.strut(f(u+s*.191,0,foot),f(u+s*.224,.857,foot),.037);
      }
    }
  }
}

function parasol(m: Cafe, f: Face, x: number, d: number) {
  const pole = (y:number) => f(x,y,d);
  m.steel.strut(pole(.01),pole(2.97),.066);
  solid(m.roof,f,[x,.063,d],[.57,.119,.57]);
  for (const [r,h,H] of [[1.46,2.31,2.84],[.595,2.77,3.012]]) {
    const corner = (i:number, drop=0) => f(x+(i===0||i===3?-r:r),h-drop,d+(i<2?-r:r));
    for (let i=0;i<4;i++) {
      const a = corner(i), b = corner((i+1)%4);
      const hemA = corner(i,.022), hemB = corner((i+1)%4,.022);
      m.linen.triangle(b,a,pole(H));
      m.linen.triangle(hemA,hemB,pole(H-.022));
      m.linen.quad(a,b,hemB,hemA);
      m.roof.strut(hemA,pole(H-.035),.027);
    }
  }
}

// Flowering tree line between the river path and the tables in the
// opening photographs. Keep gaps in the crowns above the lower branches.
function cherry(m: Cafe, f: Face, x: number, seed: number) {
  const z = 11.48, h = 1.35+.25*Math.sin(seed);
  const fork = f(x-.16,h,z);
  m.roof.strut(f(x,0,z),fork,.127,5);
  for (let i=0;i<7;i++) {
    const t = seed+i*2.4, r = .69+.82*(i%3)/2;
    const dx = Math.cos(t), dz = Math.sin(t);
    const y = h+1.96-.45*r+.39*Math.cos(t*3);
    const at = (u:number,v:number,b:number) => f(x+u*dx-b*dz,v,z+u*dz+b*dx);
    const elbow = at(.65*r,y-.72,0);
    m.roof.strut(fork,elbow,.059);
    for (const s of signs) {
      const branch = at(.93*r,y-.15,s*.22);
      m.roof.strut(elbow,branch,.036);
      m.roof.strut(branch,at(1.24*r,y+.27,s*.19),.022);
      for (let j=0;j<5;j++) {
        const b = s*(.15+.075*Math.sin(17*j+t)), k = .68+.13*j;
        const a = k*r, v = y+(k-1)*1.27;
        const left=at(a-.184,v,b), right=at(a+.164,v+.058,b);
        const tip=at(a+.026,v+.255,b-.036), petal=at(a,v+.07,b+.204);
        m.linen.triangle(left,tip,petal);
        m.linen.triangle(petal,tip,right);
        m.linen.triangle(right,left,petal);
        m.linen.triangle(right,tip,left);
      }
    }
  }
}

function forecourt(m: Cafe, f: Face, half: number, depth: number, below: number) {
  const w = half+2.79;
  const front = 12.12;
  const back = -depth-1.06;
  solid(m.stone,f,[0,(below-.027)/2,(front+back)/2],[w*2,-.027-below,front-back]);
  solid(m.linen,f,[0,-.013,-depth/2],[2*half,.029,depth]);
  // Long, staggered flags in the three tones of the photographed terrace.
  const count = 84, step = 2*w/count;
  for (let i=0;i<count;i++) {
    const x = -w+i*step;
    let d = 0;
    for (let j=0;d<front;j++) {
      const seed = i*157+j*101+i*j*13;
      const end = Math.min(front,d+.78+.219*(seed%6));
      const mat = seed%9<2 ? m.linen : seed%9<5 ? m.stone : m.roof;
      mat.quad(f(x,0,d),f(x,0,end),f(x+step-.008,0,end),f(x+step-.008,0,d));
      d = end;
    }
  }
  for (const s of signs) {
    solid(m.leaf,f,[s*(half+1.68),.426,-11.06],[1.94,.92,10.5]);
    solid(m.stone,f,[s*(w+.22),(below-.15)/2,1.4],[.44,-.15-below,21.44]);
    solid(m.leaf,f,[s*8.65,.152,11.48],[13.42,.33,1.22]);
  }
  for (const [i,x] of [-12.6,-8.1,-3.55,4.48,9.12,13.54].entries()) cherry(m,f,x,i);
  const grade = below+.035;
  const toe = front-grade*12;
  m.stone.quad(f(1.93,grade,toe),f(1.93,0,front),f(-1.93,0,front),f(-1.93,grade,toe));
  m.stone.triangle(f(-1.93,0,front),f(-1.93,grade,front),f(-1.93,grade,toe));
  m.stone.triangle(f(1.93,0,front),f(1.93,grade,toe),f(1.93,grade,front));
  for (let i=0;i<6;i++) {
    const x = -6.83 + 3.34*i;
    table(m,f,x,1.83,true);
    table(m,f,x,-2.23,false);
    if (i<2) parasol(m,f,x-.08,1.32);
  }
  for (let i=-1;i<=1;i++) table(m,f,2.14+i*3.57,8.31,true);
  solid(m.roof,f,[-10.28,.014,-1.49],[2.58,.024,2.74]);
  for (const x of [-11.78,9.49]) {
    solid(m.leaf,f,[x,.294,-4.08],[1.02,.59,1.15]);
    solid(m.cedar,f,[x,.154,-4.08],[1.17,.308,1.27]);
  }
}

export const bankO09: ShanghaiSite = {
  key: 'bankO09',
  ways: [way],
  build(lots, material) {
    const site = block('Yi Chi Hua Yuan Qiantan Friendship Park',[-2853,10144],lots,material);
    const [nw,ne,se,sw] = site.outline(way);
    const half = length(nw,sw)/2, depth = (length(nw,ne)+length(sw,se))/2;
    const tangent = front(sw,nw);
    const f: Face = (u,y,d=0) => tangent(u,y+floor,d);
    const m = palette(site);
    forecourt(m,f,half,depth,-1.035-site.g.group.position.y-floor);
    shell(m,f,half,depth);
    readingRoom(m,f);
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
