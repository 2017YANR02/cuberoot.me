import { pavementBottom, siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import {
  entranceHeight, runmaoEast, runmaoKey, runmaoNorth, runmaoNorthY,
  runmaoRoad, runmaoSouth, runmaoY,
} from './space-shanghai-banks31-nanmatou-runmao-plan';
import { runmaoAxis } from './space-shanghai-banks31-nanmatou-weishan-lanes-plan';
import { weishanBlocks } from './space-shanghai-banks31-nanmatou-weishan-plan';
import type { Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

export function rampPanel(p:Plot,mat:string,ramp:Vec3[]) {
  const underside=ramp.map(([x,,z]):Vec3=>[x,pavementBottom,z]);
  p.quad(mat,ramp[0],ramp[3],ramp[2],ramp[1]);
  p.quad(mat,underside[0],underside[1],underside[2],underside[3]);
  for (let i=0;i<4;i++) {
    const j=(i+1)%4;
    p.quad(mat,underside[i],ramp[i],ramp[j],underside[j]);
  }
}

export const runmaoSite:ShanghaiSite={
  key:runmaoKey,ways:[],requires:weishanBlocks.map(b=>b.way),
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(runmaoAxis)(92,0),'Runmao Road missing surface').palette();
    const {point,box,slab}=stations(p,runmaoAxis);
    p.surface('runmao-road','concrete',0x57575a,.044,.852,.026);
    p.paint('striping',0xe8bd57,.068,.694,.034);
    const h=runmaoY;
    slab('runmao-road',runmaoRoad,h);
    slab('granite-pavers',runmaoNorth,runmaoNorthY);
    // A 39 mm rise across the entire 1.84 m dropped kerb. Both the
    // car gate and side wicket meet the original compound at -.601.
    rampPanel(p,'granite-pavers',runmaoSouth.map(([u,v])=>{
      const [x,z]=point(u,v);
      return [x,entranceHeight(v),z];
    }));
    // The east end sits under the kerb of Puming Road.
    const join=(v:number,dx:number):Point=>[runmaoEast(v)+dx,v];
    slab('liner',[join(-7.487,0),join(-7.487,.374),join(5.921,.374),join(5.921,0)],h-.039);
    for (let j=0;j<17;j++) {
      const v=-3.681+j*.46;
      box('chalk',176.237,v,h+.011,4.115,.235,.027);
    }
    box('chalk',171.791,1.938,h+.012,.297,3.894,.029);
    for (let j=0;j<20;j++) {
      const x=9.632+8.114*j;
      box('striping',x,.016,h+.012,3.461,.129,.027);
    }
    for (const v of [-3.773,3.773]) {
      const start=v>0?40.569:6.347;
      box('chalk',(start+170.261)/2,v,h+.013,170.261-start,.104,.022);
      for (let i=0;i<8;i++) {
        const u=12.764+i*21.963;
        if (v>0&&u>28&&u<40) continue;
        box('liner',u,v*1.039,h+.016,.761,.241,.032);
        for (let j=-3;j<=3;j++) box('zinc',u+j*.094,v*1.039,h+.039,.031,.223,.027);
      }
    }
    box('chalk',16.742,3.773,h+.014,20.659,.111,.022);
    return p.finish();
  },
};
