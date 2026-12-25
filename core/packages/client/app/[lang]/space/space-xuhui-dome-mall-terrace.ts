import type { Plan, Point } from './space-shanghai-block';
import { leaf, type Plants } from './space-xuhui-botany';
import { facade } from './space-xuhui-elements';
import { offset } from './space-xuhui-kit';
import { loop, walk } from './space-xuhui-dome-mall-common';
import type { Plot } from './space-xuhui-plot';
import { mix, polar, right } from './space-xuhui-survey';

export function table(p:Plot,x:number,z:number,angle:number,y:number,tint='marine') {
  const f=facade(p,x,z,angle);
  f.box(tint,0,y+.764,0,.78,.074,.816);
  f.pole('steel',0,0,y,y+.74,.082,8);
  f.box('smoked',0,y+.051,0,.434,.078,.438);
  for(const side of [-1,1]){
    const u=side*.713;
    f.box(tint,u,y+.433,0,.416,.059,.438);
    for(const k of [-1,1]){
      const v=k*.184;
      const start=u+side*.163;
      f.beam('steel',[u-side*.188,y+.012,v],[u-side*.14,y+.423,v],.028);
      f.beam('steel',[start,y+.012,v],[start+side*.041,y+.792,v],.029);
    }
    for(const h of [.659,.781])f.box(tint,u+side*.196,y+h,0,.022,.096,.421);
  }
}

function capsule(x:number,z:number,a:number,w:number,d:number):Plan{
  const points:Plan=[];
  for(const s of [1,-1])for(let k=0;k<=8;k++){
    const t=right*(.25*k-1);
    points.push(offset(x,z,a,s*(w-d+d*Math.cos(t))*.5,s*d*Math.sin(t)*.5));
  }
  return points;
}

// Continuous cast-stone seating with a hardwood insert and a recessed
// strip below the rim. The shrubs share a single district atlas.
export function benchBed(p:Plot,plants:Plants,x:number,z:number,a:number,w:number,y:number) {
  const outline=capsule(x,z,a,w,1.526);
  p.slab('precast',outline,y-.074,y+.424);
  p.slab('verge',capsule(x,z,a,w-.157,1.332),y+.414,y+.462);
  p.line('honey',loop(outline),y+.327,.046,.032);
  p.line('zinc',loop(outline),y+.439,.078,.075);
  const f=facade(p,x,z,a);
  for(const s of [-1,1])f.box('precast',s*(w*.5-.898),y+.235,-.852,.174,.409,.543);
  for(let i=0;i<5;i++)f.box('plank',0,y+.465,-.751-.084*i,w-1.36,.069,.072);
  const count=Math.ceil(w/.193);
  for(let j=0;j<count;j++){
    const u=(j/(count-1)-.5)*(w-.831),v=Math.sin(7*j)*.264;
    const [cx,cz]=offset(x,z,a,u,v);
    plants.tuft(j%4===0?leaf.spiraea:leaf.privet,cx,y+.448,cz,.837,.487+p.random()*.179,3);
    if(j%3===1)plants.tuft(leaf.panicle,cx,y+.439,cz,.693,.684+p.random()*.377,2);
  }
}

function cafe(p:Plot,plants:Plants,y:number){
  for(const [x,z] of [[159.116,367.525],[160.298,370.103]]){
    table(p,x,z,.102,walk+.043);
    p.box('honey',x,y+.898,z,.127,.148,.127);
  }
  for(const [x,z,h] of [[159.836,366.63,1.077],[161.112,367.639,.645],[161.934,371.411,.707]]){
    const r=.228;
    p.lathe('pearl',x,z,[[.184,y-.032],[r,y+.478],[r-.05,y+.506]],14);
    for(let j=0;j<9;j++){
      const [u,v]=polar(x,z,p.random()*.136,j*2.41);
      plants.tuft(j%3===1?leaf.silver:leaf.blade,u,y+.451,v,.42,h*(.67+p.random()*.41),2);
    }
  }
  benchBed(p,plants,144.971,361.796,-.067,5.774,walk+.008);
  benchBed(p,plants,121.073,360.572,-.233,4.953,walk+.005);
}

export function mallDeck(p:Plot,plants:Plants){
  const beds:[x:number,z:number,angle:number][]=[
    [161.662,412.696,-1.473],[162.375,405.727,-1.473],[163.139,398.412,-1.473],
    [161.951,384.642,-1.789],[115.878,407.334,1.342],[113.932,399.842,1.342],
  ];
  for(const [x,z,a] of beds)benchBed(p,plants,x,z,a,4.68,walk);
  const first:Point=[121.077,427.827],last:Point=[151.669,430.496];
  for(const t of [.242,.53]){
    const x=mix(first[0],last[0],t),z=mix(first[1],last[1],t);
    benchBed(p,plants,x,z,.081,5.681,walk);
  }
}
export function mallCafe(p:Plot,plants:Plants) {
  p.paint('marine',0x497991,.341,.481,.158);
  cafe(p,plants,walk+.043);
}
