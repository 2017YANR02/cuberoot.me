import * as THREE from 'three';
import { between, length, localFace, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { capsule, deck, loop, move, pi, shift, signs, street, type Port } from './space-shanghai-qiantan-media-kit';

export type Office = {
  index: 1|2|3;
  axes: Face;
  face: Face;
  bays:number;
  n:number;
  half:number;
  rise:number;
  vent:number;
  floors:number;
  ridge:number;
};

// The 2025 leasing diagrams show four gently indented sides bounded by
// substantial radiused corners. With a 3 m module there are 3 corner
// panels and 12 straight panels per quadrant for T2 and T3.
export function office(f:Face,index:Office['index'],x:number,z:number,yaw:number):Office {
  const axes=shift(f,x,z,yaw);
  const bays=index===1?14:12;
  const n=(bays+3)*4;
  const half=1.5*bays+5.65;
  const floors=index===1?10:17;
  const ridge=street+(index===1?50:80);
  const vent=street+(index===1?45.6:74.9);
  return {index,axes,face:shift(axes,0,0,index===2?pi:0),bays,n,half,
    rise:(vent-deck)/(floors-2),vent,floors,ridge};
}

// Local coordinates increase clockwise seen from above. The origin of
// parameter u is the western tangent of the NW rounded corner. A tower
// has continuous glass on all four sides except the two recessed levels.
export function profile(t:Office,u:number,out=0,recess=0):Point {
  const q=t.n/4;
  const s=((u%t.n)+t.n)%t.n, i=Math.floor(s/q), j=s-i*q;
  const r=5.65;
  const span=t.half-r;
  let x:number,z:number;
  if(j<3){
    const a=j*pi/6;
    x=-span-(r+out)*Math.cos(a);
    z=-span-(r+out)*Math.sin(a);
  }else{
    const a=(j-3)/t.bays;
    x=span*(a*2-1);
    z=-t.half-out+1.57*4*a*(1-a);
  }
  if(i===1)[x,z]=[-z,x];
  if(i===2)[x,z]=[-x,-z];
  if(i===3)[x,z]=[z,-x];
  if(recess) {
    // The western sky terrace cuts around the corner. The transfer
    // structure above spans freely over the two stepped glass lines.
    const corner=t.index===1?q*3+1.5:1.5;
    const du=((s-corner+t.n*1.5)%t.n)-t.n/2;
    const taper=(a:number)=>.5+.5*Math.cos(pi*THREE.MathUtils.clamp((Math.abs(a+.82)-1.23)/7.35,0,1));
    x+=recess*taper(t.index===1?-du:du);
    z+=(t.index===1?-1:1)*recess*taper(t.index===1?du:-du);
  }
  return planPoint(t.axes,x,z);
}
export const contour=(t:Office,out=0,cut=0):Plan=>Array.from({length:t.n},(_,i)=>profile(t,i,out,cut));

export const gateIndex=(t:Office)=>(t.index===2?0:t.n/2)+3+t.bays/2;

// Add the parts that remain legible when the Origin New Bund towers are
// viewed from the river.  The base curtain is intentionally continuous, so
// these are shallow, independent overlays rather than a second solid wall.
// A stable hash keeps the occupied rooms and mullions fixed between frames.
function facadeDetails(k:Port,t:Office,stop:number,bands:number) {
  const { g, band, panes, m } = k;
  const glowHash = (floor:number, bay:number) =>
    (floor * 37 + bay * 19 + t.index * 23 + ((floor + 3 * bay) % 7) * 11) % 29;

  // Every floor has a shallow recessed slab edge.  The existing truss spans
  // two floors at a time, while this darker line restores the individual
  // storey rhythm along the straight elevations and around the corners.
  for (let floor = 0; floor < bands * 2; floor++) {
    const y = deck + floor * t.rise;
    if (y >= stop - .02) break;
    band(loop(contour(t, .058)), y - .035, .061, m.shadow);
    if (floor % 3 === 1) band(loop(contour(t, .082)), y + .041, .024, m.edge);
  }

  // Slim mullions sit behind the projecting white ribs.  They are sampled at
  // bay centres and stop just short of each slab so the dark joints read as
  // window frames instead of a new opaque facade.
  for (let floor = 0; floor < bands * 2; floor++) {
    const low = deck + floor * t.rise + .48;
    const high = Math.min(stop - .37, low + t.rise - .94);
    if (high <= low) continue;
    for (let bay = 0; bay < t.n; bay++) {
      if ((bay + floor * 2 + t.index) % 3 === 1) {
        const p = profile(t, bay + .5, .092);
        g.beam([p[0], low, p[1]], [p[0], high, p[1]], .045, m.shadow);
      }
      // A sparse, deterministic set of warm rooms breaks up the perfectly
      // regular glass shader.  The narrow pane leaves the dark mullion and
      // the curtain texture visible on both sides.
      if (glowHash(floor, bay) < 4) {
        const a = profile(t, bay + .12, .118);
        const b = profile(t, bay + .83, .118);
        panes([a, b], low + .06, Math.max(.38, high - low - .12),
          m.cove, 1.43, 40 + floor, 1);
      } else if (glowHash(floor, bay) === 7) {
        const a = profile(t, bay + .19, .121);
        const b = profile(t, bay + .48, .121);
        panes([a, b], low + .18, Math.max(.28, high - low - .34),
          m.strip, 1.43, 70 + floor, 1);
      }
    }
  }

  // A narrow illuminated line under the crown and a second return at the
  // parapet make the two towers read as separate caps at night.  Planting and
  // plant equipment remain behind these lines in `plant()` below.
  band(loop(contour(t, .71)), t.ridge - .27, .065, m.shadow);
  band(loop(contour(t, .74)), t.ridge - .198, .032, m.strip);
  band(loop(contour(t, .76)), t.ridge - .11, .045, m.edge);
  for (let bay = 0; bay < t.n; bay += 4) {
    const p = profile(t, bay + .5, .78);
    g.beam([p[0], t.ridge - .22, p[1]], [p[0], t.ridge - .03, p[1]],
      .052, bay % 8 === 0 ? m.cove : m.gold);
  }
}

type Vertex=[x:number,y:number,z:number];
// Batch the mitres and quarter-elliptical returns in one buffer. There
// are no coplanar rear pieces on the glass. Each flared end terminates
// on the horizontal rail, so the long jamb only needs one straight span.
function frames(k:Port,t:Office) {
  const xyz:number[]=[],st:number[]=[];
  const add=(p:Vertex)=>{xyz.push(p[0],p[1],p[2]);st.push(p[0]+p[2],p[1]);};
  const rect=(a:Vertex,b:Vertex,c:Vertex,d:Vertex)=>{add(a);add(b);add(c);add(c);add(b);add(d);};
  const finish=()=>{
    if (!xyz.length)return;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(st,2));
    geo.computeVertexNormals();
    k.g.add(geo,k.m.edge);
    xyz.length=st.length=0;
  };
  function rib(i:number,bottom:number,height:number,crown=false) {
    const p=profile(t,i), a=profile(t,i-1), b=profile(t,i+1);
    const len=length(a,b), tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len;
    const pt=(x:number,y:number,d:number):Vertex=>[p[0]+x*tx+d*tz,y,p[1]+x*tz-d*tx];
    const half=.184;
    const depth=crown?.91:.54;
    const head=bottom+height;
    const ha=.78, w=.81;
    // The two diagonally opposite fillets of each bay are curved, the
    // other two almost square. This reversal is visible at street level.
    const chain=(side:number):Vertex[]=>{
      const ret:Vertex[]=[];
      const sign=side===1?1:-1;
      const at=(offset:number,y:number,depth:number)=>pt(side*(half+offset),y,depth);
      for(let j=0;j<=3;j++){
        const t=j*pi/6,dh=ha*(1-Math.cos(t));
        const y=side===1?bottom+dh:head-dh;
        ret.push(at(w*(1-Math.sin(t)),y,depth));
      }
      ret.push(at(0,sign===1?head:bottom,depth));
      return sign===1?ret:ret.reverse();
    };
    // In the crown each rib ends on a slightly different roof elevation.
    const left=chain(-1),right=chain(1);
    if(crown)rect(pt(half,bottom,-.045),pt(half,head,-.045),pt(-half,bottom,-.045),pt(-half,head,-.045));
    for(let j=0;j<3;j++){
      add(left[0]);add(right[j+1]);add(right[j]);
      add(left[j+1]);add(left[j+2]);add(right[4]);
    }
    rect(left[0],left[1],right[3],right[4]);
    for(const ps of [left,right]){
      const back=ps.map(([x,y,z]):Vertex=>[x-tz*(depth+.045),y,z+tx*(depth+.045)]);
      for(let j=0;j<4;j++){
        const r=ps===left?back:ps,s=ps===left?ps:back;
        rect(r[j],r[j+1],s[j],s[j+1]);
      }
    }
  }
  function beam(points:Plan,y:number|number[],thick:number,deep=.552) {
    const outside=move(points,deep),inside=move(points,-.05);
    for(let i=0;i<points.length;i++){
      const j=(i+1)%points.length;
      const at=(p:Point,h:number):Vertex=>[p[0],h,p[1]];
      const h=typeof y==='number'?y:y[i],u=typeof y==='number'?y:y[j];
      const l=at(outside[i],h),r=at(outside[j],u),L=at(outside[i],h+thick),R=at(outside[j],u+thick);
      rect(l,L,r,R);
      rect(L,at(inside[i],h+thick),R,at(inside[j],u+thick));
      rect(at(inside[i],h),l,at(inside[j],u),r);
    }
  }
  return {rib,beam,finish};
}

