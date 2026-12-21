import * as THREE from 'three';
import type { CivicWorks } from './space-shanghai-civic';
import { front, lettering, localFace, onFace, panel, planPoint, wordmark, type Face, type Point } from './space-shanghai-block';
import { member, railing } from './space-shanghai-walkway';
import { exteriorFinish } from './space-shanghai-finishes';
import { entrance } from './space-shanghai-retail';
import { shrub } from './space-shanghai-furnishing';
import { yachtClub } from './space-shanghai-yacht-club';
import { mooredYachts } from './space-shanghai-motorboats';
import { airHandler } from './space-shanghai-roofs';
import names from './space-shanghai-inscriptions.json';

const pu=localFace(-87.125,-35.875,40.614*Math.PI/180);
const arrival:Face=(u,y,d=0)=>pu(10.15-u,y,-27.84-d);

function starOfPu(site: CivicWorks) {
  const {g,finish,surface,font}=site;
  const pearl=exteriorFinish(finish('stern plating',0xb3a69a,.385,.385,.147),'aluminium');
  const dark=surface('charcoal'),steel=surface('satin-stainless');
  const lit=surface('white-letters'),gold=surface('light-brass-letter');
  // The south service bay carries both names. Keep the navigation lights,
  // mechanical screen and terrace clear on the top of the restaurant.
  panel(g,pu,[8.834,17.869,3.574],[34.868,10.685,11.731],pearl);
  for(const u of [30.415,39.321])panel(g,pu,[.111,17.832,.175],[u,10.685,13.529],steel);
  for(const y of [2.61,15.732,17.474]) {
    panel(g,pu,[8.77,.037,.137],[34.868,y,13.542],surface('warm-led'));
  }
  for(let j=0;j<34;j++)panel(g,pu,[.061,6.55,.112],[30.87+.242*j,6.13,13.558],steel);
  const mark=(face:Face,u:number,h:number,d:number,width:number,m:THREE.Material)=>{
    lettering(g,face,font,names.marinaSign0,[u,h,d],width,width*.265,m,.104);
    wordmark(g,face,font,names.starOfPu,[u,h-width*.227,d],width*.893,width*.088,m,
      {depth:.065,weight:.011,spacing:.046});
  };
  mark(pu,34.868,13.34,13.649,6.194,lit);
  const levels=[1.7,6.17,10.67,15.03,19.41];
  for(let i=0;i<4;i++) {
    const low=levels[i]+.055,high=levels[i+1]-.495;
    const v=[12.39,12.64,12.56,12.16][i];
    for(let j=0;j<7;j++) {
      const u=-35.5+j*9.855;
      const top=pu(u+2.52,high,v),foot=pu(u,low,v);
      member(g,pearl,foot,top,.174,.19);
      member(g,steel,foot,pu(u-2.32,high,v),.129,.174);
    }
    for(let j=0;j<25;j++) {
      const u=-37.44+j*2.686;
      panel(g,pu,[.052,high-low,.073],[u,(low+high)/2,v-.029],steel);
      if(i>0)panel(g,pu,[2.314,.048,.099],[u+1.33,high-.169,v-.023],surface('warm-linear'));
    }
  }
  // Marble vestibule at the middle gangway. Flank doors are clear of the
  // continuous riverside path. Each threshold follows its own shore normal.
  const white=exteriorFinish(finish('entry marble',0xede9de,.064,.336,.214),'ashlar');
  const lamp=surface('warm-led');
  panel(g,arrival,[15.33,.317,6.68],[1.967,4.556,.635],dark);
  panel(g,arrival,[15.179,.094,6.51],[1.967,4.329,.635],gold);
  panel(g,arrival,[9.454,.224,5.456],[4.47,1.109,1.355],white);
  panel(g,arrival,[8.073,3.12,1.74],[5.847,2.789,2.382],white);
  for(let j=0;j<4;j++) {
    const u=2.765+j*2.051;
    member(g,steel,arrival(u-.684,1.288,3.269),arrival(u+.686,4.21,3.269),.027);
    panel(g,arrival,[1.838,.05,.098],[u,4.251,3.503],lamp);
  }
  mark(arrival,5.832,3.277,3.307,3.386,gold);
  for(const u of [-4.939,-2.824,2.108,9.434])panel(g,arrival,[.181,3.22,.183],[u,2.728,3.255],dark);
  for(const side of [-1,1]) {
    for(let i=0;i<2;i++) {
      const u=side*(2.672+i*1.887);
      panel(g,arrival,[.188,.938,.188],[u,1.827,3.923],dark);
      panel(g,arrival,[.195,.144,.195],[u,2.212,3.923],gold);
    }
    for(let j=0;j<7;j++)shrub(site,planPoint(arrival,(side>0?10.49:-6.073)+side*j*.654,1.32),1.274,.624,'boxwood');
  }
}

