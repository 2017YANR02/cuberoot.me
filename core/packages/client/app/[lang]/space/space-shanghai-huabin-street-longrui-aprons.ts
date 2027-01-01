import { localFace } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { longruiBearing } from './space-shanghai-huabin-neighbors-plan';
import { avenueHydrantBody } from './space-shanghai-huabin-street-avenue-board';
import { avenuePalette } from './space-shanghai-huabin-street-avenue-road';
import { junctionOrigin, ruiCentre, ruiFront, ruiPoint } from './space-shanghai-huabin-street-junction-plan';
import { streetNamePlate } from './space-shanghai-huabin-street-junction-signs';
import {
  apronsKey, courtBack, gateHedge, laneBeds, laneBedWidth, laneHydrant, lanePosts, longtengCourt, marketLights,
  marketPlate, marketTrees, shopLane, southCourt,
} from './space-shanghai-huabin-street-longrui-aprons-plan';
import { shopPaving } from './space-shanghai-huabin-street-longrui-forecourt-plan';
import { arcadeWay } from './space-shanghai-huabin-street-longrui-north-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function planters(p:Plot) {
  const {tree,plants}=streetTrees(p);
  for(const [x,z] of marketTrees) {
    const f=localFace(x,z,longruiBearing);
    p.box('soil',x,shopPaving-.037,z,1.24,.103,1.139,longruiBearing);
    tree([x,shopPaving-.021,z],6.657+p.random()*1.28,1.834+p.random()*.281,5);
    for(const s of [-1,1]){
      p.beam('stake',f(s*.439,shopPaving-.028),f(s*.313,1.647),.076,5);
      p.beam('stake',f(s*.328,1.437),f(0,1.473),.053);
    }
  }
  p.slab('soil',gateHedge,shopPaving-.135,shopPaving+.109);
  for(let i=0;i<10;i++)for(const u of [137.451,138.614]) {
    const [x,z]=ruiPoint(u,10.862+1.059*i);
    plants.tuft(leaf.privet,x,shopPaving+.039,z,1.729,.77+p.random()*.167,4,.179);
    if(i===4||i===8)if(u===137.451)tree([x,shopPaving+.045,z],7.639+p.random()*.737,2.458,7);
  }
  for(const {points,centre:[x,z]} of laneBeds) {
    p.slab('edge',points,shopLane-.107,shopLane+.267);
    p.box('soil',x,shopLane+.281,z,laneBedWidth-.194,.048,2.359,longruiBearing);
    const f=localFace(x,z,longruiBearing);
    for(const a of [-.409,.409])for(const b of [-.504,.504]){
      const [u,,v]=f(a,0,b);
      plants.tuft(leaf.privet,u,shopLane+.274,v,1.356,.336+p.random()*.147,4,.133);
    }
  }
  plants.flush();
}

function shopLamps(p:Plot) {
  for(const pt of marketLights) {
    const f=localFace(...pt,longruiBearing+Math.PI);
    p.beam('rail',f(0,shopPaving-.073),f(0,7.968),.157,8);
    p.beam('metal',f(0,shopPaving-.087),f(0,.121),.196,8);
    p.beam('rail',f(0,7.363),f(0,7.88,2.655),.093,6);
    p.box('rail',...f(0,7.88,2.763),.342,.143,.987,longruiBearing);
    p.box('lamp',...f(0,7.798,2.764),.278,.052,.857,longruiBearing);
  }
}

// Keep the parking marks on the lower paved strip. The two steps and
// the hedge planters occupy the approaches behind this strip.
function parking(p:Plot) {
  for(const [left,right] of [[143.022,149.166],[153.006,157.233],[162.985,169.979],
    [173.216,179.919],[195.778,200.281],[206.134,211.157]]) {
    for(const d of [.736,2.452])
      p.strip('line',[ruiFront(1,left,d),ruiFront(1,right,d)],shopPaving+.013,.071);
    for(const u of [left,right])p.strip('line',[ruiFront(1,u,.782),ruiFront(1,u,2.409)],shopPaving+.014,.071);
  }
  // Cycle stencil on the narrow south lane by the Longrui street plate.
  const pattern=(u:number,v:number)=>ruiPoint(u,ruiCentre(u)+v);
  const axis=210.095,track=2.552;
  const paint=(pts:number[][])=>p.strip('line',pts.map(([a,b])=>pattern(axis+a,track+b)),-.615,.045);
  for(const x of [-.421,.421]){
    paint(Array.from({length:15},(_,i)=>[x+.212*Math.cos(i*Math.PI/7),.059+.153*Math.sin(i*Math.PI/7)]));
  }
  paint([[-.421,.059],[-.176,-.107],[.117,.067],[-.421,.059]]);
  paint([[-.252,-.109],[.211,-.107],[.421,.059]]);
  paint([[.211,-.107],[.312,-.242],[.462,-.233]]);
  for(const [x,z] of lanePosts) {
    p.beam('slot',[x,shopLane-.033,z],[x,shopLane+.548,z],.097,7);
    for(const y of [.197,.384])p.beam('yellow',[x,shopLane+y,z],[x,shopLane+y+.079,z],.106,7);
  }
  // Parking pocket between the two detached blocks. The yellow-black
  // posts stay on the shop side of the public walk.
  for(let i=0;i<=4;i++) {
    const u=215.09+2.379*i;
    p.strip('line',[ruiPoint(u,42.327),ruiPoint(u,47.178)],shopLane+.012,.083);
  }
  p.strip('line',[ruiPoint(215.047,42.261),ruiPoint(224.665,42.261)],shopLane+.013,.083);
}

export const huabinLongruiAprons:ShanghaiSite={
  key:apronsKey,ways:[],requires:[arcadeWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...junctionOrigin,'Longrui Road paving and tree pits');
    avenuePalette(p);
    civicFinishes((_,...args)=>p.paint('market walk',...args))('warm-grey-paving');
    p.surface('drive','pavers',0x958f80,.052,.841,.016);
    p.surface('apron','pavers',0xb6ab95,.051,.793,.023);
    p.paint('soil',0x6d634d,.035,.903,.019);
    p.paint('stake',0x695c4b,.043,.835,.014);
    p.paint('yellow',0xe1af35,.037,.553,.137);
    p.paint('porcelain',0xf4f5e9,.014,.683,.565);
    p.paint('blue',0x2b609f,.081,.591,.293);
    p.paint('charcoal',0x303332,.104,.625,.037);
    for(const tri of southCourt)p.tri('market walk',...tri);
    for(const tri of courtBack)p.tri('drive',...tri);
    for(const tri of longtengCourt)p.tri('apron',...tri);
    planters(p);
    shopLamps(p);
    parking(p);
    streetNamePlate(p,font,marketPlate,'Longrui');
    avenueHydrantBody(p,laneHydrant,shopLane-.014,longruiBearing-Math.PI/2);
    return p.finish();
  },
};