function plant(k:Port,t:Office) {
  const {plate,m,box,spin}=k,f=t.axes;
  const y=t.vent;
  const rim=capsule(f,0,0,32,29,3.6);
  k.band(loop(rim),y,2.71,m.zinc);
  plate(rim,y+2.77,.123,m.rail);
  plate(capsule(f,1.2,0,11,18.2,.84),y+3.72,1.03,m.zinc);
  for(const s of signs)for(let j=0;j<4;j++){
    const x=10.96*s,z=(j-1.5)*5.8;
    box(f,m.fin,[5.23,.72,5.11],[x,y+3.12,z]);
    spin(f,m.shadow,[x,y+3.52,z],1.94,1.94,.17);
    for(let i=0;i<5;i++)box(f,m.zinc,[3.44-.33*Math.abs(i-2),.074,.082],[x,y+3.63,z+(i-2)*.54]);
  }
  for(const s of signs){
    box(f,m.rail,[.18,.24,30.7],[s*17.46,y+.27,0]);
    for(let i=-2;i<=2;i++)box(f,m.zinc,[.34,.42,.26],[s*17.46,y+.211,i*6.75]);
  }
}

function skyTerrace(k:Port,t:Office) {
  const {m,plate,band,rail,panes,g,spin,box}=k;
  const floor=t.vent-t.rise*2;
  const corner=t.index===1?t.n*.75+1.5:1.5;
  const arc=(cut:number,depth:number)=>Array.from({length:20},(_,i)=>profile(t,corner-9.5+i,depth,cut));
  for(let level=0;level<2;level++) {
    const cut=(level?9:6.1)*(t.index===1?1.37:1);
    const y=floor+level*t.rise;
    const slab=contour(t,.26,level?cut*.54:0);
    plate(slab,y+.009,.281,m.ecru);
    const glass=arc(cut,0);
    const start=corner+9.5;
    const rest=Array.from({length:t.n-18},(_,i)=>profile(t,start+i));
    panes(rest,y,t.rise,m.glass,1.5,18+level);
    panes(glass,y,t.rise,m.glass,1.49,20+level);
    const balustrade=arc(level?cut*.54:0,.015);
    rail(balustrade,y+.022,true,1.12);
    if(level)band(arc(cut*.54,.21),y-.79,.765,m.shadow);
    for(let i=1;i<glass.length-1;i++){
      const [x,z]=glass[i];
      g.box([.075,t.rise,.083],[x,y+t.rise/2,z],m.rail);
    }
    // Free-standing low planters and two occasional tables below the
    // suspended corner. Position these inside the two rail lines.
    const sign=t.index===1?1:-1;
    const side=t.half-(level?8.4:4.28)*(t.index===1?1.25:1);
    const q=shift(t.axes,-side,sign*side,sign*pi/4);
    box(q,m.bronze,[3,.41,.72],[0,y+.212,.04]);
    box(q,m.moss,[2.9,.35,.67],[0,y+.538,.043]);
    if(!level)for(const s of signs){
      const point=between(profile(t,corner+s*4.5),profile(t,corner+s*4.5,0,cut),.49);
      const f=localFace(...point,0);
      spin(f,m.rail,[0,y+.382,0],.047,.076,.75);
      spin(f,m.bronze,[0,y+.042,0],.23,.23,.062);
      spin(f,m.veneer,[0,y+.757,0],.43,.43,.061);
      for(const side of signs){
        box(f,m.veneer,[.49,.083,.5],[side*.89,y+.448,0]);
        box(f,m.bronze,[.042,.54,.48],[side*1.111,y+.676,0]);
        for(const a of signs)box(f,m.rail,[.27,.437,.038],[side*.89,y+.225,a*.207]);
      }
    }
  }
  plate(contour(t,.298),t.vent-.031,.481,m.intrados);
  plate(contour(t,.283),t.vent,.067,m.zinc);
}

