import type { Face, Point } from './space-shanghai-block';
import { member } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';
import { facade, interpolate, plate, raise, type House, type Works } from './space-shanghai-qichang-villas-frame';
import { diamonds } from './space-shanghai-qichang-villas-joinery';

const between=(a:Vec3,b:Vec3)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export function tile(k:Works,a:Vec3,b:Vec3,c:Vec3,d:Vec3,soffit=true,gutter=true) {
  const {m,quad,triangle,g}=k;
  // AB is the eave, DC the high edge. A true hip has C=D, and the last
  // course closes with a triangle rather than a pinched quadrilateral.
  const courses=Math.max(1,Math.round((d[1]-a[1])/.218));
  const l=(t:number)=>interpolate(a,d,t),r=(t:number)=>interpolate(b,c,t);
  const apex=between(c,d)<.0001;
  for(let i=0;i<courses;i++) {
    const p=l(i/courses),q=r(i/courses),u=l((i+1)/courses),v=r((i+1)/courses);
    const e=raise(p,.032),f=raise(q,.032);
    quad(m.ridge,p,q,f,e);
    if(apex&&i===courses-1)triangle(m.clay,e,f,u);
    else quad(m.clay,e,f,v,u);
  }
  if(soffit){
    const left=raise(a,-.145),right=raise(b,-.145),high=raise(c,-.145),top=raise(d,-.145);
    if(apex)triangle(m.ecru,right,left,high);
    else quad(m.ecru,right,left,top,high);
    quad(m.oak,left,right,b,a);
  }
  if(gutter)member(g,m.iron,raise(a,-.022),raise(b,-.022),.132,.091);
}

function spine(k:Works,a:Vec3,b:Vec3,width=.131) {
  member(k.g,k.m.ridge,raise(a,.038),raise(b,.038),width,width,true);
}

// Use a short ridge over the screened stair. This roof sits lower than
// the attic and has its own vent stack, visible in all three west views.
function stairHip(k:Works,h:House) {
  const {f,partition,north,west,index}=h;
  const l=index===1?-1.01:-.58,r=partition+.083,n=north-.499,
    s=index===1?-8.57:west+.138;
  const y=index===0?7.091:7.058,peak=y+(r-l)*.357;
  const a=f(l,y,n),b=f(l,y,s),c=f(r,y,s),d=f(r,y,n);
  k.deck(f,k.m.ecru,r,l,n,s,y-.144);
  const x=(l+r)*.5+.264;
  const p=f(x,peak,n+1.46),q=f(x,peak,s-1.565);
  tile(k,a,b,q,p); tile(k,b,c,q,q); tile(k,c,d,p,q); tile(k,d,a,p,p);
  for(const [u,v] of [[a,p],[b,q],[c,q],[d,p],[p,q]])spine(k,u,v,.116);
  stack(k,f,l+1.105,s-.988,y-.24,peak+.574,.549,false);
}

function stack(k:Works,f:Face,x:number,z:number,bottom:number,top:number,w:number,pair:boolean) {
  const {m,box}=k;
  const t=w*.5,d=t*(pair?.698:.839);
  box(f,m.ecru,x-t,x+t,bottom,top,z-d,z+d);
  box(f,m.pale,x-t-.062,x+t+.062,top-.171,top-.031,z-d-.048,z+d+.048);
  box(f,m.iron,x-t-.08,x+t+.08,top+.001,top+.047,z-d-.061,z+d+.061);
  if (pair) for(const s of [-1,1]) {
    const u=x+s*w*.232;
    member(k.g,m.pale,f(u,top+.016,z),f(u,top+.15,z),w*.234,w*.234,true);
    member(k.g,m.iron,f(u,top+.128,z),f(u,top+.189,z),w*.28,w*.28,true);
  }
}

