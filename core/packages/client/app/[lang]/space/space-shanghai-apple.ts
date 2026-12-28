import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import {
  block, front, length, localFace, onFace, panel, ribbon, wall, type Face, type Lot, type Plan,
} from './space-shanghai-block';
import { azimuth, circleArc, mouth, plazaOrigin, radius, rim, section, throat, topStep } from './space-shanghai-ifc-court';
import { architecturalGlass, reflectivePool } from './space-shanghai-glass';
import { curtain } from './space-shanghai-curtain';
import { masonry } from './space-shanghai-masonry';
import { plantMaterial, tree } from './space-shanghai-planting';
import { paving } from './space-shanghai-plaza';
import { ifcForecourt } from './space-shanghai-ifc-forecourt';

const TAU=Math.PI*2, deg=Math.PI/180;
const street=.024, court=street-5, retail=court-5.08;
const centre=localFace(0,0,azimuth-Math.PI/2);
const arc=(inner:number,outer:number,lo:number,hi:number,n:number):Plan=>[
  ...circleArc(outer,lo,hi,n),...circleArc(inner,hi,lo,n),
];
function dish(g:CityGeometry,r:number,y:number,h:number,m:THREE.Material,hole=0,n=72) {
  const ring=(r:number)=>circleArc(r,0,TAU,n).slice(0,-1);
  g.extrude({points:ring(r),holes:hole?[ring(hole)]:[]},y-h,h,m);
}
const xyz=(path:Plan,y:number):Vec3[]=>path.map(([x,z])=>[x,y,z]);
function run(g:CityGeometry,line:Vec3[],width:number,m:THREE.Material,depth=width) {
  for(let i=1;i<line.length;i++)g.beam(line[i-1],line[i],width,m,depth);
}

export type ShopKit=Record<'clear'|'steel'|'light'|'edge'|'ivory'|'teak'|'border'|'stone'|'dark'|
  'lit'|'curtain'|'frame'|'pool'|'boxwood'|'bark'|'leaves'|'granite'|'glow'|'gold'|'red',THREE.Material>;

export function applePudong(lots:Lot,material:MaterialFactory,font:Font,roads:ShanghaiRoad[]) {
  const {g,finish,group}=block('Pudong glass pavilion',plazaOrigin,lots,material);
  const kit:ShopKit={
    clear:architecturalGlass(finish('low iron glass',0x99bdc3,.43,.118,.001)),
    curtain:curtain(finish('arcade windows',0x506368,.388,.19,.001),'foyer'),
    steel:finish('brushed steel',0xbfc9cc,.698,.281,.129),
    light:finish('opal emblem',0xfffdf6,.076,.246,1.851),
    edge:finish('laminated edges',0x85a59d,.46,.22,.26),
    ivory:finish('pale granite',0xc3c3b8,.057,.62,.16),
    teak:finish('slatted teak',0xaa714d,.018,.68,.212),
    border:finish('verde granite',0x6a7471,.081,.47,.18),
    stone:masonry(finish('grey limestone',0xb8b7ac,.056,.717,.156)),
    dark:finish('graphite',0x334044,.181,.541,.078),
    lit:finish('shelf lighting',0xffdeb6,.045,.373,1.237),
    frame:finish('dark bronze',0x474436,.346,.471,.043),
    glow:finish('inset dots',0xffc26c,.117,.261,1.567),
    pool:reflectivePool(finish('shallow basin',0x286878,.471,.132,.001)),
    boxwood:finish('leaf beds',0x315338,.019,.831,.049),
    bark:finish('tree bark',0x584639,.041,.821,.066),
    leaves:plantMaterial(finish('broadleaf sprays',0xffffff,0,.81,.038)),
    gold:finish('gold leaf',0xffd382,.589,.301,.781),
    red:finish('vermilion',0xe54018,.179,.313,.845),
    granite:paving(finish),
  };
  const {steel,stone,clear,lit,ivory,curtain:glass,dark}=kit;
  // Only the small stairwell passes through the sunken paving. The 35 m
  // diameter circle in the map belongs to the plaza, not the glass drum.
  const floor:Plan=[...rim,section(17.75,-throat),section(17.75,throat)];
  const opening=circleArc(2.836).slice(0,-1);
  g.extrude({points:floor,holes:[opening]},court-.313,.313,ivory);
  for(let i=0;i<24;i++){
    const angle=i*TAU/24;
    const joint=arc(9.93,17.34,angle-.0012,angle+.0012,1);
    g.extrude({points:joint},court-.047,.061,dark);
  }
  for(const r of [10.28,13.71,16.57])dish(g,r,court+.019,.084,dark,r-.038,96);
  for(let i=0;i<rim.length-1;i++){
    const a=rim[i],b=rim[i+1],face=front(b,a);
    const m=(i%11===0 && i!==44) ? stone:glass;
    wall(g,[b,a],court-.053,street-.865,m,undefined,false,i*length(a,b));
    if(i%2===0)panel(g,face,[.089,4.28,.157],[length(a,b)/2,court+2.084,.067],steel);
    panel(g,face,[length(a,b)+.024,.17,.126],[0,court+3.11,.065],steel);
    if(i%4===1)panel(g,face,[.622,.079,.361],[0,street-.944,.193],lit);
  }
  g.extrude({points:arc(radius-.374,radius+.06,mouth,TAU-mouth,90)},street-.891,.891,stone);
  g.extrude({points:arc(radius-.36,radius-.269,mouth,TAU-mouth,90)},street-.912,.029,lit);
  const guard=circleArc(radius-.187,mouth,TAU-mouth,90);
  wall(g,guard,street+.03,street+1.19,clear,undefined,false);
  run(g,xyz(guard,street+1.19),.054,steel);
  run(g,xyz(guard,street+.067),.093,steel);
  for(let j=0;j<guard.length;j+=2){
    const [x,z]=guard[j];
    g.box([.041,1.16,.042],[x,street+.604,z],steel);
  }
  accessibleStairs(g,kit);
  pavilion(g,kit);
  landscape(g,kit);
  ifcForecourt(g,font,roads,kit);
  return group();
}

