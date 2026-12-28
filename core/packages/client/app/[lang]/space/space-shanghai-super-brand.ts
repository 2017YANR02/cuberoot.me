import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry,MaterialFactory } from './space-shanghai-geometry';
import {
  block,front,length,lettering,onFace,panel,planPoint,wall,wordmark,
  type Face,type Lot,type Plan,type Point,
} from './space-shanghai-block';
import { superBrandApertures } from './space-shanghai-super-brand-plan';
import { superPortal } from './space-shanghai-super-portal';
import { superRiver } from './space-shanghai-super-river';
import { superRoof } from './space-shanghai-super-roof';
import { superPalette,crownCourse,eave,showrooms,stripes,superBadge,type BrandKit } from './space-shanghai-super-cladding';
import { screen } from './space-shanghai-advert';
import { entrance,foldedScreen } from './space-shanghai-retail';
import { apron } from './space-shanghai-plaza';
import names from './space-shanghai-inscriptions.json';

export function superBrand(lots:Lot,material:MaterialFactory,font:Font) {
  const origin:Point=[-416.8,1638.55];
  const {g,outline,finish,group}=block('Super Brand Mall',origin,lots,material);
  const ring=outline(40779113),low=outline(520958000),north=outline(165166873),east=outline(165166863);
  const kit=superPalette(finish);
  const c:Point=[-493.1484-origin[0],1660.8017-origin[1]];
  const eastCentre:Point=[-360.5977-origin[0],1617.7065-origin[1]];
  g.extrude({points:ring},-.348,.386,kit.stone);
  g.extrude({points:ring,holes:superBrandApertures(origin)},36.62,.643,kit.metal);
  // The mall footprint is also a complete mosaic of six map parts.
  // Use their shared corner coordinates only once at each exposed joint.
  superPortal(g,ring,font,kit);
  portalWings(g,ring,kit);
  lujiazuiWest(g,ring,kit);
  service(g,ring,font,kit);
  superRiver(g,ring,c,font,kit);
  superRoof(g,c,eastCentre,ring,low,north,east,outline(165166872),kit);
  return group();
}

function portalWings(g:CityGeometry,ring:Plan,kit:BrandKit) {
  const {bronze,cream,metal,redStone,display,steel,dark,grey,warm}=kit;
  for(const i of [0,3]){
    const a=ring[i],b=ring[i+1],w=length(a,b),s=i===0?-1:1;
    const face=front(b,a);
    const F:Face=(u,y,d=0)=>face(s*(u-w/2),y,d);
    const stone=(x:number,y:number,width:number,height:number,d:number,m:THREE.Material)=>
      panel(g,face,[width,height,.248],[s*(x-w/2),y,d-.124],m);
    const shop=(lo:number,hi:number,y:number,h:number,n:number,opaque:boolean)=>{
      const edge=s*(lo-w/2),end=s*(hi-w/2);
      showrooms(g,face,Math.min(edge,end),Math.max(edge,end),y,y+h,kit,n,opaque,.258);
    };
    wall(g,[planPoint(face,w/2,-.085),planPoint(face,-w/2,-.085)],.031,43.399,cream,undefined,false);
    stripes(g,face,-w/2,w/2,7.472,43.24,kit);
    crownCourse(g,face,-w/2,w/2,43.184,kit);
    stone(5,22.779,3.384,40.351,.055,dark);
    for(let j=0;j<23;j++){
      stone(5,4.43+j*1.721,3.51,.736,.169,cream);
    }
    screen(g,face,s*(18.101-w*.5),27.74,19.417,27.816,.496,bronze,display,1);
    const high=38.552,low=13.42;
    stone(35.271,(high+low)/2,14.172,high-low,.185,redStone);
    for(let j=0;j<2;j++){
      for(const y of [14.27,23.785,28.746,33.921]){
        shop(28.784+j*6.948,34.637+j*6.948,y,y<18?4.471:3.007,3,true);
      }
    }
    for(let j=0;j<3;j++){
      stone(28.273+6.976*j,24.3,.769,27.543,.488,bronze);
      stone(28.273+6.976*j,24.3,.117,27.545,.524,metal);
    }
    shop(1.001,w-1.137,.069,7.574,Math.floor(w/1.89),false);
    shop(7.341,w-6.36,8.127,4.991,Math.floor((w-13.7)/1.898),true);
    stone(w*.5,7.798,w,.703,.431,bronze);
    for(let x=2.146;x<w-.481;x+=6.473){
      stone(x,3.921,.716,7.833,.677,bronze);
      stone(x,4.849,.127,5.61,.694,warm);
    }
    if(i===0){
      const u=(w+55.4)*.5;
      const centre=s*(u-w/2);
      stone(u,28.35,w-55.4,43.152,.398,dark);
      screen(g,face,centre,31.056,w-55.66,37.579,.695,steel,display,2);
      for(let j=0;j<9;j++){
        stone(u,13.68+1.728*j,7.72,.904,.763,dark);
        stone(u,13.24+1.728*j,7.76,.099,.847,metal);
      }
      shop(56.826,w-1.374,.026,10.88,16,true);
      const side:Face=(x,y,d=0)=>face(centre+x,y,d+.418);
      entrance(g,side,.109,9.938,3,4.356,2.635,kit,steel);
    }else{
      stone(48.741,32.158,7.818,18.287,.153,cream);
      wall(g,[planPoint(F,52.59,.288),planPoint(F,44.936,.288)],22.951,41.314,grey,undefined,false);
      for(let j=0;j<=8;j++)stone(48.748,22.956+j*2.29,7.794,.321,.376,metal);
    }
    apron(g,face,kit.paving,-w/2,w/2,-.468,i===0?5.01:6.467,.057,9.471);
  }
}

