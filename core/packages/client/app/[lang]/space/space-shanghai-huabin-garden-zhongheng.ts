import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { pavement, pingfuPoint as at } from './space-shanghai-huabin-garden-quay-bridge-plan';
import { aligned, location, zhonghengGates } from './space-shanghai-huabin-garden-zhongheng-gates';
import {
  bladeU, cornerPanels, eastHedges, eastSaplings, fins, frontage, frontageEdges, masonry, masonryU,
  screenHeight, screenStations, screenU, zhonghengDrives, zhonghengWays,
} from './space-shanghai-huabin-garden-zhongheng-plan';
import { pingfuEastY, pingfuEntrances } from './space-shanghai-huabin-pingfu-road-plan';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';
import { heading } from './space-xuhui-survey';

function finishes(p:Plot) {
  p.surface('grass','verge',0x647241,.01,.927,.011);
  p.surface('turf','turf',0x778946,.011,.937,.018);
  p.surface('limestone','concrete',0xd8c69c,.046,.803,.039);
  p.surface('sill','concrete',0xd9d6c9,.049,.781,.031);
  p.surface('mortar','concrete',0x807e74,.031,.817,.018);
  p.surface('throat','concrete',0xc1bdb4,.031,.833,.032);
  exteriorFinish(p.paint('salmon',0xc6a48b,.016,.86,.045),'brick');
  exteriorFinish(p.paint('ashlar',0xaaa696,.031,.79,.029),'ashlar');
  exteriorFinish(p.paint('tiles',0x973f35,.085,.73,.031),'tile');
  p.surface('pane','glazing',0x4a5a5b,.436,.28,.041);
  p.surface('frame','aluminium',0xb5babe,.41,.37,.037);
  p.surface('blade','concrete',0xd6b684,.05,.793,.021);
  p.surface('acoustic','expanded',0xc2c9ca,.34,.47,.049);
  p.surface('window','clear',0x9eb4bb,.156,.194,.016,true);
  p.paint('iron',0x373737,.284,.548,.018);
  p.paint('yellow',0xe4a935,.211,.515,.092);
  p.paint('warm',0xf3dfaa,.074,.39,1.89);
}

function estateFence(p:Plot) {
  const box=aligned(p);
  for(const {a,b} of masonry){
    const v=(a+b)/2,d=b-a,u=masonryU;
    const count=Math.round(d/2.57),pitch=d/count;
    box('limestone',u,v,-.796,.95,.223,d);
    box('limestone',u,v,1.496,1.59,.275,d);
    box('mortar',u,v,.938,.981,.239,d);
    box('iron',u,v,1.166,1.194,.041,d);
    box('iron',u,v,1.781,1.817,.049,d);
    for(let i=0;i<count;i++){
      const at=a+i*pitch;
      box('limestone',u,at+.13,.944,1.566,.227,.257);
      for(let j=0;j<9;j++){
        const z=at+.241+(pitch-.18)*(j+.5)/9;
        p.beam('iron',location(u,z,.953),location(u,z,1.967),.027,4);
        if(j===4){
          for(const s of [-1,1])p.beam('iron',location(u,z+s*.274,1.456),location(u,z,1.194),.022,4);
        }
      }
    }
  }
  // The skewed vertical blades are visible from the approach to the
  // second entrance. Their grey tiled plinth continues under the returns.
  for(const {a,b} of fins){
    const u=bladeU,v=(a+b)/2,d=b-a;
    const count=Math.round(d/3.17),pitch=d/count;
    box('sill',u,v,-.826,.135,.207,d);
    box('mortar',u,v,.114,.173,.231,d);
    // Small white glazed tiles are clearest next to the iron gate.
    // Cut the grey joints only on the street face of the plinth.
    const tile=(start:number,end:number,lo:number,hi:number)=>{
      const x=u-.106;
      p.quad('mortar',location(x,start,lo),location(x,end,lo),location(x,end,hi),location(x,start,hi));
    };
    for(const y of [-.301,-.093])tile(a,b,y-.006,y+.006);
    const tiles=Math.round(d/.131);
    for(let k=1;k<tiles;k++){
      const z=a+k*d/tiles;
      tile(z-.003,z+.003,-.481,.115);
    }
    box('blade',u,v,1.581,1.71,.253,d);
    box('sill',u,v,1.709,1.776,.27,d);
    for(let i=0;i<=count;i++){
      const at=a+pitch*i;
      box('blade',u,at,.131,1.634,.237,.154);
      if(i===count)continue;
      const n=Math.round((pitch-.18)/.202);
      for(let j=0;j<n;j++){
        const z=at+.092+(j+.5)*(pitch-.184)/n;
        box('blade',u,z,.168,1.591,.207,.063,.234);
      }
    }
  }
  for(const [v,a,b] of cornerPanels){
    box('ashlar',(a+b)/2,v,-.819,.165,b-a,.219);
    box('blade',(a+b)/2,v,.163,1.727,b-a,.203);
    box('sill',(a+b)/2,v,1.721,1.79,b-a,.254);
  }
}