// The 2024 reconstruction has twelve self-supporting leaves, a retaining
// hoop and a shallow spherical cap. No exposed ribs inside the drum.
function pavilion(g:CityGeometry,kit:ShopKit) {
  const {clear,steel,edge,light,ivory,lit}=kit;
  const radius=4.875,height=12.8,lip=court+height,apex=lip+.32;
  const cap=(radius*radius+.32*.32)/.64;
  const angle=Math.PI/12,bearing=Math.PI/2-azimuth;
  g.add(new THREE.CylinderGeometry(radius,radius,height,132,1,true,bearing+angle,TAU-2*angle),
    clear,[0,court+height/2,0]);
  g.add(new THREE.CylinderGeometry(radius,radius,height-3.04,12,1,true,bearing-angle,angle*2),
    clear,[0,lip-(height-3.04)/2,0]);
  g.add(new THREE.SphereGeometry(cap,144,12,0,TAU,0,Math.asin(radius/cap)),clear,[0,apex-cap,0]);
  const high=(r:number)=>apex-cap+Math.sqrt(cap*cap-r*r);
  for(let i=0;i<12;i++){
    const theta=azimuth-angle+2*angle*i;
    const point=(r:number,h:number):Vec3=>[r*Math.cos(theta),h,r*Math.sin(theta)];
    g.beam(point(radius,court+.019),point(radius,lip),.023,edge,.024);
    const segments=[1.5,2.17,2.84,3.52,4.21,radius];
    run(g,segments.map(r=>point(r,high(r))),.023,edge);
  }
  dish(g,1.516,high(1.5)+.018,.026,edge,1.484);
  dish(g,radius+.037,lip+.047,.099,steel,radius-.052,144);
  const swing=radius*Math.sin(angle), chord=radius*Math.cos(angle);
  for(const side of [-1,1]){
    // Hold both leaves outwards, pivoting the glass, handles and shoes
    // together. The threshold stays level with the original plaza slab.
    const pin=side*swing, turn=-side*78*deg, c=Math.cos(turn), s=Math.sin(turn);
    const door:Face=(u,y,d=0)=>centre(pin+(u-pin)*c-(d-chord)*s,y,chord+(u-pin)*s+(d-chord)*c);
    panel(g,door,[swing-.019,3.021,.041],[side*swing*.5,court+1.521,chord],clear);
    panel(g,door,[swing,.091,.094],[side*swing*.5,court+.063,chord],steel);
    panel(g,door,[.032,3.035,.048],[side*.015,court+1.528,chord],edge);
    panel(g,door,[.039,1.24,.047],[side*.187,court+1.259,chord+.085],steel);
    for(const h of [.719,1.812])panel(g,door,[.051,.049,.136],[side*.187,court+h,chord+.05],steel);
    g.beam(centre(side*.452,court+9.349,0),centre(side*.452,high(.452),0),.019,steel);
  }
  panel(g,centre,[swing*2,.049,.129],[0,court+3.035,chord],steel);
  g.extrude({points:arc(chord,radius+.023,-angle,angle,12)},court+3.018,.033,clear);
  // A milky cutout suspended within the pavilion. Both faces are visible
  // through the curved glass, including the small gap below the leaf.
  brand(g,centre,court+8.67,light);
  dish(g,3.18,retail,.23,ivory);
  // The stair overlooks the LG2 sales floor through the open well.
  dish(g,2.808,retail+.038,.071,lit,2.726);
  g.add(new THREE.CylinderGeometry(1.08,1.08,court+1.036-retail,56,1,true),clear,
    [0,(court+1.036+retail)/2,0]);
  dish(g,1.103,court+1.067,.067,steel,1.044);
  const n=31,rise=(court-retail)/n;
  const spiral:Vec3[]=[];
  for(let j=0;j<=n;j++){
    const a=(28+j*8.75)*deg,b=a+8.75*deg,h=court-j*rise;
    spiral.push([2.744*Math.cos(a+azimuth),h+.072,2.744*Math.sin(a+azimuth)]);
    if(j===n)break;
    g.extrude({points:arc(1.084,2.713,a,b-.001,4)},h-.084,.083,clear);
    // The fritted nosing bridges the 1–3 mm joint at each riser.
    g.extrude({points:arc(1.084,2.713,a-(j ? .0014:0),a+.014,1)},h-.061,.059,edge);
    g.extrude({points:arc(1.081,1.19,a,b-.002,2)},h-.096,.077,steel);
  }
  balustrade(g,spiral,1.048,kit);
  // Retain the first 57 panels of the circular guard. Its two returns
  // enclose a level, walkable glass landing leading to the first tread.
  const guard=circleArc(2.853,46*deg,386*deg,64).slice(0,-7);
  const start=(386-7*340/64-360)*deg;
  g.extrude({points:arc(1.084,2.835,start,28*deg,12)},court-.096,.095,clear);
  balustrade(g,xyz(guard,court+.028),1.014,kit);
  const polar=(r:number,a:number):Vec3=>[r*Math.cos(a+azimuth),court+.028,r*Math.sin(a+azimuth)];
  balustrade(g,[polar(1.084,start),polar(2.853,start)],1.014,kit);
  const join=polar(2.744,28*deg);
  join[1]=spiral[0][1]+1.048-1.014;
  balustrade(g,[polar(2.853,46*deg),polar(2.81,37*deg),join],1.014,kit);
}

