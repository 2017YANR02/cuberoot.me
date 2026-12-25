import type { Point } from './space-shanghai-block';
import { leaf, type Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';
import { between } from './space-xuhui-survey';

type Bed=[Point,Point,Point,Point];
type Vary='stripes'|'hedge'|'border';

function lamp(p:Plot,x:number,z:number,y:number){
  p.beam('graphite',[x,y-.034,z],[x,y+.498,z],.044);
  p.box('light',x,y+.556,z,.183,.182,.183);
}

export function garden(p:Plot,plants:Plants,y:number,bed:Bed,kind:Vary){
  const [a,b,c,d]=bed;
  const hedge=kind==='hedge',striped=kind==='stripes';
  const point=(s:number,t:number)=>between(between(a,b,s),between(d,c,s),t);
  const ground=y+(hedge?.286:striped?.35:.101);
  p.slab('verge',bed,y-.037,ground);
  p.line('steel',bed,ground-.104,.194,.264,true);
  p.line('silver',bed,ground+.009,.213,.042,true);
  const dist=([x,z]:Point,[u,v]:Point)=>Math.hypot(u-x,v-z);
  const long=Math.max(dist(a,b),dist(c,d));
  // The tapered planting islands have highly skewed bounding boxes.
  // The cross product of their diagonals gives the true planted area.
  const area=Math.abs((c[0]-a[0])*(d[1]-b[1])-(d[0]-b[0])*(c[1]-a[1]))*.5;
  const count=Math.max(3,Math.ceil(area*(striped?.898:hedge?1.371:.323)));
  if(striped){
    for(let i=0;i<3;i++){
      const t=.105+i*.321;
      p.slab('light-grass',[point(t,.014),point(t+.088,.014),point(t+.233,.986),point(t+.142,.986)],ground-.011,ground+.064);
    }
  }
  for(let i=0;i<count;i++){
    const s=.036+p.random()*.928,t=.084+p.random()*.832;
    const [x,z]=point(s,t);
    const phase=(s-t*.145)%.321;
    const pale=striped?phase>.105&&phase<.193:p.random()<.17;
    const species=striped||!hedge?(pale?leaf.silver:leaf.blade):pale?leaf.spiraea:leaf.privet;
    const w=(hedge?.838:1.177)*(.547+p.random()*.779);
    plants.tuft(species,x,ground,z,w,(hedge?.474:striped?.301:.569)*(.694+p.random()*.797),2,.163);
  }
  const num=striped?Math.max(4,Math.round(area*.098)):Math.ceil(long/4.103);
  for(let j=0;j<num;j++){
    const [x,z]=point((j+.5)/num,striped?.137+p.random()*.742:.264);
    lamp(p,x,z,ground);
  }
}