// The two sheds flank the Dongchang ferry landing. Dressed metal railings,
// queue gates and an enamel emblem distinguish the short passenger route.
function dongchangFerry({g,finish,surface,outline,font}: CivicWorks) {
  const p=outline(10639412), gate=front(p[1],p[2]);
  const steel=surface('satin-stainless'),dark=surface('ferry-glass'),lamp=surface('warm-linear');
  const teal=finish('ferry waves',0x06816c,.158,.579,.423);
  const ivory=surface('offwhite-metal'),red=surface('lit-red-letters');
  panel(g,gate,[22.821,.93,1.052],[0,1.141,.43],surface('light-concrete'));
  panel(g,gate,[22.856,1.431,.227],[0,5.263,.118],dark);
  panel(g,gate,[23.321,.129,.286],[0,4.484,.198],steel);
  entrance(g,gate,.905,10.5,5,2.793,1.917,{steel,dark:surface('charcoal'),lamps:lamp,
    clear:surface('glass-clear'),door:surface('graphite-glass')});
  const a=front(p[0],p[1]);
  panel(g,a,[11.956,2.784,.155],[0,2.77,.083],dark);
  for(let i=-4;i<=4;i++)panel(g,a,[.094,2.857,.218],[1.42*i,2.77,.135],ivory);
  const emblem=(f:Face,u:number)=>{
    const curve=(row:number)=>{
      const pts:Point[]=[];
      for(let j=0;j<=16;j++)pts.push([-1.123+j*.14,.079*Math.sin(.585*j)+.225*row]);
      return pts;
    };
    for(let k=0;k<2;k++) {
      const points=curve(k);
      for(let i=1;i<points.length;i++)member(g,teal,f(u+points[i-1][0],4.693+points[i-1][1],.192),
        f(u+points[i][0],4.693+points[i][1],.192),.148,.124);
    }
    const icon=new THREE.Shape([[-1,0],[.841,.096],[1.006,.372],[.27,.312],[.281,.812],[-.157,1.05],
      [-.157,.29],[-.37,.281],[-.37,.618],[-.721,.618],[-.716,.25],[-1.186,.246]].map(([x,y])=>new THREE.Vector2(x,y)));
    onFace(g,f,new THREE.ExtrudeGeometry(icon,{depth:.107,bevelEnabled:false}).translate(u,5.047,.107),red);
  };
  // The upper waiting hall and back-of-house equipment rise above the
  // public approach. The bridge crosses the court at intermediate height.
  const plate:Face=(u,h,d=0)=>gate(u,h,d-.669);
  const lit=surface('white-letters');
  panel(g,plate,[41.097,3.234,10.763],[1.818,8.141,-5.428],dark);
  for(const s of [-1,1]) {
    for(let k=-2;k<=2;k++)panel(g,plate,[.144,.047,10.967],[1.818+s*20.57,8.074+.643*k,-5.456],steel);
    for(let k=-3;k<=3;k++)panel(g,plate,[.169,3.437,.12],[1.818+s*20.57,8.071,-5.456+1.584*k],steel);
  }
  for(const dir of [-1,1]) {
    const face:Face=(u,y,d=0)=>plate(u*dir+1.818,y,(dir===1?0:-10.834)+dir*d);
    for(let i=-12;i<=12;i++)panel(g,face,[.077,3.301,.128],[1.682*i,8.161,.041],steel);
    for(let i=-2;i<=2;i++)panel(g,face,[41.058,.043,.138],[0,i*.602+8.169,.072],steel);
  }
  panel(g,plate,[41.512,.363,11.147],[1.818,9.886,-5.434],steel);
  panel(g,plate,[4.848,3.246,5.579],[14.12,11.582,-5.717],ivory);
  panel(g,plate,[5.013,.183,5.817],[14.12,13.265,-5.717],surface('light-aluminium'));
  airHandler(g,plate,7.7,10.071,-5.31,5.63,1.422,2.62,ivory,steel);
  airHandler(g,plate,-4.3,10.071,-7.17,8.719,1.235,2.09,steel,surface('dark-vent-louvre'));
  for(let i=0;i<3;i++) {
    g.add(new THREE.CylinderGeometry(.721,.668,1.141,16),ivory,plate(-10.123-i*2.131,10.658,-4.312));
  }
  const brand:Face=(u,y,d=0)=>plate(3.473+1.886*u,8.124+1.886*(y-5.34),1.188+d);
  panel(g,plate,[11.41,3.588,1.183],[4.632,8.276,.553],ivory);
  for(let j=-16;j<=16;j++)panel(g,plate,[11.36,.034,.061],[4.63,8.276+j*.104,1.145],steel);
  emblem(brand,0);
  const stacks=[names.ferryOperator,names.marinaSign2];
  for(let i=0;i<2;i++) {
    [...stacks[i]].forEach((text,j)=>lettering(g,plate,font,text,[i===0?8.712:7.692,9.577-j*.626,1.242],
      .694,.54,i===0?surface('charcoal'):surface('dark-bronze'),.086));
  }
  panel(g,gate,[11.735,.137,1.64],[4.681,4.519,.876],steel);
  panel(g,gate,[9.477,.063,.157],[4.758,4.422,1.571],lit);
  panel(g,gate,[37.74,.31,7.311],[1.486,.183,3.539],surface('pale-pavers'));
  for(let j=0;j<4;j++)panel(g,gate,[17.664,.156,.477],[0,.836-.145*j,1.016+j*.47],surface('silver-stone'));
  for(let i=-12;i<=12;i++) {
    const v=i*1.45;
    if(Math.abs(i)<5)continue;
    member(g,steel,gate(v,.308,6.872),gate(v,1.119,6.872),.138,.138,true);
    member(g,lamp,gate(v,.939,6.872),gate(v,1.041,6.872),.146,.146,true);
  }
  for(const u of [-5.331,-3.218,-1.086,1.086,3.218,5.331]) {
    railing(g,steel,[gate(u,.893,1.089),gate(u,.893,3.037)],.904,1.112);
  }
}

export function dongchangWaterfront(site:CivicWorks) {
  starOfPu(site);
  dongchangFerry(site);
  yachtClub(site);
  mooredYachts(site);
}
