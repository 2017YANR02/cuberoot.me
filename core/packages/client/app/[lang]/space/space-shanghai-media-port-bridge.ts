import type { Plan, Point } from './space-shanghai-block';
import { bridgeSeat, bridgeSeatHeight, crossingAt, crossingLength, crossingSide, upper, pavement, crossingPiers } from './space-shanghai-media-port-plan';
import type { MediaPortKit } from './space-shanghai-media-port-kit';
import type { Vec3 } from './space-state';

// sbp, Media Port Bridge on Longteng Avenue. The whole bridge is
// stationed on the 1512144625 axis. The cantilevers are 16.6/12.3 m.
// https://www.sbp.de/en/project/media-port-bridge-on-longteng-avenue/
const point=(u:number,v:number,h:number):Vec3=>{
  const [x,z]=crossingAt(u,v);
  return [x,upper+h,z];
};

function piers({m,slab}:MediaPortKit) {
  for(const {u,v,foot} of crossingPiers){
    // The southwest bearing projects beyond the base. Recess the shaft
    // onto the sidewalk, leaving the surveyed outbound cycleway clear.
    const origin=crossingAt(u,v);
    const section=(a:number,b:number,high=false):Plan=>{
      const at=(du:number,dv:number):Point=>{
        const q=crossingAt(u+du,v+dv);
        return high?q:[q[0]+foot[0]-origin[0],q[1]+foot[1]-origin[1]];
      };
      return [at(-a,-b),at(a,-b),at(a,b),at(-a,b)];
    };
    slab(m.granite,section(.79,1.18),-.124,pavement+.1);
    slab(m.reveal,section(.565,.93),pavement+.1,pavement+.168);
    const low=section(.462,.835),high=section(.56,1.23,true);
    const pt=([x,z]:Point,y:number):Vec3=>[x,y,z];
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      m.hull.quad(pt(low[i],pavement+.168),pt(high[i],upper-.669),
        pt(high[j],upper-.669),pt(low[j],pavement+.168));
      m.sill.strut(pt(low[i],pavement+.168),pt(high[i],upper-.669),.052);
    }
    slab(m.sill,section(.6,1.28,true),upper-.896,upper-.58);
  }
}

function soffit({batch,finish,m}:MediaPortKit) {
  const ochre=batch(finish('Honey recesses',0xe39735,.21,.54,.31),true);
  const copper=batch(finish('Copper reveals',0xc2682f,.32,.43,.27),true);
  // The brushed ribbons over the road are staggered. The vertical return
  // of the deeper beam exposes the amber paint in adjacent wave troughs.
  const n=9;
  const station=(u:number,j:number,y:number)=>point(u,(j*2/n-1)*crossingSide(u),y);
  const level=(u:number,j:number)=>{
    const bearing=Math.min(Math.abs(u-16.6),Math.abs(u-50.4));
    return -.953+.302*Math.sin(u*.559+j*2.66)*(.41+.59*Math.min(1,bearing/4.1));
  };
  for(let i=0;i<110;i++){
    const a=i*crossingLength/110,b=(i+1)*crossingLength/110;
    for(let j=0;j<n;j++) {
      const ya=level(a,j),yb=level(b,j);
      const p=station(a,j,ya),q=station(b,j,yb),r=station(b,j+1,yb),s=station(a,j+1,ya);
      m.sill.quad(p,q,r,s,a,j,b,j+1);
      const tint=(j===0||j===n-1||j%3===1)?ochre:copper;
      const lo=j===0?-.31:level(a,j-1),hi=j===0?-.31:level(b,j-1);
      // Split the web where neighbours swap heights. No twisted quads.
      if((ya-lo)*(yb-hi)<0) {
        const t=(lo-ya)/(yb-ya+lo-hi);
        const middle=station(a+t*(b-a),j,ya+t*(yb-ya));
        tint.triangle(p,station(a,j,lo),middle);
        tint.triangle(q,station(b,j,hi),middle);
      } else tint.quad(p,station(a,j,lo),station(b,j,hi),q);
      if(j===n-1)tint.quad(s,station(a,n,-.31),station(b,n,-.31),r);
    }
  }
  ochre.flush();copper.flush();
}

function benches({m,batch,finish}:MediaPortKit) {
  const wood=batch(finish('Ash slats',0xb48a5c,.08,.57,.087));
  const frost=batch(finish('Diffusing enamel',0xc7dbe4,.13,.34,.49),true);
  for(const end of [0,1])for(const side of [-1,1]){
    // Opposed pairs of long curved glass fins shelter low timber seats.
    const at=(t:number,v:number,y:number)=>{
      const u=1.23+t*14.2;
      return point(end?crossingLength-u:u,side*(bridgeSeat(t)+v),y);
    };
    const rise=bridgeSeatHeight;
    for(let i=0;i<28;i++) {
      const a=i/28,b=(i+1)/28;
      for(const k of [-.13,.13]){
        const p=at(a,k,rise(a)),q=at(b,k,rise(b));
        m.glass.quad(at(a,k,.065),p,q,at(b,k,.065));
        m.sill.strut(p,q,.047);
        if(i%3===0)m.sill.strut(at(a,k,.027),p,.025);
      }
      frost.quad(at(a,0,.085),at(a,0,rise(a)-.076),at(b,0,rise(b)-.076),at(b,0,.085));
      m.cold.strut(at(a,0,rise(a)-.032),at(b,0,rise(b)-.032),.044);
      m.sill.strut(at(a,0,.065),at(b,0,.065),.317,4,.124);
      if(i>5&&i<22) {
        for(let j=0;j<6;j++) wood.strut(at(a,.207+.082*j,.456),at(b,.207+.082*j,.456),.073,4,.052);
        if(i%4===2) m.base.strut(at(a,.415,.009),at(a,.415,.43),.085,4,.47);
      }
    }
  }
  frost.flush();wood.flush();
}
export function mediaCrossing(kit:MediaPortKit) {
  const {m}=kit;
  piers(kit);soffit(kit);benches(kit);
  for(let i=0;i<44;i++){
    const a=i*crossingLength/44,b=(i+1)*crossingLength/44;
    const left=-crossingSide(a),right=-crossingSide(b);
    m.granite.quad(point(a,left,0),point(a,-left,0),point(b,-right,0),point(b,right,0),
      a,left,b,-right);
    for(const sign of [-1,1]){
      const p=(y:number)=>point(a,left*sign,y),q=(y:number)=>point(b,right*sign,y);
      if(sign>0)m.hull.quad(p(-.411),p(.025),q(.025),q(-.411));
      else m.hull.quad(q(-.411),q(.025),p(.025),p(-.411));
      m.glass.quad(p(.087),p(1.26),q(1.26),q(.087));
      m.sill.strut(p(-.12),p(1.27),.043);
      m.sill.strut(p(1.271),q(1.271),.061);
      m.sill.strut(p(.065),q(.065),.115);
      m.light.strut(p(-.34),q(-.34),.034);
      for(const h of [-.064,.126,1.201])m.dark.strut(point(a,(left-.049)*sign,h),point(a,(left+.049)*sign,h),.052,6);
    }
  }
  for(const u of [0,crossingLength]){
    m.reveal.strut(point(u,-9,.001),point(u,9,.001),.092,4,.015);
  }
}
