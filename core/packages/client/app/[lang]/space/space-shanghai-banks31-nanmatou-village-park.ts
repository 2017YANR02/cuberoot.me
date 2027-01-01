import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { villageD } from './space-shanghai-banks31-nanmatou-plan';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// The aerial shows three circular gardens in the spaces between the former
// apartment buildings. Leave 72004976 unobstructed between the two groups.
export const villageParkSite: ShanghaiSite = {
  key: 'nanmatouVillagePark', ways: [], requires: villageD.flatMap(({towers})=>towers.map(([id])=>id)),
  build(_lots,material,font) {
    const p = new Plot(material,font,250,6175,'Expo Village D garden courts');
    const {point,box,slab} = stations(p,[[260,6152],[297.8,6138.7]]);
    const plants = park(p);
    const paving = (line: Plan,w: number) =>
      p.line('flags',line.map(([u,v])=>point(u,v)),-.542,w,.059);
    slab('turf',[[-19.44,-162.27],[81.34,-163.21],[81.05,-96.16],[74.61,-40.22],
      [-51.48,-38.87],[-25.88,-101.17]],-.59);
    slab('turf',[[-62.33,-22.19],[72.28,-23.71],[55.64,25.98],[26.03,93.87],
      [-33.71,183.42],[-51.67,207.27],[-166.87,151.24],[-102.76,51.94]],-.585);
    paving([[-20.71,-150.85],[71.11,-152.11],[71.38,-89.78],[67.84,-55.71],[-41.34,-53.7]],4.53);
    paving([[48.76,-152.14],[49.98,-107.9],[47.66,-54.76]],3.12);
    paving([[67.76,-54.81],[65.18,-37.22]],5.48);
    paving([[56.17,-19.55],[54.41,7.3],[39.91,44.29],[13.08,96.84],
      [-35.11,173.94],[-43.56,191.28],[-130.41,150.5],[-138.03,131.86]],4.26);
    paving([[-88.1,56.37],[-45.56,56.28],[-7.44,54.89],[34.05,55.76]],3.46);
    paving([[-88.18,55.58],[-121.63,111.06],[-129.14,150.81]],3.61);
    paving([[-130.08,150.46],[-30.18,149.45],[-18.36,147.75]],3.19);
    paving([[53.1,11.95],[15.17,11.99],[14.61,41.56],[-7.11,54.9]],3.86);
    for (const [u,v,r] of [[31.61,-110.51,10.73],[-3.02,31.02,13.17],[-59.46,136.91,14.79]]) {
      const [x,z] = point(u,v);
      p.band('flags',x,z,r,-.546,2.77,.069,32);
      p.band('curb',x,z,r-2.77,-.464,.23,.243,32);
      for (let i=0; i<7; i++) {
        const a = 2*Math.PI*i/7;
        const radius = (r-3.8)*(.66+.22*p.random());
        const [tx,tz] = point(u+Math.cos(a)*radius,v+Math.sin(a)*radius);
        avenue(p,plants,[tx,tz],-.586,6.47+p.random()*2.54,2.19+p.random()*.6,3);
        for (let j=0; j<4; j++) {
          const t = a+.222*j;
          plants.tuft(j%2 ? leaf.privet : leaf.spiraea,x+(r-4.17)*Math.cos(t),-.577,
            z+(r-4.17)*Math.sin(t),1.91,.731+p.random()*.36,3,.16);
        }
      }
    }
    for (const [u,v,w] of [[38.32,-120.22,42.11],[9.41,-69.68,39.21],[21.63,20.72,39.89],
      [-43.82,45.39,42.53],[-27.39,118.7,42.46],[-99.42,136.54,43.11],[-72.86,185.11,43.61]])
      box('flags',u,v,-.539,w,9.67,.091);
    for (const [a,b,c,d,n] of [[-13.72,-156.2,-31.51,-69.93,9],[77.49,-149.51,72.12,-57.36,10],
      [-72.41,1.76,-124.61,91.41,11],[61.84,-8.73,17.26,99.37,13],
      [-126.81,159.09,-51.13,194.86,9],[.08,124.36,-37.25,183.36,7]]) {
      for (let j=0; j<n; j++) {
        const t = (j+.5)/n, x = a+(c-a)*t, z = b+(d-b)*t;
        avenue(p,plants,point(x,z),-.589,7.11+2.54*p.random(),2.76+.66*p.random(),3);
      }
    }
    for (const [a,b,v] of [[-9.84,28.35,-62.81],[3.04,36.43,25.48],[-62.41,-23.77,63.38],
      [-41.17,-9.23,124.71],[-110.42,-84.16,142.72]]) {
      box('curb',(a+b)/2,v,-.548,b-a,2.51,.181);
      box('verge',(a+b)/2,v,-.427,b-a-.33,2.28,.087);
      for (let i=0; i<3; i++)
        avenue(p,plants,point(a+(b-a)*(i+.51)/3,v),-.397,7.17+p.random(),2.76);
      for (let u=a+.77; u<b; u+=1.41) {
        const [x,z] = point(u,v+.52-p.random());
        plants.tuft(p.random()<.41 ? leaf.spiraea : leaf.privet,x,-.438,z,1.73,.82+p.random()*.38,4,.176);
      }
    }
    plants.flush();
    return p.finish();
  },
};
