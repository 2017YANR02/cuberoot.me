import { front, length, localFace, planPoint, roundedPlan, sides, type Plan, type Point } from './space-shanghai-block';
import { base, office, pair, pi, pitch, xyz, type CdbKit, type Paint } from './space-shanghai-cdb-tower-kit';

// The published standard storey has two diagonal wings, a deep street bow,
// a smaller rear bay and two notches. It is not a cylinder in plan.
const drumTop = base + 34*pitch;
const intake = base + 16*pitch;
const wingTop = 168;
const crown = 176.5;

function bow(half: number, depth: number, count: number, side: number) {
  const radius = (half*half+depth*depth)/(2*depth);
  const start = Math.asin(half/radius);
  const arc: Plan = [];
  for (let i=0; i<=count; i++) {
    const a = start*(1-2*i/count);
    arc.push([side*radius*Math.sin(a), side*(12.3 + depth-radius + radius*Math.cos(a))]);
  }
  return arc;
}
const streetBow = bow(12.1,6.8,24,-1);
const rearBow = bow(7,5.1,14,1);
const right: Plan = [[12.1,-12.3],[14.18,-14.38],[26.5,-2.06],[24.44,0],[26.5,2.06],
  [14.18,14.38],[12.1,12.3],[7,12.3]];
const left: Plan = right.map<Point>(([x,z])=>[-x,z]).reverse();
const plate: Plan = [
  ...streetBow.slice(0,-1), ...right.slice(0,-1), ...rearBow.slice(0,-1), ...left.slice(0,-1),
];

// Split the vision layer at the accessible office floor instead of coating
// a continuous opaque tower with a second layer of transparent material.
function lightwell(k: CdbKit, a: Point, b: Point, lo: number, hi: number, mat: Paint, col: number, count: number) {
  const band = (low:number, high:number, glass:Paint) =>
    k.sheet(glass, a, b, low, high, col, 6+(low-base)/pitch, count, (high-low)/pitch);
  if (lo >= office+pitch || hi <= office) {
    band(lo,hi,mat);
    return;
  }
  if (lo < office) band(lo,office,mat);
  const start=Math.max(lo,office), end=Math.min(hi,office+pitch);
  band(start,end,k.m.clear);
  // The exterior film keeps the glazing blue from below. The paired
  // inner pane alone reflects the room when looking out from the lounge.
  k.pane(k.m.coating,front(a,b),0,start,.034,length(a,b),end-start,col,36,count);
  if (hi > office+pitch) band(office+pitch,hi,mat);
}

// Project the spandrel profiles along the folded glass. Wrapping each lip
// through the joint keeps the ledges continuous at a grazing angle.
function sweep(k: CdbKit, path: Plan, mat: Paint, y: number, height: number, depth: number, lips: boolean) {
  const outer = path.map<Point>((p,i) => {
    const a=path[Math.max(i-1,0)], b=path[Math.min(i+1,path.length-1)], w=length(a,b);
    return [p[0]+depth*(b[1]-a[1])/w, p[1]-depth*(b[0]-a[0])/w];
  });
  const mesh = k.batch(mat);
  const low=y-height/2, high=y+height/2;
  for (let i=1; i<outer.length; i++) {
    const a=outer[i-1], b=outer[i];
    k.sheet(mat,a,b,low,high);
    if (lips) {
      mesh.quad(xyz(a,high),xyz(path[i-1],high),xyz(path[i],high),xyz(b,high));
      mesh.quad(xyz(b,low),xyz(path[i],low),xyz(path[i-1],low),xyz(a,low));
    }
  }
}

