import { printSign } from './space-bund-chen-square-inscriptions';
import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import {
  approach, sideApproach, yardBase, yardKey, yardLights, yardSigns, yardY,
} from './space-shanghai-banks31-nanmatou-lanyue-court-plan';
import { lanyueAxis } from './space-shanghai-banks31-nanmatou-lanyue-plan';
import { yitelWay } from './space-shanghai-banks31-nanmatou-plan';
import type { Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

export const lanyueCourt:ShanghaiSite={
  key:yardKey,ways:[],requires:[yitelWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(lanyueAxis)(31.226,34.881),'Lanyue courtyard').palette();
    const {point,box,slab}=stations(p,lanyueAxis),h=yardY;
    // Grade only the exposed approach to the doors. The surrounding
    // ground is at the default foot level and retains the wing walls.
    slab('granite-pavers',yardBase,-.73);
    slab('sand-pavers',approach,h);
    slab('sand-pavers',sideApproach,h);
    for (const u of [9.808,12.994]) {
      box('lip',u,36.815,h+.013,.236,10.911,.027);
      box('lip',u,53.277,h+.013,.236,21.699,.027);
    }
    box('lip',14.158,52.886,h+.013,26.314,.151,.027);
    box('lip',14.229,69.744,h+.013,27.142,.151,.027);
    for (let i=0;i<11;i++) {
      const u=9.895+i*.316;
      box('ink',u,32.131,h+.016,.241,.767,.036);
      for (let j=0;j<6;j++) box('seam',u,31.816+.128*j,h+.037,.223,.052,.011);
    }
    for (const u of [8.774,10.944,25.937,28.158]) {
      const span=10.744;
      box('lip',u,82.918,h+.011,.094,span,.025);
    }
    for (const u of [.967,14.771,24.786]) {
      box('lip',u,78.837,h+.017,1.106,.274,.034);
      for (let j=-3;j<=3;j++) box('liner',u+.143*j,78.837,h+.036,.069,.218,.014);
    }
    for (const [u,v] of yardLights) {
      box('ink',u,v,h+.363,.144,.144,.747);
      box('honey',u,v,h+.786,.141,.142,.11);
      box('ink',u,v,h+.884,.173,.173,.109);
    }
    // Two stone screens with a dark undulating inlay face the garden
    // entrance. Keep a 3 m clear route on either side.
    const f:Face=(u,y,v=0)=>{
      const [x,z]=point(u,v);
      return p.point(x,y,z);
    };
    for (const [i,[u,v]] of yardSigns.entries()) {
      box('shell',u,v,h+.843,7.197,.724,1.527);
      box('precast',u,v,h+.156,7.263,.792,.229);
      box('precast',u,v,h+1.637,7.334,.766,.115);
      const x=u-3.512,z=v+.373;
      for (let j=0;j<37;j++) {
        const y=(t:number)=>h+.299+Math.sin(Math.PI*t/37)**2*(.569-.157*Math.cos(t*.448));
        const a=x+.151*j,b=a+.151;
        const [ax,az]=point(a,z),[bx,bz]=point(b,z);
        p.quad('ink',[ax,h+.264,az],[bx,h+.264,bz],[bx,y(j+1),bz],[ax,y(j),az]);
      }
      if (!i) printSign(p.g,f,font,'滨江澜悦',[u+2.289,h+1.079,z+.034],1.829,.436,p.finishMaterial('ink'));
    }
    return p.finish();
  },
};
