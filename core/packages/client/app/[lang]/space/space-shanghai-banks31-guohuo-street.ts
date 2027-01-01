import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// North side of Guohuo Road (way 49073765). Leave the two side streets
// open and keep the trees outside the 9 m carriageway and shop entrances.
const sections=[
  {a:[-718,4735.3], b:[-676.3,4743.4], trees:[11.4,19.7,28.4,36.9], light:15.55},
  {a:[-676.3,4743.4], b:[-657.6,4746.9], trees:[3.4,10.7], light:6.82},
  {a:[-657.6,4746.9], b:[-623.9,4757.4], trees:[6.9,16.4,25.6], light:21},
];
export const guohuoStreet:ShanghaiSite={
  key:'dongjiaduGuohuoStreet',ways:[],requires:[1435272421,1435272420],
  build(_lots,material,font) {
    const p=new Plot(material,font,-671,4741,'Guohuo Road streetscape');
    p.surface('bark-ridge','bark',0x675041,.013,.91,.009);
    p.paint('soil',0x574739,.013,.96);
    p.paint('edge',0x9b998f,.09,.77);
    p.paint('stripe',0xd8d5c8,.013,.74,.054);
    p.paint('pole',0x858d8e,.57,.49);
    p.paint('lamp',0xffebbf,.02,.34,3.07);
    const plants=new Plants(p);
    for(const {a,b,trees,light} of sections) {
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(angle),s=Math.sin(angle);
      const at=(u:number,v:number,y:number):Vec3=>[a[0]+u*c-v*s,y,a[1]+u*s+v*c];
      for(const u of trees){
        const [x,y,z]=at(u,-5.63,-.717);
        p.box('soil',x,y-.094,z,1.27,.22,1.18,angle);
        for(const d of [-1,1]){
          p.box('edge',...at(u+d*.664,-5.63,y-.076),.083,.274,1.324,angle);
          p.box('edge',...at(u,-5.63+d*.63,y-.076),1.259,.274,.083,angle);
        }
        plants.tree('plane',x,y,z,7.06+p.random()*1.33,2.02+p.random()*.58);
      }
      p.beam('pole',at(light,-5.18,-.87),at(light,-5.18,8.27),.14,8);
      p.beam('pole',at(light,-5.18,-.87),at(light,-5.18,.24),.25,8);
      for(const d of [-1,1]){
        p.beam('pole',at(light,-5.18,8.18),at(light+d*.9,-4.34,8.75),.088,6);
        p.box('pole',...at(light+d*.9,-4.05,8.74),.409,.167,.94,angle);
        p.box('lamp',...at(light+d*.9,-4.05,8.635),.334,.069,.827,angle);
      }
      if(a[0]===-718){
        for(let i=-5;i<=5;i++)
          p.box('stripe',...at(7.2,.784*i,-.621),3.92,.013,.384,angle);
        p.box('stripe',...at(10.04,2.23,-.621),.32,.013,4.33,angle);
      }
    }
    plants.flush();
    return p.finish();
  },
};
