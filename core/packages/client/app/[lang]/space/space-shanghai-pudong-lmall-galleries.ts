import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { ellipse, pi, signs, type Batch, type Frame, type Shop } from './space-shanghai-pudong-lmall-kit';
import { atrium, deck, north, south, stage } from './space-shanghai-pudong-lmall-levels';

// Sweep the built-up balcony edge rather than scaling a stack of tubes.
// Each section shares the actual cut line of its corresponding floor.
function trim(f: Frame, path: Plan, [x,z]: Point) {
  const axes = path.map(([u,v]) => Math.atan2(v-z,u-x));
  const node = (i: number,r: number,h: number): Vec3 =>
    f.p(path[i][0]+r*Math.cos(axes[i]),h,path[i][1]+r*Math.sin(axes[i]));
  function strip(b: Batch,r: number,h: number,R: number,H: number) {
    for (let i=0;i<path.length;i++) {
      const j=(i+1)%path.length;
      b.quad(node(i,r,h),node(j,r,h),node(j,R,H),node(i,R,H),i,0,i+1,1);
    }
  }
  return strip;
}

// Leaves emerge in alternating fans on both sides of the planter. The
// low terrace type also has stems trailing over the lip of the trough.
export function rosette(k: Shop,f: Frame,x: number,h: number,z: number,i: number,size: number) {
  const root=f.p(x,h,z);
  for (let n=0;n<7;n++) {
    const a=2.39996*(i+n),r=size*(.19+.066*n),dx=Math.cos(a),dz=Math.sin(a);
    const H=size*(.93-.128*n+.093*Math.sin(i*3.3));
    const tip=f.p(x+dx*r,h+H,z+dz*r);
    const e=size*(.058+.012*n);
    const edge=f.p(x+dx*r*.52-dz*e,h+H*.62+.11*size,z+dz*r*.52+dx*e);
    const other=f.p(x+dx*r*.52+dz*e,h+H*.62+.11*size,z+dz*r*.52-dx*e);
    const b=(i+n)%4?k.m.leaf:k.m.sage;
    b.triangle(root,edge,tip);
    b.triangle(root,tip,other);
  }
}

function gallery(k: Shop,n: number,department: boolean) {
  const {m}=k,f=k.frame(0,deck(n),0),ring=atrium(n,department);
  const centre=department?north:south;
  const edge=trim(f,ring,centre);
  edge(m.ceiling,2.22,-.39,.86,-.78);
  edge(m.lamp,.86,-.78,.56,-.78);
  edge(m.sky,.56,-.78,-.055,-.67);
  edge(department?m.oak:m.sky,-.055,-.67,-.105,-.18);
  edge(department?m.gold:m.ice,-.105,-.18,-.119,-.102);
  edge(m.sky,-.119,-.102,0,.032);
  edge(m.bright,0,.032,.017,.082);
  edge(m.clear,.017,.082,.017,1.143);
  edge(department?m.brass:m.bright,.017,1.143,.017,1.204);
  edge(department?m.brass:m.bright,.017,1.204,.079,1.204);
  if (!department) return;
  // Overlapping, planted, timber-fronted terraces in the northern void.
  edge(m.oak,-.085,-.534,-.926,-.115);
  edge(m.oak,-.926,-.115,-1.031,.326);
  edge(m.brass,-1.031,.326,-1.031,.411);
  edge(m.leaf,-1.031,.411,-.019,.411);
  edge(m.oak,-.019,.411,-.019,.061);
  for (let i=0;i<ring.length;i++) {
    const [x,z]=ring[i], [u,v]=ring[(i+1)%ring.length];
    const tx=(x-north[0])*.038,tz=(z-north[1])*.038;
    for (let b=0;b<2;b++) {
      const X=x+(u-x)*b*.5-tx, Z=z+(v-z)*b*.5-tz;
      const a=i*2+b+n*11;
      rosette(k,f,X,.376,Z,a,.617+.395*(.5+.5*Math.sin(a*4.19)));
    }
  }
}

