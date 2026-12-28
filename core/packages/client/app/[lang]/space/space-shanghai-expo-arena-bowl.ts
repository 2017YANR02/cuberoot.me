import { localFace, roundedPlan, type Plan } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { BufferGeometry, Float32BufferAttribute, ShapeGeometry } from 'three';
import { bridgeAngle, level, mix, span, type Arena, type Skin } from './space-shanghai-expo-arena-kit';
import type { Vec3 } from './space-state';

// 22 lower and 28 upper sectors around the clear-span hall. The platforms
// are dimensioned to leave a 61 x 30 m event floor and the circulation belt.
const axis=localFace(0,0,0);
const plan=(x:number,z:number,n:number)=>roundedPlan(axis,x,z,3.14,n);
const lower=plan(50.1,36.1,22);
const upper=plan(64.7,50.7,28);
const upperWalk=plan(66.9,52.9,28);
const top=26.41;

export function plate(k:Arena,outer:Plan,y:number,mat:Skin,hole?:Plan,ceiling=false,stair?:Plan) {
  const holes=hole?[hole]:[];
  if(stair) holes.push(stair);
  const geo=new ShapeGeometry(shanghaiShape({points:outer,holes}));
  geo.rotateX(-Math.PI/2);
  if(ceiling) {
    geo.index!.array.reverse();
    geo.computeVertexNormals();
  }
  k.g.add(geo,mat,[0,y,0]);
}

export function eventFloor(k:Arena,outline:Plan) {
  plate(k,outline,level.floor,k.m.floor,lower);
  plate(k,lower,level.floor,k.m.event);
}

export function publicDeck(k:Arena,outline:Plan) {
  plate(k,outline,level.concourse,k.m.floor,lower);
  plate(k,outline,level.concourse-.28,k.m.cream,lower,true);
}

