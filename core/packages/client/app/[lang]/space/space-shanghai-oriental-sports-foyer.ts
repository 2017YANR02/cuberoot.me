import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import { at, blend, distance, plus, rise, type V } from './space-shanghai-oriental-sports-kit';
import { concourse, deck, endDepth, endWidth, gable, head, lowerBack, podium, upperLanding } from './space-shanghai-oriental-sports-plan';
import type { Crown } from './space-shanghai-oriental-sports-shell';

const doors = [-5,0,5];
const halfCell = endDepth/12;
const clearance = 3.24;

function curtain(k: Crown, a: V, b: V, opening: boolean, post = true) {
  const {m, quad, stick, band} = k;
  const height = opening ? deck+clearance : deck;
  const p: V=[a[0],height,a[2]], q: V=[b[0],height,b[2]];
  quad(m.glass,p,q,b,a);
  if (!opening) {
    if (post) stick(m.mullion,p,a,.098,.17);
    band(m.fascia,p,q,[0,.175,0]);
  } else {
    stick(m.mullion,p,a,.098,.17,false);
  }
  for (let y=deck+clearance; y<Math.min(a[1],b[1])-.04; y+=1.62) {
    const l: V = [a[0],y,a[2]], r: V = [b[0],y,b[2]];
    // Slim folded transom, with the silver leg catching light on the facade.
    const dx=b[0]-a[0], dz=b[2]-a[2], w=Math.hypot(dx,dz);
    band(m.mullion,l,r,[0,.089,0]);
    const leg: V=[-.112*dz/w,0,.112*dx/w];
    band(m.silver,rise(l,.088),rise(r,.088),leg);
  }
  stick(m.mullion,a,b,.23,.236,false);
}

function numeral(k: Crown, f: Face, n: number) {
  const label = new THREE.ShapeGeometry(k.font.generateShapes(String(n),1),5);
  label.computeBoundingBox();
  const bounds = label.boundingBox!;
  const scale = 2.44/(bounds.max.y-bounds.min.y);
  label.translate(-(bounds.max.x+bounds.min.x)/2,-bounds.min.y,0).scale(scale,scale,scale);
  // A straight numeral stem includes collinear font samples. Check them
  // before tilting the sign, while exact distances are preserved in XY.
  const p=label.getAttribute('position'), index=label.index!, keep: number[]=[];
  for (let j=0;j<index.count;j+=3) {
    const a=index.getX(j), b=index.getX(j+1), c=index.getX(j+2);
    const u=p.getX(b)-p.getX(a), v=p.getY(b)-p.getY(a);
    const w=p.getX(c)-p.getX(a), z=p.getY(c)-p.getY(a);
    if (Math.abs(u*z-v*w)>1e-6) keep.push(a,b,c);
  }
  label.setIndex(keep);
  const a = f(0,0), b = f(1,0);
  label.rotateY(-Math.atan2(b[2]-a[2],b[0]-a[0]));
  k.g.add(label,k.m.marker,f(0,deck+3.91,.485));
}

function door(k: Crown, f: Face) {
  const {m,quad,stick}=k;
  const p=(u: number,y: number,z: number) => f(u,deck+y,z);
  for (const s of [-1,1]) {
    const x=s*2.98;
    quad(m.glass,p(x,0,.05),p(x,clearance,.05),p(x,clearance,-2.35),p(x,0,-2.35));
    stick(m.silver,p(x,.106,.08),p(x,.106,-2.38),.14,.21);
    stick(m.silver,p(x,1.05,.08),p(x,1.05,-2.38),.083,.091);
  }
  quad(m.fascia,p(-3.12,3.15,-2.55),p(-3.12,3.15,.46),p(3.12,3.15,.46),p(3.12,3.15,-2.55));
  for (const z of [0,-2.28]) {
    stick(m.mullion,p(-3.14,3.19,z),p(3.14,3.19,z),.39,.23);
    stick(m.light,p(-2.8,3.043,z-.055),p(2.8,3.043,z-.055),.123,.04);
    for (const s of [-1,1]) {
      const left=1.69*s, right=2.96*s;
      quad(m.glass,p(left,.024,z),p(right,.024,z),p(right,3.086,z),p(left,3.086,z));
      for (const x of [left,right]) stick(m.silver,p(x,.018,z),p(x,3.105,z),.096,.124);
      for (const y of [.105,.98,1.19,2.97]) stick(m.silver,p(left,y,z),p(right,y,z),.098,y<.3?.142:.039);
      stick(m.steel,p(left+.18*s,.79,z+.135),p(left+.18*s,1.61,z+.135),.038);
      for (const y of [.9,1.49]) stick(m.steel,p(left+.18*s,y,z+.135),p(left+.18*s,y,z+.005),.036);
    }
  }
  // Recessed entrance mat and two flush threshold strips.
  quad(m.fascia,p(-2.85,.01,-.054),p(2.85,.01,-.054),p(2.85,.01,-2.186),p(-2.85,.01,-2.186));
  for (const z of [.135,-2.353]) stick(m.silver,p(-2.96,.009,z),p(2.96,.009,z),.083,.013);
}

