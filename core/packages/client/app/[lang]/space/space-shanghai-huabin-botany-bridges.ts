import { between, block, length, type Point } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { avenueSurface } from './space-shanghai-huabin-botany-avenue';
import { canalBridge, parkBridges, type GardenSpan } from './space-shanghai-huabin-botany-bridges-plan';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { canalLandings } from './space-shanghai-huabin-botany-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export function drawGardenSpans({g,finish}:ReturnType<typeof block>,centre:Point,spans:GardenSpan[],landings=false) {
  const city=civicFinishes(finish);
  const stone=new Members(g,city('fine-granite')), slab=new Members(g,city('grey-granite'));
  const coping=new Members(g,city('light-concrete')), rail=new Members(g,city('charcoal'));
  const at=([x,z]:Point,y:number): Vec3=>[x-centre[0],y+.65,z-centre[1]];
  if (landings) {
    const asphalt=avenueSurface(finish);
    for (const {points,y,surface} of canalLandings) {
      const local=points.map(([x,z]):Point=>[x-centre[0],z-centre[1]]);
      botanySlab(g,local,y+.65,surface==='stone'?stone.material:asphalt);
    }
  }
  for(const {section,rails} of spans) {
    for(let i=1;i<section.length;i++) {
      const a=section[i-1], b=section[i];
      const width=length(a.left,a.right), run=length(a.centre,b.centre);
      const underside=(y:number)=>Math.min(y-.35,-.593);
      stone.quad(at(a.left,a.y),at(a.right,a.y),at(b.right,b.y),at(b.left,b.y),0,0,run,width);
      slab.quad(at(a.right,underside(a.y)),at(a.left,underside(a.y)),
        at(b.left,underside(b.y)),at(b.right,underside(b.y)),0,0,run,width);
      for (const side of ['left','right'] as const) {
        const p=a[side],q=b[side],u=side==='left';
        const top0=at(p,a.y),top1=at(q,b.y),low0=at(p,underside(a.y)),low1=at(q,underside(b.y));
        if (u) slab.quad(top0,top1,low1,low0);
        else slab.quad(top1,top0,low0,low1);
      }
      if (i>1 && i<section.length-2)
        coping.strut(at(a.centre,-.982),at(a.centre,a.y-.072),.517);
    }
    for (const line of rails) {
      for (let i=1;i<line.length;i++) {
        const a=line[i-1],b=line[i], y0=section[i-1].y,y1=section[i].y;
        const count=Math.ceil(length(a,b)/1.981);
        coping.strut(at(a,y0+.067),at(b,y1+.067),.218,4,.17);
        for(const h of [.423,.824]) rail.strut(at(a,y0+h),at(b,y1+h),h>.5?.079:.048);
        for(let j=0;j<count+(i===line.length-1?1:0);j++) {
          const k=j/count, point=between(a,b,k), y=y0+(y1-y0)*k;
          coping.strut(at(point,y+.041),at(point,y+.883),.157);
          g.box([.193,.071,.193],at(point,y+.877),coping.material);
        }
      }
    }
  }
  for (const member of [stone,slab,coping,rail]) member.flush();
}

export const gardenCrossings: ShanghaiSite[]=parkBridges.map(({key,centre,spans})=>({
  key,ways:[],requires:[key===canalBridge.key?163798693:1295947942],
  build(lots,material,_font,roads) {
    const site=block('Garden footbridges '+key,centre,lots,material);
    for(const {way,points} of spans) {
      const route=roads.find(r=>r.id===way && r.bridge);
      if (!route || route.points.length!==points.length || points.some((p,i)=>length(p,route.points[i])>.01))
        throw new Error('Unexpected centreline on garden bridge '+way);
    }
    drawGardenSpans(site,centre,spans,key===canalBridge.key);
    return site.group();
  },
}));
