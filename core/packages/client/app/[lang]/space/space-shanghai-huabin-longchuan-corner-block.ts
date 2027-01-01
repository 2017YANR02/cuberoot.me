import { printSign } from './space-bund-chen-square-inscriptions';
import { between, block, front, length, localFace, type Point, type Plan } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import {
  cornerGarden, cornerGrid, cornerReturn, cornerSign, cornerTrees,
  longchuanCornerBlock, longchuanCornerLots, yardGrade,
} from './space-shanghai-huabin-longchuan-shells-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const centre:Point=[-6257,12111];
const local=([x,z]:Point):Point=>[x-centre[0],z-centre[1]];
const at=([x,z]:Point,y:number):Vec3=>[x,y,z];
const eave=3.904;
function palette({g,finish}:ReturnType<typeof block>){
  const render=(name:string,color:number)=>new Members(g,
    exteriorFinish(finish(name,color,.048,.91,.035),'dash'));
  const cream=render('Gable stucco',0xdcc99c);
  const yellow=render('Ochre walls',0xd4b170);
  const rose=render('Corner piers',0xaf6a55);
  const blade=new Members(g,finish('Sheet metal',0xb6babb,.254,.56,.028));
  const zinc=new Members(g,finish('Blue roof',0x637f9c,.183,.552,.044));
  const iron=new Members(g,finish('Grey posts',0x5e666d,.25,.531,.024));
  const red=new Members(g,exteriorFinish(finish('Weathered terracotta',0x944d3e,.041,.829,.018),'tile'));
  const ridge=new Members(g,finish('Clay edges',0x673d32,.044,.837,.018));
  const blue=new Members(g,finish('Street blue',0x2b5587,.099,.563,.271));
  const pale=new Members(g,finish('Porcelain white',0xe1e3dc,.164,.419,.387));
  const glass=new Members(g,curtain(finish('Upper lights',0x425661,.278,.307,.022),'apartment'));
  const batches=[cream,yellow,rose,blade,zinc,iron,red,ridge,blue,pale,glass];
  return {g,cream,yellow,rose,blade,zinc,iron,red,ridge,blue,pale,glass,batches};
}
type Trim=ReturnType<typeof palette>;

// The end walls remain square over the court. The south gables follow
// the two cut-backs that preserve the full width of the corner footway.
function roof(m:Trim,[a,b,c,d]:Plan,top:number,cool=false){
  const l=at(between(a,b,.5),top),r=at(between(c,d,.5),top);
  const p=at(a,eave),q=at(b,eave),s=at(c,eave),t=at(d,eave);
  const surface=cool?m.zinc:m.red,edge=cool?m.blade:m.ridge;
  const w=length(a,b)/2,h=length(a,d);
  surface.quad(p,t,r,l,0,0,w,h);
  surface.quad(q,l,r,s,0,0,h,w);
  m.cream.triangle(q,l,p);
  m.cream.triangle(t,r,s);
  for(const [x,z] of [[l,r],[p,t],[q,s],[l,p],[l,q],[r,s],[r,t]])edge.strut(x,z,.144,6);
  if(cool){
    const n=Math.floor(h/.964);
    for(let j=1;j<n;j++){
      const u=between(a,d,j/n),v=between(b,c,j/n),mid=at(between(u,v,.5),top+.019);
      m.blade.strut(at(u,eave),mid,.048);
      m.blade.strut(mid,at(v,eave),.048);
    }
  }else{
    for(let j=1;j<16;j++){
      const f=j/16;
      const g=at(between(a,b,.5),top),k=at(between(c,d,.5),top);
      const point=(x:Vec3,y:Vec3):Vec3=>[x[0]*(1-f)+y[0]*f,x[1]*(1-f)+y[1]*f,x[2]*(1-f)+y[2]*f];
      edge.strut(point(p,g),point(t,k),.032);
      edge.strut(point(q,g),point(s,k),.032);
    }
  }
}

