import { localFace, type Face, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { cos, east, middle, PI, pitch, signs, sin, type Kit, type Mat } from './space-shanghai-bund-27-gallery-kit';

const height=.779;
const round=(w:number,d:number,b:number):Plan=>[
  [-w+b,-d],[w-b,-d],[w,-d+b],[w,d-b],[w-b,d],[-w+b,d],[-w,d-b],[-w,-d+b],
];
function loft(k:Kit,rings:Vec3[][],mat:Mat,top?:Vec3) {
  const n=rings[0].length;
  for(let j=0;j<n;j++){
    const l=(j+1)%n;
    for(let i=1;i<rings.length;i++){
      const a=rings[i-1],b=rings[i];
      k.quad(mat,a[j],b[j],b[l],a[l]);
    }
    if(top)k.tri(mat,top,rings[rings.length-1][l],rings[rings.length-1][j]);
  }
}

function chair(k:Kit,f:Face,cloth:Mat) {
  const {m,rail,quad}=k;
  for(const s of signs){
    for(const t of signs){
      const a=round(.027,.025,.005);
      const leg:Vec3[][]=[];
      for(const y of [0,.436]){
        const x=(y<.1?.239:.214)*s,z=(y<.1?.228:.19)*t;
        leg.push(a.filter((_,j)=>j%2===0).map(([u,v])=>f(x+u*(y<.1?.78:1),y,z+v*(y<.1?.81:1))));
      }
      loft(k,leg,m.walnut);
    }
    const p=(x:number,y:number,z:number)=>f(s*x,y,z);
    rail([p(.212,.334,-.181),p(.254,.589,-.168),p(.276,.652,-.173),
      p(.29,.664,.031),p(.303,.701,.169)],.039,m.walnut,4);
    rail([p(.258,.629,-.171),p(.279,.68,-.158),p(.291,.687,.031),p(.307,.725,.183)],.033,cloth,4);
  }
  loft(k,[[.252,.233,.384],[.276,.25,.436],[.265,.243,.482]].map(([w,d,y])=>
    round(w,d,.055).map(([x,z])=>f(x,y,z))),cloth,f(0,.496,0));
  // The upholstered back wraps forward at both edges. Its upper rail
  // splays toward the shoulder, independently of the taper of the feet.
  const p=(q:number,t:number,a:number)=>f(q*(.239+.094*t),.455+t*(.628+.031*q*q),
    .218+.091*t-q*q*(.041+t*.061)+a*(.029+.019*t));
  const n=5;
  for(let i=0;i<n;i++) {
    const a=2*i/n-1,b=a+2/n;
    quad(cloth,p(a,0,1),p(b,0,1),p(b,1,1),p(a,1,1));
    quad(cloth,p(b,0,-1),p(a,0,-1),p(a,1,-1),p(b,1,-1));
    quad(cloth,p(a,1,1),p(b,1,1),p(b,1,-1),p(a,1,-1));
  }
  for(const s of signs)quad(cloth,p(s,0,s),p(s,0,-s),p(s,1,-s),p(s,1,s));
  rail(Array.from({length:n+1},(_,i)=>p(2*i/n-1,.991,-1)),.007,m.shadow,3);
}

function linen(k:Kit,f:Face,ring:Plan) {
  const {m}=k;
  // The lower edge is sinusoidal in both projection and drop. Underneath,
  // the turned pedestal is visible between the returns of the cloth.
  loft(k,[[.423,1.045],[.713,1.008],[height,1]].map(([y,gain])=>ring.map(([x,z],i)=>{
    const r=gain+(y<.7?.014*sin(i*2.413):0);
    return f(x*r,y+(y<.7?.032*cos(i*1.327):0),z*r);
  })),m.cloth,f(0,height,0));
}

function pedestal(k:Kit,f:Face,x:number) {
  k.lathe(f,x,0,[[.363,-.003],[.401,.044],[.317,.074],[.133,.133],
    [.106,.183],[.161,.244],[.093,.311],[.118,.51],[.228,.62],[.228,.737]],k.m.walnut,8);
  k.lathe(f,x,0,[[.143,.213],[.167,.241],[.148,.258]],k.m.base,8);
}

function setting(k:Kit,f:Face,glass:boolean) {
  const {m,lathe,tri,quad}=k;
  const h=height;
  lathe(f,0,0,[[.079,h+.001],[.148,h+.023],[.132,h+.029],[.081,h+.014],[0,h+.014]],m.china,11);
  lathe(f,0,0,[[.141,h+.026],[.135,h+.029]],m.gold,11);
  const p=(x:number,y:number,z:number)=>f(x,h+y,z);
  // Two facing folds with an offset free corner and a rolled napkin ring.
  const a=p(-.094,.037,-.047),b=p(.093,.038,-.031),c=p(.081,.039,.061),d=p(-.103,.033,.043);
  const l=p(-.083,.062,-.013),r=p(.058,.067,.013);
  quad(m.cloth,a,l,r,b);
  quad(m.cloth,l,d,c,r);
  tri(m.cloth,a,d,l);tri(m.cloth,r,c,b);
  tri(m.cloth,l,d,p(-.069,.033,.076));
  quad(m.gold,p(-.02,.04,-.044),p(-.02,.072,0),p(.012,.073,.004),p(.013,.042,-.044));
  quad(m.gold,p(-.02,.072,0),p(-.02,.04,.052),p(.012,.04,.058),p(.012,.073,.004));
  for(const s of signs){
    const x=.188*s;
    k.trim(f,x,h+.005,.016,.014,.009,.116,m.silver,true);
    if(s>0){
      k.trim(f,x,h+.005,-.107,.023,.005,.128,m.silver,true);
    } else {
      k.trim(f,x,h+.005,-.038,.03,.009,.056,m.silver);
      for(const u of [-.011,0,.011])k.trim(f,x+u,h+.005,-.092,.006,.006,.057,m.silver);
    }
  }
  if(glass) {
    // The stem, foot and bowl use the clear interior shader; the lip
    // catches the pendant as a narrow rim of cut crystal.
    lathe(f,.181,-.198,[[.042,h+.001],[.004,h+.009],[.004,h+.094],
      [.037,h+.116],[.046,h+.169],[.036,h+.21]],m.clear,7);
    lathe(f,.181,-.198,[[.036,h+.207],[.037,h+.212]],m.prism,7);
  }else{
    lathe(f,.159,-.18,[[.031,h+.001],[.043,h+.068],[.037,h+.072],[.028,h+.013],[0,h+.013]],m.china,7);
    k.rail([p(.192,.019,-.18),p(.223,.022,-.18),p(.227,.057,-.18),p(.196,.062,-.18)],.006,m.china,3);
  }
}

function bouquet(k:Kit,f:Face,base:number,white:boolean) {
  const {m,lathe,quad,tri}=k;
  lathe(f,0,0,[[.093,base],[.074,base+.03],[.053,base+.081],[.132,base+.127],
    [.149,base+.191],[.142,base+.214]],m.gold,10);
  for(let j=0;j<7;j++){
    const a=2*PI*j/7,x=.116*cos(a),z=.116*sin(a);
    const h=base+.254+.032*sin(3*a);
    const p=(r:number,v:number,q:number)=>f(r*cos(q),h+v,r*sin(q));
    const r=p(.217,.007,a+.15);
    tri(m.leaf,p(.06,-.068,a),r,p(.176,.016,a+.28));
    tri(m.leaf,p(.176,-.014,a-.05),r,p(.06,-.068,a));
    const mat=j===0||white?m.china:m.rose;
    for(let i=0;i<5;i++){
      const p=(u:number,v:number,t:number)=>f(x+u*cos(t+a),h+v,z+u*sin(t+a));
      const u=i*2*PI/5,v=(i+1)*2*PI/5;
      quad(mat,p(.011,-.069,u),p(.061,.017,u),p(.074,.042,(u+v)/2),p(.061,.017,v));
      tri(mat,p(.014,-.014,u),p(.061,.017,v),p(.061,.017,u));
    }
  }
  lathe(f,0,0,[[.027,base+.189],[.092,base+.285],[.067,base+.326],[0,base+.351]],white?m.rose:m.hide,7);
}

function banquet(k:Kit) {
  const f=east(0,middle),w=4.883,d=.948;
  const ring:Plan=[];
  for(const s of signs) {
    for(let j=0;j<40;j++)ring.push([s*w*(1-j/20),s*d]);
    for(let j=0;j<10;j++)ring.push([-s*w,s*d*(1-j/5)]);
  }
  linen(k,f,ring);
  for(const j of [-1,0,1]) {
    pedestal(k,f,j*3.02);
    bouquet(k,east(j*2.937,middle),height,false);
  }
  for(const s of signs) {
    for(let i=-4;i<=4;i++){
      const x=i*1.012;
      chair(k,localFace(x,middle+s*(1.317+.034*cos(i*4)),s>0?0:PI),k.m.chair);
      setting(k,localFace(x,middle+s*.72,s>0?0:PI),true);
    }
    chair(k,localFace(s*5.284,middle,-s*PI/2),k.m.chair);
    setting(k,localFace(s*4.641,middle,-s*PI/2),true);
  }
}

function dining(k:Kit,s:number) {
  const x=2*s*pitch,f=east(x,middle),n=36;
  const ring:Plan=Array.from({length:n},(_,i)=>[.917*cos(2*PI*i/n),.917*sin(2*PI*i/n)]);
  pedestal(k,f,0);
  linen(k,f,ring);
  if(s>0){
    k.lathe(f,0,0,[[.224,height],[.266,height+.024]],k.m.base,12);
    k.lathe(f,0,0,[[.426,height+.024],[.426,height+.046],[0,height+.046]],k.m.clear,20);
  }
  bouquet(k,f,height+(s>0?.046:0),s>0);
  for(let j=0;j<6;j++){
    const a=PI*(j+.49)/3;
    const at=(r:number)=>localFace(x+sin(a)*r,middle+cos(a)*r,-a);
    chair(k,at(1.248),s>0?k.m.hide:k.m.chair);
    setting(k,at(.714),s<0);
  }
}

export function tables(k:Kit) {
  banquet(k);
  for(const s of signs)dining(k,s);
}