// Opaque lower kick plate, clear central strip and perforated upper band
// on the bridge approach. The last bay follows the short pavement taper.
function barrier(p:Plot) {
  const box=aligned(p),u=screenU;
  for(const [i,a] of screenStations.entries()){
    const y=pingfuEastY(a),last=i===screenStations.length-1;
    const v=last?a-.074:a;
    box('frame',u,v,y-.161,y+screenHeight,.172,.106);
    for(const h of [.145,.897,2.191,2.973])
      box('frame',u-.091,v,y+h-.057,y+h+.057,.022,.147);
    if(last)break;
    const b=screenStations[i+1],z=pingfuEastY(b);
    const at=(w:number,h:number,end:boolean):Vec3=>location(u+w,end?b:a,h+(end?z:y));
    function board(key:string,r:number,lo:number,hi:number) {
      p.quad(key,at(-r,lo,false),at(-r,lo,true),at(-r,hi,true),at(-r,hi,false));
      p.quad(key,at(r,lo,true),at(r,lo,false),at(r,hi,false),at(r,hi,true));
      p.quad(key,at(-r,hi,false),at(-r,hi,true),at(r,hi,true),at(r,hi,false));
      p.quad(key,at(-r,lo,true),at(-r,lo,false),at(r,lo,false),at(r,lo,true));
    }
    board('mortar',.069,-.28,.115);
    board('acoustic',.051,.113,.937);
    board('frame',.06,.934,.98);
    board('frame',.06,2.086,2.137);
    board('acoustic',.052,2.133,3.034);
    board('frame',.07,3.032,screenHeight);
    p.quad('window',at(0,.976,false),at(0,.976,true),at(0,2.094,true),at(0,2.094,false));
    p.beam('frame',at(0,1.532,false),at(0,1.532,true),.023,4);
  }
}

// A twig can fit between the wall and a house while the wider leaf spray
// reaches through the windows. Shorten only the sprays facing that edge.
const origin=at(0,0),yaw=heading(origin,at(1,0)),c=Math.cos(yaw),s=Math.sin(yaw);
const local=([x,z]:[number,number])=>[(x-origin[0])*c+(z-origin[1])*s,(z-origin[1])*c-(x-origin[0])*s];
class VergePlants extends Plants {
  private walls:{u:number;a:number;b:number}[]=[];
  constructor(p:Plot,lots:Lot){
    super(p);
    for(const id of zhonghengWays){
      const q=lots.get('way/'+id)?.points.map(local);
      if(!q?.length)continue;
      const v=q.map(p=>p[1]);
      this.walls.push({u:Math.min(...q.map(p=>p[0]))-.136,a:Math.min(...v)-.15,b:Math.max(...v)+.15});
    }
  }
  override spray(...args:Parameters<Plants['spray']>) {
    const [tile,layer,x,y,z,w,h,a,lean,roll,normal]=args;
    if(layer!=='tree')return super.spray(...args);
    const [u,v]=local([x,z]),cos=Math.cos(a-yaw),sin=Math.sin(a-yaw);
    const du=w*.5*Math.abs(cos),dv=w*.5*Math.abs(sin)+Math.abs(lean*cos);
    let scale=Math.min(1,(u-pavement-.09)/Math.max(.0001,du+Math.max(0,lean*sin)));
    for(const wall of this.walls)if(v+dv>wall.a&&v-dv<wall.b)
      scale=Math.min(scale,(wall.u-u)/Math.max(.0001,du+Math.max(0,-lean*sin)));
    if(scale<.035)return;
    super.spray(tile,layer,x,y,z,w*scale,h,a,lean*scale,roll,normal);
  }
}

function clippedHedge(p:Plot,plants:Plants) {
  for(const {a,b} of eastHedges) {
    const n=Math.ceil((b-a)/.56);
    p.strip('mortar',[at(9.896,a),at(9.896,b)],pingfuEastY(a)+.004,.073);
    for(let i=0;i<n;i++) {
      const v=a+(b-a)*(i+.5)/n;
      const [x,z]=at(10.891+(p.random()-.5)*.184,v);
      plants.tuft(leaf.privet,x,pingfuEastY(v),z,1.28,1.18+p.random()*.107,5,.207);
      const [m,l]=at(10.65+.23*p.random(),v);
      plants.tuft(leaf.spiraea,m,pingfuEastY(v)+.824,l,.73,.411+p.random()*.123,3,.299);
    }
  }
}

export function zhongheng(p:Plot,lots:Lot,font:Font) {
  finishes(p);
  for(const {key,face} of [...frontage,...zhonghengDrives(lots)])p.tri(key,...face);
  for(const face of frontageEdges)p.tri('earth',...face);
  for(const [a,b] of pingfuEntrances){
    const y=pingfuEastY(a)+.004;
    for(const d of [10.016,11.941])p.strip('mortar',[at(d,a),at(d,b)],y,.014);
    p.strip('mortar',[at(9.867,a+1.32),at(11.934,a+1.32)],y,.012);
  }
  estateFence(p);
  barrier(p);
  zhonghengGates(p,font);
  const plants=new VergePlants(p,lots);
  for(const {x,y,z,h,r} of eastSaplings)plants.tree('camphor',x,y,z,h,r);
  clippedHedge(p,plants);
  plants.flush();
}
