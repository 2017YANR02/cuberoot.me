import { block, front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { surfaces } from './space-shanghai-huabin-longchuan-campus';
import { fieldLocal as local, fieldOrigin } from './space-shanghai-huabin-longchuan-field-plan';
import {
  amenityBeds, amenityTrees, fitnessGrade, fitnessKey, fitnessLot,
  hallEntry, hallFoot, hallHeight, roofHall, roofHallHeight, serviceEntry, serviceFoot, serviceHeight,
} from './space-shanghai-huabin-longchuan-fitness-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { Plants, leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const floor=fitnessGrade+.65;
const point=(p:Point,y:number):Vec3=>{
  const [x,z]=local(p);
  return [x,y,z];
};
type Trim=ReturnType<typeof surfaces>;
function edges(plan:Plan,visit:(f:Face,w:number,index:number)=>void){
  const p=plan.map(local);
  for(const [i,a]of p.entries()){
    const b=p[(i+1)%p.length];
    visit(front(a,b),length(a,b),i);
  }
}

function glazed(m:Trim,f:Face,left:number,right:number,start:number,end:number,broad:boolean){
  const w=right-left,n=Math.max(2,Math.floor(w/(broad?1.732:2.068)));
  sheet(m.dark,f,start-.079,end+.048,left-.069,right+.069,.047);
  sheet(broad?m.blue:m.glass,f,start,end,left,right,.071,.071,0,n,1);
  for(const y of [start+(broad?1.027:.473),end-.798])
    sheet(m.silver,f,y-.056,y+.032,left,right,.128);
  for(let i=0;i<=n;i++){
    const x=left+i*w/n;
    sheet(m.dark,f,start,end,x-.056,x+.056,.151);
    if(i%2===0){
      const a=f(x,start,.187),b=f(x,end,.187);
      m.silver.strut(a,b,.081,4,.155);
    }
  }
}

function entry(m:Trim,lamp:Members,[x,z]:Point){
  const at=front(local([x+1,z]),local([x-1,z]));
  box(at,m.grey,0,1.927,.173,5.801,3.754,.183);
  for(const dir of [-1,1]){
    for(let k=0;k<2;k++){
      const mid=dir*(.703+k*1.419);
      box(at,m.blue,mid,1.886,.277,1.364,3.564,.082);
      box(at,m.silver,mid,1.051,.337,1.333,.044,.039);
    }
    box(at,m.stone,dir*3.221,2.017,.384,.686,4.016,.898);
    box(at,m.silver,dir*.127,1.106,.38,.039,.697,.044);
  }
  box(at,m.grey,0,3.988,.826,7.188,.215,1.739);
  box(at,m.white,0,4.161,1.658,7.403,.404,.168);
  box(at,m.silver,0,4.368,1.627,7.439,.038,.247);
  box(at,m.silver,0,3.166,.334,5.676,.089,.097);
  for(let j=-2;j<=2;j++)box(at,m.dark,j*1.421,1.896,.331,.069,3.671,.078);
  for(let i=-2;i<=2;i++)box(at,lamp,1.258*i,3.857,.988,.458,.054,.129);
}

function hall(m:Trim,lamp:Members){
  const ring=hallFoot.map(local);
  botanySlab(m.g,ring,hallHeight,m.white.material);
  const hi=hallHeight+.538;
  m.g.extrude({points:ring},hallHeight-.017,hi-hallHeight+.017,m.grey.material);
  edges(hallFoot,(f,w,i)=>{
    const frontSide=i===3,rear=i===1;
    const r=w/2;
    if(frontSide||rear||i===4)glazed(m,f,-r+.43,r-.431,floor+.269,3.939,true);
    if(frontSide)entry(m,lamp,hallEntry);
    box(f,m.grey,0,4.043,.096,w,.148,.278);
    // Folded white panels above a recessed strip of full-height glass.
    // The creases have a shallow bevel and self-shadow in oblique views.
    const n=Math.ceil(w/.856);
    for(let j=0;j<n;j++){
      const x=-r+j*w/n,e=x+w/n,a=x+.178;
      const folded=(u:number,v:number,d:number,t:number,s:Members)=>{
        s.quad(f(v,4.12,t),f(v,hi,t),f(u,hi,d),f(u,4.12,d));
      };
      folded(x,a,.106,.309,m.silver);
      folded(a,e,.309,.106,m.white);
      m.grey.triangle(f(x,4.12,.106),f(e,4.12,.106),f(a,4.12,.309));
      m.white.triangle(f(a,hi,.309),f(e,hi,.106),f(x,hi,.106));
    }
    box(f,m.silver,0,hi-.062,.159,w+.079,.143,.369);
  });
  m.g.extrude({points:roofHall.map(local)},hallHeight-.117,roofHallHeight-hallHeight+.117,m.stone.material);
  edges(roofHall,(f,w,i)=>{
    if(i%2||i===2)glazed(m,f,-w/2+.731,w/2-.731,hallHeight+.849,roofHallHeight-.326,false);
    box(f,m.white,0,roofHallHeight+.084,.197,w+.099,.292,.628);
  });
  const f=front(ring[3],ring[4]);
  for(let i=0;i<6;i++){
    const x=-17.928+i*3.528;
    box(f,m.silver,x,hi+.104,-14.63,2.685,.314,23.827);
    box(f,m.side,x,hi+.291,-14.63,2.498,.081,23.409);
    for(let j=1;j<7;j++)box(f,m.grey,x,hi+.377,-2.93-j*3.343,2.653,.068,.088);
  }
}

function wing(m:Trim,lamp:Members){
  const ring=serviceFoot.map(local);
  botanySlab(m.g,ring,serviceHeight,m.stone.material);
  m.g.extrude({points:ring},serviceHeight-.036,.725,m.grey.material);
  edges(serviceFoot,(f,w,i)=>{
    const frontSide=i===9,rounded=i>0&&i<9;
    const r=w/2-(rounded?.096:.878);
    for(let j=0;j<5;j++){
      const base=j===0?floor:4.511+(j-1)*4.212;
      const lo=base+(j===0?.233:frontSide||rounded?.731:1.177);
      const top=j===0?3.881:base+3.682;
      glazed(m,f,-r,r,lo,top,!j);
      if(rounded||frontSide){
        const shade=rounded?.239:.451;
        box(f,m.white,0,top+.213,.174,w+.098,.361,shade*2);
        if(frontSide){
          const n=Math.floor(w/3.62);
          for(let k=0;k<=n;k++){
            const u=-r+2*r*k/n;
            m.white.strut(f(u,lo-.067,.257),f(u,top,.257),.127,4,.453);
          }
        }
      }
    }
    if(frontSide)entry(m,lamp,serviceEntry);
    box(f,m.white,0,serviceHeight+.592,.092,w+.089,.238,.349);
  });
  const f=front(ring[9],ring[10]);
  for(let k=-1;k<=1;k++){
    const u=k*14.316,h=serviceHeight+.69;
    box(f,m.stone,u,h+.827,-16.438,10.57,1.817,7.833);
    box(f,m.silver,u,h+1.797,-16.438,10.846,.156,8.076);
    for(let j=0;j<6;j++)sheet(m.dark,f,h+.273+j*.209,h+.381+j*.209,u-4.857,u+4.857,-12.421);
    box(f,m.silver,u,h+.49,-6.077,10.693,1.049,3.032);
    for(let n=0;n<4;n++){
      const x=u+(n-1.5)*2.548;
      m.grey.strut(f(x,h+1.015,-6.077),f(x,h+1.175,-6.077),1.951,10);
    }
  }
}
function beds(m:Trim,plot:Plot){
  const plants=new Plants(plot);
  plot.surface('bark-ridge','bark',0x5e4d37,.034,.905,.018);
  const grass=plot.surface('Planting','turf',0x768a58,.033,.944,.024);
  for(const [k,p]of amenityBeds.entries()){
    const y=floor+(k<3?.136:.169);
    m.g.extrude({points:p.map(local)},floor-.044,y-floor+.044,grass);
    for(const [i,a]of p.entries())m.stone.strut(point(a,y),point(p[(i+1)%p.length],y),.231,4,.097);
    if(k<3)for(let u=p[0][0]+.698;u<p[1][0]-.661;u+=1.451){
      const [x,z]=local([u,p[0][1]+1.073]);
      plants.tuft(k%2?leaf.spiraea:leaf.privet,x,y-.048,z,1.358,.537);
    }
  }
  for(const [i,p]of amenityTrees.entries()){
    const [x,z]=local(p);
    plants.tree(i%2?'camphor':'lime',x,floor+.134,z,7.16+.753*Math.sin(5.147*i),2.731);
    plants.bush(x,floor+.114,z,1.329,.761);
  }
  plants.flush();
  m.g.group.add(...plot.finish().children);
}
export const longchuanFitness:ShanghaiSite={
  key:fitnessKey,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Longchuan north amenities',fieldOrigin,lots,material);
    const m=surfaces(site),city=civicFinishes(site.finish);
    const lamp=new Members(m.g,m.finish('Porch lights',0xffe3bd,.13,.563,1.613));
    botanySlab(m.g,fitnessLot.map(local),floor,city('pale-pavers'));
    hall(m,lamp);
    wing(m,lamp);
    beds(m,new Plot(material,font,0,0,fitnessKey+' trees'));
    for(const batch of [...m.batches,lamp])batch.flush();
    return site.group();
  },
};
