import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { ellipse, pair, tau, type Court } from './space-shanghai-bund-russo-hall-kit';

// Octagonal opal bowls with a dark leaded equator. From the landing the
// bottom and the sloping faces are visible together, from upstairs the cap.
export function bowl(k:Court,x:number,d:number,y:number,fixing:number,r:number) {
  const {m,round,lamps,tri,quad}=k;
  const ring=(radius:number,h:number,i:number):Vec3=>{
    const a=tau*(i+.5)/8;
    return [x+r*radius*Math.cos(a),y+r*h,d+r*radius*Math.sin(a)];
  };
  const hook:Vec3=[x,fixing-.03,d];
  round(x,fixing-.022,d,r*.24,.068,m.pewter,8);
  const lower:Vec3=[x,y-r*.16,d],upper:Vec3=[x,y+r*.798,d];
  for(let i=0;i<8;i++) {
    const a=ring(.64,-.16,i),b=ring(.64,-.16,i+1);
    const c=ring(1,.256,i),e=ring(1,.256,i+1);
    const u=ring(1,.743,i),v=ring(1,.743,i+1);
    tri(m.lamp,lower,a,b);
    quad(m.lamp,a,c,e,b); quad(m.lamp,c,u,v,e); tri(m.lamp,upper,v,u);
    // The thin straps sit on each glass plane, raised out of its surface.
    const border=(r1:number,h1:number,r2:number,h2:number)=>
      quad(m.pewter,ring(r1,h1,i),ring(r2,h2,i),ring(r2,h2,i+1),ring(r1,h1,i+1));
    border(.613,-.176,.679,-.174);
    border(1.009,.229,1.009,.283);
    border(1.012,.71,1.012,.792);
    const seam=(r0:number,h0:number,p:number,r1:number,h1:number,q:number)=>{
      const a=ring(r0,h0,p),b=ring(r1,h1,q);
      const phi=tau*(p+q+1)/16, du=-Math.sin(phi)*r*.027,dv=Math.cos(phi)*r*.027;
      const left=([x,y,z]:Vec3):Vec3=>[x-du,y,z-dv];
      const right=([x,y,z]:Vec3):Vec3=>[x+du,y,z+dv];
      quad(m.pewter,left(a),left(b),right(b),right(a));
    };
    seam(.652,-.165,i,1.012,.259,i);
    seam(1.011,.244,i,1.016,.756,i);
    seam(1.023,.25,i,1.023,.754,i+.5);
    seam(1.023,.25,i+1,1.023,.754,i+.5);
    if(!(i%2))k.g.beam(hook,ring(.97,.759,i),.012,m.pewter);
  }
  lamps.push([x,y-.13,d],[x,y+.22,d]);
}

export function sconce(k:Court,f:Face,h:number) {
  const {m,part,g,fan,lamps}=k;
  part(f,0,h-.068,.068,.123,.41,.108,m.pewter);
  fan(f,0,h-.102,.127,ellipse(0,h-.102,.097,.149,10),m.brass,.048);
  const [u,y,v]=f(0,h-.119,.236);
  k.round(u,y,v,.043,.175,m.pewter,8,.055);
  for(const s of pair) {
    const l=f(s*.116,h-.034,.235),a=f(s*.116,h+.083,.235);
    g.beam([u,y,v],l,.022,m.brass); g.beam(l,a,.025,m.brass);
    k.round(a[0],a[1]-.011,a[2],.036,.054,m.brass,8,.065);
    k.round(a[0],a[1]+.096,a[2],.098,.159,m.lamp,8,.049);
    k.round(a[0],a[1]+.02,a[2],.101,.014,m.brass,8);
  }
  lamps.push(f(0,h+.126,.25));
}
