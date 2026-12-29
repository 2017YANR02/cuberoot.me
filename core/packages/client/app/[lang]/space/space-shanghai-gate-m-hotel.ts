import { between,counterclockwise,front,length,planPoint,sides,wordmark,type Face,type Plan,type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { makeMediaPort,type MediaPortKit } from './space-shanghai-media-port-kit';
import { displayBays } from './space-shanghai-media-port-retail';
import { factoryGrade as grade, hotelWay, triangleWay, quayLots } from './space-shanghai-gate-m-plan';
import { gateFinish } from './space-shanghai-gate-m-finish';
import { amberLobby,poolCourt } from './space-shanghai-gate-m-lobby';
import { vestibule,waterCourt } from './space-shanghai-gate-m-porch-plan';
import { diningSide,waterfrontDining } from './space-shanghai-gate-m-river-dining';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Font } from 'three/addons/loaders/FontLoader.js';

// Gate M south. Hyatt locates UrCove in no. 9. The MVRDV aerial and
// riverside views show the horizontal returns on no. 10 and a tight
// vertical veil which links the hotel lobby to Longteng Avenue.
// https://www.hyatt.com/urcove/zh-CN/uc061-urcove-shanghai-xuhui-west-riverside/gallery
// https://m.thepaper.cn/newsDetail_forward_30214848
const heights={hotel:[7.81,11.68,15.65],link:[7.81,11.04,14.46],quay:[5.61,9.32,12.98]};
type Use=keyof typeof heights;
function makeFinish(k:MediaPortKit) {
  const {batch,finish}=k;
  return {
    fold:batch(gateFinish(finish('Matte folded ceramic',0xf2f1e9,.112,.511,.089),'flute')),
    chalk:batch(finish('Warm white reveal',0xe8e4dc,.084,.522,.077)),
    seam:batch(finish('Joint moulding',0x736e62,.342,.464,.024)),
    deck:batch(finish('Garden parapet',0xd2cdbe,.034,.803,.054)),
    fabric:batch(finish('Sun sails',0xe9d5af,.015,.828,.215),true),
    green:batch(finish('Extensive roof',0x657343,.019,.951,.027)),
    hedge:batch(finish('Privet bank',0x3b592b,.01,.848,.034)),
    red:batch(gateFinish(finish('Tangerine lift',0xe55316,.166,.428,.265),'enamel')),
    room:batch(curtain(finish('Guest suite',0x495d73,.325,.194,.001),'room')),
    lagoon:batch(curtain(finish('River gallery',0x438388,.249,.217,.001),'gallery')),
  };
}
type Finish=ReturnType<typeof makeFinish>;

// Miter the ledges at the actual roof corners including service notches.
// Clip the acute points to keep short runs from folding through each other.
function ledge(ring:Plan,t:number):Plan {
  return ring.map(([x,z],j):Point=>{
    function outward(i:number){
      const p=ring[(i+ring.length)%ring.length],q=ring[(i+1)%ring.length],d=length(p,q);
      return [(q[1]-p[1])/d,(p[0]-q[0])/d];
    }
    const [u,v]=outward(j-1),[a,b]=outward(j),s=t/Math.max(.63,1+u*a+v*b);
    return [x+(u+a)*s,z+(v+b)*s];
  });
}

function rims(k:MediaPortKit,s:Finish,plan:Plan,use:Use){
  const {m,slab}=k;
  const hotel=use==='hotel',quay=use==='quay',levels=heights[use];
  const projection=quay?.914:hotel?.741:.475;
  for(let j=0;j<levels.length;j++) {
    const y=levels[j],edge=ledge(plan,projection*(j===2?.74:j===1?.91:1));
    const h=j===2?.643:j===0?.846:.536;
    slab(m.reveal,ledge(plan,projection*.503),y-h-.127,y-h+.013);
    slab(s.fold,edge,y-h,y-.054);
    slab(s.chalk,edge,y-.054,y+.071);
    if(j!==2)continue;
    const a=ledge(plan,.249),b=ledge(plan,-.455);
    slab(s.green,b,y+.074,y+.155);
    for(let i=0;i<plan.length;i++) {
      const p=a[i],q=a[(i+1)%a.length],f=front(p,q),d=length(p,q)/2;
      k.strip(s.fold,f,-d,d,y+.063,y+1.049);
      k.strip(s.deck,(x,v,o=0)=>f(-x,v,-o-.159),-d,d,y+.063,y+1.049);
      m.rib.strut(f(-d,y+1.061,-.069),f(d,y+1.061,-.069),.26,4,.106);
    }
  }
}

