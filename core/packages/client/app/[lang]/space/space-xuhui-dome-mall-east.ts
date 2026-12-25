import type { Plot } from './space-xuhui-plot';
import type { Plan } from './space-shanghai-block';
import { facade } from './space-xuhui-elements';
import { arcade, channel, litColumn, loop, panel, plantRoom, segment, shops, walk } from './space-xuhui-dome-mall-common';
import { poster } from './space-xuhui-dome-mall-screen';
import { between, mix, plaza, right } from './space-xuhui-survey';

// The narrow second wing of Building 1 was absent from the old map. The
// two chamfers and glazed centre are traced from the architects' new plan.
export const eastWing:Plan=[
  [155.992,354.676],[166.261,355.713],[167.322,338.808],[167.455,324.228],
  [164.926,314.947],[160.977,304.644],[150.821,307.218],[149.383,315.793],
  [151.614,325.374],[152.829,338.222],
];
const top=21.858;

function returnBlade(p:Plot,f:ReturnType<typeof segment>,u:number,y:number,h:number) {
  // Silver and copper faces folded about the same spindle; a narrow
  // chamfer catches the sun as the pedestrian crosses the court.
  const out=f.at(u,y,.092),fin=f.at(u+.175,y,.574);
  const t=segment(p,[out[0],out[2]],[fin[0],fin[2]]);
  const r=t.width/2;
  for(const s of [-1,1]){
    p.patch(s===1?'pearl-fin':'copper-fin',1,1,(u,v)=>t.at(s*(2*u-1)*r,y+v*h,s*.035));
  }
  channel(p,f,'zinc',u+.175,y+h*.5,.576,.079,h+.044,.053);
  f.box('smoked',u+.055,y+.038,.337,.094,.087,.546,-.341);
  f.box('sconce',u+.062,y+.087,.278,.078,.026,.297,-.341);
}

function upper(p:Plot,i:number){
  const f=segment(p,eastWing[i],eastWing[(i+1)%eastWing.length]);
  const r=f.width/2,full=i===2||i===8;
  if(full) {
    panel(p,f,'pane',-r,r,arcade+.21,top-.069);
    const n=Math.ceil(f.width/1.484);
    for(let j=0;j<=n;j++){
      channel(p,f,'steel',mix(-r,r,j/n),(arcade+top)/2,.046,.053,top-arcade,.096);
    }
    for(const y of [10.955,11.961,14.815,16.797,19.63,20.971]){
      channel(p,f,'steel',0,y,.097,f.width,.068,.114);
    }
    return;
  }
  const lo=arcade+.041;
  for(const [a,b] of [[lo,12.276],[15.414,17.272],[20.337,top]]){
    panel(p,f,'pearl',-r,r,a,b,.038);
    channel(p,f,'zinc',0,b-.053,.073,f.width,.062,.115);
    const n=Math.ceil(f.width/1.419);
    for(let j=0;j<n;j++){
      channel(p,f,'steel',mix(-r,r,j/n),mix(a,b,.5),.061,.016,b-a,.033);
    }
  }
  for(const [a,b] of [[12.276,15.414],[17.272,20.337]]){
    panel(p,f,'pane',-r,r,a,b,.031);
    f.box('smoked',0,a+.013,.104,f.width,.076,.268);
    const n=Math.ceil(f.width/.632);
    for(let j=0;j<n;j++)returnBlade(p,f,mix(-r,r,(j+.321)/n),a,b-a);
  }
}

function portals(p:Plot){
  const f=segment(p,eastWing[2],eastWing[3]);
  const n=5,width=f.width/n;
  // Ground-floor arches under the terrace, with two radiating fanlights.
  for(let j=0;j<n;j++){
    const x=width*(j+.5)-f.width*.5,y=plaza+2.342;
    f.box('precast',x-width*.5,plaza+2.321,.197,.241,4.761,.398);
    if(j===n-1)f.box('precast',x+width*.5,plaza+2.321,.197,.241,4.761,.398);
    const arch=(t:number,k:number,r:number)=>{
      const a=(1-t)*Math.PI;
      return f.at(x+k*Math.cos(a),y+k*Math.sin(a),r);
    };
    const r=width*.5;
    p.patch('precast',14,1,(s,t)=>{
      const a=arch(s,r-.106,.39);
      return [a[0],mix(a[1],walk-.883,t),a[2]];
    });
    p.patch('brass',14,1,(s,t)=>arch(s,r-.197+.093*t,.415));
    p.patch('sconce',14,1,(s,t)=>arch(s,r-.252+.048*t,.394));
    for(const s of [-1,1]){
      f.box('brass',x+s*(r-.183),y-1.151,.398,.141,2.408,.139);
      f.box('smoked',x+s*.152,y-.811,.274,.062,3.038,.092);
      f.beam('brass',[x+s*.152,y+.274,.274],[x+s*.728,y+.926,.277],.061);
    }
  }
}

