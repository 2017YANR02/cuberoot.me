import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Face, Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { ceiling, east, ground, hallKit, side, signs, stairFoot, west, type Kit } from './space-shanghai-bund-27-hall-kit';
import { chandelier, coffers, cornice, eastWing, leftEnd, paving, pier, rightEnd, westWing, width } from './space-shanghai-bund-27-hall-decor';
import { doors, entrance, liftBank } from './space-shanghai-bund-27-hall-joinery';
import { stairs } from './space-shanghai-bund-27-hall-stair';

// The conservation team's images show the open inner screen, key border,
// square piers, banking of the lift, opaque showcases and a return stair.
// https://sghexport.shobserver.com/html/baijiahao/2022/02/27/670023.html
// https://www.thepaper.cn/newsDetail_forward_26143652
// The corridor lengths and partition positions are fitted to the existing
// model. They are estimates, not a survey or a reconstruction of a TV set.
function walls(k:Kit) {
  const {m,rect,panel,frame,north,south}=k;
  const wall=(f:Face,w:number,skirting=true)=>{
    rect(f,0,2.118,0,w,3.834,m.wall,.48);
    if(skirting) {
      panel(f,0,.431,.023,w,.316,.073,m.black);
      panel(f,0,.608,.029,w,.041,.074,m.pale);
    }
    cornice(k,f,w,ceiling,true);
  };
  function showcase(f:Face,w:number,glazed:boolean) {
    const y=1.903,h=2.267;
    panel(f,0,y,.045,w+.254,h+.263,.095,m.shade);
    frame(f,0,y,.1,w+.217,h+.192,.097,.083,m.wall);
    frame(f,0,y,.131,w+.044,h+.04,.023,.03,m.pale);
    rect(f,0,y,.096,w,h,glazed?m.screen:m.wood,.51);
    if(glazed) {
      rect(f,0,y,.134,w,h,m.glass);
      for(const s of signs)panel(f,s*w*.448,y,.119,.021,h,.041,m.bronze);
    }else{
      frame(f,0,y,.101,w-.11,h-.109,.018,.009,m.rail);
      for(const s of signs)panel(f,s*w*.447,y-.965,.112,.036,.035,.016,m.brass);
    }
  }
  const d0=4.852;
  for(const s of signs) {
    const end=s<0?leftEnd:rightEnd, edge=s<0?north:south;
    const shop=side(s*width,(d0+eastWing)/2);
    wall(shop,eastWing-d0);
    showcase(shop,s<0?1.498:2.436,s>0);
    const endWall=side(end,(eastWing+westWing)/2);
    wall(endWall,westWing-eastWing);
    doors(k,endWall,ground,1.932,2.492);
    const rd=east((s*width+end)/2,eastWing);
    wall(rd,Math.abs(end)-width);
    showcase(rd,s<0?3.66:2.573,s<0);
    const back=west((end+edge)/2,westWing);
    wall(back,Math.abs(end-edge),s>0);
    if(s>0)showcase(back,2.637,true);
    else {
      // Return the black dado into each separate marble plinth.
      for(const [a,b] of [[end,-7.341],[-5.616,-5.097],[-3.381,edge]]) {
        const f=west((a+b)/2,westWing);
        panel(f,0,.431,.023,b-a,.316,.073,m.black);
        panel(f,0,.608,.029,b-a,.041,.074,m.pale);
      }
    }
    pier(k,s*width,eastWing);
    pier(k,edge,westWing);
  }
  const abutment=west(k.axis,stairFoot-.038);
  panel(abutment,0,4.286,0,4.919,.747,.222,m.plaster,true);
  for(const [h,d,w] of [[3.961,.233,.085],[4.046,.166,.034],[4.381,.131,.059],[4.476,.165,.078]])
    panel(east(k.axis,stairFoot+.068),0,h,.034,4.891,w,d,m.cream);
  liftBank(k);
}

function overhead(k:Kit) {
  const {m,axis,north,south,box}=k;
  coffers(k,-width,width,4.866,eastWing,5,5);
  coffers(k,leftEnd,rightEnd,eastWing,westWing,17,4);
  coffers(k,north,south,westWing,stairFoot,5,2);
  for(const z of [eastWing,westWing]) {
    const w=z===eastWing?width*2:south-north;
    const x=z===eastWing?0:axis;
    box(x,ceiling-.046,z,w,.124,.336,m.plaster);
    box(x,ceiling-.123,z,w,.067,.283,m.cream);
  }
  for(const [x,z,size,n] of [[0,6.934,.934,8],[0,10.933,1.039,8],
    [-6.129,10.933,.855,6],[4.596,10.933,.831,6],[axis,13.78,.768,6]])
    chandelier(k,x,z,ceiling,size,n);
  // Diffuse returns from the real lamps and from the open street doors.
  for(const [x,z] of [[0,5.101],[0,7.152],[0,10.942],[-5.169,10.855],[4.811,10.811],[axis,13.921]])
    k.sources.push({x,y:1.402,z,power:.224});
}

export function bund27Hall(lots:Lot,material:MaterialFactory,font:Font) {
  const k=hallKit(lots,material,font);
  entrance(k);
  paving(k);
  walls(k);
  overhead(k);
  stairs(k);
  return k.ready();
}
