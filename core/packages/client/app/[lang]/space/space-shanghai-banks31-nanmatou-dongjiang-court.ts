import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { parkedCars } from './space-shanghai-banks31-nanmatou-cars';
import {
  courtAxis, dockApron, dockCars, dockDepth, dockLevel, dockLot, dockPitch, dockStart,
} from './space-shanghai-banks31-nanmatou-dongjiang-plan';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { cycleShop } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

export const dongjiangCourt:ShanghaiSite={
  key:dockLot,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(courtAxis)(32,-10),'Dongjiang visitor court').palette();
    const {box,slab,point}=stations(p,courtAxis);
    p.surface('cement','concrete',0x878682,.025,.864,.025);
    slab('cement',dockApron,dockLevel);
    const y=dockLevel;
    // The aisle between parked vehicles and the clubhouse meets the
    // service road at its west end. Leave room for a turn at the far end.
    for (let i=0;i<=27;i++) {
      const u=dockStart+dockPitch*(i-.5);
      box('shell',u,dockDepth,y+.011,.111,5.103,.023);
      if (i===27) break;
      const x=u+dockPitch/2;
      box('shell',x,dockDepth-2.477,y+.012,dockPitch-.122,.094,.027);
      for (const d of [-1,1]) {
        box('ink',x+d*.757,dockDepth-1.853,y+.062,.663,.231,.144);
        box('zinc',x+d*.757,dockDepth-1.853,y+.143,.257,.184,.029);
      }
    }
    box('panel',31.681,-19.181,y+.092,73.859,.283,.266);
    for (const x of [-4.686,15.151,37.405,56.792,68.171]) {
      const [a,b]=point(x,-19.082);
      p.taper('ink',[a,y-.23,b],[a,4.889,b],.154,.089,7);
      box('ink',x,-18.482,4.882,.331,1.371,.135);
      box('honey',x,-18.101,4.793,.242,.563,.071);
    }
    for (let j=0;j<8;j++) box('shell',-3.127,-13.523+j*.786,y+.012,2.325,.385,.031);
    // Low planter edge along the back of the two-level bays.
    for (let j=0;j<10;j++) {
      const x=32.141+j*3.445;
      box('panel',x,-7.716,y+.048,3.297,.491,.147);
    }
    parkedCars(p,courtAxis,y,dockCars);
    return p.finish();
  },
};
