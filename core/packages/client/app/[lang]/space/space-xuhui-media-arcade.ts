import type { Plan } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';
import { Plants } from './space-xuhui-botany';
import { between, cubic, mix, plaza, right } from './space-xuhui-survey';
import { guard, mediaFinishes, planter } from './space-xuhui-media-bays';
import { ribbon } from './space-xuhui-media-ribbon';
import { gardenLevel } from './space-xuhui-media-campus';
import { shops } from './space-xuhui-media-shops';

const g=gardenLevel;
function gallery(p:Plot) {
  const rim:Plan=[
    [-262.15,454],[-256.491,452.933],[-244.249,452.882],
    [-230.34,454.46],[-217.971,451.238],[-154.744,451.143],
    ...cubic([-153.588,451.14],[-151,451.27],[-150.686,456.541],[-150.571,460.42],5),
    [-150.544,463.441],[-154.32,463.51],
    [-155.141,468.828],[-159.183,474.46],
    [-149.784,480.028],[-168.79,503.57],[-183.793,486.931],
    [-190.551,490.217],[-181.612,507.71],[-252.351,506.47],
    [-241.65,494.37],[-246.757,492.674],[-260.174,502.5],[-262.154,464],
  ];
  // The concave court is left open all the way down to grade. The
  // remaining terrace joins the three oblique shops to the office lobby.
  const court:Plan=[
    [-234.02,461.827],[-219.92,461.827],
    [-204.17,462.273],[-184.31,462.273],[-175.429,468.537],[-176.37,471.669],
    [-186.19,480.21],[-233.831,479.612],
  ];
  // Cut the deck into four simple polygons around the opening. A single
  // top surface avoids a second coplanar landing at the shop thresholds.
  const parts:Plan[]=[
    [...rim.slice(0,13),...court.slice(0,5).reverse()],
    [...rim.slice(12,17),court[6],court[5],court[4]],
    [...rim.slice(16,20),court[7],court[6]],
    [...rim.slice(19),rim[0],court[0],court[7]],
  ];
  for(const points of parts){
    p.slab('liner',points,g-1.16,g-.821);
    p.slab('precast',points,g-.844,g-.191);
    p.slab('granite-pavers',points,g-.201,g);
  }
  for(const path of [rim.slice(0,5),rim.slice(5,13),rim.slice(13),court.slice(1,3),[...court.slice(3),court[0]]]){
    guard(p,path,g);
    p.line('honey',path,g-.283,.198,.092);
  }
  for(const [x,z] of [
    [-260.847,463.534],[-244.029,460.576],[-227.914,459.238],[-220.177,458.86],
    [-204.05,458.862],[-190.608,458.012],[-175.273,459.114],[-155.64,460.02],
    [-171.182,470.808],[-185.514,484.353],[-237.324,487.995],
  ]){
    p.pole('precast',x,z,plaza-.071,g-1.141,.916,10);
    p.pole('brushed',x,z,g-1.761,g-1.124,1.027,10);
    p.pole('honey',x,z,g-1.899,g-1.733,.943,10);
  }
  const connection:Plan=[[-273.65,454],rim[0],rim.at(-1)!,[-273.63,464]];
  p.slab('liner',connection,g-1.32,g-.964);
  p.slab('precast',connection,g-.968,g-.164);
  p.slab('granite-pavers',connection,g-.189,g);
  for(const path of [connection.slice(0,2),connection.slice(2)]){
    guard(p,path,g);
    p.line('honey',path,g-.312,.183,.117);
  }
  p.strip('champagne',[[-273.65,459],[-263,459],[-230,457.42],[-160,457.33]],g+.019,.324);
}

function steps(p:Plot,x:number,z:number,depth:number,w:number,seating:boolean) {
  const n=44,h=(g-plaza)/n;
  const landings=new Set([14,29]);
  const d=(depth-2.94)/(n-landings.size);
  let run=0;
  for(let i=0;i<n;i++){
    const width=landings.has(i)?1.47:d;
    const t=z+run+width/2,y=g-i*h;
    p.box('precast',x,(y+plaza)/2-.027,t,w,y-plaza+.054,width+.001);
    if(i%4===0)p.box('honey',x,y-.093,t+width*.5,w-.079,.057,.038);
    if(seating&&i%3===0){
      for(const side of [-1,1]){
        p.box('brushed',x+side*(w*.34),y+.123,t,w*.281,.226,width);
        p.box('teak',x+side*(w*.34),y+.269,t,w*.289,.076,width+.071);
      }
    }
    run+=width;
  }
  for(const offset of [1-w/2,0,w/2-1]){
    const u=x+offset;
    if(offset!==0&&seating)continue;
    p.beam('brushed',[u,g+1,z],[u,plaza+1,z+depth],.071,6);
    for(let i=0;i<=10;i++){
      const t=i/10,y=mix(g,plaza,t);
      p.pole('brushed',u,z+depth*t,y-.284,y+1.027,.094,5);
    }
  }
}

function gardens(p:Plot,plants:Plants) {
  for(const [x,z,w,d,n,h,a] of [
    [-245.079,459.873,11.61,2.231,2,4.22,-.094],
    [-210.789,459.654,9.017,2.038,1,4.16,0],
    [-164.353,458.767,12.279,1.934,2,4.03,0],
    [-159.174,470.016,6.434,2.414,1,4.1,-.67],
    [-177.733,476.433,8.491,1.881,2,4.24,-.664],
    [-242.454,489.731,6.132,2.122,1,4.87,-.73],
    [-200.074,481.94,8.102,2.173,2,4.522,.016],
  ])planter(p,plants,x,g,z,w,d,n,h,a);
  for(const [x,z,w,d,n,h,a] of [
    [-205.684,480.951,8.278,2.367,1,4.842,0],
    [-255.537,504,7.92,3.14,1,5.447,.056],
    [-176.57,501.873,10.334,2.019,2,4.356,.027],
    [-148.98,493.883,17.921,3.602,3,5.816,right+.32],
    [-136.799,442.178,9.37,3.131,2,6.437,right+.109],
    [-208.113,468.634,8.217,2.31,1,4.513,right],
  ])planter(p,plants,x,plaza,z,w,d,n,h,a);
  for(const [x,z] of [[-217.499,458.358],[-176.471,458.467],[-202.964,481.597]])p.bench(x,g,z,-.038,2.577);
  for(let j=0;j<7;j++){
    const [x,z]=between([-260.17,456.478],[-153,455.816],j/6);
    p.pole('liner',x,z,g,g+.83,.164,6);
    p.pole('honey',x,z,g+.83,g+.99,.168,6);
  }
}

export function arcade(p:Plot){
  mediaFinishes(p);
  const plants=new Plants(p);
  gallery(p);
  steps(p,-226.97,461.827,17.789,14.1,false);
  steps(p,-194.24,462.273,17.699,19.86,true);
  shops(p,plants);
  gardens(p,plants);
  ribbon(p);
  plants.flush();
}
