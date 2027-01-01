import { between, block, front, length, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import {
  passageBoxes, passageHedge, passageKey, passageOrigin, passageTreeLine, vergeGrade,
} from './space-shanghai-huabin-longchuan-passage-plan';
import { westPassage } from './space-shanghai-huabin-longchuan-plan';
import type { palette } from './space-shanghai-huabin-longchuan-street';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const local=([x,z]:Point):Point=>[x-passageOrigin[0],z-passageOrigin[1]];
function planter(wood:Members,metal:Members,plants:Plants,path:Plan){
  const [a,b]=path.map(local),r=length(a,b)*.5;
  const y=westPassage.verge+.65;
  const f=front(between(a,local(path[3]),.5),between(b,local(path[2]),.5));
  for(const u of [-1,1])for(const v of [-1,1])box(f,wood,r*u*.829,y+.277,v*.209,.084,.559,.081);
  for(let j=0;j<5;j++)box(f,wood,0,y+.078+j*.106,0,2*r-.098,.098,.421);
  for(const h of [.131,.445])box(f,metal,0,y+h,0,2*r-.069,.034,.452);
  box(f,wood,0,y+.568,0,2*r,.064,.522);
  const [x,,z]=f(0,y+.603);
  plants.bush(x,y+.535,z,.447,.411);
  plants.tuft(leaf.privet,x,y+.642,z,.716,.48,4,.138);
}

export function passageSite(finishes:typeof palette):ShanghaiSite {
  return {key:passageKey,ways:[],requires:[163798693],
    build(lots,material,font){
      const site=block('Longchuan side walk',passageOrigin,lots,material);
      const m=finishes(site,passageOrigin);
      const plot=new Plot(material,font,0,0,passageKey+' trees'),plants=new Plants(plot);
      westPassage.street.build(m.asphalt,passageOrigin);
      westPassage.sidewalk.build(m.paving,passageOrigin);
      const at=([x,y,z]:Vec3)=>m.at([x,z],y);
      for(const [a,b,c]of westPassage.edges)m.stone.triangle(at(a),at(b),at(c));
      plot.surface('bark-ridge','bark',0x564737,.032,.917,.021);
      const grass=plot.surface('Side verge','turf',0x6a804d,.022,.943,.014);
      const y=.65+vergeGrade;
      botanySlab(site.g,westPassage.south.map(local),y,grass);
      const wood=new Members(site.g,site.finish('Timber planters',0x6f5844,.059,.723,.041));
      for(const p of passageBoxes)planter(wood,m.iron,plants,p);
      for(const [i,p]of [...passageTreeLine,...passageHedge].entries()){
        const [x,z]=local(p),south=i<passageTreeLine.length;
        const h=(south?6.19:7.65)+.742*Math.sin(65*i);
        plants.tree(i%3?'camphor':'lime',x,y-.039,z,h,south?1.943:2.333);
        plants.tuft(i%3?leaf.privet:leaf.spiraea,x+.23,y-.047,z,2.734,1.183);
      }
      plants.flush();
      site.g.group.add(...plot.finish().children);
      for(const batch of [...m.batches,wood])batch.flush();
      return site.group();
    },
  };
}
