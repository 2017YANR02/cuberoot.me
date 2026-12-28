import type { Members } from './space-shanghai-tower-members';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { high } from './space-shanghai-expo-axis-cables';
import { axisKit, lower, mix, rim, tau } from './space-shanghai-expo-axis-kit';

// Surveyed outer contours of SV1–4 (593755886, 888, 889 and 883), then
// the two open returns of 593755890. The lower ellipse of SV6 is displaced
// five metres north. Dimensions follow the Tongji wind study, Fig. 1.
// https://wind-eng.tongji.edu.cn/__local/8/44/D3/278B3FC205F62211C4FE7E5D052_73668AAE_FB8F7.pdf?e=.pdf
export const valleys = [
  {x: -.43, z: 26.2,  rx: 35.05, rz: 45.76, bx: 7.6,  bz: 9.0,   shift:  4.8},
  {x:  7.9, z: 184.6, rx: 30.17, rz: 28.96, bx: 8.65, bz: 7.55,  shift:  1.1},
  {x:-11.5, z: 285.4, rx: 30.42, rz: 29.54, bx: 8.67, bz: 7.7,   shift: -1.1},
  {x:  .22, z: 406.4, rx: 35.02, rz: 35.02, bx: 8,    bz: 8,     shift:  0},
  {x:-10.4, z: 611.1, rx: 31.08, rz: 30.28, bx: 8.56, bz: 7.72,  shift: -2.2},
  {x: -.25, z: 863.4, rx: 34.974,rz: 44.96, bx: 7.41, bz: 10.41, shift: -4.985},
];
export type Valley = typeof valleys[number];
type Node = {p:Vec3; normal:Vec3};
type Frame = { glass: Members; steel: Members; sky: Members; violet: Members; blade: Members };
const unit = (x:number, y:number, z:number): Vec3 => {
  const l=Math.hypot(x,y,z);
  return [x/l,y/l,z/l];
};

// The published section is almost vertical at street level and
// approaches a horizontal tangent at the edge of the cantilever.
export function profile(v: Valley, t: number) {
  const f=.044*t+.956*t*t;
  return {x:v.x,z:v.z+v.shift*(1-f),y:lower+(rim-lower)*t*(2-t),
    rx:v.bx+(v.rx-v.bx)*f,rz:v.bz+(v.rz-v.bz)*f};
}

export function perimeter(v: Valley, t: number, a: number): Vec3 {
  const s=profile(v,t);
  return [s.x+s.rx*Math.cos(a),s.y,s.z+s.rz*Math.sin(a)];
}

function node(v: Valley,t: number,a: number): Node {
  const s=profile(v,t);
  const c=Math.cos(a), q=Math.sin(a), d=.044+1.912*t, rise=2*(rim-lower)*(1-t);
  const dx=(v.rx-v.bx)*c*d, dz=((v.rz-v.bz)*q-v.shift)*d;
  return {p:[s.x+s.rx*c,s.y,s.z+s.rz*q],
    normal:unit(rise*s.rz*c,-dx*s.rz*c-dz*s.rx*q,rise*s.rx*q)};
}

// Two intersecting flanges model the depth of a box member and its
// exposed face. Use the local shell normal even where the glass turns
// overhead. Edge ownership follows the increasing angular sweep.
function section(a: Node,b: Node,lip=false) {
  const [x,y,z]=a.p, dx=b.p[0]-x,dy=b.p[1]-y,dz=b.p[2]-z;
  const nx=a.normal[0]+b.normal[0], ny=a.normal[1]+b.normal[1], nz=a.normal[2]+b.normal[2];
  const [u,v,w]=unit(ny*dz-nz*dy, nz*dx-nx*dz, nx*dy-ny*dx);
  const half=lip?.128:.067, depth=lip?.45:.233;
  const at = (n:Node, side:number, d:number):Vec3 => [n.p[0]+d*n.normal[0]+side*u,
    n.p[1]+d*n.normal[1]+side*v,n.p[2]+d*n.normal[2]+side*w];
  return {half,depth,at};
}

function member(a: Node,b: Node,frame: Frame, face: Members, lip=false) {
  const {half,depth,at}=section(a,b,lip);
  const c=at(a,0,depth),d=at(b,0,depth);
  frame.blade.quad(a.p,b.p,d,c);
  face.quad(at(a,-half,depth),at(b,-half,depth),at(b,half,depth),at(a,half,depth));
  if (lip) {
    frame.steel.quad(at(a,-half,depth),at(a,-half,0),at(b,-half,0),at(b,-half,depth));
    frame.steel.quad(at(a,half,0),at(a,half,depth),at(b,half,depth),at(b,half,0));
  }
}

const rows=19;

