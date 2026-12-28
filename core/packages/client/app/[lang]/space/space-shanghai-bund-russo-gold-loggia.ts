import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { bays, east, floor, galleryEast, galleryEnd, galleryWest, left, level, loop, pi,
  portal, rect, right, roomH, shift, signs, south, west, type Room } from './space-shanghai-bund-russo-gold-kit';
import { caseDepth, doorway, head, splitDado } from './space-shanghai-bund-russo-gold-joinery';
import { sconce } from './space-shanghai-bund-russo-gold-lights';
import { tablet } from './space-shanghai-bund-russo-gold-ornament';

// Match the three existing loggia heads in space-bund-russo-windows.ts.
// Only the flat blue backing changes. The masonry, uprights, transoms and
// the street side of the pleated curtain are still part of russoBank.
function opening(x:number):Plan {
  return [[x-2,.841],[x-2,4.115],[x-1.87,4.135],[x-1.72,4.271],[x-1.638,4.44],
    [x-1.618,4.59],[x+1.618,4.59],[x+1.638,4.44],[x+1.72,4.271],[x+1.87,4.135],[x+2,4.115],[x+2,.841]];
}

function lining(k:Room,x:number,side:number) {
  // The legacy cloth is one-sided. The lining follows its folds 8 mm
  // behind the old triangles, with a thin return at the gathered hem.
  const at=(i:number,j:number,t=.008):Vec3=>{
    const u=i/32,v=j/4,run=(.112+1.423*Math.pow(v,1.464))*u;
    return [x+side*(1.959-run),10.914-level+v*3.41-.31*Math.sin(pi*u)*v*(1-v),
      .593-(.003+.011*v)*Math.cos(u*13*pi+.512*Math.sin(2*v))+t];
  };
  for(let i=0;i<32;i++)for(let j=0;j<4;j++){
    const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);
    if(side<0)k.quad(k.m.linen,a,b,c,d);
    else k.quad(k.m.linen,b,a,d,c);
  }
  for(let j=0;j<4;j++){
    const a=at(32,j),b=at(32,j+1),c=at(32,j+1,0),d=at(32,j,0);
    if(side>0)k.quad(k.m.linen,a,b,c,d);
    else k.quad(k.m.linen,b,a,d,c);
  }
}

export function loggia(k:Room) {
  const {m,box,fill,ring,part,mould,stroke,sheet}=k;
  const a=south+caseDepth,b=galleryEnd,l=galleryEast,r=galleryWest;
  const cx=(a+b)/2,cd=(l+r)/2,w=b-a,d=r-l;
  box(cx,-.094,cd,w,.188,d,m.marble);
  box(cx,roomH+.067,cd,w+.16,.134,d+.117,m.plaster);
  const f=east(0,l),back=west(0,r);
  fill(f,rect(cx,roomH/2,w,roomH),0,m.wall,bays.map(opening));
  fill(back,rect(-cx,roomH/2,w,roomH),0,m.wall);
  const jamb=doorway/2;
  const end:Plan=[[l,0],[portal-jamb,0],[portal-jamb,head],[portal+jamb,head],[portal+jamb,0],[r,0],[r,roomH],[l,roomH]];
  fill(left(a,0),end.map(([x,y])=>[-x,y]),0,m.wall);
  fill(right(b,cd),rect(0,roomH/2,d,roomH),0,m.wall);
  splitDado(k,left(a,0),-r,-portal-jamb-.119);
  splitDado(k,left(a,0),-portal+jamb+.119,-l);
  splitDado(k,right(b,cd),-d/2,d/2);
  splitDado(k,back,-b,-a);
  mould(f,cx,.099,0,w,.198,.097,m.relief);
  for(const x of bays){
    const p=loop(opening(x));
    const q=p.map(([x0,y]):[number,number]=>[x+.968*(x0-x),2.71+.979*(y-2.71)]);
    // Sash centre at d=.526, back of the sash at .581, old curtain at
    // .579 ... .607. Seat the clear glazing within the metal profile.
    fill(f,opening(x),.553-l,m.glass);
    ring(f,p,q,.575-l,.003,m.relief);
    ring(f,q,p,.036,.029,m.teak);
    stroke(f,p,.043,.051,m.inlay);
    for(const sign of signs)lining(k,x,sign);
    part(f,x,.822,.029,4.233,.094,.321,m.marble);
    mould(f,x,.753,0,4.071,.052,.097,m.relief);
    sheet(f,x,.466,.015,3.726,.433,m.plaster);
    stroke(f,loop(rect(x,.466,3.637,.35)),.021,.027,m.relief);
    tablet(k,back,-x,3.123,4.127,2.74);
    tablet(k,back,-x,3.123,3.949,2.561);
  }
  for(const x of [-7.926,-2.815,2.815,7.926]){
    const pier=shift(back,-x);
    part(pier,0,2.575,.093,.404,5.151,.121,m.plaster);
    part(pier,0,.173,.149,.468,.346,.204,m.relief);
    part(pier,0,4.915,.113,.513,.184,.285,m.plaster);
    sconce(k,shift(pier,0,0,.162),2.095,.923);
  }
  for(const [face,width] of [[east(cx,l),w],[west(cx,r),w],[left(a,cd),d],[right(b,cd),d]] as const){
    for(const [y,h,t,mat] of [[4.989,.096,.117,m.relief],[5.063,.077,.163,m.plaster],
      [5.152,.078,.226,m.relief],[5.238,.13,.301,m.plaster],[5.333,.114,.409,m.wall]] as const)
      mould(face,0,y,0,width,h,t,mat);
  }
  const paving=floor(cx,.002,cd);
  for(const [margin,width,z,mat] of [[.331,.134,.002,m.bronze],[.352,.083,.004,m.marble],[.512,.029,.005,m.brass]] as const)
    stroke(paving,loop(rect(0,0,w-2*margin,d-2*margin)),z,width,mat);
  const n=16;
  for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*(w-1.102)/n;
    for(let i=-1;i<=1;i++){
      const y=i*.971;
      const points:Plan=[[x-.102,y],[x,y-.102],[x+.102,y],[x,y+.102]];
      fill(paving,points,.004,m.bronze);
      stroke(paving,loop(points),.006,.023,m.brass);
    }
  }
}
