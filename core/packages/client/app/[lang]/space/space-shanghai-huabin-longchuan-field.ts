import { block, front, length, type Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import {
  ballGrade, baskets, fieldCourts, fieldGrade, fieldKey, fieldLocal, fieldLot, fieldOrigin,
  fieldRails, fieldRun, fieldTrees, hallLevels, hallOutline, hallPitch, hallRoof, runGrade, shadeBed,
} from './space-shanghai-huabin-longchuan-field-plan';
import { surfaces } from './space-shanghai-huabin-longchuan-rows';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function finish(site:ReturnType<typeof block>){
  const m=surfaces(site);
  const white=new Members(m.g,m.finish('Court paint',0xe5e2ce,.046,.791,.076));
  const green=new Members(m.g,m.finish('Enamel support',0x215e53,.286,.55,.037));
  const net=new Members(m.g,m.finish('Wire mesh',0x354a41,.239,.587,.013));
  m.batches.push(white,green,net);
  return {...m,white,green,net};
}
type Trim=ReturnType<typeof finish>;

function hall(m:Trim){
  const points=hallOutline.map(fieldLocal);
  botanySlab(m.g,points,hallRoof,m.enamel.material);
  m.g.extrude({points},hallRoof-.042,.087,m.dark.material);
  for(let j=0;j<points.length;j++){
    const a=points[j],b=points[(j+1)%points.length],w=length(a,b);
    const f=front(a,b),south=j>=6&&j<=14;
    box(f,m.dark,0,.569,.057,w,1.237,.168);
    box(f,m.chalk,0,hallRoof+.149,.04,w+.096,.433,.223);
    box(f,m.grey,0,hallRoof+.392,.074,w+.138,.079,.297);
    if(w<2.56)continue;
    const n=Math.round(w/3.963),stride=(w-.362)/n;
    for(let k=0;k<hallLevels;k++){
      const y=.169+k*hallPitch,lo=y+.949,hi=y+hallPitch-.352;
      box(f,m.dark,0,y+.82,.158,w,.091,.359);
      if(south)box(f,m.enamel,0,hi+.113,.239,w+.04,.142,.657);
      for(let i=0;i<n;i++){
        const x=(i+.5-n/2)*stride,r=stride*(south?.411:.369);
        const door=k===0&&i===Math.floor(n/2)&&(j===8||j===10||j===12);
        const bottom=door?.068:lo;
        sheet(m.coal,f,bottom-.021,hi+.021,x-r-.071,x+r+.071,.046);
        sheet(m.windows[(k+j+2*i)%3],f,bottom,hi,x-r,x+r,.078,0,k,3,k+1);
        for(const u of [-r/3,r/3])sheet(m.chalk,f,bottom,hi,x+u-.027,x+u+.027,.123);
        sheet(m.chalk,f,hi-.514,hi-.453,x-r,x+r,.139);
        if(door){
          box(f,m.chalk,x,hi,.68,r*2+.736,.164,1.589);
          box(f,m.grey,x,.016,.641,r*2+.404,.223,1.36);
        }
      }
    }
    if(south)for(let j=1;j<n;j++){
      const x=(j-n*.5)*stride;
      box(f,m.enamel,x,hallRoof*.493,.099,.186,hallRoof-.26,.39);
    }
  }
  const f:Face=(u,y,d=0)=>pos(u,y,d);
  for(const u of [-32.347,-17.964,3.669,21.147]){
    box(f,m.dark,u,hallRoof+.358,-29.348,3.978,.735,4.106);
    box(f,m.grey,u,hallRoof+.759,-29.348,4.21,.106,4.29);
  }
}

const surface=ballGrade+.65;
function pos(x:number,y:number,z:number):Vec3{
  const [u,v]=fieldLocal([x,z]);
  return [u,y,v];
}
function arc(m:Members,x:number,z:number,r:number,lo:number,hi:number,h:number,w=.066,n=24){
  const p=(a:number,b:number)=>pos(x+(r+b)*Math.cos(a),h,z+(r+b)*Math.sin(a));
  for(let k=0;k<n;k++){
    const a=lo+(hi-lo)*k/n,b=lo+(hi-lo)*(k+1)/n;
    m.quad(p(a,0),p(b,0),p(b,w),p(a,w));
  }
}
function hoop(m:Trim,x:number,side:number){
  const p=(u:number,y:number,z:number)=>pos(x+u,surface+y,z*side);
  box((u,y,v=0)=>p(u*side,y,v),m.green,0,.406,15.429,.58,.942,.536);
  m.green.strut(p(0,.851,15.429),p(0,3.48,15.06),.213);
  m.green.strut(p(0,3.474,15.06),p(0,3.028,12.441),.159);
  for(const u of [-.542,.542])m.green.strut(p(0,2.46,15.208),p(u,3.541,12.481),.088);
  const f:Face=(u,y,d=0)=>p(-u*side,y,12.341-d);
  box(f,m.white,0,3.45,0,1.814,1.081,.073);
  for(const u of [-.306,.306])box(f,m.red,u,3.287,.054,.039,.442,.033);
  for(const y of [3.069,3.498])box(f,m.red,0,y,.055,.643,.037,.034);
  box(f,m.red,0,3.046,.13,.123,.039,.279);
  const at=(j:number,y:number,r:number)=>p(r*Math.cos(j*Math.PI/8),y,11.959+r*Math.sin(j*Math.PI/8));
  for(let j=0;j<16;j++){
    m.red.strut(at(j,3.052,.222),at(j+1,3.052,.222),.032,5);
    if(j%2===0)m.white.strut(at(j,3.035,.222),at(j+1,2.736,.133),.012);
  }
}
function court(m:Trim,x:number){
  const mark=(u:number,v:number,w:number,d:number,h=.009)=>{
    m.white.quad(pos(x+u-w,surface+h,v-d),pos(x+u-w,surface+h,v+d),
      pos(x+u+w,surface+h,v+d),pos(x+u+w,surface+h,v-d));
  };
  mark(0,0,7.426,.032);
  arc(m.white,x,0,1.741,0,2*Math.PI,surface+.017);
  for(const side of [-1,1]){
    mark(7.458*side,0,.032,13.732);
    mark(0,13.718*side,7.421,.032);
    for(const u of [-2.419,2.419])mark(u,10.832*side,.032,2.843);
    mark(0,7.967*side,2.451,.032);
    arc(m.white,x,7.975*side,1.748,0,2*Math.PI,surface+.017);
    arc(m.white,x,11.969*side,6.619,side===1?Math.PI:0,side===1?2*Math.PI:Math.PI,surface+.017);
    hoop(m,x,side);
  }
}

function rails(m:Trim){
  const path=fieldRails.map(fieldLocal);
  for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j],f=front(a,b),w=length(a,b),top=j<=2?4.283:2.681;
    box(f,m.dark,0,.212,0,w,.568,.193);
    for(const y of [.526,(top+.526)/2,top-.09])box(f,m.green,0,y,0,w,.071,.087);
    for(let n=1;n<12;n++){
      if(n===6)continue;
      const y=.526+(top-.616)*n/12;
      m.net.strut(f(-w*.5,y,-.039),f(w*.5,y,-.039),.021);
    }
    const n=Math.ceil(w/3.227);
    for(let i=0;i<n;i++)box(f,m.green,w*(i/n-.5),top*.5,0,.079,top,.093);
    const bars=Math.ceil(w/.215);
    for(let i=0;i<bars;i++){
      const u=w*((i+.5)/bars-.5);
      sheet(m.net,f,.524,top-.113,u-.019,u+.019,.014);
      sheet(m.net,(u,y,d=0)=>f(-u,y,-d),.524,top-.113,u-.019,u+.019,.014);
    }
  }
}

