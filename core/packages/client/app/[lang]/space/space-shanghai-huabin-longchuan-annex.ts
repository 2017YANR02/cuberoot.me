import { block, front, length, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import {
  annexForecourt, annexGrade, annexHeight, annexKey, annexOrigin, annexOutline, annexPoint,
  annexTrees, arcadeColumns, arcadeHeight, arcadePlan, arcadeRadius, innerBeds, westDoor,
} from './space-shanghai-huabin-longchuan-annex-plan';
import { surfaces } from './space-shanghai-huabin-longchuan-campus';
import { portal } from './space-shanghai-huabin-longchuan-campus-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const ground=annexGrade+.65;
const levels=[ground,5.23,9.878,14.526,portal.head,portal.head+4.337,annexHeight];
type Trim=ReturnType<typeof surfaces>;
function point([a,b]:Point,y:number):[number,number,number]{
  const [x,z]=annexPoint([a,b]);
  return [x,y,z];
}
function windows(m:Trim,f:Face,w:number,lo:number,hi:number,screen:boolean,storey:number){
  const side=screen?.146:.052;
  const r=w/2-side,n=Math.max(2,Math.round(w/(screen?2.196:1.945)));
  const y=lo+(storey?(screen?1.181:.387):.071),top=hi-(storey?.789:.724);
  sheet(m.dark,f,y-.038,top+.022,-r-.031,r+.031,.037);
  sheet(!storey?m.blue:screen?m.side:m.glass,f,y,top,-r,r,.059,0,storey,n,storey+1);
  sheet(m.grey,f,top-.591,top-.509,-r,r,.113);
  if(!screen)sheet(m.silver,f,y+.468,y+.545,-r,r,.132);
  for(let j=0;j<n;j++){
    const u=(j/n-.5)*r*2;
    sheet(m.dark,f,y,top,u,u+.084,.152);
    if(screen||j%2||!storey)continue;
    m.silver.strut(f(u,lo+.039,.238),f(u,hi-.223,.238),.093,4,.417);
  }
  box(f,m.white,0,hi-.197,.111,w+.026,.371,.254);
  if(screen)sheet(m.silver,f,y-.183,y-.056,-r,r,.119);
}
function west(m:Trim,light:Members){
  const ring=annexOutline.map(annexPoint);
  botanySlab(m.g,ring,annexHeight,m.stone.material);
  m.g.extrude({points:ring},annexHeight-.051,.834,m.white.material);
  for(const [k,a]of ring.entries()){
    const b=ring[(k+1)%ring.length],f=front(a,b),w=length(a,b);
    for(let i=0;i<6;i++){
      const covered=k===1&&i>0&&i<4?arcadePlan[0][1]:w;
      const g:Face=(u,y,d)=>f(u+(w-covered)/2,y,d);
      windows(m,g,covered,levels[i],levels[i+1],k>2||k===0,i);
    }
    box(f,m.grey,0,annexHeight+.781,.052,w+.031,.078,.163);
  }
  // Narrow, shaded entrance facing the planted court. The sliding leaves
  // terminate at an opaque sill without modelling rooms beyond the wall.
  const face=front(ring[1],ring[2]);
  const x=(length(ring[1],ring[2])-westDoor.start-westDoor.end)/2;
  const w=westDoor.end-westDoor.start,d=westDoor.depth,h=westDoor.height;
  const f:Face=(u,y,out)=>face(x+u,y,out);
  box(f,m.grey,0,h-.199,d/2,w,.316,d);
  box(f,m.stone,0,h-.107,d/2,w+.024,.214,d+.052);
  for(let i=-2;i<=2;i++)box(f,light,i*1.658,h-.371,d*.53,.072,.041,d-.793);
  box(f,m.dark,0,1.669,.122,5.563,3.232,.138);
  for(const dir of [-1,1]){
    for(let j=0;j<2;j++){
      const r=(j+.5)*1.354;
      box(f,m.blue,dir*r,1.556,.228,1.301,2.832,.064);
      box(f,m.silver,dir*r,1.022,.273,1.262,.057,.053);
    }
    box(f,m.white,dir*2.854,1.942,.277,.286,3.811,.571);
    box(f,m.silver,dir*.156,1.153,.332,.037,.772,.063);
  }
  // The curved outer wall progressively shortens the southern roof bays.
  for(let j=0;j<6;j++){
    const u=length(ring[1],ring[2])/2-9.426-16.317*j,y=annexHeight+.782;
    const reach=j<4?15.627:j===4?13.314:9.193;
    box(face,m.grey,u,y+.302,-reach,11.71,1.114,reach*.418);
    box(face,m.silver,u,y+.947,-reach,11.93,.182,reach*.457);
    for(let k=-1;k<=1;k++){
      box(face,m.white,u+3.297*k,y+1.694,-reach,2.916,1.315,2.916);
      m.dark.strut(face(u+3.297*k,y+2.322,-reach),face(u+3.297*k,y+2.427,-reach),2.139,10);
    }
    box(face,m.side,u,y+.183,-3.649,15.936,.387,4.462);
    for(let k=0;k<6;k++)box(face,m.silver,u+(k-2.5)*2.654,y+.398,-3.649,.098,.099,4.58);
  }
}

function arcade(m:Trim,light:Members){
  const ring=arcadePlan.map(annexPoint),lo=arcadeHeight;
  m.g.extrude({points:ring},lo,portal.head-lo,m.stone.material);
  for(const i of [0,2]){
    const a=ring[i],b=ring[i+1],f=front(a,b),w=length(a,b);
    for(let j=1;j<4;j++)windows(m,f,w,levels[j],levels[j+1],false,j);
    box(f,m.white,0,lo+.192,.133,w,.379,.293);
    box(f,m.silver,0,lo+.039,.163,w,.064,.385);
    box(f,m.grey,0,portal.head+.159,-.183,w,.347,.416);
  }
  for(const p of arcadeColumns){
    m.stone.strut(point(p,ground-.035),point(p,lo+.045),arcadeRadius*2,16);
    for(const h of [ground+.147,lo-.141])m.silver.strut(point(p,h-.073),point(p,h+.073),arcadeRadius*2+.062,16);
  }
  for(const u of [2.071,8.481,13.686]){
    const end=u>12?111.173:114.037;
    m.grey.strut(point([u,90.524],lo-.026),point([u,end],lo-.026),.099,4,.172);
    for(let j=0;j<5;j++){
      const a=91.342+j*(end-92.327)/4;
      const f=front(annexPoint([u,a-.5]),annexPoint([u,a+.5]));
      box(f,light,0,lo-.124,0,.341,.046,.152);
    }
  }
}
function garden(m:Trim,plot:Plot){
  const grass=plot.surface('Garden lawn','turf',0x788455,.026,.891,.036);
  plot.surface('bark-ridge','bark',0x574936,.017,.854,.018);
  const trees=new Plants(plot);
  // Only the public edge of the elliptical sunken garden is accessible.
  // Keep its silhouette continuous where the curved railing meets the walk.
  for(const [j,bed]of innerBeds.entries()){
    const top=ground+(j?.256:.087),ring=bed.map(annexPoint);
    m.g.extrude({points:ring},ground-.043,top-ground+.043,grass);
    for(const [i,a]of bed.entries()){
      const b=bed[(i+1)%bed.length];
      m.stone.strut(point(a,top),point(b,top),.304,4,.179);
      if(j!==0)continue;
      for(const y of [.37,1.055])m.dark.strut(point(a,y),point(b,y),.057);
      const n=Math.ceil(length(a,b)/1.631);
      for(let k=0;k<n;k++){
        const p:Point=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n];
        m.grey.strut(point(p,top),point(p,1.043),.068);
      }
    }
  }
  for(const [i,p]of annexTrees.entries()){
    const [x,z]=annexPoint(p),y=ground+(i<3?.085:.247);
    const h=(i<4?6.721:8.729)+1.354*Math.sin(i*2.439);
    trees.tree(i%3?'camphor':'plane',x,y,z,h,h*.387);
    trees.bush(x+.872,y-.019,z-.741,1.54,.787);
  }
  trees.flush();
  m.g.group.add(...plot.finish().children);
}
export const longchuanAnnex:ShanghaiSite={
  key:annexKey,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Xuhui Central Hospital west court',annexOrigin,lots,material);
    const m=surfaces(site),city=civicFinishes(site.finish);
    const light=new Members(m.g,m.finish('Recessed lights',0xffebcc,.167,.49,1.98));
    botanySlab(m.g,annexForecourt.map(annexPoint),ground,city('pale-pavers'));
    west(m,light);
    arcade(m,light);
    garden(m,new Plot(material,font,0,0,annexKey+' trees'));
    for(const batch of [...m.batches,light])batch.flush();
    return site.group();
  },
};
