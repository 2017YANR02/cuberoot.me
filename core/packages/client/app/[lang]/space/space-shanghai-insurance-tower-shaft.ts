import type { Plan, Point } from './space-shanghai-block';
import { axis, bridgeBase, ends, grade, interval, office, pi, pitch, trussDepth, type Kit } from './space-shanghai-insurance-tower-kit';

// Four projecting stacks enclose a flat 14-bay centre. There are seven
// exposed transfer trusses, with three standard floors in each interval.
const shoulder = bridgeBase + 6 * interval + trussDepth;
const parapet = shoulder + 6 * pitch;
const radius = 12.51;
const sector = 1.324;
const facets = 22;
const jamb = 17.42;
const centralFace = 15.16;

function arc(side: number, i: number, r = radius): Point {
  const a = (2 * i / facets - 1) * sector;
  return [side*(axis + r*Math.cos(a)),side*r*Math.sin(a)];
}

// The office floor and its glazing use identical chords. At the four
// corners the plan returns into the piers instead of spanning their mouths.
export function officePlan(): Plan {
  const plan: Plan = [];
  for (const s of ends) {
    for (let i=0; i<=facets; i++) plan.push(arc(s,i));
    plan.push([s*jamb,s*16.92],[s*10.76,s*16.92],[s*10.76,s*centralFace],
      [-s*10.76,s*centralFace],[-s*10.76,s*16.92],[-s*jamb,s*16.92]);
  }
  return plan;
}

function shaftCorners(k: Kit, end: number, side: number) {
  const { box, m, glass } = k;
  const upper = shoulder - 1.1;
  const x = end * axis;
  // The paired bay projects through the coping twice, then narrows below
  // the cylindrical lantern. A standing seam runs full height down its axis.
  for (const [lo,hi,depth] of [[grade,24.6,17.52],[24.6,upper,16.94],[upper,parapet+.42,16.31]]) {
    const w = lo < 25 ? .85 : 1.1;
    box(m.stone,[w,hi-lo,depth-10.87],[end*(17.74-w/2),(lo+hi)/2,side*(depth+10.87)/2]);
    box(m.stone,[w+.39,hi-lo,depth-14.25],[end*(10.46+(w+.39)/2),(lo+hi)/2,side*(depth+14.25)/2]);
    box(m.rim,[.285,hi-lo,.39],[x,(lo+hi)/2,side*(depth+.21)]);
    box(m.steel,[.133,hi-lo,.152],[x,(lo+hi)/2,side*(depth+.425)]);
    for (const dx of [-2.16,2.16])
      box(m.shadow,[.143,hi-lo,.247],[x+dx,(lo+hi)/2,side*(depth-.019)]);
    box(m.stone,[7.66,.44,depth-10.95],[x,hi-.19,side*(depth+10.95)/2]);
    box(m.steel,[7.91,.115,depth-10.61],[x,hi+.071,side*(depth+10.61)/2]);
  }
  const baseBays = [grade,5.65,10.56,15.38,20.23,24.63,bridgeBase];
  for (let i=1; i<baseBays.length; i++) {
    const lo = baseBays[i-1], hi = baseBays[i], off = i===6 ? 16.81 : 17.4;
    glass(m.retail,[x-2.87*side,side*off],[x+2.87*side,side*off],lo,hi,6,i,2);
    box(m.stone,[5.9,.92,.59],[x,hi-.46,side*off]);
    box(m.steel,[5.84,.139,.213],[x,lo+1.55,side*(off+.06)]);
    for (const dx of [-1.51,1.51])
      box(m.rim,[.108,hi-lo,.179],[x+dx,(lo+hi)/2,side*(off+.11)]);
  }
}

