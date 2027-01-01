import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

export function pujiangFaces(p:Plot) {
  p.paint('honey',0xecba89,.174,.357,1.156);
  p.surface('limestone','concrete',0xd6c2ab,.091,.658,.11);
  p.surface('stone-joint','concrete',0xa58b78,.134,.693,.075);
  p.surface('ochre','concrete',0xa57a5a,.054,.789,.103);
  p.surface('basalt','concrete',0x736358,.142,.672,.059);
  p.surface('river','glazing',0x566d79,.398,.261,.091);
  p.surface('sky','glazing',0x71878e,.474,.207,.105);
  p.paint('bronze',0x473d32,.525,.329,.037);
  p.paint('silk',0x887869,.264,.42,1.513);
  p.paint('drape',0x85604c,.073,.776,.417);
  p.paint('porcelain',0xbda085,.171,.501,2.291);
  p.surface('screen','clear',0x8098aa,.411,.269,.061,true);
  const station=stations(p,nanzhanAxis);
  // (du,dv) points to the right of a viewer facing the elevation.
  // Positive d projects out of the facade. The glass, recessed lining
  // and window bars on adjacent sides then have identical handedness.
  function face([u,v]:Point,[du,dv]:Point) {
    const at=(x:number,d=0):Point=>[u+du*x-dv*d,v+dv*x+du*d];
    const xyz=(x:number,y:number,d=0):Vec3=>{
      const [a,b]=station.point(...at(x,d));
      return [a,y,b];
    };
    const box=(k:string,x:number,y:number,d:number,w:number,h:number,depth:number)=>{
      const [a,b]=at(x,d);
      station.box(k,a,b,y,du?w:depth,du?depth:w,h);
    };
    function pane(k:string,x:number,y:number,d:number,w:number,h:number,slope=0) {
      const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2;
      p.quad(k,xyz(a,c,d),xyz(b,c,d),xyz(b,e,d+slope),xyz(a,e,d+slope));
    }
    return {at,xyz,box,pane};
  }
  return {...station,face};
}
export type PujiangFrame=ReturnType<typeof pujiangFaces>;
export type Elevation=ReturnType<PujiangFrame['face']>;

// Curtains and the dim transom sit behind the narrow metal glazing bars.
// Alternating the two curtains leaves some river reflections in daylight.
export function riverRoom(p:Plot,{pane,xyz}:Elevation,x:number,y:number,w:number,h:number,d:number,index:number) {
  const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2;
  pane(index%5===1?'river':'sky',x,y,d,w,h);
  if (index%11===4) return;
  pane(index%4===2?'porcelain':'silk',x,y-.012*h,d+.013,w*.748,h*.932);
  for(const sign of [-1,1]) {
    const corner=sign<0?a:b;
    const f=sign*w;
    const tie=sign<0?.157:(index%3===1?.293:.161);
    const vr=(t:number,height:number)=>xyz(corner-f*t,height,d+.026);
    const A=vr(.09,c+.052),B=vr(tie,c+.052),C=vr(tie+.139,e-.084),D=vr(.09,e-.084);
    if (sign<0) p.quad('drape',A,B,C,D);
    else p.quad('drape',D,C,B,A);
    const t=tie-.016;
    const fold=(u:number,h:number)=>xyz(corner-f*u,h,d+.036);
    const F=fold(t,c+.082),G=fold(t+.014,c+.082),H=fold(t+.134,e-.146),I=fold(t+.102,e-.146);
    if(sign<0) p.quad('stone-joint',F,G,H,I);
    else p.quad('stone-joint',I,H,G,F);
  }
  pane('bronze',x,e-.127,d+.043,w*.886,.13);
  pane('honey',x,e-.205,d+.05,w*.698,.048);
  pane('bronze',x,c+.211,d+.046,w*.895,.139);
  furnishings(p,{pane,xyz},x,y,w,h,d+.049,index);
  pane('screen',x,y,d+.082,w,h);
}

function furnishings(p:Plot,f:Pick<Elevation,'pane'|'xyz'>,x:number,y:number,w:number,h:number,d:number,index:number) {
  const {pane,xyz}=f;
  const base=y-h/2+.091;
  // The dining table and chair backs read in silhouette through the
  // glazing. Use the same strips as the curtains without separate meshes.
  const c=x+w*((index%5)-2)*.041;
  pane('bronze',c,base+.667,d,w*.531,.082);
  pane(index%3?'bronze':'ochre',c,base+.396,d+.007,w*.465,.49);
  for(const side of [-1,1]) {
    const u=c+side*w*.185;
    const corner=(dx:number,j:number)=>xyz(u+dx,base+j,d+.015);
    p.quad('bronze',corner(-.214,.216),corner(.214,.216),corner(.259,.953),corner(-.259,.953));
    pane(index%4===1?'river':'stone-joint',u,base+.734,d+.019,.397,.34);
    pane('porcelain',c+side*.207,base+.733,d+.013,.226,.036);
    pane('honey',c+side*.309,base+.819,d+.014,.027,.167);
  }
  const t=c+(index%2?.171:-.073);
  if(index%3===0) {
    pane('bronze',t,base+.922,d+.015,.044,.369);
    const radial=(r:number,j:number)=>xyz(t+r,base+j,d+.017);
    p.quad('porcelain',radial(-.173,1.064),radial(.173,1.064),radial(.092,1.331),radial(-.092,1.331));
  } else {
    const h0=y+h*.103;
    pane('bronze',t,h0+.134*h,d-.012,.031,.271*h);
    pane('bronze',t,h0,d-.01,.625,.046);
    for(const s of [-1,0,1]) pane('porcelain',t+s*.277,h0+.093,d-.003,.117,.142);
  }
}
