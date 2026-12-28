import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { facade, pathLight, steps, type Facade, slattedSeat } from './space-xuhui-elements';
import { offset } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { mix, plaza } from './space-xuhui-survey';
import { cableRail, rescue } from './space-xuhui-theatre-pier';

// The historic slipway sits oblique to the fixed offshore wharf. Align the
// entrance to both ends of way/71118319 and way/64378279. ECADI shows nine
// bays, an open basin, concrete gantry piers and a translucent barrel roof.
const origin:Point=[245.383,437.669],axis=.302;
const site=(u:number,v:number)=>offset(...origin,axis,u,v);
const half=15.523,length=52,bays=9;
const station=(i:number)=>length*i/bays;
const crest=(z:number)=>14.821-2.411*Math.pow(Math.abs(z)/half,1.56);
const y=plaza+.024;

function mooringCleat(p:Plot,x:number,z:number,a:number) {
  const f=facade(p,x,z,a);
  f.box('liner',0,y+.075,0,.68,.15,.43);
  for(const side of [-1,1]) {
    f.pole('ink',side*.19,0,y+.11,y+.42,.145,8);
    f.pole('oxide',side*.19,0,y+.405,y+.477,.19,8);
  }
  f.box('ink',0,y+.45,0,.51,.085,.17);
  f.box('steel',0,y+.502,0,.36,.035,.12);
}

function dockServiceCabin(p:Plot,x:number,z:number,a:number) {
  const f=facade(p,x,z,a);
  // A compact maintenance and life-safety cabinet sits against the apron,
  // leaving the centre of the slipway open for the public route.
  f.box('shell',0,y+1.14,0,2.45,2.28,1.86);
  f.box('lid',0,y+2.34,0,2.68,.14,2.08);
  f.box('panel',0,y+1.25,-.95,2.08,1.78,.045);
  f.box('pane',-.47,y+1.48,-.985,.61,.72,.052);
  f.box('pane',.42,y+1.48,-.985,.61,.72,.052);
  f.box('liner',0,y+.78,-.989,.54,1.17,.055);
  f.box('honey',0,y+1.93,-1.02,.42,.055,.03);
  f.box('zinc',-.83,y+1.18,.03,.08,1.31,.08);
}

// Retain the recessed U and the projecting concrete fingers beyond the
// end portal. Only the enclosed opening needs local water. Beyond it the
// basin meets the existing Huangpu surface.
function dock(p:Plot,f:Facade){
  const deck:Plan=[[0,-23.79],[55.59,-23.79],[55.939,-11.911],[15.823,-11.876],
    [15.823,11.862],[55.926,11.737],[56.38,18.731],[16.812,19.627],[0,19.627]];
  p.slab('weathered',deck.map(pt=>site(...pt)),-1.474,y-.189);
  p.slab('stone-floor',deck.map(pt=>site(...pt)),y-.197,y);
  p.slab('granite-pavers',[[232.108,434.06],[255.32,434.06],site(6.4,19.611),site(0,19.611),
    [235.263,459.151]],plaza-.466,plaza-.017);
  p.quad('basin',f.at(15.81,-.491,-11.914),f.at(15.81,-.491,11.941),
    f.at(52.084,-.491,11.854),f.at(52.084,-.491,-11.946));
  const ledge:Plan=[site(55.596,-11.997),site(15.771,-11.971),site(15.792,11.99),site(55.586,11.886)];
  const path:Plan=[site(7.22,-23.65),site(55.46,-23.65),...ledge,site(56.205,18.626),
    site(16.844,19.48),site(.236,19.45)];
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    const inner=i>=3&&i<=5;
    p.stick('weathered',a,b,y-.031,.27,.378);
    p.stick(inner?'zinc':'lip',a,b,y+.109,.063,.399);
    cableRail(p,a,b,y+.127);
    if(inner){
      p.stick('strip',a,b,y+.061,.074,.406);
      const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.42);
      for(let j=0;j<n;j++){
        const t=(j+.5)/n;
        p.box('beacon',mix(a[0],b[0],t),y+.018,mix(a[1],b[1],t),.423,.129,.438,axis);
      }
    }
  }
  for(const s of [-1,1]){
    // Rubber buffers bolt to the outer faces of the retained jetty.
    const v=s*13.546;
    for(const u of [14.12,32.49,49.107]){
      f.box('liner',u,y+.081,v,.916,.161,.524);
      for(const d of [-.234,.234]){
        f.pole('ink',u+d,v,y+.143,y+.461,.243);
        f.pole('oxide',u+d,v,y+.425,y+.521,.332);
        f.box('ink',u+d,y+.521,v,.24,.047,.227);
      }
    }
    const front=s>0?56.117:55.813;
    for(let j=0;j<3;j++){
      const d=s*(12.644+j*2.363);
      f.box('ink',front+.125,y-.131,d,.537,.742,.731);
      f.box('liner',front+.308,y-.133,d,.239,.587,.532);
      f.box('honey',front+.44,y+.069,d,.034,.047,.374);
    }
    for(const u of [18.861,44.98]){
      const [x,z]=site(u,s*12.578);
      rescue(p,x,y,z,s<0?Math.PI+axis:axis);
    }
    for(const u of [14.27,26.72,39.114]){
      const [x,z]=site(u,s>0?17.861:-18.948);
      slattedSeat(p,x,y,z,3.605,s>0?axis:axis+Math.PI,true);
    }
    for(const u of [18.2,31.4,44.6]){
      const [x,z]=site(u,s*18.82);
      mooringCleat(p,x,z,axis+(s<0?Math.PI:0));
    }
    for(const u of [21.4,36.1,50.1]){
      const [x,z]=site(u,s*11.98);
      rescue(p,x,y,z,axis+(s<0?Math.PI:0));
    }
    for(const u of [9.2,41.8]){
      const [x,z]=site(u,s*20.08);
      pathLight(p,x,y,z,2.45,axis+(s<0?Math.PI:0));
    }
  }
  for(const u of [6.2,49.7]){
    steps(p,site(u,-22.25),site(u,-18.85),y-.49,y,2.05,8,true);
  }
  const [serviceX,serviceZ]=site(6.1,16.45);
  dockServiceCabin(p,serviceX,serviceZ,axis);
  for(let i=0;i<bays;i++){
    const u=station(i+.5);
    for(const v of [-14.314,-17.156,14.312,17.194]){
      f.box('slate',u,y+.018,v,.866,.038,.277);
      for(let j=-2;j<=2;j++)f.box('zinc',u+j*.156,y+.04,v,.079,.023,.246);
    }
  }
}

