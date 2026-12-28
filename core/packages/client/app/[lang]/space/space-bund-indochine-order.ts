import * as THREE from 'three';
import { ribbon, type Face, type Point } from './space-shanghai-block';
import { move, pair, seq, type BankKit } from './space-bund-indochine-kit';
import { balustrade, cartouche, curl } from './space-bund-indochine-relief';

interface Bay { x: number; width: number; outer: boolean; split: boolean }

// A stone testa with a pair of front-facing volutes crowns the free
// columns. The corresponding supports in the alleys are shallow pilasters.
function ionic(k: BankKit, f: Face, x: number, east: boolean) {
  const { m, box, place, lathe } = k;
  const z = east ? .085 : -.121;
  const face = move(f, x, z);
  if (east) {
    box(face, 0, 8.227, -.067, 1.224, .454, 1.16, m.carving);
    const rings: Point[] = [[.579,8.435], [.588,8.518], [.526,8.617], [.522,8.69],
      [.551,8.735], [.551,8.761], [.514,8.809]];
    // The drums narrow slightly from one visible bed to the next.
    for (const y of [10.918, 12.933, 14.928]) {
      const radius = .514 - (y-8.809)*.0098;
      rings.push([radius,y-.015], [radius-.008,y], [radius,y+.016]);
    }
    rings.push([.431,16.94], [.454,17.026], [.483,17.041],
      [.493,17.099], [.47,17.129], [.517,17.18], [.513,17.278]);
    lathe(face,0,0,0,rings,m.shaft,22);
    for (const i of seq(9)) {
      const ang = .26*(i-4);
      place(face, new THREE.IcosahedronGeometry(1).scale(.055,.085,.061),
        [.51*Math.sin(ang), 17.193,.51*Math.cos(ang)], m.edge);
    }
  } else {
    box(face, 0, 12.767, .122, .953, 9.545, .442, m.carving);
    box(face, 0, 8.332, .163, 1.062, .663, .45, m.carving);
    box(face, 0, 8.693, .177, 1.146, .153, .466, m.edge);
    for (const sign of pair)
      k.strip(face,sign*.467,12.935,.187,.086,8.389,.422,m.edge,'y');
  }
  const a = east ? .545 : .351;
  box(face, 0, 17.387, .008, 1.17, .36, a*1.93, m.carving);
  box(face, 0, 17.67, .004, 1.359, .168, a*2.227, m.edge);
  for (const side of pair) {
    const u = side*.519;
    place(face, new THREE.CylinderGeometry(.231,.231,.476,16).rotateX(Math.PI/2),
      [u,17.346,a-.165], m.carving);
    curl(k,face,u,17.346,a+.084,.219,side,1.31,m.edge,east?20:13);
    if (east) {
      k.annulus(face,u,17.346,a+.067,.222,.028,m.edge,1,14);
      place(face, new THREE.CylinderGeometry(.043,.043,.04,10).rotateX(Math.PI/2),
        [u,17.346,a+.119],m.edge);
    }
  }
  if (east) {
    box(face,0,8.133,.577,.263,.086,.264,m.zinc);
    k.spot(face,0,8.167,.635,.375);
  }
}

function smallOrder(k: BankKit, f: Face, x: number, z: number, east: boolean) {
  const { box, lathe, m } = k;
  const profile: Point[] = east ?
    [[.151,8.918],[.15,9.065],[.115,9.142],[.101,12.518],[.119,12.591],[.11,12.665],[.145,12.726],[.157,12.791]] :
    [[.15,8.918],[.116,9.111],[.101,12.533],[.151,12.716],[.157,12.791]];
  lathe(f,x,0,z,profile,m.carving,east ? 12 : 7);
  box(f,x,12.87,z-.044,.351,.19,.407,m.carving);
  box(f,x,12.999,z-.035,.409,.091,.427,m.edge);
  box(f,x,8.509,z-.053,.393,1.01,.445,m.carving);
  box(f,x,8.942,z-.027,.442,.096,.468,m.edge);
}

