import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { bankJoin, bankWest, bendUpper } from './space-shanghai-huabin-longchuan-foot-plan';
import { laneHead, redNorthKey } from './space-shanghai-huabin-longchuan-north-plan';

export const northHallKey='huabinLongchuanNorthHall';
export const hallOrigin:Point=[-6417.97,11446.37],hallYaw=-22.715*Math.PI/180;
const c=Math.cos(hallYaw),s=Math.sin(hallYaw);
export const hallPoint=([u,v]:Point):Point=>[hallOrigin[0]+u*c-v*s,hallOrigin[1]+u*s+v*c];

// The light court facade curves around the staircase. The dark roof
// steps back twice on the rear and projects above the east forecourt.
const corner=Array.from({length:7},(_,i):Point=>[
  -9.831+1.041*Math.cos(i*Math.PI/12),4.325+1.041*Math.sin(i*Math.PI/12),
]);
export const lightHall:Plan=[
  [-40.9,3.236],[-40.9,-10.972],[-1.94,-10.972],[-1.94,2.568],[-8.79,2.568],
  ...corner,[-31.82,5.366],[-31.82,3.236],
];
export const hallLink:Plan=[[-1.94,-4.048],[5.37,-4.048],[5.37,.886],[1.64,.886],[1.64,2.568],[-1.94,2.568]];
export const darkHall:Plan=[
  [5.37,2.512],[5.37,-7.392],[14.91,-7.392],[14.91,-10.883],[40.935,-10.883],
  [40.935,11.048],[25.842,11.048],[25.842,2.512],
];
export const liftFront:Plan=[[-8.61,2.568],[-8.61,-2.79],[-4.119,-2.79],[-4.119,2.568]];
export const lightTop=10.527,darkTop=13.123,connectionTop=6.964,stairTop=14.301;
export const pavilion:Point=[-18.55,10.771],pillarHalf=1.841;
export const screen:Point=[-18.931,14.719],screenLength=7.863;
export const saplings:Plan=[[-13.784,7.512],[-22.821,9.13],[-23.231,13.37],[-3.116,9.114],[7.427,5.202]];
export const stones=[
  [-17.433,15.527,.428],[-16.834,15.347,.267],[-16.127,15.612,.197],[-19.297,15.251,.222],
] as const;

const paved=(...q:Point[])=>q.map(hallPoint);
const onBend=(k:number):Point=>[bankJoin[0]+k*(bendUpper[0]-bankJoin[0]),bankJoin[1]+k*(bendUpper[1]-bankJoin[1])];
const upperEnd=onBend(.385),upperWest:Point=[-6480.25,11453.28];
// Share the junction edges with both adjacent paths. All three walks
// use the same terrain height, so there is no curb across either join.
export function hallGround(approach:Plan){
  const point=(u:number,v:number)=>hallPoint([u,v]);
  const a=point(-12.016,16.908),b=point(-8.893,16.908);
  const paths:Plan[]=[
    [laneHead[0],a,b,laneHead[1]],
    [a,point(-12.016,9.442),point(-6.481,3.937),point(-4.669,6.052),
      point(-8.893,10.411),b],
    paved([-6.481,3.937],[-4.669,6.052],[2.411,6.052],[2.411,2.568],[-5.03,2.568]),
    paved([-12.016,9.47],[-16.969,9.47],[-16.969,9.191],[-20.13,9.191],
      [-20.13,12.351],[-16.969,12.351],[-16.969,12.053],[-12.016,12.053]),
    [point(-8.893,13.84),point(21.486,13.84),point(43.157,16.314),
      approach[2],approach[1],point(42.779,19.385),point(21.343,16.908),b],
    paved([13.663,13.84],[17.549,13.84],[17.549,2.512],[13.663,2.512]),
  ];
  const trees=paved([-50.37,-7.603],[-45.986,.527],[-37.469,7.048],[-26.932,9.684],
    [-24.195,14.409],[-6.306,10.383],[4.271,7.43],[9.664,10.752],[20.421,9.163],
    [26.019,22.267],[34.922,24.636],[44.614,12.792],[51.926,9.351],[46.115,3.728],
    [43.911,-6.254],[46.581,-14.463],[35.249,-16.817],[23.663,-15.554],
    [10.216,22.842],[1.012,21.786],[-5.058,20.642]);
  return {key:northHallKey,points:[bankWest,upperWest,upperEnd,bankJoin],paths,trees};
}

export function redGround([north,south]:Plan[],court:Plan){
  const point=(u:number,v:number)=>hallPoint([u,v]);
  const mix=([x,z]:Point,[u,v]:Point,t:number):Point=>[x+t*(u-x),z+t*(v-z)];
  const head=point(54.83,-42.886),a=point(54.518,-14.174),b=point(52.106,-4.354);
  const paths:Plan[]=[
    [mix(court[2],court[3],.468),point(47.832,6.846),point(48.774,-4.577),
      point(51.263,-14.66),point(51.517,-39.832),point(41.054,-40.531),
      point(-39.127,-42.129),point(-75.612,-41.964),point(-75.623,-45.125),
      point(-39.102,-45.277),point(41.164,-43.67),head,
      a,b,point(51.034,6.606),mix(court[2],court[3],.779)],
    [mix(a,b,.171),south[2],south[1],mix(a,b,.514)],
    [mix(head,a,.071),north[2],north[1],mix(head,a,.197)],
  ];
  const trees=paved([-76.561,-25.127],[-69.113,-19.569],[-60.284,-19.762],
    [-51.754,-19.338],[-42.709,-19.753],[-33.285,-18.825],[-23.038,-19.792],[-14.217,-19.609],
    [-5.527,-18.321],[4.122,-18.275],[13.453,-18.221],[28.519,-18.764],[40.023,-18.224],
    [46.29,-24.041],[46.791,-33.021],[56.578,-29.361],[55.141,2.115]);
  const points=[bankWest,upperWest,upperEnd,onBend(.739),point(-78.883,-48.469),point(-78.592,-13.276)];
  return {key:redNorthKey,points,paths,trees};
}
export function northHallLots(){
  const lots:ShanghaiPolygon[]=[];
  function add(name:string,ring:Plan,height:number){
    const points=ring.map(hallPoint);
    lots.push({id:northHallKey+'/'+name,kind:'building',height,points:[...points,points[0]]});
  }
  function rect(x:number,z:number,r:number,d:number):Plan{
    return [[x-r,z-d],[x+r,z-d],[x+r,z+d],[x-r,z+d]];
  }
  add('west',lightHall,lightTop);
  add('link',hallLink,connectionTop);
  add('east',darkHall,darkTop);
  add('screen',rect(...screen,screenLength/2,.168),1.548);
  saplings.forEach(([x,z],i)=>add('sapling'+i,rect(x,z,.087,.087),2.758));
  stones.forEach(([x,z,r],i)=>add('stone'+i,rect(x,z,r*.749,r*.639),r*1.082));
  for(const u of [-pillarHalf,pillarHalf])for(const v of [-pillarHalf,pillarHalf]){
    add('post'+lots.length,rect(pavilion[0]+u,pavilion[1]+v,.159,.159),2.723);
  }
  return lots;
}
