import type { Plan } from './space-shanghai-block';
import { numberPlate, pathLight, slattedSeat, utilityCover, warningPlacard, wayfindingSign } from './space-xuhui-elements';
import { arc, offset } from './space-xuhui-kit';
import { bollard, northLimit, pathSide, stations } from './space-xuhui-land';
import type { Plot } from './space-xuhui-plot';
import { plaza as y, cubic, pathDistance } from './space-xuhui-survey';
import { leaf, Plants } from './space-xuhui-botany';
import { ap, heading as fieldAngle } from './space-xuhui-airfield-apron';
import { airFence } from './space-xuhui-airfield-depot';
import { towerPoint } from './space-xuhui-airfield-tower';
import signs from './space-shanghai-inscriptions.json';

export const courtAngle=.0795;
export const court=(u:number,v:number)=>offset(132.36,.271,courtAngle,u,v);
const drive=y+.009;
const paving='approach';
export const stallWidth=2.71;
const map=(pts:Plan)=>pts.map(([u,v])=>court(u,v));

// The striped pedestrian aisles line up with two unoccupied bays on
// both sides. Their clear width is also cut out of the raised kerbs.
const walkBay=(i:number)=>i===1||i===10;
const aisle=(i:number)=>.091+(i+.5)*stallWidth;
function pumpParking(p:Plot){
  const approach=arc(-2.547,0,7.783,Math.PI/2,Math.PI*1.5,26);
  const ne=arc(32.524,-5.482,2.301,-Math.PI/2,0,11);
  const se=arc(32.524,5.482,2.301,0,Math.PI/2,11);
  p.slab(paving,map([...approach,...ne,...se]),y-.109,drive);
  const kerb=(list:Plan)=>p.line('lip',map(list),drive+.051,.158,.136);
  kerb(approach.slice(0,16));
  kerb(approach.slice(21));
  kerb([...ne,[34.825,-2.857]]);
  kerb([[34.825,2.546],...se]);
  p.strip(paving,map([[33.814,0],[37.479,0],[45.662,-.61],[65.904,-2.79],[85.316,-1.038]]),drive+.005,5.146);
  for(const d of [-1,1]){
    const back=7.539*d;
    for(let i=0;i<=12;i++){
      const u=.091+i*stallWidth;
      p.strip('chalk',map([[u,2.918*d],[u,back]]),drive+.026,.104);
      if(i===12||walkBay(i))continue;
      const center=aisle(i);
      const [x,z]=court(center,d*6.811);
      p.box('liner',x,drive+.088,z,1.583,.175,.176,courtAngle);
      for(const k of [-1,1]){
        const [ax,az]=court(center+k*.491,d*6.811);
        p.box('gold',ax,drive+.179,az,.207,.024,.161,courtAngle);
      }
    }
    for(const [start,end] of [[-2.547,aisle(1)-1.269],[aisle(1)+1.269,aisle(10)-1.267],[aisle(10)+1.267,32.524]]){
      kerb([[start,7.783*d],[end,7.783*d]]);
      p.strip('chalk',map([[Math.max(start,.091),back],[end,back]]),drive+.027,.102);
      if(d>0)p.strip('liner',map([[start,7.962],[end,7.962]]),drive+.059,.113);
    }
    for(let i=0;i<4;i++){
      const [x,z]=court(.336+i*9.186,d*8.1);
      pathLight(p,x,y-.057,z,4.024,courtAngle+(d>0?Math.PI:0));
    }
  }
  for(const c of [aisle(1),aisle(10)]){
    for(let i=-2;i<=2;i++){
      const x=c+i*.508;
      p.strip('chalk',map([[x,-2.264],[x,2.331]]),drive+.021,.274);
    }
    p.strip('granite-pavers',map([[c,-7.665],[c,-9.816]]),drive-.016,2.49);
    p.strip('granite-pavers',map([[c,7.665],[c,c>20?11.228:16.208]]),drive-.016,2.49);
  }
  for(const [c,label] of [[aisle(1),'P1'],[aisle(10),'P2']] as const){
    const [x,z]=court(c,6.813);
    numberPlate(p,x,z,drive+.036,courtAngle,label,.69,.53);
  }
  for(let i=0;i<6;i++)p.strip('chalk',map([[6.021+i*3.51,0],[7.765+i*3.51,0]]),drive+.021,.091);
  p.strip('sand-pavers',[[120.583,-10.212],[123.671,-10.054],...map([[4.145,-9.811],[28.553,-9.691]])],drive-.023,1.571);
}