function buildings(m:Trim){
  for(const [i,lot]of longchuanCornerLots.entries()){
    const ring=lot.points.map(local);
    botanySlab(m.g,ring,eave,m.cream.material);
    if(i===0){
      const [a,b,c,d,e,f,g,h,k,l]=ring;
      const junction=between(e,d,.214);
      roof(m,[junction,e,f,g],lot.height,true);
      roof(m,[junction,h,c,d],lot.height-.181);
      roof(m,[l,a,b,k],5.091);
    }else roof(m,ring,lot.height);
    for(const [j,a] of ring.entries()){
      const b=ring[(j+1)%ring.length],f=front(a,b),w=length(a,b);
      const n=Math.max(1,Math.round(w/3.604)),pitch=w/n;
      box(f,m.iron,0,.202,.032,w,.39,.127);
      box(f,m.ridge,0,eave-.147,.107,w,.189,.323);
      if(j===2){box(f,m.iron,0,4.79,.041,.389,.557,.052);continue;}
      for(let k=0;k<n;k++){
        const x=(k+.5-n*.5)*pitch,r=pitch*.314;
        sheet(m.iron,f,1.16,3.174,x-r-.094,x+r+.094,.043);
        sheet(m.glass,f,1.22,3.103,x-r,x+r,.067,0,0,2,1);
        for(const offset of [-r/3,r/3])sheet(m.blade,f,1.211,3.099,x+offset-.029,x+offset+.029,.084);
        sheet(m.blade,f,2.759,2.821,x-r,x+r,.09);
        box(f,m.blade,x,1.158,.104,r*2+.24,.098,.237);
      }
    }
  }
}

function enclosure(m:Trim){
  const ring=cornerReturn.map(local);
  for(let i=0;i<ring.length-1;i++){
    const a=ring[i],b=ring[i+1],f=front(a,b),w=length(a,b);
    if(i===cornerGrid){
      for(const h of [.222,1.841,2.671])m.iron.strut(f(-w/2,h),f(w/2,h),.069);
      const n=Math.round(w/.193);
      for(let k=1;k<n;k++){
        const u=w*(k/n-.5);
        m.iron.strut(f(u,.17),f(u,2.699),k*2===n?.088:.027);
      }
      continue;
    }
    const count=Math.ceil(w/5.886),height=i<6?2.97:3.129;
    box(f,m.yellow,0,(height-.37)/2,0,w,height+.37,.239);
    box(f,m.iron,0,.127,0,w,.432,.27);
    if(i<6){
      m.red.quad(f(w/2,height-.033,.228),f(w/2,height+.341,-.52),
        f(-w/2,height+.341,-.52),f(-w/2,height-.033,.228),0,0,w,1);
      box(f,m.ridge,0,height+.293,-.49,w+.139,.13,.162);
      box(f,m.ridge,0,height-.033,.202,w+.059,.091,.098);
      for(let k=1;k<w/.166;k++){
        const x=-w/2+.166*k;
        m.ridge.strut(f(x,height,.224),f(x,height+.357,-.512),.043);
      }
    }else box(f,m.blade,0,height-.079,.019,w+.088,.474,.449);
    for(let j=0;j<count;j++)box(f,m.rose,w*(j/count-.5),height/2,0,.361,height,.37);
    if(i===cornerGrid-1)box(f,m.rose,w/2,height/2,0,.41,height,.409);
    if(i===0||i===7){
      const x=i===0?-w*.211:0;
      box(f,m.iron,x,1.681,.179,3.671,1.452,.104);
      sheet(m.pale,f,1.017,2.338,x-1.748,x+1.748,.241);
      sheet(m.blue,f,2.136,2.295,x-1.672,x+1.672,.253);
      for(let k=0;k<3;k++){
        const u=x+(k-1)*1.093;
        for(let j=0;j<6;j++)sheet(m.blade,f,1.173+j*.143,1.241+j*.143,u-.467,u+.408-.036*(j%3),.257);
      }
    }
  }
}

export const longchuanCornerSite:ShanghaiSite={
  key:longchuanCornerBlock,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Baise corner compound',centre,lots,material),m=palette(site);
    const plot=new Plot(material,font,0,0,'Baise corner planting'),plants=new Plants(plot);
    plot.surface('bark-ridge','bark',0x564638,.037,.94,.021);
    const ground=site.finish('Paved yard',0xaaa28d,.018,.932,.028);
    botanySlab(m.g,cornerGarden.map(local),.65+yardGrade,ground);
    buildings(m);
    enclosure(m);
    const f=localFace(...local(cornerSign),-1.824);
    m.iron.strut(f(0,-.289),f(0,3.743),.105,8);
    box(f,m.blade,0,3.427,.069,2.427,.827,.108);
    sheet(m.blue,f,3.263,3.813,-1.171,1.171,.132);
    printSign(m.g,f,font,'龙川北路',[0,3.527,.142],1.558,.396,m.pale.material);
    sheet(m.pale,f,3.034,3.238,-1.17,1.17,.131);
    for(const [i,p]of cornerTrees.entries()){
      const [x,z]=local(p);
      plants.tree(i%3?'camphor':'plane',x,.65+yardGrade,z,7.953+.834*Math.cos(i),2.162+.423*Math.sin(x));
      plants.tuft(leaf.privet,x,-.12,z,2.392,.926,4,.149);
    }
    plants.flush();
    site.g.group.add(...plot.finish().children);
    for(const batch of m.batches)batch.flush();
    return site.group();
  },
};
