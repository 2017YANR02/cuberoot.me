import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { bendPoint } from './space-shanghai-huabin-yuannan-curve-plan';
import { segment } from './space-shanghai-huabin-yuannan-lane-plan';
import { longHomes } from './space-shanghai-huabin-yuannan-longchuan';
import { courtyardPlanting, firstApartments, firstDistrict, type FirstDistrict } from './space-shanghai-huabin-yuannan-one';
import type { FirstGround } from './space-shanghai-huabin-yuannan-one-plan';
import {
  cornerShop, cornerStores, farCourt, gardenWalls, gateCourt, lastCourt, lastHome, nearCourt,
  pairUnits, pairWays, ventHouse,
} from './space-shanghai-huabin-yuannan-pairs-plan';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

function cornerArcade({site,m,local,face}:FirstDistrict,font:Font) {
  const green=new Members(site.g,site.finish('Green corner fascia',0x226452,.053,.581,.039));
  const dark=new Members(site.g,curtain(site.finish('Store glazing',0x577584,.343,.23,.001),'entrance'));
  const points=cornerShop.map(local);
  site.g.extrude({points},2.581,1.039,m.cream.material);
  site.g.extrude({points},3.62,.134,m.plum.material);
  // Only the ground floor extends around the corner. Retain the jog
  // between the two storefronts and the residential entrance behind it.
  const depth=1.553;
  for(const [i,edge] of cornerStores.entries()){
    const f=face(edge);
    const width=edge.width;
    const count=Math.max(1,Math.round(width/4.046));
    const span=width/count;
    const wrap=i===3||i===4;
    box(f,m.beige,0,1.289,-depth,width,2.767,1.829);
    box(f,m.stone,0,.103,-.347,width,.264,1.197);
    box(f,m.cream,0,3.122,-.091,width+.045,1.023,.867);
    box(f,m.plum,0,3.676,-.021,width+.121,.151,.934);
    if(wrap){
      sheet(green,f,2.739,3.497,-width/2,width/2,.39);
      printSign(site.g,f,font,'LIANJIA',[-.742,3.138,.437],2.098,.4,m.lime.material);
      printSign(site.g,f,font,signs.longruiLianjia,[1.143,3.138,.437],1.167,.409,m.cream.material);
    }
    for(let k=0;k<count;k++){
      const g=shift(f,(k-(count-1)*.5)*span,0);
      const left=-span/2+.153,right=span/2-.153;
      box(g,m.beige,left-.151,1.331,-.253,.311,2.856,.742);
      if(k===count-1)box(g,m.beige,right+.148,1.331,-.261,.312,2.851,.727);
      if(i===1&&k===count-1||i===2){
        sheet(m.grey,g,.183,2.689,left,right,-.223);
        for(let j=0;j<15;j++)sheet(m.steel,g,.236+j*.154,.255+j*.154,left,right,-.191);
        continue;
      }
      const single=(right-left)/4;
      for(let j=0;j<4;j++){
        const x=left+j*single;
        const door=j===1||j===2;
        sheet(dark,g,door?.16:.434,2.639,x,x+single,-.279,j,0,j+1,1);
        box(g,m.steel,x,1.381,-.217,.063,2.576,.153);
        if(door)box(g,m.aluminium,j===1?x+single-.084:x+.084,1.413,-.104,.033,.574,.091);
        else box(g,m.granite,x+single/2,.257,-.28,single,.389,.564);
      }
      box(g,m.steel,0,2.118,-.203,right-left,.064,.141);
      if(i===1&&k===0){
        const fabric=m.info;
        fabric.quad(g(left,2.599,.085),g(left,2.252,1.041),g(right,2.252,1.041),g(right,2.599,.085));
        sheet(fabric,g,2.17,2.261,left,right,1.041);
        for(const x of [left+.097,right-.097])m.steel.strut(g(x,2.069),g(x,2.267,1.015),.047);
      }
    }
  }
  // The return wall remains visible from the lane and the nursery.
  for(let i=cornerStores.length;i<cornerShop.length;i++){
    const edge=segment(cornerShop[i],cornerShop[(i+1)%cornerShop.length]);
    const f=face(edge);
    sheet(m.beige,f,-.161,2.614,-edge.width/2,edge.width/2,0);
    if(edge.width>4.212){
      sheet(m.iron,f,.883,2.063,-1.031,1.031,.082);
      sheet(m.windows,f,.95,2.007,-.965,.965,.127,0,0,2,1);
      box(f,m.cream,0,.882,.145,2.182,.087,.317);
    }
  }
  green.flush();
  dark.flush();
}

