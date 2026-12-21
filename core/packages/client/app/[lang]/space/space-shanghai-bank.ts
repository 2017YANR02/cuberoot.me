import type { MaterialFactory } from './space-shanghai-geometry';
import { between, front, sides, type Lot, type Plan, type Point } from './space-shanghai-block';
import { apartments, sheet, type Plate } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { curtain } from './space-shanghai-curtain';
import { up } from './space-shanghai-tower-layout';

export function bank(name:string,anchor:Point,lots:Lot,material:MaterialFactory,tint:number,profile:'laminate'|'guestbay'|'crease'='laminate'){
  const k=apartments(name,anchor,lots,material);
  const {g,finish,trim,post}=k;
  const windows=new Members(g,curtain(finish('office wall',tint,.449,.196,.001),profile));
  const entrance=new Members(g,curtain(finish('lobby wall',0x80949d,.38,.212,.001),'entrance'));
  const satin=new Members(g,finish('brushed aluminium',0xc6cecf,.581,.319,.082));
  const spandrel=new Members(g,finish('shadow box',0x44545d,.521,.245,.051));
  const granite=new Members(g,k.stone);
  const lobby=(p:Plate,grid:number[],module=1.63,rail=.138,open=-1)=>{
    const [lo,hi]=p.y;
    sides(p.xz as Plan,(a,b,i,w)=>{
      if(i===open||w<.005)return;
      const f=front(a,b),n=Math.max(1,Math.round(w/module));
      const levels=[lo,...grid.filter(y=>y>lo+.01&&y<hi-.01),hi];
      for(let j=1;j<levels.length;j++){
        const start=levels[j-1],end=levels[j];
        sheet(entrance,f,start,end,-w/2,w/2,0,0,j-1,n,j);
        trim.strut(f(-w/2,end-.083,.054),f(w/2,end-.083,.054),.19,4,rail);
        if(end-start>4.7)post.strut(f(-w/2,start+3.12,.044),f(w/2,start+3.12,.044),.117,4,.095);
      }
      for(let j=0;j<n;j++){
        const x=between(a,b,j/n);
        post.strut(up(x,lo),up(x,hi),.132);
      }
    });
  };
  function assemble(){
    for(const m of [windows,entrance,satin,spandrel,granite])m.flush();
    return k.build();
  }
  return {...k,windows,entrance,satin,spandrel,granite,lobby,assemble};
}
export type Bank=ReturnType<typeof bank>;
