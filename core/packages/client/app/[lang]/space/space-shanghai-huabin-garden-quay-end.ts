import { between, length, type Plan, type Point } from './space-shanghai-block';
import { pingfuBridge } from './space-shanghai-huabin-garden-quay-bridge';
import {
  outsideNorth, outsideSouth, pingfuEast, pingfuGround, pingfuRails, pingfuSteps, pingfuStone, pingfuWest,
} from './space-shanghai-huabin-garden-quay-end-plan';
import { waterfrontStone } from './space-shanghai-huabin-garden-shore-plan';
import type { Vec3 } from './space-state';
import { leaf, type Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';
import { heading } from './space-xuhui-survey';

export function gardenQuayEnd(p:Plot,plants:Plants) {
  p.surface('quay-stone','concrete',0x807f78,.03,.86,.012);
  p.surface('seat','concrete',0x878c90,.07,.74,.037);
  p.surface('shoulder','verge',0x647c4b,0,.95,.007);
  pingfuBridge(p);
  for(const {key,points,bottom,level} of [...pingfuStone,...pingfuGround])p.slab(key,points,bottom,level);
  const placed=([x,z]:Point,y:number):Vec3=>[x,y,z];

  // The western coping is a continuous low stone course. The east has
  // tall piers with horizontal rails all the way down to the first step.
  const outer=pingfuWest(-.267),inner=pingfuWest(.274);
  for(let i=1;i<outer.length;i++) {
    const n=Math.ceil(length(outer[i-1],outer[i])/1.16);
    for(let j=1;j<n;j++)p.stick('quay-stone',between(outer[i-1],outer[i],j/n),
      between(inner[i-1],inner[i],j/n),-.242,.004,.018);
  }
  const wall=pingfuRails[0].path;
  p.line('curb',wall,.437,.103,.118);
  for(let i=1;i<wall.length;i++){
    const a=wall[i-1],b=wall[i],angle=heading(a,b),n=Math.ceil(length(a,b)/2.67);
    for(let j=0;j<n;j++) {
      const [x,z]=between(a,b,j/n);
      p.box('curb',x,.05,z,.192,1.04,.218,angle);
      p.box('curb',x,waterfrontStone.top-.0545,z,.244,.109,waterfrontStone.width,angle);
    }
  }
  for(const [i,{tread,side,path:[a,b],garden:[c,d],nose,top,end}] of pingfuSteps.entries()){
    for(const s of [tread,side])p.slab(s.key,s.points,s.bottom,s.level);
    p.stick('curb',nose[0],nose[1],tread.level+.003,.006,.061);
    p.beam('curb',placed(a,top-.061),placed(b,end-.061),.114,6);
    p.beam('zinc',placed(c,top-.229),placed(d,end-.229),.074,6);
    p.beam('zinc',placed(c,top-.684),placed(d,end-.684),.041,5);
    if(i%3===0){
      const [x,z]=a;
      p.box('curb',x,(top+side.level)/2,z,.174,top-side.level,.197,heading(a,b));
      p.pole('zinc',...c,tread.level-.025,top-.224,.057,6);
    }
  }
  const tuftLine=(row:Plan,origin:number,spacing:number)=>{
    for(let i=1;i<row.length;i++){
      const a=row[i-1],b=row[i],n=Math.ceil(length(a,b)/spacing);
      for(let j=0;j<n;j++){
        const [x,z]=between(a,b,(j+.5)/n);
        plants.tuft(i===3&&j%3===1?leaf.spiraea:leaf.privet,x,origin,z,
          1.56,.54+.29*p.random(),4,.181);
      }
    }
  };
  tuftLine(pingfuWest(1.5),-.713,2.09);
  tuftLine(pingfuEast(3.62),-.7,1.57);
  tuftLine(outsideNorth(2.67),-.713,2.96);
  tuftLine(outsideSouth(1.56),-.713,2.37);
  tuftLine([[-5325.16,12677.67],[-5325.87,12681.34],[-5329.43,12685.61]],-.716,1.61);
}
