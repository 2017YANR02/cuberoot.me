import {between,counterclockwise,front,length,scaled,sides,type Plan,type Point} from './space-shanghai-block';
import {makeMediaPort,pavement,type MediaPortKit} from './space-shanghai-media-port-kit';
import {displayBays} from './space-shanghai-media-port-retail';
import {exteriorFinish} from './space-shanghai-finishes';
import type {ShanghaiSite} from './space-shanghai-lujiazui';
import type {Font} from 'three/addons/loaders/FontLoader.js';
import type {Vec3} from './space-state';

// Exhibition and television studios L2 and L3. The two halls turn inwards
// to face a sheltered passage. A folded, opaque cloak keeps direct light
// out of each production volume. Vertical seams follow the folds. Their
// pitch, chamfers and parapet rake are estimated from the CNR oblique.
const theatreWest=865171643,theatreEast=865171642;
const lo=[8.26,10.6,12.96,8.72,9.38];
const hi=[41.09,46.99,39.8,43.13,41.44];
const ledge=8.16,roof=37;

function hall(k:MediaPortKit,way:number,font:Font) {
  const {m,finish,slab,outline,strip,batch}=k, east=way===theatreEast;
  const plan=counterclockwise(outline(way));
  if(plan.length!==5)throw Error('Review the Media Port exhibition centre chamfers');
  const c:Point=east?[-140,65]:[-194.8,72];
  const metal=(name:string,tint:number,light:number)=>batch(
    exteriorFinish(finish('Studio '+name,tint,.4,.38,light),'aluminium'));
  const gold=metal('Satin gold',0xcba45a,.235), pale=metal('Champagne',0xf0d08c,.314);
  const amber=metal('Folded return',0x9b6a31,.15);
  const key=metal('Seamed joint',0xad813c,.19);
  const foot=scaled(plan,.968,c);
  slab(m.dark,plan,.04,pavement+.015);
  sides(foot,(a,b,i,w)=>{
    const f=front(a,b),r=w/2;
    if(i===(east?1:2)||i===(east?3:1)){
      displayBays(k,f,w,pavement+.015,ledge-pavement-.015,12*i+3,i===(east?1:2)?[font,east?'L3':'L2']:undefined);
    }else{
      const n=Math.max(2,Math.round(w/1.58));
      strip(m.shop,f,-r,r,pavement+.015,ledge,0,1.15*i,0,n*1.45,6);
      strip(m.base,f,-r,r,pavement+.015,pavement+.21,.038);
      strip(m.dark,f,-r,r,ledge-1.26,ledge,.07);
      strip(m.light,f,-r,r,ledge-1.306,ledge-1.248,.088);
      for(let j=0;j<n;j++){
        const u=r-j*w/n;
        m.sill.strut(f(u,pavement+.015,.049),f(u,ledge,.049),.078);
        if(j%3===2){
          m.copper.strut(f(u,pavement+.015,.148),f(u,ledge,.148),.194);
          m.copper.strut(f(u,ledge-.62,.141),f(u,ledge,1.17),.144);
        }
      }
    }
  });
  slab(m.reveal,scaled(plan,1.021,c),ledge-.176,ledge);
  // Staggered bevel widths leave both the long facets and the narrower
  // alternating faces readable when viewed diagonally from the avenue.
  const ring=(top:boolean)=>{
    const points:Vec3[]=[];
    for(let i=0;i<5;i++) {
      const j=east?i:4-i;
      const scale=(top?[1.15,1.224,1.084,1.047,1.08]:[.94,.985,.96,1.028,1.064])[j];
      const p=between(c,plan[i],scale),y=(top?hi:lo)[j];
      for(const sign of [-1,1]){
        const next=plan[(i+sign+5)%5],len=length(plan[i],next);
        const t=(top===(j%2===0))?.038:.232;
        const cut=Math.min(.34,t*(sign<0?1.24:.78)*Math.min(len,24)/len);
        const [x,z]=between(p,between(c,next,scale),cut);
        points.push([x,y,z]);
      }
    }
    return points;
  };
  const top=ring(true),bottom=ring(false);
  const mix=(a:Vec3,b:Vec3,t:number):Vec3=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  const inset=([x,y,z]:Vec3,d:number,h=y):Vec3=>[x+d*(c[0]-x),h,z+d*(c[1]-z)];
  const rim=top.map(v=>inset(v,.029));
  // At intermediate heights a splayed facet is still well inside its
  // top outline. Trim the roof at the inner intersection, not the coping.
  const kerb=bottom.map((v,i)=>inset(mix(v,top[i],(roof-v[1])/(top[i][1]-v[1])),.078));
  for(let i=0;i<10;i++) {
    const j=(i+1)%10,p=bottom[i],q=bottom[j],a=top[i],b=top[j];
    const row=i%2===1;
    const n=Math.max(1,Math.round(.5*(Math.hypot(q[0]-p[0],q[2]-p[2])+Math.hypot(b[0]-a[0],b[2]-a[2]))/.571));
    // Continuous folded cladding, no coplanar overlays. The two narrow
    // flutes at the seam are part of the wall. Diffuse tones keep detail
    // visible at distance without outlining hundreds of bright needles.
    let prev=p,head=a;
    for(let b0=0;b0<n;b0++) {
      const section=(s:number,d:number,tint:typeof gold)=>{
        const u=(b0+s)/n;
        const foot=inset(mix(p,q,u),d),up=inset(mix(a,b,u),d);
        tint.quad(prev,head,up,foot,b0*.57,prev[1],u*n*.57,head[1]);
        prev=foot;head=up;
      };
      section(.817,-.0018,row?(b0%17===4?key:gold):(i%4===0?pale:amber));
      section(.914,.00117,row?key:gold);
      section(1,0,row?gold:pale);
    }
    m.copper.strut(a,b,.149);
    m.copper.strut(p,q,.129);
    m.dark.quad(inset(p,.058,ledge),p,q,inset(q,.058,ledge));
    m.copper.quad(a,rim[i],rim[j],b);
    m.vent.quad(rim[i],kerb[i],kerb[j],rim[j]);
    m.light.strut(inset(p,.012,p[1]-.061),inset(q,.012,q[1]-.061),.067);
    if(!row)m.copper.strut(p,a,.105);
  }
  const lower=bottom.map(([x,,z]):Point=>between([x,z],c,.057));
  slab(m.reveal,lower,ledge-.02,ledge+.112);
  const upper=kerb.map(([x,,z]):Point=>[x,z]);
  slab(m.base,upper,roof-.181,roof);
  const plant=scaled(upper,.72,c);
  slab(m.vent,plant,roof,roof+1.32);
  slab(m.reveal,plant,roof+1.32,roof+1.375);
  for(let i=0;i<3;i++){
    for(let j=0;j<2;j++){
      const u=c[0]+(i-1)*5.4,v=c[1]+(j-.5)*4.05;
      const box:Plan=[[u-2.29,v-1.61],[u+2.29,v-1.61],[u+2.29,v+1.61],[u-2.29,v+1.61]];
      slab(m.sill,box,roof+1.375,roof+2.11);
      for(const d of [-1.078,1.078]){
        k.drum(m.dark,[u+d,v],roof+2.11,roof+2.31,.919);
        k.drum(m.vent,[u+d,v],roof+2.31,roof+2.4,.35);
      }
    }
  }
  for(let i=0;i<4;i++) {
    const x=c[0]+(i-1.5)*5;
    m.sill.strut([x,40,c[1]-5],[x,40,c[1]+5],.18);
    for(const z of [-5,5]){
      m.sill.strut([x,38.375,c[1]+z],[x,40,c[1]+z],.15);
      if(i<3)m.sill.strut([x,40,c[1]+z],[x+5,40,c[1]+z],.16);
    }
  }
  for(const batch of [gold,pale,amber,key])batch.flush();
}

export const mediaStudios:ShanghaiSite={
  key:'westBundMediaStudios',ways:[theatreWest,theatreEast],
  build(lots,material,font){
    const k=makeMediaPort('L2 L3 studios',lots,material);
    hall(k,theatreWest,font);
    hall(k,theatreEast,font);
    return k.complete();
  }
};
