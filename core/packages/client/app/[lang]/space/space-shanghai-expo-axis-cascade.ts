import type { Vec3 } from './space-state';
import type { Gallery } from './space-shanghai-expo-axis-gallery';
import { palm } from './space-shanghai-expo-axis-gardens';
import { around, drum, join, lift, lower, mix, promenade, tau } from './space-shanghai-expo-axis-kit';

// The central water feature is distinct from the six upturned cones.
// A net roof and a tropical cascade are attested in the post-Expo fit-out.
// https://ep.shxwcb.com/2021/10/19/20211019-16-4_20211019010028.html
const centre=519;
const pond=lower+.344;
function pool({m}:Gallery) {
  const loop=(h:number,r:number)=>around(48,t=>[(9.62+r)*Math.cos(t),h,centre+(14.92+r)*Math.sin(t)]);
  const foot=loop(lower,.12),base=loop(pond+.185,.13),lip=loop(pond+.226,.033);
  const inner=loop(pond+.226,-.381),water=loop(pond,-.381);
  join(m.tile,foot,base);
  join(m.bronze,base,lip);
  join(m.dark,lip,inner);
  join(m.dark,inner,water);
  for(let i=0;i<water.length;i++)m.water.triangle([0,pond,centre],water[(i+1)%water.length],water[i]);
  m.warm.chain(loop(lower+.121,.149),.065,4,true);
  // Low granite islands stand clear of the fan of fountain nozzles.
  for(const d of [-1,1]){
    const x=5.92*d;
    drum(m.tile,x,519.8,[[lower,1.19],[pond+.562,1.441],[pond+.684,1.321]],12,true);
    drum(m.dark,x,519.8,[[pond+.674,1.139],[pond+.793,1.174]],12,true);
  }
}

function dome({m}:Gallery) {
  const n=32;
  const hoop=(r:number,y:number)=>around(n,t=>[10.026*r*Math.cos(t),promenade+y,centre+15.213*r*Math.sin(t)]);
  const rings=[hoop(1,.15),hoop(.936,1.492),hoop(.786,2.71),hoop(.597,3.438),
    hoop(.37,3.884),hoop(.135,4.115)];
  for(const [j,b] of rings.entries()) {
    const a=rings[j-1];
    m.trim.chain(b,j===0?.198:.082,4,true);
    if(j===0) continue;
    join(m.glass,a,b);
    for(let i=0;i<n;i++){
      if(i%2===0)m.pearl.strut(a[i],b[i],.12,4,.179);
      const h=(i+j)%2===0?i:(i+1)%n, k=(i+j)%2===0?(i+1)%n:i;
      m.bronze.strut(a[h],b[k],.064,3);
    }
  }
  const o:Vec3=[0,promenade+4.186,centre], top=rings[rings.length-1];
  for(let i=0;i<n;i++)m.glass.triangle(o,top[i],top[(i+1)%n]);
  m.warm.chain(rings[0].map(p=>lift(p,-.108)),.096,4,true);
  // Paired branching supports grow from the stone islands through all
  // three open levels. Secondary forks seat on the roof's perimeter ring.
  for(const d of [-1,1]){
    const x=d*5.92,a:Vec3=[x,pond+.712,519.8],b:Vec3=[x*1.123,-2.913,519.419];
    m.timber.strut(a,b,.544,8);
    for(const k of [-1,1]){
      const c:Vec3=[x*1.19,2.681,519+k*4.04];
      m.timber.strut(b,c,.297,7);
      const ix=d===1?0:16;
      for (const t of [1,3,5]) {
        const end=rings[0][(ix+d*k*t+n)%n];
        const joint=mix(c,end,.564);
        m.timber.strut(c,joint,.207,7);
        m.bronze.strut(joint,end,.136,6);
        const toward=rings[0][(ix+d*k*(t+1)+n)%n];
        const junction=mix(joint,toward,.317);
        m.bronze.strut(joint,junction,.09,5);
        m.bronze.strut(junction,toward,.061,4);
      }
    }
  }
}

