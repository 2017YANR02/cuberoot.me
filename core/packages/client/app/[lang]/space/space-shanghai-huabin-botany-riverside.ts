import { block, front, localFace, sides } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { bankLawns, riversideGrade, westRiverside } from './space-shanghai-huabin-botany-riverside-plan';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { leaf, type Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';

export function riverHouses({g,finish,plot,plants}:ReturnType<typeof block>&{plot:Plot;plants:Plants}) {
  const lawn=plot.surface('Canal edge','turf',0x697c48,.003,.959,.018);
  for (const points of bankLawns) botanySlab(g,points,.65+riversideGrade,lawn);
  for (const [i,[x,z,h,r]] of westRiverside.trees.entries()) {
    const density=.5+.5*Math.sin(x*.14-z*.31);
    if (density>.25) {
      plants.tuft(leaf.privet,x-.81,-.069,z+.91,3.841,.668+1.21*density,5,.279);
      plants.tuft(leaf.spiraea,x+1.53,-.065,z-.29,2.934,.471+.571*density,4,.316);
    }
    if (i%5!==1 && i%7!==4)continue;
    for(let j=0;j<7;j++) {
      const a=(j/7+plot.random()*.04)*Math.PI*2;
      plants.spray(leaf.willow,'tree',x+Math.sin(a)*r*.93,h*.284,z-Math.cos(a)*r*.93,
        r*1.38,h*.422,a,-r*.44,.087);
    }
  }
  const tile=new Members(g,exteriorFinish(finish('Dark red tile',0x70404a,.057,.744,.026),'tile'));
  const plaster=new Members(g,plot.surface('Pale green render','concrete',0xabcb98,.02,.826,.037));
  const stone=new Members(g,finish('Ivory mouldings',0xefede1,.058,.762,.041));
  const trim=new Members(g,finish('Clinker',0x5d403a,.047,.88,.033));
  const glass=new Members(g,curtain(finish('Grey windows',0x566d78,.288,.326,.004),'apartment'));
  for(const {x,z,w,d,yaw,height,points,wing} of westRiverside.bodies) {
    const f=localFace(x,z,-yaw),eave=height-2.588;
    const hip=(cx:number,cz:number,width:number,length:number,top:number) => {
      const axis=width>length;
      const edge=Math.max(width,length)/2+.449,depth=Math.min(width,length)/2+.449;
      const span=Math.max(.439,edge-depth*.883);
      const [a,,b]=f(cx,0,cz);
      const face=localFace(a,b,-yaw+(axis?0:Math.PI/2));
      const l=face(-edge,eave,-depth),p=face(-edge,eave,depth);
      const r=face(edge,eave,depth),q=face(edge,eave,-depth);
      const u=face(-span,top),v=face(span,top);
      tile.quad(l,u,v,q);
      tile.quad(u,p,r,v);
      tile.triangle(l,p,u);
      tile.triangle(v,r,q);
      for (const [t,s] of [[l,u],[p,u],[r,v],[q,v],[u,v]])trim.strut(t,s,.148);
    };
    if(wing) {
      hip(0,0,w,d,height);
      hip(Math.sign(wing)*(w-Math.abs(wing))/2,d/2+2.09,Math.abs(wing)-.22,7.288,height-.587);
    } else {
      hip(0,-d*.219,w,d*.56,height);
      hip(0,d*.275,w,d*.444,height-.418);
    }
    g.extrude({points},eave-.331,.33,stone.material);
    botanySlab(g,points,eave-.34,plaster.material);
    // Two storeys are visible in the project photograph. The opening
    // rhythm and the projecting entrance canopies are approximations.
    sides(points,(a,b,side,len)=>{
      const face=front(a,b),n=Math.max(1,Math.round((len-1.409)/3.452)),pitch=(len-1.126)/n;
      const bay=Math.min(1.217,.319*pitch);
      const h=(eave-.53)/2;
      for(let j=0;j<n;j++) {
        const p=(j+.5-n/2)*pitch;
        const entrance=j===Math.floor(n/2)&&side===2&&len>8.1;
        for(let k=0;k<2;k++) {
          const lo=entrance&&!k?.177:.794+k*h,hi=h*(k+1)-.513;
          sheet(glass,face,lo,hi,p-bay,p+bay,.121,2*j,k,2*j+2,k+1);
          box(face,stone,p,lo-.066,.129,2*bay+.327,.142,.338);
          box(face,stone,p,hi+.087,.148,2*bay+.377,.179,.339);
          for(const i of [-1,1]) {
            const u=p+i*bay;
            sheet(stone,face,lo,hi,Math.min(u,u+i*.138),Math.max(u,u+i*.138),.178);
            const lip=i<0?.013:.178;
            stone.quad(face(u,lo,lip),face(u,hi,lip),face(u,hi,.191-lip),face(u,lo,.191-lip));
          }
          sheet(stone,face,lo,hi,p-.041,p+.041,.158);
          sheet(stone,face,hi-.512,hi-.449,p-bay,p+bay,.155);
        }
        if(entrance) {
          box(face,trim,p,h-.267,.697,2*bay+.713,.26,1.482);
          box(face,stone,p,h-.128,.703,2*bay+.82,.105,1.554);
        }
      }
      for(const i of [-1,1])box(face,stone,i*(len/2-.174),eave/2,.058,.369,eave,.152);
      box(face,stone,0,.232,.089,len+.124,.461,.216);
      box(face,stone,0,h,.08,len+.213,.181,.244);
      box(face,stone,0,eave-.178,.156,len+.637,.347,.552);
      box(face,trim,0,eave-.038,.411,len+.877,.094,.103);
    });
  }
  for(const m of [tile,plaster,stone,trim,glass])m.flush();
}
