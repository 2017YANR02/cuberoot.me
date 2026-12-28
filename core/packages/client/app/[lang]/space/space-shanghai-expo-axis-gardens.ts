import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import type { Gallery } from './space-shanghai-expo-axis-gallery';
import { around, drum, join, promenade } from './space-shanghai-expo-axis-kit';

// The L2 promenade is open to the river at the north end. The two
// unobstructed lines x = ±26.55 m pass the off-centre sun valleys.
// https://www.sohu.com/a/242790203_100162908
const d=promenade;

export function palm({m}:Gallery,x:number,y:number,z:number,h:number,r:number,count=13) {
  const spindle=(f:number,w:number):Vec3[]=>around(7,a=>[
    x+.081*h*f*f+w*Math.cos(a),y+h*f,z+w*Math.sin(a)]);
  join(m.trunk,spindle(0,.055*h),spindle(.68,.025*h));
  join(m.trunk,spindle(.68,.025*h),spindle(1,.032*h));
  const o:Vec3=[x+.081*h,y+h,z];
  for(let i=0;i<count;i++) {
    const a=i*2.399963+z,call=i/count;
    const span=r*(1-.51*call);
    const point=(t:number,b:number):Vec3=>{
      const sine=Math.sin(a),cos=Math.cos(a);
      return [o[0]+span*t*cos-b*sine,o[1]+r*t*(1+.69*call-t*(1.44-.59*call))-.26*Math.abs(b),
        o[2]+span*t*sine+b*cos];
    };
    const side=i%3?m.moss:m.lime;
    const e=point(1,0);
    for(const s of [-1,1]) {
      const a=point(.272,s*.096*r),b=point(.686,s*.122*r);
      const mid=point(.443,0);
      side.triangle(o,mid,a);
      side.triangle(mid,b,a);
      side.triangle(mid,e,b);
    }
  }
}

function cap(part:Members,ring:Vec3[],at:Vec3){
  for(let i=0;i<ring.length;i++)part.triangle(at,ring[(i+1)%ring.length],ring[i]);
}

function sedum({m}:Gallery,x:number,y:number,z:number,r:number,scale:number,id:number) {
  const points=around(7,(a,i)=>[
    x+Math.cos(a)*r,y+r*(.357+.291*Math.cos(i*2.11+id)),z+Math.sin(a)*r*scale]);
  const colour=id%3?m.moss:m.lime;
  const p:Vec3=[x,y+r*(.782+.22*Math.cos(id)),z];
  cap(colour,points,p);
  for(let i=0;i<points.length;i++){
    const u=points[i],v=points[(i+1)%points.length];
    colour.triangle(u,[x,y-.524*r,z],v);
  }
}