function starCanopy(k: Shop) {
  const {m}=k, [sx,sz]=south;
  const f=k.frame(sx,stage-1.009,sz), {p}=f;
  const ring=ellipse(0,0,15.59,23.86,56);
  f.slab(m.blue,ring,0,.59);
  const edge=trim(f,ring,[0,0]);
  edge(m.ice,-.034,.008,-.163,-.112);
  edge(m.sky,-.163,-.112,.127,-.134);
  edge(m.sky,.127,-.134,.204,.61);
  const orbit=(t: number,r: number,h: number) => p(r*15.21*Math.cos(t),h,r*23.41*Math.sin(t));
  // Four thin pinwheel bands under the star field. Use planar inlays
  // instead of lights or image planes to preserve a low draw-call count.
  for (let n=0;n<4;n++) {
    for (let i=0;i<60;i++) {
      const q=(j: number,e: number) => orbit(n*pi/2+j*.114,.056+j*.01554+e,-.012);
      const d=.016+.009*Math.cos(i*.114+n);
      m.azure.quad(q(i,0),q(i,d),q(i+1,d),q(i+1,0));
    }
  }
  for (let i=0;i<460;i++) {
    const r=Math.sqrt((i+.32)/460),t=i*2.399963+.09*Math.sin(i*331);
    const x=15.27*r*Math.cos(t), z=23.41*r*Math.sin(t);
    const size=i%17===3?.152:.024+.042*(.5+.5*Math.sin(i*9.71));
    const b=i%9===2?m.gold:i%3?m.ice:m.lamp;
    const ray=(w: number,d: number,h: number) =>
      b.quad(p(x-w,h,z),p(x,h,z-d),p(x+w,h,z),p(x,h,z+d));
    ray(size*.76,size,-.031);
    if (i%17===3) {
      ray(size*1.99,size*.14,-.036);
      ray(size*.12,size*2.1,-.041);
    }
  }
  f.disk(m.lamp,0,-.057,0,.625,.102,24);
  f.disk(m.ice,0,-.041,0,.769,.064,24);
}

function plantedRooflight(k: Shop) {
  const {m}=k, [x,z]=north, f=k.frame(x,stage-.894,z);
  const ring=ellipse(0,0,16.85,18.53,44);
  const edge=trim(f,ring,[0,0]);
  // A softly illuminated ceiling above the department store, independent
  // of the clear, walkable rooflight above the southern shopping galleries.
  f.slab(m.sky,ring,0,.426);
  for (const t of [-1.3,-.74,-.25]) {
    edge(m.oak,t,-.395,t+.135,-.395);
    edge(m.oak,t,-.035,t,-.395);
    edge(m.gold,t+.135,-.395,t+.135,.015);
  }
}

export function galleries(k: Shop) {
  for (let n=2;n<=10;n++) {
    if (n!==5) gallery(k,n,false);
    if (n<=4) gallery(k,n,true);
  }
  starCanopy(k);
  plantedRooflight(k);
  const {m}=k, f=k.frame();
  const supports: Point[] = [
    [-20.6,-56.3],[-20.6,-33.08],[18.99,-56.3],[18.99,-33.08],
    [-17.02,6.52],[-17.02,31.71],[21.85,6.52],[21.85,31.71],
  ];
  for (const [x,z] of supports) {
    const end=(z<0?stage:deck(11))-.12;
    f.disk(m.sky,x,(deck(1)+end)/2,z,.625,end-deck(1),16);
    for (const n of z<0?[1,2,3,4]:[1,2,3,4,5,6,7,8,9,10]) {
      f.disk(m.bright,x,deck(n)+.147,z,.652,.29,14,.652,true);
    }
  }
  for (const [n,point] of [[1,north],[1,south],[5,south]] as const) {
    const ring=ellipse(...point,10.45,point===north?12.47:16.21,48);
    const edge=trim(k.frame(0,deck(n),0),ring,point);
    for (const d of signs) edge(m.brass,d*.148,.008,d*.148+.047,.008);
  }
}
