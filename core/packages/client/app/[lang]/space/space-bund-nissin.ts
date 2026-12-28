import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, offsetPoint, ribbon, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { bundFlag } from './space-bund-flag';
import { balusters, streetBay, type Bay } from './space-bund-nissin-front';
import { at, belt, deck, hands, nissinKit, rect, steps, type Nissin } from './space-bund-nissin-kit';
import { roofDining } from './space-bund-nissin-roof';
import { guangdongWalk } from './space-bund-nissin-walk';

// No. 5, The Bund, Shanghai. OSM way 178408821 sets the river frontage
// (20.164 m), the long Guangdong Road elevation and two northern air wells.
// The four river bays and heights follow Suicasmo's 2025-05-01 CC0 photo
// File:Nissin_Building_20250501.jpg. Further detail and diagonal views:
// www.meipian.cn/5217lfun and SmartShanghai venue 7218. Not a survey.
const way = 178408821;
const anchor: Point = [-1209.25,1882.75];

function courses(k: Nissin, plan: Plan) {
  const {m,g} = k;
  // Mitre the continuous belts at the two obtuse angles of the cut corner.
  // On the service elevation the flashing is shallower inside the air wells.
  const ring = [plan.at(-1)!, ...plan, plan[0]];
  const edge = (y: number, d: number) => {
    const path = plan.map((_,i) => {
      const [x,z] = offsetPoint(ring,i+1,d*(i>5 ? .41 : 1));
      return new THREE.Vector3(x,y,z).toArray();
    });
    return [...path,path[0]];
  };
  function moulding(profile: Plan, finishes: THREE.Material[]) {
    let previous = edge(...profile[0]);
    for (let i=1; i<profile.length; i++) {
      const next = edge(...profile[i]);
      ribbon(g,next,previous,finishes[i-1]);
      previous = next;
    }
  }
  moulding([[belt-.49,-.018],[belt-.389,.146],[belt-.223,.243],[belt-.196,.354],
    [belt-.052,.354],[belt,.391],[belt,-.036]],[m.jamb,m.granite,m.jamb,m.pale,m.granite,m.pale]);
  moulding([[22.551,-.021],[22.669,.145],[22.791,.145],[22.887,.269],[23.039,.284],
    [23.205,.473],[23.288,.478],[23.384,1.008],[23.633,1.008],[23.83,1.099],
    [23.947,1.099],[23.947,-.05]],[m.jamb,m.granite,m.jamb,m.courses,m.granite,
    m.jamb,m.jamb,m.granite,m.pale,m.granite,m.pale]);
}

function pediment(k: Nissin, f: Face, w: number, mast: boolean) {
  const {m,box,relief,round,g,finish} = k;
  const h = w/2;
  box(f,0,deck+.24,-.281,w-.02,.733,.551,m.granite);
  box(f,0,deck+.773,-.271,w-.476,.384,.568,m.granite);
  box(f,0,deck+1.151,-.251,w-1.879,.435,.526,m.granite);
  relief(f,[[-h,26.47],[0,27.855],[h,26.47]],-.049,.15,m.granite);
  relief(f,[[-.661,26.256],[.661,26.256],[.661,27.612],
    [0,27.865],[-.661,27.612]],.036,.178,m.granite);
  for (const [y,d,t] of [[26.513,.263,.118],[26.629,.328,.175],[26.797,.427,.109]]) {
    relief(f,[[-h-.1,y],[0,y+1.241],[h+.1,y],[h+.1,y+t],[0,y+1.241+t],[-h-.1,y+t]],-.063,d,m.pale);
  }
  for (const side of hands) {
    box(f,side*(h-.646),26.519,.198,1.587,.18,.517,m.granite);
    box(f,side*(h-.643),26.713,.206,1.696,.138,.61,m.pale);
    round(f(side*(h-1.239),deck+1.433,-.228),.123,.14,m.zinc,10);
    box(f,side*(h-1.235),deck+1.502,-.227,.177,.015,.134,m.light);
    box(f,side*(h-1.578),deck+.99,.033,.034,.786,.032,m.zinc);
  }
  if (mast) {
    bundFlag(g,finish,f(0,deck+1.342,-.231),6.17,2.4);
    box(f,0,deck+1.244,.101,.224,.073,.223,m.zinc);
    box(f,0,deck+1.321,.173,.257,.144,.17,m.iron);
    box(f,0,deck+1.394,.173,.204,.015,.13,m.light);
  }
}

