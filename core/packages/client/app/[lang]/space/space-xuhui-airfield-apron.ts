import type { Plan } from './space-shanghai-block';
import { facade, numberPlate, warningPlacard, wayfindingSign } from './space-xuhui-elements';
import { arc, offset, tau } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { cubic, plaza as y, right } from './space-xuhui-survey';
import { fieldAngle, fieldOrigin, pad, ringDashes, ringLightRadius, rotorStand, towerAngle } from './space-xuhui-airfield-layout';
import { towerPoint } from './space-xuhui-airfield-tower';
import signs from './space-shanghai-inscriptions.json';

// The seven circles in SFAP's vertical photo are not uniformly spaced:
// northern bays are compact and the last bay has a larger turning radius.
export const heading=fieldAngle;
export const ap=(u:number,v:number)=>offset(...fieldOrigin,heading,u,v);
export const mapApron=(plan:Plan)=>plan.map(([u,v])=>ap(u,v));
const stands=[
  [-10.43,11.31,7.26],[-11.05,32.81,7.29],rotorStand,
  [-12.58,77.60,8.45],[-12.5,102,8.52],[-11.6,127.99,8.61],[-12.12,155.15,10.31],
] as const;
const tarmac=y+.023,stripe=tarmac+.023;
// Keep the pedestrian route and the stair onto tank 4 south of the fence.
export const apronEnd=167.238;
const yellow='taxiway',white='threshold',asphalt='airfield';
const [cx,cz,r]=pad;
const letters:Record<number,Plan>={
  1:[[-.35,-.293],[.008,-.668],[.008,.674]],
  2:[[-.418,-.292],[-.345,-.586],[0,-.686],[.343,-.565],[.4,-.299],[.329,-.067],[-.378,.62],[.431,.62]],
  3:[[-.402,-.416],[-.254,-.633],[.19,-.654],[.411,-.43],[.325,-.119],[.036,-.021],[.31,.098],[.41,.394],[.219,.628],[-.206,.628],[-.417,.411]],
  4:[[.193,.679],[.193,-.647],[-.451,.205],[.437,.205]],
  5:[[.389,-.632],[-.32,-.632],[-.408,.002],[-.124,-.12],[.219,-.073],[.402,.137],[.39,.422],[.196,.649],[-.214,.632],[-.421,.416]],
  6:[[.4,-.432],[.215,-.65],[-.159,-.625],[-.372,-.337],[-.384,.375],[-.189,.645],[.213,.65],[.407,.431],[.394,.128],[.164,-.087],[-.178,-.062],[-.38,.159]],
  7:[[-.42,-.641],[.423,-.641],[-.255,.688]],
};

function standPaint(p:Plot) {
  const {box}=facade(p,...fieldOrigin,heading);
  for(const [i,[x,z,size]] of stands.entries()){
    const [u,v]=ap(x,z);
    p.lathe(yellow,u,v,[[size,stripe],[size-.184,stripe]],76);
    const path:Plan=[[x,z],[x+size-.253,z]];
    if(i<6){
      const az=10.44;
      path.push([az-8.13,z]);
      // A quarter-turn leaves every parking circle in the same direction.
      path.push(...cubic([az-8.13,z],[az-3.65,z],[az,z+3.035],[az,z+8.12],14).slice(1));
      path.push([az,i===5?144.892:stands[i+1][1]+8.12]);
    } else path.push([19.896,z]);
    p.strip(yellow,mapApron(path),stripe+.004,.174);
    const px=i===6?9.762:8.162,pz=z+(i===6?0:2.22);
    const tilt=i===6?0:-Math.PI/4;
    box(yellow,px,stripe+.015,pz,2.584,.018,2.593,tilt);
    p.strip('ink',mapApron(letters[7-i].map(([a,b])=>offset(px,pz,tilt+right,a,b))),stripe+.035,.187);
    // Tyre arc and the two parallel rub marks under landing skids.
    const black=arc(x,z,size-.447,-.19,1.363,16);
    p.strip('rubber',mapApron(black),tarmac+.013,.067);
    for(const d of [-1,1]){
      const wear:Plan=[[x-1.78,z+1.021*d],[x-.612,z+d],[x+.61,z+1.023*d],[x+1.85,z+1.026*d]];
      p.strip('rubber',mapApron(wear),tarmac+.008,.093);
    }
    // Low bay plates make the stand sequence readable from the access path.
    const [plateX,plateZ]=ap(x-size*.56,z-size*.34);
    numberPlate(p,plateX,plateZ,stripe+.041,heading,String(i+1),.67,.53);
  }
  // Sweep from the stand line onto the circular touchdown neck.
  p.strip(yellow,mapApron(cubic([10.44,144.886],[10.44,150.08],[13.884,155.15],[20.236,155.15],20)),stripe+.006,.189);
  p.strip(yellow,mapApron([[20.114,155.15],[44.99,155.15],[cx-10.705,cz+.408]]),stripe+.008,.19);
}

