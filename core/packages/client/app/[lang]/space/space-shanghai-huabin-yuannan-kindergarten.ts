import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { schoolWindow } from './space-shanghai-huabin-school-window';
import { segment } from './space-shanghai-huabin-yuannan-lane-plan';
import { firstDistrict, type FirstDistrict } from './space-shanghai-huabin-yuannan-one';
import {
  curvedStair, earlyEast, earlyUpper, earlyWest, firstKindergartenKey, firstWays,
  kindergarten, nurseryFence, nurserySign, terraceStair,
} from './space-shanghai-huabin-yuannan-one-plan';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

function paint({site:{g,finish}}:FirstDistrict) {
  const coat=(name:string,c:number)=>new Members(g,finish(name,c,.053,.721,.041));
  return {
    mint:coat('Mint render',0x99c6b0),apricot:coat('Orange enamel',0xe38339),
    blue:coat('Blue piers',0x4277b1),grey:coat('Blue-grey plinth',0x8c9db1),
    ochre:coat('Ochre panels',0xdba54b),dark:coat('Green rail',0x557065),
  };
}
type Palette=ReturnType<typeof paint>;
const pitch=3.654,threshold=.183,terrace=threshold+pitch;
function schoolWing(scene:FirstDistrict,t:Palette,p:Plan,first:number,levels:number) {
  const {site,m,face,local}=scene;
  const base=first?terrace:-.366,top=threshold+levels*pitch;
  site.g.extrude({points:p.map(local)},top-.119,.187,m.roof.material);
  for(const [i,a] of p.entries()){
    const edge=segment(p[(i+1)%p.length],a);
    const f=face(edge),w=edge.width;
    if(levels>1){
      box(f,t.mint,0,top+.355,0,w+.086,.738,.295);
      box(f,m.cream,0,top+.783,.031,w+.159,.128,.386);
    }else{
      box(f,m.cream,0,top-.075,.024,w+.117,.281,.331);
      if(i>=5&&i<=8){
        const bars=Math.ceil(w/.461);
        for(let j=0;j<=bars;j++)box(f,t.dark,(j/bars-.5)*w,top+.583,0,.036,1.197,.044);
        for(const y of [.391,1.118])box(f,t.dark,0,top+y,0,w,.063,.063);
      }
    }
    if(w<2.29){
      sheet(t.mint,f,base,top,-w/2,w/2,0);
      continue;
    }
    const n=Math.max(1,Math.round(w/3.757)),step=w/n;
    let x=-w/2;
    for(let j=0;j<n;j++){
      const u=(j+.5)*step-w*.5,h=step*.5-.42;
      sheet(t.mint,f,base,top,x,u-h,0);
      let y=base;
      for(let k=first;k<levels;k++){
        const entry=p===earlyEast&&i===4&&j===1&&k<2||!k&&p===earlyWest&&i===8&&j===0;
        const floor=k*pitch+threshold,lo=floor+(entry?-.01:.805),hi=floor+3.073;
        const frame=p===earlyEast&&i===4&&j===3;
        sheet(t.mint,f,y,lo,u-h,u+h,0);
        schoolWindow(f,m.lime,m.pale,u-h,u+h,lo,hi,entry?2:3,2,j*3);
        if(frame){
          box(f,t.ochre,u+h+.314,floor+1.802,.091,.591,pitch,.253);
          box(f,t.blue,u-h-.316,floor+1.802,.091,.591,pitch,.251);
          for(const h1 of [.907,2.705]){
            const cx=u+h+.314,cy=floor+h1;
            for(let k=0;k<10;k++){
              const dot=(i:number)=>f(cx+.146*Math.cos(i*Math.PI/5),cy+.146*Math.sin(i*Math.PI/5),.238);
              m.steel.triangle(f(cx,cy,.238),dot(k),dot(k+1));
            }
          }
        }
        if(entry){
          box(f,m.cream,u,hi+.067,.548,h*2+.765,.176,1.196);
          box(f,m.stone,u,floor-.107,.664,h*2+.412,.219,1.541);
          for(const s of [-1,1])box(f,m.aluminium,u+s*.096,floor+1.121,.019,.044,.47,.061);
        }else box(f,m.cream,u,lo-.067,.098,h*2+.217,.125,.294);
        y=hi;
      }
      sheet(t.mint,f,y,top,u-h,u+h,0);
      x=u+h;
    }
    sheet(t.mint,f,base,top,x,w/2,0);
    if(!first)box(f,t.grey,0,.358,.016,w,.591,.083);
  }
}

