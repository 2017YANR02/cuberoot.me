import { pujiangFaces, type Elevation } from './space-shanghai-banks31-nanmatou-pujiang-faces';
import { pujiangGallery } from './space-shanghai-banks31-nanmatou-pujiang-gallery';
import {
  east, mansardKey, north, roofTop, sixPoint, south, stoneTop, towerEnd, towerWest, west,
} from './space-shanghai-banks31-nanmatou-pujiang-plan';
import { hallWay } from './space-shanghai-banks31-nanmatou-puming-hall-plan';
import type { Plan } from './space-shanghai-block';
import { Plot } from './space-xuhui-plot';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const sill=stoneTop+.146,head=roofTop-.209,lean=.887;
const u0=north+.957,u1=south-1.126,v0=east+.979,v1=west-.975;

// Each strip uses a common pair of hip lines. The north-east cutout
// runs straight into the stone stair tower without a gap at the return.
function roofGlass(p:Plot,f:Elevation,w:number,m:number,lo:number,hi:number,sun:boolean) {
  const {xyz,box}=f;
  const pos=(j:number,t:number,d=0)=>xyz(
    j*w+t*(lo+(hi-lo)*j),sill+(head-sill)*t,d-t*lean);
  function panel(k:string,a:number,b:number,r:number,s:number,d:number) {
    p.quad(k,pos(a,r,d),pos(b,r,d),pos(b,s,d),pos(a,s,d));
  }
  for (let i=0;i<m;i++) {
    const a=i/m,b=(i+1)/m;
    const dark=i===m/2||i===m/2-1||sun&&i%6===1;
    panel(dark?'bronze':i%4===2?'river':'sky',a,b,0,1,0);
    if(!dark) {
      panel('silk',a+.02/m,b-.02/m,.068,.531,.018);
      panel(sun?'sky':'silk',a+.039/m,b-.05/m,.578,.896,.021);
      panel('honey',a+.14/m,b-.13/m,.844,.863,.031);
    }
    for (const h of [.284,.57,.929])
      p.beam('bronze',pos(a,h,.047),pos(b,h,.047),h===.57?.098:.056,4);
    p.beam('bronze',pos(a,0,.034),pos(a,1,.034),i?.119:.208,4);
  }
  p.beam('limestone',pos(1,0,.057),pos(1,1,.057),.221,4);
  const y=head+.069;
  box('stone-joint',(w+lo+hi)/2,y,-lean,w+hi-lo+.276,.378,.487);
  box('bronze',(w+lo+hi)/2,y+.199,-lean,w+hi-lo+.358,.109,.537);
  if (!sun) box('honey',(w+lo+hi)/2,y-.149,-lean+.245,w+hi-lo-.085,.134,.054);
}

function dormer(p:Plot,{box,xyz}:Elevation,x:number) {
  const h=16.162;
  box('bronze',x,h+.582,.137,1.317,1.692,1.244);
  box('limestone',x,h+.554,.719,1.282,1.617,.141);
  box('river',x,h+.557,.808,.976,1.551,.061);
  box('honey',x,h+.56,.858,.092,1.183,.058);
  box('stone-joint',x,h+1.387,.192,1.613,.109,1.453);
  box('limestone',x,h+1.469,.213,1.768,.094,1.5);
  // The small pediments stand slightly proud of the leaning glass.
  const apex=(d:number)=>xyz(x,h+1.986,d);
  const foot=(s:number,d:number)=>xyz(x+s*.911,h+1.503,d);
  p.tri('stone-joint',foot(-1,.874),foot(1,.874),apex(.874));
  for (const s of [-1,1]) {
    p.beam('limestone',foot(s,.939),apex(.939),.099,4);
    const l=foot(s,-.556),r=foot(s,1.005),a=apex(1.005),b=apex(-.556);
    if (s<0) p.quad('bronze',l,r,a,b);
    else p.quad('bronze',b,a,r,l);
  }
}

export const pujiangMansard:ShanghaiSite={
  key:mansardKey,ways:[],requires:[hallWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...sixPoint(-40.8,92.53),'Pujiang Six gallery and glazed mansard');
    const f=pujiangFaces(p),{face,point,box}=f;
    pujiangGallery(p,f);
    const river=face([u0,v1],[1,0]),garden=face([u1,v0],[-1,0]);
    roofGlass(p,garden,u1-towerEnd,13,lean,0,true);
    roofGlass(p,face([u1,v1],[0,-1]),v1-v0,8,lean,-lean,false);
    roofGlass(p,river,u1-u0,17,lean,-lean,false);
    roofGlass(p,face([u0,towerWest],[0,1]),v1-towerWest,5,0,-lean,true);
    for (const x of [2.223,8.672,14.958]) dormer(p,garden,x);
    const top:Plan=[
      [u0+lean,towerWest-.09],[towerEnd-.058,towerWest-.09],
      [towerEnd-.058,v0+lean],[u1-lean,v0+lean],[u1-lean,v1-lean],[u0+lean,v1-lean],
    ];
    p.slab('basalt',top.map(t=>point(...t)),head-.139,roofTop+.028);
    for(const u of [-33.796,-41.217,-48.327]) {
      const v=u<towerEnd?94.683:89.421;
      box('stone-joint',u,v,roofTop+.316,2.653,1.971,.592);
      for(let i=-4;i<=4;i++) box('bronze',u+i*.253,v,roofTop+.61,.194,1.722,.072);
      box('basalt',u+.804,v-1.398,roofTop+.143,.848,.917,.362);
    }
    box('limestone',-37.015,95.37,roofTop+.224,13.084,1.894,.444);
    for (let i=0;i<7;i++) box('stone-joint',-42.538+i*1.844,95.37,roofTop+.49,.063,1.88,.169);
    return p.finish();
  },
};