function dormer(k:Works,h:House,mid:number,foot:number,pitch:number) {
  // u runs down the street, positive d points west, towards Dongfang Rd.
  const {face:f}=facade(h.f,[0,mid],[0,mid+1]);
  const {m,box,triangle}=k;
  const front=-.227,base=plate+.069+(foot-front)*pitch,top=base+1.019;
  const half=h.index===0?1.112:.969, rear=front-1.626;
  box(f,h.skin,-half,half,base-.14,top,rear,front);
  box(f,m.pale,-half-.059,half+.059,base-.06,base+.056,rear+.32,front+.064);
  diamonds(k,f,0,base+.522,half*1.345,.736,front+.024);
  const w=half+.139,z=front+.263;
  if(h.index===0) {
    // The northern dormer has a single falling plane, not a gable.
    const rise=.419;
    tile(k,f(-w,top,z),f(w,top,z),f(w,top+rise,rear),f(-w,top+rise,rear));
    for(const s of [-1,1]) {
      const x=s*half;
      const b=f(x,top,rear),c=f(x,top,z),d=f(x,top+rise,rear);
      if(s<0)triangle(h.skin,b,c,d);else triangle(h.skin,c,b,d);
      member(k.g,m.oak,f(s*w,top-.053,z),f(s*w,top+rise-.053,rear),.098,.135);
    }
  } else {
    const peak=top+.65;
    const a=f(-w,top,z),b=f(w,top,z),c=f(0,peak,z),d=f(0,peak,rear);
    triangle(h.skin,f(-half,top,front),f(half,top,front),f(0,peak-.063,front));
    tile(k,f(-w,top,rear),a,c,d);
    tile(k,b,f(w,top,rear),d,c);
    spine(k,c,d,.105);
    for (const p of [a,b])member(k.g,m.oak,raise(p,-.081),raise(c,-.081),.111,.148);
  }
}

function northTruss(k:Works,h:House,a:number,b:number,y:number,peak:number) {
  const {m,g,box,triangle,panel}=k;
  const {face:f,w}=facade(h.f,[b,h.north],[a,h.north]);
  const crown=peak-.116;
  const light=h.index===0?.647:.955;
  const base=plate-.012,lintel=y+.04;
  const l=(w-light)*.5,r=l+light;
  panel(f,h.skin,0,l,base,lintel);
  panel(f,h.skin,r,w,base,lintel);
  panel(f,m.dark,l,r,base,lintel,-.1);
  panel(f,m.glass,l+.07,r-.07,base+.075,lintel-.066,-.083);
  for(const x of [l,w/2,r])box(f,m.oak,x-.043,x+.043,base,lintel,-.12,.015);
  for(const t of [base+.031,lintel-.044])box(f,m.oak,l-.06,r+.06,t-.041,t+.041,-.111,.044);
  triangle(h.skin,f(0,lintel),f(w,lintel),f(w*.5,crown));
  if(h.index===0){
    box(f,m.brick,l-.153,r+.153,base-.11,base+.027,-.175,.131);
    return;
  }
  for(const t of [plate-.068,lintel+.013])box(f,m.oak,-.038,w+.038,t-.056,t+.056,-.04,.068);
  const rise=(x:number)=>crown-Math.abs(2*x/w-1)*(crown-lintel);
  for(const x of [.079,w*.226,l-.086,w*.5,r+.086,w*.774,w-.079]){
    const bottom=Math.abs(x-w*.5)<.025?lintel:plate-.07;
    box(f,m.oak,x-.054,x+.054,bottom,rise(x)+.06,-.034,.061);
  }
  // The central tie forks towards the rafters. The wing braces are
  // straighter and land in the corner of the lower timber panels.
  for(const sign of [-1,1]){
    const u=w/2;
    const brace=(x:number,y:number)=>f(u+sign*x,y,.066);
    member(g,m.oak,brace(.568,plate+.02),brace(w*.275,lintel-.017),.096);
    const rafter=brace(w*.486,lintel-.012);
    member(g,m.oak,rafter,brace(0,crown),.121);
    let prev=brace(.014,lintel+.046);
    for(let i=1;i<=5;i++){
      const t=i/5,pt=brace(.083+t*.77,lintel+.056+.772*t*(1.49-.49*t));
      member(g,m.oak,prev,pt,.079);prev=pt;
    }
  }
}