function transfer(k: Kit, side: number, y: number) {
  const { box, m, bar } = k;
  const d = side*15.42;
  const z = side*15.14;
  // A recessed window behind the two diagonal ties leaves a real reveal,
  // especially on the underside when seen from the entrance steps.
  for (const h of [y+.484,y+trussDepth-.394]) {
    box(m.white,[21.22,.895,2.23],[0,h,z]);
    box(m.steel,[21.14,.108,.245],[0,h-.416,side*16.201]);
  }
  box(m.shadow,[20.98,.367,2.49],[0,y-.09,side*14.984]);
  for (const a of ends) {
    box(m.shadow,[.24,trussDepth-.27,1.842],[a*10.44,y+trussDepth/2,side*14.694]);
    box(m.white,[.862,trussDepth-1.44,1.648],[a*3.86,y+trussDepth/2,d]);
    bar(m.white,[a*4.15,y+.714,d],[a*10.63,y+trussDepth-.69,d],1.662,.873);
    bar(m.steel,[a*4.15,y+.458,d],[a*10.61,y+trussDepth-.952,d],1.47,.524);
    box(m.cool,[5.75,.058,.059],[a*7.48,y+.865,side*16.28]);
  }
}

function ribbons(k: Kit) {
  const { m, box, glass, ring, bar } = k;
  const courses: number[] = [];
  for (let j=0; j<7; j++) {
    const y=bridgeBase + j*interval;
    for (const side of ends) transfer(k,side,y);
    courses.push(y);
    for (let i=0; i<(j===6 ? 6 : 3); i++) courses.push(y+trussDepth+i*pitch);
  }
  courses.push(parapet);
  for (let j=0; j<courses.length-1; j++) {
    const y = courses[j], hi = courses[j+1];
    const transferFloor = hi-y > 4;
    const occupied = Math.abs(y-office)<.01;
    const pane = occupied ? m.clear : m.window;
    for (const side of ends) {
      const v = side*(transferFloor ? 13.987 : centralFace);
      glass(pane,[-10.735*side,v],[10.735*side,v],y,hi,14,j,side===1?0:24);
      // Each occupied bay keeps two physical sheets. The coated outer
      // pane is one-sided and the inner pane remains clear from the room.
      if (occupied) glass(m.pane,[-10.735*side,v+.058*side],[10.735*side,v+.058*side],y,hi,14,j);
      if (!transferFloor) {
        box(m.white,[21.2,1.55,.335],[0,y-.088,side*15.28]);
        box(m.steel,[21.16,.088,.238],[0,y+.651,side*15.338]);
        if (occupied) {
          for (let i=-6; i<=6; i++)
            box(m.steel,[.075,hi-y,.16],[i*1.52,(y+hi)/2,v]);
        }
      }
      for (const end of ends) {
        const x = end*axis, depth = y>=shoulder ? 16.17 : 16.814;
        glass(pane,[x-2.715*side,side*depth],[x+2.715*side,side*depth],y,hi,4,j,75+side*9+end*4);
        box(m.stone,[5.43,transferFloor?1.207:.817,.724],[x,y-.134,side*(depth+.047)]);
        box(m.rim,[5.65,.144,.998],[x,y+.213,side*(depth+.189)]);
        if (occupied) {
          glass(m.pane,[x-2.715*side,side*(depth+.062)],[x+2.715*side,side*(depth+.062)],y,hi,4,j);
          for (const dx of [-1.36,1.36])
            box(m.steel,[.078,hi-y,.189],[x+dx,(y+hi)/2,side*depth]);
        }
      }
    }
    for (const s of ends) {
      const c = s*axis, mid = s<0 ? pi : 0;
      const start = mid-sector, finish = mid+sector;
      for (let i=0; i<facets; i++) {
        glass(pane,arc(s,i+1),arc(s,i),y,hi,1,j,120+s*25+i);
        if (occupied) glass(m.pane,arc(s,i+1,radius+.055),arc(s,i,radius+.055),y,hi,1,j,i);
        if (occupied && i) {
          const [u,v] = arc(s,i);
          bar(m.steel,[u,y,v],[u,hi,v],.086,.14);
        }
      }
      const h = y<shoulder ? .731 : .543;
      ring(m.white,c,0,[[radius+.074,y-h-.14],[radius+.074,y+h]],facets,start,finish);
      const visor = transferFloor || y>=shoulder || (j%4===1 && j>1);
      if (visor) {
        // Paired ledges lower down, then six consecutive projecting brises-
        // soleil on each drum. The measured width includes the outer lip.
        const r = y>=shoulder ? 13.305 : 13.083;
        ring(m.stone,c,0,[[12.463,y-.158],[r,y-.158],[r,y+.211],[12.463,y+.211]],facets,start,finish);
        ring(m.rim,c,0,[[r+.018,y+.038],[r+.018,y+.224]],facets,start,finish);
      }
    }
  }
  for (const s of ends) {
    for (const side of ends) shaftCorners(k,s,side);
    // Two closely spaced stone reveals frame the narrow axial window.
    for (const side of ends) {
      box(m.stone,[.43,shoulder-26.7,1.02],[s*(axis+12.425),(shoulder+26.7)/2,side*1.93]);
      box(m.steel,[.116,shoulder-26.67,.097],[s*(axis+12.67),(shoulder+26.67)/2,side*1.441]);
    }
    box(m.rim,[21.49,.851,.532],[0,parapet-.313,s*15.22]);
  }
}