function curvedCurtain(k: CdbKit, line: Plan, first: number) {
  const {m, batch, sheet} = k;
  for (let j=1; j<line.length; j++) {
    const a=line[j-1], b=line[j], col=first+j-1;
    lightwell(k,a,b,base,intake,m.curtain,col,1);
    sheet(m.grille,a,b,intake,intake+pitch);
    lightwell(k,a,b,intake+pitch,drumTop,m.curtain,col,1);
    const mullion = batch(m.dark);
    mullion.strut(xyz(a,base),xyz(a,drumTop),.066);
    if (j%3===1) batch(m.silver).strut(xyz(a,intake),xyz(a,intake+pitch),.17);
    // Real sill, transom and recessed daylight reveal on the visitor level.
    const f=front(a,b), w=length(a,b);
    k.bar(m.silver,f,0,office+.21,-.085,w-.011,.428,.22);
    k.bar(m.silver,f,0,office+3.59,-.09,w-.012,.83,.225);
    k.bar(m.dark,f,0,office+2.672,-.016,w-.012,.061,.12);
    k.bar(m.dark,f,w/2-.008,office+1.8,-.067,.064,3.37,.18);
  }
  // Photographs show a narrow joint between paired floors, double courses
  // at the waist and a dark mechanical slot across the entire bow.
  const bands = new Set([1,3,5,7,8,10,12,14,16,17,19,21,23,25,26,28,30,32,34]);
  for (let n=1; n<=34; n++) {
    const y=base+n*pitch;
    if (bands.has(n)) {
      sweep(k,line,m.silver,y,.798,.126,true);
      sweep(k,line,m.dark,y-.397,.071,.137,false);
    } else {
      sweep(k,line,m.dark,y,.107,.076,false);
    }
  }
  for (let j=1; j<=5; j++) sweep(k,line,m.dark,intake+j*.667,.109,.102,false);
  sweep(k,line,m.strip,drumTop+.084,.063,.144,false);
}

// Four stone screens flank the two rounded bays. Five vertical window
// slots continue behind the projecting double bands at three elevations.
function wing(k:CdbKit, a:Point, b:Point, seed:number) {
  const {m,bar,batch,pane} = k;
  const f=front(a,b), width=length(a,b);
  const parapet=154.5;
  const step=2.65, slit=1.018;
  for (let j=-2; j<=2; j++) {
    const x=j*step;
    lightwell(k,planPoint(f,x+slit/2),planPoint(f,x-slit/2),base,parapet,m.slot,seed+j,1);
    for (const side of pair) {
      const p=x+side*(slit/2-.043);
      bar(m.dark,f,p,(base+parapet)/2,.05,.1,parapet-base,.156,true,false);
      bar(m.bronze,f,p,(base+parapet)/2,.145,.047,parapet-base,.041,false,false);
    }
    for(let i=1;i<=31;i++) {
      const y=base+i*pitch;
      if (i===30||i===31) bar(m.dark,f,x,y,.031,slit+.01,.44,.22);
      else batch(m.dark).strut(f(x-slit/2,y,.019),f(x+slit/2,y,.019),.072,4,.102);
    }
  }
  for (let j=0; j<6; j++) {
    const l=j===0 ? -width/2 : (j-3)*step+slit/2;
    const r=j===5 ? width/2 : (j-2)*step-slit/2;
    const x=(l+r)/2, w=r-l;
    bar(m.granite,f,x,(base+parapet)/2,.09,w,parapet-base,.64);
    if (j===0 || j===5) {
      // The inner shaft steps back in three stages, distinct from the
      // uninterrupted narrow piers in the central part of the wing.
      const sign=j===0 ? -1 : 1;
      let start=base;
      for (const [end,cover] of [[58.5,w-.09],[110.5,w-.49],[142.5,w-1.06],[parapet,.75]]) {
        bar(m.ivory,f,sign*(width/2-cover/2),(start+end)/2,.512,cover,end-start-.014,.269,false);
        start=end;
      }
    } else {
      bar(m.ivory,f,x,(parapet+base)/2,.43,w-.17,parapet-base,.089,false,false);
    }
    for (let i=1; i<32; i++) {
      const t=base+i*pitch;
      const edge=(j===0||j===5) ? .66 : .48;
      const w0=edge>.6 ? (t<58.5?w-.09:t<110.5?w-.49:t<142.5?w-1.06:.75) : w-.17;
      pane(m.grey,f,edge>.6 ? Math.sign(x)*(width/2-w0/2) : x,t-.016,edge,w0-.05,.032);
    }
  }
  for (const y of [54.5,94.5,130.5]) {
    for (const s of pair) {
      bar(m.granite,f,0,y+s*1.83,.474,width-.05,.916,.404,false);
      bar(m.ivory,f,0,y+s*1.83+.34,.695,width-.12,.137,.059,false);
      for(let j=-2; j<=2; j++) {
        bar(m.dark,f,j*step,y+s*1.83,.69,.624,.851,.073,false);
      }
    }
  }
  for (let j=0; j<3; j++) {
    const y=parapet+4*j;
    pane(m.curtain,f,0,y,-.074,width,4,seed,38+j,12,1);
    bar(m.granite,f,0,y+.318,.12,width+.063,.94,.549);
    for (let n=1; n<12; n++) {
      const x=width*(n/12-.5);
      batch(m.silver).strut(f(x,y,-.02),f(x,y+4,-.02),.092);
    }
  }
  for (const sign of pair) bar(m.granite,f,sign*(width/2-.19),160.97,.06,.483,12.94,.47);
  bar(m.ivory,f,0,167.22,.013,width+.143,1.56,.632);
  bar(m.strip,f,0,166.516,.354,width-.05,.083,.063,false);
}

