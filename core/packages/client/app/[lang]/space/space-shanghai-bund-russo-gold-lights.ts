import type { Face, Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { arc, axis, first, pi, roomH, signs, tau, type Paint, type Room } from './space-shanghai-bund-russo-gold-kit';

export const lightAxes=[first+3.172,first+9.112];

// Suspended almond and candle glass share the same cut. The silhouette
// changes with the two offsets, keeping the bottom of a drop pointed.
function jewel(k:Room,a:Vec3,r:number,h:number,mat:Paint,n=6,b=.57,t=.825) {
  const [x,y,d]=a;
  const at=(i:number,z:number,w:number):Vec3=>[x+r*w*Math.cos(tau*i/n),y+h*z,d+r*w*Math.sin(tau*i/n)];
  const tip:Vec3=[x,y+h,d];
  for(let i=0;i<n;i++){
    const p=at(i,b,1),q=at(i+1,b,1),u=at(i,t,.67),v=at(i+1,t,.67);
    k.tri(mat,a,p,q);k.quad(mat,p,u,v,q);k.tri(mat,u,tip,v);
  }
}

function light(k:Room,a:Vec3,scale:number) {
  const {m,lathe}=k;
  const [x,y,d]=a;
  const body=(p:Plan,mat:Paint,n:number)=>
    lathe(x,y,d,p.map(([r,h])=>[r*scale,h*scale]),mat,n);
  body([[.011,-.016],[.038,.027],[.095,.056],[.096,.067],[.023,.081],[.031,.097],[.031,.158]],m.gilt,8);
  body([[.027,.157],[.026,.222],[.01,.226]],m.plaster,7);
  jewel(k,[x,y+.21*scale,d],.045*scale,.15*scale,m.lamp,7,.306,.587);
}

export function sconce(k:Room,f:Face,h:number,scale=1) {
  const {m,fan,acanthus,rod,lamps}=k;
  const at:Face=(x,y,z=0)=>f(x*scale,h+y*scale,z*scale);
  fan(at,0,-.024,.023,arc(0,-.024,.073,.165,10),m.brass,.049);
  fan(at,0,-.024,.062,arc(0,-.024,.052,.133,9),m.gilt,.036);
  rod(at(0,-.131,.069),at(0,-.133,.166),.019*scale,m.brass,5);
  for(const s of signs){
    const p:Vec3[]=[at(0,-.133,.163),at(s*.113,-.098,.195),at(s*.133,-.024,.231)];
    rod(p[0],p[1],.016*scale,m.gilt,5,.011*scale);
    rod(p[1],p[2],.011*scale,m.gilt,5,.019*scale);
    acanthus(at,[0,-.162],[s*.077,-.051],.021,.134,m.gilt,.012);
    light(k,p[2],.734*scale);
  }
  jewel(k,at(0,-.288,.162),.022*scale,.147*scale,m.crystal,5);
  lamps.push(at(0,.131,.312));
}

// Continuous gilt sweep of a glass arm. The local cross-section turns
// with the arm instead of exposing the end of each straight segment.
function scroll(k:Room,f:Face,p:Plan,r:number,mat:Paint) {
  const n=6;
  let previous:Vec3[]=[];
  for(let i=0;i<p.length;i++){
    const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],u=b[0]-a[0],v=b[1]-a[1];
    const length=Math.hypot(u,v),[x,y]=p[i];
    const ring:Vec3[]=[];
    for(let j=0;j<n;j++){
      const w=r*Math.cos(tau*j/n),z=r*Math.sin(tau*j/n);
      ring.push(f(x-v*w/length,y+u*w/length,z));
    }
    if(i)for(let j=0;j<n;j++){
      const q=(j+1)%n;
      k.quad(mat,previous[j],previous[q],ring[q],ring[j]);
    }
    previous=ring;
  }
}

export function chandelier(k:Room,d:number) {
  const {m,lathe,rod,lamps}=k;
  const y=3.107;
  lathe(axis,roomH-.109,d,[[.021,0],[.068,.016],[.082,.037],[.177,.052],[.211,.091],[.192,.129]],m.gilt,14);
  const centre=(h:number):Vec3=>[axis,y+h,d];
  rod(centre(1.646),centre(roomH-y-.072),.015,m.brass,6);
  for(let i=0;i<4;i++)jewel(k,centre(1.685+i*.124),.036,.106,i%2?m.crystal:m.gilt,6);
  lathe(axis,y,d,[[.018,.122],[.057,.177],[.034,.203],[.176,.271],[.193,.312],[.188,.338],
    [.121,.366],[.102,.443],[.118,.486],[.108,.512],[.061,.549],[.049,.73],[.121,.792],
    [.118,.834],[.043,.896],[.077,1.026],[.053,1.146],[.116,1.234],[.099,1.273],
    [.042,1.351],[.059,1.509],[.143,1.566],[.137,1.604],[.038,1.635],[.021,1.692]],m.gilt,12);
  jewel(k,centre(0),.051,.166,m.crystal,8);
  jewel(k,centre(.52),.114,.257,m.crystal,10,.392,.734);
  jewel(k,centre(.87),.103,.364,m.crystal,10,.362,.662);
  for(const tier of [0,1]){
    const n=tier?5:9;
    const end=tier?.578:.826,top=tier?1.114:.723;
    const path:Plan=tier?[[.062,.821],[.168,.86],[.25,.959],[.396,.927],[.46,.934],
      [.547,.984],[.578,1.043],[.578,top]]:[[.114,.304],[.238,.305],[.404,.298],[.568,.324],
        [.702,.39],[.79,.483],[.832,.576],[.836,.651],[.826,top]];
    for(let i=0;i<n;i++){
      const a=tau*(i+.187+tier*.312)/n;
      const f:Face=(u,h,z=0)=>[axis+u*Math.cos(a)-z*Math.sin(a),y+h,d+u*Math.sin(a)+z*Math.cos(a)];
      scroll(k,f,path,.017,m.brass);
      light(k,f(end,top),tier?.881:1);
      const pendant=(u:number,h:number,length:number)=>{
        const p=f(u,h-length);
        rod(f(u,h),p,.005,m.gilt,4);
        jewel(k,[p[0],p[1]-.143,p[2]],.037,.146,m.crystal);
      };
      if(!tier) {
        scroll(k,f,[[.322,.303],[.427,.361],[.487,.437],[.48,.517],[.434,.561],[.371,.529],[.38,.489]],.011,m.gilt);
        pendant(.582,.331,.093);
        pendant(.704,.405,.062);
        const p=f(.711,.401);
        rod(f(.123,1.565),p,.005,m.gilt,4);
        for(let j=1;j<6;j++){
          const v=f(.123+j*.098,1.565-j*.194);
          jewel(k,[v[0],v[1]-.054,v[2]],.018,.092,m.crystal,5);
        }
      }else pendant(.397,.927,.096);
      // Chains between adjacent bobeches dip below the base of each arm.
      const point=(t:number):Vec3=>{
        const b=a+tau*t/n,r=end-.024-.046*Math.sin(pi*t);
        return [axis+r*Math.cos(b),y+top-.026-.157*Math.sin(pi*t),d+r*Math.sin(b)];
      };
      for(let j=0;j<4;j++)rod(point(j/4),point((j+1)/4),.007,m.crystal,4);
      const q=point(.5);
      jewel(k,[q[0],q[1]-.125,q[2]],.024,.128,m.crystal,5);
    }
  }
  lamps.push(centre(.892),centre(1.429));
}
