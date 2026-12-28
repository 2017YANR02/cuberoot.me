import { localFace } from './space-shanghai-block';
import { DEG, ellipse, level, mix, radial, span, type Arena, type Skin } from './space-shanghai-expo-arena-kit';
import type { Vec3 } from './space-state';

export const drum = (a:number)=>ellipse(a,57.7,44.5,2.63);
export const spring = 10.19;

// The roof and the underside are independently skinned. At the waist they
// open out around the outdoor gallery: neither a glazed solid nor a torus.
function shell(k:Arena,roof:boolean) {
  const {m,tri,radius,band}=k;
  const n=roof?120:180, rows=roof?18:17;
  const section=(a:number,t:number):Vec3=>{
    if(roof) {
      const d=1-t*.96;
      return radial(a,(radius(a)-.34)*d,level.roof-(level.roof-level.eave)*d*d);
    }
    const r=drum(a);
    return radial(a,r+(radius(a)-r)*t,spring+(22.92-spring)*(.348*t+.652*t*t));
  };
  // The dark recessed skin is visible only in the fine joints. Constellation
  // lights and vent grilles replace individual panels with perforated ones.
  const recess=(p:Vec3,h:number):Vec3=>[p[0],p[1]+(roof?-h:h),p[2]];
  function tile(mat:Skin,a:Vec3,b:Vec3,c:Vec3,id:number) {
    const o=mix(mix(a,b,.5),c,1/3), shortest=Math.min(span(a,b),span(b,c),span(c,a));
    const gap=Math.min(.044,(roof?.052:.044)/shortest);
    const aa=mix(a,o,gap), bb=mix(b,o,gap), cc=mix(c,o,gap);
    if (id%29!==0 || shortest<1.38) {
      tri(mat,aa,bb,cc); return;
    }
    const edge=[aa,bb,cc], bore=Math.min(.48,shortest*(id%7===0?.173:.109));
    const cut=(p:Vec3)=>mix(o,p,bore/span(p,o));
    const lamp=id%5===0?(roof?m.ice:m.white):m.graphite;
    for(let i=0;i<3;i++) {
      const u=edge[i],v=edge[(i+1)%3],l=cut(u),r=cut(v),mid=cut(mix(u,v,.5));
      tri(mat,u,v,mid); tri(mat,u,mid,l); tri(mat,v,r,mid);
      const h=recess(o,.049);
      tri(lamp,l,mid,h); tri(lamp,mid,r,h);
    }
  }
  // Coarser, inset liners catch the reveals between panels. The offset
  // clears both the inner and outer chords without duplicating the skin.
  const backing=roof?m.trim:m.shade;
  const count=roof?9:10;
  for(let i=0;i<count;i++) {
    const at=(a:number,t:number)=>recess(section(a,t/count),roof?.185:.213);
    band(backing,a=>at(a,i),a=>at(a,i+1),roof?6:4);
  }
  const pitch=360/n;
  for(let j=0;j<rows;j++) {
    const low=(i:number)=>section((i+.5*(j%2))*pitch,j/rows);
    const high=(i:number)=>section((i+.5*((j+1)%2))*pitch,(j+1)/rows);
    for(let i=0;i<n;i++) {
      const a=low(i),b=high(i),c=high(i+1),d=low(i+1);
      const shade=roof?m.pearl:m.silver;
      const seed=(i*97+j*73+i*j*17+11)%9973;
      if(j%2) { tile(shade,a,b,c,seed); tile(shade,a,c,d,seed+13); }
      else { tile(shade,a,b,d,seed); tile(shade,d,b,c,seed+13); }
    }
  }
  if (roof) {
    for(let i=0;i<n;i++) tri(m.pearl,section(i*pitch,1),[0,level.roof,0],section((i+1)*pitch,1));
  }
}

// The pale, splayed service cores emerge through dark oval reveals in
// the underside. Outside their footprint the plaza remains open.
function pods(k:Arena) {
  const {band,m,quad,radius}=k;
  for(const a of [24,43,117,151,171,229,268,310,343]) {
    const inner=drum(a)+.91;
    const [x,,z]=radial(a,inner,0);
    const frame=localFace(x,z,(a-90)*DEG);
    const base=(t:number)=>frame(3.61*Math.cos(t*DEG),level.concourse,2.59*Math.sin(t*DEG)+.5);
    const top=(t:number,extra=0)=>{
      const v=frame((4.57+extra)*Math.cos(t*DEG),0,(4.1+extra)*Math.sin(t*DEG)+5.04);
      const theta=Math.atan2(v[2],v[0])/DEG,r=drum(theta);
      const w=(Math.hypot(v[0],v[2])-r)/(radius(theta)-r);
      v[1]=spring+(22.92-spring)*(.348*w+.652*w*w)+(extra?-.074:.21);
      return v;
    };
    band(m.graphite,t=>top(t,.42),t=>top(t,.03),15);
    for(let i=0;i<24;i++) {
      const t=i*15;
      const face=i>=3&&i<9?m.teal:m.chalk;
      quad(face,base(t),top(t),top(t+15),base(t+15));
    }
    for(const t of [45,90,135]) k.beam(m.trim,base(t),top(t),.112);
  }
}

export function arenaShell(k:Arena) {
  const {m,band,rim}=k;
  shell(k,true);
  shell(k,false);
  // Stainless drip edge, illuminated fascia and the dark recessed ceiling
  // that makes the two knife edges read separately even from river level.
  const edge=(mat:Skin,y:number,d:number,y2:number,d2:number,step=2)=>
    band(mat,t=>rim(t,y,d),t=>rim(t,y2,d2),step);
  edge(m.trim,22.92,0,23.12,.074);
  edge(m.white,23.12,.074,level.terrace,.18);
  edge(m.ice,27.07,.71,27.196,.563,3);
  edge(m.trim,27.196,.563,27.38,.35,3);
  edge(m.pearl,27.38,.35,level.eave,.34,3);
  edge(m.graphite,27.07,.71,27.06,6.29,3);
  edge(m.shade,27.06,6.29,27.93,6.69,3);
  edge(m.cream,27.93,6.69,28.48,18,3);
  pods(k);
}