function crown(k: Kit, end: number) {
  const { m, box, bar, band, ring, column, glass } = k;
  const c = axis*end;
  const base = parapet+.2;
  const capY = 172.74;
  const n = 40, r = 11.12;
  const radial = (a: number, d: number): Point => [c+d*Math.cos(a),d*Math.sin(a)];
  // The round crown rises clear of the centre bay. Its steel wheel is
  // open to the sky between spokes, including where seen from below.
  column(m.vent,c,0,base-.08,base+.58,r-.17,r-.17,n);
  for (let i=0; i<n; i++) {
    const a = i*2*pi/n, b = (i+1)*2*pi/n;
    glass(m.cap,radial(b,r),radial(a,r),base+.09,capY,1,end<0?0:11,i,8);
    if (i%2===0) {
      const [x,z]=radial(a,r+.03);
      bar(m.steel,[x,base+.09,z],[x,capY,z],.074);
    }
  }
  for (let i=0; i<8; i++) {
    const y = base+.36 + (capY-base-.38)*i/8;
    ring(i%3===0?m.rim:m.steel,c,0,[[r+.071,y-.057],[r+.071,y+.057]],n);
  }
  for (const side of ends) {
    box(m.white,[3.6,capY-base,.944],[c,(base+capY)/2,side*10.779]);
    box(m.cap,[.832,capY-base,.168],[c,(base+capY)/2,side*11.301]);
    box(m.steel,[.18,capY-base,.192],[c,(base+capY)/2,side*11.441]);
  }
  column(m.rim,c,0,capY-.117,175.15,11.19,10.62,n);
  column(m.vent,c,0,175.11,175.45,9.62,9.62,n);
  band(m.cool,c,0,175.059,10.725,.12,.097,n);
  column(m.white,c,0,175.42,178.94,6.32,2.36,24);
  column(m.steel,c,0,178.88,184.61,2.21,1.713,24);
  for (let i=0; i<16; i++) {
    const a = i*2*pi/16;
    const [x,z]=radial(a,1.83), [u,v]=radial(a,9.634);
    bar(m.rim,[x,178.61,z],[u,181.049,v],.438,.566);
    if (i%2===0) {
      const [x0,z0]=radial(a,4.48);
      bar(m.steel,[x0,176.89,z0],[u,180.858,v],.165);
      bar(m.cool,[x,178.899,z],[u,181.339,v],.087,.058);
    }
  }
  band(m.steel,c,0,181.13,10.224,.863,1.027,n);
  band(m.rim,c,0,181.705,10.284,.854,.17,n);
  ring(m.cool,c,0,[[10.245,180.782],[10.245,180.948]],n);
  for (let i=0; i<3; i++) {
    const h=182.443+i*1.247, lip=2.424-.257*i;
    column(m.shadow,c,0,h-.429,h+.205,lip-.42,lip-.47,20);
    column(m.rim,c,0,h+.135,h+.433,lip,lip-.073,20);
  }
  column(m.white,c,0,185.215,186.17,1.22,.366);
  column(m.steel,c,0,186.11,189.31,.242,.185);
  column(m.rim,c,0,189.22,196+grade-.19,.147,.092,8);
  column(m.marker,c,0,196+grade-.227,196+grade,.135,.102,8);
}