function lattice(v: Valley,
  hoop: ((a: Node,b: Node,j: number) => void) | null,
  pane: (left: Node,right: Node,next: Node,j: number,down: boolean,a: number,b: number) => void,
) {
  // The original grids have 30,738 members. The tessellation tightens
  // around the neck instead of folding a uniform cylindrical grid.
  let previous: Node[]=[];
  let offset=0;
  for (let j=0; j<=rows; j++) {
    const p=j/rows, t=p-.039*Math.sin(tau*p), s=profile(v,t);
    const n=Math.max(20,2*Math.round(Math.PI*(s.rx+s.rz)/6.63));
    const shift=(j&1)*.5;
    const ring=Array.from({length:n},(_,i)=>node(v,t,(i+shift)*tau/n));
    if (hoop) for (let i=0;i<n;i++) hoop(ring[i],ring[(i+1)%n],j);
    // Zip the staggered rings together. Advancing either side
    // emits one new pane and one new diagonal, never a T junction.
    const k=previous.length;
    let a=0, b=0;
    while (k && (a<k || b<n)) {
      const left=previous[a%k], right=ring[b%n];
      const down = a<k && (b===n || (a+offset+.5)/k < (b+shift+.5)/n);
      const next=down ? previous[(a+1)%k] : ring[(b+1)%n];
      pane(left,right,next,j,down,a,b);
      if (down) a++; else b++;
    }
    previous=ring;
    offset=shift;
  }
}

export function sunValleys(m:Frame) {
  for (const [id,v] of valleys.entries()) {
    lattice(v,(a,b,j)=>{
      const cap = j===rows;
      const accent = (j+2*id)%9;
      const tint = cap ? m.sky : accent<2 ? m.violet : accent<6 ? m.sky : m.steel;
      member(a,b,m,tint,cap);
    },(left,right,next,j,down,a,b)=>{
      member(left,right,m,down?m.steel:(id+j)%7<3?m.violet:m.sky);
      if (down) m.glass.triangle(left.p,right.p,next.p,a,j-1,b,j,a+1,j-1);
      else m.glass.triangle(left.p,right.p,next.p,a,j-1,b,j,b+1,j);
    });
  }
}

// The promenade photographs show deep silver returns around the glazing
// and reflected violet light below the sail. Leave the LED faces exposed.
// https://www.thepaper.cn/newsDetail_forward_9556007
// https://www.travelhongkongmacau.com/entry/shanghai_shiboyuan
function sideChannels(a: Node,b: Node,finish: Members) {
  const {half,depth,at}=section(a,b);
  for (const side of [-half,half]) {
    // Stop short of the multi-way joints and fold back towards the glass.
    const front=(t: number)=>mix(at(a,side,depth),at(b,side,depth),t);
    const back=(t: number)=>mix(at(a,side*.84,.044),at(b,side*.84,.044),t);
    finish.quad(front(.082),front(.918),back(.918),back(.082));
  }
}

// The 2014 retrofit added smaller triangular carriers in the large
// bays. Seat the three corners on the actual edges of the steel flanges.
// https://www.litemagic.com/Case/casepage.aspx?id=100000012732644
function carrier(a: Node,b: Node,c: Node,face: Members,cap: boolean) {
  function seat(u: Node,v: Node,toward: Node,lip=false) {
    const {half,depth,at}=section(u,v,lip);
    const middle=(side: number)=>mix(at(u,side,depth),at(v,side,depth),.5);
    const distance=([x,y,z]: Vec3)=>Math.hypot(x-toward.p[0],y-toward.p[1],z-toward.p[2]);
    const l=middle(-half),r=middle(half);
    return distance(l)<distance(r) ? l : r;
  }
  const p=[seat(a,b,c),seat(b,c,a,cap),seat(c,a,b)];
  const centre=mix(mix(p[0],p[1],.5),p[2],1/3);
  const inner=p.map(x=>mix(x,centre,.17));
  for (let i=0;i<3;i++) {
    const next=(i+1)%3;
    face.quad(p[i],p[next],inner[next],inner[i]);
  }
}

export const expoAxisSunDetails: ShanghaiSite = {
  key: 'expoAxisSunDetails',
  ways: [],
  requires: [48759637],
  build(lots,material) {
    const {batch,finish,group}=axisKit('Expo Axis light fittings',lots,material);
    const silver=batch(finish('Silver edge folds',0xc0c6ca,.42,.38,.194));
    const iris=batch(finish('Reflected violet',0xb4b9e4,.38,.34,.77));
    const ice=batch(finish('Inset LED carriers',0xb1ddff,.29,.33,1.16));
    // Last complete band below the stay and membrane cuffs. SV1 has
    // the lowest anchor and SV4 carries the continuous fabric collar.
    const last=[6,10,9,7,8,7];
    const southEdge=Math.max(...high.map(p=>p[2]));
    for (const [id,v] of valleys.entries()) {
      lattice(v,null,(a,b,c,j,down)=>{
        // The other diagonal already carries a bright blue or violet lens.
        if (down && j>=2 && j<=last[id]) sideChannels(a,b,j<=5 ? silver : iris);
        // Retain the fine mesh on the open ends of SV1 and SV6. The
        // intervening fabric hides most of the upper shell from the walk.
        if (j<rows-3) return;
        const open=id===0 ? Math.max(a.p[2],b.p[2],c.p[2])<v.z :
          id===5 && Math.min(a.p[2],b.p[2],c.p[2])>southEdge;
        if (open) carrier(a,b,c,ice,j===rows && !down);
      });
    }
    const fittings=group();
    // Use the Float32 origin of the exported one-kilometre lattice to
    // keep both long sides of the flange aligned in the distant valleys.
    fittings.position.fromArray(fittings.position.toArray().map(Math.fround));
    return fittings;
  },
};