function bedroom(k:MediaPortKit,s:Finish,f:Face,span:number,lower:number,higher:number,seed:number) {
  const {strip,m}=k;
  const n=Math.max(1,Math.round(span/3.98)), pitch=span/n;
  const y=lower+.068,h=higher-.589;
  strip(m.reveal,f,-span*.5,span*.5,y-.121,h+.038,-.706);
  for(let i=0;i<n;i++) {
    const x=i*pitch-span*.5,b=x+pitch;
    const frame=.18+.034*((seed+i)%4),a=x+frame,r=b-frame;
    const terrace=i%3===2||(seed+i)%5===1;
    const base=terrace?y+.116:y+.487;
    strip(s.room,f,a,r,base,h,-.266,seed+i,1+(seed%2),1,1);
    strip(s.chalk,f,x,b,y-.093,base,.02);
    strip(m.dark,f,a,r,base,base+.089,-.152);
    for(const l of [x,b]){
      if(l===x||i===n-1)s.chalk.strut(f(l,y-.019,-.177),f(l,h+.155,-.177),.638,4,.183);
      const pos=l===x?a:r;
      s.chalk.strut(f((pos+l)*.5,base,-.137),f((pos+l)*.5,h,-.137),.38,4,frame);
      m.dark.strut(f(pos,base,-.18),f(pos,h,-.18),.155,4,.109);
    }
    const mid=a+(r-a)*(i%2?.638:.362);
    m.dark.strut(f(mid,base,-.187),f(mid,h,-.187),.162,4,.091);
    m.dark.strut(f(a,h-.471,-.192),f(r,h-.471,-.192),.167,4,.068);
    s.seam.strut(f(a,base-.023,-.051),f(r,base-.023,-.051),.627,4,.092);
    if(terrace) {
      strip(m.glass,f,a,r,y+.22,y+1.026,.349);
      for(const p of [a,(a+r)*.5,r])m.dark.strut(f(p,y,.349),f(p,y+1.06,.349),.042);
      m.dark.strut(f(a,y+1.051,.349),f(r,y+1.051,.349),.061);
    } else if((seed+i)%3!==0) {
      const c=r-pitch*.307;
      m.sill.strut(f(c-.598,base-.165,.258),f(c+.598,base-.165,.258),.414,4,.263);
      for(let j=0;j<6;j++) {
        const v=c-.516+j*.194;
        const d=.128+.135*Math.sin(4.13*j+seed);
        (j%2?s.green:s.hedge).strut(f(v-.095,base-.088,.22),f(v+.105,base+d,.29),.201,5);
      }
    }
  }
}

function curtainBays(k:MediaPortKit,s:Finish,f:Face,span:number,low:number,hi:number,start:number,quay:boolean){
  const {m,strip}=k;
  const n=Math.max(1,Math.round(span/1.34)),r=span*.5;
  const win=quay?s.lagoon:m.arcade;
  strip(win,f,-r,r,low,hi,0,start*1.49,10.299,n*1.49,5.136);
  for(let j=0;j<n;j++){
    const x=r-span*j/n;
    m.dark.strut(f(x,low,.044),f(x,hi,.044),.114,4,.068);
    if(j%4===1&&!quay) {
      const w=.241+((start+j)%3)*.093;
      s.fold.strut(f(x,low,.212),f(x,hi,.212),.572,4,w);
    }
  }
  m.sill.strut(f(-r,low+.135,.105),f(r,low+.135,.105),.222,4,.117);
  m.dark.strut(f(-r,hi-.736,.061),f(r,hi-.736,.061),.104,4,.077);
  if(!quay||span<3.12)return;
  strip(m.glass,f,-r,r,low+.231,low+1.145,.716);
  for(let j=0;j<n;j++){
    const x=r-span*j/n;
    m.sill.strut(f(x,low,.722),f(x,low+1.159,.722),.045);
  }
  m.sill.strut(f(-r,low+1.16,.717),f(r,low+1.16,.717),.069);
}

