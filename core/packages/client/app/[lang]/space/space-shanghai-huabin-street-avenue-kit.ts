import { block, localFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { box } from './space-shanghai-huangpu-street-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// One set of finishes for the low cream brick residences, their polished
// stone podiums and the detached one-storey shops along Longteng Avenue.
export function avenueKit(name:string,anchor:Point,lots:Lot,material:MaterialFactory) {
  const {g,finish,group}=block(name,anchor,lots,material);
  const all:Members[]=[];
  const batch=(m:ReturnType<MaterialFactory>)=>{
    const members=new Members(g,m);
    all.push(members);
    return members;
  };
  const clay=batch(exteriorFinish(finish('Pale facing brick',0xc4b099,.03,.812,.023),'brick'));
  const coping=batch(finish('Cream sill',0xd6caba,.076,.723,.039));
  const stone=batch(exteriorFinish(finish('Flamed stone',0x564f4c,.053,.716,.029),'brick'));
  const dark=batch(finish('Graphite reveals',0x373a3c,.202,.56,.027));
  const frame=batch(finish('Anodised frames',0xaeb0ac,.516,.357,.042));
  const glass=batch(curtain(finish('Folding windows',0x7894ac,.303,.236,.002),'apartment'));
  const shop=batch(curtain(finish('Shop windows',0x516770,.296,.246,.002),'entrance'));
  const enamel=batch(finish('Letter faces',0xece4d3,.041,.582,.823));
  const face=({x,z,yaw}:{x:number;z:number;yaw:number})=>localFace(x-anchor[0],z-anchor[1],yaw);
  const local=(plan:Plan)=>plan.map(([x,z]):Point=>[x-anchor[0],z-anchor[1]]);
  const slab=(m:Members,points:Plan,base:number,top:number)=>g.extrude({points},base,top-base,m.material);

  // Retain the real depth at the jambs and sill. Narrow window bars
  // share a single tangent plane in front of the recessed glazing.
  function window(f:Face,u:number,lo:number,hi:number,w:number,out:number,n:number,idx:number,trim=frame) {
    const l=u-w/2,r=u+w/2,bar=lo+.298*(hi-lo);
    sheet(dark,f,lo-.058,hi+.058,l-.058,r+.058,out);
    sheet(glass,f,lo,hi,l,r,out+.021,idx,0,idx+n,1);
    sheet(trim,f,bar-.027,bar+.027,l,r,out+.046);
    for(let j=1;j<n;j++){
      const x=l+j*w/n;
      sheet(trim,f,lo,hi,x-.024,x+.024,out+.057);
    }
    box(coping,f,u,lo-.125,out+.018,w+.237,.141,.232);
  }

  function entrance(f:Face,u:number,lo:number,hi:number,w:number,out:number,idx:number,trim=frame) {
    const l=u-w/2,r=u+w/2;
    sheet(dark,f,lo-.062,hi+.081,l-.081,r+.081,out);
    sheet(shop,f,lo,hi,l,r,out+.026,idx,0,idx+2,1);
    for(const x of [l,u,r])box(trim,f,x,(lo+hi)/2,out+.061,.064,hi-lo,.094);
    box(trim,f,u,hi-.573,out+.065,w,.082,.074);
    for(const s of [-1,1]) {
      const x=u+s*.113;
      box(frame,f,x,lo+1.152,out+.175,.036,.684,.037);
      for(const y of [.889,1.415])box(frame,f,x,lo+y,out+.134,.038,.037,.099);
    }
  }

  function flush(){
    all.forEach(m=>m.flush());
    return group();
  }
  return {g,finish,batch,clay,coping,stone,dark,frame,glass,shop,enamel,face,local,slab,window,entrance,flush};
}
export type AvenueKit=ReturnType<typeof avenueKit>;
