import type { Material } from 'three';
import type { Plan, Point } from './space-shanghai-block';
import { tree } from './space-shanghai-planting';
import { court, depth, half, type Customs } from './space-shanghai-qichang-customs-kit';

// Both courts are set back from the loop of way 967274420. The north
// drive ends just before the narrow path inside the Dongfang Road wall.
const limit=-14.847,top=-26.632,east=12.01;
const planterX=-.626,planterZ=-20.969;
function paving(k:Customs) {
  const {m,slab,g}=k;
  const pave=(mat:Material,points:Plan,y=court)=>{
    g.extrude({points},.046,y-.046,mat);
  };
  // A single U-shaped paving wraps the head of the service lane.
  pave(m.flags,[[limit,top],[7.839,top],[7.839,-15.91],[-13.782,-15.91],[-13.782,-11.32],
    [9.771,-11.32],[east,-9.371],[east,-depth],[-half,-depth],[-half,depth],[east,depth],[east,11.18],[limit,11.18]]);
  slab(m.flags,half,east,.047,court,-depth,depth);
  pave(m.flags,[[limit,11.18],[east,11.18],[east,28.217],[8.184,32.326],[limit,32.326]]);
  // Lawn and a path aligned with the offset rear door.
  pave(m.grass,[[-12.717,13.523],[3.761,13.523],[3.761,27.873],[-12.717,27.873]],court+.028);
  pave(m.grass,[[5.616,13.52],[10.28,13.52],[10.28,27.3],[9.41,27.88],[5.616,27.88]],court+.027);
  for(const x of [-12.847,5.487,3.884,10.398])slab(m.coping,x-.064,x+.062,court-.011,court+.062,13.46,x<6?27.94:27.267);
  for(const z of [13.451,27.946]){
    slab(m.coping,-12.874,3.916,court-.017,court+.062,z-.067,z+.068);
    slab(m.coping,5.482,z>20?9.413:10.442,court-.019,court+.061,z-.067,z+.068);
  }
  // The paver inlays follow the concentric tree bed of the arrival court.
  for(const r of [2.816,3.066,4.314,4.471]){
    k.turn(m.inset,planterX,planterZ,[[r+.093,court+.006],[r,court+.006]],48);
  }
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6,s=Math.sin(a),c=Math.cos(a);
    const p=(r:number,w:number):[number,number,number]=>[planterX+r*c-w*s,court+.0075,planterZ+r*s+w*c];
    k.batch(m.inset).quad(p(3.159,-.048),p(3.159,.048),p(4.31,.048),p(4.31,-.048));
  }
  for(const x of [-10.252,-8.564,5.617,7.277])slab(m.inset,x-.046,x+.046,court-.001,court+.005,top+.05,-15.999);
  k.turn(m.stone,4.665,16.68,[[2.61,court+.003],[2.61,court+.064],[0,court+.064]],36);
  k.turn(m.coping,4.665,16.68,[[2.43,court+.067],[2.318,court+.067]],36);
}

function urn(k:Customs,x:number,z:number,u:number,closed=false) {
  const {turn,slab,m}=k;
  for(const [half,a,b] of [[.354,court-.012,court+.102],[.305,court+.095,u-.117],[.338,u-.128,u-.076],[.373,u-.078,u]])
    slab(m.stone,x-half,x+half,a,b,z-half,z+half);
  for(const s of [-1,1]){
    slab(m.coping,x-.208,x+.208,court+.208,u-.227,z+s*.316-.015,z+s*.316+.015);
    slab(m.stone,x-.173,x+.173,court+.241,u-.261,z+s*.334-.008,z+s*.334+.008);
  }
  const profile:Point[]=[[.18,u],[.184,u+.06],[.107,u+.093],[.095,u+.197],[.206,u+.252],
    [.247,u+.366],[.248,u+.443],[.288,u+.472],[.288,u+.536]];
  if(closed)profile.push([.155,u+.628],[.067,u+.687],[.081,u+.737],[0,u+.794]);
  else profile.push([.237,u+.534],[.213,u+.452],[0,u+.446]);
  turn(m.stone,x,z,profile,10);
}

function forecourt(k:Customs) {
  const {turn,m,g,slab}=k,x=planterX,z=planterZ;
  turn(m.stone,x,z,[[2.328,court-.012],[2.352,.314],[2.271,.358],[2.271,.587],[2.308,.597],
    [2.308,.699],[2.119,.696],[2.119,.52]],40);
  turn(m.red,x,z,[[2.126,.598],[2.126,.724],[1.958,.791],[0,.699]],40);
  turn(m.hedge,x,z,[[1.71,.73],[1.701,.847],[1.566,.922],[0,.932]],32);
  turn(m.coping,x,z,[[1.765,.763],[1.765,.883],[1.684,.874],[1.684,.765]],32);
  tree(g,[x,.633,z],7.018,2.174,m.joint,m.leaf);
  for(const sign of [-1,1]){
    for(const s of [-1,1])urn(k,x+1.641*s,z+1.638*sign,1.164);
    const a=sign>0?4.966:-9.252,b=sign>0?9.249:-4.966;
    slab(m.stone,a,b,court-.012,.628,-11.203,-10.187);
    slab(m.coping,a-.046,b+.046,.619,.697,-11.24,-10.143);
    slab(m.hedge,a+.049,b-.049,.688,.902,-11.133,-10.276);
    urn(k,4.792*sign,-10.692,.944,true);
  }
}

