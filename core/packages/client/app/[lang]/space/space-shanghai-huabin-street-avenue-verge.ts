import { localFace, type Point } from './space-shanghai-block';
import { longruiBearing } from './space-shanghai-huabin-neighbors-plan';
import { avenuePalette } from './space-shanghai-huabin-street-avenue-road';
import {
  endFront, endPlan, endRisers, endShop, endStairs, fencePoint, frameEnd, frameStart,
  vergeKey, vergeLawn, vergeStone, vergeTrees,
} from './space-shanghai-huabin-street-avenue-verge-plan';
import { junctionOrigin, ruiPoint } from './space-shanghai-huabin-street-junction-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function ironwork(p:Plot) {
  const start=fencePoint(frameStart),end=fencePoint(frameEnd);
  const angle=Math.atan2(start[1]-end[1],start[0]-end[0]);
  const bays=36,interval=(frameEnd-frameStart)/bays;
  const post=(v:number)=>{
    const [x,z]=fencePoint(v);
    p.box('stone',x,.532,z,.412,2.61,.407,angle);
    p.box('edge',x,1.856,z,.452,.092,.432,angle);
    p.box('stone',x,1.934,z,.434,.073,.421,angle);
    p.box('edge',x,1.226,z,.433,.083,.425,angle);
  };
  for(let i=0;i<bays;i++){
    post(frameStart+i*interval);
    const v=frameStart+(i+.5)*interval,f=localFace(...fencePoint(v),angle);
    const w=interval-.362;
    p.box('stone',...f(0,-.515),w,.491,.236,angle);
    for(const y of [-.189,1.321,1.704])p.box('iron',...f(0,y),w,.061,.089,angle);
    for(let j=-7;j<=7;j++){
      const k=w*j/16;
      p.box('iron',...f(k,.704),.033,1.942,.044,angle);
      if(Math.abs(j)===2){
        for(const s of [-1,1])p.beam('iron',f(k+s*.143,.374,.033),f(k-s*.143,1.301,.033),.039);
      }
    }
    // The repeated brass rings are visible against the dark verticals.
    const point=(r:number,t:number):Vec3=>f(r*Math.cos(t),1.505+r*Math.sin(t),.053);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6,b=(j+1)*Math.PI/6;
      p.quad('brass',point(.154,a),point(.154,b),point(.119,b),point(.119,a));
    }
  }
  post(frameEnd);
}

function curtain(p:Plot,[x,z]:Point,angle:number,width:number,north:boolean) {
  const f=localFace(x,z,angle);
  const block=(k:string,u:number,y:number,d:number,w:number,h:number,l:number)=>p.box(k,...f(u,y,d),w,h,l,angle);
  const pane=(k:string,a:number,b:number,lo:number,hi:number,d:number)=>
    p.quad(k,f(a,lo,d),f(b,lo,d),f(b,hi,d),f(a,hi,d));
  const post=width*.168;
  for(const side of [-1,1]){
    const u=side*post,w=width*.231,l=u-w/2,r=u+w/2;
    block('sill',u,3.74,.061,w+.132,7.548,.163);
    pane('haze',l,r,.022,2.986,.154);
    pane('dusk',l,r,3.056,3.446,.154);
    pane('pane',l,r,4.774,5.278,.156);
    for(let j=0;j<3;j++){
      const a=l+j*w/3;
      pane((j+side)%2?'violet':'dusk',a,a+w/3-.018,5.337,6.978,.156);
      if(j>0){
        block('iron',a,5.879,.179,.047,2.288,.062);
        block('iron',a,3.266,.179,.039,.462,.062);
      }
    }
    for(const y of [4.731,5.313,7.024])block('iron',u,y,.167,w+.058,.056,.047);
    for(const y of [4.094,7.392]){
      const h=y<5?1.092:.611;
      block('bronze',u,y,.162,w+.13,h,.057);
      for(let j=1;j<12;j++)pane('sill',l+j*w/12-.023,l+j*w/12+.022,y-h*.49,y+h*.49,.199);
    }
    if(north)continue;
    for(const sign of [-1,1]){
      const mid=u+sign*w*.247;
      pane('maroon',mid-w*.239,mid+w*.239,.021,1.63,.178);
      pane('paper',mid-w*.229,mid+w*.229,.168,1.346,.186);
      for(let j=0;j<7;j++)pane('print',mid-w*.181,mid+w*(j%3?.143:.076),1.19-j*.14,1.219-j*.14,.193);
    }
  }
  if(north) {
    // Keep the plaque and borders. The full shop name is uncertain.
    const u=-width*.383;
    block('sill',u,5.901,.081,1.057,2.629,.144);
    for(const dy of [-1.264,1.264])block('brass',u,5.901+dy,.162,1.017,.036,.024);
    return;
  }
  for(const u of [-width*.379,0,width*.379]) {
    block('iron',u,2.279,.159,.354,1.238,.291);
    block('opal',u,2.279,.312,.267,1.037,.027);
    for(const dx of [-.083,.083])block('iron',u+dx,2.279,.338,.014,1.085,.023);
    for(const y of [1.852,2.628,2.727])block('iron',u,y,.343,.284,.029,.023);
  }
}
function shop(p:Plot) {
  const {west,east,north,top}=endShop;
  p.slab('tile',endPlan(),-.828,top-.382);
  p.slab('stone',endPlan(.057),-.781,.184);
  p.slab('sill',endPlan(.061),top-.392,top-.135);
  p.slab('coping',endPlan(.153),top-.136,top);
  p.slab('edge',endPlan(-.219),top-.031,top+.033);
  curtain(p,ruiPoint(east,north+endFront/2),longruiBearing-Math.PI/2,endFront,false);
  curtain(p,ruiPoint((west+east)/2,north),longruiBearing+Math.PI,east-west,true);
  for(const f of endStairs)p.tri('steps',...f);
  for(const f of endRisers)p.tri('stone',...f);
}

