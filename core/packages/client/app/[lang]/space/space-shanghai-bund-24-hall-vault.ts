import { BufferGeometry, CircleGeometry, Float32BufferAttribute } from 'three';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { axis, counters, entry, middle, pi, piers, pitch, rear, seq, side, sides, wallTop,
  type Hall, type Mat } from './space-shanghai-bund-24-hall-kit';

const radius = 3.25;
const spring = 7.676;
const rise = 1.865;
const span = 1.5*pitch-.44;
const ends = [middle-span,middle+span];
const ribs = 16;

// The two radiused ends close a long barrel light. Its upper shelter is
// the existing building's rooflight, 11.772 to 40.002 m behind the gate.
function oval(r:number):Plan {
  const out:Plan = [];
  for (const s of sides) for (const i of seq(ribs+1)) {
    const t=pi*i/ribs;
    out.push([s*r*Math.cos(t),middle+s*(span+r*Math.sin(t))]);
  }
  return out;
}

function lightWell(k:Hall) {
  const {m,slab,surfaceStrip,pointGeo,beam,box}=k;
  slab([[-side,entry],[side,entry],[side,rear],[-side,rear]],wallTop,.19,m.alabaster,[oval(radius)]);
  for (const [r,w,y,h,mat] of [
    [3.695,.264,7.405,.092,m.shadow], [3.537,.075,7.352,.104,m.brass],
    [3.47,.213,7.37,.142,m.alabaster], [3.293,.09,7.416,.295,m.brass],
    [3.218,.062,7.575,.152,m.bronze],
  ] as const) slab(oval(r),y,h,mat,[oval(r-w)]);

  const start = Math.asin(.353/radius);
  const steps = [0,...seq(7).map(i=>start+(pi/2-start)*i/6)];
  const angles = [...steps.slice(1).reverse().map(t=>-t),...steps];
  const arch = (d:number,offset:number):Vec3[] => angles.map(t=>
    [radius*Math.sin(t),spring+rise*Math.cos(t)+offset,d]);
  const pace = span*2/22;
  for (let j=0;j<=22;j++) {
    const d = ends[0]+j*pace;
    if (j) surfaceStrip(arch(d,0),arch(d-pace,0),m.opal);
    const row=arch(d,-.029);
    for (let i=1;i<row.length;i++) beam(row[i-1],row[i],j%5===1?.052:.037,m.brass,.056);
    if (!j) continue;
    for (const dx of [-.75,-.5,-.25]) k.plane(0,spring+rise-.089,d+dx*pace,.723,.021,m.brass,false);
  }
  for (const x of [-.36,-.248,-.08,.08,.248,.36]) box(x,spring+rise-.061,middle,.034,.071,2*span,m.brass);
  for (const s of sides) {
    const pod = middle+s*span;
    const ring = (a:number,drop=0) => seq(ribs+1).map((i):Vec3=>{
      const t=pi*i/ribs;
      return [s*radius*Math.sin(a)*Math.cos(t), spring+rise*Math.cos(a)-drop,
        pod+s*radius*Math.sin(a)*Math.sin(t)];
    });
    const circle = new CircleGeometry(.353,ribs,s<0?pi:0,pi).rotateX(pi/2);
    pointGeo(circle,0,spring+rise*Math.cos(start),pod,m.opal);
    for (let j=2;j<steps.length;j++) {
      const a=steps[j-1], b=steps[j];
      surfaceStrip(ring(a),ring(b),m.opal);
      const near = ring(a,.031), far=ring(b,.031);
      for (let i=1;i<ribs;i++) beam(near[i],far[i],.041,m.brass);
      if (j===2 || j===6) for (let i=1;i<near.length;i++)
        beam(near[i-1],near[i],.042,m.brass);
    }
    for (let i=0;i<22;i++) {
      const d=ends[0]+(i+.5)*pace;
      box(s*3.189,7.608,d,.075,.144,.068,m.brass);
      box(s*3.197,7.588,d,.071,.092,.39,m.brass);
    }
  }
}

