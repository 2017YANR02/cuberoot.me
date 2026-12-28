import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { facade, slattedSeat } from './space-xuhui-elements';
import { offset, tau } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { between, heading, mix, plaza } from './space-xuhui-survey';
import { quay } from './space-xuhui-theatre-plaza';
import { Plants, leaf } from './space-xuhui-botany';

// The double approach to this former industrial wharf is distinct from
// the helipad's arc farther north. Preserve the central water opening of
// way/298978631 and follow the corresponding edges of way/71118319.
const shore:Point=[269.38,39.16],sea:Point=[278.22,37.25];
const inner:Point=[289.55,148.33],outer:Point=[298.71,146.37];
const deck=.588;
const height=(a:Point,h:number):Vec3=>[a[0],h,a[1]];
const length=(a:Point,b:Point)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const at=(station:number)=>between(shore,inner,station/length(shore,inner));

// Canted stanchions, continuous stainless wires and an iroko cap. Keep
// the rail open across each approach, including the flared corners.
export function cableRail(p:Plot,a:Point,b:Point,ha:number,hb=ha){
  const theta=heading(a,b),span=length(a,b),n=Math.ceil(span/2.25);
  const point=(k:number,h:number,d:number):Vec3=>{
    const [x,z]=offset(...a,theta,k*span,d);
    return [x,mix(ha,hb,k)+h,z];
  };
  for(let j=0;j<=n;j++){
    const t=(.07+(span-.14)*j/n)/span;
    const [x,,z]=point(t,.026,.108);
    p.box('liner',x,mix(ha,hb,t)+.038,z,.123,.077,.21,theta);
    p.beam('ink',point(t,.019,.112),point(t,1.137,-.109),.063,4,.117);
    p.beam('zinc',point(t,.161,.087),point(t,.311,.057),.068,4,.118);
  }
  for(let j=1;j<=8;j++){
    const d=.114-.024*j;
    p.beam('steel',point(0,j*.122,d),point(1,j*.122,d),j===1?.033:.015);
  }
  p.beam('liner',point(0,1.079,-.096),point(1,1.079,-.096),.089,4,.034);
  p.beam('plank',point(0,1.141,-.108),point(1,1.141,-.108),.112,4,.078);
}

export function rescue(p:Plot,x:number,h:number,z:number,theta:number){
  const {at,box,beam}=facade(p,x,z,theta);
  box('liner',0,h+.651,0,.129,1.304,.133);
  box('ink',0,h+.059,0,.326,.121,.263);
  box('chalk',0,h+1.172,.081,.621,.248,.05);
  box('signal',0,h+1.176,.116,.504,.058,.037);
  box('zinc',0,h+.845,.126,.621,.071,.261);
  const section=(t:number,v:number)=>{
    const r=.317+.076*Math.cos(v);
    return at(r*Math.cos(t),h+.732+r*Math.sin(t),.221+.076*Math.sin(v));
  };
  for(let i=0;i<4;i++){
    const start=i*tau/4+.242;
    for(const [a,b,n] of [[0,.252,2],[.252,tau/4,9]]){
      p.patch(a===0?'chalk':'signal',n,7,(u,v)=>section(start+mix(a,b,u),v*tau));
    }
    const pt=(t:number,r:number):Vec3=>[r*Math.cos(t),h+.732+r*Math.sin(t),.227];
    const tip=start+.127;
    beam('rope',pt(tip,.378),pt(tip+.75,.492),.028,5);
    beam('rope',pt(tip+.75,.492),pt(tip+tau/4,.378),.028,5);
  }
}

export function quayLamp(p:Plot,x:number,y:number,z:number,h=4.6){
  p.taper('silver',[x,y,z],[x,y+h,z],.182,.097,9);
  p.pole('zinc',x,z,y,y+.47,.245,9);
  p.pole('light',x,z,y+h-.013,y+h+.703,.093,8);
  p.pole('steel',x,z,y+h+.701,y+h+.748,.126,8);
}

function bitt(p:Plot,x:number,z:number,yaw:number){
  const {box,pole}=facade(p,x,z,yaw);
  box('liner',0,deck+.067,0,.939,.129,.584);
  for(const sign of [-1,1]){
    pole('ink',sign*.217,0,deck+.118,deck+.427,.255,9);
    pole('oxide',sign*.217,0,deck+.414,deck+.492,.337,10);
    box('ink',sign*.217,deck+.491,0,.228,.039,.247);
    for(const side of [-1,1])pole('steel',sign*.388,.209*side,deck+.132,deck+.178,.056,6);
  }
}

function wall(p:Plot,a:Point,b:Point,ha:number,hb:number){
  const A=(h:number)=>height(a,ha+h),B=(h:number)=>height(b,hb+h);
  p.quad('oxide',A(-.29),B(-.29),B(-.203),A(-.203));
  p.quad('weathered',A(-.203),B(-.203),B(-.041),A(-.041));
  p.quad('liner',A(-.041),B(-.041),B(0),A(0));
  p.beam('zinc',A(-.018),B(-.018),.051,4,.052);
}

