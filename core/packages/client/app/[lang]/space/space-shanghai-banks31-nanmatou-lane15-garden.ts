import { bicycle } from './space-shanghai-banks31-nanmatou-dongsan-cycle';
import { haiboAxis } from './space-shanghai-banks31-nanmatou-dongsan-plan';
import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { rect } from './space-shanghai-banks31-nanmatou-kit';
import {
  lane15CycleStands, lane15Depth, lane15GardenKey, lane15Paths,
} from './space-shanghai-banks31-nanmatou-lane15-plan';
import { siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import { xisanWays } from './space-shanghai-banks31-nanmatou-xisan-plan';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// A west entrance serves the long cross-lane. Leave the central slot
// between the two middle gables free for the north-south connection.
export const lane15GardenSite: ShanghaiSite={
  key:lane15GardenKey,ways:[],requires:xisanWays,
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(haiboAxis)(18,-47),'Dongsan Lane 15 yards');
    const plants=park(p),{point,box,slab}=stations(p,haiboAxis);
    p.paint('jade',0x185244,.207,.612,.057);
    for (const {line,width,y} of lane15Paths) p.line('flags',line.map(a=>point(...a)),y,width,lane15Depth);
    for (const [i,[x,z]] of lane15CycleStands.entries()) bicycle(p,x,z,i);
    function lawn(ring:Plan) {
      slab('turf',ring,-.479);
      p.line('curb',ring.map(a=>point(...a)),-.514,.173,.208,true);
    }
    function plant(x:number,z:number,h:number) {
      const [u,v]=point(x,z);
      plants.tuft(p.random()>.246?leaf.privet:leaf.spiraea,u,-.501,v,
        1.116+p.random()*.562,h+p.random()*.376,4,.217);
    }
    function bed(x0:number,v:number,x1:number,depth:number,n:number,h:number) {
      lawn(rect(x0,v-depth/2,x1,v+depth/2));
      for (let i=0;i<n;i++) plant(x0+(x1-x0)*(i+.5)/n,v,h);
    }
    // The street has a shallow planted return in front of the corner
    // gable. The deeper beds are visible from the east and from the boat.
    bed(-4.183,-22.455,9.204,3.891,9,.841);
    bed(14.639,-20.518,29.432,1.334,11,.593);
    bed(31.18,-20.521,47.913,1.318,12,.581);
    bed(-3.694,-44.558,9.731,3.562,9,.923);
    bed(19.506,-43.277,32.278,3.464,8,.685);
    bed(33.652,-43.663,47.413,3.975,9,.736);
    bed(17.297,-63.545,28.86,2.271,8,.721);
    bed(31.145,-63.953,45.387,2.164,10,.591);
    bed(50.218,-47.004,53.606,5.693,3,1.072);
    bed(49.968,-68.033,53.234,4.127,3,.673);
    lawn([[-15.837,-76.912],[-9.319,-77.865],[-8.766,-74.771],
      [-9.432,-68.02],[-12.375,-65.663]]);
    for (const [x,z,r,h] of [[-.921,-22.192,1.637,8.582],[6.215,-22.317,1.559,7.637],
      [-.09,-44.624,1.441,6.891],[6.317,-44.409,1.437,8.036],[22.017,-43.368,1.645,8.946],
      [29.569,-43.104,1.566,7.911],[37.168,-43.599,1.644,7.073],[44.393,-43.462,1.681,7.796],
      [20.922,-63.459,1.148,5.742],[33.614,-63.861,.975,5.927],[42.116,-63.794,1.066,5.978],
      [52.458,-47.56,2.692,9.351],[51.734,-68.298,1.21,6.729],[-12.419,-72.413,2.082,8.185]]) {
      avenue(p,plants,point(x,z),-.486,h,r,5);
    }
    // Drain grates along the west side and short lamp arms within
    // the planting beds. The clear lane is 2.18 m between the rows.
    for (const [x,z] of [[-6.094,-27.064],[-6.121,-36.127],[-6.181,-50.51],[-6.137,-61.983],
      [16.34,-46.349],[16.351,-56.864],[40.136,-41.213]]) {
      box('ink',x,z,-.614,.438,.813,.061);
      for (let i=-4;i<=4;i++) box('curb',x,z+i*.079,-.582,.451,.033,.034);
    }
    for (const [x,z] of [[-3.466,-42.928],[31.813,-42.121],[46.91,-42.309],[18.046,-62.839],
      [32.327,-20.424],[8.382,-21.142]]) {
      const [u,v]=point(x,z);
      p.taper('ink',[u,-.582,v],[u,3.601,v],.112,.077);
      box('ink',x,z+.316,3.611,.169,.781,.099);
      box('beacon',x,z+.567,3.525,.158,.273,.087);
    }
    plants.flush();
    return p.finish();
  },
};
