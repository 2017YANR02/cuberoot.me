import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { planPoint, type Face, type Lot, type Plan } from './space-shanghai-block';
import { bankKit, hands, type Bank, type Opening } from './space-bund-communications-kit';
import { entrance } from './space-bund-communications-lobby';
import { bundFlag } from './space-bund-flag';

// No. 14, the former Bank of Communications, completed 1948. The survey edge
// is 23.1225 m across. Sills and setbacks are estimates from the Labour Daily
// photograph of 3 June 2024 and the restored facade shown by Shanghai Observer.
// The old banking hall has taller casements than the four rows of offices.
const levels = [[3.77,2.72],[9.02,1.73],[12.34,1.73],[15.65,1.73],[18.96,1.73]] as const;
const windows = [[1.18,1.455],[5.225,1.452],[7.14,1.45],[9.74,.826]] as const;
const parapet = 24.24;

export function communicationsBank(lots: Lot, material: MaterialFactory, font: Font) {
  const k = bankKit(lots,material,font);
  const { g,plan,m } = k;
  g.extrude({points:plan},-.65,.665,m.shadow);
  // The perimeter is already closed by the parapet returns. A second
  // vertical edge here would cut a dark stripe into the white render.
  const terrace = new THREE.ShapeGeometry(shanghaiShape({points:plan})).rotateX(-Math.PI/2);
  g.add(terrace,m.roof,[0,23.32,0]);
  courses(k);
  riverFront(k);
  otherWalls(k);
  crown(k);
  roof(k);
  entrance(k);
  return k.group();
}

// Return each course in one piece around the skew street corners and the
// light well. Adjacent straight strips would overlap on their horizontal tops.
function courses(k: Bank) {
  const {g,plan,side,street,m} = k;
  const normals = plan.map((p,i)=>{
    const q = plan[(i+1)%plan.length], w = side(i).width;
    return [(p[1]-q[1])/w,(q[0]-p[0])/w];
  });
  const rim = (offset: number): Plan => plan.map(([x,z],i)=>{
    const a = normals[(i+normals.length-1)%normals.length], b = normals[i];
    const t = offset/(1+a[0]*b[0]+a[1]*b[1]);
    return [x+t*(a[0]+b[0]),z+t*(a[1]+b[1])];
  });
  const strips = (out: number, low: boolean, setback: number): Plan[] => {
    const corners = rim(out), gap = low ? 3.58 : 3.11;
    const a = planPoint(street,gap,out), b = planPoint(street,-gap,out);
    if (!low) return [[a,...corners.slice(6),...corners.slice(0,6),b]];
    // Keep the low marble and sill clear of the adjoining party wall.
    const n = side(6), r = side(8);
    return [[a,corners[6],planPoint(n.face,n.width/2-setback,out)],
      [planPoint(r.face,-r.width/2+setback,out),...corners.slice(9),...corners.slice(0,6),b]];
  };
  for(const [y,h,out,d,mat] of [
    [-.23,1.255,.025,.284,m.marble],[.016,.132,.047,.074,m.steel],
    [2.275,.08,.134,.404,m.rebate],[2.351,.155,.098,.362,m.render],
    [2.474,.039,.136,.137,m.lime],[2.506,.068,.19,.308,m.lime],
    [2.572,.112,.132,.229,m.render],[2.672,.072,.228,.355,m.lime],
    [parapet-.046,.128,.078,.426,m.lime],
  ] as const) {
    const setback = .042-.142*out;
    const inner = strips(out-d,y<3,setback);
    strips(out,y<3,setback).forEach((outer,i) => {
      g.extrude({points:outer.concat(inner[i].reverse())},y,h,mat);
    });
  }
  g.extrude({points:rim(-.21),holes:[rim(-.412)]},23.306,.054,m.zinc);
  g.extrude({points:rim(-.281),holes:[rim(-.367)]},23.347,.021,m.shadow);
}

