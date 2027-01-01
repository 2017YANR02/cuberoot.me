import type { Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { northPark, northWaters, shellLots } from './space-shanghai-botanic-north-plan';
import { clearGlade, galleryLine, gladeTrees, offPath } from './space-shanghai-botanic-gallery-plan';
import { inside } from './space-shanghai-sightlines';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// Bands of low plants follow the turns, separating the upper deck from the
// lakeside path. Keep the structural bays open and shade the back rows.
export const gladeSite:ShanghaiSite={
  key:'huabinBotanicGlade', ways:[], requires:[163798693],
  build(_lots,material,font,roads) {
    const [x,z]=northPark([811,303]);
    const plot=new Plot(material,font,x,z,'North park flower borders');
    plot.surface('bark-ridge','bark',0x5b4d3c,0,.93,.002);
    const plants=new Plants(plot);
    const random=()=>plot.random();
    const path=galleryLine.map(({p})=>p);
    const lots=[...northWaters,...shellLots];
    const local=roads.filter(r=>r.points.some(([a,b])=>Math.abs(a-x)<194&&Math.abs(b-z)<132));
    function open(p:Point,r:number) {
      if (!clearGlade(p,r) || !offPath(p,path,1.92+r)) return false;
      const pt=northPark(p);
      return local.every(road=>offPath(pt,road.points,road.width/2+.31+r)) &&
        lots.every(lot=>!inside(lot,...pt)&&offPath(pt,lot.points,r+.75));
    }
    for (const {p,r,h} of gladeTrees) {
      const [u,v]=northPark(p);
      plants.tree(h>10?'plane':random()<.44?'camphor':'lime',u,-.695,v,h,r);
      for(let i=0;i<12;i++) {
        const d=1.2+random()*r, a=i*2.39996;
        const p2:Point=[p[0]+d*Math.cos(a),p[1]+d*Math.sin(a)];
        if(!open(p2,1.1))continue;
        const [a2,b2]=northPark(p2);
        plants.tuft(i%3?leaf.privet:leaf.blade,a2,-.69,b2,1.76,.69+random()*.56);
      }
    }
    for(const {p,left,right,at} of galleryLine) {
      for(const side of [-1,1]) {
        const nx=side*(right[0]-left[0])/3.45,nz=side*(right[1]-left[1])/3.45;
        const patch=Math.cos(at*.167+side)+.34*Math.sin(at*.377-side);
        if (patch<-.71) continue;
        for(let i=0;i<6;i++) {
          const d=3.4+i*.87+random()*.84,t=3.7*(random()-.5);
          const q:Point=[p[0]+nx*d-nz*t,p[1]+nz*d+nx*t];
          const w=1.54+random()*.52;
          if(!open(q,.77*w))continue;
          const [u,v]=northPark(q);
          const high=i>2 && patch>.33;
          const h=.49+random()*.34+(high?.6:0);
          plants.tuft(high?leaf.spiraea:i%3?leaf.blade:leaf.panicle,u,-.67,v,w,h);
          if(high || random()<.32)continue;
          const f=Math.sin(.062*at+side*.47);
          const colour=f>.54?leaf.gold:f>.12?leaf.poppy:f>-.63?leaf.verbena:leaf.purple;
          plants.tuft(colour,u-.17*nx,-.65,v-.17*nz,w*.86,h+.13+random()*.22,3,.21);
        }
      }
    }
    plants.flush();
    return plot.finish();
  },
};
