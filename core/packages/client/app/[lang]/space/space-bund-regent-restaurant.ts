import type { CityGeometry } from './space-shanghai-geometry';
import { localFace, panel, type Plan } from './space-shanghai-block';
import { drum, pool, type Paint } from './space-bund-regent-kit';
import { table } from './space-bund-regent-seating';

// The restaurant joins the curved east wing just beyond the last lobby
// window. Only the occupied strip visible through its glazing is fitted out.
export function diningBay(g:CityGeometry,m:Paint,edge:Plan,floor:number,ceiling:number,bays:number) {
  const start=15.716,end=edge[0][0]-.068;
  const width=end-start, centre=(end+start)/2, pitch=width/bays;
  const back=9.648,h=ceiling-floor,top=floor+h;
  const plan:Plan=[...edge,[start,back],[end,back]];
  g.extrude({points:plan},floor-.042,.042,m.paving);
  g.extrude({points:plan},ceiling,.061,m.wood);
  g.box([width,h,.176],[centre,floor+h/2,back],m.wood);
  for(const x of [start,end]) {
    g.box([.12,h,6.224],[x,floor+h/2,back+3.108],m.silk);
  }
  for(let i=0;i<bays;i++) {
    const x=start+(i+.5)*pitch;
    const face=localFace(x,back,0);
    const middle=floor+h*.528;
    panel(g,face,[pitch-.457,h-.523,.103],[0,middle,.132],m.brass);
    panel(g,face,[pitch-.559,h-.641,.101],[0,middle,.174],m.silk);
    panel(g,face,[pitch-.781,.48,.893],[0,floor+.279,.586],m.wood);
    panel(g,face,[pitch-.818,.191,.883],[0,floor+.517,.676],m.blue);
    panel(g,face,[pitch-.823,.633,.219],[0,floor+.864,.334],m.blue);
    panel(g,face,[pitch-.823,.019,.24],[0,floor+1.187,.344],m.brass);
    for(const s of [-1,1]) {
      const u=s*(pitch/2-.58);
      panel(g,face,[.176,1.298,.21],[u,middle,.372],m.gold);
      drum(g,face(u,middle,.487),.113,1.057,m.panel,.112,8);
      pool(m,face(u,middle,.767),1.153);
    }
    const depth=floor<1&&i>3&&i<6?4.83:4.024;
    const y=top-1.063;
    drum(g,face(0,y+.521,depth),.018,1.075,m.brass,.017,8);
    drum(g,face(0,y,depth),.491,.279,m.panel,.37,16);
    drum(g,face(0,y-.156,depth),.493,.05,m.brass,.478,16);
    drum(g,face(0,y-.189,depth),.434,.034,m.light,.434,16);
    pool(m,face(0,y-.356,depth),1.932,2.91);
    table(g,[x,back+depth],floor,m,i%2?'tea':'dinner',i%3?1:-1);
  }
}