// The low black plinth turns both corners. On the Bund it is cut away
// beneath the projecting portal, leaving a clerestory on either side.
function plinth(k: Bank, f: Face, x: number, w: number, lights: number) {
  const {box,pane,m} = k;
  const bottom = lights ? 1.025 : 2.29;
  if (!lights) box(f,x,1.021,.023,w-.013,1.269,.284,m.marble);
  const count = Math.max(1,Math.round(w/1.18));
  for(let j=1;j<count;j++) {
    box(f,x+w*(j/count-.5),.15,.033,.009,bottom-.15,.014,m.zinc);
  }
  if (lights) {
    box(f,x,1.021,.042,w,.093,.264,m.steel);
    pane(f,x,1.07,-.12,w,1.251,m.panes[1]);
    for(let j=0;j<=lights;j++) {
      const u = x+w*(j/lights-.5);
      box(f,u,1.078,.022,j%3===0?.075:.043,1.217,.182,m.steel);
      if(j%3===0) box(f,u+.027,1.089,.03,.016,1.164,.027,m.zinc);
    }
    box(f,x,2.231,.032,w-.021,.069,.227,m.steel);
  }
}

function riverFront(k: Bank) {
  const { street:f,m,box,skin,sash,width,washer } = k;
  const apertures: Opening[] = [];
  for (const s of hands) {
    const w = width/2-3.58;
    plinth(k,f,s*(3.58+w/2),w,12);
    for(const [x,w] of windows) {
      for(const [y,h] of levels) {
        if (x<2 && y<8) continue;
        apertures.push({ x:s*x, y,w,h, cols:w<1?2:3 });
      }
    }
  }
  skin(f,width,2.268,parapet,apertures,m.infill,0,true);
  apertures.forEach((opening,i) => sash(f,opening,i*7+1,0,true));

  // The stepped relief is plain cement, with deep shadows at the returns.
  // Keep each lit upright continuous between its washer and the cornice.
  for(const s of hands) {
    for(const [x,w,end,z] of [[3.182,2.50,24.83,.089],[6.183,.365,24.73,.155],
      [8.606,1.365,24.88,.151],[10.925,1.374,24.86,.156]] as const) {
      // The innermost pier springs from the head of the marble portal.
      // Only its outer edge continues down past the transom.
      const start = x<4 ? 8.735 : 2.673;
      if (x<4) box(f,s*4.037,2.674,z,.79,start-2.674,.148,m.render);
      box(f,s*x,start,z,w,end-start,z+.038,m.render);
      for (const t of hands) {
        const u = s*x+t*(w/2-.041);
        const base = Math.abs(u)<3.65 ? start : 2.719;
        box(f,u,base,z+.046,.077,end-base-.058,.07,m.lime);
        box(f,u-t*.059,base+.037,z+.008,.012,end-base-.161,.016,m.rebate);
      }
      for (const y of [6.519,10.776,14.098,17.403,20.716,22.437]) {
        if(y>=start) box(f,s*x,y,z+.006,w-.196,.012,.013,m.rebate);
      }
    }
    box(f,s*3.005,8.71,.225,2.088,17.366,.195,m.render);
    box(f,s*2.69,8.775,.341,1.405,17.46,.125,m.render);
    for (const x of [2.022,2.137,3.373,3.975]) {
      const z = x<3.5?.401:.297;
      box(f,s*x,8.734,z,.068,17.328,.095,m.lime);
      box(f,s*(x+.047),8.745,z-.042,.032,17.228,.059,m.rebate);
    }
    for (const y of [10.776,14.098,17.403,20.716,22.437,24.371]) {
      box(f,s*2.727,y,.346,1.116,.011,.016,m.rebate);
      box(f,s*3.672,y,.231,.517,.011,.017,m.rebate);
    }
    for (const x of [5.215,7.15]) {
      box(f,s*x,20.659,.052,1.51,.133,.083,m.lime);
      box(f,s*x,20.781,.036,.067,3.447,.071,m.rebate);
      box(f,s*x,20.784,.064,.036,3.445,.045,m.lime);
    }
    for (const x of [4.158,6.188,8.596,10.83]) {
      washer(f,s*x,2.742,.427);
    }
    box(f,s*6.183,24.705,.166,.334,.156,.388,m.lime);
    box(f,s*6.183,24.847,.081,.213,.119,.234,m.zinc);
  }
  box(f,0,8.764,.227,.836,21.783,.293,m.render);
  for (const s of hands) box(f,s*.399,8.81,.283,.072,21.583,.104,m.lime);
}