// One common truss carries open balustrades, an undulating crown, and
// vertical louvres. No solid wall behind the top row of fins.
export function tower(k:Port,t:Office) {
  const {panes,band,m}=k;
  const {beam,rib,finish}=frames(k,t);
  const line=contour(t),edge=loop(line);
  const stop=t.vent-2*t.rise;
  const bands=t.floors-4;
  panes(edge,deck,stop-deck,m.glass,1.499,2,bands);
  beam(line,deck-.253,.475);
  for(let j=0;j<bands;){
    const span=(bands%2===1&&!j)?1:2;
    const y=deck+j*t.rise;
    const high=y+span*t.rise;
    for(let i=0;i<t.n;i++)rib(i,y+.218,span*t.rise-.413);
    beam(line,high-.202,.412);
    j+=span;
  }
  const skip=t.index===1?t.n*.75+1.5:1.5;
  for(let i=0;i<t.n;i++) {
    const gap=Math.abs(((i-skip+t.n*1.5)%t.n)-t.n/2);
    if(gap>9)rib(i,stop+.203,t.rise*2-.409);
  }
  skyTerrace(k,t);
  beam(line,t.vent-.237,.451,.68);
  const rel=(i:number)=>t.ridge-.192-1.39*Math.sin(4*pi*(i-1)/t.n)**2;
  beam(line,line.map((_,i)=>rel(i)),.192,.91);
  for(let i=0;i<t.n;i++)rib(i,t.vent+.204,rel(i)-t.vent-.194,true);
  band(loop(contour(t,-.09)),t.vent,1.269,m.shadow);
  k.rail(loop(contour(t,-.21)),t.vent+1.237,false,.944);
  band(loop(contour(t,.655)),t.vent-.43,.074,m.strip);
  finish();
  facadeDetails(k,t,stop,bands);
  plant(k,t);
}
