import {between,length,offsetPoint,type Plan} from './space-shanghai-block';
import {hotelWay,factoryWay,gateBeds,gateLamps,millCourt,quayLots,riverEdge,walkEdge,walkLevel,factoryGrade as grade} from './space-shanghai-gate-m-plan';
import {quayInner,quayApron,deckFixtures} from './space-shanghai-gate-m-river-plan';
import type {ShanghaiSite} from './space-shanghai-lujiazui';
import {mediaOrigin} from './space-shanghai-media-port-plan';
import {mediaPortStone} from './space-shanghai-media-port-light';
import {facade,pathLight,slattedSeat,utilityCover,wayfindingSign} from './space-xuhui-elements';
import {benchBed,table} from './space-xuhui-dome-mall-terrace';
import {mallFinishes} from './space-xuhui-dome-mall-common';
import {leaf,Plants} from './space-xuhui-botany';
import {heading} from './space-xuhui-survey';
import {offset,ring,tau} from './space-xuhui-kit';
import {Plot} from './space-xuhui-plot';
import {cableRail,quayLamp,rescue} from './space-xuhui-theatre-pier';
import type {Vec3} from './space-state';
import signs from './space-shanghai-inscriptions.json';

export function gateSite(key:string,name:string,requires:number[],build:(p:Plot,g:Plants)=>void):ShanghaiSite {
  return {key,ways:[],requires,build(_lots,material,font){
    const p=new Plot(material,font,0,0,name).palette();
    const plants=new Plants(p);
    build(p,plants);
    plants.flush();
    const group=p.finish();
    group.position.set(mediaOrigin[0],-.65,mediaOrigin[1]);
    return group;
  }};
}

// The mooring edge turns twice. Miter the concrete, expansion joints,
// handrail and approach in lockstep, rather than overlap strips at bends.
function waterfront(p:Plot) {
  const edge=(j:number,d:number)=>offsetPoint(walkEdge,j,d);
  const height=(j:number,d:number):Vec3=>{
    const [x,z]=d===2?quayApron[j]:d===1?quayInner[j]:edge(j,d);
    return [x,d===2?grade:walkLevel,z];
  };
  function sweep(k:string,d:number,r:number) {
    for(let i=1;i<walkEdge.length;i++){
      p.quad(k,height(i-1,d),height(i-1,r),height(i,r),height(i,d));
    }
  }
  const at=(d:number)=>walkEdge.map((_,j)=>edge(j,d));
  const y=walkLevel;
  sweep('precast',0,.83);
  mediaPortStone(p.paint('oak',0xa58470,.032,.693,.026),true);
  sweep('oak',.83,1);
  sweep('granite-pavers',1,2);
  p.line('liner',at(.812),y,.046,.041);
  p.line('zinc',quayInner,y,.077,.053);
  p.line('seam',quayInner,y+.018,.094,.035);
  p.line('honey',at(.789),y+.019,.044,.032);
  p.line('zinc',at(.052),y-.038,.147,.093);
  p.line('slate',at(.015),y-.214,.134,.352);
  p.line('honey',at(-.059),y-.315,.063,.042);
  for(const j of [0,walkEdge.length-1]) {
    const v=j===0?-1:1;
    for(const [a,b] of [[0,1],[1,2]]) {
      const [x,,z]=height(j,a),[u,,w]=height(j,b);
      const p0:Vec3=[x,grade-.07,z],p1:Vec3=[u,grade-.07,w];
      if(v>0)p.quad('base-stone',p0,height(j,a),height(j,b),p1);
      else p.quad('base-stone',p1,height(j,b),height(j,a),p0);
    }
  }
  for(let i=1;i<riverEdge.length;i++){
    const a=riverEdge[i-1],b=riverEdge[i],span=length(a,b),turn=heading(a,b);
    const long=i>=5&&i<=12;
    const cap=long?y:grade;
    p.stick('base-stone',a,b,cap-.441,.88,.283);
    p.stick('seam',a,b,cap-.863,.419,.338);
    p.stick('ink',a,b,cap-.78,.091,.365);
    if(!long) {
      p.stick('precast',a,b,cap-.017,.099,.564);
      if(i!==2&&i!==17)cableRail(p,offset(...a,turn,0,.329),offset(...b,turn,0,.329),cap+.023);
    }
    const count=Math.max(1,Math.round(span/7.43));
    for(let t=0;t<count;t++){
      const [x,z]=between(a,b,(t+.5)/count);
      const f=facade(p,x,z,turn);
      f.box('liner',0,cap-.597,-.214,.718,1.019,.2);
      for(const side of [-1,1])f.box('ink',side*.198,cap-.602,-.397,.202,.897,.248);
      f.box('zinc',0,cap-.095,-.213,.776,.083,.256);
      if(long&&t%2===0) {
        f.box('brass',0,cap+.012,2.437,.045,.024,3.352);
        for(const off of [-.49,.49]){
          f.box('ink',off,cap+.012,3.883,.319,.037,.131);
          f.box('honey',off,cap+.029,3.883,.216,.017,.061);
        }
      }
    }
  }
  for(const {at,seat,yaw} of deckFixtures){
    quayLamp(p,at[0],y,at[1],3.806);
    if(seat)slattedSeat(p,seat[0],y,seat[1],2.176,yaw,false);
  }
  let run=0,nextLife=22;
  for(let i=1;i<walkEdge.length;i++){
    const a=walkEdge[i-1],b=walkEdge[i],theta=heading(a,b),span=length(a,b);
    // Face the timber cap towards the dry promenade.
    cableRail(p,edge(i,.521),edge(i-1,.521),y);
    p.stick('honey',edge(i-1,.257),edge(i,.257),y+.017,.037,.054);
    for(;nextLife<run+span;nextLife+=62.27){
      const [x,z]=offset(...a,theta,nextLife-run,.935);
      rescue(p,x,y,z,theta);
    }
    run+=span;
  }
}