function elevation(k: Nissin, f: Face, w: number, street: 'river' | 'street' | 'corner') {
  const {box,m} = k;
  const sequence: Bay[] = street==='river' ? ['open','river','river','closed'] : street==='corner' ? ['corner']
    : ['window','street','street','street','street','lobby','street','street','street','street','window'];
  const end = street==='river' ? 6.598 : 6.781;
  const small = street==='river' ? (w-end*2)/2 : (w-end*3)/8;
  let x = -w/2;
  for (const [i,kind] of sequence.entries()) {
    const width = kind==='corner' ? w : kind==='street' || kind==='river' ? small : end;
    const f0 = at(f,x+width/2);
    const gable = streetBay(k,f0,width,kind,i+(street==='river' ? 3 : 0));
    if (gable) pediment(k,f0,width,street==='river');
    else if (kind==='corner' || kind==='river') {
      const space = width-.609;
      box(f0,0,deck+.156,-.176,width-.022,.435,.357,m.granite);
      balusters(k,f0,deck+.324,-.121,space,kind==='corner' ? 12 : 8);
      for (const side of hands) box(f0,side*(width/2-.161),deck+.426,-.164,.318,.953,.375,m.granite);
    } else {
      box(f0,0,deck+.305,-.176,width-.012,.767,.379,m.granite);
      box(f0,0,deck+.707,-.164,width-.018,.113,.437,m.pale);
    }
    x += width;
  }
  const count = Math.round(w/.826);
  const span = street==='corner' ? w+.152 : w-2*end+.087;
  box(f,0,deck-.335,.056,span,.213,.257,m.granite);
  box(f,0,deck-.189,.119,span+.005,.124,.396,m.pale);
  for (const i of steps(count)) {
    const u = w*((i+.5)/count-.5);
    box(f,u,23.227,.632,.346,.309,.675,m.granite);
    box(f,u,23.379,.684,.396,.112,.687,m.pale);
  }
}

// The north bay nearest the water is a blank party wall, visible above
// the gate. Continue the two deep service courts instead of bridging them
// with the riverside window pattern. These secondary lights are estimated.
function service(k: Nissin, left: Point, right: Point, i: number) {
  const {box,sheet,reveal,window,m,g} = k;
  const f = front(right,left), w = length(left,right);
  const outer = i===0 || i===4;
  const n = i===4 ? 0 : Math.max(1,Math.floor(w/(i===0 ? 3.225 : 3.346)));
  const holes: Plan[] = [];
  for (const j of steps(n)) {
    const u = w*((j+.5)/n-.5), bay = at(f,u);
    for (const [storey,v] of [2.407,6.802,11.654,15.511,19.352,24.087].entries()) {
      const ww = i===0 ? 1.65 : n===1 ? .935 : 1.264;
      const high = v+(storey===5 ? 1.729 : storey===0 ? 2.396 : 2.067);
      const glass = m.glass[(j*3+i+storey*2)%11===2 ? 3 : (j+storey)%3];
      const opening = window(bay,ww,v,high,-.223,glass,i===0 ? 4 : 2,3);
      reveal(bay,opening,-.223,0,m.court);
      holes.push(rect(u,ww,v,high));
      box(bay,0,v-.062,-.061,ww+.116,.127,.323,m.granite);
    }
  }
  sheet(f,rect(0,w,.02,deck),0,i===4 ? m.courses : m.court,holes);
  box(f,0,.677,-.057,w-.021,1.257,.248,m.base);
  box(f,0,deck-.191,.031,w-.021,.137,.306,m.granite);
  box(f,0,deck+.376,-.167,w-.019,.881,.352,m.granite);
  box(f,0,deck+.825,-.158,w-.009,.094,.422,m.pale);
  if (!outer && w>5.82) {
    for (const side of hands) {
      const x = side*(w/2-.377);
      g.beam(f(x,.233,.108),f(x,deck+.041,.108),.109,m.zinc,.11,true);
      for (let y=1.24; y<deck; y+=3.96) box(f,x,y,.091,.179,.119,.215,m.iron);
    }
    if (i!==6 && i!==10) return;
    for (const v of [6.133,10.971,14.85,18.732,23.936]) {
      const span = w-1.113;
      box(f,0,v,.436,span,.11,.968,m.zinc);
      for (const h of [.24,.568,.989]) box(f,0,v+h,.891,span,.043,.042,m.iron);
      for (const j of steps(n+2)) {
        const u = (j/(n+1)-.5)*span;
        box(f,u,v+.502,.907,.041,1.013,.04,m.iron);
        g.beam(f(u,v-.489,.017),f(u,v-.058,.791),.049,m.zinc);
      }
    }
  }
}

export function nissinBund(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Nissin Building',anchor,lots,material);
  const {g,outline,group} = site, k = nissinKit(site,font);
  const p = outline(way);
  // The short doglegs at the southeast tip are not extra storefronts.
  // Register a single straight chamfer between the two street elevations,
  // as drawn in the M Restaurant Group 2019 upper-storey plan (page 4).
  const plan: Plan = [p[0],p[1],p[4],...p.slice(6)];
  // Bed the recessed plinth in both the elevated Bund pavement and the
  // lower secondary lanes without overlapping their finished surfaces.
  const ring = [plan.at(-1)!, ...plan, plan[0]];
  g.extrude({points:plan.map((_,i)=>offsetPoint(ring,i+1,-.025))},-.425,.536,k.m.base);
  guangdongWalk(k,anchor,p[1],p[4]);
  courses(k,plan);
  for (const [i,a] of plan.entries()) {
    const b = plan[(i+1)%plan.length];
    if (i>=1 && i<=3)
      elevation(k,front(b,a),length(a,b),i===1 ? 'street' : i===2 ? 'corner' : 'river');
    else service(k,a,b,i);
  }
  const slab = new THREE.ShapeGeometry(shanghaiShape({points:plan})).rotateX(-Math.PI/2);
  g.add(slab,k.m.roof,[0,deck,0]);
  roofDining(k,p);
  return group();
}
