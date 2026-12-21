import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { belt, block, front, lettering, localFace, panel, planPoint, roundedPlan, sides, wall,
  type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import { retailFinishes } from './space-shanghai-ifc-mall';
import { pavedLot } from './space-shanghai-plaza';
import { plantMaterial, tree } from './space-shanghai-planting';
import { entrance, guardRail } from './space-shanghai-retail';
import { airHandler } from './space-shanghai-roofs';
import { member } from './space-shanghai-walkway';
import labels from './space-shanghai-inscriptions.json';

const heading = -27.45 * Math.PI / 180;
const frame = localFace(0,0,heading);
const end = (side: number) => localFace(...planPoint(frame,19.18*side,-.234),heading-side*Math.PI/2);
const broad = (side: number) => localFace(0,0,heading+(side>0 ? 0:Math.PI));
const low = 15.83, shoulder = 93.7, head = 107.72;
const map = (points: Plan) => points.map(([u,v]) => planPoint(frame,u,v));

function materials(finish: ReturnType<typeof block>['finish']) {
  return {
    ...retailFinishes(finish),
    rose: exteriorFinish(finish('rose granite',0xad8a7b,.089,.494,.071),'porphyry'),
    granite: exteriorFinish(finish('brown granite',0x795647,.114,.427,.054),'porphyry'),
    shadow: finish('reveal flashings',0x493832,.234,.366,.037),
    band: finish('honey courses',0xd4ab86,.083,.523,.163),
    pane: curtain(finish('silver vision',0x678091,.56,.178,.001),'customs'),
    rib: finish('crown ribs',0xc0b5a5,.447,.361,.301),
    cove: finish('crown lighting',0xffca6a,.128,.327,1.382),
    beacon: finish('roof letters',0xff431f,.179,.231,2.342),
    leaves: plantMaterial(finish('side gardens',0xffffff,0,.81,.02)),
    hedge: finish('garden hedges',0x47562b,.031,.855,.038),
  };
}
type Kit = ReturnType<typeof materials>;

// A pair of circular segments bows away from the flat returns. Divide the
// curve by arc length, preserving the width through the narrower attic.
function elevation(side: number) {
  const f=broad(side);
  const a=14.854, depth=side>0 ? 8.84:9.411, sag=(side>0 ? 14.31:14.575)-depth;
  const r=(a*a+sag*sag)/(2*sag);
  const w=2*r*Math.asin(a/r), step=w/14;
  const arc:Face=(u,y,d=0)=>f((r+d)*Math.sin(u/r),y,depth+sag-r+(r+d)*Math.cos(u/r));
  const line=(n:number,dist=0) => Array.from({length:n+1},(_,i)=>planPoint(arc,(n*.5-i)*step,dist));
  return {arc,step,line};
}

function ribbonWindows(g: CityGeometry, side: number, kit: Kit) {
  const {arc,step,line}=elevation(side);
  const {rose,band,shadow,pane,granite,cove,steel,glass}=kit;
  const main=line(14);
  const cover=(lo:number,hi:number,m:THREE.Material,n=14,d=0)=>{
    wall(g,line(n,d),lo,hi,m,undefined,false,side===1?0:72);
  };
  cover(.09,8.61,glass,14,-.21);
  cover(8.6,low+.36,granite);
  cover(13.08,13.58,band,14,.035);
  cover(low+.34,shoulder-.45,pane);
  cover(shoulder-.46,head-.42,pane,8);
  cover(shoulder-.62,shoulder-.34,band,14,.08);
  cover(head-.48,head,rose,8,.043);
  for(let k=0;k<=14;k++){
    const u=(k-7)*step;
    const height=Math.abs(k-7)<=4 ? head-.096 : shoulder-.16;
    const cap=k===0||k===14;
    panel(g,arc,[cap?.923:.704,height-low+.239,.357],[u,(height+low-.24)/2,.107],rose);
    panel(g,arc,[.846,height-low-.51,.117],[u,(height+low+.11)/2,.041],shadow);
    if(k===14)break;
    const x=u+step*.5;
    if(k>=3&&k<=10){
      panel(g,arc,[1.46,1.185,.298],[x,11.927,.112],shadow);
      panel(g,arc,[1.272,1.012,.122],[x,11.938,.223],pane);
    }
    if (k>=3&&k<=10 && side===1) continue;
    panel(g,arc,[.243,8.55,.48],[u,4.314,-.015],rose);
    panel(g,arc,[step+.016,.22,.183],[x,4.81,-.097],steel);
  }
  // The slim stone mullions continue past the deep beam at the last
  // occupied floor. Eight narrow lights sit below the overhanging cornice.
  for (const y of [89.14,92.94,96.75,100.56,104.37]) {
    const n=y>shoulder?8:14;
    cover(y-.723,Math.min(y+.63,head),rose,n,.194);
    cover(y-.711,y-.514,band,n,.236);
  }
  cover(105.82,head,rose,8,.199);
  for (const offset of [-1,1]){
    const u=offset*4*step;
    const [x,z]=planPoint(arc,u,.224);
    const [a,b]=planPoint(arc,offset*7*step);
    const corner=planPoint(broad(side),offset*19.18,side>0?8.84:9.411);
    const join=offset>0?[corner,[a,b]]:[[a,b],corner];
    wall(g,join as Plan,.12,shoulder,rose,undefined,false);
    const branch=planPoint(broad(side),offset*8.984,side>0?8.84:9.411);
    const upper=offset>0?[branch,[x,z]]:[[x,z],branch];
    wall(g,upper as Plan,shoulder-.22,head,rose,undefined,false);
    const trim=side>0?8.824:9.419;
    panel(g,broad(side),[.29,shoulder-.066,.314],[offset*19.078,shoulder*.5,trim-.059],rose);
    panel(g,broad(side),[.316,head-shoulder,.292],[offset*8.939,(head+shoulder)/2,trim-.05],rose);
    panel(g,arc,[.209,shoulder-low,.171],[offset*6.789*step,(low+shoulder)/2,.347],band);
  }
  if(side>0) {
    entrance(g,arc,.303,10.751,4,5.344,5.211,kit,granite);
    for(const v of [-7.622,7.622]){
      panel(g,arc,[.747,9,.817],[v,4.57,.053],rose);
      panel(g,arc,[.42,.84,.36],[v,3.68,.52],cove);
    }
  }
  for(let j=1;j<main.length;j++){
    const face=front(main[j-1],main[j]);
    panel(g,face,[step,.341,.426],[0,8.46,.067],band);
    if(j===1||j===14)panel(g,face,[.233,.236,.626],[0,low,.417],cove);
  }
}

// Each narrow end has two pairs of small windows. Set the glass behind
// the masonry. A row of surface-mounted black tiles loses the side reveals.
function returns(g: CityGeometry, side: number, kit: Kit, font: Font) {
  const f=end(side), w=18.251;
  const {rose,band,granite,shadow,pane,cove,beacon,steel}=kit;
  const places=[-5.263,-3.114,3.114,5.263],open=1.46;
  wall(g,[planPoint(f,w*.5,-.31),planPoint(f,-w*.5,-.31)],low-.21,shoulder,pane,undefined,false,side===1?83:136);
  let begin=-w/2;
  for(const x of [...places,w/2+open/2]){
    const edge=x-open/2;
    panel(g,f,[edge-begin,shoulder-low+.23,.42],[(begin+edge)/2,(shoulder+low-.23)/2,-.15],rose);
    begin=x+open/2;
  }
  for(let j=0;j<20;j++){
    const y=low+j*3.813;
    for(const x of places){
      panel(g,f,[open+.041,1.659,.402],[x,y+.78,-.172],rose);
      panel(g,f,[open,.098,.281],[x,y+1.584,-.151],shadow);
      panel(g,f,[open,.098,.153],[x,y+3.014,-.251],shadow);
    }
    if(j%2===1)panel(g,f,[w+.02,.233,.126],[0,y+.8,.041],band);
  }
  panel(g,f,[w,1.86,.466],[0,shoulder-.899,-.161],rose);
  panel(g,f,[w+.52,.38,.984],[0,shoulder-.181,-.178],granite);
  panel(g,f,[w+.37,.11,.454],[0,shoulder-.386,.116],cove);
  const upper=localFace(...planPoint(f,0,-10.208),heading-side*Math.PI/2);
  panel(g,upper,[w+.182,head-shoulder,.817],[0,(head+shoulder)/2,-.357],granite);
  wall(g,[planPoint(upper,5.764,.124),planPoint(upper,-5.764,.124)],shoulder+.211,head-.54,pane,undefined,false);
  for(let i=-4;i<=4;i++)panel(g,upper,[.119,13.34,.227],[1.421*i,100.55,.182],steel);
  // Free-standing cut-out letters, spaced off the dark glass of the setback.
  for(let j=-4;j<=4;j++){
    const u=j*2;
    panel(g,f,[.102,5.266,.103],[u,shoulder+2.53,-.89],shadow);
    g.beam(f(u,shoulder+4.7,-.91),f(u,shoulder+.018,-3.388),.09,shadow);
  }
  for(const y of [1.02,4.44])panel(g,f,[16.39,.107,.119],[0,shoulder+y,-.815],shadow);
  for(const u of [-7,-5,-3,-1,1,3,5,7])panel(g,f,[.174,.2,.143],[u,shoulder+.08,-.63],cove);
  lettering(g,f,font,labels.customs,[0,shoulder+2.79,-.653],16.58,3.615,beacon,.253);
}

function umbrella(g: CityGeometry, kit: Kit) {
  const {rib,shadow,cove,beacon,granite,steel,pane}=kit;
  const round=(r:number,y:number,t:number,m:THREE.Material,b=r)=>{
    g.add(new THREE.CylinderGeometry(r,b,t-y,80),m,[.028,(y+t)/2,-.064]);
  };
  // A broad projecting eave with an open annulus. The slab ends at the
  // drum. Daylight and the neighbouring towers show between the ribs.
  const ring=(r:number,y:number,w:number,h:number,m:THREE.Material)=>{
    const a=new THREE.TorusGeometry(r,w/2,6,96).rotateX(-Math.PI/2).scale(1,h/w,1);
    g.add(a,m,[.028,y,-.064]);
  };
  const radial=(i:number,n:number)=>localFace(.028,-.064,heading+2*Math.PI*i/n);
  round(11.147,107.633,108.37,granite);
  round(11.176,108.222,108.467,cove);
  const drum=roundedPlan(localFace(.028,-.064,heading),10.798,10.798,2,80);
  wall(g,drum,108.37,115.992,pane);
  for(let k=0;k<40;k++){
    const ray=radial(k,40);
    panel(g,ray,[.784,7.381,.527],[0,112.053,10.786],k%2?granite:rib);
    panel(g,ray,[.178,6.911,.094],[0,111.943,11.09],cove);
  }
  round(11.16,115.492,116.274,shadow);
  ring(11.073,115.429,.21,.21,steel);
  ring(11.063,116.257,.39,.39,cove);
  ring(16.67,120.92,.506,.762,rib);
  ring(16.72,120.642,.23,.175,cove);
  ring(11.06,117.472,.277,.273,steel);
  for(let i=0;i<36;i++){
    const ray=radial(i,36);
    const profile=[[10.623,115.73],[11.342,117.65],[12.583,119.144],[14.082,120.191],[16.694,120.973]];
    for(let k=1;k<profile.length;k++){
      const [a,y]=profile[k-1],[b,h]=profile[k];
      member(g,rib,ray(0,y,a),ray(0,h,b),.276,.409);
      member(g,cove,ray(0,y-.168,a+.102),ray(0,h-.168,b+.102),.116,.106);
    }
  }
  round(10.13,116.26,119.92,granite,10.636);
  round(10.224,119.892,120.213,steel);
  const centre:Point=[.028,-.064];
  const dome=(r:number)=>roundedPlan(localFace(...centre,heading),r,r,2,64);
  const profile=[[10.123,120.211],[8.741,121.429],[6.768,122.543],[4.338,123.322],[1.538,123.724]];
  for(let j=1;j<profile.length;j++){
    const [a,y]=profile[j-1],[b,h]=profile[j];
    wall(g,dome(a),y,h,rib,dome(b));
    ring(a,y,.131,.077,cove);
    for(let k=0;k<24;k++){
      const f=radial(k,24);
      member(g,steel,f(0,y+.026,a),f(0,h+.026,b),.127,.142);
    }
  }
  round(1.607,123.664,124.136,shadow);
  for(const [r,b,y,h] of [[.403,.839,124.12,125.67],[.263,.317,125.63,130.749],
    [.117,.212,130.73,134.336],[.062,.098,134.32,137.186]]){
    g.add(new THREE.CylinderGeometry(r,b,h-y,12),steel,[centre[0],(h+y)/2,centre[1]]);
  }
  for (const [y,r] of [[125.52,2.22],[129.272,1.376],[133.783,.655]]){
    for(const k of [0,1]){
      const ray=radial(k,4);
      member(g,steel,ray(-r,y),ray(r,y),.112,.137);
      for(const sign of [-1,1])g.beam(ray(sign*r,y),ray(0,y-.761),.038,steel);
    }
  }
  g.add(new THREE.SphereGeometry(.126,12,8),beacon,[.028,137.174,-.064]);
}

function wing(g: CityGeometry, p: Plan, right: boolean, kit: Kit) {
  const {rose,granite,shadow,pane,band,glass,steel,clear,grey,cove}=kit;
  g.extrude({points:p},.087,.517,granite);
  g.extrude({points:p},low-.661,.288,granite);
  g.extrude({points:p},low-.421,.197,shadow);
  sides(p,(a,b,i,w)=>{
    if(i===(right?10:2))return;
    const face=front(a,b);
    const strip=(y:number,h:number,d:number,m:THREE.Material)=>panel(g,face,[w+.031,h,.252],[0,y,d],m);
    strip(15.533,.574,.084,granite);
    strip(15.05,.571,.017,rose);
    strip(14.78,.15,.183,band);
    const sweep=right?i>=6:i>=3&&i<=6;
    const row=right?i===4:i===8;
    if(sweep){
      wall(g,[a,b],.548,7.01,glass,undefined,false);
      strip(4.27,.721,.062,granite);
      strip(7.405,.868,.154,rose);
      strip(8.036,.391,.23,band);
      wall(g,[a,b],8.2,14.891,pane,undefined,false,i*4.67);
      const bays=Math.max(1,Math.round(w/2.453));
      for(let j=0;j<bays;j++){
        const u=w*((j+.5)/bays-.5);
        panel(g,face,[.93,6.79,.347],[u,11.438,.154],rose);
        if(j%2===0)panel(g,face,[.552,7.21,.772],[u,3.901,.143],rose);
        panel(g,face,[.103,6.419,.129],[u-w/bays*.39,3.78,.07],steel);
      }
      strip(11.455,1.067,.165,rose);
      strip(11.33,.147,.277,band);
      strip(8.743,.972,.174,rose);
      strip(14.086,1.308,.16,rose);
      strip(7.174,.13,.22,cove);
    }else if(row){
      // Pairs of vertical slots on the two long street elevations.
      wall(g,[a,b],.49,14.787,pane,undefined,false);
      strip(2.442,3.897,.146,granite);
      strip(13.735,2.198,.138,rose);
      strip(7.556,.473,.144,band);
      const n=right?5:7;
      for(let j=0;j<n;j++){
        const x=w*((j+.5)/n-.5);
        panel(g,face,[w/n-3.83,8.91,.46],[x,8.481,.231],granite);
        panel(g,face,[.7,8.87,.38],[x-w/(2*n),8.453,.162],rose);
      }
      guardRail(g,face,w-.25,15.572,clear,shadow,-.614,.913);
    }else{
      wall(g,[a,b],.522,14.859,granite,undefined,false);
      for (const y of [4.418,7.828,11.611])strip(y,.283,-.08,band);
      if (w>12) {
        for(const u of [-3.4,0,3.4])wall(g,[planPoint(face,u+1.2,.076),planPoint(face,u-1.2,.076)],5.06,14.324,grey,undefined,false);
      }
    }
  });
  for(const d of [-6.4,2.31,11.02])airHandler(g,frame,right?30.1:-32,15.57,d,5.45,1.556,2.496,steel,shadow);
}

function forecourt(g: CityGeometry, kit: Kit, gate: Plan) {
  const {granite,steel,shadow,paving,glass,rose,hedge,dark,leaves,warm}=kit;
  pavedLot(g,map([[-45,-27],[34,-24],[43,-15],[43,35],[13.71,38],[-43.621,38.783]]),paving,.085,frame,11.37);
  g.extrude({points:gate},0,.454,granite);
  wall(g,gate.slice().reverse(),.45,4.26,glass);
  belt(g,gate,2.99,.473,.31,rose);
  g.extrude({points:gate},4.06,.514,granite);
  sides(gate,(a,b,_,w)=>{
    const face=front(a,b);
    for(let i=0;i<w/3.41;i++)panel(g,face,[.314,3.778,.362],[w/2-i*3.41,2.297,.13],steel);
    panel(g,face,[w,.103,.15],[0,4.071,.213],warm);
  });
  for(let i=0;i<3;i++){
    panel(g,frame,[16.78-i*.62,.093,9.701-i*.88],[0,.121+i*.081,16.867],granite);
  }
  for(const sign of [-1,1]){
    for(let i=0;i<4;i++){
      const x=sign*(13.6+6.87*i);
      panel(g,frame,[5.79,.331,2.043],[x,.191,36.53],granite);
      panel(g,frame,[5.6,.496,1.88],[x,.56,36.53],hedge);
      tree(g,frame(x,.643,36.53),4.76+.754*Math.cos(i+sign),1.967,dark,leaves);
      panel(g,frame,[.24,1.16,.26],[x+2.913,.63,37.756],shadow);
      g.add(new THREE.SphereGeometry(.189,10,6),warm,frame(x+2.913,1.296,37.756));
    }
    // Keep the approach open between the two stone gateposts.
    for(let i=0;i<=8;i++){
      const x=sign*(6.7+i*3.89);
      panel(g,frame,[.462,1.307,.512],[x,.707,38.024],granite);
      if(i===8)continue;
      for(const y of [.49,1.28])panel(g,frame,[3.86,.078,.071],[x+sign*1.947,y,38.024],shadow);
      for(let j=0;j<11;j++)panel(g,frame,[.048,1.115,.047],[x+sign*(.29+j*.324),.873,38.024],shadow);
    }
    panel(g,frame,[.692,1.597,.766],[sign*6.72,.856,38.024],rose);
    g.add(new THREE.SphereGeometry(.299,14,8),warm,frame(sign*6.72,1.918,38.024));
  }
}

export function pudongCustoms(lots: Lot, material: MaterialFactory, font: Font) {
  const {g,outline,group,finish}=block('Pudong Customs',[-458.55,1500.55],lots,material);
  const kit=materials(finish);
  const lip=(count:number,offset:number)=>{
    const first=elevation(-1).line(count,offset), last=elevation(1).line(count,offset);
    const x=count===14?19.22:9.013;
    return [planPoint(frame,-x,-9.382),...first,planPoint(frame,x,-9.382),planPoint(frame,x,8.879),
      ...last,planPoint(frame,-x,8.879)];
  };
  g.extrude({points:lip(14,.11)},shoulder-.24,.288,kit.shadow);
  g.extrude({points:lip(8,.46)},head-.317,.627,kit.granite);
  belt(g,lip(8,.447),head+.219,.161,.286,kit.cove);
  for(const sign of [-1,1]){
    returns(g,sign,kit,font);
    ribbonWindows(g,sign,kit);
  }
  wing(g,outline(520990206),true,kit);
  wing(g,outline(520990207),false,kit);
  forecourt(g,kit,outline(965081037));
  umbrella(g,kit);
  return group();
}
