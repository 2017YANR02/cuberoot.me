import { CylinderGeometry } from 'three';
import { between, block, front, length, localFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-marina-kit';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Huishan East Marina. Retain the water, all eight existing vessels,
// the west court's low wing and the three gangways. No new hull or tower.
// https://www.openstreetmap.org/way/656626149
// https://www.archina.com/index.php?a=show&g=works&id=7750&m=index
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214189/439102
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214189/439103
// https://www.shhk.gov.cn/qyfwy/030002/030002002/030002002002/20231115/be8f2ccb-4937-4c13-b248-ca6911162914.html
// The shoreline and wing follow the existing aerial survey. Model warm white
// slab edges against dark glazing as seen from Binjiang Avenue. The recessed
// blue-white pontoon strip is based on the district's North Bund night photo.
// Light output, shades, handrail spacing and exact fixture sections estimated.
const origin: Point = [906,205];
const local = ([x,z]: Point): Point => [x-origin[0],z-origin[1]];
const at = (x:number,y:number,z:number): Vec3 => [x-origin[0],y,z-origin[1]];
const pair = [-1,1] as const;

function kit(lots: Lot, material: MaterialFactory) {
  const {g,finish,group} = block('Huishan East Marina inner basin',origin,lots,material);
  const paint = (name:string, color:number, metal:number, rough:number, illumination:number) =>
    new Members(g,finish(name,color,metal,rough,illumination));
  const m = {
    bronze: paint('Brushed champagne trim',0xb6a17e,.56,.343,.16),
    shadow: paint('Recessed channels',0x283436,.42,.37,.056),
    alloy: paint('Steel rail and shoes',0x91a1a7,.59,.34,.136),
    teak: paint('Oiled handrail',0x8c5d3d,.08,.573,.12),
    gold: paint('Gold reflector',0xeeb25e,.21,.41,1.03),
    light: paint('Warm linear diffusers',0xffda92,.096,.279,3.07),
    amber: paint('Lit blinds',0xe9b477,.174,.44,.63),
    pearl: paint('Cool curtains',0xc1d3d6,.146,.45,.484),
    blue: paint('Pontoon edge light',0x74baff,.105,.272,1.82),
    smoked: paint('Shadow glass',0x435b65,.439,.225,.118),
  };
  const end = () => {
    for (const batch of Object.values(m)) batch.flush();
    return group();
  };
  return {g,m,end};
}
type Finish = ReturnType<typeof kit>['m'];

// Only the exposed chain of riverWing, from the short east return around
// the bowed river front. The four slab and transom elevations, scaling
// origin and half-pitch mullion offsets match the existing model exactly.
const arc: Plan = [
  [853.05,160.49],[850.14,168.83],[834.6,168.27],[823.5,166.21],
  [813.45,165.89],[802.27,165.08],[796.32,163.8],[789.9,161.46],
  [783.3,158.13],[777.17,154.38],[771.64,149.86],[767.94,145.2],
];
const slabs = [4.94,9.16,13.38,17.82];
const transoms = [3.61,7.94,12.16,16.38];
const cadence = [0,2,2,0,0,1,1,1,0,0,0,3,0,1,0,0,2,0,0,0,1,3,1];
const edge = ([x,z]:Point, scale:number, y:number) => at(809+(x-809)*scale,y,144+(z-144)*scale);

function fascia(m: Finish, a: Point, b: Point, storey: number, first: boolean, last: boolean) {
  const level=slabs[storey];
  // Inset the rear folds into the original 1.007 spandrel. A projecting
  // diffuser and a warm underside stay clear of the 1.015 stone nosing.
  const section = (p:Point) => [
    edge(p,1.006,level-.484), edge(p,1.02,level-.484),
    edge(p,1.022,level-.387), edge(p,1.022,level+.036),
    edge(p,1.014,level+.084),
  ];
  const A=section(a), B=section(b);
  const faces=[m.bronze,m.gold,m.light,m.bronze];
  for (let i=0;i<faces.length;i++) faces[i].quad(A[i],A[i+1],B[i+1],B[i]);
  // Close the exposed extrusion ends, including the two short returns.
  for (let i=1;i<A.length-1;i++) {
    if (first) m.bronze.triangle(A[0],A[i+1],A[i]);
    if (last) m.bronze.triangle(B[0],B[i],B[i+1]);
  }
  if (storey===3) {
    const rim = (p:Point) => [edge(p,1.001,18.61),edge(p,1.007,18.66),
      edge(p,1.007,18.839),edge(p,1.001,18.864)];
    const near=rim(a), far=rim(b);
    for (const i of [0,1,2]) {
      const batch=i===1?m.gold:m.bronze;
      batch.quad(near[i],near[i+1],far[i+1],far[i]);
    }
    if (first) m.bronze.quad(near[0],near[3],near[2],near[1]);
    if (last) m.bronze.quad(far[0],far[1],far[2],far[3]);
  }
}

function windowBay(m:Finish,f:Face,lo:number,hi:number,level:number,key:number) {
  const base=level===0?.741:slabs[level-1]+.168;
  const transom=transoms[level], head=slabs[level]-.539;
  const mid=(lo+hi)/2, width=hi-lo;
  const pane=(batch: Members,l:number,r:number,y0:number,y1:number,d:number) =>
    batch.quad(f(l,y0,d),f(r,y0,d),f(r,y1,d),f(l,y1,d));
  // Group lit and dark windows into suites. Leave the original blue glass
  // exposed on the unoccupied bays. Keep the old vertical caps in front.
  const state=cadence[(key+level*7)%cadence.length];
  const lit=state>0;
  const curtain=state===2?m.pearl:state===3?m.amber:m.smoked;
  const ceiling=state===2?m.pearl:m.amber;
  const lower=base+.41+(key%4)*.067;
  const shade=transom-.143-((key*7+level*11)%5)*.157;
  // Glass and the recessed sill share side returns, preventing detached
  // lit rectangles on the oblique end facets.
  if (lit) {
    pane(curtain,lo,hi,lower,shade,.091);
    pane(ceiling,lo,hi,shade,transom-.055,.091);
    pane(ceiling,lo,hi,transom+.055,head,.091);
    for (const s of pair) {
      const u=mid+s*(width/2-.012);
      const p=s<0?-.014:.104, q=s<0?.104:-.014;
      m.shadow.quad(f(u,base,p),f(u,base,q),f(u,head,q),f(u,head,p));
    }
    if (state!==3) {
      const x=mid+(key%3-1)*.185;
      box(m.shadow,[.092,head-base,.128],[x,(base+head)/2,.058],f);
    }
    if ((key+level)%4===0) {
      box(m.gold,[width-.151,.074,.14],[mid,head-.108,.065],f);
      for (let i=0;i<3;i++) {
        const y=shade-.12-i*.127;
        box(m.bronze,[width-.043,.032,.139],[mid,y,.06],f);
      }
    }
  }
  // A narrow base rail and a sloping folded sunshade at each transom.
  box(m.shadow,[width,.103,.149],[mid,lower-.04,.063],f);
  const a=transom+.041, b=a-.108;
  m.bronze.quad(f(lo,a,-.013),f(lo,b,.334),f(hi,b,.334),f(hi,a,-.013));
  m.shadow.quad(f(lo,b-.028,.334),f(lo,a-.028,-.013),f(hi,a-.028,-.013),f(hi,b-.028,.334));
  for (const s of pair) {
    const u=mid+s*width/2, p=s<0?-.028:0, q=s<0?0:-.028;
    m.bronze.quad(f(u,a+p,-.013),f(u,b+p,.334),f(u,b+q,.334),f(u,a+q,-.013));
  }
  box(m.bronze,[width+.016,.066,.056],[mid,b,.321],f);
}

function riverLights(m:Finish) {
  let index=0;
  for (let i=1;i<arc.length;i++) {
    const a=arc[i-1], b=arc[i], f=front(local(a),local(b)), w=length(a,b);
    const n=Math.ceil(w/3.1), pitch=w/n;
    for (let level=0;level<4;level++) {
      fascia(m,a,b,level,i===1,i===arc.length-1);
      // Existing mullions bisect the source bays. Terminate the two
      // shorter end lights at the folded corner instead of crossing it.
      for (let j=0;j<=n;j++) {
        const centre=pitch*j-w/2;
        const l=Math.max(-w/2,centre-pitch/2)+.096;
        const r=Math.min(w/2,centre+pitch/2)-.096;
        windowBay(m,f,l,r,level,index+j);
      }
    }
    index+=n+1;
  }
}

// All plan coordinates below are from the east basin ring of way 656626149.
// The open lock mouth runs from (898.1,176.5) to (913.8,176.7). Stop on
// both sides. Keep full gangway widths clear on the south quay.
const west: Plan = [[913.8,116],[886.1,123.5],[890.2,143.5],[872,137.7],
  [867.4,150.5],[888.6,157.6],[888.1,160.9],[898.1,176.5]];
const south: Plan = [[913.8,176.7],[932.2,176.8],[944.1,173.3],[963.1,173.3],
  [1017.5,175.8],[1042.6,113]];
const pontoons = [
  {x:945,z:169.2,length:38,access:[930.2,958.3]},
  {x:988.7,z:169.6,length:41,access:[992.4]},
];
const landings=pontoons.flatMap(p=>p.access);

// Half-angle tangent on the water side. Cut the three lower profiles
// on the same bisector so the flat top faces never cross at a bend.
function mitre(run: Plan, i:number) {
  if (i===0 || i===run.length-1) return 0;
  const a=run[i-1], b=run[i], c=run[i+1];
  const u=b[0]-a[0], v=b[1]-a[1], x=c[0]-b[0], z=c[1]-b[1];
  return (v*x-u*z)/(length(a,b)*length(b,c)+u*x+v*z);
}

function handrail(m:Finish, a:Point, b:Point, start:number, end:number) {
  const w=length(a,b), f=front(local(a),local(b)), n=Math.ceil(w/2.83);
  // The original granite coping is 924 mm wide and tops out at .73 m.
  // Embed the stainless shoes into it and carry the light under a timber cap.
  for (let j=0;j<=n;j++) {
    const u=(w-.254)*(j/n-.5);
    box(m.shadow,[.198,.093,.23],[u,.758,0],f);
    box(m.alloy,[.082,1.031,.11],[u,1.275,0],f);
  }
  for (const h of [.968,1.241,1.513]) box(m.alloy,[w-.179,.037,.049],[0,h,.055],f);
  box(m.teak,[w,.105,.188],[0,1.822,0],f);
  box(m.gold,[w-.098,.07,.051],[0,1.739,.069],f);
  box(m.alloy,[w-.092,.095,.041],[0,1.733,-.062],f);
  // Fit a dark steel rub rail and recessed wash to the existing waterfront
  // face. The OSM water polygon winds clockwise, so positive depth is wet.
  const cut: Face = (u,y,d=0) => f(u+d*(u>0?-start:end),y,d);
  box(m.shadow,[w-.032,.311,.097],[0,.433,.401],cut);
  box(m.bronze,[w-.083,.071,.107],[0,.547,.457],cut);
  box(m.light,[w-.242,.094,.034],[0,.471,.461],cut);
}

function quay(m:Finish) {
  for (const run of [west,south]) {
    for (let i=1;i<run.length;i++) {
      const a=run[i-1], b=run[i], span=length(a,b);
      const ends=[.178/span];
      if (run===south && i<5) {
        for (const x of landings) {
          if (x<=a[0] || x>=b[0]) continue;
          ends.push((x-1.424-a[0])/(b[0]-a[0]),(x+1.424-a[0])/(b[0]-a[0]));
        }
      }
      // The last west-bank fender projects diagonally towards the lock.
      // Step it back far enough to clear even the outermost bronze lip.
      ends.push(1-(run===west && i===run.length-1 ? .87 : .178)/span);
      for (let j=1;j<ends.length;j+=2) {
        if ((ends[j]-ends[j-1])*span>.42)
          handrail(m,between(a,b,ends[j-1]),between(a,b,ends[j]),
            j===1 ? mitre(run,i-1) : 0, j===ends.length-1 ? mitre(run,i) : 0);
      }
    }
  }
}

function floats({g,m}: ReturnType<typeof kit>) {
  for (const {x,z,length:span,access} of pontoons) {
    const f=localFace(x-origin[0],z-origin[1],0);
    let left=-span/2+.087;
    for (const gap of [...access,x+span/2+1.31]) {
      const right=gap-x-1.397, width=right-left, mid=(right+left)/2;
      box(m.alloy,[width,.133,.117],[mid,.51,1.219],f);
      box(m.blue,[width-.068,.082,.043],[mid,.509,1.289],f);
      left=gap-x+1.397;
    }
    // Follow the individual timber finger lengths and guide piles from
    // huishanEast. Retain their existing light caps and mooring pads.
    for (let j=0;j<6;j++) {
      const u=(j-2.5)*(span-2)/5, reach=Math.min(12.6,9.2+j*.92);
      for (const side of pair) {
        box(m.shadow,[.069,.128,reach-.08],[u+side*.527,.516,-1.21-reach/2],f);
        box(m.blue,[.035,.075,reach-.143],[u+side*.571,.525,-1.21-reach/2],f);
      }
      box(m.shadow,[1.103,.171,.083],[u,.463,-1.21-reach],f);
      box(m.blue,[1.065,.079,.046],[u,.528,-1.264-reach],f);
      g.add(new CylinderGeometry(.266,.268,.057,10),m.shadow.material,f(u,.591,-.29));
      g.add(new CylinderGeometry(.207,.231,.232,10),m.alloy.material,f(u,.714,-.29));
      g.add(new CylinderGeometry(.182,.179,.131,10),m.bronze.material,f(u,1.87,-.29));
    }
  }
}

export const bankN05: ShanghaiSite = {
  key:'bankN05',
  ways:[],
  requires:[1322937147],
  build(lots,material) {
    const k=kit(lots,material);
    riverLights(k.m);
    quay(k.m);
    floats(k);
    return k.end();
  },
};