function bridgeRoof(k: Kit) {
  const { m, box, bar, slab, band, column } = k;
  const deck = parapet+.25;
  slab(m.steel,officePlan(),parapet-.234,deck);
  box(m.vent,[6.13,3.16,18.42],[0,deck+1.529,0]);
  box(m.rim,[6.46,.217,18.77],[0,deck+3.154,0]);
  // The plant slot between the lanterns is recessed from the sign frames.
  const top=deck+3.263;
  for (const z of [-6.097,-2.037,2.037,6.097]) {
    column(m.shadow,0,z,top-.013,top+.093,1.673,1.68,20);
    band(m.steel,0,z,top+.119,1.723,.124,.249,20);
    column(m.rim,0,z,top+.072,top+.162,.329,.316);
    for (let i=0; i<10; i++) {
      const a=pi*i/5;
      const c=Math.cos(a), s=Math.sin(a);
      bar(m.vent,[.251*c,top+.119,z+.251*s],[1.613*c,top+.154,z+1.613*s],.431,.055);
    }
    for (let i=-5; i<=5; i++) {
      const u=i*.275, v=Math.sqrt(1.671**2-u*u);
      bar(m.steel,[u,top+.218,z-v],[u,top+.218,z+v],.046);
    }
  }
  for (const side of ends) {
    box(m.shadow,[13.4,4.32,1.35],[0,deck+2.14,side*12.33]);
    box(m.cap,[13.246,3.79,.187],[0,deck+2.294,side*13.104]);
    box(m.rim,[13.58,.223,1.673],[0,deck+4.358,side*12.404]);
    for (let i=-4; i<=4; i++) {
      const x=i*1.498;
      bar(m.steel,[x,deck+.13,side*11.717],[x,deck+4.197,side*11.717],.142);
      bar(m.steel,[x,deck+.09,side*9.357],[x,deck+3.853,side*11.778],.132);
      bar(m.steel,[x,deck+.42,side*13.217],[x,deck+4.231,side*13.217],.064);
    }
    for (const x of [-8.83,8.83]) {
      box(m.vent,[2.64,1.204,1.26],[x,deck+.58,side*13.713]);
      box(m.rim,[2.72,.127,1.31],[x,deck+1.219,side*13.713]);
    }
    box(m.stone,[20.863,.715,.32],[0,deck+.276,side*14.941]);
    box(m.cool,[20.836,.067,.092],[0,deck+.534,side*15.112]);
    bar(m.steel,[-10.5,deck+1.114,side*14.94],[10.5,deck+1.114,side*14.94],.059);
    for (let i=-6; i<=6; i++)
      bar(m.steel,[i*1.71,deck+.589,side*14.94],[i*1.71,deck+1.137,side*14.94],.052);
  }
}

export function insuranceShaft(k: Kit) {
  // Continuous central shafts between the service podium and roof plant.
  // The sample level has its own stepped core, lift halls and openings.
  for (const [lo,hi] of [[22.85,office-.11],[office+2.831,parapet-.153]])
    k.box(k.m.shadow,[31.08,hi-lo,9.043],[0,(lo+hi)/2,0]);
  ribbons(k);
  bridgeRoof(k);
  for (const s of ends) crown(k,s);
}