// Slim expansion joints and plank courses follow the structure. Unlike the
// concrete pile caps, the gangway slopes gently up from the open square.
function panels(p:Plot,a:Point,b:Point,c:Point,d:Point,h0:number,h1:number){
  const n=Math.ceil(length(a,d)/.323);
  const l=(s:number)=>height(between(a,d,s),mix(h0,h1,s));
  const r=(s:number)=>height(between(b,c,s),mix(h0,h1,s));
  for(let i=0;i<n;i++){
    const u=i/n,v=(i+.958)/n,w=(i+1)/n;
    p.quad(i%17===1?'plank':i%4===0?'rose':'ash',l(u),r(u),r(v),l(v));
    p.quad(i%19===0?'zinc':'oxide',l(v),r(v),r(w),l(w));
  }
}

function bent(p:Plot,a:Point,b:Point,y:number){
  const yaw=heading(a,b);
  p.stick('weathered',a,b,y-.378,.231,.616);
  for(const t of [.08,.91]){
    const [x,z]=between(a,b,t);
    p.box('weathered',x,(y-1.591)/2,z,.582,y+.747,.496,yaw);
    p.box('oxide',x,-.385,z,.602,.326,.521,yaw);
    p.box('liner',x,y-.509,z,.729,.153,.594,yaw);
  }
}

type Link={north:Point;south:Point;entry:Point;exit:Point;from:number;to:number};
const links:Link[]=[
  {north:[246.13,67.98],south:[247.58,75.29],entry:[269.95,63.56],exit:[270.53,70.31],from:19.9,to:34.47},
  {north:[256.35,123.35],south:[258.52,130.22],entry:[280.3,118.09],exit:[280.79,125.52],from:75.39,to:90.53},
];

function approach(p:Plot,{north,south,entry,exit,from,to}:Link){
  const a=at(from),b=at(to);
  // For a land-to-river strip, north is to the left, south to the right.
  panels(p,north,south,exit,entry,plaza,deck);
  panels(p,entry,exit,b,a,deck,deck);
  for(const f of [.3,.578,.91]){
    bent(p,between(north,entry,f),between(south,exit,f),mix(plaza,deck,f));
  }
  for(const [u,v,ha,hb] of [
    [entry,north,deck,plaza],[south,exit,plaza,deck],[a,entry,deck,deck],[exit,b,deck,deck],
  ] as const){
    wall(p,u,v,ha,hb);
    // Rails are defined from inland looking outward: their posts lean
    // over the water and leave the full deck width passable.
    cableRail(p,v,u,hb,ha);
  }
  p.stick('steel',north,south,plaza+.019,.052,.216);
  p.stick('liner',entry,exit,deck+.018,.042,.128);
}

// Low berths project from the river edge of the wharf. They are deliberately
// shallow and evenly spaced so the main deck, its rails and the water opening
// remain legible from above and from the promenade.
function outerBerths(p:Plot) {
  const a=heading(sea,outer);
  for(const [index,t] of [.21,.52,.83].entries()) {
    const edge=between(sea,outer,t),width=index===1?4.18:3.72,depth=index===1?4.08:3.62;
    const plan:Plan=[
      offset(...edge,a,-width*.5,-.34),
      offset(...edge,a,width*.5,-.34),
      offset(...edge,a,width*.5,-depth),
      offset(...edge,a,-width*.5,-depth),
    ];
    p.slab('weathered',plan,deck-.56,deck-.3);
    p.slab('plank',plan,deck-.3,deck-.13);
    p.stick('lip',plan[3],plan[2],deck-.07,.12,.216);
    cableRail(p,plan[0],plan[3],deck+.015);
    cableRail(p,plan[1],plan[2],deck+.015);
    cableRail(p,plan[2],plan[3],deck+.015);
    for(const u of [-width*.31,width*.31]) {
      const [x,z]=offset(...edge,a,u,-depth+.28);
      p.pole('precast',x,z,deck-.84,deck-.28,.3,8);
      p.pole('ink',x,z,deck-.12,deck+.46,.14,8);
      p.box('zinc',x,deck+.47,z,.2,.074,.2,a);
    }
    if(index===1) {
      const [sx,sz]=offset(...edge,a,0,-.96);
      slattedSeat(p,sx,deck-.13,sz,2.72,a+Math.PI,true);
      const [lx,lz]=offset(...edge,a,0,-depth+.38);
      quayLamp(p,lx,deck-.12,lz,4.48);
      const [rx,rz]=offset(...edge,a,width*.36,-depth+.24);
      rescue(p,rx,deck-.12,rz,a+Math.PI);
    }
  }
}

