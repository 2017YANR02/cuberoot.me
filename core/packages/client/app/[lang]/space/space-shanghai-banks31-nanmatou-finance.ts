import { printSign } from './space-bund-chen-square-inscriptions';
import { financeLots, hangrong, huatai, shenneng } from './space-shanghai-banks31-nanmatou-finance-plan';
import { plant, rect, riverLot, type RiverLot } from './space-shanghai-banks31-nanmatou-kit';
import { length, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Font } from 'three/addons/loaders/FontLoader.js';

type Lot = typeof financeLots[number];
type Body = Lot['bodies'][number];

function portal(k: RiverLot, body: Body) {
  const {m,wrap,frame,face,box} = k;
  const {base,footprint,posts} = body;
  wrap(m.clear,footprint,.148,base,1,footprint,1.52);
  for (const [x,z] of posts) {
    m.fascia.strut(frame(x,.143,z),frame(x,base-.175,z),.739);
    box(m.trim,x,z,.374,.864,.864,.463);
  }
  footprint.forEach((a,i)=>{
    const b = footprint[(i+1)%footprint.length], w = length(a,b);
    const f = face(...a,...b);
    for (let j=1; j<Math.floor(w/2.34); j++) {
      const u = (j/Math.floor(w/2.34)-.5)*w;
      sheet(m.trim,f,.179,base-.233,u-.048,u+.048,.023);
    }
    sheet(m.trim,f,4.09,4.253,-w/2,w/2,.033);
  });
}

function wallFaces(k: RiverLot, ring: Plan, draw: (f: Face,w: number,i: number)=>void) {
  ring.forEach((a,i)=>{
    const b = ring[(i+1)%ring.length];
    draw(k.face(...a,...b),length(a,b),i);
  });
}

// Yuntai Road. Thirteen storeys sit behind a three-part rhythm of full-height
// folded limestone piers, with an open frame finishing the roof.
function insurer(k: RiverLot, body: Body, font: Font) {
  const {m,wrap,face,band,box,slab,door,g} = k;
  const {h,base} = body;
  const outline = rect(1.39,1.28,29.51,64.46);
  const roof = h-2.81;
  slab(m.shade,outline,base-.35,base+.067);
  wrap(m.skin,outline,base,roof,12,outline,1.32);
  band(m.fascia,outline,base-.35,.716,.49);
  for (let i=1; i<=3; i++) band(m.trim,outline,base+i*(roof-base)/3-.233,.289,.36);
  wallFaces(k,outline,(f,w,edge)=>{
    const count = edge%2 ? 24 : 11;
    for (let j=0; j<=count; j++) {
      const x = (j/count-.5)*w, wide = (j===0 || j===count) ? 1.03 : .814;
      const a = x-wide/2, b = x+wide/2;
      const blade = (z: number,y: number,t: number) => f(z,y,t);
      m.fascia.quad(blade(a,base,.071),blade(a+.187,base,.652),blade(a+.187,h,.652),blade(a,h,.071));
      m.fascia.quad(blade(a+.187,base,.652),blade(b,base,.593),blade(b,h,.593),blade(a+.187,h,.652));
      m.trim.quad(blade(b,base,.593),blade(b,base,.032),blade(b,h,.032),blade(b,h,.593));
      if (j%2===0) sheet(m.trim,f,base+.131,h-.163,b-.051,b+.039,.611);
    }
    for (let j=1; j<12; j++) sheet(m.shade,f,base+(roof-base)*j/12-.27,
      base+(roof-base)*j/12+.227,-w/2,w/2,.025);
  });
  slab(m.stone,outline,roof-.16,roof+.169);
  band(m.fascia,outline,h-.316,.43,.58);
  plant(k,14.51,32.34,roof+.149,10.49,25.24);
  for (const s of [-1,1]) {
    box(m.grille,14.83+s*9.78,32.66,roof+1.06,2.41,50.36,1.83);
    box(m.bed,15.36,32.87+s*27.17,roof+.39,22.7,4.34,.583);
    for (let j=0; j<4; j++)
      box(m.trim,9.18+j*4.27,32.69+s*20.89,roof+.829,3.42,5.39,1.36);
  }
  const front = face(29.51,1.28,29.51,64.46);
  const nameplate = [13.81,h-4.139] as const;
  printSign(g,front,font,'永诚保险',[...nameplate,.804],12.86,2.643,m.accent.material);
  door(face(body.b,18.47,body.b,45.63),8.36,4.71);
  door(face(body.a,39.73,body.a,23.53),6.33,3.31);
  for (let i=0; i<10; i++) box(m.trim,33.71,10.22+i*4.87,.18,6.32,.087,.057);
  for (const v of [12.89,49.32]) {
    box(m.stone,34.27,v,.347,3.43,13.41,.511);
    box(m.bed,34.27,v,.674,3.16,13.09,.441);
  }
}