function curtainWalls(k: Crown) {
  for (const s of [-1,1]) {
    for (let j=-12;j<12;j++) {
      const gate=doors.some(d=>j===d-1||j===d);
      curtain(k,gable(s,j/12),gable(s,(j+1)/12),gate);
    }
    for (let j=0;j<3;j++) {
      const f=localFace(s*endWidth,doors[j]*halfCell,-s*Math.PI/2);
      door(k,f);
      if (s===-1) numeral(k,f,5+j);
    }
    const hasDoor=(i: number) => i===5 || (s===1 && (i===4||i===6));
    for (let i=0;i<10;i++) {
      const a=head(i,s), b=head(i+1,s);
      const stride=2.98/Math.hypot(b[0]-a[0],b[2]-a[2]);
      const points=[0,stride, (1+stride)/3, (2-stride)/3,1-stride,1];
      for (let j=0;j<5;j++) {
        curtain(k,blend(a,b,points[j]),blend(a,b,points[j+1]),
          (j===0&&hasDoor(i))||(j===4&&hasDoor(i+1)), !(i===0&&j===0&&s===-1));
      }
      if (i===9&&s===1) k.stick(k.m.mullion,[b[0],deck,b[2]],b,.098,.17);
    }
    for (let i=2;i<=7;i++) {
      const [x,,z]=head(i,s), a=head(i-1,s), b=head(i+1,s);
      const f=localFace(x,z,Math.atan2(b[2]-a[2],b[0]-a[0])+(s===1?0:Math.PI));
      if (hasDoor(i)) door(k,f);
      if (s===1) numeral(k,f,i+6);
    }
  }
}

const stairX = 61.44;
const stairWidth = 3.35;
export const stairToe = 38.72;

// AA establishes the level changes, while the entrances in the side
// photograph frame the long, straight public flights. Landings stay flat.
function grandStair(k: Crown, s: number) {
  const {m,stick,quad,band}=k;
  const riser=(upperLanding-deck)/96;
  const point=(x: number, y: number, z: number): V => [s*(stairX+x), y, s*z];
  const half=stairWidth/2;
  let h=deck, z=stairToe;
  for (let f=0;f<6;f++) {
    const start=z, low=h;
    for (let i=0;i<16;i++) {
      const a=point(half,h,z), b=point(-half,h,z);
      band(m.steel,a,b,[0,riser,0]);
      band(m.paving,rise(b,riser),rise(a,riser),[0,0,-s*.32]);
      if (i===0||i===15) band(m.fascia,rise(b,riser+.006),rise(a,riser+.006),[0,0,-s*.053]);
      h+=riser;
      z-=.32;
    }
    const landing=f<5?1.28:0;
    if (landing) {
      band(m.paving,point(-half,h,z),point(half,h,z),[0,0,-s*landing]);
      band(m.cove,point(half,h-.24,z),point(-half,h-.24,z),[0,0,-s*landing]);
    }
    for (const edge of [-half,half]) {
      const a=point(edge,low,start), b=point(edge,h,z), c=point(edge,h,z-landing);
      band(m.steel,rise(a,-.26),rise(b,-.26),[0,.54,0]);
      band(m.glass,rise(a,.26),rise(b,.26),[0,.825,0]);
      stick(m.silver,rise(a,1.09),rise(b,1.09),.075);
      for (const t of [0,.5,1]) {
        const p=blend(a,b,t);
        stick(m.steel,rise(p,.158),rise(p,1.126),.069);
      }
      stick(m.light,rise(a,-.264),rise(b,-.264),.092,.052);
      if (landing) {
        band(m.steel,rise(b,-.244),rise(c,-.244),[0,.459,0]);
        band(m.glass,rise(b,.208),rise(c,.208),[0,.886,0]);
        stick(m.silver,rise(b,1.09),rise(c,1.09),.075);
      }
    }
    quad(m.cove,point(half,low-.24,start),point(half,h-.24,z),point(-half,h-.24,z),point(-half,low-.24,start));
    z-=landing;
  }
  const boundary=concourse[0][0], w=stairX+half+.19-boundary;
  k.box(m.cove,[s*(boundary+w*.5),upperLanding-.172,-s*.2],w,.344,3.6);
  const outside=point(half+.09,h,-2);
  const inside: V=[s*boundary,h,-2*s];
  for (const [a,b] of [[outside,inside],[outside,point(half+.09,h,1.6)]]) {
    band(m.glass,a,b,[0,1.16,0]);
    stick(m.silver,rise(a,1.16),rise(b,1.16),.088);
  }
  for (const u of [13.12,25.92]) {
    const y=deck+(stairToe-u)*.427;
    stick(m.steel,point(0,deck,u),point(0,y,u),.31);
  }
}