function approachSigns(p:Plot) {
  const [museumX,museumZ]=court(3.82,-7.88);
  wayfindingSign(p,museumX,museumZ,drive+.045,courtAngle,
    signs.xuhuiMuseum,signs.xuhuiMuseumEn,3.35,1.03);
  const [plazaX,plazaZ]=court(30.96,7.87);
  wayfindingSign(p,plazaX,plazaZ,drive+.045,courtAngle+Math.PI,
    signs.xuhuiPlaza,signs.xuhuiPlazaEn,4.05,1.03);
  const [slowX,slowZ]=court(39.31,-22.86);
  warningPlacard(p,slowX,slowZ,drive+.052,courtAngle+Math.PI,
    signs.xuhuiSlow,signs.xuhuiSlowEn,2.02,.7);
}

// The two stairs on the rising museum roof project into this narrow
// strip. Carry the lane as a pedestrian link between the two forecourts.
const lane:Plan=[
  [-38.781,-69.683],[11.432,-69.683],
  ...cubic([11.432,-69.683],[18.176,-69.683],[21.915,-66.713],[21.915,-60.706],22).slice(1),
  [21.915,-38.913],...cubic([21.915,-38.913],[21.915,-30.487],[23.851,-24.46],[33.717,-23.237],22).slice(1),
  [41.791,-22.329],
];
const path:Plan=[
  [40.281,-22.49],[45.099,-22.91],[81.17,-17.237],[89.41,-17.41],
  ...cubic([89.41,-17.41],[96.034,-17.492],[98.473,-20.035],[106.948,-20.035],19).slice(1),
  [109.716,-20.033],...cubic([109.716,-20.033],[116.251,-19.718],[119.192,-11.919],[124.831,-3.785],30).slice(1),
];
function edgeLane(p:Plot) {
  p.strip(paving,lane,drive,5.339);
  // The kerb drops to grade on each side of the pedestrian crossing.
  const stretches:Plan[]=[
    [lane[0],[-24.539,lane[0][1]]],[[-20.493,lane[0][1]],...lane.slice(1)],
  ];
  for(const stretch of stretches)for(const d of [-1,1]){
    p.line('lip',pathSide(stretch,2.681*d),drive+.053,.184,.213);
    p.strip('chalk',pathSide(stretch,2.301*d),drive+.026,.089);
  }
  // Grass shoulders are wide enough for low mixed planting, without
  // narrowing the walkable route to the north-facing stairs.
  p.strip('granite-pavers',path,drive-.008,3.281);
  p.strip('granite-pavers',[[108.4,-19.16],[108.4,-18.14]],drive-.004,3.144);
  for(const [u,v] of [[40.249,-20.866],[40.651,-22.12],[40.97,-23.359],[41.212,-24.606],
    [122.732,-4.769],[123.841,-5.396],[124.902,-6.007]]){
    bollard(p,u,drive,v,-.073,.731);
  }
  for(const [u,v] of [[-13.937,-66.114],[12.831,-66.107],[18.453,-42.711],[34.014,-18.984],
    [59.03,-16.274],[90.827,-13.039],[116.358,-11.078],[171.127,1.472],[197.736,1.766]]){
    pathLight(p,u,y-.07,v,3.861);
  }
  for(const [u,v] of [[-28.439,-69.938],[9.472,-68.662],[21.47,-60.871],
    [23.109,-31.728],[73.587,-17.689],[100.302,-19.389],[127.936,-2.671]])utilityCover(p,u,drive,v,.252);
  // Inset crossing from the tree beds to tank 1.
  for(let i=0;i<7;i++){
    const u=-24.327+i*.601;
    p.strip('chalk',[[u,-71.81],[u,-67.628]],drive+.018,.291);
  }
  p.strip('sand-pavers',[[-22.516,-74.989],[-22.516,-63.836]],drive-.012,3.394);
}

