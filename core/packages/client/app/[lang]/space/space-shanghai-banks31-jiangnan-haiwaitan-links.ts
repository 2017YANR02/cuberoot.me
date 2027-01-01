import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, type Face, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { commercial, type Commercial } from './space-shanghai-banks31-jiangnan-haiwaitan-kit';
import { binfenDapu, binfenEast, courtAt, courtLinkKey, courts, financeA, officeA, officeB, upperLinks, type Court }
  from './space-shanghai-banks31-jiangnan-haiwaitan-plan';
import { curvedSign } from './space-shanghai-banks31-jiangnan-kit';

function palette(k:Commercial) {
  const clear=k.paint('Rail glass',0xb5c6c5,.486,.213,.073);
  architecturalGlass(clear.material);
  const panels=[
    k.paint('Red ribbon',0xb83945,.167,.516,.623),
    k.paint('Ochre ribbon',0xe0a63e,.112,.523,.341),
    k.paint('Green ribbon',0x829949,.178,.516,.324),
    k.paint('Blue ribbon',0x28739c,.152,.594,.682),
  ];
  return {...k,clear,panels};
}
type Finish=ReturnType<typeof palette>;

// Extend each open quarter-bay from the outer gallery to its actual
// shopfront. A missing intersection must not create a skybridge across
// a different public route when an OSM footprint changes.
function landing(c:Court,index:number,ring:Plan):[Point,Point] {
  const a=c.angle+index*Math.PI/2/c.n;
  const dx=Math.cos(a),dz=Math.sin(a);
  let r=Infinity;
  for(let i=0;i<ring.length;i++) {
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
    const det=dx*(v-z)-dz*(u-x);
    if(Math.abs(det)<.0001)continue;
    const d=((x-c.x)*(v-z)-(z-c.z)*(u-x))/det;
    const t=((x-c.x)*dz-(z-c.z)*dx)/det;
    if(d>0&&t>=0&&t<=1)r=Math.min(r,d);
  }
  if(r<c.r+1.943||r>c.r+11.379)throw Error('Recheck Binfen court '+c.z+' link '+index);
  return [courtAt(c,a,c.r+1.907),courtAt(c,a,r+.104)];
}
function walk(k:Finish,bends:[Point,Point][]) {
  const {clear,steel,dark,light,ivory}=k;
  const v=([x,z]:Point,y:number):Vec3=>[x,y,z];
  const last=bends.length-1;
  for(const y of [5.164,9.797,14.468]) {
    for(let i=0;i<last;i++) {
      const [a,b]=bends[i],[c,d]=bends[i+1];
      const t=y+.167,h=y-.186;
      steel.quad(v(a,t),v(c,t),v(d,t),v(b,t));
      dark.quad(v(a,h),v(b,h),v(d,h),v(c,h));
      if(i%2===0)steel.strut(v(a,y-.271),v(b,y-.271),.184,4,.256);
    }
    for(const i of [0,last]) {
      const [a,b]=bends[i];
      ivory.strut(v(a,y),v(b,y),.163,4,.389);
      if(y>14)continue;
      clear.quad(v(a,y+.203),v(a,y+1.423),v(b,y+1.423),v(b,y+.203));
      dark.strut(v(a,y+1.457),v(b,y+1.457),.083);
      light.strut(v(a,y-.227),v(b,y-.227),.066);
      const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.773);
      for(let j=0;j<=n;j++) {
        const p:Point=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n];
        steel.strut(v(p,y+.091),v(p,y+1.466),.077);
      }
    }
  }
}

