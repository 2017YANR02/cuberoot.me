import { length, localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { basinY } from './space-shanghai-huabin-street-shore-basin-plan';
import {
  courtLink, highParapet, highWing, linkParapet, lowParapet, lowWing, waterfrontCourtKey,
} from './space-shanghai-huabin-street-shore-courtyard-plan';
import { shoreOrigin } from './space-shanghai-huabin-street-shore-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

type Opening=[left:number,right:number,bottom:number,top:number,kind:'louvre'|'window'|'entry'];
const floor=basinY-.027;
const rim=.216;
// Widths come from rays to the two sides of each opening in adjacent
// February 2020 views. The short south wall turns back to the glass door.
const upper:Opening[][]=[
  [[11.904,16.846,.128,3.252,'louvre'],[21.565,30.765,.128,3.32,'louvre']],
  [[6.144,9.76,4.643,6.728,'window']],
  [],[],[],[[14.33,18.19,4.596,7.482,'window']],
];
const lower:Opening[][]=[
  [[.783,4.829,.122,3.342,'louvre'],[6.173,7.633,4.718,6.744,'louvre']],
  [[2.393,10.492,4.718,6.744,'window']],[],[],[],[],
];
const links:Opening[][]=[
  [[3.334,7.267,.057,3.379,'entry'],[.072,7.495,4.643,6.728,'window']],
  [],[],[],
];

function panel(p:Plot,f:Face,key:string,a:number,b:number,y:number,h:number,d=0){
  p.quad(key,f(a,y,d),f(b,y,d),f(b,h,d),f(a,h,d));
}
function bay(p:Plot,f:Face,[a,b,y,h,kind]:Opening){
  const sill=basinY+y,top=basinY+h,depth=kind==='entry'?-.369:-.146;
  p.quad('cheek',f(a,sill),f(a,sill,depth),f(a,top,depth),f(a,top));
  p.quad('cheek',f(b,sill),f(b,top),f(b,top,depth),f(b,sill,depth));
  p.quad('soffit',f(a,top),f(a,top,depth),f(b,top,depth),f(b,top));
  p.quad('sill',f(a,sill),f(b,sill),f(b,sill,depth),f(a,sill,depth));
  panel(p,f,kind==='louvre'?'shadow':'glass',a,b,sill,top,depth);
  const n=kind==='entry'?4:Math.ceil((b-a)/(kind==='louvre'?1.366:1.827));
  for(let j=0;j<=n;j++){
    const u=a+(b-a)*j/n;
    p.beam('frame',f(u,sill,depth+.045),f(u,top,depth+.045),.067,4,.079);
  }
  for(const v of [sill+.042,top-.042])p.beam('frame',f(a,v,depth+.047),f(b,v,depth+.047),.078);
  if(kind==='louvre'){
    const m=Math.floor((top-sill)/.101);
    for(let j=1;j<m;j++){
      const v=sill+j*(top-sill)/m;
      p.quad('slat',f(a,v-.032,depth+.073),f(b,v-.032,depth+.073),
        f(b,v+.033,depth+.017),f(a,v+.033,depth+.017));
    }
  }
  if(kind==='entry'){
    p.beam('frame',f(a,top-.617,depth+.054),f(b,top-.617,depth+.054),.068);
    for(const u of [(a+b)*.5-.141,(a+b)*.5+.141]){
      p.beam('silver',f(u,sill+.73,depth+.153),f(u,sill+1.512,depth+.153),.036,7);
      for(const v of [.767,1.475])p.beam('silver',f(u,sill+v,depth+.153),f(u,sill+v,depth+.024),.029,5);
    }
  }
}
function stone(p:Plot,f:Face,a:number,b:number,y:number,h:number){
  panel(p,f,'stone',a,b,y,h);
  if(y===floor)panel(p,f,'base',a,b,y,Math.min(h,basinY+.143),.016);
  for(let v=basinY+.873;v<h-.04;v+=.846){
    if(v>y+.04)panel(p,f,'course',a,b,v-.006,v+.006,.01);
  }
  const n=Math.ceil((b-a)/1.797);
  for(let j=1;j<n;j++){
    const u=a+(b-a)*j/n;
    panel(p,f,'course',u-.006,u+.006,y,h,.013);
  }
}
function side(p:Plot,a:Point,b:Point,parapet:number,openings:Opening[]){
  const f=localFace(...a,Math.atan2(b[1]-a[1],b[0]-a[0])),w=length(a,b);
  for(const [l,r,lo,hi] of openings){
    if(!(0<l&&l<r&&r<w&&0<lo&&lo<hi&&basinY+hi<parapet))throw new Error('Courtyard opening outside its wall');
  }
  const cuts=[0,w,...openings.flatMap(([l,r])=>[l,r])].sort((x,y)=>x-y);
  const order=openings.slice().sort((x,y)=>x[2]-y[2]);
  for(let i=1;i<cuts.length;i++){
    const l=cuts[i-1],r=cuts[i];
    let y=floor;
    for(const [u,v,lo,hi] of order){
      if(u>l||r>v)continue;
      stone(p,f,l,r,y,basinY+lo);
      y=basinY+hi;
    }
    stone(p,f,l,r,y,parapet);
  }
  for(const opening of openings)bay(p,f,opening);
  p.beam('cap',f(-.041,parapet-.035),f(w+.041,parapet-.035),.193,4,.081);
  panel(p,f,'lining',w,0,parapet-rim,parapet);
}
function wing(p:Plot,ring:Plan,parapet:number,openings:Opening[][],roofs:number[][]){
  for(const [i,a] of ring.entries()){
    if(ring===courtLink&&i%2)continue;
    side(p,a,ring[(i+1)%ring.length],parapet,openings[i]);
  }
  const roof=(i:number):Vec3=>[ring[i][0],parapet-rim,ring[i][1]];
  for(const [a,b,c,d] of roofs)p.quad('roof',roof(a),roof(b),roof(c),roof(d));
}

export const huabinLongtengCourtyard:ShanghaiSite={
  key:waterfrontCourtKey,ways:[],requires:[1303420409],
  build(_lots,material,font){
    const p=new Plot(material,font,...shoreOrigin,'Stone courtyard north of the marina');
    p.surface('stone','concrete',0xe1dcd0,.031,.834,.042);
    p.surface('roof','lid',0xd2cec4,.149,.686,.039);
    p.surface('base','concrete',0x9a9a92,.039,.841,.035);
    p.surface('glass','glazing',0x7193a0,.312,.224,.041);
    p.paint('course',0xb3afa4,.023,.764,.033);
    p.paint('lining',0xa6a294,.037,.779,.024);
    p.paint('cap',0xb8b7ae,.291,.583,.078);
    p.paint('sill',0xb5b2a7,.074,.776,.034);
    p.paint('cheek',0xbfbba9,.057,.817,.026);
    p.paint('soffit',0x706d66,.031,.857,.019);
    p.paint('shadow',0x292e2f,.129,.617,.024);
    p.paint('slat',0x555756,.219,.526,.041);
    p.paint('frame',0x323738,.349,.493,.042);
    p.paint('silver',0xc5c5be,.514,.452,.063);
    wing(p,highWing,highParapet,upper,[[0,1,2,3],[0,3,4,5]]);
    wing(p,lowWing,lowParapet,lower,[[0,1,2,5],[2,3,4,5]]);
    wing(p,courtLink,linkParapet,links,[[0,1,2,3]]);
    return p.finish();
  },
};