function crownPlant(k:CdbKit, x:number, z:number, angle:number) {
  const {m,bar,batch} = k;
  const f=localFace(x,z,angle);
  bar(m.dark,f,0,168.13,0,5.64,.28,3.16);
  bar(m.grille,f,0,168.86,0,5.32,1.29,2.87);
  bar(m.silver,f,0,169.545,0,5.4,.16,2.94);
  for (const s of pair) {
    const [u,,v]=f(1.29*s,0);
    k.drum(m.dark,u,169.63,v,.979,.055);
    k.drum(m.silver,u,169.68,v,.164,.094);
    for(let i=0; i<7; i++) {
      const t=i*pi/7;
      const a=.908*Math.cos(t), b=.908*Math.sin(t);
      batch(m.silver).strut([u-a,169.676,v-b],[u+a,169.676,v+b],.036);
    }
  }
}

function top(k:CdbKit) {
  const {m,batch,slab,sheet,bar} = k;
  // The plant level is enclosed by louvres and a recessed band of glazing.
  // The central drum continues above both lower flat wing parapets.
  const curve=roundedPlan(localFace(0,-.88,0),11.95,17.58,2.83,56);
  const edge=curve.map<Point>(([x,z])=>[x*1.017,z*1.011]);
  const short=curve.map<Point>(([x,z])=>[x*.976,z*.983]);
  slab(m.grey,curve,162.44,163.06);
  sides(curve,(a,b,i,w)=>{
    const f=front(a,b);
    sheet(m.curtain,a,b,163.06,170.13,i,42,1,2);
    batch(m.silver).strut(xyz(a,163.06),xyz(a,170.13),.089);
    if (i%5===2) bar(m.granite,f,w/2,166.59,.132,.603,7.21,.343);
  });
  slab(m.ivory,edge,170.11,171.47);
  slab(m.grey,curve,171.44,173.48);
  const cap=short.map<Point>(([x,z])=>[x*.958,z*.974]);
  // A recessed equipment court, inboard of the high curved lip.
  const rim=edge.map<Point>(([x,z])=>[x*1.005,z*1.004]);
  slab(m.ivory,edge,173.44,175.77,[short.slice().reverse()]);
  slab(m.silver,short,173.44,173.63);
  slab(m.granite,rim,175.74,crown,[cap.slice().reverse()]);
  batch(m.dark).chain(cap.map(p=>xyz(p,173.663)),.074,4,true);
  k.box(m.grey,0,174.494,-.92,7.72,1.751,11.29);
  k.box(m.granite,0,175.418,-.92,7.94,.129,11.55);
  k.box(m.silver,1.823,175.543,2.2,2.03,.157,1.392);
  for (const side of pair) {
    const f=localFace(side*3.86,-.92,-side*pi/2);
    bar(m.grille,f,0,174.487,.052,8.803,1.297,.138,false);
    bar(m.dark,f,0,173.687,4.39,19.18,.122,2.045);
    for(let i=-2;i<=2;i++) {
      const u=i*3.777;
      bar(m.grille,f,u,174.198,4.393,3.463,.94,1.971);
      bar(m.silver,f,u,174.736,4.393,3.547,.168,2.073);
      bar(m.grey,f,u,174.024,2.369,.94,.54,2.694);
    }
    for (const t of pair) {
      const z=-.92+8.775*t;
      k.box(m.silver,side*2.777,174.025,z,1.113,.71,6.453);
      k.box(m.silver,side*4.936,174.026,z+t*2.86,5.389,.719,.944);
      for (let i=0;i<=4;i++)
        k.box(m.grey,side*2.777,174.071,z+t*(1.933-i*1.08),1.19,.77,.089);
    }
  }
  for (const path of [curve,edge]) {
    const h=path===curve ? 171.67 : 174.13;
    batch(path===curve ? m.dark : m.silver).chain(path.map(p=>xyz(p,h)),.087,4,true);
  }
  sides(edge,(a,b,i,w)=>{
    if(i%4===0) {
      const f=front(a,b);
      bar(m.grille,f,0,174.2,.07,w*.5,.387,.158,false);
    }
  });
  for (const s of pair) {
    crownPlant(k,s*17.65,-1.98,s*pi/4);
    crownPlant(k,s*17.65,2.23,-s*pi/4);
    for (const t of pair) {
      const start: Point = [14.18*s,14.38*t], end:Point=[26.5*s,2.06*t];
      const f=s*t===1 ? front(end,start) : front(start,end);
      for (const u of [-8.38,8.38]) {
        const [x,,z]=f(u,0,-.27);
        k.drum(m.silver,x,168.18,z,.119,.39);
        k.drum(m.red,x,168.49,z,.113,.24);
      }
    }
  }
}

