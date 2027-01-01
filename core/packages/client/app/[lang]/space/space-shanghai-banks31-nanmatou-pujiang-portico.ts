import { pavementBottom } from './space-shanghai-banks31-nanmatou-axes';
import { pujiangFaces, type Elevation, type PujiangFrame } from './space-shanghai-banks31-nanmatou-pujiang-faces';
import {
  diningFloor, entrySteps, north, porticoKey, porticoPlan, porticoPosts,
  sixPoint, towerEast, towerEnd, towerTop, towerU, towerV, towerWest,
} from './space-shanghai-banks31-nanmatou-pujiang-plan';
import { hallWay } from './space-shanghai-banks31-nanmatou-puming-hall-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

const spring=17.063;

// The east and north windows return around one massive corner pier.
// Put the medallion behind the voussoirs so its outer ring still reads
// as a circle when viewed obliquely from the other side of the trees.
function arch(p:Plot,f:Elevation,w:number,front:boolean) {
  const {xyz,pane,box}=f;
  const r=front?1.985:1.858;
  const pos=(a:number,b:number,d:number,h=spring)=>xyz(a*Math.cos(b),h+a*Math.sin(b),d);
  for (let i=0;i<20;i++) {
    const a=i*Math.PI/20,b=a+Math.PI/20;
    p.tri('sky',xyz(0,spring,.042),pos(r,a,.042),pos(r,b,.042));
    p.quad('bronze',pos(r-.118,a,.143),pos(r-.118,b,.143),pos(r+.063,b,.143),pos(r+.063,a,.143));
    const edge=r+(i===9||i===10?.845:.633);
    p.quad(i%3?'limestone':'stone-joint',pos(r+.068,a,.155),pos(r+.068,b,.155),
      pos(edge,b-.003,.137),pos(edge,a+.003,.137));
    p.beam('limestone',pos(edge,a,.159),pos(edge,b,.159),.049);
  }
  const h=16.921,n=32;
  for(let j=0;j<n;j++) {
    const a=2*j*Math.PI/n,b=2*(j+1)*Math.PI/n;
    for (const [k,inner,outer] of [['bronze',1.059,1.391],['honey',.924,1.059],['bronze',.594,.701]] as const)
      p.quad(k,pos(inner,a,.245,h),pos(inner,b,.245,h),pos(outer,b,.245,h),pos(outer,a,.245,h));
    if (j%4===0) p.beam('bronze',pos(.293,a,.241,h),pos(.891,a,.244,h),.088,4);
  }
  pane('river',0,10.156,.05,2*r,13.816);
  pane('silk',0,h,.091,2*r,1.169);
  for (let i=1;i<=4;i++) {
    const y=diningFloor+i*3.342;
    box('bronze',0,y,.115,2*r,.853,.162);
    box('ochre',0,y-.013,.199,2*r-.222,.602,.081);
    pane(i%2?'river':'silk',0,y+1.719,.083,2*r-.299,2.391);
    box('bronze',0,y+2.315,.151,2*r,.166,.14);
    for(const s of [-1,1]) {
      box('bronze',s*.643,y+1.705,.178,.066,2.642,.103);
      box('bronze',s*(r-.347),y+1.666,.167,.136,2.64,.16);
    }
  }
  const mid=(diningFloor+spring)/2;
  for(const s of [-1,1]) {
    box('bronze',s*(r-.047),mid,.134,.147,spring-diningFloor,.206);
    box('limestone',s*(r+.238),mid,.081,.424,spring-diningFloor,.182);
    box('stone-joint',s*(r+.45),mid,.137,.051,spring-diningFloor,.092);
    for(let j=0;j<27;j++) {
      const y=.152+j*.727;
      const start=y>19.481?.189:y>spring-.044?r+.545:r+.263;
      const span=w/2-start;
      if(span>.117) pane('stone-joint',s*(start+span/2),y,.106,span,.023);
    }
    box('honey',s*(r+.089),9.832,.196,.053,10.177,.079);
  }
  box('bronze',0,15.207,.191,2*r+.164,.217,.294);
  box('honey',0,15.326,.274,2*r-.208,.069,.176);
  box('basalt',0,20.296,.193,2.618,.461,.399);
  box('limestone',0,20.553,.264,2.775,.186,.609);
  for (const s of [-1,1]) {
    p.beam('limestone',pos(1.383,s<0?Math.PI:0,.368,20.626),xyz(0,21.198,.386),.213,5);
  }
  p.tri('limestone',xyz(-1.353,20.603,.316),xyz(1.353,20.603,.316),xyz(0,21.164,.316));
  if(!front) {
    pane('sky',0,1.529,.079,r*2,3.137);
    box('bronze',0,1.478,.163,.119,3.349,.154);
    box('stone-joint',0,.213,.179,r*2,.776,.268);
  }
}