function boundary(k:Customs){
  const {m,slab,turn}=k;
  const center=-14.614;
  const n=10,run=(32.036-top-.345)/n;
  slab(m.brick,center-.139,center+.139,.103,1.023,top+.22,32.03);
  slab(m.plaster,center-.163,center+.163,1.019,2.178,top+.226,32.031);
  for(const [r,a,b] of [[.182,2.166,2.247],[.185,2.469,2.55],[.207,2.527,2.589]])
    slab(m.coping,center-r,center+r,a,b,top+.212,32.028);
  for(let j=0;j<=n;j++){
    const z=top+.345+j*run;
    slab(m.brick,center-.243,center+.243,.093,2.638,z-.243,z+.243);
    slab(m.stone,center-.276,center+.276,2.63,2.853,z-.276,z+.276);
    slab(m.coping,center-.311,center+.311,2.843,2.949,z-.311,z+.311);
    if(j===n)break;
    for(let i=0;i<12;i++){
      const v=z+.28+(run-.56)*(i+.5)/12;
      turn(m.stone,center,v,[[.086,2.235],[.061,2.309],[.114,2.386],[.109,2.436],[.064,2.488]],6);
    }
  }
}

function lawn(k:Customs){
  const {m,slab,turn,g}=k;
  // Low screen hiding the basement ramp beside the rear steps.
  for(const z of [11.676,17.456])urn(k,8.878,z,1.122,true);
  slab(m.stone,8.736,9.016,court,.476,11.802,17.291);
  slab(m.stone,8.701,9.057,.917,1.043,11.806,17.29);
  for(let j=0;j<13;j++)turn(m.stone,8.878,12.089+j*.41,
    [[.093,.465],[.064,.516],[.061,.633],[.113,.691],[.102,.794],[.061,.838],[.074,.928]],7);
  // Rear mechanical grille visible below the western windows.
  for(const x of [-8.706,-7.294,-5.881]){
    slab(m.granite,x-.695,x+.695,court,1.178,9.173,9.926);
    slab(m.shade,x-.59,x+.593,.307,1.068,9.91,9.944);
    for(let j=1;j<10;j++){
      const u=x-.598+j*.119,h=.309+j*.075;
      slab(m.metal,u-.008,u+.008,.305,1.065,9.94,9.963);
      slab(m.metal,x-.591,x+.59,h-.008,h+.008,9.941,9.957);
    }
  }
  for(const [x0,x1,z0,z1,t] of [[-12.706,2.763,10.873,11.799,.598],[6.084,8.462,9.487,11.389,.697],
    [-13.873,-12.294,-9.174,8.801,.562],[-13.895,-12.527,13.819,28.433,.641],
    [-13.482,8.122,29.366,30.594,.663]]){
    slab(m.coping,x0-.052,x1+.058,court-.008,court+.175,z0-.068,z1+.057);
    slab(m.hedge,x0,x1,court+.159,t,z0,z1);
  }
  for(const [x,z,h,r] of [[-12.855,-6.884,5.817,1.94],[-12.922,4.871,5.12,1.566],
    [-8.394,11.458,4.535,.71],[-3.101,11.358,6.05,1.1],[.868,11.313,5.741,1.759],
    [7.199,10.455,2.388,.843],[-12.616,22.664,6.362,1.987],[-4.374,29.934,5.821,1.951]]) {
    tree(g,[x,court,z],h,r,m.joint,m.leaf);
  }
  for(const x of [-10.687,-6.335,-1.453,2.187]){
    turn(m.hedge,x,11.216,[[.467,.511],[.536,.813],[.456,1.135],[.296,1.236],[0,1.268]],10);
  }
  for(const [a,b,z] of [[-8.986,2.603,11.971],[6.188,8.391,11.591],[-11.486,2.877,29.026]]){
    slab(m.red,a,b,court,.476,z-.197,z+.195);
    for(let j=0;j<Math.ceil((b-a)/.48);j++){
      const u=a+(j+.39)*.48;
      turn(m.red,u,z+.04*Math.cos(j*1.93),[[.156,.448],[.188,.484],[.138,.579],[0,.624+.049*Math.cos(2.5*j)]],7);
    }
  }
}

export function gardens(k:Customs) {
  paving(k);
  forecourt(k);
  boundary(k);
  lawn(k);
}
