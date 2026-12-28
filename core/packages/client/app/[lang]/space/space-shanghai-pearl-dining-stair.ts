import { Vector2 } from 'three';
import { at, coreAxis, level, turn, type Dining } from './space-shanghai-pearl-dining-kit';

const ri=10.2, ro=12.2, treads=22;
const lower=263.24-level;
const start=coreAxis+turn/6-turn/20, end=start+turn/10;
const a=(step:number)=>start+(end-start)*step/treads;
const h=(step:number)=>lower*(1-step/treads);

// The landing and the ceiling below share the same twenty-two chord pairs.
export function stairOpening() {
  const edge=(r:number)=>Array.from({length:treads+1},(_,j)=>new Vector2(r*Math.cos(a(j)),r*Math.sin(a(j))));
  return [...edge(ri),...edge(ro).reverse()];
}

export function diningStair(k:Dining) {
  const {m,ring,skin,quad,bar,station,box}=k;
  skin(m.brass,ri,-.36,0,treads,false,start,end);
  skin(m.brass,ro,-.36,0,treads,true,start,end);
  for(let i=0;i<treads;i++) {
    const l=a(i),u=a(i+1),y0=h(i),y1=h(i+1);
    const base0=Math.max(lower,y0-.14), base1=y1-.14;
    ring(m.marble,ri,ro,y1,1,false,l,u);
    ring(m.brass,ri+.055,ro-.055,y1+.002,1,false,l+.0003,l+.0031);
    quad(m.ivory,at(ri,l,y0),at(ri,l,y1),at(ro,l,y1),at(ro,l,y0));
    quad(m.lamp,at(ri+.15,l-.0002,y1-.054),at(ri+.15,l-.0002,y1-.027),
      at(ro-.15,l-.0002,y1-.027),at(ro-.15,l-.0002,y1-.054));
    quad(m.shade,at(ri,l,base0),at(ro,l,base0),at(ro,u,base1),at(ri,u,base1));
    quad(m.ash,at(ri,l,base0),at(ri,u,base1),at(ri,u,y1),at(ri,l,y1));
    quad(m.ash,at(ro,l,base0),at(ro,l,y1),at(ro,u,y1),at(ro,u,base1));
    for(const r of [ri+.076,ro-.076]) {
      quad(m.glass,at(r,l,y0+.21),at(r,l,y0+1.043),at(r,u,y1+1.043),at(r,u,y1+.21));
      bar(m.chrome,at(r,l,y0+1.042),at(r,u,y1+1.042),.054,.058);
      bar(m.brass,at(r,l,y0+.203),at(r,u,y1+.203),.035,.068);
      if(i%3===0 || i===treads-1)station(l+.0015,r,()=>box(m.chrome,0,y1+.462,0,.046,.935,.039,0));
    }
  }
  for(const r of [ri-.052,ro+.052]) {
    skin(m.glass,r,.068,1.063,treads,false,start,end);
    k.arc(m.ash,r-.036,r+.036,1.047,1.104,treads,start,end);
    k.arc(m.brass,r-.038,r+.038,.006,.077,treads,start,end);
    for(let i=0;i<=treads;i+=2)station(a(i),r,()=>box(m.chrome,0,.552,0,.044,1.05,.036,0));
  }
  // Guard the end above the lowest tread. Only the south landing is open.
  station(start,(ri+ro)/2,()=>{
    box(m.brass,0,-.18,0,2,.36,.034,0);
    box(m.ash,0,1.074,-.02,2.106,.061,.075);
    box(m.brass,0,.045,-.02,2.106,.081,.06);
    quad(m.glass,[-1.042,.068,-.02],[1.042,.068,-.02],[1.042,1.064,-.02],[-1.042,1.064,-.02]);
  });
}