export const quayside=gateSite('westBundWharfBoardwalk','Gate M timber walk',[factoryWay,hotelWay,...quayLots],p=>{
  mediaPortStone(p.paint('mill-slab',0xbabbb9,.08,.76,.026));
  p.paint('base-stone',0x827f73,.074,.763,.041);
  p.slab('mill-slab',millCourt,-.301,grade);
  waterfront(p);
  // Real remnants of the two slips within the mapped shoreline.
  const slips:Plan[]=[[[205.8,147.6],[232.4,167.2],[228,172.4],[201.5,153.4]],
    [[215.6,134.1],[239.6,150.4],[240.3,153.5],[239.2,157.7],[226.8,149],[212.4,137.9]]];
  for(const path of slips){
    p.slab('base-stone',path,-.751,grade+.187);
    p.slab('precast',path,grade+.187,grade+.299);
    for(let i=1;i<path.length;i++)cableRail(p,path[i-1],path[i],grade+.299);
    p.line('seam',path,grade+.116,.262,.081);
    p.line('honey',path,grade+.199,.094,.061);
  }
});

export const courtPlanting=gateSite('westBundWharfGardens','Gate M plane trees',[factoryWay,hotelWay],(p,g)=>{
  const y=grade;
  for(const [j,[x,z]] of gateBeds.entries()){
    const tall=j%4===1;
    const r=1.062,h=(tall?6.91:5.57)+.946*p.random(),a=.151+j*.158;
    p.slab('liner',ring(x,z,r-.085,16),y,y+.117);
    p.slab('precast',ring(x,z,r,16),y+.117,y+.351);
    p.slab('verge',ring(x,z,r-.097,16),y+.344,y+.362);
    p.line('honey',ring(x,z,r-.022,16),y+.112,.065,.058,true);
    g.tree(j%4===0?'plane':j%3===0?'lime':'camphor',x,y+.316,z,h,h*(tall?.386:.336),j%5===1,j===1||j===7);
    for(let i=0;i<13;i++){
      const t=i*tau/13+a;
      const [u,v]=offset(x,z,t,.573+.149*p.random(),0);
      const r=.348+.178*p.random();
      g.tuft(i%7===0?leaf.panicle:i%3===0?leaf.spiraea:leaf.privet,u,y+.352,v,r*1.42,r*1.11,3);
      if(i%3===1)g.tuft(j%2===1?leaf.pink:leaf.verbena,u,y+.484,v,.306,.381,2);
    }
  }
  for(const [j,[x,z]] of gateLamps.entries()) {
    const a=j<7?.152:-1.258,h=4.49+(j%3)*.233;
    pathLight(p,x,y,z,h,a);
    if(j%3===2){
      const f=facade(p,x,z,a);
      f.box('zinc',.417,y+3.493,0,.894,.054,.065);
      f.box('zinc',.417,y+1.894,0,.894,.054,.065);
      f.box('rust',.476,y+2.69,0,.702,1.569,.03);
      f.label('chalk','M',.471,y+2.928,.019,.53,.55,.021);
      f.label('chalk','GATE',.469,y+2.41,.021,.544,.167,.021);
    }
    if(j%4===1)utilityCover(p,x-1.35,y,z+.98);
  }
  for(const [x,z,theta,w] of [[163.48,-16.16,.151,3.522],[183.6,-9.72,.151,6.348],[222.13,.947,.151,7.056],
      [246.34,2.207,.151,4.176],[184.49,24.609,-1.15,6.06],[180.53,38.19,-1.27,4.776],[244.99,43.42,-1.16,6.127],
      [236.58,63.19,-1.16,7.92],[213.54,104.029,.683,5.74]]) {
    benchBed(p,g,x,z,theta,w,y);
  }
  wayfindingSign(p,155.069,-14.631,y+.734,.188,signs.gateM,'GATE M',2.361,.858);
});