function brand(g:CityGeometry,face:Face,y:number,m:THREE.Material) {
  const body=new THREE.Shape();
  body.moveTo(.889,.612);
  body.bezierCurveTo(.566,1.033,.227,.688,0,.698);
  body.bezierCurveTo(-.233,.71,-.717,1.086,-1.061,.406);
  body.bezierCurveTo(-1.388,-.22,-.793,-1.49,-.422,-1.49);
  body.bezierCurveTo(-.191,-1.49,-.116,-1.372,.116,-1.372);
  body.bezierCurveTo(.322,-1.372,.412,-1.491,.565,-1.491);
  body.bezierCurveTo(.8,-1.491,1.082,-1.009,1.167,-.739);
  body.bezierCurveTo(.592,-.502,.525,.246,.991,.505);
  body.lineTo(.889,.612);
  const leaf=new THREE.Shape();
  leaf.moveTo(-.037,.821);
  leaf.bezierCurveTo(-.041,1.149,.213,1.429,.59,1.474);
  leaf.bezierCurveTo(.602,1.139,.284,.802,-.037,.821);
  for(const shape of [body,leaf]){
    const geo=new THREE.ExtrudeGeometry(shape,{depth:.157,bevelEnabled:false,curveSegments:10});
    onFace(g,face,geo.translate(0,y,-.079),m);
  }
}

function balustrade(g:CityGeometry,points:Vec3[],h:number,kit:ShopKit) {
  const high:Vec3[]=points.map(([x,y,z])=>[x,y+h,z]);
  ribbon(g,points,high,kit.clear);
  run(g,high,.052,kit.steel);
  run(g,points,.086,kit.edge);
}