// The landward wing follows Lujiazui West Road. From the ring the blue
// upper ribbon has a curved head and the lower red stone stays visible.
function lujiazuiWest(g:CityGeometry,ring:Plan,kit:BrandKit) {
  const {redStone,cream,gold,steel,grey,warm,dark,bronze,metal}=kit;
  const a=ring[4],b=ring[5],face=front(b,a),w=length(a,b);
  wall(g,[planPoint(face,w/2,-.087),planPoint(face,-w/2,-.087)],.033,37.295,cream,undefined,false);
  stripes(g,face,-w/2,w/2,10.66,37.274,kit);
  showrooms(g,face,-w/2,w/2,.063,9.624,kit,46,false,.144);
  for(let j=0;j<=14;j++){
    const u=(j/14-.5)*w;
    panel(g,face,[.82,10.19,.674],[u,5.087,.424],bronze);
    panel(g,face,[.168,8.233,.106],[u,5.029,.759],warm);
  }
  foldedScreen(g,face,w-1.145,9.695,14.59,.273,.106,dark,metal);
  for(let j=0;j<7;j++){
    const u=w*((j+.5)/7-.5);
    if(j===2||j===5)continue;
    showrooms(g,face,u-5.211,u+5.211,15.697,18.65,kit,5,true);
  }
  const main:Face=(u,y,d=0)=>face(u-11.768,y,d+.264);
  entrance(g,main,.082,13.2,4,4.892,3.23,kit,bronze);
  for(let i=0;i<3;i++){
    const u=w*(i/3-.388);
    panel(g,face,[8.96,8.97,.428],[u,25.649,.412],bronze);
    panel(g,face,[8.146,8.276,.114],[u,25.649,.684],gold);
    superBadge(g,face,u,25.649,.884,5.188,metal);
  }
  const profile:Plan=[],high:number[]=[];
  const n=48;
  for(let j=0;j<=n;j++){
    const t=j/n,u=(.5-t)*w;
    const d=.578+Math.sin(t*2.19)*.954,top=eave-.41+2.319*Math.sin(Math.PI*(t-.268));
    profile.push(planPoint(face,u,d));high.push(top);
    panel(g,face,[.086,top-34.193,.153],[u,(top+34.193)/2,d+.063],steel);
    if(j){
      const [x,z]=profile[j-1],r=profile[j];
      g.beam([x,high[j-1],z],[r[0],top,r[1]],.241,steel);
    }
  }
  wall(g,profile,34.214,high,grey,undefined,false);
  wall(g,profile.slice().reverse(),37.164,high.slice().reverse(),grey,undefined,false);
  panel(g,face,[w,.392,1.924],[0,34.091,.688],steel);
  apron(g,face,kit.paving,-w/2,w/2,-.241,7.82,.043);
  for(let j=5;j<10;j++){
    const p=ring[j],q=ring[j+1],size=length(p,q);
    const f=front(q,p);
    wall(g,[q,p],.037,37.283,redStone,undefined,false);
    for(const y of [9.696,14.777,19.903,25.014,30.095,35.196]){
      panel(g,f,[size,.641,.427],[0,y,.198],cream);
      if(size>7)showrooms(g,f,1.078-size/2,size/2-1.078,y-3.511,y-.438,kit,Math.round(size/2.47),true);
    }
  }
}