function pier(f:Facade,u:number,s:number,i:number){
  const v=s*half;
  f.box('weathered',u,y+.368,v,1.428,.779,1.628);
  f.box('precast',u,y+.736,v,1.475,.163,1.695);
  f.box('zinc',u,y+.826,v,1.192,.074,1.418);
  f.box('girder',u,y+4.111,v,.497,6.672,.851);
  for(const sign of [-1,1]){
    f.box('girder',u,y+4.116,v+sign*.444,.738,6.646,.083);
    f.box('girder',u+sign*.351,y+4.118,v,.059,6.661,.983);
    f.box('strip',u+sign*.223,y+.911,v,.118,.082,.836);
    for(const r of [-1,1])f.pole('ink',u+sign*.497,v+r*.606,y+.853,y+.934,.102,6);
  }
  for(let i=0;i<5;i++){
    f.box('liner',u,y+1.316+i*1.241,v,.737,.056,.835);
    if(i<3)f.box('honey',u,y+1.256+i*1.241,v,.764,.044,.963);
  }
  f.box('girder',u,y+7.513,v,1.267,.423,1.234);
  f.box('steel',u,y+7.745,v,1.342,.111,1.389);
  f.box('girder',u,y+9.891,v,.371,4.536,.481);
  f.box('alloy',u,y+9.946,v+s*.277,.437,4.587,.106);
  f.beam('truss',[u,y+11.91,v],[u,y+10.169,v-s*1.477],.124);
  if(i===0||i===bays-1){
    const b=station(i+1);
    for(const sign of [-1,1]){
      const z=v+sign*.132;
      const lo=y+1.914,hi=y+7.443;
      f.beam(i?'oxide':'truss',[u,sign>0?lo:hi,z],[b,sign>0?hi:lo,z],.186,4,.255);
      f.box('truss',u+sign*.09,sign>0?lo:hi,z,.692,.417,.242);
    }
  }
}

function clerestory(p:Plot,f:Facade,s:number){
  const v=half*s;
  f.box('girder',length/2,y+7.991,v,length+.313,.578,.871);
  for(const h of [7.675,8.284])f.box('steel',length/2,y+h,v,length+.373,.074,.944);
  f.box('alloy',length/2,12.061,v,length+.364,.586,.713);
  f.box('strip',length/2,11.878,v-s*.397,length-.157,.078,.079);
  p.quad('clerestory',f.at(.194,8.001,v),f.at(length-.194,8.001,v),
    f.at(length-.194,11.836,v),f.at(.194,11.836,v));
  for(const h of [8.083,9.945,11.749]){
    f.box('steel',length*.5,h,v,length,.104,.236);
  }
  for(let i=0;i<bays;i++){
    const u=station(i+.5);
    for(let j=1;j<9;j++)f.box('alloy',station(i+j/9),9.938,v,.051,3.811,.16);
    // Industrial junctions and compact spotlights below the runway.
    for(const d of [-1,1]){
      f.box('liner',u+d*.806,y+7.528,v,.314,.238,.315);
      f.pole('ink',u+d*.806,v,y+7.137,y+7.442,.226);
      f.pole('honey',u+d*.806,v,y+7.12,y+7.159,.178,7);
    }
  }
}

