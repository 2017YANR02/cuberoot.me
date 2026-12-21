import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry,MaterialFactory } from './space-shanghai-geometry';
import {
  block,front,length,panel,planPoint,ribbon,sides,wall,wordmark,type Face,type Lot,type Plan,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { reflectivePool } from './space-shanghai-glass';
import { retailFinishes,type MallMaterials } from './space-shanghai-ifc-mall';
import { alongEdge,entrance,guardRail } from './space-shanghai-retail';
import { apron } from './space-shanghai-plaza';
import { airHandler } from './space-shanghai-roofs';
import labels from './space-shanghai-inscriptions.json';

const roof=85,terrace=78.15,start=16.8,pitch=(terrace-start)/19;
const l2=6.75,l3=12.05;

export function ifcResidence(lots:Lot,material:MaterialFactory,font:Font) {
  const {g,outline,group,finish}=block('Shanghai ifc residence',[-61.2,1787.2],lots,material);
  const ring=outline(165166878),kit=retailFinishes(finish);
  const {door,metal,grey,steel,stone,dark,white,clear,warm}=kit;
  const glass=curtain(finish('blue grey glazing',0x546d7c,.446,.168,.001),'residence');
  const turf=finish('trimmed hedge',0x38583a,.021,.835,.09);
  const water=reflectivePool(finish('pool water',0x258898,.349,.167,.001));
  const timber=finish('decking',0x99684b,.052,.62,.179);
  g.extrude({points:ring},-.326,.418,stone);
  g.extrude({points:ring},terrace-.451,.451,stone);
  // The supplier's level count and the marketed floor numbers differ.
  // Use the published overall height and join to the actual shared edge.
  const bays=[34,27,7,11,28,7,27,10];
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],face=front(a,b);
    const w=length(a,b),n=bays[i];
    if(i){
      wall(g,[a,b],.083,l2-.123,door,undefined,false);
      wall(g,[a,b],l2-.123,start-.102,grey,undefined,false);
      for(const h of [l2-.236,l3-.238,start-.212]){
        panel(g,face,[w,.432,.245],[0,h,.075],metal);
      }
      for(let j=0;j<n;j++){
        panel(g,face,[.113,start-.11,.229],[(j/n-.5)*w,start/2,.065],steel);
      }
    }
    const lo=i===0?22.356:start-.102;
    ribbon(g,[[a[0],lo,a[1]],[b[0],lo,b[1]]],[[a[0],terrace,a[1]],[b[0],terrace,b[1]]],glass,
      (s,t)=>[s*n/w,((t?terrace:lo)-start)/pitch]);
    const cut=[3,5,7].includes(i);
    for(let j=1;j<=19;j++){
      const h=start+j*pitch;
      if(h<=lo+.145)continue;
      panel(g,face,[w,.546,.169],[0,h-.286,.054],metal);
      if(cut){
        panel(g,face,[w,.162,.194],[0,h-.648,.082],dark);
        panel(g,face,[w,.126,.313],[0,h-.256,.166],white);
      }
    }
    for(let j=0;j<n;j++){
      const width=cut ? .079:j%3 ? .124:.209;
      panel(g,face,[width,terrace-lo-.273,cut ? .142:.221],[w*(j/n-.5),(lo+terrace-.273)/2,.087],steel);
    }
    panel(g,face,[w,.687,.33],[0,terrace-.34,.114],white);
    guardRail(g,face,w,terrace,clear,steel,-.338);
  }

  const west=alongEdge(ring[0],ring[1]);
  const east=alongEdge(ring[1],ring[3]);
  const lobby:Face=(u,y,d=0)=>west(22.8+u,y,15.946+d);
  entrance(g,lobby,.105,14.36,4,4.651,4.14,kit,metal);
  apron(g,lobby,kit.paving,-13.326,14.794,-.271,6.1,.079,5,3.7,2.25);
  for(const s of [-1,1]){
    panel(g,lobby,[.552,l2-.26,.587],[s*6.449,(l2-.26)/2,1.112],stone);
    panel(g,lobby,[.584,.094,.613],[s*6.449,5.009,1.112],warm);
    panel(g,lobby,[4.784,.609,1.272],[s*10.442,.363,1.51],stone);
    panel(g,lobby,[4.518,.641,1.159],[s*10.442,.871,1.51],turf);
  }
  panel(g,lobby,[9.338,1.332,.351],[0,5.892,.122],dark);
  wordmark(g,lobby,font,labels.ifcResidence,[0,5.926,.338],7.15,.658,kit.lamps,{weight:.006,depth:.081});
  panel(g,east,[30,.338,3.5],[23,l3-.169,-1.81],stone);
  const lounge:Face=(u,y,d=0)=>east(23-u,y,-3.514-d);
  guardRail(g,lounge,29.959,l3,clear,steel,.019);
  for(const s of [-1,1]){
    guardRail(g,(u,y,d=0)=>east(23+s*(14.919+d),y,-1.79-s*u),3.449,l3,clear,steel,0);
  }
  for(let i=0;i<3;i++)panel(g,east,[4.315,.512,.638],[12.75+10.4*i,l3+.242,-2.945],turf);
  leisure(g,west,east,kit,timber,turf,water);
  return group();
}