export function roofs(k:Works,h:House) {
  const {m,g,box,panel}=k;
  const {f,w,partition,tip,wing,north,ridge,index}=h;
  // A high four-pitch main roof intersected by a north-facing gable.
  // Derive the valleys from the two pitches to meet at the same ridge.
  const l=-.671,r=w+.673,n=wing[1]-.526,s=.707,z=(n+s)/2;
  const y=plate+.109,high=ridge,lo=3.081,hi=w-3.154;
  const p=f(l,y,n),q=f(l,y,s),v=f(r,y,s),u=f(r,y,n);
  const a=f(lo,high,z),b=f(hi,high,z);
  k.deck(f,m.ecru,r,l,n,s,y-.144);
  tile(k,p,q,a,a);tile(k,q,v,b,a);tile(k,v,u,b,b);
  for(const [start,end] of [[p,a],[q,a],[v,b],[u,b],[a,b]])spine(k,start,end);
  const x1=partition,x2=tip[0],xc=(x1+x2)*.5;
  const eave=9.043,over=.444;
  const t=(eave-y)/(high-y),valley=n+(z-n)*t;
  const t1=interpolate(p,a,t),t2=interpolate(u,b,t);
  const c1=f(x1-over,eave,valley),c2=f(x2+over,eave,valley),peak=f(xc,high,z);
  const cutL=f(x1-over,y,n),cutR=f(x2+over,y,n);
  tile(k,cutL,p,t1,c1);tile(k,u,cutR,c2,t2);
  tile(k,c1,t1,a,peak,false,false);tile(k,t2,c2,peak,b,false,false);
  const e=north-.617, apex=f(xc,high,e);
  const left=f(x1-over,eave,e),right=f(x2+over,eave,e);
  tile(k,left,c1,peak,apex);tile(k,c2,right,apex,peak);
  spine(k,apex,peak,.139);
  for(const [pt,inner] of [[left,c1],[right,c2]]) {
    member(g,m.oak,raise(pt,-.069),raise(apex,-.069),.152,.188);
    member(g,m.iron,inner,peak,.12,.057);
  }
  for(const [x,side] of [[x1,-1],[x2,1]]) {
    const sideA:Point=[x,north],sideB:Point=[x,valley];
    const {face,w}=facade(f,side<0?sideA:sideB,side<0?sideB:sideA);
    panel(face,h.skin,0,w,plate-.019,eave+.204);
    member(g,m.oak,f(x,eave-.093,north),f(x,eave-.093,valley),.117);
  }
  northTruss(k,h,x1,x2,eave,ridge);
  dormer(k,h,index===1?z-.205:-3.717,-l,(high-y)/(lo-l));
  if(index===0) {
    // A pair of small shed dormers over the open south loggia.
    const front=.016,rear=-1.606;
    const base=y+(high-y)*(s-front)/(s-z)-.097;
    for(const x of [3.628,w-3.581]){
      const half=.922,eave=base+1.029;
      box(f,h.skin,x-half,x+half,base-.053,eave,rear,front);
      box(f,m.pale,x-half-.044,x+half+.044,base-.04,base+.091,-.148,front+.085);
      diamonds(k,f,x,base+.529,1.362,.736,front+.032);
      const left=x-half-.16,right=x+half+.16;
      tile(k,f(left,eave,front+.263),f(right,eave,front+.263),f(right,eave+.297,rear),f(left,eave+.297,rear));
      for(const s of [-1,1]) {
        const edge=x+s*half;
        const a=f(edge,eave,front),b=f(edge,eave,rear),c=f(edge,eave+.289,rear);
        if(s<0)k.triangle(h.skin,b,a,c);else k.triangle(h.skin,a,b,c);
        member(g,m.oak,f(edge+s*.159,eave-.066,front+.274),f(edge+s*.159,eave+.228,rear),.108,.131);
      }
    }
  }
  // End stacks are corbelled and capped in lime. Brick breast continues
  // down the west elevation and separates the two shuttered bays.
  const cz=index===1?-2.62:-1.952;
  box(f,m.brick,-.339,.081,.283,y+.14,cz-.489,cz+.489);
  box(f,m.brick,-.382,.089,.08,.44,cz-.568,cz+.568);
  const {face:west}=facade(f,[0,cz],[0,cz+1]);
  stack(k,west,0,-.069,plate-.039,ridge-.749,1.037,true);
  stairHip(k,h);
}