function weirs({m}:Gallery) {
  const levels=[pond,pond+2.44,pond+5.117,pond+8.314,pond+11.224,pond+14.062,promenade+.376];
  const spans=[0,3.51,4.193,3.886,3.193,2.752,2.34];
  const length=[0,-3.35,-.72,1.579,3.737,5.776,7.573];
  for(let j=1;j<levels.length;j++) {
    const y=levels[j],bottom=levels[j-1],z=centre+length[j];
    const w=spans[j];
    const point=(u:number,v:number,out:number):Vec3=>[w*u,v,z+out+.576*u*u+.087*Math.sin(8*u+j)];
    const band=(h:number,out:number)=>Array.from({length:17},(_,i)=>point(i/8-1,h,out));
    const head=band(y,.012),foot=band(bottom-.062,.012);
    join(m.dark,foot,head,false);
    const back=band(y, j===levels.length-1?1.46:length[j+1]-length[j]+1.234);
    join(m.water,head,back,false);
    m.cyan.chain(band(y-.128,-.027),.08,3);
    // Both side cheeks and a deep rear return close each terrace.
    for(const sign of [-1,1]){
      const a=sign===1?16:0;
      const p=head[a],q:Vec3=[p[0],p[1],centre+9.776];
      const h:Vec3=[q[0],lower,q[2]],r:Vec3=[p[0],lower,p[2]];
      m.tile.quad(p,q,h,r,0,y,q[2]-p[2],lower);
      const out: Vec3=[q[0]*1.089,y+.102,q[2]];
      m.tile.quad(p,q,out,[p[0]*1.095,y+.105,p[2]]);
    }
    if(j===levels.length-1){
      const p=head[0],q=head[16],end=centre+9.776;
      m.tile.quad([p[0],lower,end],[p[0],y,end],[q[0],y,end],[q[0],lower,end],p[0],lower,q[0],y);
    }
    // Ribbons spread before landing. Each waterfall has a separate lip,
    // blue light channel and a wash of smaller white jets at the base.
    for(let i=0;i<13;i++) {
      const u=(i-6)/7.4+Math.sin(i*5+j)*.022;
      const t=i%3===1?.071:.052;
      const trace=(offset:number)=>Array.from({length:7},(_,q)=>{
        const f=q/6;
        const distance=.89+.19*Math.sin(j*4+i);
        const h=y+.068-(y-bottom+.057)*f*f+.196*f*(1-f);
        return point(u+offset*(1+.179*f),h,-.043-distance*f);
      });
      const a=trace(-t),b=trace(t);
      join(i%5?m.water:m.foam,a,b,false);
      m.foam.chain(a,.035,3);
      const tail=mix(a[6],b[6],.5);
      const splash=around(5,(a,l)=>[tail[0]+.254*Math.cos(a),
        tail[1]+.063+.061*Math.sin(3*l+j),tail[2]+.43*Math.sin(a)]);
      for(let q=0;q<5;q++)m.foam.triangle(tail,splash[q],splash[(q+1)%5]);
    }
  }
}
function fountain({m}:Gallery) {
  for(let i=0;i<17;i++){
    const angle=(i-8)*.172;
    const x=Math.sin(angle)*6.47,z=centre-4.03-6.679*Math.cos(angle);
    drum(m.metal,x,z,[[pond,.121],[pond+.131,.078]],7,true);
    drum(i%3===0?m.warm:m.cyan,x,z,[[pond+.022,.225],[pond+.061,.187]],8);
    const height=1.346+2.074*(1-Math.abs(i-8)/8)+.786*Math.sin(i*4.11);
    const jet=Array.from({length:11},(_,j):Vec3=>{
      const t=j/10;
      return [x*(1-t*.612),pond+.108+4*height*t*(1-t)-.117*t,z+2.47*t];
    });
    m.foam.chain(jet,.044,4);
    for(const j of [7,8,9]) {
      const p=jet[j],q=lift(p,-.065-.051*(j-7));
      m.foam.strut([p[0]+.042,p[1],p[2]+.031],[q[0]+.093,q[1],q[2]+.11],.023,3);
    }
  }
}
function planting(k:Gallery) {
  const {m}=k;
  for(const sign of [-1,1]) for(let j=0;j<4;j++) {
    const x=sign*(5.119+.472*Math.sin(j*5.55)),z=524.218+j*1.526;
    const h=3.216+(j%3)*2.746;
    drum(m.trunk,x,z,[[pond-.01,.82],[pond+.887,1.133],[pond+1.124,1.096]],8,true);
    palm(k,x,pond+1.121,z,h,1.74+.197*j);
    for(let a=0;a<23;a++){
      const p=a*tau/23+j*7;
      const tip:Vec3=[x+1.47*Math.cos(p),pond+1.171+.615*Math.sin(5*p),z+1.47*Math.sin(p)];
      const mid:Vec3=[x+.787*Math.cos(p),pond+1.822+.312*Math.sin(3*p),z+.787*Math.sin(p)];
      const o:Vec3=[x,pond+1.102,z];
      for(const d of [-1,1]){
        const edge:Vec3=[mid[0]+d*.154*Math.sin(p),mid[1]-.218,mid[2]-d*.154*Math.cos(p)];
        const leaf=a%4?m.moss:m.lime;
        leaf.triangle(o,edge,mid);
        leaf.triangle(mid,edge,tip);
      }
    }
  }
}
export function cascade(k:Gallery) {
  pool(k);
  dome(k);
  weirs(k);
  fountain(k);
  planting(k);
}
