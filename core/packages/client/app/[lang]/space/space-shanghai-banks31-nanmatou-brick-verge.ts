import {
  bedLevel, brickGreenKey, brickPathKey, eastFoot, eastYard,
  greenBeds, greenPoles, greenTrees, northFoot, pathLevel, underNorth, underSouth, westReturn,
} from './space-shanghai-banks31-nanmatou-brick-verge-plan';
import { atBrick, brickAxis } from './space-shanghai-banks31-nanmatou-brick-plan';
import { avenue } from './space-shanghai-banks31-nanmatou-gardens';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import { cycleShop } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const brickPath:ShanghaiSite={
  key:brickPathKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...atBrick(40,12),'Nanpu tower service street');
    const {slab,line,box,lamp}=parkEdge(p,brickAxis);
    p.surface('yard','concrete',0x9a978e,.044,.815,.019);
    for(const path of [westReturn,northFoot,eastFoot])slab('flags',path,pathLevel);
    slab('yard',eastYard,-.647);
    for(const plan of [underNorth,underSouth])slab('precast',plan,-.659);
    // Narrow saw cuts on both sides of the service road. Omit the two
    // strips that would meet a pier plinth on the inside of the bend.
    for(const [u,x,v] of [
      [60.469,68.039,-22.691],[60.105,68.337,-18.781],
      [59.694,68.521,-11.958],[59.441,68.751,-7.867],
      [58.881,65.784,5.89],[58.725,65.431,9.688],[58.327,64.916,18.451],
      [58.074,64.54,22.544],[57.787,64.211,26.454],[55.081,63.902,30.149],
      [54.793,63.616,39.594],[54.793,63.819,43.406],
    ])box('seam',(u+x)/2,v,-.682,x-u,.041,.062);
    // Coping along both straight runs. The break in front of the garden
    // path remains flat and the drive into the yard stays wide enough to turn.
    for(const rim of [westReturn.slice(3,5),northFoot.slice(2),eastFoot.slice(0,5)])
      line('curb',rim,pathLevel-.029,.083,.112);
    for(let j=0;j<21;j++) {
      const u=13.873+3.118*j;
      box('lip',u,-3.216,pathLevel-.018,.03,2.145,.051);
    }
    for(let j=0;j<10;j++) {
      const v=7.048+3.242*j;
      line('lip',[[79.318-v*.076,v],[77.643-v*.076,v-.129]],pathLevel-.019,.032,.052);
    }
    for(let i=0;i<6;i++) {
      const v=17.039+i*4.231;
      const a=66.303-.066*v,b=77.426-.076*v;
      line('seam',[[a,v],[b,v+.425]],-.663,.033,.05);
    }
    // Inlet bars stay on the pavement side of the road kerb.
    for(const u of [4.872,16.831,28.994,41.726,54.728,67.317,76.947]) {
      box('ink',u,-2.304,pathLevel+.006,.776,.273,.022);
      for(let j=-6;j<=6;j++)
        box('zinc',u+j*.054,-2.304,pathLevel+.018,.021,.255,.014);
    }
    for(const [u,v,heading] of greenPoles) {
      box('curb',u,v,-.817,.387,.387,.492);
      lamp(u,v,heading,4.232);
    }
    return p.finish();
  },
};

export const brickGreen:ShanghaiSite={
  key:brickGreenKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...atBrick(44,0),'Nanpu street shade');
    const {plants,slab,line,bedEdge}=parkEdge(p,brickAxis);
    for(const [i,ring] of greenBeds.entries()) {
      slab('verge',ring,bedLevel);
      // Join the park lawn immediately behind the two northern strips.
      if(i<2)line('curb',[ring[2],ring[3],ring[0],ring[1]],bedLevel-.021,.116,.118);
      else line('curb',ring,bedLevel-.021,.116,.118,true);
    }
    for(const [u,v,h,r] of greenTrees)avenue(p,plants,atBrick(u,v),bedLevel,h,r,6);
    bedEdge([[16.177,-4.892],[28.657,-5.047],[43.758,-5.212],[57.861,-5.124]],.85);
    bedEdge([[69.684,-5.036],[78.642,-5.094]],.838);
    bedEdge([[66.715,5.441],[76.213,5.441],[75.528,14.421],[66.31,13.788]],1.067,true);
    for(let i=0;i<49;i++) {
      const u=66.981+p.random()*7.741,v=6.192+p.random()*7.312;
      const [x,z]=atBrick(u,v);
      plants.tuft(i%3?leaf.privet:leaf.spiraea,x,bedLevel,z,.693+p.random()*.393,.551+p.random()*.46,4,.064);
    }
    plants.flush();
    return p.finish();
  },
};
