import { Plot } from './space-xuhui-plot';
import { leaf, Plants } from './space-xuhui-botany';
import { tau } from './space-xuhui-kit';
import { length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { cinema, mediaOrigin, northOffice, pavement, riverOffice, upper, wells, gardenBeds, standards } from './space-shanghai-media-port-plan';

// Raised grove and sunken, curvilinear shopping lane. The openings retain
// the same geometry as the theatre and playable plaza on both levels.
function grove(p:Plot,g:Plants,x:number,z:number,y:number,r:number,h:number,hero=false) {
  function ring(rx:number):Plan {
    return Array.from({length:24},(_,i)=>[x+rx*Math.cos(i*tau/24),z+rx*Math.sin(i*tau/24)]);
  }
  const lip=ring(r+.011);
  p.slab('liner',lip,y,y+.16);
  p.slab('precast',ring(r),y+.16,y+.44);
  p.slab('verge',ring(r-.07),y+.44,y+.459);
  p.line('honey',lip,y+.122,.045,.039,true);
  for(let j=0;j<3;j++)p.line('plank',ring(r+j*.094).slice(1,11),y+.46,.089,.059);
  g.tree(hero?'camphor':'lime',x,y+.446,z,h,.341*h,false,hero);
  for(let i=0;i<10;i++){
    const a=tau*(i+p.random()*.2)/10,d=r*(.351+p.random()*.339);
    const u=x+d*Math.cos(a),v=z+d*Math.sin(a);
    g.bush(u,y+.448,v,.383,.351+p.random()*.195,i%5===0);
    if(i%2===1)g.tuft(leaf.verbena,u,y+.611,v,.356,.496,3);
  }
}
function bollard(p:Plot,x:number,z:number,y:number) {
  p.lathe('ink',x,z,[[.11,y],[.11,y+.041],[.076,y+.046],[.076,y+.687],[.032,y+.69]],8);
  p.lathe('honey',x,z,[[.079,y+.525],[.079,y+.594]],8);
}
function featurePath(p:Plot,g:Plants) {
  for(const [i,eye] of wells.entries()){
    // Ground-floor gardens admit light without capping the arcade.
    const [x,z]=eye.reduce<Point>((r,a)=>[r[0]+a[0]/eye.length,r[1]+a[1]/eye.length],[0,0]);
    const ring=(k:number):Plan=>eye.map(([u,v])=>[x+(u-x)*k,z+(v-z)*k]);
    const inner=ring(.57);
    p.slab('slate',inner,pavement,pavement+.239);
    p.slab('turf',ring(.542),pavement+.239,pavement+.279);
    p.line('precast',inner,pavement+.261,.281,.084,true);
    for(const d of [-1,1])g.tree(d>0?'lime':'camphor',x+d*3.18,pavement+.277,z-.42*d,6.44+1.4*i,2.57);
    for(let j=0;j<16;j++){
      const [u,v]=inner[Math.round(j*inner.length/16)];
      g.bush(u*.79+x*.21,pavement+.274,v*.79+z*.21,1.09,.59+p.random()*.195,j%4===0);
    }
    for(const [level,y] of [pavement,upper].entries()){
      for(const d of [1.07,1.11,1.305]){
        const line=ring(d);
        p.line(d===1.11?'zinc':'seam',line,y+.004,.048,d===1.11?.009:.008,true);
      }
      if(level===1)for(const d of [-1,1]) {
        const a=x+6.9*d,b=z+8.375*d;
        if(i!==2||d<0)bollard(p,a,b,y);
      }
    }
  }
  for(const [x,z,r,h] of gardenBeds){
    grove(p,g,x,z,upper,r,h,x===-38.43||x===16.6);
  }
  // The planted ends of the platform face the large steps and river.
  for(const [x,z] of [[78.21,-12.1],[76.2,-8.46],[72.1,-2.75],[69,5.65],[63.43,7.89],
    [65.61,33.44],[63.91,38.31],[64.2,43.59],[62.14,48.08],[61.12,51.59]]) {
    p.slab('silver',[[x-.78,z-.78],[x+.78,z-.78],[x+.78,z+.78],[x-.78,z+.78]],upper,upper+.68);
    g.bush(x,upper+.677,z,.974,.758,Math.cos(z)>.31);
    g.tuft(leaf.panicle,x,upper+.713,z,.762,1.17);
  }
  for(let i=0;i<10;i++)bollard(p,76.1-i*.528,1.95+i*1.34,upper);
}
// The glazed veranda cantilevers from the long shop windows along the
// two inner faces. Close-spaced aluminium battens taper around the bends.
function awning(p:Plot,plan:Plan,sign:number) {
  for(let i=1;i<plan.length;i++){
    const a=plan[i-1],b=plan[i],n=Math.ceil(length(a,b)/.712);
    const line=(t:number,y:number,d:number):[number,number,number]=>[a[0]+(b[0]-a[0])*t,upper+y,a[1]+(b[1]-a[1])*t+sign*d];
    for(const d of [.03,.56,1.07,1.58,2.12,2.66])p.beam('zinc',line(0,3.88,d),line(1,3.88,d),.073,4,.117);
    p.beam('honey',line(0,3.823,2.68),line(1,3.823,2.68),.045,4,.038);
    p.beam('silver',line(0,3.947,2.73),line(1,3.947,2.73),.119,4,.209);
    for(let j=0;j<n;j++){
      const t=j/n;
      p.beam('ink',line(t,3.779,-.82),line(t,3.779,2.712),.066,4,.117);
      if(j%5===0)p.beam('steel',line(t,4.737,-.51),line(t,3.954,2.56),.044,6);
    }
  }
}
function flags(p:Plot) {
  // Low parapet lighting all the way to the pier.
  for(const [x,z] of standards) {
    p.taper('ink',[x,upper,z],[x,upper+4.11,z],.121,.075,7);
    p.box('slate',x,upper+4.11,z,.871,.107,.244);
    p.box('honey',x,upper+4.057,z,.708,.028,.186);
    p.box('steel',x+.341,upper+3.87,z,.625,.043,.055);
    p.box('steel',x+.341,upper+1.948,z,.625,.043,.055);
    p.box(z>0?'azure':'rust',x+.349,upper+2.91,z,.572,1.889,.019);
    for(let i=-3;i<=3;i++) {
      const l=.54+.31*Math.cos(i+z);
      p.box('chalk',x+.349+i*.059,upper+2.89,z,.027,l,.023);
    }
  }
}
export const mediaGarden:ShanghaiSite={
  key:'westBundMediaGarden',ways:[],requires:[cinema,northOffice,riverOffice],
  build(_lots,material,font) {
    const p=new Plot(material,font,0,0,'CMG upper promenade').palette(),g=new Plants(p);
    featurePath(p,g);
    awning(p,[[-77,3.51],[-68,1.1],[-63,-1.6],[-57,-6.1],[-53,-8.1],[-48,-7.97],[-42,-6],[-30,-4.02],[-24,-4.71]],1);
    awning(p,[[-73,37.54],[-61,37.27],[-53,38.93],[-45,41.27],[-39,40.63],[-33,36.4],[-27,32.34],[-21,30.12],[-15,28.81]],-1);
    flags(p);
    g.flush();
    const result=p.finish();
    result.position.set(mediaOrigin[0],-.65,mediaOrigin[1]);
    return result;
  },
};