export function riverPier(p:Plot){
  p.paint('weathered',0x887867,.173,.782,.025);
  p.paint('oxide',0x674332,.34,.746,.017);
  p.paint('ash',0xa17760,.063,.748,.03);
  p.paint('rose',0x996f5b,.045,.766,.032);
  // The rectangle is skewed by the survey. The boards span the short axis.
  panels(p,sea,shore,inner,outer,deck,deck);
  const edges:Plan=[shore,inner,outer,sea,shore];
  for(let i=1;i<edges.length;i++)wall(p,edges[i-1],edges[i],deck,deck);
  for(const [a,b] of [[sea,outer],[outer,inner],[inner,at(links[1].to)],
      [at(links[1].from),at(links[0].to)],[at(links[0].from),shore],[shore,sea]]){
    cableRail(p,a,b,deck);
  }
  for(let i=0;i<19;i++){
    const t=(i+.283)/18.566;
    const a=between(shore,inner,t),b=between(sea,outer,t);
    bent(p,a,b,deck);
    if(i%3===0){
      const [x,z]=between(a,b,.911);
      bitt(p,x,z,heading(sea,outer));
    }
    if(i%5===2){
      const [x,z]=between(a,b,.844);
      rescue(p,x,deck,z,heading(sea,outer));
    }
    if(i%5===0){
      const [x,z]=between(a,b,.713);
      quayLamp(p,x,deck,z);
    }
    if(i%4===1&&i!==5&&i!==13){
      const [x,z]=between(a,b,.19);
      slattedSeat(p,x,deck,z,3.214,heading(inner,shore),true);
    }
  }
  for(const link of links)approach(p,link);
  outerBerths(p);
  waterfront(p);
}


function overlook(p:Plot,plants:Plants){
  // A wide planted sill on the triangular knuckle. The corner leaves
  // the southeast crossing and the seaward sightline unobstructed.
  const bed:Plan=[[271.48,164.34],[276.39,165.11],[281.79,172.92],
    [281.76,185.25],[276.26,192.19],[270.05,192.45],[267.21,176.87]];
  p.slab('liner',bed,plaza-.038,plaza+.324);
  p.slab('verge',bed.map(pt=>between([274,178],pt,.964)),plaza+.312,plaza+.392);
  p.line('steel',bed,plaza+.379,.092,.124,true);
  for(const [x,z] of [[274.69,168.1],[270.46,175.72],[278.5,179.87],[274.08,187.53]]){
    plants.tree('lime',x,plaza+.381,z,4.16+p.random()*1.138,1.659+p.random()*.618,false,true);
  }
  for(let i=0;i<711;i++){
    const t=p.random()*tau,r=Math.sqrt(p.random());
    const x=274.51+5.737*Math.sin(t)*r,z=178.88+11.044*Math.cos(t)*r;
    const w=.382+.466*p.random(),h=.476+.163*Math.sin(2*x)+.25*p.random();
    plants.tuft(i%27===0?leaf.pink:i%4===1?leaf.panicle:leaf.silver,x,plaza+.377,z,w,h,2);
  }
  for(const [x,z] of [[264.67,173.83],[265.59,183.43],[265.87,187.51]]){
    slattedSeat(p,x,plaza,z,3.315,1.531,true);
  }

}

function waterfront(p:Plot){
  const plants=new Plants(p);
  overlook(p,plants);
  for(let j=1;j<=8;j++){
    if(j===2)continue; // Keep the southern approach open.
    const a=quay[j-1],b=quay[j];
    p.stick('lip',a,b,plaza,.181,.683);
    p.stick('limestone',a,b,plaza+.091,.061,.692);
    cableRail(p,a,b,plaza+.119);
  }
  const run:Plan=[
    [245.5,80],[247.85,93.17],[251.62,114.13],[253.11,122.76],[255.16,130.82],
    [260.38,144],[261.32,148],[261.98,154.24],[261.79,160.17],
  ];
  p.paint('running-track',0xb96859,0,.842,.024);
  const heightAt=(v:number)=>plaza+.063*Math.min(1,Math.max(0,(v-80)/8),(160.17-v)/6)+.018;
  const track=(side:number)=>run.map(([x,z],i)=>{
    const a=i>0?heading(run[i-1],run[i+1]??run[i]):0;
    const [u,v]=i===0?[x+side,z]:offset(x,z,a,0,-side);
    return [u,heightAt(z),v] as Vec3;
  });
  for(const [a,b,k] of [[-1.62,-1.5,'liner'],[-1.5,-1.444,'chalk'],
      [-1.444,1.444,'running-track'],[1.444,1.5,'chalk'],[1.5,1.62,'liner']] as const){
    const left=track(a),right=track(b);
    for(let i=1;i<left.length;i++)p.quad(k,left[i-1],left[i],right[i],right[i-1]);
  }
  for(const s of [-1,1]){
    const a=track(s*1.62),b=track(s*2.09);
    for(let i=1;i<a.length;i++){
      const u:Vec3=[b[i-1][0],plaza,b[i-1][2]],v:Vec3=[b[i][0],plaza,b[i][2]];
      if(s>0)p.quad('granite-pavers',a[i-1],a[i],v,u);
      else p.quad('granite-pavers',u,v,a[i],a[i-1]);
    }
  }
  for(const [x,z] of [[244.7,94.44],[248.29,111.71],[257.17,146.14],
      [256.58,173],[257.56,203.78],[259.46,224.17],[260.96,252.08]]){
    quayLamp(p,x,plaza,z,5.096);
  }
  plants.flush();
}
