import { between, length, type Plan } from './space-shanghai-block';
import {
  bankRamps, bankSides, landingPoint, quay, quayLawn, quayWalk, returnBank, returnSurfaces, returnTrees,
} from './space-shanghai-huabin-garden-bank-plan';
import { leaf, type Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';

// The coping and shaded verge continue the existing treatment to the
// shore opposite the end of the street. Keep the apron itself open.
export function gardenBankReturn(p:Plot,plants:Plants) {
  p.surface('quay-lawn','turf',0x70814a,0,.98,.006);
  const courses=[
    {key:'quay-lawn',...returnBank.lawn},{key:'stone-edge',...returnBank.body},{key:'curb',...returnBank.cap},
  ];
  for(const {key,points,bottom,level} of [...courses,...returnSurfaces]) p.slab(key,points,bottom,level);
  for(const face of bankRamps) p.tri('flags',...face);
  for(const face of bankSides) p.tri('curb',...face);
  const joints=(a:Plan,b:Plan,y:number,pitch:number)=>{
    for(let i=1;i<a.length;i++) {
      const n=Math.ceil(length(a[i-1],a[i])/pitch);
      for(let j=1;j<n;j++) p.stick('stone-edge',between(a[i-1],a[i],j/n),
        between(b[i-1],b[i],j/n),y+.002,.004,.016);
    }
  };
  joints(quay(-.263),quay(.273),returnBank.cap.level,1.16);
  const at=landingPoint;
  joints([at(8.06,3.17),at(19.12,3.17)],[at(8.06,11.11),at(19.12,11.11)],quayWalk+.002,1.51);
  joints([at(8.06,3.17),at(8.06,11.11)],[at(19.12,3.17),at(19.12,11.11)],quayWalk+.0024,1.51);
  for(const [i,[x,z,h,r]] of returnTrees.entries()) {
    plants.tree(i===1||i===3?'willow':i%4===2?'plane':'camphor',x,quayLawn,z,h,r);
    for(let j=0;j<4;j++) {
      const a=i*2.86+j*1.57;
      plants.tuft(j===1?leaf.silver:leaf.privet,x+.58*Math.cos(a),quayLawn,z+.58*Math.sin(a),
        .89,.29+.35*p.random(),4,.19);
    }
  }
  const row=quay(1.56);
  for(let i=1;i<row.length;i++) {
    const n=Math.ceil(length(row[i-1],row[i])/2.04);
    for(let j=0;j<n;j++) {
      const [x,z]=between(row[i-1],row[i],(j+.84)/n);
      plants.tuft(j%4?leaf.privet:leaf.blade,x,quayLawn,z,1.5,.53+.414*p.random(),4);
    }
  }
  for(const [x,z] of [at(2.16,6.41),at(3.6,7.54),at(23.86,6.06),at(25.64,6.19),
    at(35.21,4.68),at(53.89,-5.59),[-5216.34,12614.98],[-5220.18,12616.11],[-5224.2,12617.61],
    [-5227.27,12617.94],[-5231.53,12618.39],[-5238.04,12620.74],
    [-5239.26,12620.96],[-5242.96,12621.27],[-5244.27,12622.4],
    at(6.81,-36.11),at(8.74,-35.96),at(25.19,-36.73),at(26.56,-35.91),at(29.57,-35.84),
    at(56.27,-42.7),at(58.13,-42.53),at(68.54,-43.42),at(71.33,-42.3),
    at(76.54,-20.11),at(77.11,-22.16),at(78.77,-25.73),at(80.94,-28.34),at(83.49,-30.68)]) {
    plants.bush(x,quayLawn,z,.668+.449*p.random(),.527+.461*p.random());
  }
  for(const u of [11.8,14.13,19.04,22.16,34.24,37.56,43.32]) {
    const [x,z]=at(u,-38.12-.66*p.random());
    plants.tuft(leaf.privet,x,quayLawn,z,2.26,.439+.29*p.random(),4);
  }
}