function seats(k:Arena,high:boolean) {
  const {m,tri,quad,beam}=k;
  // Shared corners and a single set of UVs keep all the chair backs
  // within the 16-bit vertex range after the exporter welds each batch.
  const backs:number[]=[],uv:number[]=[],faces:number[]=[];
  const outer=high?upper:lower,n=outer.length;
  const inner=high?plan(52.42,38.42,n):plan(32.2,18.2,n);
  const edge=plan(51.03,37.03,n);
  const start=high?19.21:level.floor;
  const rows=high?14:18;
  const rise=((high?top:level.concourse)-start)/rows;
  for(let i=0;i<n;i++) {
    const point=(j:number,t:number):Vec3=>{
      const [x,z]=inner[j%n], [u,v]=outer[j%n];
      return [x+(u-x)*t,0,z+(v-z)*t];
    };
    const line=(t:number,u:number,h:number):Vec3=>{
      const q=mix(point(i,t/rows),point(i+1,t/rows),u);
      q[1]=h;
      return q;
    };
    // Padded rear wall with a doorway at each public aisle. The dark
    // lintels pick up the entrance lights just under the first skyboxes.
    if(!high) {
      const a=level.concourse,b=10.52;
      const rear=(u:number,h:number,t=1.021)=>{
        const p=line(rows,u,h);
        return [p[0]*t,h,p[2]*t] as Vec3;
      };
      const wall=(mat:Skin,u:number,v:number,y:number,h:number,t?:number)=>
        quad(mat,rear(u,y,t),rear(v,y,t),rear(v,h,t),rear(u,h,t));
      const opening=i===5||i===11?0:.156;
      wall(m.lining,opening,1,a,b);
      wall(m.graphite,opening,1,a,a+.58,1.019);
      if(opening) {
        wall(m.lining,0,opening,a+2.54,b);
        wall(m.amber,.01,opening-.01,a+2.64,a+2.77,1.018);
        wall(m.lamp,.01,opening-.01,a+2.64,a+2.77,1.024);
      }
    }
    // Two open mouths at floor level reach the west and south foyers.
    if(!high && (i===5||i===11)) {
      for(const s of [0,1]) {
        const p=line(0,s,start),q=line(rows,s,start);
        quad(m.tread,p,q,line(rows,s,level.concourse+.62),line(0,s,start+.82));
        beam(m.trim,line(0,s,start+.89),line(rows,s,level.concourse+.7),.081);
      }
      const a=level.concourse;
      quad(m.glass,line(rows,0,a),line(rows,0,a+1.13),line(rows,1,a+1.13),line(rows,1,a));
      beam(m.trim,line(rows,0,a+1.14),line(rows,1,a+1.14),.082);
      continue;
    }
    const aisle=.125;
    for(let row=0;row<rows;row++) {
      const h=start+rise*row;
      const between=(mat:Skin,t:number,y:number,u:number,y2:number,left:number,right:number)=>
        quad(mat,line(t,left,y),line(t,right,y),line(u,right,y2),line(u,left,y2));
      // Each row has a continuous folding support, separated chair backs,
      // and an independent aisle of two or three climbable stairs.
      const height=h+rise+.448;
      between(m.tread,row,h,row,height-.08,aisle,1);
      between(m.seatTop,row,height-.08,row+.58,height,aisle,1);
      between(m.black,row+.58,height,row+1,h+rise,aisle,1);
      const count=Math.max(1,Math.round(span(line(row+.58,aisle,h),line(row+.58,1,h))/.594));
      const pitch=(1-aisle)/count;
      for(let seat=0;seat<count;seat++) {
        const u=aisle+pitch*seat;
        const j=backs.length/3;
        backs.push(...line(row+.56,u+.03*pitch,height-.052),...line(row+.56,u+.97*pitch,height-.052),
          ...line(row+.673,u+.922*pitch,height+.423),...line(row+.673,u+.078*pitch,height+.423));
        uv.push(0,0,1,0,.95,1,.05,1);
        faces.push(j,j+1,j+3,j+3,j+1,j+2);
      }
      const steps=high?3:2;
      for(let s=0;s<steps;s++) {
        const t=row+s/steps,h0=h+s*rise/steps,h1=h0+rise/steps;
        between(row%4===0&&s===0?m.lamp:m.shade,t,h0,t,h1,0,aisle);
        between(m.tread,t,h1,t+1/steps,h1,0,aisle);
      }
      // End grain at the edge of the fold-up deck, visible from the aisle.
      for(const u of [aisle,1]) {
        tri(m.shade,line(row,u,h),line(row,u,height-.08),line(row+.58,u,height));
        tri(m.shade,line(row,u,h),line(row+.58,u,height),line(row+1,u,h+rise));
      }
    }
    if(high) {
      const guard=(j:number,h:number):Vec3=>[edge[j%n][0],h,edge[j%n][1]];
      quad(m.glass,guard(i,start),guard(i,start+1.04),guard(i+1,start+1.04),guard(i+1,start));
      beam(m.trim,guard(i,start+1.068),guard(i+1,start+1.068),.052);
    }
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(backs,3));
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  k.g.add(geometry,m.seat);
}

function suites(k:Arena) {
  const {quad,m,beam}=k;
  const front=plan(50.6,36.6,41),back=plan(52.84,38.84,41);
  const v=(i:number,h:number,d=0):Vec3=>{
    const [x,z]=front[i%41], [u,w]=back[i%41];
    return [x+(u-x)*d,h,z+(w-z)*d];
  };
  for(let i=0;i<41;i++) {
    for(const [y,end] of [[10.52,14.62],[14.62,19.21]]) {
      const face=(mat:Skin,a:number,b:number,d=0,e=d)=>
        quad(mat,v(i,a,d),v(i+1,a,d),v(i+1,b,e),v(i,b,e));
      face(m.graphite,y,y+.18);
      face(i%5===0?m.ice:y>14?m.blue:m.white,y+.18,y+.58);
      face(m.shade,y+.58,y+.69);
      face(m.bronze,y+.69,y+1.33);
      face(m.glass,y+1.33,end);
      face(m.cream,y+.69,y+.69,0,1);
      face(m.black,end,end,1,0);
      face(i%4===0?m.shade:m.cream,y+.69,end,1);
      face(i%3===1?m.amber:m.lamp,end-.51,end-.43,.61);
      face(m.bronze,y+1.63,y+1.8,.74);
      quad(m.shade,v(i,y+.69),v(i,y+.69,1),v(i,end,1),v(i,end));
      quad(m.trim,v(i,y+1.33),v(i,end),v(i,end,.091),v(i,y+1.33,.091));
    }
    const half=mix(v(i,11.92),v(i+1,11.92),.5);
    beam(m.trim,half,[half[0],14.62,half[2]],.06);
  }
  plate(k,plan(52.84,38.84,41),10.52,m.black,front,true);
  plate(k,plan(52.42,38.42,28),19.21,m.shade,front);
}

