import { ShapeUtils, Vector2 } from 'three';

import { between, counterclockwise, front, length, scaled, wordmark, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { cinema, makeMediaPort, pavement, upper, type MediaPortKit } from './space-shanghai-media-port-kit';
import { boxOffice, bridgePath, forecourt, foyer, plaza, upperEast, upperNorth, upperSouth, wells, lowerColumns } from './space-shanghai-media-port-plan';
import { gateAccess, theatreAccess } from './space-shanghai-media-port-stair';
import { mediaCrossing } from './space-shanghai-media-port-bridge';
import { portDisplay } from './space-shanghai-media-port-display';
import type { Vec3 } from './space-state';
import type { Font } from 'three/addons/loaders/FontLoader.js';

// OSM 865171649 plus CCTV's two as-built views from the river and the
// pedestrian bridge. Each end of the X is a different width and rake.
// The eastern screens are recessed into the splayed aluminium housing.
// https://sh.cctv.cn/2020/11/30/ARTIuQk9e2nijZuKodn2NMWs201130.shtml
function airframe(kit:MediaPortKit) {
  const {m,outline,cap,finish,batch}=kit;
  const plan=outline(cinema);
  if(plan.length!==27 || length(plan[13],[65.5,-50.5])>.05)throw Error('Check the Media Port screen axes');
  const display=batch(portDisplay(finish('LED panorama',0x182946,.09,.59,.001)));
  const centre:Point=[35,-10];
  const bottom=scaled(plan,.933,centre);
  const top=scaled(plan,1.013,centre);
  const high=[25,23,23,23,23,23,26.6,26.6,25.8,25.55,25.5,25.6,26.3,30.21,30.21,27.37,25.95,25.3,25.02,24.9,24.8,24.3,24.3,23.25,23.2,23.32,25];
  const low=high.map(y=>11.18+.18*(y-23));
  const at=(i:number,y:number,t:number,out=0):Vec3=>{
    const j=(i+1)%plan.length;
    const p=between(bottom[i],top[i],y),q=between(bottom[j],top[j],y);
    const h=low[i]+y*(high[i]-low[i]),k=low[j]+y*(high[j]-low[j]);
    return front(p,q)((.5-t)*length(p,q),h+(k-h)*t,out);
  };
  const screens=[6,13,21,26];
  for(let i=0;i<plan.length;i++) {
    const j=(i+1)%plan.length,w=length(top[i],top[j]);
    if(screens.includes(i)){
      const l=.88/w,r=1-l,h=high[i]-low[i],s=.72/h;
      const frontCorners=[at(i,0,0),at(i,1,0),at(i,1,1),at(i,0,1)];
      const rim=[at(i,s,l),at(i,1-s,l),at(i,1-s,r),at(i,s,r)];
      const recess=rim.map((_,k)=>at(i,k===1||k===2?1-s:s,k>1?r:l,-.58));
      const picture=rim.map((_,k)=>at(i,k===1||k===2?1-s-.013:s+.013,k>1?r-.19/w:l+.19/w,-.57));
      for(let k=0;k<4;k++){
        const next=(k+1)%4;
        m.hull.quad(frontCorners[k],frontCorners[next],rim[next],rim[k]);
        m.sill.quad(rim[k],rim[next],recess[next],recess[k]);
        m.reveal.quad(recess[k],recess[next],picture[next],picture[k]);
      }
      display.quad(picture[0],picture[1],picture[2],picture[3],1,0,0,1);
      m.cold.chain(rim,.036,4,true);
    } else {
      const panels=Math.max(1,Math.round(w/1.28));
      for(let k=0;k<panels;k++) {
        const a=k/panels,b=(k+1)/panels;
        m.hull.quad(at(i,0,a),at(i,1,a),at(i,1,b),at(i,0,b),a*w,0,b*w,high[i]-low[i]);
        m.base.quad(at(i,0,a,.012),at(i,1,a,.012),at(i,1,a+.019/w,.012),at(i,0,a+.019/w,.012));
      }
      for(let s=1;s<5;s++){
        const d=s/5;
        m.sill.quad(at(i,d,0,.014),at(i,d+.00175,0,.014),at(i,d+.00175,1,.014),at(i,d,1,.014));
      }
    }
    m.sill.strut(at(i,1,0),at(i,1,1),.139);
    m.reveal.strut(at(i,0,0),at(i,0,1),.192);
    m.light.strut(at(i,.005,0,.062),at(i,.005,1,.062),.062);
  }
  display.flush();
  cap(m.hull,top,high);
  cap(m.base,bottom,low,false);
  // The exhaust grilles are seated on the folded roof. Intersect roof
  // triangles instead of assuming a flat slab through the waist of the X.
  const deck=top.map(([x,z],i):Vec3=>[x,high[i],z]);
  for(const {x,z,h} of roofIntakes(deck)) {
    kit.g.box([.76,.17,2.51],[x,h+.06,z],m.sill.material);
    kit.g.box([.628,.037,2.29],[x,h+.157,z],m.reveal.material);
    for(let i=-4;i<=4;i++)kit.g.box([.62,.042,.066],[x,h+.185,z+i*.245],m.vent.material);
  }
}

function roofIntakes(deck:Vec3[]) {
  const rows:{x:number;z:number;h:number}[]=[];
  // Ray intersections with the exported cap use its very same triangulation.
  const faces=ShapeUtils.triangulateShape(deck.map(([x,,z])=>new Vector2(x,z)),[]);
  for(let i=0;i<11;i++) {
    const x=23+2.34*i,z=-12.5-.2*i;
    for(const [a,b,c] of faces) {
      const [x0,y0,z0]=deck[a],[x1,y1,z1]=deck[b],[x2,y2,z2]=deck[c];
      const den=(z1-z2)*(x0-x2)+(x2-x1)*(z0-z2);
      if(Math.abs(den)<1e-5)continue;
      const u=((z1-z2)*(x-x2)+(x2-x1)*(z-z2))/den;
      const v=((z2-z0)*(x-x2)+(x0-x2)*(z-z2))/den;
      if(u>=0&&v>=0&&u+v<=1) {
        rows.push({x,z,h:y0*u+y1*v+y2*(1-u-v)});
        break;
      }
    }
  }
  return rows;
}

function shopfront(kit:MediaPortKit,ring:Plan,start:number,end:number) {
  const {m,strip,drum}=kit;
  const plan=counterclockwise(ring);
  for(let i=0;i<plan.length;i++){
    const a=plan[i],b=plan[(i+1)%plan.length],w=length(a,b),f=front(a,b);
    const n=Math.max(1,Math.round(w/1.61)),pitch=w/n;
    strip(m.shop,f,-w/2,w/2,start,end,0,0,0,n,1);
    strip(m.dark,f,-w/2,w/2,start,start+.18,.048);
    strip(m.reveal,f,-w/2,w/2,end-.78,end,.044);
    strip(m.light,f,-w/2,w/2,end-.82,end-.765,.074);
    for(let j=0;j<n;j++) {
      const u=w/2-j*pitch;
      m.sill.strut(f(u,start,.038),f(u,end,.038),.078);
      if(j%6===3) {
        const [x,,z]=f(u,0,.23);
        drum(m.sill,[x,z],start,end,.168);
      } else if (j%6===1&&j+1<n) {
        m.dark.strut(f(u,start+3,.084),f(u-pitch*2,start+3,.084),.096);
        for(const sign of [-1,1]){
          const handle=u-pitch+.122*sign;
          m.sill.strut(f(handle,start+.78,.124),f(handle,start+1.86,.124),.045,6);
          for(const yr of [.83,1.8])m.sill.strut(f(handle,start+yr),f(handle,start+yr,.124),.038);
        }
      }
    }
  }
}

function concourse(kit:MediaPortKit,font:Font) {
  const {slab,drum,m,g,strip,barrier}=kit;
  slab(m.granite,forecourt,-.128,pavement);
  slab(m.base,plaza,upper-.94,upper-.78,wells);
  slab(m.hull,plaza,upper-.78,upper-.13,wells);
  slab(m.granite,plaza,upper-.13,upper,wells);
  shopfront(kit,boxOffice,pavement,upper-.94);
  shopfront(kit,foyer,upper,12.6);
  for(const pt of [[8,-36.1],[29,-34.2],[58,-44.83],[68,-25.97],[67,-1],[9,7]] as Plan)
    drum(m.hull,pt,upper,12.16,.44);
  for (const p of lowerColumns){
    drum(m.hull,p,pavement,upper-.94,.466,16);
    drum(m.light,p,upper-1.2,upper-1.14,.48,16);
    drum(m.sill,p,pavement,pavement+.26,.486,16);
  }
  const east=front(upperEast[0],upperEast[1]);
  strip(m.reveal,east,-6.35,6.35,upper-1.86,upper-.51,.064);
  wordmark(g,east,font,'CINEMA',[0,upper-1.18,.076],6.38,.756,m.cold.material,
    {weight:0,depth:.106,spacing:.19,curveSegments:4});
  for(const ring of [upperNorth,upperEast,upperSouth])barrier(ring,upper);
  for(const eye of wells){
    const rim=[...eye,eye[0]];
    barrier(rim,upper);
    for(let i=1;i<rim.length;i++){
      const [a,b]=rim[i-1],[c,d]=rim[i];
      m.light.strut([a,upper-.163,b],[c,upper-.163,d],.067);
      m.sill.strut([a,upper-.761,b],[c,upper-.761,d],.085);
      if(i%4===2)drum(m.light,[a,b],upper-1.014,upper-.914,.112);
    }
  }
  theatreAccess(kit);
  mediaCrossing(kit);
  gateAccess(kit);
}

export const mediaCinema:ShanghaiSite={
  key:'westBundMediaCinema',ways:[cinema],walks:[bridgePath],
  build(lots,material,font) {
    const k=makeMediaPort('Riverside cinema',lots,material,true);
    airframe(k);
    concourse(k,font);
    return k.complete();
  },
};