function forecourtTrees(p:Plot,plants:Plants) {
  // The long row is clipped either side of the two stair landings.
  const row:Plan=[[33.887,-26.894],[82.554,-20.896],[86.188,-19.638],[92.223,-19.891],[96.314,-20.634]];
  const strip:Plan=[[26.917,-72.861],[27.5,-47.624],[29.157,-33.856],
    [34.545,-30.748],[57.31,-28.067]];
  const border=(list:Plan,spacing:number,size:number,flowers=false)=>{
    let index=0;
    for(const [u,v] of stations(list,spacing)){
      if((Math.abs(u+22.516)<2.181&&v<-60)||pathDistance(u,v,path)<1.92||pathDistance(u,v,lane)<3.041)continue;
      const tile=flowers?index%3===0?leaf.gold:leaf.panicle:index%2===0?leaf.privet:leaf.spiraea;
      plants.tuft(tile,u,drive-.111,v,size+.349*p.random(),size*.771+.257*p.random(),3);
      if(index%3===1){
        const bed=Math.min(size*.43,.421);
        plants.layeredBed(u,drive-.104,v,bed,size*.79,flowers);
      }
      index++;
    }
  };
  for(const [i,track] of [row,strip].entries()){
    p.strip('verge',track,y-.048,i===0?1.051:2.839);
    border(track,.591,.787);
    border(pathSide(track,.429),.49,.537,true);
    border(pathSide(track,-.447),.573,.46,true);
  }
  for(const [index,[u,v]] of stations(strip,6.174).entries()){
    plants.tree(index%3?'camphor':'lime',u,y-.075,v,4.215+p.random()*.746,1.841+p.random()*.537);
  }
  const curb:Plan=[[-33.241,-65.434],[13.455,-65.434],[17.517,-62.836],[17.517,-32.763]];
  border(curb,.593,.468,true);
  for(let j=0;j<11;j++){
    const u=-35.643+j*4.681;
    if(Math.abs(u+22.52)<2.412)continue;
    plants.bush(u,y-.061,-65.422,.937,.521+p.random()*.62,j%3===1);
  }
  const gallery:Plan=[[119.335,-8.924],[120.003,-5.986],[120.676,7.248],[124.301,11.441],[132.983,11.193]];
  border(gallery,.537,.681,true);
  for(let j=0;j<8;j++){
    const u=127.865+j*5.82;
    if(Math.abs(u-136.017)<2.9||Math.abs(u-160.838)<2.4)continue;
    const v=11.493+Math.min(1.03,(u-137)*.089);
    plants.tree('camphor',u,y-.071,v,5.596+p.random()*.853,2.161+p.random()*.352,true);
    for(let i=0;i<4;i++)plants.bush(u+p.random()*2-1,y-.066,v+p.random()-.5,.761,.678,i%2===0);
  }
  for(let j=0;j<24;j++){
    const u=.719+j*1.361;
    if(Math.abs(u-aisle(1))<1.981||Math.abs(u-aisle(10))<2.012||Math.abs(u-10.833)<2.013)continue;
    const [x,z]=court(u,-8.429);
    plants.bush(x,y-.059,z,.552,.578,j%3===0);
  }
}

