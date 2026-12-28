import { IcosahedronGeometry, type Material } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { onFace, type Face } from './space-shanghai-block';
import { sides, type Hospital } from './space-shanghai-bund-qin-hospital-kit';
import type { Vec3 } from './space-state';

export function plant(k:Hospital,x:number,y:number,z:number,r:number,orchid=false){
  const {m,bar,batch,disk}=k;
  disk(orchid?m.white:m.gold,x,y+.677*r,z,.628*r,1.354*r,.881*r,9);
  disk(m.patina,x,y+1.351*r,z,.779*r,.029*r,.797*r,9);
  const leaf=batch(m.leaf);
  for(let i=0;i<11;i++){
    const a=x*.318+z*.528+i*2.396,s=Math.sin(a),c=Math.cos(a);
    const point=(u:number,v:number,h:number):Vec3=>[x+(c*u+s*v)*r,y+h*r,z+(s*u-c*v)*r];
    const base=point(.124,0,1.329);
    const span=1.473-.063*i,peak=3.037+.124*i;
    const p=point(span,0,peak-.893+i*.103),mid=point(span*.527,0,peak+.113);
    const a1=point(span*.452,.191,peak),a2=point(span*.452,-.191,peak);
    leaf.triangle(base,a1,mid);leaf.triangle(base,mid,a2);
    leaf.triangle(a1,p,mid);leaf.triangle(mid,p,a2);
    leaf.triangle(base,p,a1);leaf.triangle(base,a2,p);
  }
  if(!orchid)return;
  for(const s of sides){
    const start:Vec3=[x+s*r*.171,y+1.314*r,z];
    const mid:Vec3=[x+s*r*.422,y+4.436*r,z+.278*r*s];
    const end:Vec3=[x+s*r*1.241,y+5.193*r,z+.531*r*s];
    bar(m.leaf,start,mid,.012);bar(m.leaf,mid,end,.011);
    for(let j=0;j<3;j++){
      const w=j*.437;
      const c:Vec3=[w*mid[0]+(1-w)*end[0],w*mid[1]+(1-w)*end[1],w*mid[2]+(1-w)*end[2]];
      const bloom=new IcosahedronGeometry(.419*r,0).scale(.91,.901,.692).rotateY(w);
      k.g.add(bloom,m.white,c);
      k.g.add(new IcosahedronGeometry(.152*r,0),m.gold,[c[0]+r*.283,c[1],c[2]]);
    }
  }
}

export function settee(k:Hospital,f:Face,y:number,n:number,fabric:Material){
  const {m,plate}=k;
  const w=n*.731;
  const soft=(u:number,h:number,v:number,a:number,b:number,c:number,r:number)=>{
    const cushion=new RoundedBoxGeometry(a,b,c,1,r);
    onFace(k.g,f,cushion.translate(u,y+h,v),fabric);
  };
  for(const s of sides) {
    for(const t of sides)plate(m.gold,f,s*w*.451,y+.082,t*.317,.053,.16,.057);
    plate(fabric,f,s*(w*.5+.073),y+.466,.009,.151,.603,.862);
    plate(fabric,f,s*(w*.5+.073),y+.771,.015,.173,.075,.841);
  }
  plate(fabric,f,0,y+.224,0,w+.139,.23,.819);
  plate(m.gold,f,0,y+.147,0,w+.121,.034,.835);
  plate(fabric,f,0,y+.577,-.331,w+.149,.835,.207);
  for(let i=0;i<n;i++){
    const u=(i-(n-1)/2)*.731;
    soft(u,.436,.108,.729,.198,.71,.066);
    soft(u,.788,-.18,.726,.621,.216,.086);
  }
}

export function teaTable(k:Hospital,x:number,y:number,z:number,white:boolean,flowers=false){
  const {m,box,disk}=k;
  const leg=white?m.gold:m.iron;
  disk(leg,x,y+.034,z,.276,.044,.278,10);
  disk(leg,x,y+.259,z,.037,.443,.047,7);
  disk(white?m.pale:m.dark,x,y+.494,z,.462,.047,.462,18);
  box(m.blue,x-.113,y+.524,z+.213,.241,.023,.263);
  box(m.white,x-.131,y+.544,z+.195,.217,.019,.249);
  box(m.red,x-.105,y+.558,z+.158,.162,.009,.052);
  if(flowers)plant(k,x+.122,y+.521,z-.061,.137,true);
  else{
    disk(m.white,x+.175,y+.535,z+.015,.104,.026,.102,10);
    disk(m.white,x+.177,y+.601,z+.013,.052,.114,.072,10);
    disk(m.patina,x+.177,y+.662,z+.013,.058,.007,.059,9);
  }
}

export function bayLights(k:Hospital,x:number,y:number,z:number,w:number,d:number){
  const {m,box}=k;
  box(m.plaster,x,y-.051,z,w,.158,d);
  for(const s of sides){
    box(m.white,x+s*(w/2-.047),y-.182,z,.093,.141,d);
    box(m.white,x,y-.182,z+s*(d/2-.051),w-.186,.143,.102);
    box(m.glow,x+s*(w/2-.171),y-.143,z,.158,.03,d-.222);
    box(m.glow,x,y-.143,z+s*(d/2-.179),w-.532,.03,.144);
  }
  box(m.light,x,y-.156,z,w*.266,.067,d*.269);
}
