import { between, block, length, type Point } from './space-shanghai-block';
import { avenueTrees, verges } from './space-shanghai-baise-west-plan';
import { longchuanRoadY as road } from './space-shanghai-huabin-longchuan-plan';
import { baiseWestKey } from './space-shanghai-huabin-longchuan-roads';
import { line, palette, plant, streetPavement } from './space-shanghai-huabin-longchuan-street';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

export const baiseWest:ShanghaiSite={
  key:baiseWestKey,ways:[],requires:[163798693],
  build(lots,material,font) {
    const origin:Point=[-6306.5,12148.6];
    const s=block('Baise Road shopfronts',origin,lots,material);
    const m=palette(s,origin),{at}=m,base=road-.011;
    for(let i=1;i<verges.length;i++){
      const a=verges[i-1],b=verges[i];
      m.asphalt.quad(at(a.north.curb,base),at(b.north.curb,base),at(b.south.curb,base),at(a.south.curb,base));
      streetPavement(m,-1,a.north,b.north);
      streetPavement(m,1,a.south,b.south);
      // Separate the two cycle lanes from the two-way carriageway. These
      // stop before both crossings, leaving the ramp approaches clear.
      if(i===1||i===10||i===11)continue;
      for(const side of ['north','south'] as const){
        const rim=(j:typeof a)=>{
          const p=j[side].curb,q=j[side==='north'?'south':'north'].curb;
          return between(p,q,.5-3.41/length(p,q));
        };
        const p=rim(a),q=rim(b);
        if(i===6||i===7||i===12||i===13){
          const count=Math.ceil(length(p,q)/2.34);
          for(let n=0;n<count;n++){
            line(m,m.white,between(p,q,n/count),between(p,q,(n+.48)/count),.017,.11);
          }
        }else line(m,m.white,p,q,.017,.11);
      }
    }
    // Stripes follow the bend opposite the residential entrance.
    for(let i=0;i<21;i++){
      const p=between([-6314.35,12142.4],[-6316.42,12155.21],i/20);
      line(m,m.white,[p[0]+1.74,p[1]+.27],[p[0]-1.74,p[1]-.27],.029,.326);
    }
    for(const {p:[x,z],y} of avenueTrees){
      const c=(u:number,v:number,h=.014)=>at([x+u,z+v],y+h);
      m.iron.quad(c(-.459,-.395,.008),c(-.459,.395,.008),c(.459,.395,.008),c(.459,-.395,.008));
      for(let i=-3;i<=3;i++)if(i!==0){
        const q=i*.111;
        m.stone.quad(c(q-.012,-.383),c(q-.012,.383),c(q+.012,.383),c(q+.012,-.383));
      }
    }
    for(const batch of m.batches)batch.flush();
    const plot=new Plot(material,font,0,0,'Baise Road avenue');
    plant(m,plot,avenueTrees);
    const foliage=plot.finish().children;
    if(foliage.length)s.g.group.add(...foliage);
    return s.group();
  },
};
