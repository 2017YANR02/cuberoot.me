import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { serviceBank } from './space-shanghai-banks31-nanmatou-plan';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// The OSM paths rise and separate immediately behind the public landing.
// The lawn lies on the avenue side of both. Two existing paved courts sit
// between the paths. Leave the cross-link and both gangways unobstructed.
export const serviceGardenSite: ShanghaiSite = {
  key:'nanmatouServiceGarden', ways:[],
  build(_lots,material,font) {
    const p = new Plot(material,font,176,5522,'Nanmatou riverside trees');
    const plants = park(p);
    const {point,slab,box} = stations(p,serviceBank);
    const outline: Plan = [[-35.24,17.46],[-21.7,16.36],[-.4,19.91],[8.27,21.82],
      [25.21,30.43],[39.22,34.47],[57.78,40.12],[77.81,47.53],[98.34,56.73],
      [108.37,62.58],[106.43,70.28],[85.06,61.28],[57.85,50.04],[27.82,41.25],
      [.19,36.68],[-30.92,31.28]];
    slab('turf',outline,-.582);
    p.line('curb',outline.map(a=>point(...a)),-.569,.192,.213,true);
    const walk: Plan = [[-30.81,28.18],[-5.66,30.88],[16.62,34.42],[30.48,38.27],
      [54.4,44.13],[78.67,52.97],[90.86,57.11],[107.11,65.92]];
    p.line('flags',walk.map(a=>point(...a)),-.531,2.174,.083);
    // Planting pockets opposite the two end blocks. The photographs show
    // a lighter apron immediately beside the boats and trees farther back.
    slab('verge',[[-37.61,-.31],[-30.89,.13],[2.93,8.17],[6.11,11.41],[6.23,14.42],
      [-24.39,10.02],[-35.17,7.38]],-.549);
    slab('turf',[[76.72,12.67],[95.49,10.39],[97.64,20.71],[109.78,20.71],
      [115.2,24.41],[121.06,36.21],[100.36,44.12],[78.19,36.28]],-.574);
    function shrub(u: number,v: number) {
      const [x,z] = point(u,v);
      plants.tuft(p.random()<.287?leaf.spiraea:leaf.privet,x,-.524,z,
        1.83+p.random()*.733,.67+p.random()*.592,3,.281);
    }
    function grove(a: number,b: number,l: number,r: number,n: number,h: number) {
      for (let j=0; j<n; j++) {
        const t = (j+.288+.422*p.random())/n;
        const u = a+t*(b-a), v = l+t*(r-l)+p.random()-.5;
        const high = h+1.83*p.random();
        avenue(p,plants,point(u,v),-.531,high,high*(.282+p.random()*.047),5);
        for (let i=0; i<5; i++) shrub(u+1.573*Math.cos(1.257*i),v+1.376*Math.sin(1.257*i));
      }
    }
    grove(-30.34,6.01,20.44,25.31,6,9.21);
    grove(-21.17,5.48,29.88,34.22,4,7.46);
    grove(11.25,33.64,27.74,37.04,4,9.53);
    grove(37.98,62.01,40.44,47.79,5,8.49);
    grove(63.13,104.12,48.27,64.36,6,8.62);
    grove(-31.45,-3.44,3.33,8.81,4,7.91);
    grove(79.46,97.46,16.57,14.34,3,8.26);
    grove(79.51,103.14,33.57,39.81,4,7.84);
    grove(104.73,115.96,25.1,33.34,2,8.73);
    for (const [u,v] of [[22.18,14.23],[29.83,16.32],[48.13,16.61],[55.92,17.14],[64.46,17.93],
      [59.62,26.93],[72.1,30.21]]) {
      box('curb',u,v,-.399,2.31,2.31,.306);
      box('verge',u,v,-.227,2.01,2.01,.103);
      const [x,z] = point(u,v);
      plants.tree(p.random()<.5?'plane':'camphor',x,-.237,z,7.58+p.random()*1.413,
        2.2+p.random()*.624,true,false);
      for (const i of [-1,1])
        box('ink',u+.871*i,v,-.177,.05,1.81,.061);
    }
    for (let j=0; j<19; j++) shrub(80.72+1.81*j,26.22+3.42*Math.sin(j*.367));
    for (const [u,v] of [[-28.35,26.62],[3.76,30.33],[27.03,35.41],[55.67,46.74],[90.83,59.8]]) {
      const [x,z] = point(u,v);
      p.taper('ink',[x,-.583,z],[x,5.43,z],.151,.064,5);
      box('ink',u,v,5.434,.778,.241,.134);
      box('light',u,v,5.339,.657,.187,.068);
    }
    plants.flush();
    return p.finish();
  },
};
