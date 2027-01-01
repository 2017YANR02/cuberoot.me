import { pavementBottom, siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import {
  canopyKey, crossBars, frames, lobby, pillars, portalY, yardY,
} from './space-shanghai-banks31-nanmatou-lanyue-court-plan';
import { lanyueAxis } from './space-shanghai-banks31-nanmatou-lanyue-plan';
import { yitelWay } from './space-shanghai-banks31-nanmatou-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

// The later garden photo has a white box cantilevered over the doors and
// an open steel frame running toward the west lane. Only the rear wall
// of the glazed vestibule meets the six-storey block.
export const lanyueCanopy:ShanghaiSite={
  key:canopyKey,ways:[],requires:[yitelWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(lanyueAxis)(10.492,33.483),'Lanyue entry').palette();
    const {point,box,slab}=stations(p,lanyueAxis);
    p.surface('porcelain','aluminium',0xeee8d7,.147,.527,.038);
    p.surface('stile','aluminium',0x292c2b,.354,.548,.052);
    p.surface('bronze','aluminium',0x937551,.55,.347,.072);
    const column=(name:string,u:number,v:number,w:number,d:number,top:number)=>{
      box(name,u,v,(top+pavementBottom)*.5,w,d,top-pavementBottom);
    };
    slab('void',lobby,6.269);
    const a=lobby[0][0],b=lobby[1][0],v=lobby[2][1],w=b-a;
    for (let j=0;j<10;j++) {
      const x=a+w*(j+.5)/10,door=j===4||j===5;
      box(door?'pane':'curtain',x,v+.039,1.986,w/10-.086,.073,4.852);
      box('bronze',x,v+.102,2.697,w/10,.104,.082);
      box('stile',x-w/20,v+.049,1.986,.079,.246,4.927);
      if (door) {
        box('bronze',x+(j===4?.681:-.681),v+.222,.887,.073,.068,1.686);
        box('bronze',x,v+.107,yardY+.137,w/10,.091,.153);
        box('chalk',x,v+.105,1.128,w/10-.113,.03,.064);
      } else box('ink',x,v+.087,yardY+.112,w/10,.104,.227);
      box('ink',x,31.684,4.357,.271,.265,.091);
      box('honey',x,31.684,4.312,.21,.207,.046);
    }
    for (const end of [-1,1]) {
      const x=end>0?b:a;
      box('stile',x,v+.059,1.986,.094,.235,4.923);
      box('bronze',x+end*.131,27.806,2.699,.147,7.02,.086);
      for (let j=0;j<4;j++) {
        const z=v-1.757*(j+.5);
        box('pane',x+end*.045,z,1.977,.078,1.688,4.881);
        box('stile',x+end*.094,z-.877,1.974,.151,.083,4.922);
      }
    }
    // Deep soffit, precast returns, drip edge, recessed linear lights.
    box('porcelain',11.186,31.897,5.691,24.217,15.261,2.502);
    box('zinc',11.186,31.897,6.966,24.304,15.348,.094);
    box('liner',11.186,31.897,7.029,23.837,14.862,.082);
    box('zinc',11.186,31.897,4.427,24.298,15.346,.112);
    for (let i=0;i<9;i++) {
      const x=1.38+i*2.491;
      box('zinc',x,39.528,5.717,.024,.019,2.458);
      box('stile',x,35.293,4.369,.23,6.796,.097);
      box('honey',x,35.293,4.315,.123,6.637,.026);
    }
    for (const v of [26.517,28.525,30.533]) {
      box('honey',1.44,v,4.361,3.817,.081,.048);
      box('honey',21.211,v,4.361,3.176,.081,.048);
    }
    for (const x of pillars) {
      const z=36.788;
      column('porcelain',x,z,.811,.811,4.456);
      box('precast',x,z,yardY+.158,.861,.861,.356);
      box('zinc',x,z,4.282,.886,.886,.174);
      for (const y of [.988,2.577]) box('precast',x,z+.404,y,.823,.019,.016);
    }
    // Open black steel frames stand clear of the service road. Raise
    // the rear edge just over the coping to preserve the narrow slot.
    for (const x of frames) for (const z of crossBars) {
      column('stile',x,z,.297,.31,portalY-.294);
      box('ink',x,z,yardY+.143,.403,.417,.366);
      box('bronze',x,z,portalY-.619,.363,.376,.11);
    }
    for (const x of [...frames,9.671]) {
      box('stile',x,34.11,portalY-.267,.41,17.821,.526);
      box('zinc',x,34.11,portalY+.035,.412,17.842,.064);
    }
    for (const z of crossBars) {
      box('stile',2.513,z,portalY-.251,14.739,.447,.497);
      box('ink',2.513,z,portalY-.506,14.708,.476,.058);
      box('honey',-.827,z,portalY-.542,5.779,.11,.03);
    }
    for (let i=0;i<15;i++) {
      const x=-4.136+i*.958;
      box('stile',x,34.099,portalY-.209,.108,17.072,.284);
    }
    for (const z of [27.623,34.616,38.724]) {
      const [x0,z0]=point(-4.669,z),[x1,z1]=point(2.559,z);
      p.beam('bronze',[x0,portalY-.462,z0],[x1,portalY-.461,z1],.121);
    }
    return p.finish();
  },
};