// Pass over the sloped lower shell to the back of the 5F seating.
// The rear aisle is above the restaurant floor. Form the short rise in
// the centre of the bridge so both doors have level approaches.
function upperPassage(k:Arena) {
  const {rim,quad,m}=k;
  const start=level.dining;
  const left=rim(bridgeAngle-1,start,15),right=rim(bridgeAngle+1,start,15);
  const [x,z]=upperWalk[0],[u,v]=upperWalk[1];
  const back=(s:number,h:number,d=0):Vec3=>[x+(u-x)*s-d,h,z+(v-z)*s];
  const a=(left[2]-z)/(v-z),b=(right[2]-z)/(v-z);
  for (const [l,r] of [[0,a],[b,1]]) {
    quad(m.black,back(l,top),back(r,top),back(r,30.21),back(l,30.21));
    quad(m.ice,back(l,27.08,.071),
      back(r,27.08,.071),
      back(r,27.19,.071),
      back(l,27.19,.071));
  }
  quad(m.black,back(a,top+3.11),back(b,top+3.11),back(b,30.21),back(a,30.21));
  const p=(t:number,s:number,h:number)=>{
    const q=mix(mix(left,right,s),back(a+(b-a)*s,top),t);
    q[1]=h;
    return q;
  };
  const section=(mat:Skin,t:number,h:number,t2:number,y:number)=>
    quad(mat,p(t,0,h),p(t2,0,y),p(t2,1,y),p(t,1,h));
  section(m.floor,0,start,.36,start);
  section(m.floor,.64,top,1,top);
  section(m.graphite,0,start+3.11,0,28.43);
  for(let i=0;i<14;i++) {
    const t=.36+.02*i,h=start+(top-start)*i/14,rise=(top-start)/14;
    section(i%4===0?m.lamp:m.tread,t,h,t,h+rise);
    section(m.paving,t,h+rise,t+.02,h+rise);
  }
  for(const [l,r,h,y] of [[0,.36,start,start],[.36,.64,start,top],[.64,1,top,top]]) {
    section(m.tread,l,h+3.11,r,y+3.11);
    for(const s of [0,1]) {
      quad(m.lining,p(l,s,h-.03),p(r,s,y-.03),p(r,s,y+3.11),p(l,s,h+3.11));
      const side=s===0?.046:.954;
      quad(m.trim,p(l,side,h+.94),p(r,side,y+.94),p(r,side,y+1.01),p(l,side,h+1.01));
      quad(m.lamp,p(l,side,h+1.01),p(r,side,y+1.01),p(r,side,y+1.049),p(l,side,h+1.049));
    }
    for (const f of [.24,.74]) {
      const t=l+f*(r-l),cap=h+(y-h)*f+3.071;
      quad(m.lamp,p(t,.34,cap),p(t,.66,cap),p(t+.01,.66,cap),p(t+.01,.34,cap));
    }
  }
}

export function auditorium(k:Arena) {
  const {m,quad}=k;
  seats(k,false);
  suites(k);
  seats(k,true);
  plate(k,upperWalk,top,m.floor,upper);
  plate(k,upperWalk,30.21,m.black,undefined,true);
  upperPassage(k);
  for(let i=1;i<upperWalk.length;i++) {
    const [x,z]=upperWalk[i], [u,v]=upperWalk[(i+1)%upperWalk.length];
    quad(m.black,[x,top,z],[u,top,v],[u,30.21,v],[x,30.21,z]);
    quad(m.ice,[x*.999,27.08,z*.999],[u*.999,27.08,v*.999],[u*.999,27.19,v*.999],[x*.999,27.19,z*.999]);
  }
}