// Event banners appear only on the spans facing the two outdoor walks.
// The four arms and polychrome strips follow the public square
// photograph, independent of individual tenants or event posters.
// https://www.lvdihai-waitan.cn/images/0loupantu/g1.jpg
function crest(m:Members,f:Face,x:number,y:number,size:number,out:number,all?:Members[]) {
  for(let i=0;i<4;i++) {
    const a=Math.PI/2*i;
    const s=all?.[i]??m;
    const v=(u:number,z:number)=>f(x+(u*Math.cos(a)-z*Math.sin(a))*size,
      y+(u*Math.sin(a)+z*Math.cos(a))*size,out);
    s.strut(v(.269,-.154),v(.147,0),size*.084);
    s.strut(v(.147,0),v(.269,.154),size*.084);
  }
}
function ribbons(k:Finish,c:Court,l:number,r:number) {
  const pt=(i:number)=>courtAt(c,c.angle+i*Math.PI/2/c.n,c.r+2.066);
  for(let i=l;i<r;i++) {
    const f=front(pt(i),pt(i+1));
    const w=(c.r+2.066)*2*Math.sin(Math.PI/4/c.n);
    for(const [j,y] of [5.461,10.095,14.712].entries()) {
      const m=k.panels[((i-l+j*3)%8)>>1];
      k.box(m,0,y,0,w+.014,1.227,.094,f);
      k.steel.strut(f(-w*.5,y-.585,.044),f(w*.5,y-.585,.044),.073);
      k.steel.strut(f(-w*.5,y+.611,.014),f(-w*.5,y-.597,.014),.092);
      if((i+j)%2===0)crest(k.ivory,f,0,y,1.112,.116);
    }
  }
}

// The shared city font lacks the two central characters. Construct
// only these strokes in the sign plane to avoid placeholder glyphs.
function binfen(m:Members,f:Face,u:number,y:number,span:number,second:boolean) {
  const line=(points:Plan)=>{
    m.chain(points.map(([x,z])=>f(u+(x-.5)*span,y+(.5-z)*span,.663)),span*.068);
  };
  line([[.249,.057],[.085,.374],[.279,.335]]);
  line([[.338,.237],[.102,.677],[.343,.605]]);
  line([[.067,.889],[.337,.788]]);
  if(second) {
    line([[.565,.057],[.491,.275],[.378,.448]]);
    line([[.755,.051],[.834,.273],[.966,.42]]);
    line([[.413,.501],[.899,.501],[.856,.868],[.811,.921],[.72,.913]]);
    line([[.594,.529],[.576,.697],[.492,.849],[.395,.923]]);
  } else {
    line([[.634,.04],[.692,.132]]);
    line([[.406,.298],[.432,.182],[.918,.182],[.917,.298]]);
    line([[.841,.31],[.516,.379],[.516,.663]]);
    line([[.518,.498],[.889,.498]]);
    line([[.773,.486],[.773,.668]]);
    line([[.394,.691],[.941,.691]]);
    line([[.579,.772],[.388,.931]]);
    line([[.763,.763],[.936,.924]]);
  }
}
function sign(k:Finish,f:Face,font:Font) {
  const {box,stone,dark,steel,brass,light}=k;
  box(stone,0,12.322,.282,17.536,4.282,.529,f);
  for(let i=0;i<7;i++) {
    const x=i%2===0?-7.131:6.246;
    box(i%3===0?steel:brass,x,10.491+i*.549,.554,1.853,.514,.055,f);
  }
  const base:Face=(x,y)=>f(x,y,.658);
  crest(k.ivory,f,-5.135,12.424,4.079,.692,k.panels);
  curvedSign(dark,base,font,'绿地',-2.163,12.947,3.414,1.614);
  binfen(dark,f,.507,12.947,1.792,false);
  binfen(dark,f,2.363,12.947,1.792,true);
  curvedSign(dark,base,font,'城',4.273,12.947,1.702,1.669);
  curvedSign(light,base,font,'GREENLAND BEING FUN',.638,11.358,8.524,.505);
  box(steel,0,14.481,.411,17.686,.177,.417,f);
}

export const binfenLinks:ShanghaiSite={
  key:courtLinkKey,ways:[],requires:[officeA,officeB,financeA],
  build(lots,material,font) {
    const k=palette(commercial('Huangpu Binfen galleries',[-3.721,-116.113],lots,material));
    for(const [i,c] of courts.entries()) {
      for(const {face,start,end} of upperLinks[i]) {
        const ring=typeof face==='number'?k.plan(face):face;
        const spans=Array.from({length:end-start+1},(_,j)=>landing(c,j+start,ring));
        walk(k,spans);
      }
    }
    ribbons(k,courts[0],6,14);
    ribbons(k,courts[1],26,32);
    sign(k,front(binfenDapu[1],binfenDapu[2]),font);
    sign(k,front(binfenEast[8],binfenEast[7]),font);
    return k.build();
  },
};