// Square piers in the nave have a stepped black dado and an outsplayed
// gilded palm capital. They are distinct from the round rear lobby order.
function pier(k:Hall,x:number,d:number) {
  const {m,box,surfaceStrip}=k;
  const stack = (w:number,a:number,b:number,mat:Mat) => box(x,(a+b)/2,d,w,b-a,w,mat);
  stack(1.466,-.01,.176,m.ink);
  stack(1.391,.17,.251,m.ebony);
  stack(1.324,.244,1.457,m.ink);
  stack(1.358,1.451,1.502,m.bronze);
  stack(1.393,1.493,1.619,m.ink);
  stack(1.313,1.606,1.707,m.ebony);
  stack(1.237,1.696,1.789,m.ink);
  stack(1.146,1.785,1.816,m.brass);
  stack(1.079,1.811,6.806,m.stone);
  for (let j=1;j<=4;j++) stack(1.081,1.817+.991*j,1.823+.991*j,m.shadow);
  stack(1.115,6.798,6.883,m.brass);
  stack(1.147,6.878,6.933,m.bronze);
  const ring = (v:number,h:number):Vec3[] =>
    [[x-v,h,d-v],[x+v,h,d-v],[x+v,h,d+v],[x-v,h,d+v],[x-v,h,d-v]];
  surfaceStrip(ring(.564,6.923),ring(.628,7.205),m.brass);
  surfaceStrip(ring(.628,7.205),ring(.701,7.355),m.brass);
  stack(1.45,7.343,7.399,m.bronze);
  stack(1.47,7.389,7.481,m.brass);
  stack(1.513,7.466,7.51,m.alabaster);
  const light:number[]=[], shadow:number[]=[];
  for (let q=0;q<4;q++) {
    const edge = k.station(x,d,pi*q/2);
    for(let i=-3;i<=3;i++) {
      const u=i*.177;
      const leaf:Vec3[] = [[u*.911,6.936,.58],[u-.073,7.133,.625],[u-.067,7.228,.667],
        [u,7.343,.707],[u+.067,7.228,.667],[u+.073,7.133,.625],[u*.911,6.936,.58]];
      // Fold the two ridges of each leaf forwards to catch grazed light.
      const p=edge.f(u,7.15,.699);
      for (let j=1;j<leaf.length;j++) {
        const a=edge.f(...leaf[j-1]), b=edge.f(...leaf[j]);
        (j<4 ? light : shadow).push(...p,...b,...a);
      }
    }
  }
  for(const [xyz,mat] of [[light,m.brass],[shadow,m.bronze]] as const) {
    const geo = new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new Float32BufferAttribute(new Float32Array(xyz.length/3*2),2));
    geo.computeVertexNormals();
    k.g.add(geo,mat);
  }
}

export function bowl(k:Hall,x:number,d:number,y:number,top:number,scale=1) {
  const {m,lathe,beam,bead}=k;
  const turn = (p:Plan,mat:Mat) => lathe(x,d,p.map(([r,h])=>[r*scale,y+h*scale]),mat,16);
  turn([[.041,-.344],[.178,-.304],[.433,-.199],[.609,-.063],[.649,.033]],m.opal);
  turn([[.047,-.397],[.08,-.369],[.183,-.32],[.199,-.282]],m.bronze);
  turn([[.602,-.102],[.662,-.064],[.687,.047],[.69,.069],[.613,.084]],m.black);
  turn([[.68,-.044],[.7,-.023],[.698,.014],[.687,.027]],m.brass);
  bead(x,y-.401*scale,d,.053*scale,.074*scale,.053*scale,m.brass,8);
  for (const i of seq(8)) {
    const t=i*pi/4, c=scale*Math.cos(t), s=scale*Math.sin(t);
    const start:Vec3=[x+c*.637,y-.061*scale,d+s*.637];
    beam(start,[x+c*.205,y-.303*scale,d+s*.205],.024*scale,m.bronze);
    if (i%2===0) beam(start,[x,top-.091,d],.021*scale,m.black);
  }
  lathe(x,d,[[.028,top-.181],[.066,top-.096],[.136,top-.078],[.139,top+.008]],m.bronze,10);
}

function sideCeilings(k:Hall,s:number) {
  const {m,box,rect}=k;
  const run=rear-entry;
  for (const [x,y,w,h,mat] of [
    [3.762,7.435,.233,.127,m.shadow],[4.035,7.446,.436,.111,m.bronze],
    [4.294,7.407,.071,.205,m.brass],[4.442,7.378,.275,.241,m.alabaster],
    [4.59,7.292,.134,.169,m.alabaster],[5.07,7.405,.936,.18,m.sand],
    [5.684,7.394,.342,.207,m.alabaster],[5.836,7.347,.084,.138,m.brass],
    [11.29,7.419,.891,.163,m.alabaster],[11.556,7.204,.553,.312,m.shadow],
    [11.382,7.115,.305,.137,m.brass],
  ] as const) box(x*s,y,middle,w,h,run,mat);
  for (let j=-9;j<=9;j++) {
    const d=middle+1.501*j;
    k.plane(4.055*s,7.381,d,.323,.842,m.ink,false);
    for(const i of [-1,0,1])k.plane((4.049+.083*i)*s,7.365,d,.018,.819,m.bronze,false);
  }
  for (const d of piers) {
    pier(k,axis*s,d);
    box(8.643*s,7.312,d,5.761,.368,.54,m.alabaster);
    box(8.643*s,7.122,d,5.66,.033,.339,m.sand);
  }
  for (const d of counters) {
    for (const i of [-1,1]) for (const j of [-1,0,1]) {
      const x=s*(8.439+i*1.213), z=d+j*2.153;
      rect(x,7.447,z,2.416,2.148,.167,.132,m.alabaster);
      for(const t of sides) {
        k.plane(x+t*1.002,7.481,z,.032,1.757,m.shadow,false);
        k.plane(x,7.481,z+t*.863,1.972,.031,m.shadow,false);
      }
    }
    bowl(k,s*8.439,d,5.42,7.381,.99);
  }
}

export function hallVault(k:Hall) {
  lightWell(k);
  for(const s of sides) sideCeilings(k,s);
  for(const s of sides) {
    const d=middle+s*pitch*2;
    k.box(0,7.254,d,7.8,.231,.139,k.m.alabaster);
    k.box(0,7.122,d,7.8,.045,.071,k.m.brass);
    bowl(k,0,d,5.635,7.125,.88);
  }
}
