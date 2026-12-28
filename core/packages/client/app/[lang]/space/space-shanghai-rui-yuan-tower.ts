import type { Font } from 'three/addons/loaders/FontLoader.js';
import { length, localFace, wordmark, type Face, type Plan, type Point } from './space-shanghai-block';
import { height, pi, podium, point3, sides, suiteIndex, top, type Kit } from './space-shanghai-rui-yuan-kit';

const cores = [[-16.62, -8.94, -13.49], [7.63, 14.87, -13.36]] as const;
type Bay = [left: number, right: number, sill: number, panes: number, loggiaSide?: number];
// The small returns on the east gable stop above the three lowest flats.
// The western high-floor stack is estimated, including the furnished bay.
const loggia = (side: number, i: number) => i < 3 || (side < 0 && i >= 26 && i < 30);
const duplex = 27;

// Recess each bank of doors and windows. One pier spans all storeys;
// the fascia, soffit and inside sill only run between those piers.
function elevation(k: Kit, f: Face, start: number, end: number, windows: Bay[], seed: number,
  furnishedBays = 0, core = false) {
  const { m, pane, batch } = k;
  const skin = core ? m.shadow : m.peach;
  const jamb = batch(core ? m.peach : m.shadow);
  const surface = batch(skin);
  let edge = start;
  for (const [j,[l,r,sill,cols,side]] of windows.entries()) {
    if (l > edge) pane(skin, f, edge, l, podium, top);
    jamb.quad(f(l,podium,-.15),f(l,top,-.15),f(l,top),f(l,podium));
    jamb.quad(f(r,podium),f(r,top),f(r,top,-.15),f(r,podium,-.15));
    for (let i=0; i<33; i++) {
      const y = height(i), next = height(i+1);
      const lo = y + (side && !loggia(side,i) ? .69 : sill), hi = next - (i<30 ? .46 : .37);
      pane(skin,f,l,r,y,lo);
      pane(skin,f,l,r,hi,next);
      surface.quad(f(l,lo), f(r,lo), f(r,lo,-.15), f(l,lo,-.15));
      jamb.quad(f(l,hi,-.15), f(r,hi,-.15), f(r,hi), f(l,hi));
      // The high corner flat supplies its own window joinery and open
      // balcony door, with a clear line of sight through to the river.
      if (i === suiteIndex && j < furnishedBays) continue;
      pane(m.window, f, l, r, lo, hi, -.144, seed+j*5, i, cols);
    }
    edge = r;
  }
  if (end > edge) pane(skin, f, edge, end, podium, top);
}

function walls(k: Kit) {
  const { box, m } = k;
  // The central strip of paired small windows is exposed only between
  // the lower continuous decks and the full-width penthouse balconies.
  elevation(k,localFace(0,7.06,0),-3.72,3.72,[[-3,-.65,.84,2],[.65,3,.84,2]],24);
  for (const s of sides) {
    const mirror = (w: Bay[]): Bay[] => s>0 ? w : w.map(([l,r,h,n]): Bay=>[-r,-l,h,n]).reverse();
    elevation(k,localFace(0,6.28,0),Math.min(24.92*s,12.04*s),Math.max(24.92*s,12.04*s),
      mirror([[12.59,16.22,.09,3],[16.73,19.37,.73,2],[20.27,23.82,.09,3]]),s>0?29:1);
    elevation(k,localFace(0,7.06,0),Math.min(12.04*s,3.72*s),Math.max(12.04*s,3.72*s),
      mirror([[4.06,7.61,.09,3],[8.34,11.41,.13,3]]),s>0?41:15);
    box(m.shadow,12.04*s,(top+podium)/2,6.67,.097,top-podium,.782);
    // Each end has its own small service balcony at the rear, separated
    // from the return of the main balcony by two bays of kitchen windows.
    const flank: Bay[] = [[-7.13,-4.99,.09,2,s],[-3.93,-1.86,.65,2],[.03,1.94,.92,2],[3.44,5.61,.09,2]];
    elevation(k,localFace(24.92*s,0,-s*pi/2),s>0?-6.28:-7.82,s>0?7.82:6.28,
      s<0 ? flank : flank.map(([l,r,h,n,side]): Bay=>[-r,-l,h,n,side]).reverse(),s>0?63:82,s<0 ? 3 : 0);
    box(m.shadow,25.017*s,(top+podium)/2,-.87,.195,top-podium,.48);
  }
  const back = localFace(0,-7.82,pi);
  elevation(k,back,16.62,24.92,[[17.08,19.76,.52,2],[20.51,24.26,.27,3]],110,2);
  elevation(k,back,-24.92,-14.87,[[-24.14,-20.14,.27,3],[-19.56,-15.62,.57,3]],121);
  elevation(k,back,-7.63,8.94,[[-7.04,-3.7,.68,3],[-3.02,-.95,.62,2],[.9,3.16,.62,2],[4,8.31,.64,3]],133);
  for (const [i,[l,r,z]] of cores.entries()) {
    const u = -(l+r)/2;
    elevation(k,localFace(0,z,pi),-r,-l,[[u-2.15,u-.84,.83,1],[u+.84,u+2.15,.83,1]],154+i*9,0,true);
    const middle = (z-7.82)/2;
    for (const s of sides) {
      const x = s<0?l:r;
      elevation(k,localFace(x,middle,-s*pi/2), (z+7.82)/2, -(z+7.82)/2,
        [[-.64,.64,1.01,1]],174+i*8+s);
      box(m.peach, x-s*.21, (top+podium)/2, z-.106, .405, top-podium, .212);
    }
    for (const y of [podium+1.12,height(12),height(30),top-.33]) {
      box(m.cream,(l+r)/2,y,z-.068,r-l-.805,.139,.14);
    }
  }
}