// Six slender openings face the corner garden on Hankou Road. Farther
// west the lot widens, then turns along the street. Retain the short blank
// return, the service court and the much longer rear office frontage.
function otherWalls(k: Bank) {
  const { side,box,m,skin,sash,washer,plan } = k;
  for (let i=0;i<plan.length;i++) {
    if (i===5) continue;
    const {face:f,width:w} = side(i);
    const east = i===4 || i===6;
    const publicWall = i<=4 || i===6;
    const openings: Opening[] = [];
    const slots: Array<[number,number]> = [];
    if (i===4) {
      for(const d of [2.04,5.05,7.67,10.28,12.88,15.49]) slots.push([w/2-d,d===7.67?1.149:.929]);
    } else if (i===6) {
      // The 2007 view across the low neighbour shows five grouped windows
      // under a blind upper storey, then two narrow lights at the far end.
      slots.push([2.06-w/2,.88]);
      for(const d of [8.31,10.91,13.51,16.11,18.71]) slots.push([d-w/2,1.383]);
      slots.push([21.934-w/2,.918],[23.473-w/2,.917]);
    } else if (i===2) {
      slots.push([w/2-1.96,.897],[-w/2+1.71,1.81]);
    } else if (i===1) {
      for(let j=0;j<9;j++) slots.push([(j-4)*3.398,j===4||j===8?1.81:1.949]);
    } else if (![3,7,8].includes(i)) {
      const count = Math.floor(w/2.88);
      for(let j=0;j<count;j++) slots.push([w*((j+.5)/count-.5),w<7?.975:1.48]);
    }
    for(const [x,span] of slots) {
      for(const [y,h] of levels) {
        if(i===6 && y>18 && x<w/2-4) continue;
        const tall = y<7;
        const dy = tall && !publicWall ? .579 : 0;
        openings.push({x,y:y+dy,w:span,h:h-dy,cols:span<1.12?2:3});
      }
    }
    if(i===7) {
      // This short return shares an edge with way/178406075.
      box(f,0,-.231,-.005,w,2.52,.283,m.marble);
    } else {
      plinth(k,f,0,w,slots.length && w>6?Math.ceil(w/(publicWall?.83:1.36)):0);
    }
    skin(f,w,2.264,parapet,openings,publicWall?m.render:m.side,i===7?-.021:0);
    openings.forEach((op,j) => sash(f,op,29*i+7*j,0,i===4));

    if (east) {
      const s = i===4 ? 1 : -1;
      for (const [d,b] of [[.617,1.236],[3.315,1.292]]) {
        box(f,s*(w/2-d),2.688,.125,b,22.239,.154,m.render);
        for (const edge of hands) {
          box(f,s*(w/2-d+edge*(b/2-.062)),2.71,.174,.067,22.076,.066,m.lime);
        }
      }
      box(f,s*(w/2-2.06),20.684,.106,.998,4.21,.131,m.render);
      for (const d of [1.862,2.06,2.258]) {
        box(f,s*(w/2-d),20.725,.173,.056,4.224,.095,m.lime);
      }
      for(const d of (i===4 ? [3.917,6.36,8.96,11.58,14.18,16.89] : [4.93,6.983,20.094])) {
        box(f,s*(w/2-d),2.712,.079,.281,21.892,.15,m.render);
        box(f,s*(w/2-d),24.57,.11,.329,.153,.315,m.lime);
        washer(f,s*(w/2-d),2.74,.35);
      }
      if(i===6) {
        box(f,w/2-1.918,24.263,.094,3.821,.557,.461,m.render);
        box(f,w/2-1.917,24.789,.16,3.861,.11,.604,m.lime);
        for(const d of [20.677,22.716,24.388]) {
          box(f,d-w/2,2.695,.174,.176,22.019,.231,m.lime);
        }
        box(f,1.237,17.518,.059,13.459,.064,.198,m.lime);
      }
    } else if (i===3) {
      box(f,0,24.298,.103,w,1.449,.429,m.render);
      box(f,0,25.713,.142,w+.052,.093,.498,m.lime);
      for(const x of [-1.46,-.57,-.29,0,.29,.57,1.46]) {
        box(f,x,2.722,.148,.049,22.963,.229,m.lime);
      }
    } else if (i===1 || i===2) {
      for(const [x,span] of slots) {
        box(f,x,20.732,.064,span+.09,3.453,.13,m.render);
        box(f,x,20.741,.095,.078,3.412,.046,m.lime);
        box(f,x,20.723,.093,span+.147,.1,.099,m.lime);
      }
      if (i===1) {
        // The office wing has a stepped parapet above the planted terrace.
        for (let j=-3.5;j<=3.5;j++) {
          const x = j*3.398;
          box(f,x,20.632,.094,.545,4.378,.213,m.render);
          box(f,x,24.218,.074,.769,.673,.444,m.render);
          box(f,x,24.974,.132,.494,.116,.538,m.lime);
          for (const s of hands) box(f,x+s*.167,20.747,.13,.049,4.243,.054,m.lime);
        }
      } else {
        box(f,w/2-1.495,24.299,.075,2.99,.728,.463,m.render);
        box(f,w/2-.824,24.31,.094,1.648,1.426,.512,m.render);
        box(f,w/2-.829,25.709,.149,1.662,.095,.584,m.lime);
        for (const d of [3.467,4.414,4.682]) {
          box(f,w/2-d,2.712,.106,.104,22.074,.178,m.lime);
        }
      }
      for (const s of hands) {
        box(f,s*(w/2-.221),2.672,.109,.386,21.946,.34,m.render);
      }
    }
    if (w>8 && i!==3) {
      const x = i===4 ? -w/2+.411 : w/2-.573;
      for(const y of [2.87,6.602,9.83,13.105,16.524,19.9,23.345]) {
        box(f,x,y,.205,.126,.045,.244,m.zinc);
      }
      k.g.add(new THREE.CylinderGeometry(.054,.054,21.133,10),m.rebate,f(x,13.332,.149));
    }
  }
}

