import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, panel, type Face, type Lot, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Metres relative to the warehouse centre. The river house has its own
// bearing, so its window line stays behind the raised ferry promenade.
export const bearing=.0456;
export const street=.27, lobby=5.214, upper=10.058, roof=14.902;
export const floors=[street,lobby,upper,roof] as const;
export const width=31.18,length=71.04,half=width/2,end=length/2;
export const west=localFace(-half,0,Math.PI/2),east=localFace(half,0,-Math.PI/2);
export const north=localFace(0,-end,Math.PI),south=localFace(0,end,0);
export const front=localFace(0,0,Math.PI),back=localFace(0,0,0);
export const sides=[-1,1] as const;
export const rect=(a:number,b:number,c:number,d:number):Plan=>[[a,c],[b,c],[b,d],[a,d]];
export const raise=([x,y,z]:Vec3,h:number):Vec3=>[x,y+h,z];

export function hospitalKit(lots:Lot,material:MaterialFactory,font:Font){
  const site=block('Qinhuangdao Warehouse B and River House',[1256.9,141.65],lots,material);
  const {g,finish}=site;
  const m={
    cream:finish('rendered structure',0xe4dfce,.048,.683,.138),
    plaster:finish('plaster',0xc7baaa,.039,.702,.157),
    brick:exteriorFinish(finish('ochre infill brick',0xba9a70,.066,.72,.188),'brick'),
    stone:exteriorFinish(finish('banded limestone',0xc4b39c,.076,.599,.15),'cladding'),
    pave:exteriorFinish(finish('grey pavers',0x868486,.05,.686,.116),'terrace'),
    road:exteriorFinish(finish('roof felt',0x6e5a4f,.041,.811,.059),'tarmac'),
    white:finish('enamel',0xf2f2e8,.091,.409,.255),
    iron:finish('cast iron',0x282a2c,.49,.403,.103),
    zinc:finish('steel',0x969fa5,.538,.325,.119),
    black:finish('shadow lining',0x18202a,.272,.507,.053),
    glass:regentGlass(finish('clear glass',0x8cabb7,.085,.178,.026)),
    shade:architecturalGlass(finish('blue glass',0x4f7584,.096,.179,.043)),
    frost:finish('opal glass',0x9eb8b9,.176,.345,.239),
    oak:exteriorFinish(finish('oak panels',0x906141,.057,.476,.207),'timber'),
    dark:exteriorFinish(finish('polished black marble',0x272527,.138,.223,.091),'marble'),
    pale:exteriorFinish(finish('pale marble',0xddd8ce,.093,.256,.247),'marble'),
    sofa:finish('boucle',0xe3d7c9,.021,.833,.218),
    slate:finish('blue upholstery',0x697f87,.027,.744,.195),
    gold:finish('brushed brass',0xc09556,.586,.298,.252),
    copper:exteriorFinish(finish('archive bronze',0xa5674b,.273,.551,.232),'dash'),
    patina:finish('deep bronze',0x603827,.379,.506,.171),
    edge:finish('relief highlights',0xcd8964,.38,.438,.275),
    blue:finish('enamel blue',0x263b6b,.109,.443,.286),
    red:finish('lacquer red',0xa32f3c,.143,.383,.302),
    leaf:bedding(finish('terrace planting',0x436535,.027,.751,.194)),
    light:galleryLight(finish('opal lamps',0xf7fbff,.043,.274,1.268)),
    glow:galleryLight(finish('warm galleries',0xffdaa3,.029,.326,1.249)),
    mint:galleryLight(finish('entry markers',0x72deb1,.029,.342,.947)),
  };
  type Finish=THREE.Material;
  const members=new Map<Finish,Members>();
  function batch(mat:Finish) {
    let b=members.get(mat);
    if(!b){b=new Members(g,mat);members.set(mat,b);}
    return b;
  }
  function bar(mat:Finish,a:Vec3,b:Vec3,w:number,d=w,n=4) {
    batch(mat).strut(a,b,w,n,d);
  }
  function box(mat:Finish,x:number,y:number,z:number,w:number,h:number,d:number) {
    g.box([w,h,d],[x,y,z],mat);
  }
  function plate(mat:Finish,f:Face,u:number,y:number,v:number,w:number,h:number,d:number) {
    panel(g,f,[w,h,d],[u,y,v],mat);
  }
  function facePanel(mat:Finish,f:Face,u:number,y:number,v:number,w:number,h:number){
    const a=u-w*.5,b=u+w*.5,l=y-h*.5,t=y+h*.5;
    batch(mat).quad(f(a,l,v),f(b,l,v),f(b,t,v),f(a,t,v),0,0,h,w);
  }
  function slab(mat:Finish,p:Plan,y:number,h:number,holes?:Plan[]) {
    g.extrude({points:p,holes},y-h,h,mat);
  }
  function disk(mat:Finish,x:number,y:number,z:number,r:number,h:number,top=r,n=12) {
    g.add(new THREE.CylinderGeometry(top,r,h,n),mat,[x,y,z]);
  }
  function guard(path:Vec3[],mat:Finish=m.iron,h=1.076,spacing=1.581,grip=mat,rails=3){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      const n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/spacing));
      bar(grip,raise(a,h),raise(b,h),.059,.053);
      for(let j=0;j<rails;j++){
        const t=.134+(h-.372)*j/Math.max(1,rails-1);
        bar(mat,raise(a,t),raise(b,t),.023);
      }
      for(let j=i===1?0:1;j<=n;j++){
        const p:Vec3=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,a[2]+(b[2]-a[2])*j/n];
        if(j===n&&i===path.length-1&&path[0].every((v,k)=>Math.abs(v-p[k])<1e-6))continue;
        bar(mat,p,raise(p,h),.047);
      }
    }
  }
  function group(){
    for(const b of members.values())b.flush();
    const q=site.group();
    for(const child of q.children as THREE.Mesh[])child.geometry.rotateY(-bearing);
    return q;
  }
  return {m,g,font,box,bar,plate,batch,slab,facePanel,disk,guard,group};
}
export type Hospital=ReturnType<typeof hospitalKit>;