function store(k:MediaPortKit,f:Face,span:number,top:number,phase:number,hero:boolean){
  const {m,strip}=k;
  const w=span/2,n=Math.max(1,Math.round(span/1.69));
  if(hero&&span>7.81) {
    displayBays(k,f,span,grade,top-grade-.628,phase);
    return;
  }
  if(span<2.34){
    strip(m.vent,f,-w,w,grade,top);
    return;
  }
  strip(m.arcade,f,-w,w,grade,top,0,phase*1.49,10.299,1.49*n,5.136);
  strip(m.base,f,-w,w,grade,grade+.254,.022);
  strip(m.reveal,f,-w,w,top-1.619,top-.54,.081);
  for(let j=0;j<n;j++){
    const x=w-j*span/n;
    m.dark.strut(f(x,grade,.035),f(x,top,.035),.13,4,.097);
    if(j%3===1){
      m.sill.strut(f(x,grade,.432),f(x,top-.551,.432),.178,4,.146);
      m.light.strut(f(x,3.265,.437),f(x,3.467,.437),.245,6);
    }
  }
  m.light.strut(f(-w,top-1.6,.09),f(w,top-1.6,.09),.117,4,.044);
  m.dark.strut(f(-w,3.27,.108),f(w,3.27,.108),.168,4,.092);
}

function canopy(k:MediaPortKit,s:Finish,f:Face,w:number,phase:number) {
  const {m}=k;
  const n=Math.ceil(w/4.83);
  for(let j=0;j<n;j++){
    const a=-w*.5+j*w/n+.111,b=a+w/n-.243;
    const y=3.271,d=1.426+(phase%2)*.425;
    s.fabric.quad(f(a,y,d),f(b,y,d),f(b,y+.85,.145),f(a,y+.85,.145));
    k.strip(s.fabric,f,a,b,y-.224,y,d);
    m.dark.strut(f(a,y,d),f(b,y,d),.07);
    for(const u of [a+.168,b-.168]){
      m.dark.strut(f(u,y,d-.036),f(u,y-.187,.216),.058);
      m.dark.strut(f(u,y,d-.019),f(u,y+.698,.148),.054);
    }
    m.light.strut(f(a+.104,y+.547,.399),f(b-.104,y+.547,.399),.055);
  }
}

function service(k:MediaPortKit,s:Finish,x:number,z:number,y:number,w:number,depth:number,turn:number){
  const {m,slab,drum}=k;
  const c=Math.cos(turn),d=Math.sin(turn);
  const place=(u:number,v:number):Point=>[x+c*u-d*v,z+d*u+c*v];
  const rect=(u:number,v:number,l:number,h:number):Plan=>[[u-l,v-h],[u+l,v-h],[u+l,v+h],[u-l,v+h]].map(([a,b])=>place(a,b));
  slab(m.vent,rect(0,0,w,depth),y+.154,y+1.792);
  slab(s.chalk,rect(0,0,w+.08,depth+.08),y+1.792,y+1.899);
  const n=Math.max(1,Math.floor(w*.637));
  for(let i=0;i<n;i++){
    const u=2*(i+.5)*w/n-w;
    const pt=place(u,.014);
    slab(m.sill,rect(u,0,.573,.659),y+1.89,y+2.29);
    drum(m.dark,pt,y+2.29,y+2.363,.439,10);
    drum(m.vent,pt,y+2.36,y+2.404,.127,7);
  }
}