// Long service elevation on Mingshang Road with individual roller doors,
// stone stair towers and the short, angled gold-medallion corner.
function service(g:CityGeometry,ring:Plan,font:Font,kit:BrandKit) {
  const {bronze,metal,steel,dark,cream,warm,lamps,gold,redStone}=kit;
  const a=ring[22],b=ring[23],f=front(b,a),w=length(a,b);
  wall(g,[planPoint(f,w/2,-.213),planPoint(f,-w/2,-.213)],.038,37.336,cream,undefined,false);
  stripes(g,f,-w/2,w/2,7.786,37.128,kit,-.169);
  const stations=17;
  for(let j=0;j<stations;j++){
    const u=w*((j+.5)/stations-.5),step=w/stations;
    panel(g,f,[.536,36.856,.698],[u-.5*step,18.71,.108],cream);
    if([2,9,15].includes(j)){
      panel(g,f,[step-.32,37.09,.742],[u,18.829,.198],redStone);
      for(let k=0;k<12;k++)panel(g,f,[6.839,.357,.117],[u,19.461+1.26*k,.608],dark);
      panel(g,f,[2.906,3.171,.149],[u,1.636,.649],steel);
      panel(g,f,[3.075,.069,.157],[u,3.229,.76],warm);
      continue;
    }
    if(j>=3&&j<=7){
      panel(g,f,[step-.864,6.309,.176],[u,3.254,-.052],dark);
      for(let k=0;k<20;k++)panel(g,f,[step-1.372,.267,.142],[u,.259+k*.301,.068],steel);
      panel(g,f,[step-.64,.276,1.214],[u,6.453,.351],cream);
      panel(g,f,[step-2.387,.059,.14],[u,6.301,.814],warm);
    }else{
      showrooms(g,f,u-.451*step,u+.451*step,.074,7.652,kit,5,false);
    }
    for(let k=0;k<5;k++){
      if(j>=3&&j<=7&&k<3)continue;
      const y=10.683+k*5.178;
      showrooms(g,f,u-.423*step,u+.423*step,y,y+2.791,kit,4,true);
    }
  }
  for(const h of [7.641,35.731,37.182])panel(g,f,[w,.388,.538],[0,h,.182],bronze);
  apron(g,f,kit.paving,-w/2,w/2,-.946,2.543,.053);
  const c=ring[0],side=front(c,b),span=length(b,c);
  wall(g,[c,b],.033,37.311,redStone,undefined,false);
  showrooms(g,side,-span/2,span/2,.117,12.66,kit,22,false,.066);
  entrance(g,side,.149,13.072,4,4.706,4.135,kit,metal);
  for(let i=0;i<=7;i++){
    const u=span*(i/7-.5);
    panel(g,side,[.771,12.848,.823],[u,6.422,.279],bronze);
    panel(g,side,[.175,12.481,.117],[u,6.365,.703],warm);
  }
  for(const h of [7.454,12.437,14.011,15.651,32.821,34.534,36.254]){
    panel(g,side,[span,.52,.496],[0,h,.168],cream);
  }
  const t=span*.344;
  for(const u of [-t,t])foldedScreen(g,(x,y,d=0)=>side(x+u,y,d),9.154,16.133,32.283,.427,.171,bronze,gold);
  for(const [radius,depth,out,m] of [[7.799,.518,.371,bronze],[7.58,.437,.588,gold],[6.867,.378,.76,metal]] as const) {
    const geo=new THREE.CylinderGeometry(radius,radius,depth,72).rotateX(Math.PI/2);
    onFace(g,side,geo.translate(0,25.863,out),m);
  }
  superBadge(g,side,0,25.863,1.196,8.027,kit.brass);
  lettering(g,side,font,names.superBrand,[0,16.73,1.542],13.848,2.134,lamps);
  wordmark(g,side,font,names.superBrandEn,[0,14.376,1.139],16.489,1.135,lamps,{depth:.16});
  apron(g,side,kit.paving,-span/2,span/2,-.641,4.21,.1);
}