function apronSigns(p:Plot) {
  const [entryX,entryZ]=ap(-24.92,29.28);
  wayfindingSign(p,entryX,entryZ,tarmac+.035,heading+right,
    signs.xuhuiApronEntry,signs.xuhuiApronEntryEn,3.16,1.08);
  const [padX,padZ]=ap(28.38,173.08);
  wayfindingSign(p,padX,padZ,tarmac+.035,heading,
    signs.xuhuiHelipad,signs.xuhuiHelipadEn,2.48,.91);
  const [fenceX,fenceZ]=ap(-27.32,36.22);
  warningPlacard(p,fenceX,fenceZ,tarmac+.035,heading+right,
    signs.xuhuiNoEntry,signs.xuhuiNoEntryEn,3.48,.82);
}

function touchdown(p:Plot){
  const [x,z]=ap(cx,cz);
  p.lathe(white,x,z,[[10.778,stripe],[10.495,stripe]],96);
  for(let i=0;i<ringDashes;i++){
    const a=tau*i/ringDashes;
    // Leave breaks at the two flared lead-in lines.
    const t=(a+heading+.044+tau)%tau;
    if(t>Math.PI*1.298 && t<Math.PI*1.702)continue;
    p.lathe(white,x,z,[[18.789,stripe],[18.513,stripe]],3,a,a+.0885);
    if(i%3===0){
      const sx=x+ringLightRadius*Math.sin(a),sz=z+ringLightRadius*Math.cos(a);
      p.box('liner',sx,stripe-.012,sz,.297,.074,.289,-a);
      p.pole('steel',sx,sz,stripe+.015,stripe+.072,.216,8);
      p.pole('edge-green',sx,sz,stripe+.064,stripe+.116,.174,8);
      p.box('edge-green',sx,stripe+.116,sz,.12,.029,.12,-a);
    }
  }
  const mark=(plan:Plan,w:number)=>p.strip(white,mapApron(plan.map(([q,h])=>[cx+q,cz+h])),stripe+.008,w);
  // White triangular frame and H insert visible from above.
  for(let i=0;i<3;i++){
    const a=-right+tau*i/3,b=a+tau/3;
    const vertex=(t:number,r:number):[number,number,number]=>{
      const [u,v]=ap(cx+r*Math.cos(t),cz+r*Math.sin(t));
      return [u,stripe+.012,v];
    };
    p.quad(white,vertex(a,5.51),vertex(a,4.086),vertex(b,4.086),vertex(b,5.51));
  }
  for(const d of [-1,1]){
    mark([[d*1.04,-1.203],[d*1.04,1.469]],.429);
    const plan=cubic([32.42,cz+d*6.19],[45.496,cz+d*6.24],[49.581,cz+d*4.822],[55.859,cz+d*10.933],19);
    p.strip(yellow,mapApron([[25.05,cz+d*6.19],...plan]),stripe,.287);
  }
  mark([[-1.03,.12],[1.03,.12]],.454);
}