// Hangrong Shengtong. The river-side quarter circle becomes a tight radius
// at the street corner. Each white spandrel flares out on the lower levels.
function fuselage(k: RiverLot, body: Body) {
  const {m,frame,wrap,band,slab,door,face,box} = k;
  const {base,h} = body;
  const ring = (end: number): Plan => {
    const l = 2.49, a = 2.28, b = 42.61;
    const corners = [[end-2.13,b-2.13,2.13],[l+3.26,b-3.26,3.26],
      [l+13.47,a+13.47,13.47],[end-4.39,a+4.39,4.39]];
    return corners.flatMap(([x,z,r],i)=>Array.from({length:i===2?9:5},(_,j): Point=>{
      const t = (i+j/(i===2?8:4))*Math.PI/2;
      return [x+r*Math.cos(t),z+r*Math.sin(t)];
    }));
  };
  const pitch = (h-base)/16;
  const wall = (floor: number) => ring(57.61+14.94*Math.max(0,1-floor/6)**1.31);
  slab(m.shade,wall(0),base-.169,base+.062);
  for (let j=0; j<16; j++) {
    const y = base+j*pitch;
    const skirt = wall(j);
    wrap(m.skin,skirt,y,y+pitch,1,wall(j+1),1.47,j);
    band(m.fascia,skirt,y-.136,1.67,.851);
    band(m.shade,skirt,y-.311,.184,.768);
    band(m.trim,skirt,y+1.534,.113,.882);
  }
  const roof = wall(16);
  slab(m.stone,roof,h-.362,h+.091);
  band(m.fascia,roof,h-.65,.968,.865);
  plant(k,28.86,23.78,h+.041,23.57,11.83);
  for (const v of [7.59,36.87]) box(m.grille,32.56,v,h+.98,38.67,3.38,2.07);
  for (let j=0; j<5; j++) box(m.trim,48.41,14.51+3.88*j,h+.856,5.41,2.74,1.591);
  box(m.bed,11.32,29.71,h+.365,9.11,6.68,.612);
  door(face(body.b,14.71,body.b,31.64),7.16,5.431);
  door(face(body.a,28.86,body.a,17.57),5.62,3.74);

  // Layered white fan standing on the Guozhan Road apron. Each rib runs
  // from a narrow foot through a flared shoulder into the curled upper lip.
  for (let j=0; j<9; j++) {
    const t = (j-4)/4;
    const run = [[.47,.17],[.491,2.18],[.649,4.29],[1.03,5.94],
      [1.54,7.09],[1.92,7.65],[2.19,7.28],[2.291,6.53]];
    m.fascia.chain(run.map(([r,y])=>frame(70.11+.94*r+t*.583,y-1.076*t*t*r*.273,
      34.74+t*r*1.81)),.331,4);
  }
  box(m.stone,70.69,34.72,.377,3.8,3.72,.594);
  for (const v of [5.41,39.34]) {
    box(m.bed,66.33,v,.461,7.32,2.41,.694);
    box(m.trim,66.33,v,.254,7.78,2.85,.286);
  }
}