// Handrails follow every setback around the two shallow bows, including
// the short perpendicular sections where the terrace narrows. The top rail
// and posts are round the corner too, not a continuous glass wall.
function balustrade(k: Kit, path: Plan, y: number, clear = false) {
  const { m, batch, beam } = k;
  for (let j=1; j<path.length; j++) {
    const a=path[j-1], b=path[j], w=length(a,b);
    batch(clear ? m.clear : m.glass).quad(point3(a,y+.063), point3(a,y+1.023),
      point3(b,y+1.023),point3(b,y+.063),0,0,w,1);
    beam(m.aluminium,point3(a,y+1.045),point3(b,y+1.045),.049,.053);
    const n=Math.ceil(w/1.83);
    for (let i=0; i<n; i++) {
      const p: Point=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n];
      beam(m.bronze,point3(p,y),point3(p,y+1.04),.037);
    }
  }
  const last=path[path.length-1];
  beam(m.bronze,point3(last,y),point3(last,y+1.04),.037);
}

function terraces(k: Kit) {
  const { slab, box, m, beam } = k;
  for (let i=0; i<=33; i++) {
    const y = height(i);
    const join = i<=9 || i>=duplex;
    // Three double-height balconies frame six smaller central decks.
    const centreOnly = i>duplex && (i-duplex)%2!==0;
    const outer = i>=duplex ? 26.95 : 26.62;
    const apron = i>=duplex ? 8.42 : 8.04;
    const h = i===33?.462:i>=duplex?.327:.275;
    const path: Plan = [[24.91,2.55],[outer,2.55],[outer,apron],[12.04,apron+.31],
      [12.04,apron+1.01],[3.72,apron+1.21]];
    if (centreOnly) {
      const centre: Plan = [[-12.04,7.042],[-12.04,apron+1.01],[-3.72,apron+1.21],
        [3.72,apron+1.21],[12.04,apron+1.01],[12.04,7.042]];
      slab(m.cream,centre,y-h,h);
      balustrade(k,centre,y);
    } else if (join) {
      // Link the two bows across the central spine.
      const front: Plan = path.map(([x,z]): Point=>[-x,z]).concat(path.slice().reverse());
      slab(m.cream,[...front,[24.91,6.205],[12,6.205],[12,6.985],[-12,6.985],[-12,6.205],[-24.91,6.205]],y-h,h);
      if (i<33) balustrade(k,front,y);
    } else {
      for (const s of sides) {
        const edge: Plan=[...path,[3.72,7.02]].map(([x,z]): Point=>[x*s,z]);
        slab(m.cream,[...edge,[12*s,7.02],[12*s,6.21],[24.91*s,6.21]],y-h,h);
        balustrade(k,edge,y);
      }
    }
    if (i===33) continue;
    for (const s of sides) {
      // Transverse nibs alternate between the outer piers and the
      // junction above the entrance. Open balustrades stay in front.
      const rise=height(i+1)-y-h;
      const outerRise=height(i>=duplex&&!centreOnly?i+2:i+1)-y-h;
      const x=(i%2 ? 19.84:16.51)*s;
      if (!centreOnly) box(m.peach,x,y+outerRise/2,7.066,.127,outerRise,1.588);
      box(m.peach,s*7.98,y+rise/2,7.952,.126,rise,1.788);
      if (i%2===1) box(m.shadow,s*11.95,y+rise/2,7.954,.142,rise,1.776);
      if (loggia(s,i)) {
        const corner: Plan=[[24.91*s,-7.84],[26.59*s,-7.84],[26.59*s,-4.38],[24.91*s,-4.38]];
        slab(m.cream,corner,y-.267,.267);
        balustrade(k,corner,y,i===suiteIndex && s<0);
      }
      if (i===0 || i===suiteIndex || (i+3*s)%6===0) {
        for (const u of (centreOnly ? [5.5] : [5.5,14.1,22.45])) {
          const z=u<10 ? 8.05:7.15;
          beam(m.lamp, [u*s,y-h-.008,z], [u*s,y-h-.008,z+.12],.14,.021);
        }
      }
    }
  }
}

