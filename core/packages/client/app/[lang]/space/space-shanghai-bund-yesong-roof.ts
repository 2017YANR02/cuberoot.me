import { front, sides, type Face, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { plan, west, north, east, south, rect, seq, pair, lightwell, towerRadius, towerX, towerZ,
  type Yard } from './space-shanghai-bund-yesong-kit';
import { sash } from './space-shanghai-bund-yesong-facade';
import { glazedSlope } from './space-shanghai-bund-yesong-eaves';

function parapet(yard: Yard, f: Face, span: number, bottom: number, n: number, opening=false) {
  const {m,box,panel}=yard;
  const h=.925, gap=.31;
  for (const s of (opening?pair:[1])) {
    const w=opening?(span-1.082)/2:span, u=opening?s*(span+1.082)/4:0;
    box(f,u,bottom+.192,-.127,w,.392,.254,m.stone);
    box(f,u,bottom+h-.127,-.129,w,.256,.273,m.stone);
    box(f,u,bottom+h,-.122,w+.013,.066,.312,m.soffit);
    const count=opening?Math.floor(n/2):n, pitch=w/count;
    const post=pitch-gap;
    for (const i of seq(count+1)) {
      const x=u-w/2+i*pitch, end=i===0?1:i===count?-1:0;
      box(f,x+end*post/4,bottom+.524,-.128,end?post/2:post,.322,.252,m.stone);
      if (i%3===2 && !end) for (const side of pair)
        box(f,x+side*.095,bottom+.473,.009,.027,.837,.035,m.soffit,'relief');
      if (i) panel(f,x-pitch/2,bottom+.524,-.126,.34,.305,m.jade);
    }
  }
}

// Black corrugated stainless steel replaced the fragile asbestos sheets
// in 2024. The ribs stop at each hip instead of passing through to its back.
function apron(yard:Yard, f:Face, span:number, out:number, inner:number, wall:number, bottom:number,
  high:number, left:number, right:number, startHip:boolean, endHip:boolean) {
  const {m,box,quad,g}=yard;
  const pitch=out-inner, a=startHip?left+pitch:left, b=endHip?right-pitch:right;
  const w=right-left,u=(right+left)/2;
  quad(m.roof,f(a,high,inner),f(left,bottom,out),f(right,bottom,out),f(b,high,inner));
  box(f,u,bottom-.121,out-.073,w,.256,.153,m.roof,'relief');
  box(f,u,bottom-.056,out+.014,w,.043,.051,m.seams,'rail');
  box(f,u,bottom-.237,(out+wall)/2,w,.093,out-wall,m.soffit,'rail');
  box(f,u,bottom-.287,wall+.078,w,.022,.069,m.light,'rail');
  if (startHip) g.beam(f(left,bottom+.036,out),f(a,high+.036,inner),.087,m.seams);
  for (const i of seq(Math.floor(w/.174))) {
    const x=left+.09+i*.174, h=Math.min(1,(span-Math.abs(x)-.022)/pitch);
    const lift=bottom+(high-bottom)*h,z=out-h*pitch;
    if (h<.006) continue;
    quad(m.seams,f(x-.017,lift+.008,z),f(x-.017,bottom+.012,out),
      f(x+.017,bottom+.012,out),f(x+.017,lift+.008,z));
  }
}

function dormer(yard:Yard) {
  const {quad,tri,m,box,g}=yard;
  const w=3.726, end=16.621, back=14.45, y=20.91;
  const hip: Vec3=[0,22.034,12.898];
  const valley=(u:number):Vec3=>{
    const h=hip[1]-(hip[1]-y)*Math.abs(u)/w;
    return [u,h,back-(h-y)*4.8/1.43];
  };
  const ridge=valley(0);
  tri(m.roof,[-w,y,end],[w,y,end],hip);
  for (const s of pair) {
    const edge: Vec3=[s*w,y,end], side: Vec3=[s*w,y,back];
    if (s===1) quad(m.roof,hip,edge,side,ridge);
    else quad(m.roof,edge,hip,ridge,side);
    g.beam(hip,edge,.071,m.seams);
    g.beam(ridge,side,.045,m.seams);
    for (const k of seq(34)) {
      const edgeAt=(offset:number,out:boolean):Vec3=>{
        const z=ridge[2]+.09+.173*k+offset*s;
        const t=out?Math.min(1,(z-ridge[2])/(back-ridge[2])):Math.max(0,(z-hip[2])/(end-hip[2]));
        return [s*w*t,hip[1]-(hip[1]-y)*t+.008,z];
      };
      quad(m.seams,edgeAt(.014,false),edgeAt(.014,true),edgeAt(-.014,true),edgeAt(-.014,false));
    }
    box(plan,s*w,y-.113,(back+end)/2,.171,.235,end-back,m.roof);
    box(plan,s*(w-.217),y-.184,(back+end)/2,.411,.093,end-back,m.soffit,'rail');
  }
  g.beam(hip,ridge,.067,m.seams);
  box(plan,0,y-.125,end,w*2,.245,.16,m.roof);
  box(plan,0,y-.202,end-.381,w*2,.111,.749,m.soffit);
  for (let i=-20;i<=20;i++) {
    const x=i*.171, r=Math.abs(x)/w;
    g.beam([x,y+.009,end],[x,22.045-(hip[1]-y)*r,hip[2]+(end-hip[2])*r],.019,m.seams);
    const strip=(u:number):Vec3=>{
      const [a,b,c]=valley(u);
      return [a,b+.009,c];
    };
    quad(m.seams,[x-.016,22.349,9.65],strip(x-.016),strip(x+.016),[x+.016,22.349,9.65]);
  }
}

function topLight(yard:Yard) {
  const {g,m,box,quad,tri}=yard;
  const a=3.235, b=3.363, top=22.34, base=22.673;
  const edge=rect(0,0,4.64,9.65);
  g.extrude({points:edge, holes:[rect(0,lightwell,a,b)]},21.98,.36,m.stone);
  sides(edge,(p,q,i,w)=>parapet(yard,front(p,q),w,top,i%2?27:13));
  for (const s of pair) {
    box(plan,s*(a+.061),22.49,lightwell,.151,.386,2*b+.143,m.soffit);
    box(plan,0,22.51,lightwell+s*(b+.064),2*a+.142,.341,.135,m.stone);
    const u=a*s;
    const panel=(z:number)=>[u,base,z] as Vec3;
    const ridge=(z:number)=>[0,23.544,z] as Vec3;
    const p=lightwell-s*b,q=lightwell+s*b;
    quad(m.clear,panel(p),ridge(p),ridge(q),panel(q));
    tri(m.clear,panel(q),ridge(q),[-u,base,q]);
    for (const j of seq(10)) {
      const z=lightwell-b+j*2*b/9;
      g.beam(panel(z),ridge(z),j===0 || j===9 ? .117 : .064,m.seams);
    }
    for (const i of [0,1,2]) {
      const k=1-i/3;
      box(plan,u*k,23.56-.871*k,lightwell,.077,.073,2*b+.059,m.seams);
    }
  }
  box(plan,0,23.58,lightwell,.159,.142,2*b+.212,m.seams);
  // The southern end carries one low access enclosure and its vent.
  box(plan,0,22.949,7.289,8.67,1.222,3.72,m.stone);
  box(plan,0,23.619,7.291,8.81,.125,3.86,m.soffit);
  for (let i=0;i<9;i++) box(plan,i*.873-3.492,22.923,5.406,.743,.685,.072,m.roof,'relief');
  for (const j of seq(7)) box(plan,0,22.647+.092*j,5.335,7.736,.033,.096,m.seams);
  box(plan,-2.215,24.304,7.164,1.327,1.37,1.291,m.soffit);
  box(plan,-2.215,25.036,7.164,1.484,.117,1.415,m.seams);
  box(plan,-2.215,24.576,6.492,1.082,.543,.07,m.roof);
  for (const j of seq(4)) box(plan,-2.215,24.406+j*.123,6.435,1.18,.048,.143,m.seams);
  for (const s of pair) {
    g.beam([s*4.204,22.347,-8.902],[s*4.204,24.149,-8.902],.032,m.seams);
    g.beam([s*4.204,22.347,4.725],[s*4.204,23.985,4.725],.032,m.seams);
  }
}

// The tiles, drip edges and the restored round ends all follow these hips.
export function lanternFaces() {
  const x = towerX, z = towerZ;
  return [west(x,z),north(z,x),east(x,z),south(z,x)].map(f => {
    const point = (u: number, t: number, lift: number) => {
      const radius = .402 + 2.414 * t;
      const y = 24.57 + 5.453 * (1-t)**1.514 + .917 * Math.abs(u)**4.5 * t**3.7;
      return f(u*radius, y+lift, radius);
    };
    return { f, point, count: 25 };
  });
}

function lantern(yard:Yard) {
  const {g,m,box,panel,drum}=yard;
  const x=towerX,z=towerZ;
  box(plan,x,18.74,z,towerRadius*2+.029,.285,towerRadius*2+.029,m.stone);
  const deck=rect(x,z,towerRadius-.069,towerRadius-.069);
  sides(deck,(p,q,i,w)=>parapet(yard,front(p,q),w,18.859,7,i===1));
  const a=1.688,b=.937;
  const ring:Plan=[[-b,-a],[b,-a],[a,-b],[a,b],[b,a],[-b,a],[-a,b],[-a,-b]].map(([u,v])=>[u+x,v+z]);
  const coping=(r:number):Plan=>ring.map(([u,v])=>[x+(u-x)*r,z+(v-z)*r]);
  g.extrude({points:ring},18.872,.461,m.pale);
  g.extrude({points:ring},22.911,1.186,m.stone);
  g.extrude({points:coping(1.035)},23.243,.105,m.pale);
  g.extrude({points:coping(1.071)},23.921,.167,m.soffit);
  sides(ring,(p,q,i,w)=>{
    const f=front(p,q), bar=i%2 ? .18 : .161;
    for (const s of pair) box(f,s*(w-bar)/2,21.105,-.069,bar,3.624,.148,m.stone);
    sash(yard,f,0,19.284,22.973,-.061,w-2*bar,m.frosted,i%2?2:4,7);
    if (i===2) {
      box(f,0,19.109,-.048,w-2*bar,.392,.091,m.iron);
      for (const side of pair) g.beam(f(side*.503,19.236,.072),f(side*.503,19.236,1.034),.045,m.iron);
    }
  });
  for (const [y,w,h] of [[24.086,3.773,.188],[24.207,4.138,.123],[24.325,4.734,.137]])
    box(plan,x,y,z,w,h,w,m.lacquer);
  for (const { f, point, count } of lanternFaces()) {
    glazedSlope(yard,f,count,10,point,true);
    for (const j of seq(9)) {
      const u=(j-4)*.488;
      const y=24.363+.917*(Math.abs(u)/2.816)**4.5;
      box(f,u,y,2.201,.114,.146,.592,m.lacquer);
    }
    panel(f,0,24.211,2.074,3.843,.037,m.roll);
  }
  box(plan,x,30.047,z,.975,.194,.975,m.stone);
  box(plan,x,30.495,z,.761,.885,.761,m.stone);
  drum(plan,x,31.573,z,.022,1.271,m.seams,.012,6);
}

export function roofs(yard:Yard) {
  const {box,m}=yard;
  const a=towerZ-towerRadius, b=towerZ+towerRadius;
  for (const [i,w,d,run,overhang,y,y2] of [
    [0,14.95,20,3.64,.91,13.52,14.58],
    [1,12.18,17.22,3.65,.87,17.32,18.38],
    [2,9.44,14.45,4.8,.91,20.91,22.34],
  ]) {
    const roof=(f:Face,span:number,out:number,left=-span,right=span)=>
      apron(yard,f,span,out,out-run,out-overhang,y,y2,left,right,left===-span,right===span);
    roof(north(0),w,d);
    roof(east(0),d,w);
    if (i===0) roof(south(0),w,d);
    else {
      const inset=i===1?3.36:3.726;
      roof(south(0),w,d,-w,-inset);
      roof(south(0),w,d,inset,w);
      if (i===1) {
        apron(yard,south(0),w,d,15.86,15.86,y,y+(d-15.86)*(y2-y)/run,-3.36,3.36,false,false);
      } else {
        // The hip under the dormer still closes its uphill valley.
        const f=south(0);
        yard.quad(m.roof,f(-inset,y2,d-run),f(-inset,y,d),f(inset,y,d),f(inset,y2,d-run));
      }
    }
    if (i===2) roof(west(0),d,w);
    else {
      roof(west(0),d,w,-d,a);
      roof(west(0),d,w,b,d);
    }
  }
  // Exposed landing from the top storey to the lantern. The small stair
  // aligns with the east parapet opening in the 2024 repair photographs.
  box(plan,-10.145,18.321,towerZ,3.23,.217,2*towerRadius,m.soffit);
  for (const s of pair) {
    const end=s>0?south(b,-10.145):north(a,-10.145);
    yard.panel(end,0,17.761,0,3.23,1.071,m.stone);
    box(end,0,18.576,-.052,3.23,.392,.131,m.stone);
    for (const k of seq(4))
      box(plan,-11.654+k*.256,18.789-.105*k,towerZ+s*.497,.061,.721,.061,m.iron);
    yard.g.beam([-11.662,19.144,towerZ+s*.497],[-10.886,18.826,towerZ+s*.497],.047,m.iron);
  }
  for (const k of seq(4))
    box(plan,-11.654+k*.256,18.608-k*.056,towerZ,.257,.491-k*.112,1.027,m.stone);
  dormer(yard);
  topLight(yard);
  lantern(yard);
}
