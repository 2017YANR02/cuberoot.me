import { block, front, length, localFace, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { footGrade } from './space-shanghai-huabin-longchuan-foot-plan';
import {
  bankScreens, northBankKey, northFir, northGuardA, northGuardB, northRows, redNorthKey, type NorthBlock,
} from './space-shanghai-huabin-longchuan-north-plan';
import { condenser, roof, surfaces, yard } from './space-shanghai-huabin-longchuan-rows';
import { longchuanYards, yardGrade } from './space-shanghai-huabin-longchuan-shells-plan';
import { bridgeLocal, bridgeTop } from './space-shanghai-huabin-longchuan-span-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

type Trim=ReturnType<typeof surfaces>;
type Relative=(q:Point)=>Point;
const windowGlass=(m:Trim,n:number)=>m.windows[Math.floor(31.5+29*Math.sin(n*1.786))%3];
export function windowBay(m:Trim,f:Face,x:number,y:number,r:number,h:number,n:number,at=.049){
  const frame=n%6?m.chalk:m.coal;
  sheet(frame,f,y-.048,y+h+.057,x-r-.056,x+r+.056,at);
  sheet(windowGlass(m,n),f,y,y+h,x-r,x+r,at+.021);
  sheet(frame,f,y,y+h,x-.032,x+.032,at+.039);
  sheet(frame,f,y+h-.475,y+h-.426,x-r,x+r,at+.037);
}
export function portal(m:Trim,f:Face,x:number){
  box(f,m.dark,x,1.123,.167,2.181,2.321,.393);
  sheet(m.coal,f,.016,2.149,x-.827,x+.827,.372);
  for(const s of [-1,1]){
    const u=x+s*.39;
    sheet(m.windows[0],f,.468,2.026,u-.333,u+.333,.392);
    box(f,m.chalk,x+s*.123,1.115,.437,.036,.534,.073);
  }
  box(f,m.enamel,x,2.374,.723,2.677,.197,1.537);
  box(f,m.grey,x,2.49,.749,2.741,.068,1.625);
}

// The grouped projecting windows face south. Retain the long recesses
// predicted by the five gaps, including the side lights on both reveals.
function sunlight(m:Trim,f:Face,row:NorthBlock,phase:number){
  const {fronts,gaps,levels,pitch,eave,depth,half}=row;
  for(const [i,{left,right}]of fronts.entries()){
    const count=Math.max(1,Math.round((right-left)/4.258));
    const step=(right-left)/count,r=step*.5-.182;
    box(f,m.dark,(right+left)/2,.241,.054,right-left,.542,.186);
    for(let j=0;j<count;j++){
      const u=left+(j+.5)*step;
      for(let k=0;k<levels;k++){
        const n=i*17+j*3+k*13+phase;
        const y=k*pitch+.129,sill=y+1.002,hi=y+pitch-.198;
        const wall=(i+phase)%4===0?m.enamel:m.peach,frame=n%7?m.chalk:m.coal;
        const d=n%5===0?.252:.163;
        const pane=windowGlass(m,n);
        sheet(wall,f,y,sill,u-r-.026,u+r+.026,.07);
        sheet(pane,f,sill,hi,u-r,u+r,d,0,k,3,k+1);
        for(const a of [-1,1]){
          const x=u+r*a;
          const from=a<0?d:.023,to=a<0?.023:d;
          pane.quad(f(x,sill,from),f(x,hi,from),f(x,hi,to),f(x,sill,to));
        }
        for(let h=0;h<=5;h++){
          const x=u+(h/5-.5)*r*2;
          sheet(frame,f,sill,hi,x-.033,x+.033,d+.013);
        }
        sheet(frame,f,hi-.431,hi-.361,u-r,u+r,d+.019);
        box(f,m.chalk,u,sill-.061,d/2,2*r+.222,.121,d+.248);
        box(f,m.enamel,u,hi+.065,d/2,2*r+.234,.157,d+.155);
        if(n%9===1){
          for(let j=-3;j<=3;j++)sheet(m.grey,f,sill,hi-.31,u+j*.347-.015,u+j*.347+.015,d+.176);
          for(let j=0;j<2;j++)sheet(m.grey,f,sill+j*1.041,sill+.052+j*1.041,u-r,u+r,d+.188);
        }
        if(k>0&&n%8===3)condenser(m,f,u-r+.537,sill-.479,.094);
      }
    }
  }
  for(const [i,u]of gaps.entries()){
    const inner:Face=(x,y,d=0)=>f(x+u,y,d-depth);
    const width=half-.267;
    for(let k=0;k<levels;k++){
      const y=k*pitch+.813;
      windowBay(m,inner,0,y,width,1.678,k*23+i+phase);
      if(k>0&&(k+i)%3===0)condenser(m,inner,.179,y-.441,.074);
      for(const dir of [-1,1]){
        const light:Face=(x,y,d=0)=>inner((half-d)*dir,y,depth*.527+dir*x);
        windowBay(m,light,0,y+.166,.597,1.337,k*17+i+phase);
      }
    }
    m.grey.strut(inner(half-.106,.137,.157),inner(half-.106,eave,.157),.101,5);
  }
}
function residential(m:Trim,relative:Relative,row:NorthBlock,index:number){
  const {points,angle,east,eave,length:l,width,pitch,levels}=row;
  const outline=points.map(relative);
  botanySlab(m.g,outline,eave-.189,m.enamel.material);
  const p=localFace(...relative(east),angle),r=width/2;
  const sunny:Face=(x,y,d=0)=>p(x,y,r+d);
  const back:Face=(x,y,d=0)=>p(-x-l/2,y,-r-d);
  const ridge:Face=(u,y,v=0)=>p(v,y,-u);
  box(p,m.dark,-l/2,eave-.204,0,l+.297,.128,width+.33);
  box(p,m.chalk,-l/2,eave-.07,0,l+.522,.202,width+.532);
  if(levels>4)roof(m,ridge,row);
  else{
    box(p,m.red,-l/2,eave+.175,0,l-.159,.283,width-.231);
    for(let i=0;i<14;i++)box(p,m.ridge,-l*(i+.5)/14,eave+.324,0,.085,.059,width-.257);
  }
  sunlight(m,sunny,row,index);
  const n=Math.max(1,Math.round(l/3.267)),step=l/n;
  for(let j=0;j<n;j++){
    const u=(j+.5-n/2)*step,stair=j%5===2;
    for(let k=0;k<levels;k++){
      if(k===0&&stair){portal(m,back,u);continue;}
      const y=k*pitch+(stair?.697:1.052);
      windowBay(m,back,u,y,stair?.677:.994,1.547,k*17+j+index);
      if(k>0&&!stair&&(j*3+k*11)%9===3)condenser(m,back,u+.296,y-.417,.083);
    }
    if(stair)m.grey.strut(back(u-1.228,.047,.114),back(u-1.228,eave,.114),.087);
  }
  box(back,m.dark,0,.219,.049,l,.547,.174);
  for(const side of [-1,1]){
    const end:Face=(u,y,d=0)=>p((side>0?0:-l)+side*d,y,-side*u);
    for(let k=0;k<levels;k++)for(const x of [-r*.471,r*.46]){
      const y=k*pitch+1.044;
      windowBay(m,end,x,y,.855,1.456,k+index);
      if(k>0&&(k+index)%4===0&&x<0)condenser(m,end,x+.248,y-.464,.041);
    }
    for(let k=1;k<levels;k++)sheet(m.grey,end,k*pitch+.147,k*pitch+.184,-r,r,.023);
    m.grey.strut(end(-.174,.052,.084),end(-.174,eave,.084),.089,5);
    box(end,m.dark,0,.227,.074,width,.517,.173);
  }
}

// The tree by the north parapet has a thin leader and broad, low
// horizontal branches. Use smaller sprays as the leader tapers.
function evergreen(plot:Plot,plants:Plants,x:number,z:number){
  const y=yardGrade+.65,h=12.754;
  plot.taper('bark-ridge',[x,y-.14,z],[x,y+h,z],.393,.062,7);
  for(let j=0;j<45;j++){
    const p=j/45,a=j*2.39996+.217*Math.sin(j*2.143);
    const c=Math.cos(a),s=Math.sin(a),r=(1.1-p)*(2.969+.637*Math.sin(j*3.377));
    const k=y+2.27+(h-2.439)*p;
    const point=(t:number):Vec3=>[x+r*c*t,k-r*(.172+.241*Math.sin(j*1.67))*t,z+r*s*t];
    plot.taper('bark-ridge',point(0),point(.862),.118*(1-p*.747),.022,4);
    for(let i=0;i<3;i++){
      const [u,v,w]=point(.328+i*.259);
      plants.spray(leaf.camphor,'tree',u,v,w,r*.863,.367+r*.262,-a,.215,.128*Math.cos(j+i));
    }
  }
}
function gate(m:Trim,relative:Relative){
  const f=front(relative(northGuardB),relative(northGuardA)),w=length(northGuardA,northGuardB);
  const high=bridgeTop(bridgeLocal(...northGuardA)[1]),low=.111;
  const p=(t:number,y:number,d=0)=>f(w*(t-.5),y+high+(low-high)*t,d);
  m.dark.strut(p(0,.004),p(1,.004),.182,4,.172);
  for(const h of [.178,1.068])m.coal.strut(p(0,h),p(1,h),.073);
  const bays=Math.max(1,Math.round(w/2.149));
  for(let i=0;i<=bays*12;i++){
    const t=i/(bays*12),post=i%12===0;
    m.coal.strut(p(t,post?.034:.173),p(t,post?1.16:1.064),post?.089:.038);
  }
  for(const t of [.082,.354,.927])m.grey.strut(p(t,.136),p(t,.408,-.069),.062);
}
function screens(m:Trim,plants:Plants,relative:Relative){
  for(const [i,screen]of bankScreens.entries()){
    const {row,left,right,back,out,r,points,height}=screen;
    const f=localFace(...relative(row.east),row.angle);
    const bays=12,span=(right-left)/bays;
    botanySlab(m.g,points.map(relative),.506,m.dark.material);
    box(f,m.chalk,(left+right)/2,.518,out,right-left+.226,.088,2*r+.041);
    for(const u of [left,right]){
      box(f,m.enamel,u,.941,(out+back)/2,2*r,.927,out-back);
      box(f,m.chalk,u,1.417,(out+back)/2,.224,.083,out-back);
    }
    for(let j=0;j<=bays;j++){
      const u=left+j*span;
      box(f,m.enamel,u,.956,out,.262,1.034,.255);
      box(f,m.chalk,u,height-.047,out,.319,.094,.313);
      if(j===bays)continue;
      if((i+j)%2===0){
        box(f,m.enamel,u+span*.5,.939,out,span,.914,.169);
        box(f,m.chalk,u+span*.5,1.404,out,span,.082,.206);
        continue;
      }
      for(const y of [.652,1.322])m.coal.strut(f(u,y,out),f(u+span,y,out),.054);
      for(let k=1;k<=19;k++){
        const x=u+span*k/20;
        m.coal.strut(f(x,.616,out),f(x,1.378,out),.026);
      }
      for(let k=0;k<4;k++){
        const [x,,z]=f(u+(k+.5)*span/4,0,out-.54);
        plants.tuft(k===2?leaf.spiraea:leaf.privet,x,-.041,z,1.353,1.209+.174*Math.sin(j*4+k),4,.126);
      }
    }
  }
}
function outside(m:Trim,plot:Plot,relative:Relative,bank:typeof northRows[number]){
  const plants=new Plants(plot);
  plot.surface('bark-ridge','bark',0x594737,.051,.821,.016);
  const walk=m.finish('Courtyard aggregate',0xab9e87,.029,.871,.024);
  for(const path of bank.paths)botanySlab(m.g,path.map(relative),footGrade+.65,walk);
  if(bank.key===northBankKey){
    gate(m,relative);
    screens(m,plants,relative);
  }
  for(const [i,p]of bank.trees.entries()){
    const [x,z]=relative(p),h=7.811+1.361*Math.cos(i*4.137);
    if(p===northFir)evergreen(plot,plants,x,z);
    else plants.tree(i%4?'camphor':'plane',x,yardGrade+.65,z,h,2.711+.5*Math.cos(i*2.384));
    plants.tuft(i%5?leaf.privet:leaf.spiraea,x+.16,-.08,z,2.287,.866,4,.154);
  }
  plants.flush();
  m.g.group.add(...plot.finish().children);
}

export const longchuanNorthSites:ShanghaiSite[]=northRows.map(bank=>({
  key:bank.key,ways:[],requires:[163798693],
  build(lots,material,font){
    const {key,origin,rows}=bank;
    const relative:Relative=([x,z])=>[x-origin[0],z-origin[1]];
    const name=key===redNorthKey?'north roofs':key===northBankKey?'north bank':'north lane';
    const site=block('Longchuan '+name,origin,lots,material);
    const m=surfaces(site);
    for(const [i,row]of rows.entries())residential(m,relative,row,i);
    const plot=new Plot(material,font,0,0,key+' trees');
    if(key===redNorthKey)yard(m,plot,longchuanYards.findIndex(y=>y.key===key),relative);
    else outside(m,plot,relative,bank);
    for(const batch of m.batches)batch.flush();
    return site.group();
  },
}));
