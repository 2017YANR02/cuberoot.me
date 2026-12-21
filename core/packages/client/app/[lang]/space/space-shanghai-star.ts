import * as THREE from 'three';
import { belt,corners,lettering,onFace,panel,planPoint,ribbon,roundedPlan,wall,wordmark,
  type Face,type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { CivicWorks } from './space-shanghai-civic';
import { pavilion } from './space-shanghai-pier-lounge';
import { lift,member,railing,spanDeck } from './space-shanghai-walkway';
import { architecturalGlass } from './space-shanghai-glass';
import names from './space-shanghai-inscriptions.json';

// Shanghai Star alongside the northern berth. Stations run forward from
// the transom. Elevations are above still water rather than the city datum.
// Sea-trial particulars, 2024: 49.90 x 14 m, 15 m maximum air draught.
const aft=-12.85;
const sea=.15;
const f:Face=(s,h,d=0)=>pavilion(aft+s,sea+h,d-51.336);
const deck=(s:number):Face=>(u,h,d)=>f(u+s,h,d);
const coord=(s:number,d:number):Point=>planPoint(f,s,d);
const rails=[-1,1];

function bulwarks({g,surface,finish}:CivicWorks) {
  const shell=finish('hull paint',0xcddeee,.227,.392,.121);
  const flood=finish('hull lamps',0x43cbff,.054,.138,3.174);
  const beltLight=finish('waterline wash',0x789ec1,.126,.334,.218);
  const iron=surface('black-rubber'),steel=surface('satin-stainless'),teak=surface('warm-ash');
  // A fine rake above a submerged stem. Corresponding stations form both
  // sides of the flared bow and the rounded transom corners.
  const stations=[
    [0,4.97],[.172,5.821],[.879,6.531],[1.726,6.864],[2.347,6.948],[5.41,7],[14,7],[25,7],[34.62,7],
    [37.384,6.969],[39.428,6.76],[41.435,6.402],[43.472,5.812],[45.445,4.981],
    [47.148,3.949],[48.489,2.761],[49.315,1.581],[49.766,.728],[49.9,.117],
  ];
  const lines=(height:number,beam:number,bow:number,stern:number)=>{
    const edge=(side:number)=>stations.map(([s,d])=>{
      const t=THREE.MathUtils.smoothstep(s,34,49.9);
      const y=height+Math.max(0,height-.65)*1.497*t;
      return f(s+stern*(1-THREE.MathUtils.smoothstep(s,0,5))-t*bow,y,side*beam*d);
    });
    const ring=edge(-1).concat(edge(1).reverse());
    ring.push(ring[0]);
    return ring;
  };
  const keel=lines(-1.597,.794,5.724,2.813);
  const water=lines(.191,.928,4.521,.892);
  const tops=lines(.419,.948,4.027,.612);
  const belt=lines(1.301,.982,2.717,.157);
  const rail=lines(1.937,1,0,0);
  for (const [bottom,top,mat] of [[keel,water,iron],[water,tops,shell],[tops,belt,shell],[belt,rail,shell]]as const) {
    ribbon(g,bottom,top,mat);
  }
  ribbon(g,rail,rail.map(p=>lift(p,.124)),shell);
  for(const side of rails) {
    const profile=stations.slice(4,10);
    const last=profile.length-1;
    const strip=(h:number,w:number)=>profile.map(([s,d],i)=>f(s-(i===last?.817:0),h,side*(d*w+.024)));
    for(const [h,w,m]of [[1.101,.994,iron],[.552,.971,beltLight]] as const){
      const q=strip(h,w);
      for(let i=1;i<q.length;i++)member(g,m,q[i-1],q[i],.113,.185);
    }
    for(let k=0;k<=9;k++){
      const x=4.626+k*3.491;
      panel(g,f,[.198,.143,.11],[x,.621,side*6.794],iron);
      g.add(new THREE.SphereGeometry(.092,7,4),steel,f(x,.606,side*6.819));
      if(k<=3)panel(g,f,[.23,.107,.104],[x,.396,side*6.69],flood);
    }
    for(let k=0;k<3;k++){
      const s=40.136+2.031*k;
      const port=(a:number,h:number)=>{
        const x=s+a+.713*(h-3);
        const i=stations.findIndex(([station])=>station>x);
        const [x0,z0]=stations[i-1], [x1,z1]=stations[i];
        return f(x,h,side*(.114+z0+(z1-z0)*(x-x0)/(x1-x0)));
      };
      const outer=[port(-.831,2.945),port(.831,2.945),port(.831,3.431),port(-.831,3.431)];
      ribbon(g,[outer[0],outer[1]],[outer[3],outer[2]],iron);
      ribbon(g,[outer[1],outer[0]],[outer[2],outer[3]],iron);
      for(let i=0;i<4;i++)member(g,steel,outer[i],outer[(i+1)%4],.052);
    }
    // The forward bulwark rises from the low side window to the sheer.
    const cheek=stations.slice(8).map(([s,d])=>f(s,4.768+.37*THREE.MathUtils.smoothstep(s,41,49.9),side*d));
    const under=stations.slice(8).map(([s,d])=>f(s,1.936+1.956*THREE.MathUtils.smoothstep(s,34,49.9),side*d));
    ribbon(g,under,cheek,shell);
    ribbon(g,cheek,under,shell);
    for(let i=1;i<cheek.length;i++)member(g,shell,cheek[i-1],cheek[i],.137,.111);
    const q=cheek.slice(2,10).map(p=>lift(p,.052));
    railing(g,steel,q,.694,1.337);
  }
  const upper=stations.slice(8,18).map(([s,d])=>coord(s,d));
  g.extrude({points:upper.concat(stations.slice(8,18).reverse().map(([s,d])=>coord(s,-d)))},4.698,.163,teak);
  const stern=stations.slice(0,9);
  g.extrude({points:stern.map(([s,d])=>coord(s,d)).concat(stern.reverse().map(([s,d])=>coord(s,-d)))},1.958,.123,teak);
  for(const s of [44.2,45.711])for(const hand of rails){
    const base=f(s,4.89,hand*2.791);
    g.add(new THREE.CylinderGeometry(.136,.155,.293,8),steel,lift(base,.144));
    g.add(new THREE.CylinderGeometry(.227,.237,.078,10),steel,lift(base,.311));
  }
  return shell;
}

// Openings fitted to the launch profile. The two decks share the same
// continuous window, including the upward swept cut at either end.
function fairing(site:CivicWorks,side:number,white:THREE.Material,blue:THREE.Material) {
  const {g,surface,font}=site;
  const edge=surface('satin-stainless');
  const fascia=(outline:THREE.Shape,depth:number,lit:boolean)=>{
    const geo=new THREE.ExtrudeGeometry(outline,{depth:.232,bevelEnabled:false,curveSegments:7});
    geo.translate(0,0,side*depth-.116);
    onFace(g,f,geo,white);
    if(!lit)return;
    for(const hole of outline.holes){
      const trim=hole.getPoints(6).map(p=>f(p.x,p.y,side*(depth+.106)));
      for(let i=1;i<trim.length;i++)member(g,blue,trim[i-1],trim[i],.055);
    }
  };
  const bottom=new THREE.Shape();
  bottom.moveTo(.52,1.795);bottom.lineTo(36.657,1.795);
  bottom.lineTo(42.168,4.538);
  bottom.bezierCurveTo(41.929,5.187,40.063,8.189,35.311,8.189);
  bottom.lineTo(6.233,8.189);bottom.lineTo(5.41,7.544);bottom.lineTo(13.812,7.397);
  bottom.lineTo(16.286,6.477);bottom.lineTo(12.763,4.967);
  bottom.lineTo(2.65,4.967);bottom.lineTo(.52,1.795);
  const main=new THREE.Path();
  main.moveTo(23.633,1.963);main.lineTo(35.521,1.963);main.lineTo(37.862,3.623);
  main.quadraticCurveTo(39.721,4.49,41.193,4.522);
  main.bezierCurveTo(38.654,7.141,37.46,7.429,34.452,7.429);
  main.lineTo(22.07,7.429);main.bezierCurveTo(19.391,7.429,18.104,6.642,16.483,4.974);
  main.bezierCurveTo(19.194,4.981,20.862,4.729,23.633,1.963);
  const aftOpening=new THREE.Path();
  aftOpening.moveTo(15.788,2.151);aftOpening.lineTo(20.944,2.151);
  aftOpening.quadraticCurveTo(19.115,4.615,17.706,4.619);
  aftOpening.lineTo(12.872,4.619);aftOpening.lineTo(15.788,2.151);
  const rear=new THREE.Path();
  rear.moveTo(2.26,2.119);rear.lineTo(12.796,2.119);
  rear.quadraticCurveTo(11.112,4.378,9.417,4.395);
  rear.lineTo(3.646,4.395);rear.lineTo(2.26,2.119);
  bottom.holes=[main,aftOpening,rear];
  fascia(bottom,6.877,true);
  const crown=new THREE.Shape();
  crown.moveTo(11.068,8.064);crown.lineTo(15.662,8.064);
  crown.bezierCurveTo(19.387,9.17,18.748,10.859,23.429,10.898);
  crown.lineTo(9.781,10.898);crown.lineTo(12.441,9.851);
  crown.lineTo(11.068,8.064);
  fascia(crown,6.719,false);
  for(let k=0;k<4;k++){
    const s=16.44+.584*k;
    member(g,blue,f(s,8.51,side*6.841),f(s+1.673,9.916,side*6.841),.085);
  }
  const sign:Face=(u,y,d=0)=>f(10.38+side*u,y,side*(6.931+d));
  panel(g,sign,[5.624,.179,.261],[0,8.145,-.19],edge);
  lettering(g,sign,font,names.cruiseName,[0,8.609,0],5.159,.821,surface('lit-red-letters'),.086);
}

function cabin(site:CivicWorks,white:THREE.Material,blue:THREE.Material) {
  const {g,surface,finish}=site;
  const glass=architecturalGlass(finish('ship glazing',0x465668,.436,.154,.008));
  const trim=surface('charcoal'),teak=surface('warm-ash'),rail=surface('satin-stainless');
  const gold=finish('salon lamps',0xffdf9e,.064,.561,1.782);
  const panels=finish('ash battens',0xc9a37d,.067,.54,.528);
  const ceiling=finish('lit ship soffit',0xfffae8,.158,.445,.718);
  const china=finish('tables',0xe6d6c1,.193,.51,.461);
  const pad=(a:number,b:number,width:number,power=6)=>roundedPlan(deck(.5*(a+b)),(b-a)*.5,width,power,64);
  const soffit=finish('salon walls',0xecd6bf,.064,.689,.635);
  const walnut=finish('walnut ceiling',0x8f5f3c,.091,.425,.219);
  const down=finish('salon coves',0xffecbb,.043,.331,2.52);
  const steel=surface('brushed-steel');
  for(const [a,b,width,y,h]of [[5.51,39.47,6.55,2.059,5.552],[11.694,37.442,6.011,8.127,2.996]]){
    const windows=pad(a,b,width,7.6);
    wall(g,windows,y,y+h,glass);
    for(const [i,[x,z]]of windows.entries())if(i%2===0)g.beam([x,y,z],[x,y+h,z],.107,trim,.107,true);
    for(const t of [y+.028,y+h-.092])belt(g,windows,t,.114,.068,trim);
  }
  // Large central opening to the lower salon. Upper seats are on the
  // perimeter galleries. Tall glass in the forward part remains clear.
  const voidEdge=pad(18.19,31.879,3.593);
  // Perimeter gate at the aft landing, backed by the entrance lobby.
  panel(g,f,[.309,2.521,9.758],[5.897,3.338,0],soffit);
  for(const sign of rails) {
    const z=sign*5.608;
    panel(g,f,[5.679,.121,4.917],[9.346,4.577,sign*2.517],walnut);
    for (const s of [6.739,7.635,8.531,10.223]) panel(g,f,[.063,2.512,.066],[s,3.368,z],steel);
    for(const s of [7.529,7.741])panel(g,f,[.043,.782,.123],[s,3.227,z+sign*.119],rail);
    panel(g,f,[1.776,.127,.51],[7.646,4.547,z],down);
    panel(g,f,[.125,2.572,3.217],[10.308,3.343,z*.676],panels);
    for(let j=0;j<6;j++) {
      panel(g,f,[1.279,.116,.318],[9.163,2.151+j*.167,z-sign*(.301+j*.287)],teak);
    }
    for(let j=0;j<5;j++) {
      panel(g,f,[.907,2.554,.109],[2.82+j*1.365,3.373,sign*4.947],j%2?panels:soffit);
    }
  }
  g.extrude({points:pad(2.09,40.497,6.949),holes:[voidEdge]},4.647,.294,teak);
  railing(g,rail,voidEdge.concat([voidEdge[0]]).map(([x,z])=>[x,4.946,z]),1.028,2.129,glass);
  for(const [a,b,w,h]of [[1.825,41.216,6.938,4.691],[5.328,43.395,6.994,7.72],[9.896,39.242,6.643,11.329]]){
    const plan=pad(a,b,w);
    if(h>5){
      g.extrude({points:corners(plan)},h-.214,.574,white);
      g.extrude({points:corners(pad(a+.586,b-.593,w-.39))},h+.359,.039,teak);
      g.extrude({points:corners(pad(a+.461,b-.437,w-.451))},h-.282,.063,ceiling);
    } else {
      wall(g,plan,h-.164,h+.154,white);
    }
    wall(g,pad(a-.021,b+.021,w+.021),h+.144,h+.216,blue);
    if(h>5){
      const guard=pad(a+.813,b-.881,w-.561);
      const line:Vec3[]=guard.concat([guard[0]]).map(([x,z])=>[x,h+.402,z]);
      railing(g,rail,line,.947,1.63);
      for(let k=1;k<line.length;k++)member(g,teak,lift(line[k-1],.964),lift(line[k],.964),.078,.055);
    }
  }
  // Warm light on timber baffles and two staggered rows of tables, visible
  // through the windows at river level.
  for(const [floor,top]of [[2.074,4.647],[4.941,7.433],[8.084,11.044]]){
    const h=top-floor;
    const stage=floor>6?16.187:13.216;
    panel(g,f,[.427,h,10.616],[stage,floor+h/2,0],panels);
    const depth=floor>7?16.078:20.109;
    const x=stage+depth*.5;
    const z=floor>7?.16:1.781;
    panel(g,f,[depth,h,.207],[x,floor+h/2,z],soffit);
    for(let k=0;k<9;k++){
      const s=stage+depth*(k+.5)/9;
      panel(g,f,[.081,h,.29],[s,top-h*.5,z],walnut);
      panel(g,f,[1.885,.194,.317],[s,top-.184,z],down);
      panel(g,f,[1.855,.384,.291],[s,floor+.196,z],panels);
    }
    for(const side of rails)for(const s of [stage+1.216,stage+depth-.613]){
      panel(g,f,[.271,h,2.044],[s,top-h*.5,side*2.776],soffit);
      panel(g,f,[.341,h,.086],[s,top-h*.5,side*3.763],panels);
    }
    for(let j=0;j<39;j++){
      panel(g,f,[.073,h,.082],[stage+.229,floor+h/2,(j-19)*.27],teak);
    }
    for(const side of rails){
      const z=side*(floor>6?4.379:5.044);
      for(let i=0;i<7;i++){
        const s=stage+2.067+i*(floor>6?2.746:3.275);
        g.beam(f(s,floor,z),f(s,floor+.776,z),.118,rail,.118,true);
        g.add(new THREE.CylinderGeometry(.627,.596,.082,12),china,f(s,floor+.752,z));
        for(const hand of rails){
          panel(g,f,[.471,.436,.512],[s+hand*.82,floor+.223,z],panels);
          panel(g,f,[.062,.543,.497],[s+hand*1.037,floor+.693,z],china);
        }
        g.beam(f(s,top-.402,z),f(s,top,z),.029,trim);
        g.add(new THREE.SphereGeometry(.218,7,5),gold,f(s,top-.47,z));
        g.beam(f(s+1.073,floor,z-.54*side),f(s+1.073,top,z-.54*side),.095,panels,.095,true);
      }
      panel(g,f,[20.745,.063,.114],[stage+11.015,top-.03,z],gold);
    }
  }
  for(const sign of rails){
    const line=[f(1.196,2.091,sign*5.919),f(2.137,2.091,sign*6.455),f(6.486,2.091,sign*6.468)];
    railing(g,rail,line,1.015,1.338);
    for(const s of [2.127,5.121])g.beam(f(s,2.043,sign*5.811),f(s,4.827,sign*5.811),.118,white,.118,true);
  }
  railing(g,rail,[f(1.173,2.091,-5.816),f(1.173,2.091,5.816)],1.015,1.38);
  const helm=pad(29.665,37.502,4.282,3.891);
  g.extrude({points:helm},8.098,.674,white);
  wall(g,helm,8.772,11.061,glass);
  belt(g,helm,8.822,.091,.073,trim);
  for(const [i,[x,z]]of helm.entries())if(i%4===0)g.beam([x,8.759,z],[x,11.141,z],.064,rail);
}

function topDeck(site:CivicWorks,white:THREE.Material,blue:THREE.Material) {
  const {g,surface,font}=site;
  const frame=surface('satin-stainless');
  const roof=roundedPlan(deck(23.227),6.516,4.774,2.528,52);
  g.extrude({points:roof},14.451,.281,white);
  wall(g,roof,14.584,14.66,blue);
  g.extrude({points:roundedPlan(deck(23.151),5.725,4.319,2.491,48)},14.731,.417,white);
  const seat=surface('warm-ash');
  for(const side of rails){
    const z=side*4.647;
    for(const x of [14.674,17.483,29.874,32.678]){
      panel(g,f,[2.287,.125,.579],[x,12.174,z],seat);
      panel(g,f,[2.291,.325,.075],[x,12.391,z+.242*side],seat);
      for(const sign of rails)panel(g,f,[.083,.431,.501],[x+sign*.812,11.955,z],white);
    }
    const brace=new THREE.Shape();
    brace.moveTo(23.473,11.616);brace.lineTo(25.546,11.616);brace.lineTo(23.297,14.456);
    brace.lineTo(21.222,14.456);brace.lineTo(23.473,11.616);
    onFace(g,f,new THREE.ExtrudeGeometry(brace,{bevelEnabled:false,depth:.461}).translate(0,0,side*3.167-.233),white);
    member(g,frame,f(23.41,11.616,side*3.41),f(21.226,14.455,side*3.41),.125);
    const sign:Face=(u,h,d=0)=>f(22.735+u*side,h,(6.843+d)*side);
    const red=surface('lit-red-letters'),ink=surface('warm-white');
    for(let i=0;i<5;i++){
      panel(g,sign,[.058,1.393,.117],[(i-2)*2.21,11.702,-.167],frame);
      panel(g,sign,[.097,.133,.796],[(i-2)*2.21,11.664,-.382],frame);
    }
    panel(g,sign,[10.071,.119,.324],[0,11.383,-.116],frame);
    lettering(g,sign,font,names.cruiseSponsor,[-.428,11.842,.039],4.471,.854,ink,.095);
    wordmark(g,sign,font,'5G',[2.908,11.619,.081],3.143,1.388,red,{depth:.089,weight:.023,slant:.253});
    for(let i=0;i<6;i++){
      const a=(i/3)*Math.PI;
      const arc=new THREE.TorusGeometry(.634,.079,5,14,1.418);
      arc.rotateZ(a);arc.translate(-3.686+.225*Math.cos(a-.712),11.653+.225*Math.sin(a-.712),.097);
      onFace(g,sign,arc,i%2?surface('blue'):blue);
    }
    for(const [s,h]of [[6.346,5.386],[11.491,8.477],[30.881,12.219]]){
      onFace(g,f,new THREE.TorusGeometry(.292,.063,6,18).translate(s,h,side*(h>9?6.174:6.912)),red);
      g.beam(f(s,h-.355,side*6.592),f(s,h+.357,side*6.592),.049,frame);
    }
  }
}

// The doors open to a break in the pontoon rail, independent of the two
// longer bridges to the river bank.
export const shipDoor=aft+7.633;
export function shanghaiStar(site:CivicWorks) {
  const {g,surface,finish}=site;
  const white=bulwarks(site);
  const blue=finish('cove lights',0x48bbff,.164,.337,3.079);
  cabin(site,white,blue);
  for(const side of rails)fairing(site,side,white,blue);
  topDeck(site,white,blue);
  const left=[pavilion(shipDoor-.945,1.828,-43.32),f(6.688,2.111,6.632)];
  const right=[pavilion(shipDoor+.945,1.828,-43.32),f(8.578,2.111,6.632)];
  spanDeck(g,surface('grey-granite'),right,left,.125);
  for(const line of [left,right])railing(g,surface('satin-stainless'),line,1.034,1.075);
  for(const [a,b]of [[1.287,-18.291],[42.747,38.362]]){
    const end=pavilion(b,1.97,-43.277);
    member(g,surface('dark-oak'),f(a,2.14,6.15),end,.078);
  }
}