function stairGardens(p:Plot,plants:Plants) {
  // Sinuous drifts of silver grass and verbena at the foot of the sloped
  // roof. Keep the maintenance lane and both stair approaches clear.
  const soil=y-.071;
  const clump=(u:number,v:number,scale:number,j:number)=>{
    if(pathDistance(u,v,path)<2.06||pathDistance(u,v,lane)<3.06||v>northLimit(u)-.396)return;
    if(Math.abs(u-45)<1.976||Math.abs(u-108.4)<2.014||u<0&&Math.abs(u+22.516)<2.31)return;
    const wave=.51+.41*Math.sin(.371*u+.693*v)+.06*Math.sin(1.23*u);
    const size=scale*(.629+.536*p.random());
    const tile=wave>.61?j%3?leaf.verbena:leaf.purple:
      wave>.38?j%4?leaf.silver:leaf.gold:wave>.21?leaf.panicle:j%3?leaf.blade:leaf.nemophila;
    plants.tuft(tile,u,soil,v,size*(.873+.178*p.random()),size*(.479+.426*wave),3,.22);
    if(j%4===1&&pathDistance(u,v,path)>2.62&&pathDistance(u,v,lane)>3.54){
      plants.layeredBed(u,soil,v,Math.min(size*.37,.49),size*.67,wave>.38);
    }
  };
  for(let j=0;j<3;j++){
    for(let i=0;i<168;i++){
      const u=20.587+i*.568+.371*p.random();
      const v=northLimit(u)-.711-.576*j-.318*p.random()+.317*Math.sin(.362*u);
      clump(u,v,1.013-.114*j,i);
    }
    for(let i=0;i<89;i++){
      const u=-37.471+i*.588+.334*p.random(),v=-64.691-j*.481+.226*Math.sin(.361*u);
      clump(u,v,.913,i);
    }
  }
  for(let i=0;i<64;i++){
    const v=-62.825+.674*i;
    for(let j=0;j<2;j++)clump(16.83+.362*p.random()+.924*j,v,.967,i+j);
  }
  // Low canopies flank the landings. At the narrowest part only use
  // grasses, leaving a view of the stair rails from the approach.
  const crowns=[
    [17.538,-54.166,4.816],[17.527,-42.131,5.273],[18.663,-29.452,4.882],
    [22.121,-21.013,5.811],[30.169,-19.022,5.387],[38.062,-18.216,4.741],
    [51.821,-16.315,5.371],[67.212,-14.561,5.717],[78.554,-13.652,5.137],
    [88.148,-13.476,4.673],[96.47,-13.307,5.662],[103.119,-13.295,5.083],
    [112.847,-13.413,4.976],[120.379,1.651,5.483],[125.744,15.463,5.546],
  ];
  for(const [i,[x,z,h]] of crowns.entries()) {
    const width=1.324+h*.16;
    plants.tree(i%3?'camphor':'lime',x,soil,z,h,width,i%4===2);
    if(pathDistance(x,z,path)>3.12&&pathDistance(x,z,lane)>4.05){
      plants.layeredBed(x,soil,z,Math.min(width*.25,.61),h*.37,i%3===0);
    }
    for(let j=0;j<28;j++){
      const u=x+(p.random()-.5)*4.231,v=z+(p.random()-.5)*2.317;
      clump(u,v,1.154,j);
    }
    for(let j=0;j<4;j++){
      const u=x+.895*Math.cos(j*1.541),v=z+.691*Math.sin(j*1.541);
      if(pathDistance(u,v,path)>2.562&&pathDistance(u,v,lane)>3.614){
        plants.bush(u,soil,v,.584+p.random()*.369,.61+.476*p.random(),j===1);
      }
    }
  }
  for(const [x,z,a] of [[92.184,-15.181,-.117],[100.175,-16.992,-.216]]){
    p.box('granite-pavers',x,y-.058,z,3.813,.086,1.592,a);
    slattedSeat(p,x,y-.014,z,2.646,a+Math.PI,true);
  }
}

