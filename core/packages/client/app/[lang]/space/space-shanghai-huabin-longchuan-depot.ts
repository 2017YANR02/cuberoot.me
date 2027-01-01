import { block, front, length, type Face, type Plan } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { parkedBuses } from './space-shanghai-huabin-longchuan-depot-buses';
import {
  busGrade, busKiosk, busOffice, busShop, depotGate, depotKey, depotLocal as local, depotOfficeLot,
  depotOrigin, depotTrees, kioskHeight, layby, northOffices, officeGrade, officeHeight, shopHeight,
} from './space-shanghai-huabin-longchuan-depot-plan';
import { depotAprons } from './space-shanghai-huabin-longchuan-plan';
import { longchuanAsphalt } from './space-shanghai-huabin-longchuan-span';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { Plants, leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const grade=officeGrade+.65,level=busGrade+.65;
function surfaces({g,finish}:ReturnType<typeof block>,plot:Plot){
  const chalk=new Members(g,finish('White render',0xd6d3ca,.054,.84,.037));
  const ivory=new Members(g,finish('Pale yellow walls',0xd1b788,.051,.872,.033));
  const brick=new Members(g,exteriorFinish(finish('Red walls',0x925c47,.073,.858,.019),'brick'));
  const stone=new Members(g,finish('Stone returns',0x8c8981,.072,.792,.031));
  const clay=new Members(g,finish('Gable sheets',0xac6353,.214,.55,.041));
  const blue=new Members(g,finish('Blue cap',0x5484a4,.174,.579,.037));
  const slate=new Members(g,finish('Sheet roof',0x8f9394,.16,.563,.036));
  const coal=new Members(g,finish('Dark metal',0x3b4145,.292,.541,.029));
  const pane=new Members(g,curtain(finish('Sashes',0x576a73,.345,.277,.038),'screen'));
  const paving=new Members(g,plot.surface('Front walk','pavers',0xafa99c,.049,.821,.042));
  const asphalt=new Members(g,longchuanAsphalt(finish));
  const paint=new Members(g,finish('Bay paint',0xd5cab2,.023,.925,.066));
  const batches=[chalk,ivory,brick,stone,clay,blue,slate,coal,pane,paving,asphalt,paint];
  return {g,finish,chalk,ivory,brick,stone,clay,blue,slate,coal,pane,paving,asphalt,paint,batches};
}
export type DepotTrim=ReturnType<typeof surfaces>;
type Trim=DepotTrim;
function sides(plan:Plan,visit:(f:Face,w:number,i:number)=>void){
  for(const [i,a]of plan.entries()){
    const b=plan[(i+1)%plan.length];
    visit(front(local(a),local(b)),length(a,b),i);
  }
}
function windowBay(m:Trim,f:Face,x:number,lo:number,hi:number,w:number){
  sheet(m.coal,f,lo-.052,hi+.062,x-w/2-.055,x+w/2+.055,.124);
  sheet(m.pane,f,lo,hi,x-w/2,x+w/2,.156,0,0,2,1);
  sheet(m.slate,f,lo,hi,x-.047,x+.047,.196);
  sheet(m.slate,f,hi-.462,hi-.388,x-w/2,x+w/2,.192);
  box(f,m.stone,x,lo-.062,.156,w+.267,.098,.271);
}
function buildings(m:Trim){
  // Two high bands, then a separate flat-roofed single-storey return
  // beside the lay-by. The long first-floor sill follows the street.
  botanySlab(m.g,busOffice.map(local),officeHeight,m.chalk.material);
  sides(busOffice,(f,w,i)=>{
    const r=w/2;
    box(f,m.ivory,0,1.643,.018,w+.056,3.543,.107);
    box(f,m.stone,0,.298,.046,w+.111,.739,.129);
    for(let j=0;j<3;j++)sheet(m.slate,f,.156+j*.212,.166+j*.212,-r,r,.122);
    box(f,m.chalk,0,officeHeight-.316,.062,w+.062,.651,.154);
    const n=Math.round(w/4.773);
    if(i===0||i===2){
      box(f,m.chalk,0,1.628,.105,1.843,3.122,.173);
      box(f,m.slate,0,1.523,.194,1.687,2.92,.077);
      box(f,m.ivory,0,3.164,.361,2.803,.257,.794);
      return;
    }
    for(let k=0;k<n;k++){
      const u=w*((k+.5)/n-.5);
      windowBay(m,f,u,4.457,6.138,1.924);
      windowBay(m,f,u,2.118,3.238,1.946);
    }
    for(let k=1;k<n;k+=3)box(f,m.slate,r-w*k/n,3.194,.142,.104,6.633,.122);
  });
  for(const [k,plan]of [busShop,busKiosk].entries()){
    const h=k?kioskHeight:shopHeight;
    botanySlab(m.g,plan.map(local),h,k?m.ivory.material:m.chalk.material);
    sides(plan,(f,w,i)=>{
      const cap=k?m.stone:m.clay;
      box(f,cap,0,h-.084,.084,w+.126,.129,.257);
      box(f,m.stone,0,.233,.014,w+.043,.563,.105);
      if(i!==1)return;
      const n=k?3:6,r=w/2;
      box(f,cap,0,h-.84,.09,w+.084,.099,.287);
      for(let j=0;j<n;j++){
        const x=r-w*(j+.5)/n;
        if(j===n-2){
          box(f,m.slate,x,1.377,.041,1.314,2.592,.176);
          box(f,m.stone,x,2.722,.278,2.261,.147,.589);
        }else windowBay(m,f,x,1.058,h-1.071,k?1.581:2.342);
        box(f,m.slate,r-w*j/n,h-.513,.189,.032,.666,.073);
      }
    });
  }
  for(const [i,{points,height}]of northOffices.entries()){
    const metal=i?m.clay:m.blue;
    botanySlab(m.g,points.map(local),height,m.chalk.material);
    m.g.extrude({points:points.map(local)},height-.04,.261,metal.material);
    sides(points,(f,w)=>{
      box(f,metal,0,height-.072,.143,w+.297,.281,.347);
      const n=Math.floor(w/3.268);
      for(let j=0;j<n;j++){
        const x=w*((j+.5)/n-.5);
        windowBay(m,f,x,1.149,2.677,1.64);
        if(!i)windowBay(m,f,x,4.004,5.48,1.64);
      }
    });
    const f=front(local(points[i?0:4]),local(points[i?1:5]));
    const n=i?36:23;
    for(let j=0;j<n;j++){
      const x=(j-(n-1)/2)*.744;
      box(f,metal,x,height+.245,i?-2.976:-5.343,.067,.08,i?5.988:10.691);
    }
  }
}

function garden(m:Trim,plot:Plot){
  botanySlab(m.g,depotOfficeLot.map(local),grade,m.paving.material);
  botanySlab(m.g,layby.map(local),level,m.asphalt.material);
  depotAprons[0].build(m.paving,depotOrigin);
  depotAprons[1].build(m.asphalt,depotOrigin);
  for(let i=1;i<depotGate.length;i++){
    const a=local(depotGate[i-1]),b=local(depotGate[i]),w=length(a,b),f=front(a,b);
    if(i!==2){
      box(f,m.chalk,0,1.071,0,w+.032,2.389,.244);
      box(f,m.brick,0,2.302,0,w+.084,.142,.342);
      box(f,m.stone,0,.15,0,w,.453,.329);
      continue;
    }
    const r=w/2,n=36,top=(u:number)=>2.317+.513*(1-u*u/(r*r));
    for(const u of [-r,r]){
      box(f,m.brick,u,1.427,0,.414,2.934,.412);
      box(f,m.stone,u,2.928,0,.512,.099,.487);
    }
    for(let j=0;j<n;j++){
      const u=w*(j/n-.5),v=u+w/n;
      m.coal.strut(f(u,top(u)),f(v,top(v)),.073);
      m.coal.strut(f(v,.179),f(v,top(v)+.113),.035);
    }
    for(const h of [.253,.614,1.901])box(f,m.coal,0,h,0,w,.065,.084);
  }
  const plants=new Plants(plot);
  plot.surface('bark-ridge','bark',0x5d4b38,.03,.902,.019);
  for(const [i,p]of depotTrees.entries()){
    const [x,z]=local(p);
    const h=8.522+.983*Math.sin(3.884*i);
    plants.tree(i%3?'camphor':'plane',x,grade-.047,z,h,h*.345);
    plants.tuft(leaf.privet,x,grade-.066,z,2.274,.948);
  }
  plants.flush();
  m.g.group.add(...plot.finish().children);
}
export const longchuanDepot:ShanghaiSite={
  key:depotKey,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Longchuan south lay-by',depotOrigin,lots,material);
    const plot=new Plot(material,font,0,0,depotKey+' planting');
    const m=surfaces(site,plot);
    buildings(m);
    garden(m,plot);
    parkedBuses(m);
    for(const batch of m.batches)batch.flush();
    return site.group();
  },
};
