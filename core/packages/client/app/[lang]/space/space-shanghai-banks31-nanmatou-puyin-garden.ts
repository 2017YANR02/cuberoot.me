import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { puyinLots } from './space-shanghai-banks31-nanmatou-puyin-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// Three public courts and the link to A and the hotel. Use the long side of
// D as a common station line. No slab crosses Gaoke West Road, its separate
// carriageways, the local street between D and C, or the road north of B.
export const puyinGardenSite: ShanghaiSite = {
  key: 'nanmatouPuyinGarden', ways: [], requires: puyinLots.map(lot => lot.way),
  build(lots,material,font) {
    const p = new Plot(material,font,-614,7133,'Expo Green Valley pedestrian axis');
    const boundary = lots.get('way/1269024683')!.points;
    const {box,point,slab} = stations(p,[boundary[3],boundary[2]]);
    const plants = park(p);
    const walk = (a: number,b: number,l: number,r: number) =>
      slab('flags',[[a,l],[b,l],[b,r],[a,r]],-.57);
    walk(-21.82,127.61,-11.71,153.83);
    walk(141.36,303.11,-10.37,154.54);
    walk(340.78,471.12,-3.19,152.83);
    walk(488.42,578.27,55.76,89.15);

    function bed(a: number,b: number,v: number,w: number,n: number,dense = false) {
      const h = -.462;
      box('curb',(a+b)/2,v,-.523,b-a,w,.171);
      box('verge',(a+b)/2,v,h-.05,b-a-.38,w-.37,.119);
      for (let j=0; j<n; j++) {
        const t = (j+.33+.29*p.random())/n;
        const u = a+(b-a)*t, z = v+(p.random()-.5)*w*.39;
        const high = (dense?6.17:7.22)+1.84*p.random();
        avenue(p,plants,point(u,z),h,high,high*(.334+.061*p.random()),dense?4:3);
        for (let i=0; i<(dense?4:2); i++) {
          const [x,y] = point(u+(p.random()-.5)*3.12,v+(.5-p.random())*(w-1.13));
          plants.tuft(i%3 ? leaf.privet : leaf.spiraea,x,h,y,1.77,.82+.336*p.random(),3,.172);
        }
      }
    }
    // A broad cross-axis at each pair of lobbies. The middle row of trees
    // alternates with planted islands and two continuous stone walking strips.
    for (const [a,b] of [[-17.23,121.01],[147.15,298.78],[345.73,464.61],[497.36,574.81]]) {
      for (const v of [61.36,67.31,78.45,84.47]) box('curb',(a+b)/2,v,-.555,b-a,.499,.021);
      const n = Math.round((b-a)/6.01);
      for (let i=0; i<=n; i++) box('curb',a+(b-a)*i/n,72.92,-.548,.044,31.54,.02);
      for (const u of [a+7.24,b-7.04]) {
        for (const v of [60.36,85.7]) {
          const [x,z] = point(u,v);
          p.taper('zinc',[x,-.57,z],[x,5.23,z],.164,.094,5);
          box('ink',u,v,5.17,.228,.224,1.38);
          box('shell',u,v,5.49,.245,.241,.621);
        }
      }
    }
    for (const [a,b,n] of [[-16.41,1.68,2],[13.16,42.15,4],[68.33,104.47,5],
      [150.65,177.3,3],[204.44,243.44,5],[257.63,290.16,4],[348.17,372.97,3],
      [390.63,438.77,6],[521.13,550.64,4]]) {
      bed(a,b,72.93,8.02,n,true);
      for (const t of [-1,1]) {
        const v = 72.93+t*4.37, u = t>0?a+3.94:b-3.94;
        box('curb',u,v,-.343,5.31,.762,.413);
        for (let j=-1; j<=1; j++) box('plank',u,v+j*.242,-.114,5.39,.216,.081);
      }
    }
    for (const [a,b,v,n] of [[-9.13,41.86,-6.41,5],[62.51,116.39,-6.56,5],
      [-11.04,51.91,148.79,6],[71.37,118.73,148.87,5],[153.01,190.14,-4.72,4],
      [207.66,285.83,-4.89,8],[161.42,217.36,148.61,6],[235.73,294.16,148.91,6],
      [355.37,396.44,148.1,4],[413.92,462.61,147.9,5]]) {
      bed(a,b,v,4.72,n);
    }
    for (const [u,v] of [[-9.17,21.46],[-11.54,117.71],[145.37,31.04],[145.81,118.36],
      [295.64,28.63],[295.19,119.24],[346.41,25.97],[347.17,126.44]]) {
      box('turf',u,v,-.542,10.17,36.31,.15);
      for (let i=-1; i<=1; i++)
        avenue(p,plants,point(u+p.random()*3.97-1.94,v+10.86*i),-.473,8.44+p.random(),3.43,3);
    }
    plants.flush();
    return p.finish();
  },
};