function pediment(k: BankKit, f: Face, r: number, z: number, east: boolean) {
  const { m, place, arch, relief, box } = k;
  const spring = 13.039;
  // A recessed lunette with a projecting key and a separate hollow soffit.
  place(f, new THREE.CircleGeometry(r+.03,16,0,Math.PI), [0,spring,z-.073], m.carving);
  arch(f,0,spring,z-.217,r-.102,.177,.523,m.carving,east?18:12);
  if (east) {
    arch(f,0,spring-.008,z+.258,r-.077,.038,.084,m.edge,18);
    arch(f,0,spring-.016,z+.291,r+.032,.083,.078,m.edge,18);
    k.annulus(f,0,spring+.315,z-.023,.174,.026,m.edge,.89,10);
    for (const s of pair) {
      k.thread(f,[[s*.094,spring+.435,z-.031],[s*.288,spring+.531,z-.016],
        [s*.495,spring+.31,z-.017],[s*r*.683,spring+.239,z-.024]],.031,m.edge,6);
      k.oval(f,s*.351,spring+.311,z-.039,.13,.05,.055,m.edge,6,-s*.37);
    }
  }
  box(f,0,12.541,z-.219,2*r+.168,.922,.314,m.carving);
  box(f,0,12.845,z-.012,2*r+.173,.154,.191,m.edge);
  box(f,0,12.666,z-.036,2*r+.116,.127,.149,m.carving);
  relief(f,[[-.129,12.073],[.129,12.073],[.246,12.902],[-.246,12.902]],z-.066,.175,m.carving);
  if (east) for (const s of pair) {
    k.strip(f,s*(r+.158)/2,12.355,z-.046,r-.326,.367,.084,m.block);
    for (const h of [12.164,12.542])
      k.strip(f,s*(r+.158)/2,h,z-.005,r-.267,.056,.062,m.carving,'x');
  }
}

function casement(k: BankKit, f: Face, x: number, lo: number, hi: number, z: number, width: number,
  light: THREE.Material, double: boolean) {
  const { strip, pane, m } = k;
  const y = (lo+hi)/2, h = hi-lo;
  pane(f,x,y,z,width+.012,h+.012,light);
  for (const side of pair) strip(f,x+side*(width-.074)/2,y,z+.021,.083,h+.06,.143,m.iron,'y');
  if (double) strip(f,x,y,z+.054,.064,h-.066,.118,m.iron,'y');
  strip(f,x,hi-.053,z+.033,width-.034,.153,.139,m.iron,'x');
  strip(f,x,hi-(lo<10 ? .824 : .55),z+.064,width-.091,.092,.141,m.iron,'x');
  strip(f,x,lo+.053,z+.04,width-.05,.118,.15,m.iron,'x');
}

// The cheeks of the Palladian bay drop and recede together. Sweep the
// stepped coping around the return in both elevation and plan; the lower
// cheek springs from the screen, the upper one from the little arch.
function palladian(k: BankKit, f: Face, east: boolean) {
  const { m, g, box } = k;
  const z = east ? .174 : .066;
  for (const side of pair) {
    for (const upper of [false,true]) {
      const n = east ? 8 : 4;
      const bottom = upper ? 12.102 : 8.01;
      const stations = seq(n+2).map(i => {
        const a = Math.min(1,i/n)*Math.PI/2;
        const x = side*(i>n ? 1.812 : .835+.552*(1-Math.cos(a)));
        const h = (upper ? 12.963 : 8.951)-.413*Math.sin(a);
        const out = z+.194-.336*Math.sin(a);
        return [
          f(x,h,z-.589), f(x,h,out+.091),
          f(x,h-.062,out+.091), f(x,h-.093,out+.037),
          f(x,h-.134,out+.044), f(x,h-.182,out),
          f(x,bottom,out), f(x,bottom,z-.589),
        ];
      });
      if (side<0) stations.reverse();
      for (const j of seq(stations[0].length-1))
        ribbon(g,stations.map(p=>p[j]),stations.map(p=>p[j+1]),j<3?m.edge:m.carving);
    }
    box(f,side*1.706,10.302,z-.321,.286,3.801,.379,m.carving);
    box(f,side*1.705,12.127,z-.276,.357,.208,.409,m.edge);
    if (east) k.spot(f,side*1.689,8.549,z-.115,.262);
  }
}