function shennengTower(k: RiverLot, lot: Lot) {
  const {m,wrap,band,slab,box,door,face,g} = k;
  const [tower,wing,link] = lot.bodies;
  const main = rect(2.06,8.41,46.42,61.47);
  const low = rect(11.51,-18.02,62.91,5.43);
  const bridge = rect(14.37,4.68,42.33,10.41);
  for (const [i,body] of [tower,wing,link].entries()) {
    const {base,h} = body;
    const outer = [main,low,bridge][i];
    slab(m.shade,outer,base-.281,base+.03);
    wrap(m.skin,outer,base,h,i===0?17:i===1?5:3,outer,1.37);
    band(m.trim,outer,base-.31,.38,.401);
    band(m.grille,outer,h-.38,.58,.223);
    slab(m.stone,outer,h-.18,h+.125);
  }
  const {base,h} = tower;
  wallFaces(k,main,(f,w,edge)=>{
    const n = edge%2 ? 24 : 22;
    const step = w/n;
    for (let i=0; i<=n; i++) {
      const u = (i-n/2)*step;
      const pale = Math.abs(u)<w*.299 && edge%2===0;
      const screen = edge===0 || edge===2;
      const above = Math.min(i,n-i);
      const y = h-1.43+.35*Math.min(4,above);
      const width = pale ? .671 : .323;
      const blade = pale ? m.fascia : screen ? m.shade : m.trim;
      panel(g,f,[width,y-base,pale?1.23:.587],[u,(y+base)/2,pale ? .586 : .211],blade.material);
      if (screen && i<n) sheet(m.trim,f,base,y,u+.871,u+.984,.134);
      if (above<3 && edge%2===1)
        sheet(m.grille,f,base+2.44,h-1.34,u-.361,u+.364,.598,0,0,1,16);
    }
    if (edge%2===1) {
      sheet(m.shade,f,base,57.11,-w*.361,w*.361,.373);
      for (let i=0; i<19; i++) {
        const x = (i-9)*w*.037;
        sheet(m.trim,f,base,57.01,x-.076,x+.076,.477);
      }
      for (let j=0; j<5; j++)
        sheet(m.trim,f,58.19+j*4.211,58.48+j*4.211,-w/2,w/2,.522);
    }
  });
  // Tall opaque panel above the plinth and the glazed six-storey return.
  const back = face(2.06,61.47,2.06,8.41);
  sheet(m.fascia,back,9.23,31.16,-21.3,9.8,.709,0,0,11,7);
  for (let j=1; j<8; j++) sheet(m.trim,back,9.23+j*2.76,9.27+j*2.76,-21.3,9.8,.742);
  wallFaces(k,low,(f,w)=>{
    const n = Math.round(w/2.8);
    for (let i=0; i<=n; i++) {
      const u = (i/n-.5)*w;
      panel(g,f,[.441,22.3,.747],[u,16.94,.277],m.trim.material);
    }
  });
  plant(k,23.51,34.96,h+.119,19.37,20.41);
  for (const u of [8.16,39.97]) box(m.grille,u,34.86,h+.971,5.77,37.91,1.89);
  for (const v of [17.07,52.31]) {
    box(m.shade,23.27,v,h+.359,17.17,5.07,.483);
    for (const u of [16.83,20.14,23.45,26.76,30.07]) box(m.trim,u,v,h+.854,2.85,4.44,.641);
  }
  plant(k,42.19,-6.51,wing.h+.11,23.28,7.24);
  box(m.bed,20.71,-6.2,wing.h+.416,12.44,17.28,.619);
  door(face(tower.b,26.17,tower.b,47.75),8.83,3.04);
  door(face(32.74,tower.r,16.33,tower.r),7.16,4.28);
  door(face(wing.b,-13.62,wing.b,.34),6.29,3.21);
}