function oasis(k:Gallery,hand:number,z:number,index:number) {
  const {m}=k;
  const x=hand*32.67;
  const width=3.313+(index%4)*.301, depth=9.152+(index%5)*1.163;
  const pond=index===1||index===6||index===11;
  const outline=(height:number,trim:number)=>around(26,a=>[
    x+(width+trim)*Math.cos(a)*(1+.198*Math.sin(3*a))+.522*Math.sin(a),
    d+height,z+(depth+trim)*Math.sin(a)]);
  const foot=outline(0,-.22),base=outline(.352,0),rim=outline(.436,0),inner=outline(.436,-.254);
  join(m.tile,foot,base);
  join(m.timber,base,rim);
  join(m.timber,rim,inner);
  const water=outline(.335,-.254);
  join(m.dark,inner,water);
  cap(pond?m.water:m.turf,water,[x,d+.335,z]);
  for(const a0 of [hand>0?.68:-.39,hand>0?-.601:.29]){
    const a=hand>0?Math.PI+a0:a0;
    const arc=(h:number,t:number)=>Array.from({length:6},(_,i):Vec3=>{
      const b=a+(i-2.5)*.081;
      return [x+(width+t)*Math.cos(b)*(1+.198*Math.sin(3*b))+.522*Math.sin(b),d+h,z+(depth+t)*Math.sin(b)];
    });
    join(m.timber,arc(.422,-.052),arc(.444,.628),false);
    join(m.timber,arc(.444,.628),arc(.33,.628),false);
    for(const i of [0,4]){
      const seat=arc(.394,.274)[i];
      m.dark.strut([seat[0],d,seat[2]],seat,.194);
    }
  }
  if(pond) {
    const centres=[-.6,0,.6];
    for(const sign of centres) {
      const r=sign?.621:.847;
      drum(m.tile,x+.64,z+sign*depth,[[d+.323,r],[d+.54,.94*r]],8,true);
      sedum(k,x+.64,d+.524,z+sign*depth,.653,1,index);
    }
    for(let j=0;j<4;j++) {
      const a=-.31+j*.213;
      const start:Vec3=[x-2.019,d+.317,z+a*depth],mid:Vec3=[x-1.481,d+1.42,z+a*depth+.308];
      const end:Vec3=[x-.473,d+.341,z+a*depth+.516];
      m.foam.chain(Array.from({length:7},(_,i)=>{
        const t=i/6,u=1-t;
        const value=(q:number)=>u*u*start[q]+2*t*u*mid[q]+t*t*end[q];
        return [value(0),value(1),value(2)];
      }),.062,3);
    }
  } else {
    for(let i=0;i<7;i++) {
      const shift=(i-3)*depth*.234;
      sedum(k,x+.562*Math.sin(i+z),d+.305,z+shift,1.113+.365*Math.sin(z-i),1.449,i+index);
    }
    if(index%3===0||index===4){
      palm(k,x+.4,d+.344,z-.29*depth,2.78,2.14,13);
      palm(k,x-.76,d+.344,z+.326*depth,2.16,1.82,11);
    }
  }
}

function agave({m}:Gallery,x:number,y:number,z:number,h:number) {
  for(let i=0;i<19;i++) {
    const a=i*2.39996+x+z,t=(19-i)/19;
    const p=(r:number,v:number,q:number):Vec3=>[
      x+h*(r*Math.cos(a)-q*Math.sin(a)),y+h*v,z+h*(r*Math.sin(a)+q*Math.cos(a))];
    const base=p(.036,0,0),tip=p(.784*t,1-.707*t,0),ridge=p(.418*t,.499-.195*t,0);
    const part=i%3?m.moss:m.lime;
    for(const sign of [-1,1]){
      const edge=p(.35*t,.383-.196*t,.118*sign);
      part.triangle(base,ridge,edge);
      part.triangle(ridge,tip,edge);
    }
  }
}

export function roofGardens(k:Gallery) {
  const {m}=k;
  const sites=[-18,29,83,138,201,257,329,399,468,518,583,639,706,768,834];
  for(const [j,z] of sites.entries()) for(const hand of [-1,1]){
    const v=z+hand*4.54;
    oasis(k,hand,v,j+(hand>0?2:0));
  }
  const x=32.67,z=399+4.54;
  for(let i=0;i<7;i++){
    const side=i%2?1:-1;
    agave(k,x+1.617*side,d+.344,z+(i-3)*1.786,.88+.57*Math.sin(i*.62));
  }
  for(const hand of [-1,1]){
    for(let i=0;i<35;i++) {
      const n=-23+i*24.64,s=n+24.59;
      const x=hand*37.747;
      m.dark.quad([x-.129,d+.006,n],[x-.129,d+.006,s],[x+.129,d+.006,s],[x+.129,d+.006,n],x,n,x+.258,s);
      const v=x+hand*.19;
      m.bronze.quad([v-.024,d+.006,n],[v-.024,d+.006,s],[v+.024,d+.006,s],[v+.024,d+.006,n]);
      if(i%2===1) {
        const p:Vec3=[x,d+.023,n+12.36];
        drum(m.metal,x,p[2],[[d,.19],[d+.024,.178]],8);
        drum(m.warm,x,p[2],[[d+.022,.153],[d+.026,.149]],8,true);
      }
    }
  }
}
