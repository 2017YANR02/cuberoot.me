import { ShapeUtils, Vector2 } from 'three';
import { counterclockwise, localFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { MaterialFactory } from './space-shanghai-geometry';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { bundOrigin, bundPoint } from './space-shanghai-banks31-jiangnan-haiwaitan-plan';
import { footing, signs, yard } from './space-shanghai-banks31-jiangnan-kit';

export function commercial(name:string,origin:Point,lots:Lot,material:MaterialFactory) {
  const [x,z]=bundPoint(...origin),end=bundPoint(1,0);
  const k=yard(name,[x,z],lots,material);
  const {plan,build}=k.axes([bundOrigin[0]-x,bundOrigin[1]-z],[end[0]-x,end[1]-z]);
  const {paint,box}=k;
  const steel=paint('Stainless trim',0x9ca6aa,.531,.33,.091);
  const ivory=paint('Warm silver',0xd1d4d2,.368,.357,.114);
  const dark=paint('Manganese frames',0x292e37,.321,.451,.048);
  const stone=paint('Sandstone',0xb7a58e,.097,.759,.134,'cladding');
  const glass=paint('Lobby glass',0x405c68,.43,.221,.028,'glass');
  const brass=paint('Bronze trim',0xad8860,.667,.388,.163);
  const light=paint('Edge luminaires',0xffdea8,.221,.47,1.732);
  const roof=paint('Plant roof',0x777676,.209,.718,.049,'terrace');
  const grilles=paint('Mechanical screens',0x454b52,.416,.506,.073,'louvre');

  function windows(label:string,color:number,id:'laminate'|'guestbay'|'apartment'|'bluecap'|'crease') {
    const m=paint(label,color,.448,.195,.011);
    curtain(m.material,id);
    return m;
  }
  // One flat bay per source-map edge. Closing the roof and underside
  // separately keeps the concave recesses of the hotel and shops.
  function slab(m:Members,ring:Plan,top:number,bottom=footing,finish=roof) {
    const p=counterclockwise(ring);
    const at=(i:number,y:number):Vec3=>[p[i][0],y,p[i][1]];
    for(const [a,b,c] of ShapeUtils.triangulateShape(p.map(v=>new Vector2(...v)),[])) {
      finish.triangle(at(a,top),at(c,top),at(b,top));
      m.triangle(at(a,bottom),at(b,bottom),at(c,bottom));
    }
    for(let i=0;i<p.length;i++) {
      const j=(i+1)%p.length;
      m.quad(at(i,bottom),at(i,top),at(j,top),at(j,bottom));
    }
  }
  function entry(f:Face,u:number,w:number,y:number,h:number,out=.382) {
    box(dark,u,y+h/2,out-.198,w+.527,h+.24,.473,f);
    const a=u-w/2,b=u+w/2;
    sheet(glass,f,y+.014,y+h,a,b,out+.055,0,0,4,1);
    for(let i=0;i<=4;i++)box(brass,a+i*w/4,y+h/2,out+.102,.088,h,.124,f);
    for(const v of [.23,h-.786,h])box(brass,u,y+v,out+.098,w,.113,.112,f);
    for(const s of signs) {
      box(steel,u+s*(w/2+.217),y+h/2,out-.164,.251,h+.314,.731,f);
      box(brass,u+s*.198,y+1.395,out+.268,.054,1.411,.171,f);
    }
    box(light,u,y+h+.098,out+.138,w+.037,.074,.144,f);
  }
  function chiller(f:Face,x:number,y:number,z:number,w:number,d:number,h:number,n=8) {
    box(grilles,x,y+h/2,z,w,h,d,f);
    box(steel,x,y+h,z,w+.142,.143,d+.125,f);
    for(let i=0;i<n;i++)box(dark,x,y+h+.107,z+(i-(n-1)/2)*d/(n+1),w-.283,.095,d/(n+2)*.712,f);
    for(const s of signs)box(steel,x+s*(w/2-.083),y+h/2,z,.174,h+.237,d+.202,f);
  }
  function faceOf(x:number,z:number,a:number,s:number,w:number,d:number,end=false) {
    const frame=localFace(x,z,a);
    const face:Face=(u,y,v=0)=>end?frame(s*(w/2+v),y,-s*u):frame(s*u,y,s*(d/2+v));
    return face;
  }
  return {...k,build,plan,steel,ivory,dark,stone,glass,brass,light,roof,grilles,windows,slab,entry,chiller,faceOf};
}
export type Commercial=ReturnType<typeof commercial>;