function balcony(k: BankKit, f: Face, bay: Bay, east: boolean, i: number) {
  const { m, box, spot } = k;
  const { width, x, outer, split } = bay;
  const q = move(f,x), middle = x===0;
  const z = middle ? (east ? .174 : .066) : outer ? .139 : .015;
  const radius = (middle ? .76 : width*.5+.137);
  const low = i%5===3 ? m.room : i%3===0 ? m.blinds : m.sky;
  const high = i%6===1 ? m.room : m.glass;
  if (middle) palladian(k,q,east);
  const panes = (bottom: number, top: number, upper: boolean) => {
    const w = upper && split ? width+.172 : width;
    const inset = (outer ? .026 : -.194) - (upper ? .407 : .336);
    if (middle) {
      casement(k,q,0,bottom,top,inset+.118,1.11,upper ? high : m.sky,true);
      for (const s of pair) {
        casement(k,q,s*1.224,upper?bottom:8.337,top,inset,.582,upper?m.sky:m.glass,false);
        box(q,s*.754,(bottom+top)/2,inset+.116,.326,top-bottom+.062,.345,m.carving);
      }
    } else if (split && upper) {
      for (const s of pair) casement(k,q,s*.258*w,bottom,top,inset,w*.452,s>0?high:m.sky,false);
      box(q,0,(bottom+top)/2,inset+.212,.213,top-bottom+.077,.479,m.carving);
    } else casement(k,q,0,bottom,top,inset,w,upper?high:low,true);
    if (east && upper && !outer) {
      // Slender engaged colonettes divide the three central top lights
      // and each of the paired windows immediately outside them.
      for (const u of middle?[-.754,.754]:[0]) {
        k.lathe(q,u,0,-.192,[[.164,14.128],[.164,14.218],[.128,14.282],
          [.113,16.891],[.146,16.978],[.151,17.06]],m.carving,10);
        box(q,u,14.165,-.172,.374,.141,.413,m.edge);
        box(q,u,17.046,-.162,.353,.118,.372,m.carving);
      }
    }
    for (const s of pair) {
      const limit = middle ? 1.592 : w*.5;
      k.strip(q,s*(limit+.068),(bottom+top)/2,inset+.176,.157,top-bottom+.052,.399,m.shade,'y');
      if (east || upper) k.strip(q,s*(limit+.055),(bottom+top)/2,inset+.397,.099,top-bottom+.125,.08,m.edge,'y');
    }
    if (middle && !upper) {
      box(q,0,8.207,z-.431,3.443,.315,.618,m.carving);
      box(q,0,bottom-.077,z-.276,1.471,.176,.556,m.carving);
    } else {
      k.strip(q,0,bottom-.077,z-.267,middle?3.315:w+.259,.174,.526,m.carving);
    }
  };
  panes(8.661,12.106,false);
  panes(14.093,17.085,true);
  pediment(k,q,radius,z,east);
  for (const s of pair) {
    smallOrder(k,q,s*radius,z+.076,east);
    if (east) spot(q,s*radius,9.013,z+.185,.235);
  }
  balustrade(k,q,0,8.013,z+.129,radius*2-.327,.932,middle ? 5 : split ? 7 : 6,!east);
  if (!middle && !east) spot(q,0,14.097,z+.022,.31);
}

export function upperOrder(k: BankKit, f: Face, span: number, east: boolean) {
  const { m, box } = k;
  const bays: Bay[] = (east ? [-8.61,-4.444,0,4.444,8.61] :
    [-14.67,-11.63,-8.34,-5,0,5,8.34,11.63,14.67]).map(x => {
    const outer = Math.abs(x) > (east?6:10);
    return { x, outer, split: east && !outer && !!x, width: outer ? 1.421 : east ? 2.142 : 1.886 };
  });
  const corner = east ? 6.046 : 10.018;
  const limit = span*.5;
  box(f, 0, 12.87, -.847, span, 9.758, .197, m.shade);
  for (const [i,bay] of bays.entries()) {
    const { x, outer, width } = bay;
    // The sills, lintels and piers surround real openings at both levels.
    const inner = !x, edge = inner ? 1.582 : width/2+.074;
    const gap = x+edge;
    const next = bays[i+1], edge2 = next ? next.x-(next.x ? next.width/2+.074 : 1.582) : limit;
    const z = outer ? .042 : -.149;
    for (const [lo,hi] of [[8.006,8.647],[12.082,14.056],[17.031,17.779]]) {
      const width = (next ? (next.x-x)/2 : limit-x);
      const left = i ? (x-bays[i-1].x)/2 : x+limit;
      k.strip(f,x+(width-left)/2,(lo+hi)/2,z-.327,left+width,hi-lo,.63,m.block,'x');
    }
    if (edge2 > gap) box(f,(edge2+gap)/2,12.83,-.446,edge2-gap,9.756,.528,m.block);
    if (!i) box(f,(x-edge-limit)/2,12.827,-.442,limit+x-edge,9.762,.539,m.block);
    balcony(k,f,bay,east,i);
  }
  for (const s of pair) {
    ionic(k,f,s*(east?2.466:3.334),east);
    const width = east ? 1.18 : .92;
    for (const centre of [corner+width*.5,limit-width*.5]) {
      const x = centre*s;
      box(f,x,12.796,-.081,width,9.674,.434,m.shade);
      for (const j of seq(18))
        k.strip(f,x,8.279+j*.488,.092,width+.004,.45,.274+.006*Math.sin(j),m.block);
      box(f,x,17.271,.065,width+.062,1.074,.327,m.carving);
      cartouche(k,f,x,17.058,.222,.645);
    }
  }
}