const cheek = (f: Face, s: number, x: number, z: number): Face =>
  (u,y,out=0) => f(s*(x+out),y,z-s*u);

// Three individual crowns. The side fins are folded over the actual corner,
// and the two ranks of narrow lights belong to the raised central shaft.
function crown(k: Bank) {
  const { street:f,box,m,skin,sash,section,g,washer,finish } = k;
  const topWindows: Opening[] = [];
  for (const s of hands) {
    const x = s*9.74;
    box(f,x,23.207,-.029,3.31,2.314,3.568,m.render);
    box(f,x,25.487,-.073,3.218,.294,3.387,m.lime);
    box(f,x,20.681,.06,.878,.129,.289,m.lime);
    for(const dx of [-.284,0,.284]) box(f,x+dx,20.794,.093,.074,4.142,.142,m.lime);
    for(const dx of [-.973,.973]) {
      box(f,x+dx,24.346,.154,.926,.96,.619,m.render);
      box(f,x+dx,25.277,.162,.714,.249,.677,m.lime);
    }
    box(f,x,24.55,.382,.228,2.293,3.97,m.render);
    box(f,x,24.526,.421,.135,2.354,.148,m.lime);
    box(f,x,26.816,.396,.257,.09,3.94,m.lime);
    washer(f,x,20.791,.237);

    for (const y of [23.834,26.458]) {
      topWindows.push({x:s*1.22,y,w:.531,h:2.026,cols:1});
    }
    const c = cheek(f,s,2.611,-3.457);
    const sideWindows: Opening[] = [];
    for (const y of [24.462,26.925]) {
      for (const d of [-1.285,0,1.285]) sideWindows.push({x:d,y,w:.712,h:1.865,cols:1});
    }
    skin(c,7.498,23.048,30.363,sideWindows,m.render);
    sideWindows.forEach((op,j)=>sash(c,op,7+j));
    box(c,0,30.306,.056,7.52,.15,.326,m.lime);
    for(const d of [-3.04,-2.056,2.066,3.062]) box(c,d,23.114,.096,.133,7.398,.145,m.lime);
    for (const [offset,h,z] of [[2.861,29.783,.178],[2.584,30.187,.206],[2.23,30.728,.248]]) {
      box(f,s*offset,23.079,z,.598,h-23.079,.572,m.render);
    }
  }
  skin(f,5.208,20.718,30.561,topWindows,m.render,.274);
  topWindows.forEach((op,j) => sash(f,op,j+1,.274,true));
  const rear: Face = (x,y,out=0) => f(-x,y,-7.228-out);
  const rearWindows = [-1.46,1.46].map(x => ({x,y:26.932,w:.85,h:1.838,cols:2}));
  skin(rear,5.172,23.045,30.367,rearWindows,m.side);
  rearWindows.forEach((op,j)=>sash(rear,op,j));
  box(f,0,30.046,.033,4.867,.112,7.061,m.roof);
  box(f,0,30.137,.089,3.91,.335,4.075,m.render);
  for (const s of hands) {
    for(const [y,h] of [[20.713,2.966],[28.521,2.717]]) {
      box(f,s*1.217,y,.337,.826,h,.128,m.render);
      for(const dx of [-.274,0,.274]) {
        box(f,s*1.217+dx,y+.017,.424,.124,h+.037,.127,m.lime);
      }
    }
    for (const dx of [.806,1.637,1.744]) box(f,s*dx,20.694,.413,.067,10.287,.172,m.lime);
    box(f,s*1.179,20.679,.368,1.533,.141,.304,m.lime);
    washer(f,s*1.178,20.792,.524,2);
  }
  box(f,0,20.629,.397,.806,10.788,.18,m.render);
  box(f,0,30.347,.332,1.238,1.771,2.77,m.render);
  // In profile the blade descends from the crest to the flagstaff.
  const spine = cheek(f,1,0,0);
  section(spine,[[0,30.386],[0,33.764],[.277,33.764],[3.147,31.328],[3.147,30.386]],
    .396,.792,m.render);
  section(f,[[-.425,31.592],[-.425,33.397],[-.192,33.879],[.192,33.879],
    [.425,33.397],[.425,31.592]],.394,.698,m.render);
  box(f,0,30.417,.439,.529,3.454,.232,m.lime);
  // Projecting, ringed half-rounds at the head of the central blade.
  for (const [base,n,r] of [[29.179,5,.255],[32.442,2,.212]] as const) {
    g.add(new THREE.CylinderGeometry(r*.93,r*.94,n*.332+.027,20),m.zinc,
      f(0,base+n*.166,.381));
    for(let j=0;j<n;j++) {
      const y = base+j*.332;
      g.add(new THREE.CylinderGeometry(r,r*.99,.247,20),m.lime,f(0,y+.165,.378));
      g.add(new THREE.CylinderGeometry(r*1.012,r,.034,20),m.rebate,f(0,y+.281,.379));
    }
    g.add(new THREE.CylinderGeometry(r*.94,r*.45,.123,20),m.rebate,f(0,base-.033,.38));
    g.add(new THREE.CylinderGeometry(r*.63,r*.9,.095,20),m.lime,f(0,base+n*.332+.008,.38));
  }
  bundFlag(g,finish,f(0,30.295,-3.52),6.113,2.88);
}