function boundary(scene:FirstDistrict,plot:FirstGround) {
  const {m,face,trees}=scene;
  for(const {plot:owner,e,stone} of gardenWalls){
    if(owner!==plot)continue;
    const f=face(e),w=e.width;
    const n=Math.ceil(w/(stone?5.088:3.853));
    const span=w/n;
    box(f,m.stone,0,.23,-.236,w,.533,.31);
    if(stone) {
      box(f,m.beige,0,1.218,-.229,w,1.838,.222);
      box(f,m.cream,0,2.161,-.216,w+.029,.089,.291);
    }
    for(let i=0;i<n;i++){
      const p=shift(f,-w/2+span*i,0);
      box(p,m.rose,0,1.089,-.244,.378,2.24,.337);
      box(p,m.ochre,0,1.082,-.071,.226,2.168,.029);
      box(p,m.cream,0,2.231,-.239,.45,.086,.408);
      if(stone)continue;
      for(const y of [.601,1.829,1.995])box(p,m.iron,span/2,y,-.223,span-.296,.046,.079);
      const count=Math.floor(span/.149);
      for(let j=1;j<count;j++) {
        const x=j*span/count;
        sheet(m.iron,p,.492,2.057,x-.016,x+.016,-.207);
        sheet(m.iron,shift(p,span,-.443,Math.PI),.492,2.057,x-.016,x+.016,-.207);
      }
      for(const c of [.199,.482,.795]){
        const [x,,z]=p(span*c,0,-.829);
        trees.plants.bush(x,.021,z,1.259,.901+.132*Math.sin(x+z),i%3===2);
      }
    }
  }
}

function utility({m,face}:FirstDistrict) {
  const {u,d,w,depth}=ventHouse;
  const f=face(segment(bendPoint(u-w/2,d),bendPoint(u+w/2,d)));
  box(f,m.lime,0,1.494,0,w,3.149,depth);
  box(f,m.grey,0,3.067,0,w+.221,.128,depth+.25);
  box(f,m.lime,.85,3.876,.218,w-2.03,1.744,depth-1.194);
  box(f,m.grey,.85,4.808,.218,w-1.599,.176,depth-.882);
  for(const x of [-.208,1.923]){
    const p=shift(f,x,depth/2-.378);
    sheet(m.iron,p,3.454,4.448,-.866,.866,.023);
    for(let i=0;i<11;i++)sheet(m.aluminium,p,3.474+i*.089,3.539+i*.089,-.846,.846,.071);
  }
  for(const s of [-1,1]){
    const g=shift(f,2.027*s,depth/2);
    sheet(m.steel,g,1.257,2.568,-.68,.68,.018);
    for(let i=-4;i<=4;i++)box(g,m.lime,i*.151,1.905,.056,.041,1.355,.046);
  }
}

function houses(plot:FirstGround):ShanghaiSite {
  return {
    key:plot.key,ways:pairWays[plot.key],
    build(lots,material,font) {
      const site=block(plot.key,plot.anchor,lots,material);
      const scene=firstDistrict(site,plot,neighboringTrees(material,font,'Yuannan western courtyards'));
      longHomes(scene,pairUnits.filter(row=>row.key===plot.key));
      boundary(scene,plot);
      if(plot===nearCourt)utility(scene);
      if(plot===gateCourt)cornerArcade(scene,font);
      courtyardPlanting(scene,plot);
      return scene.finish();
    },
  };
}

export const pairSites=[houses(nearCourt),houses(farCourt),houses(gateCourt),firstApartments(lastCourt,[lastHome])];