// Grey balustrade reveal, doors to spectator blocks and a ribbon of
// concealed warm lighting distinguish the two levels of the outer lobby.
function bowlLining(k: Crown) {
  const {m,stick,quad,band}=k;
  for (let i=0;i<concourse.length;i++) {
    const a=at(concourse[i],deck), b=at(concourse[(i+1)%concourse.length],deck);
    const width=distance(a,b);
    const portal=(i+1)%3===0;
    const mid=(i+1)%12===0;
    const r=portal ? (mid ? 1.66 : 1.41)/width : 0;
    const h=upperLanding-deck;
    const point=(u: number, v: number) => rise(blend(a,b,u),v);
    const face=(l: number,u: number,low: number,high: number) =>
      quad(m.wall,point(l,low),point(l,high),point(u,high),point(u,low));
    face(0,.5-r,0,h+3.72);
    face(.5+r,1,0,h+3.72);
    if (portal) {
      face(.5-r,.5+r,3.14,h);
      if (!mid) face(.5-r,.5+r,h,h+3.72);
      else face(.5-r,.5+r,h+2.95,h+3.72);
      for (const y of mid?[0,h]:[0]) {
        const c=point(.5-r,y), d=point(.5+r,y);
        for (const v of [c,d]) stick(m.fascia,v,rise(v,2.97),.184,.18);
        stick(m.blue,rise(c,3.043),rise(d,3.043),.315,.286);
        stick(m.light,rise(c,2.865),rise(d,2.865),.288,.045);
      }
    }
    for (const y of [4.51,8.74,h-.59]) {
      stick(m.fascia,rise(a,y),rise(b,y),.38,.524,false);
      stick(m.night,rise(a,y-.239),rise(b,y-.239),.514,.093,false);
    }
    for (const u of [0,.25,.75]) stick(m.cove,point(u,0),point(u,h+3.72),.198,.209);
    band(m.fin,rise(a,h+3.72),rise(b,h+3.72),[0,.68,0]);
  }
}

function fittings(k: Crown) {
  const {m,box,stick}=k;
  // Low continuous benches leave the approach to the upper floors free.
  for (const z of [-1,1]) for (const x of [-1,1]) {
    for (const dx of [22.4,33.5]) {
      const px=x*dx, pz=z*(dx>30?47.3:51.36);
      for (const leg of [-2.24,0,2.24]) box(m.silver,[px+leg,deck+.226,pz],.094,.45,.77);
      for (let i=-3;i<=3;i++) box(m.seats,[px,deck+.487,pz+i*.116],5.54,.082,.098);
    }
    // Bank of freestanding ticket scanners at the entrance. Wider routes
    // on either side take wheelchairs and small groups into the ring.
    for (const offset of [0,1.35,2.7,4.05]) {
      const px=x*(8.16+offset), pz=z*57.21;
      box(m.mullion,[px,deck+.522,pz],.285,1.032,1.29);
      box(m.silver,[px,deck+.6,pz],.343,.714,1.163);
      box(m.blue,[px,deck+1.09,pz],.307,.113,1.316);
      box(m.light,[px,deck+1.159,pz+.378*z],.207,.029,.198);
    }
    for (const dx of [7.6,22.84,37.47]) {
      const zz=60.28-(dx/37.47)**2*5.51;
      const a: V=[x*dx,deck,z*zz], y=dx>30?33.1:35.8;
      const b: V=[x*dx,y,z*zz];
      stick(m.steel,a,b,.425,.616);
      stick(m.silver,a,rise(a,.86),.65,.776);
      stick(m.steel,b,plus(b,[-x*1.95,1.61,-z*1.1]),.31);
      stick(m.steel,b,plus(b,[x*1.95,1.42,z*1.25]),.31);
    }
  }
}

export function crownFoyer(k: Crown) {
  const glassLoop=Array.from({length:11},(_,i)=>head(i,-1)).concat(
    Array.from({length:11},(_,i)=>head(10-i,1)),
  ).map(([x,,z]): [number,number] => [x,z]);
  k.plate(k.m.slab,podium,deck,[glassLoop]);
  k.plate(k.m.paving,glassLoop,deck,[lowerBack]);
  curtainWalls(k);
  bowlLining(k);
  fittings(k);
  for (const s of [-1,1]) grandStair(k,s);
}
