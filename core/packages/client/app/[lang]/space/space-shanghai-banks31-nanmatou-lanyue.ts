import { plinthBottom, siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { residenceFronts } from './space-shanghai-banks31-nanmatou-lanyue-fronts';
import {
  lanyueAxis, northHall, northKey, northLoggia, northStairs, residenceRidge, residenceTop,
  southCore, southHall, southKey, southLift,
} from './space-shanghai-banks31-nanmatou-lanyue-plan';
import { yitelWay } from './space-shanghai-banks31-nanmatou-plan';
import { length, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

const at=siteAxis(lanyueAxis);
const perimeter=rect(0,0,54,70).map(q=>at(...q));

export const lanyueNorth:ShanghaiSite={
  key:northKey,ways:[],requires:[yitelWay],
  build(lots,material,font) {
    const k=riverLot('Lanyue north residence',lots,material,
      {anchor:at(24,12),perimeter},0,0x556575,0xeeeae0,0x403835);
    const {m,box,face,slab}=k;
    const {stone,row,trim,terrace,finish,roofPlant}=residenceFronts(k,font,true);
    const ring=northHall,h=residenceTop;
    slab(stone,ring,plinthBottom,h);
    trim(ring);
    row(face(...ring[2],...ring[3]),44.368,10,false,false);
    row(face(...ring[3],...ring[0]),24.257,5,false,true);
    // Above the two service appendages the original windows continue
    // along a single bay depth of the taller main building.
    for (const [i,n] of [[0,10],[1,5]]) {
      const a=ring[i],b=ring[i+1],f=face(...a,...b),w=length(a,b);
      for (let j=0;j<n;j++) {
        const u=w*((j+.5)/n-.5);
        sheet(m.shade,f,h-3.981,h-1.159,u-1.224,u+1.224,.113);
        sheet(m.skin,f,h-3.861,h-1.343,u-1.131,u+1.131,.158,0,0,3,1);
        sheet(m.trim,f,h-3.882,h-1.352,u-.039,u+.039,.18);
      }
    }
    terrace(ring,h,rect(3.356,3.55,41.012,20.707),residenceRidge);
    roofPlant(11.877,9.172,6);
    for (let i=0;i<6;i++) {
      const u=5.123+6.521*i;
      box(m.trim,u,12.071,residenceRidge+.078,.203,16.882,.112);
    }
    box(stone,36.572,14.714,residenceRidge+.864,6.377,5.376,1.719);
    box(m.fascia,36.572,14.714,residenceRidge+1.806,6.56,5.552,.181);
    for (const [i,q] of [northStairs,northLoggia].entries()) {
      const top=i?18.773:18.48;
      slab(stone,q,plinthBottom,top);
      trim(q,top);
      if (i) row(face(...q[1],...q[2]),length(q[1],q[2]),6,false,false,4);
      else row(face(...q[0],...q[1]),length(q[0],q[1]),10,false,false,4);
      const inset=rect(q[0][0]+.183,q[0][1]+.183,q[2][0]-.183,q[2][1]-.183);
      slab(m.trim,inset,top-.112,top+.146);
      if (i) {
        box(m.fascia,48.753,11.93,top+.251,7.348,22.748,.256);
        for (let j=0;j<15;j++) box(m.trim,48.763,1.663+j*1.448,top+.392,7.455,.067,.04);
      }
    }
    return finish();
  },
};

export const lanyueSouth:ShanghaiSite={
  key:southKey,ways:[],requires:[yitelWay],
  build(lots,material,font) {
    const k=riverLot('Lanyue river residence',lots,material,
      {anchor:at(41,50),perimeter},0,0x4f616a,0xf2ede0,0x463c37);
    const {m,box,face,slab,band}=k;
    const {brick,stone,bay,row,trim,terrace,finish,roofPlant,sign}=residenceFronts(k,font,false);
    const ring=southHall,h=residenceTop;
    slab(brick,ring,plinthBottom,h);
    trim(ring);
    // Five upper floors on a separate arcaded base. Portico blocks
    // project at either end of an eight-bay garden elevation.
    for (const [i,count,arched,deep] of [
      [0,5,false,false],[1,9,false,false],[2,5,false,false],
      [5,2,true,true],[7,4,true,false],[9,2,true,true],
    ] as const) {
      const a=ring[i],b=ring[i+1];
      row(face(...a,...b),length(a,b),count,arched,deep);
    }
    for (const j of [3,11]) {
      const a=ring[j],b=ring[(j+1)%ring.length],f=face(...a,...b);
      for (let i=0;i<5;i++) bay(f,.027,5.359+i*3.686,1.627,2.419);
      if (j===3) {
        sheet(m.accent,f,.161,3.692,-1.608,1.608,.167);
        sheet(m.clear,f,.248,3.571,-1.519,1.519,.194,0,0,4,1);
        for (const x of [-.82,0,.82]) sheet(m.trim,f,.271,3.582,x-.034,x+.034,.227);
        for (const x of [-.115,.115]) m.fascia.strut(f(x,.893,.307),f(x,2.034,.307),.057);
        box(stone,29.789,67.603,.073,1.592,4.099,.211);
        box(m.fascia,29.765,67.603,3.817,1.784,4.33,.223);
        box(m.glow,29.028,67.603,3.705,.107,3.914,.068);
      }
    }
    const top:Plan=rect(33.946,32.912,49.63,67.214);
    terrace(rect(30.546,29.702,53.011,70.272),h,top,residenceRidge);
    for (const [a,b] of [[34.208,43.674],[55.297,64.937]]) {
      terrace(rect(28.338,a,30.546,b),h,rect(29.968,a+1.546,31.336,b-1.546),h+.919);
    }
    roofPlant(36.122,35.682,4);
    for (const [i,q] of [southCore,southLift].entries()) {
      const high=i?27.633:24.41;
      slab(stone,q,plinthBottom,high);
      band(m.fascia,q,high-.277,.353,.276);
      band(m.trim,q,high-.493,.149,.118);
      const a=q[i?2:1],b=q[i?3:2],f=face(...a,...b),w=i?1.617:2.447;
      sheet(m.accent,f,.563,high-1.428,-w,w,.167);
      for (let j=0;j<4;j++) {
        const u=(j-2)*w/2;
        sheet(m.skin,f,.88,high-1.617,u+.068,u+w/2-.063,.202,0,0,1,6);
      }
      for (let j=0;j<6;j++) {
        const y=3.831+j*(high-4.328)/6;
        sheet(m.trim,f,y,y+.11,-w,w,.227);
      }
    }
    for (const z of [38.104,51.982,62.838])
      box(m.trim,41.821,z,residenceRidge+.07,15.513,.226,.117);
    sign();
    return finish();
  },
};