function perimeter(p:Plot,plants:Plants) {
  p.paint('fence',0x2f5548,.261,.618,.009);
  airFence(p,[[62.97,-217.821],[55.245,-156.126],[52.153,-148.706],[49.816,-146.764],
    [17.712,-146.553],[17.368,-132.768],[-5.843,-132.751]],drive-.06,1.658);
  for(const v of [-131.147,-128.437,-125.723,-123.019,-120.631,-114.183,-111.717])bollard(p,-5.977,drive-.074,v,0,.693);
  airFence(p,[[-5.832,-110.471],[18.389,-110.348],[18.32,-79.922],
    [29.69,-75.646],[32.212,-45.129],[34.371,-30.816],[39.446,-26.933],ap(-28.772,172.749)],drive-.043,1.693);
  const far:Plan=[ap(28.795,173.651),ap(53.61,174.514),ap(57.916,176.335),[190.284,-1.127],[209.514,-2.954],[213.897,-4.088]];
  airFence(p,far,y-.052,1.518);
  const bank:Plan=[[168.588,-220],[186.664,-137.164],towerPoint(23.102,-15.017),towerPoint(24.1,-.711)];
  airFence(p,bank,y-.063,1.448);
  airFence(p,[towerPoint(25.628,11.987),towerPoint(19.863,14.883),towerPoint(19.956,24.898),
    [207.533,-51.145],[213.73,-25.415],[214.101,-4.073]],y-.057,1.444);
  const rows:Plan[]=[
    [[149.224,-213.667],[158.311,-191.932]],
    [ap(31.84,4.768),ap(34.12,18.442),ap(41.981,20.943)],
    [ap(34.307,46.646),ap(41.476,49.741),ap(48.037,43.456),ap(54.147,51.133),ap(55.914,57.039)],
  ];
  for(const row of rows){
    for(const [i,[u,v]] of stations(row,6.6).entries()){
      const height=4.534+p.random()*1.626;
      plants.tree(i%3?'camphor':'willow',u,y-.061,v,height,1.891+.519*p.random());
      if(pathDistance(u,v,path)>2.7&&pathDistance(u,v,lane)>3.5){
        plants.layeredBed(u,y-.067,v,.51,height*.14,i%2===0);
      }
      for(let j=0;j<4;j++)plants.bush(u+p.random()*3-1.52,y-.074,v+p.random()*3-1.42,.818,.644,j===0);
    }
  }
  // Low clipped hedge immediately outside the apron mesh. Leave the
  // crossing and the gap beside the two parked carts unobstructed.
  const hedge:Plan=[ap(-27.14,35.917),ap(-28.803,144.342)];
  p.strip('verge',hedge,drive+.087,1.002);
  p.line('lip',pathSide(hedge,.528),drive+.067,.121,.133);
  for(const [i,[x,z]] of stations(hedge,.723).entries()){
    plants.tuft(i%5?leaf.privet:leaf.spiraea,x,drive+.039,z,1.179,.603+p.random()*.29);
    if(i%3===1&&pathDistance(x,z,path)>2.11&&pathDistance(x,z,lane)>3.23){
      plants.layeredBed(x,drive+.047,z,.39,.47,i%5===0);
    }
    if(i%2)plants.tuft(leaf.blade,x-.233,drive+.057,z+.037,.576,.37,2);
  }
  // Small signal drums on the service side of the apron.
  p.paint('marker-red',0xff3412,.062,.387,3.92);
  for(const s of [16.784,47.817,68.142,80.286,92.164,114.441]){
    const [u,v]=ap(29.452,s);
    p.pole('signal',u,v,y-.073,y+.39,.263,8);
    p.band('chalk',u,v,.137,y+.243,.014,.09,8);
    p.box('signal',u,y+.428,v,.242,.079,.235,fieldAngle);
    p.box('marker-red',u,y+.494,v,.126,.072,.12,fieldAngle);
  }
}

export function airApproach(p:Plot){
  p.surface(paving,'asphalt',0x6a6b69,.035,.829,.007);
  const plants=new Plants(p);
  pumpParking(p);
  edgeLane(p);
  forecourtTrees(p,plants);
  perimeter(p,plants);
  stairGardens(p,plants);
  approachSigns(p);
  plants.flush();
}

