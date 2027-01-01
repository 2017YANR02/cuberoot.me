import { between, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { baiseField } from './space-shanghai-huabin-garden-baise';
import { bench, court, courtDetails, lamp } from './space-shanghai-huabin-garden-court';
import { courts } from './space-shanghai-huabin-garden-courts';
import { gardenEast } from './space-shanghai-huabin-garden-east';
import { eastGroundCover } from './space-shanghai-huabin-garden-east-plan';
import { fitnessCourt } from './space-shanghai-huabin-garden-fitness';
import { fitnessGrove } from './space-shanghai-huabin-garden-fitness-plan';
import { rearGroundCover } from './space-shanghai-huabin-garden-garage-plan';
import { gardenHall } from './space-shanghai-huabin-garden-hall';
import { parkingBays, riverWalk, roadsAndPaths } from './space-shanghai-huabin-garden-layout';
import { pocketCover } from './space-shanghai-huabin-garden-leaf-plan';
import { courtLevel, huabinAsphalt, lawn, paving, walks, walkWidth } from './space-shanghai-huabin-garden-paths';
import { clearOfApron, gardenTrees, outlines, plantingSpace, plantingWidth } from './space-shanghai-huabin-garden-plan';
import { playColours } from './space-shanghai-huabin-garden-play';
import { gardenRails } from './space-shanghai-huabin-garden-rails';
import { shangzhong, shangzhongTower } from './space-shanghai-huabin-garden-shangzhong';
import {
  bankFurniture, gardenBank, huabinGardenRails, huabinGardenRailsKey, waterfrontPath, waterfrontStone,
} from './space-shanghai-huabin-garden-shore-plan';
import { gardenTerrace } from './space-shanghai-huabin-garden-terrace';
import { gardenTrim } from './space-shanghai-huabin-garden-trim';
import { northernBed } from './space-shanghai-huabin-garden-well';
import { gardenQuay } from './space-shanghai-huabin-garden-quay';
import { pingfuParapets } from './space-shanghai-huabin-garden-quay-parapet';
import { huabinGardenQuayKey } from './space-shanghai-huabin-garden-quay-plan';
import { wellParkingVerge, wellVerge } from './space-shanghai-huabin-garden-well-plan';
import { gardenWest } from './space-shanghai-huabin-garden-west';
import { westCourtCover } from './space-shanghai-huabin-garden-west-court-plan';
import { westGroundCover } from './space-shanghai-huabin-garden-west-plan';
import { zhongheng } from './space-shanghai-huabin-garden-zhongheng';
import { huabinGardenZhonghengKey, zhonghengWays } from './space-shanghai-huabin-garden-zhongheng-plan';
import { huabinHouses } from './space-shanghai-huabin-homes-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { offset, tau } from './space-xuhui-kit';
import { Plot } from './space-xuhui-plot';
import { Sheet } from './space-xuhui-sheet';
import { heading, pathDistance, polar3 } from './space-xuhui-survey';

// See design/space/references/huabin-garden.md. Shared Xuhui cutouts,
// physical paving and bark finishes work in both city load paths.
const requires = huabinHouses.map(h => h.way);
const curb = (p: Plot) => p.surface('curb','concrete',0xc4c2b8,.04,.81,.031);
// Keep the dense inner rows in one bark batch and one canopy batch.
// The taller cutouts on the central leader face the aerial camera.
function shade(p: Plot, plants: Plants, [x,z]: Point, h: number, r: number, tile: number) {
  const phase=p.random()*tau;
  const split=polar3(x,z,.19,phase,lawn+h*.32);
  p.taper('bark-ridge',[x,lawn-.08,z],split,h*.039,h*.024,6);
  for (let i=0;i<6;i++) {
    const upright=i===5, t=phase+i*2.4;
    const tip=polar3(x,z,r*(upright ? .095 : .5+p.random()*.22),t,lawn+h*(upright ? .805 : .49+i*.052));
    p.taper('bark-ridge',split,tip,h*.016,h*.004,4);
    const normal: Vec3=[.66*Math.sin(t),upright ? 1 : .51,.66*Math.cos(t)];
    for (let j=0;j<4;j++) {
      plants.spray(tile,'tree',tip[0],tip[1]-r*.32,tip[2],r*(1.29+p.random()*.43),
        h*(.26+.13*p.random()),t+j*1.62,r*(j===3 ? 1.12 : .31+p.random()*.47),
        (p.random()-.5)*.45,normal);
    }
  }
}

// Keep the original trunk positions independent of the extra paving.
// The lower foliage must stop before the hard edge of the new apron.
function undergrowth(point: Point, radius: number, crown: number) {
  return clearOfApron(point,radius) && plantingSpace(point,radius,crown);
}
function groves(p: Plot, plants: Plants) {
  for (const [i,{pt,sample,height,r}] of gardenTrees.entries()) {
    const [x,z]=pt, k=i+1;
    const species=k%7 < 4 ? 'camphor' : k%7 === 4 ? 'lime' : 'plane';
    if (Math.hypot(x+5113,z-12468)<35) plants.tree(species,x,lawn,z,height,r);
    else shade(p,plants,pt,height,r,leaf[species]);
    // Break up the abrupt join at the root with a shallow soil ring.
    // Keep the trunks in the existing bark shader and brace the focal trees.
    if (Math.hypot(x+5113,z-12468)<58 || Math.hypot(x+5135,z-12270)<35) {
      const toe=(i: number)=>polar3(x,z,height*(.07+.012*Math.sin(k+2*i)),k+i*tau/8,lawn+.007);
      for (let j=0;j<8;j++) {
        const a=toe(j),b=toe((j+1)%8);
        p.tri('earth',[x,lawn+.021,z],a,b);
        if (j%2===0) p.taper('bark-ridge',[x,lawn+.344,z],a,.127,.044,5);
      }
    }
    for (let j=0;j<4;j++) {
      const [u,v]=offset(...sample,k+j*2.4,1.1+p.random()*.94,0);
      if (undergrowth([u,v],.62,.7)) {
        const pt=rearGroundCover(eastGroundCover(u,v));
        const w=plantingWidth(...pt,1.78);
        // Move only the visible sprays. Seeding discarded ones here
        // would change the crowns in every later row of the garden.
        if(w<=.14) continue;
        const verge=pocketCover(westCourtCover(westGroundCover(wellParkingVerge(pt))));
        const span=verge===pt?w:Math.max(.14,plantingWidth(...verge,w));
        plants.tuft(j%3 ? leaf.privet : leaf.silver,verge[0],lawn,verge[1],span,.55+p.random()*.49);
      }
    }
  }
}

// Patches of underplanting around the curves, laid out by distance along
// each walk so short segments of a Bezier do not get extra plants.
function borders(p: Plot, plants: Plants) {
  for (const i of [0,1,4,6,7,8,9,10,11,12]) {
    const path=walks[i];
    let run=0;
    for (let j=1;j<path.length;j++) {
      const a=path[j-1],b=path[j],d=length(a,b),yaw=heading(a,b);
      while (run<d) {
        const centre=between(a,b,run/d);
        for (const side of [-1,1]) {
          const [x,z]=offset(...centre,yaw,0,side*(walkWidth(i)/2+1.58));
          if (!undergrowth([x,z],.79,.73) || Math.sin(x*.24+z*.31+i*side)<-.37) continue;
          const green=Math.sin(z*.35-x*.12)>.01;
          const w=plantingWidth(x,z,2.24);
          const [u,v]=i===9?pocketCover(wellVerge([x,z])):i===7?westCourtCover([x,z]):[x,z];
          plants.tuft(green ? leaf.privet : leaf.spiraea,u,lawn,v,Math.min(1.92,w),.68+.25*p.random(),4,.22);
          if (p.random()>.56) plants.tuft(leaf.blade,u,lawn,v,w,.48,2,.23);
        }
        run+=1.14;
      }
      run-=d;
    }
  }
}

// The April river photograph shows red new growth on top of the hedge.
// Tint the light tips in the existing shrub atlas and keep its lower
// green leaves visible through them.
function shoots(sheet: Sheet, [x,z]: Point, yaw: number, y: number, w: number) {
  const tile=leaf.spiraea, u=(tile%4+.008)/4, v=(Math.floor(tile/4)+.008)/4;
  const at=(d: number,h: number,side: number): Vec3=>{
    const [a,b]=offset(x,z,yaw,d,side);
    return [a,y+h,b];
  };
  const n: Vec3=[Math.sin(yaw)*.58,.82,-Math.cos(yaw)*.58];
  sheet.quad(at(-w,0,.071),at(w,0,.071),at(w*.94,.363,-.193),at(-w*.92,.469,-.237),
    n,n,n,n,[u,v+.246],[u+.246,v+.246],[u+.246,v],[u,v]);
}

// Pale stone piers, horizontal bars and a narrow grass shoulder along
// Chunshen Port. The wall axis is also the water's inland edge.
function bank(p: Plot, plants: Plants, walk: Plan, shore:Plan) {
  if (!walk.length) return;
  const edge=(d:number)=>shore.map((_,i)=>offsetPoint(shore,i,d));
  const wall=waterfrontPath(shore),hedge=edge(4.26),fringe=edge(3.78),trees=edge(4.06);
  p.surface('new-growth','shrub',0xff7649,0,.92,.006,true);
  p.surface('shoulder','verge',0x647c4b,0,.95,.007);
  const tips=new Sheet(p,'new-growth');
  // A single, mitred paver course covers the rectangular base sections
  // and the narrow wedges visible between them on the inside of a bend.
  for(const {key,points,bottom,level} of gardenBank(walk,shore)) p.slab(key,points,bottom,level);
  p.line('curb',wall,.437,.103,.118);
  const extra=shore.length-walk.length;
  for (let piece=1;piece<wall.length;piece++) {
    const a=wall[piece-1], b=wall[piece], angle=heading(a,b), n=Math.ceil(length(a,b)/2.67);
    const i=piece-extra;
    // Split the first stand of trees over the two verges. This keeps the
    // full access lane clear without reseeding the rest of the bank.
    const planted=(row:Plan,t:number)=>{
      if(i!==1) return between(row[piece-1],row[piece],t);
      const cut=extra ? .359 : 0;
      if(t<cut) return between(row[extra-1],row[extra],.095+t*1.43);
      return between(row[piece-1],row[piece],.451+.549*(t-cut)/(1-cut));
    };
    for (let j=0;j<n;j++) {
      const [x,z]=between(a,b,j/n);
      p.box('curb',x,.05,z,.192,1.04,.218,angle);
      p.box('curb',x,waterfrontStone.top-.0545,z,.244,.109,waterfrontStone.width,angle);
      if(i<=0) continue;
      const [u,v]=offset(x,z,angle,.9,4.42);
      const red=i>=6 && i<=15;
      for (let k=0;k<2;k++) {
        const at=planted(hedge,(j+(k+.47)/2)/n);
        const height=.706+.175*p.random();
        plants.tuft(i%5===2 && !red ? leaf.spiraea : leaf.privet,at[0],lawn,at[1],1.83,height,4,.164);
        if (red) for (const s of [-1,1]) {
          const stem=offset(...at,angle,s*.338,p.random()*.475-.24);
          shoots(tips,stem,angle+(p.random()-.5)*1.57,lawn+height*(.56+p.random()*.24),.26+p.random()*.28);
        }
      }
      const [q,t]=planted(fringe,(j+.45)/n);
      plants.tuft(leaf.blade,q,lawn+.016,t,1.56,.401,3,.166);
      if (j%3!==1 || outlines.some(r => pathDistance(u,v,r)<4.48)) continue;
      const pt=i===1?planted(trees,(j+.34)/n):offset(x,z,angle,.94,5.41);
      if (i%4) shade(p,plants,pt,7.5+3.5*p.random(),2.98,leaf.camphor);
      else plants.tree('willow',pt[0],lawn-.018,pt[1],7.5+3.5*p.random(),2.98);
    }
  }
  tips.flush();
}

function bankDetails(p: Plot, walk: Plan,shore:Plan) {
  const wall=waterfrontPath(shore);
  for (const h of [-.232,-.071,.094,.261]) p.line('rail',wall,h,.04);
  for(const {lamp:post,bench:seat} of bankFurniture(walk)) {
    lamp(p,post);
    if(seat) bench(p,seat.centre,seat.yaw,paving);
  }
}

function siteMaterials(p: Plot) {
  curb(p);
  p.surface('bark-ridge','bark',0x695843,.01,.93,.012);
  p.surface('flags','pavers',0xc5c4bd,.06,.79,.053);
  p.surface('asphalt','asphalt',...huabinAsphalt);
  p.surface('parking','asphalt',0x70736d,.01,.89,.021);
  p.paint('mark',0xdedbd0,.01,.74,.051);
  p.paint('earth',0x62533d,.01,.95,.004);
}

function pavilionFinishes(p:Plot, tiles=0xaa6b57) {
  p.surface('seat','concrete',0x878c90,.07,.74,.037);
  p.surface('plank','wood',0x846d55,.05,.76,.026);
  p.surface('timber','asphalt',0x803f32,.039,.737,.023);
  exteriorFinish(p.paint('shingle',tiles,.042,.804,.028),'tile');
}

function pavilionDetails(p:Plot) {
  p.paint('graphite',0x313a3d,.41,.47,.024);
  p.paint('lens',0xffe7c7,.03,.42,3.26);
  p.surface('teak','wood',0x9f5742,.05,.66,.029);
}

export const huabinGardenSites: ShanghaiSite[] = [{
  key: 'huabinGardenLandscape', ways: [], requires,
  build(_lots,material,font,roads) {
    const p=new Plot(material,font,-5110,12410,'Huabin Jiayuan gardens');
    const plants=new Plants(p);
    siteMaterials(p);
    p.surface('grass','turf',0x71834e,0,.95,.007);
    p.surface('brick','pavers',0xad8b72,.02,.86,.035);
    pavilionFinishes(p);
    p.surface('mat','asphalt',0x565d65,.015,.899,.011);
    p.paint('ink',0x423931,.08,.71,.009);
    p.paint('rope',0x98835e,.01,.94,.017);
    playColours(p);
    p.paint('ochre',0xe2ad47,.04,.66,.023);
    p.surface('rose','concrete',0xbd927d,.03,.83,.041);
    p.paint('violet',0x805498,.3,.41,.037);
    roadsAndPaths(p);
    parkingBays(p);
    court(p,plants);
    fitnessCourt(p,plants);
    gardenHall(p);
    groves(p,plants);
    borders(p,plants);
    bank(p,plants,riverWalk(roads),riverWalk(roads,true));
    northernBed(plants,courtLevel+.352);
    for(const [i,{pt,h,r}] of fitnessGrove.entries()) {
      const [x,z]=pt;
      if (i<3) plants.tree(i===1?'lime':'camphor',x,lawn,z,h,r);
      else shade(p,plants,pt,h,r,i===6?leaf.lime:leaf.camphor);
      for (let j=0;j<6;j++) {
        const [u,v]=offset(x,z,tau*j/6,1.28+.31*p.random(),0);
        plants.tuft(j===1?leaf.blade:leaf.privet,u,lawn,v,1.91,1.02+p.random()*.89);
      }
    }
    plants.flush();
    return p.finish();
  },
},{
  key: 'huabinGardenCourts', ways: [], requires,
  build(_lots,material,font) {
    const p=new Plot(material,font,-5110,12472,'Huabin Jiayuan courts');
    siteMaterials(p);
    courts(p);
    return p.finish();
  },
},{
  key: 'huabinGardenTerrace', ways: [], requires,
  build(_lots,material,font) {
    const p=new Plot(material,font,-5118,12452,'Huabin Jiayuan lower plaza');
    siteMaterials(p);
    gardenTerrace(p);
    return p.finish();
  },
},{
  key: 'huabinGardenWest', ways: [], requires,
  build(_lots,material,font) {
    const p=new Plot(material,font,-5138,12383,'Huabin Jiayuan west passage');
    siteMaterials(p);
    pavilionFinishes(p,0xa18377);
    pavilionDetails(p);
    gardenWest(p);
    return p.finish();
  },
},{
  key: huabinGardenQuayKey, ways: [], requires: [1303420415,1303420418,1303420420],
  build(_lots,material,font) {
    const p=new Plot(material,font,-5250,12400,'Chunshengang west bank walk');
    siteMaterials(p);
    gardenQuay(p);
    pingfuParapets(p,font);
    return p.finish();
  },
},{
  key: huabinGardenZhonghengKey, ways: [], requires: zhonghengWays,
  build(lots,material,font) {
    const p=new Plot(material,font,-5350,12510,'Zhongheng Yuan entrances on Pingfu Road');
    siteMaterials(p);
    zhongheng(p,lots,font);
    return p.finish();
  },
},{
  key: 'huabinGardenEast', ways: [], requires,
  build(_lots,material,font) {
    const p=new Plot(material,font,-5036,12352,'Huabin Jiayuan east wall');
    siteMaterials(p);
    gardenEast(p);
    return p.finish();
  },
},{
  key: huabinGardenRailsKey, ways: [], requires,
  build(_lots,material,font,roads) {
    const p=new Plot(material,font,-5204,12404,'Huabin Jiayuan riverside fence');
    gardenRails(p,huabinGardenRails(roads));
    return p.finish();
  },
},{
  key: 'huabinBaiseField', ways: [], requires,
  build(_lots,material,font) {
    const p=new Plot(material,font,-5196,12043,'Baise Road open ground');
    baiseField(p);
    return p.finish();
  },
},{
  key: 'huabinShangzhong', ways: [], requires,
  build(_lots,material,font) {
    const p=new Plot(material,font,-5200,12083,'Shangzhong Road and north quay');
    shangzhong(p,font);
    return p.finish();
  },
},{
  key: 'huabinShangzhongTower', ways: [], requires,
  build(_lots,material,font) {
    const p=new Plot(material,font,-5328,12209,'Shangzhong tunnel portals and tower');
    shangzhongTower(p);
    return p.finish();
  },
}];

export const huabinGardenDetails: ShanghaiSite[] = [{
  key: 'huabinGardenFurniture', ways: [], requires,
  build(_lots,material,font,roads) {
    const p=new Plot(material,font,-5110,12410,'Huabin Jiayuan garden furniture');
    curb(p);
    p.paint('rail',0x959c9a,.48,.42,.042);
    pavilionDetails(p);
    courtDetails(p);
    gardenTrim(p);
    bankDetails(p,riverWalk(roads),riverWalk(roads,true));
    return p.finish();
  },
}];