function parasol(p:Plot,x:number,z:number,y:number,shade:string){
  p.pole('ink',x,z,y,y+3.31,.047,7);
  p.box('liner',x,y+.053,z,.458,.11,.447);
  const ridge:Vec3=[x,y+3.27,z],apron=ring(x,z,1.839,10);
  for(let j=0;j<apron.length;j++) {
    const [x0,z0]=apron[j],[x1,z1]=apron[(j+1)%apron.length];
    const a:Vec3=[x0,y+2.78,z0],b:Vec3=[x1,y+2.78,z1];
    p.tri(shade,a,ridge,b);
    p.quad(shade,a,b,[x1,y+2.619,z1],[x0,y+2.619,z0]);
    p.beam('smoked',[x,y+2.976,z],a,.036);
  }
  p.pole('zinc',x,z,y+3.22,y+3.343,.136,7);
}

export const pavementCafe=gateSite('westBundWharfCafe','Gate M terrace seating',[hotelWay,...quayLots],(p,g)=>{
  mallFinishes(p);
  p.paint('marine',0x3b626f,.081,.539,.034);
  p.paint('linen',0xf2e1bf,.021,.758,.198).side=2;
  p.paint('canvas',0xa75339,.036,.712,.163).side=2;
  // Four terraces follow the bearings of separate buildings. Leave the
  // gap between the two southern waterfront rooms open to pedestrians.
  for(const [j,[x,z,a,w]] of [[207.206,97.74,-.91,12.67],[222.271,71.417,-1.166,11.9],
    [250.682,24.51,-1.134,7.83],[218.79,14.07,.406,16.24],[235.63,-6.472,.151,8.073],
    [179.72,-14.892,.151,8.117],[167.236,81.773,-1.088,7.03]].entries()){
    const n=Math.floor(w/3.9),e=w/n;
    for(let i=0;i<n;i++){
      const u=-w*.5+e*(i+.5);
      const [s,t]=offset(x,z,a,u,0),b=p.random()-.5;
      if((j+i)%3!==2)parasol(p,s,t,grade,j===3||j===5?'canvas':'linen');
      for(const sign of [-1,1]){
        const [px,pz]=offset(x,z,a,u,sign*1.014);
        table(p,px,pz,a+b*.317,grade,(j+i)%3===0?'marine':'plank');
        p.pole('honey',px+.195,pz,grade+.796,grade+.947,.071,6);
        p.box('limestone',px-.21,grade+.813,pz+.083,.197,.036,.184,a);
      }
    }
    for(const side of [-1,1]){
      const [px,pz]=offset(x,z,a,side*w*.5,0);
      p.box('smoked',px,grade+.242,pz,.481,.47,2.61,a);
      for(let l=-3;l<=3;l++){
        const [u,v]=offset(px,pz,a,0,.351*l);
        g.tuft(l%3===0?leaf.spiraea:leaf.privet,u,grade+.405,v,.644,.646+p.random()*.174,3);
      }
    }
  }
});