export const longchuanField:ShanghaiSite={
  key:fieldKey,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Longchuan sports ground',fieldOrigin,lots,material),m=finish(site);
    const plot=new Plot(material,font,0,0,fieldKey+' planting'),plants=new Plants(plot);
    plot.surface('bark-ridge','bark',0x5b4a36,.027,.886,.014);
    const grass=plot.surface('Track margin','turf',0x68784b,.021,.931,.008);
    const running=m.finish('Red rubber',0xa7533d,.037,.893,.024);
    const green=m.finish('Green acrylic',0x36745e,.031,.812,.022);
    botanySlab(m.g,fieldLot.map(fieldLocal),fieldGrade+.65,grass);
    botanySlab(m.g,fieldRun.map(fieldLocal),runGrade+.65,running);
    botanySlab(m.g,fieldCourts.map(fieldLocal),surface,green);
    const planted=shadeBed.map(fieldLocal);
    const [x0,z0]=fieldLocal(fieldTrees[0]);
    botanySlab(m.g,planted,surface+.086,grass);
    for(const [i,[x,z]]of planted.entries()){
      const [u,v]=planted[(i+1)%planted.length];
      m.dark.strut([x,surface+.054,z],[u,surface+.054,v],.148);
      if(i%4===0)plants.bush(x0+.651*(x-x0),surface+.096,z0+.651*(z-z0),.546,.49);
    }
    for(const x of baskets)court(m,x);
    hall(m);
    rails(m);
    for(const [i,p]of fieldTrees.entries()){
      const [x,z]=fieldLocal(p);
      const h=i===0?12.377:7.312+.722*Math.sin(i);
      plants.tree(i%2?'plane':'camphor',x,i===0?surface-.109:-.058,z,h,h*(i===0?.513:.334));
      if(i)plants.bush(x,-.071,z,1.194,.731);
    }
    plants.flush();
    site.g.group.add(...plot.finish().children);
    for(const batch of m.batches)batch.flush();
    return site.group();
  },
};