// The triangle joins the footbridge at its west point. On the other side
// the continuous concrete fascia bends down to the hotel gardens.
function pavilion(k:MediaPortKit,s:Finish,plan:Plan,use:Use,font:Font,j:number) {
  const {m,strip}=k;
  const [first,second,roof]=heights[use];
  const hotel=use==='hotel',link=use==='link',quay=use==='quay';
  rims(k,s,plan,use);
  sides(plan,(a,b,i,span)=>{
    const phase=j*59+7*i+13,f=front(a,b);
    const hero=hotel?i===1:link&&i===3;
    const dining=quay?diningSide(j,i):undefined;
    if(dining)waterfrontDining(k,s,f,span,dining,font,phase);
    else if(hotel&&i===vestibule)amberLobby(k,f,span,font);
    else if(hotel&&i===waterCourt)poolCourt(k,f,span,font);
    else store(k,f,span,first,phase,hero);
    const lobby=link||hotel&&(i<4||i>14);
    for(let level=0;level<2;level++) {
      if(dining&&(level===0||dining!=='veranda'))continue;
      const [y,hi]=level===0?[first,second]:[second,roof];
      if(!lobby&&hotel&&span>=3.413)bedroom(k,s,f,span,y,hi,phase+level*89);
      else curtainBays(k,s,f,span,y,hi,phase,quay);
    }
    if(lobby) {
      const r=span*.5,n=Math.max(1,Math.round(span/3.37));
      for(let j=0;j<n;j++){
        const u=r-span*(j+.28)/n;
        const w=Math.min(.913,span*.37);
        strip(s.fold,f,u-w*.5,u+w*.5,grade+.031,roof+.937,.711);
        for(const d of [-1,1])s.chalk.strut(f(u+w*.5*d,grade,.421),f(u+w*.5*d,roof+.923,.421),.617,4,.076);
        m.light.strut(f(u-w*.45,grade+.147,.785),f(u+w*.45,grade+.147,.785),.126,4,.071);
      }
    }
    if(quay&&!dining&&span>9.4&&i>0&&i<7)canopy(k,s,f,span,phase);
    if(hotel&&(i===vestibule||i===waterCourt)) {
      const u=i===vestibule?3.8:-6.7;
      wordmark(k.g,f,font,'UrCove',[u,roof+.587,.386],5.461,.786,m.sign.material,{weight:0,depth:.057});
    }
  });
  if(hotel) {
    service(k,s,142.74,56.79,roof,9.344,4.231,-1.204);
    service(k,s,134.25,81.14,roof,7.346,3.63,-1.06);
    service(k,s,159.4,51.93,roof,5.424,3.46,.858);
  }
  if(link) {
    service(k,s,166.91,17.341,roof,4.311,2.063,-1.401);
    const a=between(plan[0],plan[1],.12),b=between(plan[0],plan[1],.297),f=front(a,b);
    const l=length(a,b)*.5;
    const ring:Plan=[planPoint(f,l,-1.36),planPoint(f,-l,-1.36),planPoint(f,-l,1.97),planPoint(f,l,1.97)];
    k.slab(s.red,ring,grade,roof+1.956);
    strip(m.reveal,f,-l+.261,l-.261,.48,4.363,1.989);
    for(let i=1;i<=3;i++)strip(m.glass,f,-l+.374,l-.374,.47+3.99*i,1.69+3.99*i,2);
    k.slab(m.dark,ring,roof+1.956,roof+2.029);
  }
  if(quay){
    const [x,z,dir]=[[191.873,85.116,.737],[213.57,62.9,-1.13],[237.318,27.342,-1.17],[210.31,28.7,.407]][j];
    service(k,s,x,z,roof,4.624,2.817,dir);
  }
}
export const gateHotel:ShanghaiSite={
  key:'westBundWharfHotel',ways:[hotelWay,triangleWay],
  build(lots,material,font){
    const k=makeMediaPort('UrCove south wing',lots,material),s=makeFinish(k);
    pavilion(k,s,counterclockwise(k.outline(hotelWay)),'hotel',font,0);
    pavilion(k,s,counterclockwise(k.outline(triangleWay)),'link',font,1);
    for(const mat of Object.values(s))mat.flush();
    return k.complete();
  },
};
export const gateQuay:ShanghaiSite={
  key:'westBundWharfQuay',ways:quayLots,
  build(lots,material,font) {
    const k=makeMediaPort('Gate M river terraces',lots,material),s=makeFinish(k);
    quayLots.forEach((way,j)=>pavilion(k,s,counterclockwise(k.outline(way)),'quay',font,j));
    for(const mat of Object.values(s))mat.flush();
    return k.complete();
  },
};
