import { between, type Face, type Plan, type Point } from './space-shanghai-block';
import { haixiRows, westCross } from './space-shanghai-banks31-haichao-plan';
import { haixiCourts, haixiYardKey, haixiYardSolids } from './space-shanghai-banks31-haichao-yard-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { parkedCars } from './space-shanghai-banks31-jiangnan-vehicles';
import { clears } from './space-shanghai-banks31-planting';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Puyu East Road to Haichao Road. Ground-level views show pavement trees
// and concrete parking strips, the aerial separates them from the two
// turning courts behind the tall blocks. The stalls are representative.
const puyu:Plan=[[-712.2,4642.6],[-713.6,4675.2],[-714.9,4704.3],[-718,4735.3]];
const haichao:Plan=[[-524.1,4596],[-527.5,4616.5],[-536.1,4655.6],[-537.8,4663.5],[-559.4,4761.9],[-564.5,4784.4]];
const middle:Plan=[[-654.1,4646.3],[-655.3,4679.1],[-656.2,4707.8],[-657.6,4746.9]];
const spur:Plan=[[-598.2,4625.5],[-603,4649.5],[-609.8,4682.3],[-615.1,4710.3],[-621.7,4717.7],[-623.9,4757.4]];

function service(k:Landscape) {
  const lime=k.paint('Painted bays',0xe7e2d8,.078,.632,.117);
  const dark=k.paint('Windscreens',0x263640,.457,.271,.061);
  for (const {point,cars,z,slots,length,side} of haixiCourts) {
    const axis:Face=(u,y,v=0)=>{
      const [x,b]=k.project(point(u,v));
      return [x,y,b];
    };
    const line=[point(4.56,0),point(length-5.06,0)].map(k.project);
    k.strip(k.granite,line,2.69,-.029,-z);
    k.strip(k.paving,line,1.79,-.039,-(z+side*2.261));
    for(const x of slots){
      for(const d of [-1,1]){
        k.box(lime,x,-.011,z+d*1.147,5.52,.011,.077,axis);
        k.box(lime,x+d*2.799,-.011,z,.078,.011,2.367,axis);
      }
      for(const d of [-1,1]) k.box(k.steel,x+d*1.67,.027,z+side*1.174,.702,.108,.135,axis);
    }
    parkedCars(k,lime,dark,cars,axis);
    const reserve=slots[1]+6.46;
    k.lamp(k.project(point(reserve,z+side*.882)),3.391);
    for (const u of [reserve-.84,reserve+.87]) {
      const [x,b]=k.project(point(u,z+.53*side));
      k.crown(k.hedge,x,.269,b,.833,.56);
    }
  }
}
const grove:[Point,Point,number,number][]=[
  [[-706.47,4647.28],[-707.36,4671.47],4,6.54],
  [[-708.13,4680],[-709.35,4700.68],4,6.1],
  [[-710,4709.3],[-711.72,4726.3],3,7.11],
  [[-694,4670.87],[-663,4673.18],5,4.89],
  [[-644,4674.82],[-618.72,4676.2],4,4.97],
  [[-592,4638],[-596,4649],3,7.37],
  [[-594,4652],[-558,4659],6,8.844],
  [[-602.7,4675],[-598.42,4658],4,7.46],
  [[-596,4682],[-575,4676],4,6.94],
  [[-534.65,4602],[-550,4670],12,8.7],
  [[-553.8,4683],[-565.7,4738],8,8.85],
  [[-609.2,4703],[-601,4689],4,8.53],
  [[-568.7,4742.94],[-576.11,4767.16],4,8.86],
  [[-584,4766.3],[-611.8,4753],7,9.18],
];

// Keep the mapped drives open and keep the tree crowns off the roofs
// and shop canopies. The paving stays below the lane and shop steps.
function planting(k:Landscape,plans:Plan[]) {
  const trunks:Point[]=[];
  for(const [a,b,count,h] of grove) {
    for(let i=0;i<count;i++) {
      const p=k.project(between(a,b,i/(count-1)));
      const height=h+Math.cos(i*4.36+p[0])*.436;
      if(!plans.every(w=>clears(p,w,height*.501+.16))||!k.clear(p,1.43))continue;
      if(!k.tree(p,height,-.096))continue;
      trunks.push(p);
    }
  }
  for(const p of trunks) {
    if(!plans.every(w=>clears(p,w,1.66))||!k.clear(p,1.59))continue;
    const [x,z]=p;
    if(x< -69){
      k.box(k.granite,x,-.017,z,1.584,.082,1.584);
      k.box(k.lawn,x,.019,z,1.321,.048,1.321);
    }else k.crown(k.hedge,x,.288,z,1.13,.427);
  }
}

const requires=[...haixiRows,...westCross].map(h=>h.way);
export const haixiYard:ShanghaiSite={
  key:haixiYardKey, ways:[], requires,
  build(lots,material,_font,roads) {
    const k=landscape('Puyu East courtyards',[-625,4671],0,lots,material,roads,true);
    const perimeter:Plan=[puyu[0],[-603,4649.5],[-589.71,4585.3],[-525.2,4595.28],
      ...haichao.slice(1),[-623.9,4757.4],[-657.6,4746.9],[-676.3,4743.4],...puyu.slice(1).reverse()];
    k.pad(k.granite,perimeter.map(k.project),-.138);
    k.strip(k.paving,puyu.map(k.project),4.97,-.058,5.668);
    k.strip(k.paving,haichao.map(k.project),5.249,-.062,-5.83);
    for(const d of [-1,1]){
      k.strip(k.paving,middle.map(k.project),1.373,-.048,d*2.821);
      k.strip(k.granite,spur.map(k.project),1.14,-.047,d*2.718);
    }
    const turf:Plan=[[-595.5,4655.52],[-562,4662],[-563.68,4674],[-582,4671],[-596,4682],[-603,4678]];
    k.pad(k.lawn,turf.map(k.project),-.092);
    k.strip(k.paving,[[-600.4,4667.69],[-587.68,4664.18],[-561.82,4669.58]].map(p=>k.project([p[0],p[1]])),2.716,-.046);
    service(k);
    planting(k,[...requires.map(k.outline),...haixiYardSolids.map(b=>b.points.map(k.project))]);
    return k.build();
  },
};