function apronDeck(p:Plot) {
  p.surface(asphalt,'asphalt',0x585b61,.038,.812,.003);
  p.paint(yellow,0xf6b73d,.11,.66,.097);
  p.paint(white,0xf2f2e6,.08,.81,.198);
  p.paint('rubber',0x46484b,.03,.802,.004);
  p.paint('edge-green',0x42cbac,.158,.329,4.137);
  const bulb=arc(cx,cz,r,Math.PI+.701,3*Math.PI-.701,77);
  const neck=cz-11.836,back=cz+11.835;
  const plan:Plan=[[-25,0],[24.82,0],[24.82,neck],
    ...cubic([35.831,neck],[48.077,neck],[48.173,cz-9.643],bulb[0],13),...bulb.slice(1),
    ...cubic(bulb[bulb.length-1],[47.645,cz+10.831],[46.193,back],[35.491,back],13).slice(1),
    [24.82,back],[24.82,apronEnd],[-26.631,apronEnd]];
  p.slab(asphalt,mapApron(plan),y-.13,tarmac);
  p.strip(yellow,mapApron([[24.338,neck+.043],[24.338,.426],[-24.519,.426],[-26.136,apronEnd-.43],[24.338,apronEnd-.43],[24.338,back-.044]]),stripe,.318);
  p.strip('precast',mapApron([[26.583,-7.162],[26.583,172.6],[29.756,175.837]]),tarmac+.004,3.174);
  p.strip('precast',mapApron([[26.551,-3.325],[36.72,-14.416]]),tarmac+.006,1.29);
  // White inset guide outside the circular FATO, with a diagonal gate
  // on the river side. The line ends clear of the museum promenade.
  p.strip('sand-pavers',mapApron([[28.326,125.441],[70.541,125.441],[84.39,125.982],[90.843,129.781]]),tarmac+.011,1.112);
  for(let i=0;i<10;i++){
    const [x,z]=ap(19.201,6.331+i*16.941);
    p.box('liner',x,stripe-.021,z,.565,.052,.337,heading);
    p.box('steel',x,stripe+.009,z,.409,.013,.281,heading);
  }
  standPaint(p);
  touchdown(p);
}

function grass(p:Plot){
  // Match the tank roof retaining walls and existing Longteng Avenue
  // pavement, with enough overlap below grade to hide the road edge.
  const edge:Plan=[
    [-39.62,-63.874],[-37.652,-76.23],[-35.308,-92.21],[-32.139,-107.54],[-28.185,-123.71],
    [-24.136,-138.147],[-17.344,-158.593],[-9.567,-178.62],[2.744,-206.873],[10.643,-224.997],
    [168.535,-225],[187.7,-138],[196.226,-108.929],[199.42,-93.171],[199.626,-84.406],[218.04,.491],[220.13,9.73],[208.621,3.78],[170.039,11.976],
    [140.67,16.04],[117.941,20.79],[117.92,-9.918],[82.124,-11.396],
    [15.947,-18.803],[15.885,-63.849],
  ];
  p.slab('turf',edge,y-.33,y-.071);
  // Concrete apron around the red tower, narrower at the river wing.
  const court:Plan=[[-5.59,-20.13],[16.114,-20.13],[16.151,-14.7],[23.761,-14.7],[23.761,-.518],
    [25.601,-.512],[25.601,11.792],[19.867,14.9],[19.861,24.677],[-5.783,24.677],[-5.783,-13.039]];
  p.slab('granite-pavers',court.map(([x,z])=>towerPoint(x,z)),y-.117,y+.036);
  // Flared mouths of the two access lanes and the small rectangular
  // stand north of the tower. The narrow path runs continuously past all three.
  const south:Plan=[
    ...cubic([27.938,95.145],[28.034,98.526],[30.384,100.84],[33.216,100.074],10),
    [45.674,95.761],[47.322,100.414],
    ...cubic([33.562,104.712],[29.732,105.993],[28.117,108.193],[28.104,111.517],10)];
  const north:Plan=[
    ...cubic([27.967,52.563],[28.37,57.281],[31.386,61.604],[35.478,63.72],10),
    [36.551,66.491],[37.106,71.846],[32.978,66.472],[28.014,64.288]];
  const turnout:Plan=[[27.824,19.361],[33.417,24.562],[46.897,24.562],
    [46.897,38.37],[33.312,38.37],[27.824,44.939]];
  for(const plan of [south,north,turnout])p.slab('precast',mapApron(plan),y-.12,y+.052);
  for(const s of [27.194,33.098])p.strip('chalk',mapApron([[34.571,s],[46.216,s]]),y+.073,.086);
  for(const z of [27.412,32.883,37.415]){
    const [x,v]=ap(46.512,z);
    p.box('liner',x,y+.144,v,.244,.179,.261,heading);
    p.pole('signal',x,v,y+.192,y+.812,.139,7);
    p.band('chalk',x,v,.073,y+.633,.014,.143,7);
  }
  for(let i=0;i<12;i++){
    const path:Plan=[towerPoint(-5.28+2.176*i,19.721),towerPoint(-5.28+2.176*i,24.59)];
    p.strip('chalk',path,y+.051,.088);
    if(i===11)continue;
    const [x,z]=towerPoint(-4.207+2.176*i,23.941);
    p.box('liner',x,y+.134,z,1.409,.182,.18,towerAngle);
  }
}

export function airApron(p:Plot){
  grass(p);
  apronDeck(p);
  apronSigns(p);
}