function reception(p:Plot){
  const base=eastWing.map(q=>between(q,[158.193,330.365],.097));
  shops(p,loop(base),plaza,walk-.939,1.655);
  p.slab('pearl',eastWing,walk-1.092,walk-.021);
  p.line('champagne',loop(eastWing),walk-1.037,.122,.146);
  p.slab('granite-pavers',eastWing,walk-.028,walk);
  shops(p,loop(base),walk,arcade-.088,1.629);
  portals(p);
  // Bridge landing, aligned to the opposite automatic door on No. 2.
  const f=facade(p,166.91,345.81,.096-right);
  f.box('smoked',0,walk+1.647,-.431,3.602,3.31,.149);
  f.box('display',0,walk+1.554,-.296,3.358,3.098,.139);
  panel(p,f,'rail',-1.698,1.698,walk,walk+3.144,-.212);
  for(const s of [-1,1]){
    f.box('steel',s*1.637,walk+1.549,-.21,.092,3.114,.129);
    f.box('zinc',s*.161,walk+1.293,-.143,.048,1.136,.066);
    f.box('lattice',s*.814,walk+1.101,-.198,1.285,.042,.054);
  }
  f.box('honey',0,walk+3.174,-.25,3.388,.059,.145);
  f.box('smoked',0,walk+3.45,.261,4.233,.146,1.568);
  f.box('sconce',0,walk+3.351,.219,3.534,.061,.181);
  const corner=segment(p,eastWing[0],eastWing[1]);
  corner.label('smoked','NO',4.135,walk-.522,.041,.934,.532,.05);
  const river=segment(p,eastWing[1],eastWing[2]);
  river.label('smoked','1',-7.838,walk-.554,.069,.361,.763,.067);
  river.box('smoked',-3.694,walk-1.335,-.051,4.386,.548,.471);
  river.label('light-box','CAFE',-3.694,walk-1.329,.195,1.739,.371,.044);
  for(const [x,z] of [[156.234,354.228],[165.405,354.751],[165.517,326.111],[164.264,315.228],[150.073,315.91]]){
    litColumn(p,[x,z],plaza,arcade-.145,.278);
  }
  for(const [u,v] of [[0,1],[1,2],[3,4],[4,5]]){
    const side=segment(p,eastWing[u],eastWing[v]);
    side.box('smoked',0,arcade-.127,-.428,side.width,.116,.949);
    side.box('light-box',0,arcade-.196,-.423,side.width-.176,.029,.074);
  }
}

function eastRoof(p:Plot){
  const ground=eastWing.map(q=>between(q,[158.81,329.51],.071));
  p.slab('pearl',eastWing,top-.152,top-.013);
  p.slab('verge',ground,top-.041,top+.065);
  p.line('zinc',loop(eastWing),top+.121,.189,.371);
  p.line('pearl',loop(ground),top+.134,.157,.237);
  for(const [x,z] of [[158.715,312.421],[161.376,320.623],[155.291,320.361]]){
    plantRoom(p,x,top+.066,z,-.234+right,2);
  }
  for(const x of [157.832,164.191]){
    plantRoom(p,x,top+.076,346.951,right+.079,3);
    plantRoom(p,x-.227,top+.074,334.124,right+.079,4);
    p.box('zinc',x,top+.479,341.562,1.011,.669,3.217,.079);
  }
  p.box('pearl',161.134,top+.681,347.429,2.637,1.411,7.616,.086);
}

export function mallEast(p:Plot){
  p.surface('pearl-fin','expanded',0xdbd4c6,.458,.442,.06);
  p.surface('copper-fin','expanded',0xa66448,.532,.455,.066);
  reception(p);
  p.slab('smoked',eastWing,arcade-.063,arcade+.252);
  for(let i=0;i<eastWing.length;i++)upper(p,i);
  eastRoof(p);
  const f=segment(p,eastWing[5],eastWing[6]);
  poster(p,f.pt(-2.299,.548),f.pt(4.78,.548),10.821,19.256,0);
}
