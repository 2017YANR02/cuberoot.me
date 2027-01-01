import { pavementBottom } from './space-shanghai-banks31-nanmatou-axes';
import { pujiangFaces, riverRoom, type Elevation, type PujiangFrame } from './space-shanghai-banks31-nanmatou-pujiang-faces';
import {
  diningFloor, east, gallery, north, pujiangKey, sixPoint, south, stoneFloor,
  towerEnd, west,
} from './space-shanghai-banks31-nanmatou-pujiang-plan';
import { hallWay } from './space-shanghai-banks31-nanmatou-puming-hall-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

const storey=(gallery-.634-diningFloor)/3;

// Continuous glazing around the south corner. The middle two panels
// are the pair of sliding doors onto the open-air dining terrace.
function terraceWindows(p:Plot,{face}:PujiangFrame) {
  const f=face([south,west],[0,-1]),{box,pane}=f;
  const width=west-east,span=width/4;
  for (let i=0;i<3;i++) {
    const y=diningFloor+(i+.5)*storey;
    for (let j=0;j<4;j++) {
      const x=(j+.5)*span;
      riverRoom(p,f,x,y,span-.023,storey-.441,.041,i*5+j+7);
      box('bronze',x,y-.55*storey+.163,.143,span-.081,.412,.167);
      box('basalt',x,y-.55*storey+.204,.232,span-.117,.27,.036);
      pane('sky',x,y+storey*.362,.099,span-.119,.149);
    }
    box('bronze',width/2,y+storey*.306,.136,width,.053,.118);
    box('basalt',width/2,y+storey*.447,.137,width,.407,.149);
    box('stone-joint',width/2,y+storey*.507,.21,width,.046,.065);
    if (i===0) {
      const w=1.137;
      box('bronze',width/2,y-.236,.223,2*w+.221,2.671,.121);
      for (const s of [-1,1]) {
        const c=width/2+s*w*.5;
        box('river',c,y-.236,.286,w-.072,2.484,.034);
        box('honey',c-s*.169,y-.615,.334,.035,.819,.054);
        box('bronze',c,y-1.347,.32,w,.128,.042);
      }
    }
  }
  for (let j=0;j<=8;j++) {
    if (j===4) {
      box('bronze',width/2,6.269,.199,.096,7.308,.137);
    } else {
      box(j%2?'stone-joint':'bronze',j*span/2,4.903,.177,j%2?.046:.115,10.11,.12);
    }
  }
}

function column({box}:Elevation,x:number,y:number,h:number) {
  box('limestone',x,y+h/2,.391,.699,h,.692);
  box('stone-joint',x,y+h/2,.749,.448,h-.452,.045);
  box('limestone',x,y+h/2,.774,.356,h-.551,.033);
  for (const [a,w,d,b] of [[.205,.927,.893,.41],[.518,.807,.786,.227],
    [h-.422,.84,.769,.226],[h-.159,1.011,.902,.317]]) {
    box('limestone',x,y+a,.373,w,b,d);
  }
  for (const s of [-1,1]) {
    box('stone-joint',x+s*.304,y+h-.333,.802,.209,.149,.177);
    box('honey',x+s*.314,y+h-.288,.894,.098,.084,.037);
  }
}

function colonnade(p:Plot,{face}:PujiangFrame) {
  const f=face([south,east],[-1,0]);
  const {box}=f;
  const w=south-towerEnd,span=w/4;
  for (let i=0;i<3;i++) {
    const y=diningFloor+(i+.5)*storey;
    for (let j=0;j<4;j++) {
      const x=(j+.5)*span;
      riverRoom(p,f,x,y,span-.047,storey-.562,.033,7+i*5+j);
      box('ochre',x,y+storey/2-.028,.112,span-.028,.711,.179);
      box('bronze',x,y+storey/2+.344,.133,span-.041,.067,.195);
      for(const s of [-1,1]) {
        box('bronze',x+s*span*.173,y,.183,.084,storey-.662,.119);
        box('stone-joint',x+s*span*.173,y+storey/2-.034,.215,.036,.66,.048);
      }
    }
    box('bronze',w/2,y-.724,.161,w,.058,.091);
    box('stone-joint',w/2,y+1.218,.161,w,.106,.152);
  }
  for (let i=0;i<=4;i++) {
    const x=.389+(w-.778)*i/4;
    column(f,x,diningFloor-.221,10.246);
  }
}

function balcony({box}:Elevation,x:number,bottom:number,w:number) {
  box('limestone',x,bottom-.137,.492,w,.265,1.001);
  box('stone-joint',x,bottom-.181,1.012,w+.064,.091,.112);
  for (const h of [.177,1.034]) box('bronze',x,bottom+h,.929,w,.058,.062);
  box('honey',x,bottom-.267,.967,w-.128,.029,.037);
  for (let i=-6;i<=6;i++)
    box('bronze',x+(w-.119)*i/12,bottom+.507,.931,i%3?.032:.056,1.049,.048);
  for (const s of [-1,1]) {
    box('bronze',x+s*(w-.059)/2,bottom+1.034,.503,.061,.058,.856);
    box('bronze',x+s*(w-.069)/2,bottom+.524,.357,.033,1.001,.061);
  }
}

function riverWindows(p:Plot,{face}:PujiangFrame) {
  const f=face([north,west],[1,0]),{box}=f;
  const w=south-north,span=w/6;
  for (let i=0;i<3;i++) {
    const h=diningFloor+storey*i,y=h+storey/2;
    for (let j=0;j<6;j++) {
      const x=(j+.5)*span;
      riverRoom(p,f,x,y,span-.134,storey-.364,.022,i*6+j+4);
      box('bronze',x,y,.117,.086,storey-.363,.087);
      box('bronze',x,y+.91,.118,span-.149,.078,.103);
      if (i&&j>=2) balcony(f,x,h,span-.421);
      if (!i&&j%3===1) {
        for (const s of [-1,1]) box('honey',x+s*.139,h+1.127,.204,.037,.578,.057);
      }
    }
    box('stone-joint',w/2,h+storey-.067,.141,w,.507,.335);
    box('limestone',w/2,h+storey+.132,.238,w+.316,.244,.24);
    box('honey',w/2,h+storey-.301,.217,w-.051,.05,.092);
  }
  for (let j=0;j<=6;j++) {
    const x=.073+(w-.146)*j/6;
    box('limestone',x,4.907,.081,.311,10.157,.31);
    box('basalt',x,4.909,.238,.174,10.012,.041);
    box('limestone',x,9.673,.147,.458,.357,.511);
    box('honey',x,7.779,.274,.041,4.019,.054);
  }
}

export const pujiangDining:ShanghaiSite={
  key:pujiangKey,ways:[],requires:[hallWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...sixPoint(-40.8,92.53),'Pujiang Six dining rooms');
    const f=pujiangFaces(p);
    const base=stoneFloor.map(v=>f.point(...v));
    p.slab('basalt',base,pavementBottom,gallery);
    p.line('stone-joint',base,diningFloor-.359,.43,.719,true);
    p.line('limestone',base,diningFloor-.042,.57,.101,true);
    terraceWindows(p,f);
    colonnade(p,f);
    riverWindows(p,f);
    p.line('stone-joint',base,gallery-.662,.783,.181,true);
    p.line('limestone',base,gallery-.352,1.061,.487,true);
    p.line('limestone',base,gallery-.088,1.311,.174,true);
    p.line('honey',base,gallery-.514,1.114,.039,true);
    return p.finish();
  },
};
