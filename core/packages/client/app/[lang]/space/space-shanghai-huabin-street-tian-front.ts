import { between, corners, length, type Face, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { box } from './space-shanghai-huangpu-street-kit';
import { avenueKit, type AvenueKit } from './space-shanghai-huabin-street-avenue-kit';
import {
  frontDepth, frontFence, frontJog, frontKey, frontLawn, frontOrigin, frontPitch, frontRing,
  frontSlopes, frontSpan, frontTop, frontTrees, frontWay, frontYaw,
} from './space-shanghai-huabin-street-tian-front-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const pitch=3.043,eave=.213+4*pitch;
function materials(k:AvenueKit) {
  const wall=k.batch(exteriorFinish(k.finish('Ceramic facing',0xd6d7d2,.044,.813,.029),'brick'));
  const sill=k.batch(k.finish('White lintels',0xe1e0db,.112,.748,.038));
  const zinc=k.batch(k.finish('Galvanized bars',0x7b8281,.382,.444,.023));
  const roof=k.batch(exteriorFinish(k.finish('Grey roof tiles',0x514c49,.079,.759,.025),'tile'));
  return {...k,wall,sill,zinc,roof};
}
type Front=ReturnType<typeof materials>;

function condenser(k:Front,f:Face,x:number,y:number,d:number) {
  box(k.sill,f,x,y,d+.154,.791,.522,.337);
  const grille=(i:number)=>f(x-.097+.208*Math.cos(i*Math.PI/4),y+.208*Math.sin(i*Math.PI/4),d+.338);
  for(let i=0;i<8;i++)k.dark.triangle(f(x-.097,y,d+.338),grille(i),grille(i+1));
  sheet(k.frame,f,y-.039,y+.039,x-.136,x-.058,d+.349);
  for(const offset of [-.094,0,.094])sheet(k.zinc,f,y+offset-.017,y+offset+.017,x-.256,x+.062,d+.345);
  sheet(k.dark,f,y-.153,y+.154,x+.209,x+.266,d+.341);
}

function guard(m:Members,f:Face,x:number,b:number,w:number,h:number,d:number,diagonal=false) {
  for(const y of [b+.033,b+h])sheet(m,f,y-.026,y+.026,x-w/2,x+w/2,d);
  const n=Math.max(3,Math.round(w/.204));
  for(let j=0;j<=n;j++){
    const u=x-w/2+j*w/n;
    sheet(m,f,b+.054,b+h-.021,u-.014,u+.014,d-.006);
    if(diagonal&&j<n){
      const t=j%2===0?b+h-.042:b+.048,r=j%2===0?b+.048:b+h-.042;
      m.quad(f(u-.011,t,d-.014),f(u+.011,t,d-.014),f(u+w/n+.011,r,d-.014),f(u+w/n-.011,r,d-.014));
    }
  }
}

function balcony(k:Front,f:Face,x:number,y:number,w:number,i:number,floor:number) {
  const open=floor>0&&i%5===1,screen=!open&&floor>0&&i%4===0;
  const trim=i%6===0?k.dark:i%4===1?k.zinc:k.sill;
  const d=open?.039:.851;
  box(k.wall,f,x,y+.034,.407,w+.112,.183,1.032);
  box(k.sill,f,x,y+.145,.445,w+.134,.084,1.044);
  if(open){
    k.window(f,x,y+.273,y+2.813,w-.377,d,3,i,k.zinc);
    for(const side of [-1,1])box(k.frame,f,x+side*w*.5,y+.617,.498,.043,.921,.897);
  }else{
    const lo=y+(i%3===0?.341:.993);
    box(k.wall,f,x,(lo+y+.178)/2,.407,w,lo-y-.178,.87);
    // The end lights return perpendicular to the projecting glass.
    k.window(f,x,lo,y+2.784,w-.093,d,4,i,trim);
    for(const s of [-1,1]){
      const side:Face=(u,h,v=0)=>f(x+s*(w/2+v),h,.437-s*u);
      sheet(k.glass,side,lo,y+2.792,-.397,.406,.009,i,0,i+1,1);
      sheet(trim,side,lo,y+2.792,-.022,.022,.028);
      box(trim,f,x+w*s/2,y+1.519,d,.077,2.763,.093);
    }
    box(trim,f,x,y+2.863,.422,w+.126,.132,.986);
  }
  if(floor!==0||screen)guard(i%5===1?k.dark:k.zinc,f,x,y+.222,w,screen?2.578:1.008,.996,i%4===2);
  if(floor>0&&i%7===3)condenser(k,f,x+w/2-.487,y+.579,.967);
}

function gable(k:Front,f:Face,x:number) {
  const apex=frontTop-.243,w=1.396;
  k.wall.triangle(f(x-w,eave-.239,.238),f(x+w,eave-.239,.238),f(x,apex,.238));
  for(const s of [-1,1]){
    const low=f(x+s*w,eave-.193,.314),high=f(x,apex,.314);
    k.sill.strut(low,high,.197);
    k.roof.strut(f(x+s*w,eave-.143,.146),f(x,apex+.054,.146),.14,4,.441);
  }
  const top=eave-.423;
  k.dark.triangle(f(x-.91,top,.271),f(x+.91,top,.271),f(x,apex-.38,.271));
  sheet(k.glass,f,top-1.083,top,x-.905,x+.905,.276,2,0,4,1);
  sheet(k.sill,f,top-1.083,top,x-.022,x+.022,.289);
}

function frontage(k:Front,f:Face) {
  for(let j=0;j<=5;j++){
    const start=frontPitch*j,step=j?0:-frontJog;
    const face:Face=(u,y,d=0)=>f(start+u,y,step+d-.821);
    const x=1.393;
    box(k.wall,face,x,(eave+.481)/2,.213,2.534,eave+.803,.532);
    box(k.sill,face,x,eave+.884,.212,2.671,.124,.586);
    if(j%2===1)guard(k.zinc,face,x,eave+.976,2.509,.594,.42);
    for(let floor=0;floor<4;floor++){
      const y=.213+pitch*floor,i=j*4+floor;
      k.window(face,x,y+.922,y+2.591,1.738,.513,2,i,k.sill);
      if(floor>0&&i%4!==2)condenser(k,face,x+.217,y+.389,.525);
      if(j===5)continue;
      const g=3.947;
      if(floor<3)k.window(face,g,y+.908,y+2.464,1.803,.047,2,i+6,k.sill);
      if(floor>0)condenser(k,face,g-.308,y+.414,.068);
      if(floor===3&&j%2===0)condenser(k,face,g+.51,y+.414,.071);
      balcony(k,face,7.627,y,4.183,i,floor);
      balcony(k,face,12.249,y,4.366,i+3,floor);
    }
    if(j<5)gable(k,face,3.947);
  }
}

function cover(k:Front,f:Face,left:number,right:number,d:number) {
  const l=left-.147,r=right+.144;
  const a=d-.823+.332,b=d-frontDepth-.373,peak=(a+b)/2;
  const A=f(l,frontTop,peak),B=f(r,frontTop,peak);
  k.roof.quad(f(l,eave,a),f(r,eave,a),B,A,0,0,6,r-l);
  k.roof.quad(f(r,eave,b),f(l,eave,b),A,B,0,0,6,r-l);
  k.wall.triangle(f(l,eave,b),f(l,eave,a),A);
  k.wall.triangle(f(r,eave,a),f(r,eave,b),B);
  k.roof.strut(A,B,.137,6);
  for(const v of [a,b])box(k.sill,f,(l+r)/2,eave-.043,v,r-l,.198,.163);
  for(let j=0;j<Math.round((r-l)/frontPitch);j++){
    const x=l+frontPitch*(j+.588);
    box(k.wall,f,x,frontTop-.257,peak-1.946,1.29,.742,1.171);
    box(k.roof,f,x,frontTop+.144,peak-1.946,1.516,.113,1.363);
  }
}

function courtyard(k:Front,f:Face) {
  for(let j=0;j<5;j++){
    const d=frontDepth+(j===0?frontJog:0);
    const back:Face=(x,y,q=0)=>f((j+1)*frontPitch-x,y,-d-q);
    for(let i=0;i<4;i++){
      const y=.213+i*pitch;
      for(const [n,x] of [2.09,5.288,9.724,12.715].entries()){
        k.window(back,x,y+.856,y+2.349,1.77,.046,2,i+n,k.sill);
      }
      if(i===0)k.entrance(back,7.482,.123,2.738,1.732,.078,3);
      else k.window(back,7.482,y-.581,y+1.164,1.471,.077,2,j,k.zinc);
    }
  }
}

function garden(p:Plot,k:Front,anchor:Point) {
  const toLocal=([x,y,z]:Vec3):Vec3=>[x-anchor[0],y+.65,z-anchor[1]];
  const base=-.08;
  p.surface('grass','turf',0x74864c,.014,.954,.01);
  p.slab('grass',corners(k.local(frontLawn)),base-.09,base);
  for(const face of frontSlopes)p.tri('grass',...face.map(toLocal) as [Vec3,Vec3,Vec3]);
  const {tree,plants}=streetTrees(p);
  for(const [i,[x,z]] of k.local(frontTrees).entries()){
    tree([x,base-.039,z],5.491+.729*(i%3),1.746+.233*(i%3),5,'quay');
  }
  const fence=k.local(frontFence);
  let next=0,station=0;
  for(let j=1;j<fence.length;j++){
    const a=fence[j-1],b=fence[j],w=length(a,b);
    const at=(along:number,y:number,d=0):Vec3=>{
      const [x,z]=between(a,b,along/w);
      return [x+d*(a[1]-b[1])/w,y,z+d*(b[0]-a[0])/w];
    };
    const face:Face=(along,y,d=0)=>at(w-along,y,-d);
    box(k.wall,face,w/2,.297,0,w,.839,.277);
    box(k.sill,face,w/2,.724,0,w,.116,.318);
    for(const y of [.885,2.07])k.zinc.strut(at(0,y),at(w,y),.067);
    const count=Math.max(1,Math.round(w/.22));
    for(let i=0;i<count;i++){
      const d=i*w/count;
      sheet(k.zinc,face,.78,2.181,d-.017,d+.017,.033);
    }
    while(next<w+station){
      const [x,,z]=at(next-station,0);
      box(k.wall,face,w-(next-station),.923,0,.32,2.163,.321);
      box(k.sill,face,w-(next-station),2.046,0,.361,.118,.372);
      plants.tuft(leaf.privet,x,base,z,1.799,.698+p.random()*.482);
      next+=3.426;
    }
    station+=w;
  }
  plants.flush();
}

export const huabinTianyaoqiaoFront:ShanghaiSite={
  key:frontKey,ways:[frontWay],
  build(lots,material,font){
    const [x,z]=frontOrigin,anchor:Point=[x,z];
    const k=materials(avenueKit('Tianyaoqiao low street frontage',anchor,lots,material));
    const p=new Plot(material,font,0,0,'Tianyaoqiao boundary planting');
    const f=k.face({x,z,yaw:frontYaw});
    const shell=k.local(frontRing).map((q,i):Point=>{
      if(i<4)return q;
      const [a,,b]=f(i===7?0:i===4?frontSpan:frontPitch,0,-.821-(i>=6?frontJog:0));
      return [a,b];
    });
    k.slab(k.wall,shell,-.172,eave);
    frontage(k,f);
    cover(k,f,0,frontPitch,-frontJog);
    cover(k,f,frontPitch,frontSpan,0);
    courtyard(k,f);
    garden(p,k,anchor);
    return k.flush().add(...p.finish().children);
  },
};