function truss(f:Facade,u:number,portal:boolean){
  const n=14;
  const x=(j:number)=>half*(2*j/n-1);
  const lower=(v:number):Vec3=>[u,10.967+.083*Math.cos(v*.332),v];
  const upper=(v:number):Vec3=>[u,crest(v)-.398,v];
  for(let j=0;j<n;j++){
    const a=x(j),b=x(j+1);
    f.beam('truss',lower(a),lower(b),.159,4,.247);
    f.beam('truss',upper(a),upper(b),.167,4,.224);
    f.beam('truss',j%2?lower(a):upper(a),j%2?upper(b):lower(b),.105,4,.143);
    if(j%2===0){
      f.beam('truss',lower(a),upper(a),.094);
      f.box('truss',u,lower(a)[1],a,.211,.352,.349);
    }
    if(portal){
      f.beam('alloy',[u,crest(a)-.232,a],[u,crest(b)-.232,b],.494,4,.753);
      f.beam('strip',[u+(u===0?-.387:.387),crest(a)-.043,a],
        [u+(u===0?-.387:.387),crest(b)-.043,b],.067,4,.115);
    }
  }
}

function canopy(p:Plot,f:Facade){
  // Parametric polycarbonate sheet and steel glazing bars. The underside
  // is open, so the bowed trusses remain visible through the roof.
  p.patch('polycarbonate',28,bays,(s,t)=>{
    const v=mix(-half,half,s);
    return f.at(t*length,crest(v),v);
  });
  for(let j=0;j<=40;j++){
    const v=mix(-half,half,j/40);
    f.box(j%4?'alloy':'steel',length/2,crest(v)-.035,v,length,.154,j%4?.046:.124);
  }
  for(let i=0;i<=bays;i++){
    const u=station(i);
    truss(f,u,i===0||i===bays);
    for(const s of [-1,1]){
      pier(f,u,s,i);
      if(i===0||i===bays){
        f.box('alloy',u,y+6.324,s*half,.891,12.647,1.052);
        f.box('strip',u+(i===0?-.466:.466),y+6.329,s*(half+.464),.073,12.681,.088);
      }
      if(i===bays)continue;
      const b=station(i+1);
      const z=s*11.36;
      f.beam('truss',[u,11.876,z],[b,11.624,z+s*3.612],.068);
      f.beam('truss',[u,11.624,z+s*3.612],[b,11.876,z],.073);
    }
    if(i>0&&i<bays){
      for(let j=0;j<12;j++){
        const v=mix(-half,half,j/12),w=mix(-half,half,(j+1)/12);
        f.beam('alloy',[u,crest(v),v],[u,crest(w),w],.219,4,.211);
        f.beam('strip',[u,crest(v)-.141,v],[u,crest(w)-.141,w],.112);
      }
    }
  }
  for(const s of [-1,1]){
    clerestory(p,f,s);
    // Twin suspended rails carry the travelling lighting rig.
    for(let j=0;j<2;j++){
      const v=s*(4.898+.479*j);
      f.box('truss',length*.5,10.582,v,length,.198,.172);
      f.box('liner',length*.5,10.464,v,length,.079,.253);
    }
    for(let j=0;j<bays;j++){
      const u=station(j+.5),v=s*5.123;
      f.box('truss',station(j),10.834,v,.095,.594,.596);
      if(j%2)continue;
      f.box('liner',u,10.196,v,.544,.521,.622);
      f.pole('strip',u,v,9.893,9.944,.349,8);
    }
  }
}

export function dockStage(p:Plot){
  p.surface('weathered','concrete',0x938777,.113,.637,.063);
  p.surface('basin','basin',0x365359,.512,.147,.038);
  p.surface('stone-floor','gate',0xbcbab3,.139,.622,.041);
  p.surface('polycarbonate','curtain',0xd7bd93,.197,.261,.852,true);
  p.surface('clerestory','curtain',0x7e8992,.356,.256,.114,true);
  p.paint('oxide',0x8a3426,.241,.674,.079);
  p.paint('alloy',0xdddcd8,.459,.381,.086);
  p.surface('girder','gate',0x999998,.32,.481,.152);
  p.paint('truss',0x4b433b,.487,.521,.18);
  p.paint('strip',0xffe3bc,.147,.249,4.781);
  const f=facade(p,...origin,axis);
  dock(p,f);
  canopy(p,f);
}
