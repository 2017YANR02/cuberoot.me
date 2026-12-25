import { between, length, type Plan } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';
import { at, normal, shifted, stations, twins, type Node, type Twin } from './space-xuhui-twins-layout';
import { skirtPoint } from './space-xuhui-twins-skirt';
import { plaza } from './space-xuhui-survey';

// The open terraces follow the same fan of rays as the glazed canopy.
// The shorter W wing is the hotel and exhibition base. X has a third
// trading floor and faces the separate AI Plaza across a pedestrian lane.
export function frontage(p:Plot,front:Plan,h:number,high:number){
  for(let i=1;i<front.length;i++){
    const a=front[i-1],b=front[i],n=normal(a,b);
    const span=length(a,b),count=Math.max(1,Math.round(span/2.39));
    const point=(s:number,d=0)=>shifted(between(a,b,s),n,d);
    for(let j=0;j<count;j++){
      const u=point(j/count),v=point((j+1)/count);
      const k=(i+j)%3===1?'bay':i%3===0?'reading':'showroom';
      p.quad(k,at(u,h),at(u,high),at(v,high),at(v,h));
      p.pole('waist',...u,h,high,.118,4);
      if(span>3.03&&j===0) {
        p.stick('blade',u,v,h+.052,.098,.104);
        p.stick('waist',u,v,h+3.046,.069,.115);
        const [x,z]=point(.81/count,.11);
        p.pole('silver',x,z,h+.714,h+1.706,.048,4);
      }
    }
    p.beam('waist',at(a,high-.361),at(b,high-.361),.127,4,.479);
    const edge=(s:number,y:number)=>at(point(s,.101),y);
    const h1=high-.514,h0=high-.428;
    p.quad('light',edge(.008,h1),edge(.008,h0),edge(.992,h0),edge(.992,h1));
    if(span>3.3&&i%4!==0){
      const a=.104,b=.834;
      p.quad('honey',edge(a,high-.893),edge(a,high-.651),edge(b,high-.651),edge(b,high-.893));
    }
  }
}

export function parapet(p:Plot,rail:Plan,y:number,posts=true) {
  for(let i=1;i<rail.length;i++){
    const a=rail[i-1],b=rail[i];
    p.quad('rail',at(a,y+.043),at(a,y+1.072),at(b,y+1.072),at(b,y+.043));
    p.beam('blade',at(a,y+1.101),at(b,y+1.101),.073);
    p.beam('steel',at(a,y+.06),at(b,y+.06),.121);
    const n=posts?Math.ceil(length(a,b)/2.31):1;
    for(let j=0;j<n;j++)p.pole('steel',...between(a,b,j/n),y,y+1.111,.053,4);
  }
}

// Omit only the bays that are continuous with the gallery or garden ramp.
export function openParapet(p:Plot,rail:Plan,y:number,...gates:Plan[]) {
  let start=0;
  for(const gate of gates){
    const i=rail.findIndex(v=>length(gate[0],v)<.001);
    parapet(p,rail.slice(start,i+1),y);
    start=i+gate.length-1;
  }
  parapet(p,rail.slice(start),y);
}

export const galleryLevel=plaza+.058+4.397;
const firstBay=9;
const projecting=.838;
export const galleryGate=()=>arcPoints(stations(twins[1]).slice(firstBay,firstBay+2),projecting);
export const rampGate=(ring:Node[])=>arcPoints(ring.slice(27,30),projecting);

function arcPoints(nodes:Node[],t:number):Plan {
  return nodes.map(n=>{
    const [x,,z]=skirtPoint(n,t);
    return [x,z];
  });
}

export function wing(p:Plot,t:Twin,ring:Node[]){
  const indices=ring.findIndex(v=>v.side===5);
  const wing=ring.slice(t.west?indices-4:indices+4)
    .concat(ring.slice(0,t.west?12:ring.findIndex(v=>v.side===3)+3));
  const back=wing.slice().reverse().map(n=>shifted(n.base,n.n,-.156));
  const count=t.west?2:3;
  const rise=t.west?4.678:4.397;
  for(let j=0;j<count;j++) {
    const y=plaza+.058+rise*j,top=y+rise;
    const terrace=t.west?.763-j*.05:projecting-j*.034;
    const outer=arcPoints(wing,terrace);
    const glass=arcPoints(wing,terrace-.119);
    const path=[...outer,...back];
    p.slab('panel',path,top-.436,top);
    p.line('blade',outer,top-.079,.121,.157);
    p.line('honey',outer,top-.409,.078,.073);
    frontage(p,[back[back.length-1],...glass,back[0]],y,top-.369);
    if(!t.west&&j===0)openParapet(p,outer,top,galleryGate(),rampGate(ring));
    else parapet(p,outer,top);
    if(j===count-1) {
      const deck=arcPoints(wing,terrace-.019);
      p.slab('granite-pavers',[...deck,...back],top+.004,top+.043);
    }
  }
  const inner=arcPoints(wing,.67);
  for(let i=1;i<inner.length;i+=3){
    const h=plaza+count*rise-.061;
    p.pole('blade',...inner[i],plaza,h,.582,9);
    p.pole('steel',...inner[i],plaza,plaza+.55,.694,9);
  }
}