// A pair of open trellises above the western wing and a recessed 25 m
// swimming pool upstairs. The glazing reveals the pool in high-angle views.
function leisure(g:CityGeometry,west:Face,east:Face,kit:MallMaterials,
  timber:THREE.Material,turf:THREE.Material,water:THREE.Material) {
  const {metal,stone,steel,white,lamps,dark,clear,warm}=kit;
  for(const c of [10.9,26.4]){
    panel(g,west,[12.31,.126,10.413],[c,terrace+.047,8],timber);
    for(const s of [-1,1]){
      for(const u of [-4.95,0,4.95]){
        panel(g,west,[.182,3.27,.182],[c+u,terrace+1.71,8+s*3.911],white);
      }
      panel(g,west,[10.976,.259,.208],[c,terrace+3.206,8+s*3.925],white);
      panel(g,west,[9.73,.045,.122],[c,terrace+3.071,8+s*3.925],warm);
      panel(g,west,[11.3,.407,.636],[c,terrace+.176,8+s*5.572],stone);
      panel(g,west,[11.17,.386,.562],[c,terrace+.489,8+s*5.572],turf);
      panel(g,west,[2.874,.467,.927],[c,terrace+.361,8+s*2.255],white);
      panel(g,west,[2.877,.593,.27],[c,terrace+.736,8+s*2.581],metal);
    }
    for(let j=0;j<=12;j++)panel(g,west,[.267,.159,8.4],[c+10.531*(j/12-.5),terrace+3.391,8],white);
    for(let j=0;j<2;j++){
      g.add(new THREE.CylinderGeometry(.459,.34,.455,16),timber,west(c+(j-.5)*1.331,terrace+.35,8));
    }
  }
  const pool:Plan=[[4.85,1.75],[43.25,1.75],[47.14,3.88],[47.14,13.7],[38.6,15.1],[6.17,14.48],[4.85,13.46]]
    .map(([x,d])=>planPoint(east,x,d));
  g.extrude({points:pool},roof-.98,.42,white);
  wall(g,pool,terrace+.02,roof-.883,clear);
  sides(pool,(a,b,_,w)=>{
    const face=front(a,b),n=Math.ceil(w/1.63);
    panel(g,face,[w,.73,.212],[0,roof-.666,.08],white);
    panel(g,face,[w,.19,.152],[0,terrace+3.806,.063],steel);
    for(let j=0;j<n;j++)panel(g,face,[.115,5.995,.165],[w*(j/n-.5),terrace+2.932,.043],steel);
  });
  panel(g,east,[25,.159,6.25],[25.28,terrace+.061,8.3],water);
  for(const side of [-1,1]){
    panel(g,east,[25.372,.122,.237],[25.28,terrace+.104,8.3+side*3.182],steel);
    panel(g,east,[24.695,.092,.087],[25.28,terrace+.179,8.3+side*3.172],lamps);
  }
  for(let j=0;j<8;j++)panel(g,east,[8.874,.567,.417],[11.585,roof-.283,3.92+j*.97],steel);
  panel(g,west,[12.88,roof-1.18-terrace,11.28],[42.28,(roof-1.18+terrace)/2,8.32],metal);
  for(let j=0;j<7;j++)panel(g,west,[8.77,.214,.48],[42.195,roof-1.078,5.52+j*.89],steel);
  airHandler(g,east,23.5,roof-.573,9.31,5.824,.532,2.023,white,dark);
}