function orangeStair({f,m}:FirstDistrict,{apricot,grey}:Palette) {
  const [[west,north],,[east,south]]=terraceStair;
  const depth=(south-north)/2,len=east-west-1.29,middle=threshold+pitch/2;
  box(f,grey,(east+west)/2,.179,(north+south)/2,east-west,.356,south-north);
  box(f,m.cream,east-.642,middle-.077,(north+south)/2,1.291,.222,2*depth);
  box(f,m.cream,west+.546,terrace-.112,north+.782,1.486,.236,2.313);
  box(f,apricot,east-.094,middle+.41,(north+south)/2,.182,1.093,2*depth);
  for(const side of [-1,1]){
    const z=side<0?south-depth*.5:north+depth*.5;
    const floor=side<0?threshold:middle;
    const x=(k:number)=>west+len*(side<0?k:1-k);
    for(let i=1;i<=10;i++)box(f,m.cream,x((i-.5)/10),floor+pitch*i/20-.109,z,len/10,.233,depth-.061);
    const wall=z+depth*.463;
    apricot.strut(f(x(0),floor+.416,wall),f(x(1),floor+pitch*.5+.416,wall),.161,4,1.176);
    m.cream.strut(f(x(0),floor+1.021,wall),f(x(1),floor+pitch*.5+1.021,wall),.192,4,.095);
    box(f,apricot,east-.639,middle+.439,wall,1.268,1.091,.181);
  }
  for(const x of [east-1.081,west+.336])box(f,m.cream,x,1.033,north+.291,.261,2.054,.269);
}

function curvedSteps({m,f}:FirstDistrict) {
  const [[x,z],,[u,v]]=curvedStair;
  const point=(t:number,side:number,h:number)=>f((x+u)/2+(.5-t)*2.38+Math.sin(t*Math.PI*2)*.641+side*.933,
    .098+t*(terrace-.098)+h,v+(z-v)*t);
  const n=18;
  for(let i=0;i<n;i++) {
    const a=i/n,b=(i+1)/n,rise=(terrace-.098)/n;
    m.plum.quad(point(a,-1,0),point(a,1,0),point(a,1,rise),point(a,-1,rise));
    m.stone.quad(point(a,-1,rise),point(a,1,rise),point(b,1,0),point(b,-1,0));
    for(const side of [-1,1]){
      m.aluminium.strut(point(a,side,0),point(a,side,.943),.061);
      for(const h of [.452,.939])
        m.aluminium.strut(point(a,side,h),point(b,side,h),.058);
      m.cream.strut(point(a,side,.051),point(b,side,.051),.139,4,.244);
    }
  }
}

function boundary({m,face,site}:FirstDistrict,t:Palette,font:Font){
  for(const edge of nurseryFence) {
    const f=face(edge),w=edge.width,n=Math.ceil(w/3.224);
    box(f,t.grey,0,.176,0,w,.364,.207);
    box(f,m.cream,0,.397,0,w,.108,.253);
    for(const y of [.493,1.715,1.956])box(f,m.iron,0,y,0,w,.063,.069);
    for(let i=0;i<=n*8;i++) {
      const x=w*(i/(n*8)-.5);
      if(i%8===0)box(f,m.iron,x,1.252,0,.097,1.782,.101);
      else{
        sheet(m.iron,f,.423,2.041,x-.021,x+.021,.009);
        sheet(m.iron,shift(f,x,0,Math.PI),.423,2.041,-.021,.021,.009);
      }
    }
  }
  const panel=shift(face(nurserySign),0,0,Math.PI);
  printSign(site.g,panel,font,signs.yuannanKindergarten,[0,1.333,.112],3.381,.566,t.apricot.material);
}

function gardens({m,f,trees}:FirstDistrict,t:Palette) {
  for(const [i,[u,v]] of kindergarten.plants.entries()) {
    const h=6.925+Math.sin(i*1.872)*1.619;
    trees.tree(f(u,.067,v),h,h*.426,7);
    const [x,,z]=f(u,.105,v);
    trees.plants.bush(x,.105,z,1.402,.883,i%2===0);
  }
  const bloom=(u:number,v:number,r:number,petals:Members)=>{
    const point=(a:number,d:number,y:number)=>f(u+d*Math.cos(a),y,v+d*Math.sin(a));
    for(let k=0;k<24;k++) {
      const a=k*Math.PI/12,b=(k+1)*Math.PI/12;
      const ray=(w:number)=>point(w,r*(.78+.217*Math.sin(w*6)),.087);
      petals.triangle(f(u,.087,v),ray(b),ray(a));
      m.cream.triangle(f(u,.099,v),point(b,r*.293,.099),point(a,r*.293,.099));
    }
  };
  bloom(-23.916,86.029,1.547,t.ochre);
  bloom(-44.751,90.183,1.294,t.apricot);
  bloom(-11.55,83.664,1.01,t.blue);
}
export const firstKindergarten:ShanghaiSite={
  key:firstKindergartenKey,ways:firstWays[firstKindergartenKey],
  build(lots,material,font){
    const site=block(firstKindergartenKey,kindergarten.anchor,lots,material);
    const canopy=neighboringTrees(material,font,'Yuannan No. 1 garden');
    const scene=firstDistrict(site,kindergarten,canopy),t=paint(scene);
    schoolWing(scene,t,earlyEast,0,3);
    schoolWing(scene,t,earlyWest,0,1);
    schoolWing(scene,t,earlyUpper,1,3);
    orangeStair(scene,t);
    curvedSteps(scene);
    boundary(scene,t,font);
    gardens(scene,t);
    for(const batch of Object.values(t))batch.flush();
    return scene.finish();
  },
};