function accessibleStairs(g:CityGeometry,kit:ShopKit) {
  const {ivory,stone,steel,dark,lit,edge}=kit;
  const stairOrigin=17.75,count=34,rise=(street-court)/count;
  const depth=(topStep-stairOrigin-2*1.83)/count;
  let d=stairOrigin;
  const railing:Vec3[]=[centre(0,court+.98,d-.234)];
  for(let j=1;j<=count;j++){
    const h=court+j*rise,width=depth+(j===11||j===23 ? 1.83:0);
    panel(g,centre,[9.524,.269,width+.011],[0,h-.1345,d+width*.5],ivory);
    panel(g,centre,[9.467,.034,.061],[0,h-.018,d+.012],edge);
    if(j%3===1)panel(g,centre,[7.48,.028,.039],[0,h-.082,d-.009],lit);
    if(j===1||j===11||j===23||j===count)railing.push(centre(0,h+1.02,d));
    if((j-1)%4===0||j===11||j===23||j===count){
      g.beam(centre(0,h-.023,d+.085),centre(0,h+1.022,d+.085),.065,steel);
    }
    d+=width;
    if(j===11||j===23||j===count)railing.push(centre(0,h+1.02,d));
  }
  for(const [depth,y] of [[stairOrigin-.234,court],[topStep,street]]){
    g.beam(centre(0,y-.07,depth),centre(0,y+.98,depth),.071,steel);
  }
  run(g,railing,.065,steel);
  for(const side of [-1,1]) {
    run(g,railing.map(([x,y,z])=>[x+centre(side*4.662,0)[0],y,z+centre(side*4.662,0)[2]]),.071,steel);
    for(let j=1;j<railing.length-1;j++) {
      const [x,y,z]=railing[j],off=centre(side*4.662,0);
      g.beam([x+off[0],y,z+off[2]],[x+off[0],y-1.17,z+off[2]],.064,steel);
    }
  }
  for(const s of [-1,1]){
    const start=radius*Math.cos(mouth);
    panel(g,centre,[.194,5.351,topStep-start],[s*(throat+.059),street-2.669,(topStep+start)/2],stone);
    const outer=[centre(s*throat,street,start),centre(s*throat,street,topStep)];
    balustrade(g,outer,1.146,kit);
    const x=s*6.137;
    const flight=[17.75,20.45,21.12,29.89,30.56,topStep];
    const heights=[court,court,court+.116,street-.116,street,street];
    for(const side of [-1,1]){
      const rail=flight.map((v,j)=>centre(x+side*1.121,heights[j]+.132,v));
      balustrade(g,rail,.941,kit);
      run(g,rail.map(([x,h,z])=>[x,h+.965,z]),.093,dark);
      run(g,rail.map(([x,h,z])=>[x,h+.074,z]),.045,lit);
      run(g,flight.map((v,j)=>centre(x+side*1.231,heights[j]-.136,v)),.455,steel,.425);
    }
    for(const [a,b,h] of [[flight[0],flight[1],court],[flight[4],topStep,street]]){
      panel(g,centre,[2.513,.224,b-a],[x,h-.107,(b+a)*.5],steel);
      panel(g,centre,[1.687,.073,.147],[x,h+.003,a+.245],dark);
    }
    const n=28,b=(flight[4]-flight[1])/n;
    for(let j=0;j<n;j++) {
      const y=court+rise*(j+1)*count/n,v=flight[1]+(j+.5)*b;
      panel(g,centre,[2.166,.231,b+.011],[x,y-.115,v],dark);
      panel(g,centre,[2.02,.046,.04],[x,y-.021,v-b/2],steel);
      for(const u of [-.971,.971])panel(g,centre,[.043,.027,b-.042],[x+u,y-.002,v],edge);
    }
  }
}

function landscape(g:CityGeometry,kit:ShopKit) {
  const {boxwood,teak,border,glow,bark,leaves}=kit;
  // Five timber seats, each interrupted by two circular illuminated grates.
  for(let i=0;i<5;i++){
    const mid=(36+72*i)*deg,lo=mid-24.8*deg,hi=mid+24.8*deg;
    const line=arc(6.915,9.57,lo,hi,36);
    g.extrude({points:line},court-.038,.446,border);
    for(let k=0;k<39;k++){
      const a=lo+(hi-lo)*(k+.04)/39,b=lo+(hi-lo)*(k+.96)/39;
      g.extrude({points:arc(6.943,9.551,a,b,1)},court+.403,.073,teak);
    }
    for(const r of [6.911,9.572]) {
      run(g,xyz(circleArc(r,lo,hi,36),court+.138),.042,glow);
    }
    for(const j of [-1,1]){
      const theta=azimuth+mid+j*11.9*deg;
      const x=8.24*Math.cos(theta),z=8.24*Math.sin(theta);
      g.add(new THREE.CylinderGeometry(.684,.684,.058,28),boxwood,[x,court+.481,z]);
      g.add(new THREE.RingGeometry(.684,.732,32).rotateX(-Math.PI/2),glow,[x,court+.513,z]);
      const h=5.487+Math.sin(theta*5)*.188;
      tree(g,[x,court+.505,z],h,1.614,bark,leaves);
    }
  }
}
