import { CylinderGeometry } from 'three';
import type { Vec3 } from './space-state';
import { between, length, localFace, roundedPlan, type Plan, type Point } from './space-shanghai-block';
import { tree } from './space-shanghai-planting';
import { at, box, deck, outlet, quay, xy, type Basin } from './space-shanghai-bund-marina-kit';
import { lifeRing } from './space-shanghai-bund-marina-piers';
import { bench, trackHalf, trackOffset } from './space-shanghai-bund-marina-quays';

const walk=.645;
const lawn=quay+.034;

function bed({m,g}:Basin,x:number,z:number,w:number,d:number,kind:'hedge'|'bloom'|'grass',h:number,y=quay) {
  const radius=Math.min(.51,Math.min(w,d)*.294);
  // A constant-radius kerb keeps the two long edges straight regardless
  // of the aspect ratio of the planting island.
  const plan=(inset:number):Plan=>Array.from({length:12},(_,i):Point=>{
    const j=Math.floor(i/3), a=(j+(i%3)*.5)*Math.PI*.5;
    return [x+(j===0||j===3?1:-1)*(w*.5-radius)+(radius-inset)*Math.cos(a),
      z+(j<2?1:-1)*(d*.5-radius)+(radius-inset)*Math.sin(a)];
  });
  g.extrude({points:plan(0)},y-.069,.237,m.stone.material);
  g.extrude({points:plan(.132)},y+.142,h,m[kind].material);
  if(kind==='grass')return;
  // Broken silhouettes above the clipped hedge, sharing the city's
  // packed branch atlas and the same material batch as the tree canopy.
  const long=w>d, length=Math.max(w,d)-.806, span=Math.min(w,d)-.721;
  const count=Math.ceil(length/(kind==='bloom'?.689:.452));
  for(let j=0;j<count;j++) {
    const u=length*((j+.5)/count-.5), v=span*.491*Math.sin(2.71*j+x);
    const f=localFace(x+(long?u:v),z+(long?v:u),2.412*j+z);
    const base=y+h+.023, top=base+.211+.119*Math.abs(Math.sin(j+x));
    m.leaves.quad(f(-.092,base),f(-.137,top,.102),f(.137,top,.102),f(.092,base),.002,.995,.445,.005);
  }
}