export function cdbShell(k:CdbKit) {
  const {m,slab} = k;
  curvedCurtain(k,streetBow,0);
  curvedCurtain(k,rearBow,52);
  for (const [side,chain] of [right,left].entries()) {
    for (let i=1; i<chain.length; i++) {
      const a=chain[i-1], b=chain[i], w=length(a,b), f=front(a,b);
      if (w>10) {
        wing(k,a,b,22+i*10+77*side);
      } else {
        const chamfer = Math.min(Math.abs(a[0]),Math.abs(b[0]))>23;
        const height = chamfer ? 166.51 : 162.5;
        const bays=Math.round(w/1.52);
        lightwell(k,a,b,base,height,chamfer?m.slot:m.curtain,i*3+side*46+59,bays);
        for(let n=1;n<bays;n++) {
          const u=w*(n/bays-.5);
          k.bar(m.silver,f,u,(base+height)/2,-.013,.073,height-base,.159);
        }
        k.bar(m.dark,f,0,office+2.667,-.021,w-.013,.069,.142);
        k.bar(m.dark,f,w/2-.016,(base+height)/2,.023,.132,height-base,.11);
        k.bar(m.silver,f,-w/2+.123,(base+height)/2,.041,.099,height-base,.128);
        for (let j=1;j<=34;j++) {
          const y=base+j*pitch;
          k.batch(m.silver).strut(f(-w/2,y,.04),f(w/2,y,.04),.127);
        }
        if(!chamfer) {
          k.bar(m.grille,f,0,165.09,-.31,w,5.18,.62);
          k.bar(m.ivory,f,0,167.81,-.155,w,.38,.832);
        } else k.bar(m.grey,f,0,167.25,0,w,1.5,.26);
      }
    }
  }
  // Separate slabs leave an actual room at 36F, including the two bays.
  slab(m.rug,plate,office-.36,office);
  slab(m.white,plate,office+3.152,office+3.55);
  slab(m.grey,plate,162.13,drumTop);
  for (const s of pair) {
    const wingCap:Plan=right.slice(0,-1).map(([x,z])=>[s*x,z]);
    slab(m.grey,wingCap,167.62,wingTop);
    k.sheet(m.grille,[12.1*s,12.3*s],[12.1*s,-12.3*s],162.5,167.62);
  }
  top(k);
}