function entrance(f:PujiangFrame) {
  const {box,slab,face}=f;
  const front=face([towerU,towerEast],[-1,0]);
  front.box('bronze',0,1.506,.122,4.206,3.684,.186);
  for (const s of [-1,1]) {
    front.box('silk',s*.572,1.097,.224,1.047,2.466,.042);
    front.box('river',s*1.545,1.108,.227,.776,2.427,.036);
    front.box('honey',s*.169,.918,.276,.047,.878,.068);
    front.box('bronze',s*.571,.046,.229,1.092,.215,.103);
    front.box('stone-joint',s*1.501,.267,.221,.922,.858,.204);
    front.box('honey',s*1.526,1.895,.265,.186,.749,.047);
    front.pane('sky',s*.991,2.822,.218,1.89,.828);
  }
  for (const u of porticoPosts) {
    box('limestone',u,towerEast-1.997,1.459,.41,.402,4.249);
    box('stone-joint',u,towerEast-1.997,-.264,.621,.621,.792);
    box('limestone',u,towerEast-1.997,3.18,.625,.613,.667);
    box('honey',u,towerEast-2.213,2.707,.228,.061,.265);
  }
  for(const {shape,far,y,half} of entrySteps) {
    slab('stone-joint',shape,y);
    box('limestone',towerU,far,y-.043,half*2+.043,.139,.086);
    box('basalt',towerU,far+.141,y+.004,half*2-.15,.056,.012);
  }
  box('limestone',towerU,towerEast-1.262,3.578,5.763,2.678,.247);
  box('basalt',towerU,towerEast-1.421,3.806,5.861,2.948,.286);
  box('bronze',towerU,towerEast-1.461,4.008,5.992,3.117,.139);
  for (const d of [-1.746,-.573,.573,1.746])
    box('honey',towerU+d,towerEast-1.24,3.421,.173,.169,.07);
  front.box('honey',0,3.706,2.966,5.613,.044,.059);
  for (let i=-8;i<=8;i++) front.box('bronze',i*.331,4.494,2.641,.069,.886,.077);
  front.box('bronze',0,4.966,2.641,5.42,.082,.142);
  for(const sign of [-1,1]) {
    front.box('bronze',sign*2.651,4.966,1.423,.097,.082,2.516);
    for (let j=1;j<8;j++) front.box('bronze',sign*2.651,4.494,2.641-j*.331,.069,.886,.086);
  }
}

export const pujiangPortico:ShanghaiSite={
  key:porticoKey,ways:[],requires:[hallWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...sixPoint(towerU,towerV),'Pujiang corner entrance and arched medallion');
    const f=pujiangFaces(p),{box,point,face}=f;
    const base=porticoPlan.map(q=>point(...q));
    p.slab('limestone',base,pavementBottom,towerTop);
    arch(p,face([towerU,towerEast],[-1,0]),towerEnd-north,true);
    arch(p,face([north,towerV],[0,1]),towerWest-towerEast,false);
    for(const y of [15.151,20.526]) {
      p.line('stone-joint',base,y,.468,.198,true);
      p.line('limestone',base,y+.123,.546,.08,true);
    }
    box('basalt',towerU,towerV,towerTop+.041,6.894,5.713,.152);
    box('stone-joint',towerU-.242,towerV+.236,towerTop+.281,3.381,2.911,.503);
    entrance(f);
    return p.finish();
  },
};
