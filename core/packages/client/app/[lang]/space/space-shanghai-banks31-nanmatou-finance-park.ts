import { financeLots, hualinBuildings } from './space-shanghai-banks31-nanmatou-finance-plan';
import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const financeParkSite: ShanghaiSite = {
  key:'nanmatouFinanceGardens', ways:[],
  requires:[...financeLots,...hualinBuildings].map(lot=>lot.way),
  build(_lots,material,font) {
    const p = new Plot(material,font,-699,7244,'Guozhan and Bocheng forecourts');
    const plants = park(p);
    const west = stations(p,hualinBuildings[1].axis);
    const east = stations(p,[[-592.7,7253.9],[-532.4,7299.8]]);
    type Row = ReturnType<typeof stations>;
    function strip(row: Row,a: number,b: number,v: number,n: number,turn = false) {
      const swap = (t: number,w: number): Point => turn ? [w,t] : [t,w];
      const outline: Plan = [swap(a,v-1.9),swap(b,v-1.9),swap(b,v+1.9),swap(a,v+1.9)];
      row.slab('verge',outline,-.492);
      p.line('curb',outline.map(x=>row.point(...x)),-.514,.173,.198,true);
      for (let i=0; i<n; i++) {
        const u = a+(b-a)*(i+.447+.119*p.random())/n;
        const h = 7.29+1.57*p.random();
        avenue(p,plants,row.point(...swap(u,v)),-.513,h,h*.349,4);
        for (let s=-1; s<=1; s++) {
          const [x,z] = row.point(...swap(u+s*1.23,v+p.random()*1.416-.73));
          plants.tuft(s===0?leaf.spiraea:leaf.privet,x,-.484,z,2.13,.84+.413*p.random(),3,.213);
        }
      }
    }
    // Ground beneath the old commercial outlines is continuous, but the
    // pedestrian walk between main office and planted pavilion stays open.
    west.slab('flags',[[-13.43,1.27],[-5.3,-11.31],[48.7,-5.56],[105.27,1.31],
      [122.04,4.04],[120.06,65.92],[113.19,133.47],[110.43,145.16],
      [3.71,143.72],[-19.61,79.22]],-.593);
    west.slab('flags',[[5.93,95.88],[37.83,97.63],[40.01,139.32],[-1.83,134.24]],-.578);
    strip(west,-1.45,41.62,-4.17,4);
    strip(west,3.77,24.32,52.37,2,true);
    strip(west,39.48,56.13,53.81,2,true);
    strip(west,-2.77,12.18,74.19,2);
    strip(west,69.67,92.46,117.06,3,true);
    strip(west,111.36,136.12,113.71,3,true);
    strip(west,23.01,37.44,104.72,2);
    strip(west,18.68,51.87,134.97,4);
    for (const [a,b] of [[-10.26,2.27],[39.64,54.01]]) {
      for (let j=0; j<6; j++) west.box('curb',(a+b)/2,56.8+j*3.17,-.581,b-a,.087,.049);
    }
    // Compact trees on the lower Hualin roof, as in the developer's view.
    const top = hualinBuildings[1].h-.65+.731;
    for (let i=0; i<8; i++) avenue(p,plants,west.point(5.23+i*4.71,5.04),top,
      3.39+p.random()*.833,1.61,3);
    for (let i=0; i<4; i++) avenue(p,plants,west.point(.13,33.84+i*4.86),top-.27,3.49,1.58,3);

    // Street between the two 80 m buildings runs diagonally to this frame.
    // Leave the Guozhan Road corner open in front of the fan sculpture.
    east.slab('flags',[[.31,-.43],[95.23,1.52],[90.87,33.67],[80.36,164.23],
      [-1.01,163.94],[.32,69.11]],-.59);
    east.slab('flags',[[1.11,-9.71],[93.31,-6.87],[94.42,-71.56],[2.41,-80.89]],-.587);
    east.slab('turf',[[48.71,56.61],[87.46,58.46],[76.71,159.88],[49.63,159.07]],-.562);
    east.slab('flags',[[45.84,104.32],[83.81,104.21],[82.76,112.3],[45.84,112.89]],-.529);
    for (const [a,b,v,n] of [[50.12,84.45,51.61,4],[6.57,32.76,72.43,3],
      [4.21,29.92,155.27,3],[49.71,74.73,154.94,3],[32.73,55.89,-63.57,3]]) strip(east,a,b,v,n);
    for (const [a,b,v,n] of [[11.31,27.67,85.76,2],[61.41,98.32,72.93,4],
      [118.47,149.11,72.14,3],[85.64,96.86,53.16,2],[119.84,143.06,53.24,3],
      [-55.61,-39.36,91.26,2],[-25.31,-11.17,91.52,2]]) strip(east,a,b,v,n,true);
    for (const [a,b] of [[64.46,91.11],[125.76,141.67]]) {
      east.box('verge',61.36,(a+b)/2,-.496,6.39,b-a,.216);
      for (let i=0; i<6; i++)
        east.box('flags',61.4,a+(b-a)*(i+.5)/6,-.381,5.19,.78,.061);
    }
    for (const [u,v] of [[80.37,7.21],[80.54,29.36],[37.59,68.07],[80.36,77.21],
      [81.37,121.58],[44.21,153.61],[4.72,152.91],[20.43,-15.29]]) {
      const [x,z] = east.point(u,v);
      p.taper('zinc',[x,-.62,z],[x,6.311,z],.134,.063,5);
      east.box('ink',u,v,6.56,.196,.231,.92);
      east.box('shell',u,v,6.61,.263,.266,.537);
    }
    plants.flush();
    return p.finish();
  },
};
