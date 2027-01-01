import { localFace } from './space-shanghai-block';
import { avenuePalette } from './space-shanghai-huabin-street-avenue-road';
import {
  gardenBin, gardenGround, gardenKey, gardenLights, gardenPlanters, gardenSeats, gardenTrees, groveKey,
} from './space-shanghai-huabin-street-shore-garden-plan';
import { shoreOrigin } from './space-shanghai-huabin-street-shore-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export function bankPlanters(p:Plot,planters=gardenPlanters,plants=new Plants(p)) {
  p.paint('ivory',0xf0ede3,.042,.744,.066);
  p.paint('relief',0xd0cfc5,.077,.719,.054);
  p.paint('potting',0x655444,.007,.952,.002);
  for(const [i,{point:[x,z],y,angle}] of planters.entries()){
    const f=localFace(x,z,angle);
    for(const side of [-1,1]){
      p.box('edge',...f(0,y+.063,side*.186),.497,.146,.088,angle);
      p.box('relief',...f(side*.328,y+.288),.016,.248,.34,angle);
    }
    for(let k=0;k<5;k++)p.box('ivory',x,y+.169+k*.071,z,.657,.065,.662,angle);
    p.box('potting',x,y+.48,z,.598,.034,.603,angle);
    plants.tuft(leaf.privet,x,y+.474,z,.672,.159,5);
    plants.tuft(i%3?leaf.pink:leaf.poppies,x,y+.517,z,.547,.166,5);
  }
  plants.flush();
}

export function streetBin(p:Plot,bin=gardenBin) {
  const {point,y,angle}=bin,f=localFace(...point,angle);
  p.surface('lid','aluminium',0x9c9c98,.57,.461,.044);
  p.paint('blue',0x456489,.148,.73,.114);
  p.box('lid',...f(0,y+.94),.412,.047,.914,angle);
  for(const d of [-.442,0,.442])p.box('lid',...f(0,y+.459,d),.384,.939,.031,angle);
  for(const d of [-.216,.216]) {
    p.box('lid',...f(0,y+.342,d),.384,.704,.411,angle);
    p.box('slot',...f(0,y+.703,d),.33,.022,.361,angle);
    for(const s of [-1,1]){
      p.box(d<0?'blue':'metal',...f(s*.197,y+.441,d),.017,.22,.197,angle);
      p.box('ivory',...f(s*.21,y+.461,d),.008,.077,.074,angle);
      p.box('ivory',...f(s*.21,y+.391,d),.008,.018,.122,angle);
    }
  }
}
export function bankBenches(p:Plot,seats=gardenSeats,lights=gardenLights) {
  p.surface('timber','wood',0x694d41,.041,.709,.03);
  for(const {point,y,angle} of seats){
    const f=localFace(...point,angle);
    for(const s of [-1,1]){
      p.box('edge',...f(0,y+.205,s*1.057),.584,.457,.261,angle);
      p.box('metal',...f(s*.188,y+.327),.056,.094,1.899,angle);
    }
    for(let j=-2;j<=2;j++)p.box('timber',...f(j*.107,y+.403),.092,.079,1.875,angle);
  }
  for(const {point:[x,z],y} of lights){
    p.taper('metal',[x,y-.026,z],[x,y+3.076,z],.109,.079,7);
    p.beam('metal',[x,y-.033,z],[x,y+.38,z],.176,7);
    p.taper('metal',[x,y+2.977,z],[x,y+3.14,z],.103,.267,8);
    p.oval('lamp',x,y+3.277,z,.195,.201,.195,8);
  }
}
export const huabinLongtengEsplanade:ShanghaiSite={
  key:gardenKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...shoreOrigin,'Longrui Road riverside approaches');
    avenuePalette(p);
    p.surface('grass','turf',0x7c9350,.014,.951,.009);
    p.surface('stone','pavers',0xd3cec2,.035,.841,.028);
    p.surface('path','asphalt',0x686660,.025,.912,.018);
    for(const {cover,tri} of gardenGround)p.tri(cover==='porch'?'walk':cover,...tri);
    bankPlanters(p);
    streetBin(p);
    bankBenches(p);
    return p.finish();
  },
};

export const huabinLongtengGrove:ShanghaiSite={
  key:groveKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...shoreOrigin,'Longteng Avenue riverside planting');
    const {tree,plants}=streetTrees(p);
    p.surface('mulch','bark',0x74634a,.014,.926,.014);
    p.paint('stake',0x93805e,.029,.815,.031);
    p.paint('tie',0x464137,.07,.752,.017);
    for(const [i,{point:[x,z],y,angle}] of gardenTrees.entries()){
      const f=localFace(x,z,angle);
      const h=5.783+p.random()*2.187,r=1.61+p.random()*.751;
      p.box('mulch',...f(0,y-.019),1.318,.067,1.317,angle);
      tree([x,y,z],h,r,5,'quay');
      for(const s of [-1,1]){
        for(const d of [-1,1])p.beam('stake',f(s*.572,y-.036,d*.574),f(s*.081,y+1.991,d*.079),.064,5);
        p.beam('stake',f(s*.158,y+1.733,-.202),f(s*.158,y+1.733,.202),.071,5);
      }
      p.beam('tie',[x,y+1.784,z],[x,y+1.917,z],.311,6);
      if(i%4===1)for(const s of [-1,1]){
        const [u,h,v]=f(.443*s,y+.01,.337);
        plants.tuft(leaf.silver,u,h,v,.681,.293,4);
      }
    }
    plants.flush();
    return p.finish();
  },
};