function verge(p:Plot) {
  const {tree,plants}=streetTrees(p);
  p.surface('grass','turf',0x748c4d,.012,.94,.006);
  for(const face of vergeLawn)p.tri('grass',...face);
  for(let i=0;i<vergeTrees.length;i++){
    const [x,z]=vergeTrees[i];
    tree([x,-.688,z],4.27+p.random()*1.937,1.674+.541*p.random(),5);
  }
  for(let v=frameStart+.54;v<frameEnd-.21;v+=.762) {
    const [x,z]=fencePoint(v,1.047+.035*Math.sin(v*.632));
    plants.tuft(leaf.privet,x,-.712,z,1.624,.72+.155*p.random(),4,.173);
    if(v%4<2.08)plants.tuft(leaf.silver,x+.484,-.689,z+.041,1.382,.437+p.random()*.104,3,.173);
  }
  for(let v=116.34;v<215.64;v+=.694){
    const [x,z]=vergeStone(v);
    p.box('concrete',x,-.563,z,.692,.054,.478,longruiBearing);
  }
  plants.flush();
}
export const huabinLongtengVerge:ShanghaiSite={
  key:vergeKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...junctionOrigin,'Longteng Avenue estate frontage');
    avenuePalette(p);
    p.surface('concrete','concrete',0xb2ae9b,.014,.824,.032);
    p.surface('steps','pavers',0x8d887b,.017,.84,.047);
    p.surface('stone','concrete',0xaa9a85,.037,.838,.031);
    p.surface('tile','terracotta',0xdbd8cc,.024,.799,.051);
    p.surface('coping','aluminium',0xaca796,.196,.568,.039);
    p.surface('pane','glazing',0x81a2b6,.358,.344,.092);
    p.surface('dusk','glazing',0x768ca8,.326,.365,.082);
    p.surface('violet','glazing',0x9385a8,.307,.351,.081);
    p.surface('haze','glazing',0x6d8089,.179,.477,.037);
    p.paint('brass',0xcfa14d,.478,.427,.237);
    p.paint('bronze',0x70584b,.281,.63,.028);
    p.paint('sill',0x473835,.132,.682,.014);
    p.paint('iron',0x292727,.396,.611,.014);
    p.paint('opal',0xffdf95,.082,.541,1.36);
    p.paint('maroon',0x952638,.041,.683,.105);
    p.paint('paper',0xf2efe6,.018,.848,.092);
    p.paint('print',0x746663,.011,.823,.052);
    ironwork(p);
    shop(p);
    verge(p);
    return p.finish();
  },
};