function planting(site:Basin) {
  const {m,g}=site;
  // The two grass courts follow the planting islands at OSM 870436404
  // and 870436405. Both original flat lawns stay below these raised beds.
  const plant=(x:number,z:number,h:number,r:number,y=lawn)=>{
    tree(g,[x,y,z],h,r,m.bark.material,m.leaves.material);
    const base=localFace(x,z,0);
    for(let j=0;j<3;j++) {
      const a=j*2.094;
      m.bark.strut(base(.732*Math.cos(a),y,.732*Math.sin(a)),base(.065*Math.cos(a),y+h*.283,.065*Math.sin(a)),.057);
    }
  };
  const west:Plan=[[-62.192,-21.965],[-54.925,-22.39],[-53.596,-17.176],[-24.735,-21.394],
    [-18.72,-17.574],[-19.78,-11.73],[-24.826,-10.774],[-25.741,-6.341],[-52.891,-6.173],[-62.029,-12.824]];
  g.extrude({points:west},quay-.041,.075,m.grass.material);
  for(const [x,z,h,r] of [[-57.6,-16.1,7.3,2.91],[-47.63,-11.82,6.54,2.47],
    [-39.17,-13.798,8.261,3.368],[-30.17,-11.67,5.83,2.46],[-24.35,-16.29,6.36,2.59]])plant(x,z,h,r);
  for(const j of [0,1,2]) {
    bed(site,-46.71+8.66*j,-7.526,8.411,1.677,j===1?'bloom':'hedge',.419);
    bench(site,xy,-46.71+8.66*j,-5.851,quay);
  }
  bed(site,-56.091,-18.964,9.18,1.821,'hedge',.38);
  bed(site,-27.291,-18.478,7.37,1.57,'bloom',.316);
  // A low continuous planting buffer is broken between the access points.
  for(let i=0;i<7;i++) {
    const x=39.6+i*13.984, z=trackOffset(x)-4.405;
    bed(site,x,z,12.192,1.632,i===3||i===6?'bloom':'hedge',.294);
    plant(x-3.627,z,3.784+.281*(i%3),1.345,quay+.381);
  }
  // Preserve a clear approach opposite the pavilion entrance.
  bed(site,19.312,7.639,7.26,7.236,'grass',.144);
  bed(site,34.131,7.936,10.719,7.367,'grass',.144);
  for(const [x,z,a,b] of [[18.381,7.218,1.31,1.912],[32.071,9.066,1.821,.984],[36.699,7.285,1.062,1.912]]) {
    const pad=roundedPlan(localFace(x,z,x*.47),a,b,2.433,16);
    g.extrude({points:pad},quay+.247,.384,m.porcelain.material);
  }
  for(const [x,w,off,b] of [[54.832,23.65,-2.404,18.71],[81.059,24.59,1.178,23.35],
    [106.632,22.075,-1.758,16.604],[125.02,10.159,-1.995,19.422]]) {
    const z=17.619;
    box(m.grass,[w,.115,27.301],[x,lawn-.0575,z]);
    for(const side of [-1,1]) {
      bed(site,x,side<0?5.639:29.481,w-.297,side<0?2.17:2.684,side>0&&x<70?'bloom':'hedge',side>0?.421:.328);
    }
    if(w>15) {
      for(let j=0;j<19;j++) {
        box(m.stone,[1.186,.065,.741],[x+4.822,lawn+.016,9.194+j*.961]);
      }
      bench(site,xy,x-4.19,32.03,quay);
      plant(x-5.391,8.537,5.64+.62*Math.sin(x),2.041);
      plant(x-1.767,26.515,6.98+.917*Math.cos(x),2.472);
    }
    // Recessed ventilation grilles and four-sided rooflights above the
    // underground concourse. The bright metal ridges catch the afternoon sun.
    const a=x+off;
    box(m.zinc,[3.279,.416,3.276],[a,lawn+.207,b]);
    const top:Vec3=[a,lawn+1.125,b];
    const points:Vec3[]=[[-1.619,-1.619],[-1.619,1.619],[1.619,1.619],[1.619,-1.619]]
      .map(([u,v])=>[a+u,lawn+.413,b+v]);
    for(let j=0;j<4;j++) {
      m.steel.triangle(points[j],points[(j+1)%4],top);
      m.zinc.strut(points[j],top,.064);
    }
    if(w>15) {
      box(m.kerb,[2.112,.691,1.843],[x-6.516,lawn+.333,20.677]);
      for(let j=0;j<10;j++)box(m.frame,[1.945,.053,.094],[x-6.516,lawn+.692,19.917+j*.163]);
      bed(site,x-7.461,13.114,6.283,3.371,x<60?'bloom':'hedge',.439);
      for(const [u,v,s] of [[.85,13.91,1.33],[1.41,19.12,1.07],[-6.68,24.093,1.34]]) {
        box(m.stone,[s,.165,s],[x+u,lawn+.08,v]);
      }
    }
  }
  // The small dark portal in the first lawn is separate from the
  // silver pyramidal rooflights. Keep the glazing behind its steel frame.
  box(m.frame,[3.232,.18,3.536],[55.913,lawn+.079,23.626]);
  for(const sign of [-1,1]) {
    const a=55.913+1.445*sign;
    const f:Vec3=[a,lawn+.132,22.069], cap:Vec3=[a,lawn+3.292,22.069];
    const back:Vec3=[a,lawn+.132,25.217], top:Vec3=[a,lawn+3.008,25.217];
    m.visor.quad(f,cap,top,back);
    m.steel.chain([f,cap,top,back],.118);
    m.steel.strut([a,lawn+.153,23.632],[a,lawn+3.165,23.632],.071);
  }
  for(const z of [22.069,25.217]) {
    const y=lawn+(z<23?3.292:3.008);
    m.frame.strut([54.472,y,z],[57.354,y,z],.149,4,.258);
    m.glass.quad([54.506,lawn+.132,z],[54.506,y,z],[57.324,y,z],[57.324,lawn+.132,z]);
    m.steel.strut([55.914,lawn+.079,z],[55.914,y,z],.063);
  }
  m.visor.quad([54.472,lawn+3.292,22.069],[54.472,lawn+3.008,25.217],
    [57.354,lawn+3.008,25.217],[57.354,lawn+3.292,22.069]);
  for(const [x,z,h,r] of [[-46.87,8.849,6.431,2.88],[-36.11,24.2,6.12,2.46],
    [-43.805,28.43,7.881,3.18],[128.921,12.356,6.344,2.261],[126.06,24.63,6.125,2.229]]) plant(x,z,h,r);
  bed(site,-35.156,8.311,18.521,2.161,'hedge',.583);
  bed(site,-42.17,26.77,2.298,11.294,'bloom',.314);
  bed(site,-29.76,29.207,14.638,3.83,'hedge',.436);
}