function roof(k: Bank) {
  const {g,street:f,box,side,m,skin,sash} = k;
  // The Hankou Road wing has a smaller rooftop office and a planted setback
  // visible in the aerial view from Pudong. Equipment footprints are estimates.
  const {face:west} = side(1);
  const bays: Opening[] = Array.from({length:7},(_,j) =>
    ({x:2.974*(j-3),y:24.008,w:1.928,h:1.566,cols:3}));
  skin(west,22.348,23.264,26.477,bays,m.render,-1.23);
  bays.forEach((op,i)=>sash(west,op,i*3,-1.23));
  box(west,0,23.302,-1.537,22.30,3.155,9.752,m.side);
  box(west,0,26.436,-1.147,22.49,.161,10.225,m.lime);
  box(west,0,26.591,-1.486,21.93,.056,9.611,m.roof);
  for (const s of hands) {
    const x = 5.435*s;
    box(west,x,26.638,-1.755,10.58,.116,9.026,m.render);
    k.section(west,[[x-5.208,26.747],[x-5.208,26.776],[x,26.936],
      [x+5.208,26.776],[x+5.208,26.747]],-1.84,8.856,m.opal);
    for (let i=-5;i<=5;i++) {
      box(west,x+i*.878,26.931-Math.abs(i)*.027,-1.822,.024,.016,8.893,m.rebate);
    }
    const end = cheek(west,s,11.154,-6.252);
    box(end,0,23.304,.03,10.072,3.165,.16,m.side);
    for (const u of [-3.43,3.43]) {
      box(end,u,24.286,.061,1.344,.862,.094,m.rebate);
      box(end,u,24.351,.077,1.261,.741,.044,m.shadow);
      for (let j=0;j<7;j++) box(end,u,24.41+j*.097,.126,1.293,.049,.065,m.zinc);
    }
    for(const u of [-4.737,4.737]) {
      box(end,u,23.316,.108,.17,3.121,.153,m.render);
      box(end,u,23.323,.146,.066,3.125,.107,m.zinc);
    }
  }
  for (let j=-3.5;j<=3.5;j++) box(west,j*2.974,23.39,-1.091,.254,3.476,.687,m.lime);
  for (let j=0;j<12;j++) {
    const x = j*1.69-9.186, h = .424+.113*Math.cos(j*2.9);
    box(west,x,23.296,-.317,1.657,.346,.595,m.rebate);
    box(west,x,23.606,-.286,1.679,.061,.654,m.render);
    const shrub = new THREE.IcosahedronGeometry(1,1);
    shrub.scale(.937,h+.166,.397).rotateZ(.14*Math.sin(j*2.25));
    g.add(shrub,m.green,west(x,23.649+h*.72,-.663));
    if(j%4!==3) {
      const sprig = new THREE.IcosahedronGeometry(1,1).scale(.435,.318,.343);
      g.add(sprig,m.green,west(x+.356*Math.cos(j*1.26),24.033+h,-.563));
    }
  }

  // The two flat roof areas have separate plant. Leave the light well open.
  function unit(face: Face, x: number,z: number,w: number,d: number,h: number) {
    box(face,x,23.311,z,w,.173,d,m.rebate);
    box(face,x,23.47,z-.1,w-.184,h,d-.199,m.zinc);
    box(face,x,23.474+h,z-.058,w-.097,.082,d-.117,m.side);
    for(let i=0;i<7;i++) box(face,x,23.586+i*(h-.209)/6,z-.044,w-.381,.038,.092,m.steel);
    const r = Math.min((w-.42)*.432,(d-.377)*.391);
    g.add(new THREE.CylinderGeometry(r,r,.09,18),m.shadow,face(x,23.585+h,z-d/2));
    for(let j=-5;j<=5;j++) {
      const v = j*r*.175;
      box(face,x+v,23.622+h,z-d/2+Math.sqrt(r*r-v*v),.022,.022,2*Math.sqrt(r*r-v*v),m.zinc);
    }
  }
  unit(f,-6.728,-11.475,2.759,2.264,1.127);
  unit(f,-3.317,-11.475,2.923,2.265,1.129);
  unit(west,13.352,-4.39,2.153,2.672,.984);
  unit(west,13.352,-7.431,2.155,2.524,.981);
  box(f,-5.221,23.35,-13.88,6.737,.437,.664,m.zinc);
  box(f,-1.983,23.356,-10.471,.532,.418,3.805,m.zinc);
  for(const x of [-7.872,-6.911,-5.95,-4.989,-4.028,-3.067,-2.106]) {
    box(f,x,23.345,-13.851,.044,.458,.714,m.rebate);
  }

  const back: Face = (u,y,d=0) => f(-u,y,-7.228-d);
  box(back,0,23.323,.111,1.344,2.258,.173,m.rebate);
  box(back,0,23.382,.136,1.146,2.081,.064,m.zinc);
  box(back,0,23.331,.529,1.406,.094,.582,m.side);
  box(back,0,25.589,.394,1.575,.089,.427,m.render);
  box(back,-.432,24.268,.206,.125,.039,.094,m.steel);
  for(let j=0;j<6;j++) box(back,0,23.624+j*.062,.159,.831,.027,.044,m.steel);

  // Roof access rungs on the north cheek of the raised shaft.
  const c = cheek(f,1,2.611,-6.098);
  for (const s of hands) {
    g.add(new THREE.CylinderGeometry(.029,.029,8.236,8),m.zinc,c(s*.278,27.422,.213));
  }
  for(let j=0;j<25;j++) g.beam(c(-.276,23.641+j*.315,.215),c(.276,23.641+j*.315,.215),.039,m.zinc,.039,true);
  for(const y of [24.035,26.751,29.886]) {
    for(const s of hands) box(c,s*.278,y,.226,.06,.051,.282,m.zinc);
  }
}