function crown(k: Kit, font: Font) {
  const { g,m,slab,box,beam,pane,disc } = k;
  const plan: Plan=[[-24.92,6.28],[-24.92,-7.82],[-16.62,-7.82],[-16.62,-13.49],
    [-8.94,-13.49],[-8.94,-7.82],[7.63,-7.82],[7.63,-13.36],[14.87,-13.36],
    [14.87,-7.82],[24.92,-7.82],[24.92,6.28],[12.04,6.28],[12.04,7.06],[-12.04,7.06],[-12.04,6.28]];
  slab(m.shadow,plan,top-.42,.455);
  for (const [l,r,z] of cores) {
    const x=(l+r)/2;
    box(m.peach,x,top+1.88,z+4.54,r-l-.48,3.706,8.64);
    box(m.cream,x,top+3.807,z+4.54,r-l+.17,.213,9.1);
    box(m.louvre,x,top+2,z+.167,r-l-1.24,2.06,.134);
    for (const side of sides) {
      const at = x + side*1.491;
      box(m.louvre,at,top+4.117,z+4.71,2.55,.441,5.24);
      for (const t of [-1.21,1.21]) {
        disc(m.aluminium,at,top+4.391,z+4.71+t,.985,.116);
        disc(m.bronze,at,top+4.466,z+4.71+t,.887,.055);
        for (let q=0;q<5;q++) {
          const a=q*pi/5;
          beam(m.aluminium,[at-.93*Math.cos(a),top+4.51,z+4.71+t-.93*Math.sin(a)],
            [at+.93*Math.cos(a),top+4.51,z+4.71+t+.93*Math.sin(a)],.064,.041);
        }
      }
    }
  }
  // The dark blue name board is visibly bowed in the garden elevation.
  // Each character stays planar while the supporting frame is faceted.
  const zAt = (x:number)=>6.79-.0086*x*x;
  const sign: Face=(x,y,d=0)=>[x,y,zAt(x)+d];
  box(m.louvre,0,top+2.14,.28,27.4,4.145,8.09);
  for (let j=0;j<16;j++) {
    const a=-15.3+j*1.9125, b=a+1.9125;
    const face:Face=(x,y,d=0)=>[x,y,zAt(a)+(zAt(b)-zAt(a))*(x-a)/(b-a)+d];
    pane(m.louvre,face,a,b,top+.064,top+5.21);
    pane(m.louvre,(x,y,d=0)=>face(-x,y,d-.134),-b,-a,top+.064,top+5.21);
    for (const y of [top+.1,top+5.193]) beam(m.aluminium,face(a,y),face(b,y),.117,.124);
    beam(m.aluminium,face(a,top+.084,-.15),face(a,top+5.11,-.15),.136);
  }
  wordmark(g,sign,font,'瑞苑公寓',[0,top+2.76,.19],23.6,3.21,m.letters,
    {depth:.128,weight:0,spacing:.32,curveSegments:3});
  const crest: Plan=[[-12.9,-3.94],[0,-4.09],[12.9,-3.94],[13.16,.04],
    [12.9,4.12],[0,4.39],[-12.9,4.12],[-13.16,.04]];
  const summit=top+10.13;
  const ring=(t:number)=>crest.map(([x,z]):Point=>[x*(1-t),z*(1-t)]);
  for (const p of crest) beam(m.aluminium,point3(p,top+4.163),[0,summit,0],.216,.185);
  for (const t of [.045,.44,.743]) {
    const y=top+4.163+(summit-top-4.163)*t;
    k.batch(m.aluminium).chain(ring(t).map(p=>point3(p,y)),.135,4,true);
  }
  disc(m.aluminium,0,top+7.83,0,.117,7.28,.318);
  for (const s of sides) {
    const x=s*20.19;
    box(m.cream,x,top+.71,-.66,8.57,1.342,13.58);
    box(m.louvre,x,top+1.394,-.71,7.71,.12,12.41);
    for (let i=-2;i<=2;i++) box(m.aluminium,x+i*1.58,top+1.483,-.71,.145,.096,12.52);
  }
}

export function ruiYuanTower(k: Kit, font: Font) {
  walls(k);
  terraces(k);
  crown(k,font);
}