function esplanade(site:Basin) {
  const {g,m}=site;
  // A lower granite walk follows the river polyline. Endpoints at the
  // mouth are precisely those of way/71118583, shared with the lock walls.
  const west:Plan=[[-52.5,46.243],[-46.7453,45.9635],[-17.2402,46.2074],outlet[0],[-14.894,39.464]];
  const east:Plan=[[14.894,39.464],outlet[1],[18.304,46.3121],[73.9103,46.683],[131.7,50.061]];
  for(const path of [west,east]) {
    const l=path[0][0],r=path[path.length-1][0];
    g.extrude({points:[...path,[r,34.169],[l,34.169]]},-.379,walk+.379,m.stone.material);
    for(let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i];
      if(i===1&&path===east || i===path.length-1&&path===west)continue;
      const n=Math.ceil(length(a,b)/2.731);
      for(const y of [.245,.515,.795,1.078]) {
        m.steel.strut(at(a,walk+y),at(b,walk+y),y>1?.081:.035);
      }
      for(let j=0;j<n;j++) {
        const [x,z]=between(a,b,j/n);
        m.zinc.chain([[x,walk,z-.189],[x,walk+.448,z-.044],[x,walk+.871,z],[x,walk+1.102,z]],.117,4,false,.083);
        if(j%5===1) {
          box(m.rubber,[1.133,.414,.299],[x,walk-.266,z]);
          m.zinc.strut([x,walk+.189,z-.314],[x,walk+4.31,z-.314],.123);
          g.add(new CylinderGeometry(.394,.261,.133,9),m.light.material,[x,walk+4.267,z-.314]);
          g.add(new CylinderGeometry(.446,.422,.05,9),m.zinc.material,[x,walk+4.342,z-.314]);
        } else if(j%9===4) {
          bench(site,xy,x,z-1.367,walk);
          lifeRing(site,xy,x,walk+.635,z-.188,z);
        }
      }
    }
  }
  // Widened staircases are on dry land, beyond the chamber. Five tread
  // edges allow the lower promenade to join the raised gardens and terrace.
  const steps=(a:number,b:number,z:number)=>{
    for(let j=0;j<4;j++) {
      const y=quay-(j+1)*(quay-walk)/5;
      box(m.kerb,[b-a,y+.34,.46],[(a+b)*.5,(y-.34)*.5,z+.228+j*.457]);
      m.steel.strut([a,y+.004,z+.402+j*.457],[b,y+.004,z+.402+j*.457],.042,4,.015);
    }
  };
  steps(-52.5,-14.911,34.169);
  steps(40.494,131.7,34.169);
  steps(14.918,40.471,37.156);
  for(const [x,z] of [[-44.719,43.36],[-31.539,43.36],[-18.36,43.36],[20.916,43.21],[34.095,43.21],
    [47.274,43.21],[60.453,43.21],[73.632,43.21],[86.811,43.21],[99.99,43.21],[113.169,43.21],[126.348,43.21]]) {
    const stop=x<40.48&&x>0?39.02:36.023;
    m.kerb.strut([x,walk+.006,stop],[x+2.48,walk+.006,z],.343,4,.008);
  }
}

function grounds({m,g}:Basin) {
  const start=(x:number)=>trackOffset(x)+trackHalf;
  const side=(x:number):Vec3[]=>[[x,quay-.008,start(x)],[x,quay-.008,34.169]];
  // Along increasing v the observer's left is the eastern edge.
  const west:Plan=[[-52.5,start(-52.5)],[-17.34,start(-17.34)],[-14.907,trackHalf],
    [-14.907,34.169],[-52.5,34.169]];
  g.extrude({points:west},-.355,quay+.347,m.stone.material);
  deck(m.stone,side(131.7),side(40.476),1.587);
  const paving:Plan=[[14.906,trackHalf],[23.53,trackHalf],[40.471,start(40.471)],[40.471,13.74],[14.906,13.74]];
  g.extrude({points:paving},-.336,quay+.323,m.paving.material);
  const lawnWest:Plan=[[-52.394,3.841],[-24.322,3.841],[-24.483,10.515],[-39.765,11.293],
    [-38.094,21.531],[-23.457,21.531],[-23.457,32.842],[-52.394,32.842]];
  g.extrude({points:lawnWest},quay-.074,.108,m.grass.material);
  // Open paved lifting zone on the west side, with a freestanding display
  // facing the river. No temporary event advertising is part of the model.
  box(m.frame,[8.731,4.247,.311],[-28.632,quay+2.691,11.863]);
  box(m.visor,[8.487,4.055,.092],[-28.632,quay+2.702,12.041]);
  for(const x of [-31.735,-25.514])box(m.steel,[.278,.715,.278],[x,quay+.349,11.863]);
  box(m.kerb,[9.039,.216,.766],[-28.632,quay+.1,11.863]);
}

export function garden(site:Basin) {
  grounds(site);
  planting(site);
  esplanade(site);
}