function huataiTower(k: RiverLot, lot: Lot, font: Font) {
  const {m,wrap,band,slab,face,g,box,door} = k;
  const [main,west,north] = lot.bodies;
  const tower = rect(1.36,1.18,66.47,39.11);
  const westBox = rect(4.41,-31.7,34.89,-7.73);
  const eastBox = rect(36.97,-51.87,66.29,-.056);
  const roof = main.h-3.41;
  // Cut-out rhythm of narrow blue panes in a continuous pale stone frame.
  function framed(ring: Plan,lo: number,hi: number,floors: number) {
    const pitch = (hi-lo)/floors;
    slab(m.fascia,ring,lo-.376,lo+.076);
    wrap(m.fascia,ring,lo,hi,floors,ring,2.94);
    band(m.fascia,ring,lo-.181,.55,.137);
    wallFaces(k,ring,(f,w,i)=>{
      const n = Math.max(3,Math.round((w-3.04)/2.93));
      const bay = (w-3.04)/n;
      for (let j=0; j<n; j++) {
        const x = (j-(n-1)*.5)*bay;
        for (let l=0; l<floors; l++) {
          if (i===2 && floors>7 && l<2 && Math.abs(x)<15.12) continue;
          const y = lo+l*pitch;
          sheet(m.shade,f,y+.34,y+pitch-.35,x-.967,x+.967,.029);
          sheet(m.skin,f,y+.417,y+pitch-.439,x-.854,x+.854,.063,j,l,j+1,l+1);
          sheet(m.trim,f,y+.407,y+.517,x-.864,x+.864,.127);
          if (l%3===1) sheet(m.trim,f,y+.413,y+pitch-.409,x-.051,x+.051,.101);
        }
      }
    });
    slab(m.stone,ring,hi-.173,hi+.087);
    band(m.fascia,ring,hi-.165,.516,.198);
  }
  framed(tower,main.base,roof,9);
  const penthouse = rect(3.71,4.31,63.61,35.92);
  framed(penthouse,roof+.094,main.h,1);
  plant(k,29.37,20.63,main.h+.083,25.44,11.18);
  box(m.grille,52.11,20.76,main.h+.965,6.57,23.63,1.773);
  // Two glazed storeys support the cantilever over the garden terrace.
  for (const [body,outer] of [[west,westBox],[north,eastBox]] as const) {
    const lower = rect(body.a-.68,body.v-.38,body.b+.671,body.r+.67);
    wrap(m.clear,lower,body.base,13.84,2,lower,1.513);
    band(m.fascia,lower,body.base-.18,1.038,.617);
    band(m.fascia,lower,9.17,1.038,.617);
    framed(outer,13.61,body.h,3);
  }
  const link = rect(25.31,-9.14,33.63,2.76);
  wrap(m.clear,link,8.37,12.18,1);
  for (const y of [8.24,12.03]) slab(m.fascia,link,y,y+.317);
  plant(k,49.46,-28.42,north.h+.089,14.86,16.43);
  box(m.bed,19.34,-19.83,west.h+.286,26.38,18.91,.424);
  box(m.stone,19.64,-19.83,west.h+.517,17.62,13.21,.16);
  box(m.bed,19.64,-19.83,west.h+.631,14.27,10.16,.166);
  const front = face(66.47,39.11,1.36,39.11);
  sheet(m.grille,front,main.base,13.33,-13.16,13.16,.186);
  panel(g,front,[29.84,1.84,.403],[0,14.23,.392],m.fascia.material);
  for (const s of [-1,1])
    panel(g,front,[1.64,13.5,.621],[14.06*s,6.92,.252],m.fascia.material);
  printSign(g,front,font,'华泰金融大厦',[0,7.794,.263],11.28,1.34,m.glow.material);
  door(face(43.57,main.r,24.26,main.r),8.63,2.74);
  door(face(63.67,-31.19,63.67,-14.13),5.37,2.76);
  door(face(9.89,-10.16,9.89,-27.01),5.37,4.61);
}

export const financeSites: ShanghaiSite[] = financeLots.map((lot): ShanghaiSite => ({
  key:lot.key, ways:[lot.way],
  build(lots,material,font) {
    const shen = lot===shenneng, hang = lot===hangrong;
    const k = riverLot(lot.letter,lots,material,lot.way,0,
      shen?0x364d69:hang?0x4c727a:0x657887,hang?0xeeeae2:0xe4ded3,0x194479);
    for (const body of lot.bodies) portal(k,body);
    if (shen) shennengTower(k,lot);
    else if (hang) fuselage(k,lot.bodies[0]);
    else if (lot===huatai) huataiTower(k,lot,font);
    else insurer(k,lot.bodies[0],font);
    return k.group();
  },
}));
