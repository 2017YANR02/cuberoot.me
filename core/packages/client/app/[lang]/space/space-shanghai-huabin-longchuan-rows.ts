import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { between, block, front, length, localFace, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import {
  longchuanGroups, longchuanCanalHomes, longchuanYards, huabinLongchuanWaters,
  walkGrade, yardGrade, type LongchuanHouse, type LongchuanFrontage,
} from './space-shanghai-huabin-longchuan-shells-plan';
import { luochengRow } from './space-shanghai-huabin-longchuan-luocheng-row';
import { bridgeLocal, bridgeTop } from './space-shanghai-huabin-longchuan-span-plan';
import { longchuanBay } from './space-shanghai-huabin-longchuan-upper-plan';
import { bankWalk, bendHead, railA, railB } from './space-shanghai-huabin-longchuan-west-lane-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export function surfaces({g,finish}:ReturnType<typeof block>){
  const render=(name:string,colour:number)=>new Members(g,exteriorFinish(
    finish(name,colour,.052,.838,.035),'dash'));
  const enamel=render('Cool plaster',0xdadcd9);
  const dark=render('Setbacks',0x989d9e);
  const peach=render('Apricot bays',0xe1b597);
  const ochre=render('Garden wall',0xddc593);
  const tile=(name:string,colour:number)=>new Members(g,exteriorFinish(
    finish(name,colour,.071,.741,.024),'tile'));
  const red=tile('Roof tiles',0x9e4940);
  const ridge=tile('Clay coping',0xb36450);
  const brick=new Members(g,exteriorFinish(finish('Brickwork',0x905947,.042,.847,.019),'brick'));
  const chalk=new Members(g,finish('Ivory casements',0xdbdcd6,.183,.512,.044));
  const grey=new Members(g,finish('Painted metal',0x838e95,.235,.499,.036));
  const coal=new Members(g,finish('Graphite frames',0x333c42,.241,.48,.026));
  const glass=(colour:number)=>new Members(g,curtain(finish('Window panes',colour,.34,.254,.015),'apartment'));
  const windows=[glass(0x4b606d),glass(0x6f818c),glass(0x445456)];
  const batches=[enamel,dark,peach,ochre,red,ridge,brick,chalk,grey,coal,...windows];
  return {g,finish,enamel,dark,peach,ochre,red,ridge,brick,chalk,grey,coal,windows,batches};
}
type Trim=ReturnType<typeof surfaces>;
const glass=(m:Trim,n:number)=>m.windows[Math.floor(17.46+14*Math.sin(n*9.411))%3];

// The projecting bands turn back into the wall around both ends of
// each window. Keep the top and soffit closed where the curve is visible.
export function bay(m:Trim,f:Face,u:number,w:number,pitch:number,phase:number,thinFrames=false){
  const x=w/2-.39;
  const arc=longchuanBay(w);
  const pt=(i:number,y:number,k=1)=>f(u+(k+1)*.5*arc[i][0],y,k*arc[i][1]);
  const band=(surface:Members,y:number,h:number,k:number)=>{
    for(let j=1;j<arc.length;j++){
      surface.quad(pt(j,y,k),pt(j,y+h,k),pt(j-1,y+h,k),pt(j-1,y,k));
    }
  };
  for(let n=0;n<6;n++){
    const y=.116+n*pitch,a=y+1.184,hi=y+pitch-.121;
    const trim=(phase+n)%3?m.chalk:m.coal;
    band(m.peach,y,a-y,1);
    band(glass(m,n+phase),a,hi-a,.968);
    band(m.grey,hi,.121,1);
    for(let j=1;j<arc.length;j++){
      m.peach.quad(pt(j,a),pt(j,a,.968),pt(j-1,a,.968),pt(j-1,a));
      if(n===0&&j>1)m.dark.triangle(pt(0,y),pt(j,y),pt(j-1,y));
    }
    for(let j=1;j<=5;j++)sheet(trim,f,a,hi,u-x+2*x*j/6-.029,u-x+2*x*j/6+.029,.956);
    if((phase+n)%3)sheet(trim,f,hi-.364,hi-.311,u-x,u+x,.954);
    for(const j of [1,3,4,6]){
      if(thinFrames){
        const x=u+.989*arc[j][0];
        sheet(trim,f,a,hi,x-.024,x+.024,arc[j][1]*.986);
      }else trim.strut(pt(j,a,.978),pt(j,hi,.978),.047);
    }
    if((n+phase)%3===1)box(f,m.grey,u,hi+.064,.661,w+.103,.089,1.546);
  }
  const y=.116+pitch*6;
  for(let j=2;j<arc.length;j++)m.enamel.triangle(pt(0,y),pt(j-1,y),pt(j,y));
}

// The canal-side stair stacks have a dark fanlight and a simple stone
// surround. The long elevations beyond use paired rectangular lights.
function arch(m:Trim,f:Face,x:number,y:number,r:number){
  const h=y+1.044;
  const p=(i:number,radius:number,d:number)=>f(x+radius*Math.cos(i*Math.PI/8),
    h+radius*Math.sin(i*Math.PI/8),d);
  for(let i=0;i<8;i++){
    m.coal.triangle(f(x,h,.043),p(i,r,.043),p(i+1,r,.043));
    m.chalk.quad(p(i,r,.087),p(i,r+.089,.087),p(i+1,r+.089,.087),p(i+1,r,.087));
  }
  sheet(m.coal,f,y-.069,h,x-r-.053,x+r+.053,.045);
  sheet(m.windows[0],f,y,h-.046,x-r+.026,x+r-.026,.063);
  sheet(m.coal,f,y,h,x-.034,x+.034,.077);
  sheet(m.chalk,f,h-.049,h+.041,x-r,x+r,.093);
  sheet(m.chalk,f,y,h,x-.023,x+.023,.101);
}

function awning(m:Trim,f:Face,x:number,y:number){
  const top=y+1.878;
  const p=(u:number,h:number,d:number)=>f(x+u,top-h,d);
  m.grey.quad(p(-.81,.218,.59),p(.81,.218,.59),p(.81,0,.035),p(-.81,0,.035));
  m.coal.quad(p(-.81,.326,.59),p(.81,.326,.59),p(.81,.216,.59),p(-.81,.216,.59));
  for(const side of [-1,1])m.dark.strut(p(.726*side,.221,.59),p(.726*side,.496,.039),.034);
}
export function condenser(m:Trim,f:Face,x:number,h:number,d:number){
  box(f,m.grey,x,h,d+.179,.891,.524,.42);
  box(f,m.chalk,x,h,d+.382,.84,.501,.041);
  sheet(m.dark,f,h-.189,h+.189,x-.354,x+.104,d+.409);
  for(let i=-2;i<=2;i++)sheet(m.chalk,f,h+i*.074-.011,h+i*.074+.011,x-.354,x+.104,d+.415);
}

function lengths(m:Trim,axis:Face,row:LongchuanHouse,phase:number){
  const {pitch,length,width,eave}=row;
  // The closest two bays project on the sunny side. Compress the small
  // openings towards the far end into a single face per pane.
  for(const dir of [-1,1]){
    const f:Face=(x,y,d=0)=>axis(-dir*(width/2+d),y,dir*x-length/2);
    const count=Math.round((length-1.43)/3.312),stride=(length-1.43)/count;
    for(let i=0;i<count;i++){
      const x=(i+.5-count/2)*stride,index=dir>0?count-1-i:i;
      const stair=dir<0&&index%5===2,project=dir>0&&index%4<=1;
      const r=stride*(stair?.189:project?.459:.323);
      const d=project?.516:.052;
      if(project)box(f,index%4?m.enamel:m.peach,x,eave*.495,d*.46,2*r+.163,eave*.99,d+.036);
      for(let n=0;n<6;n++){
        const h=n*pitch+(stair?.611:1.011),top=h+(project?1.732:1.524);
        const trim=(phase+i+n)%4?m.chalk:m.coal;
        sheet(trim,f,h-.057,top+.068,x-r-.053,x+r+.053,d+.024);
        sheet(glass(m,i*2+n+phase),f,h,top,x-r,x+r,d+.048,0,n,project?2:1,n+1);
        sheet(trim,f,h,top,x-.031,x+.031,d+.069);
        if(index<4||project)sheet(trim,f,top-.39,top-.337,x-r,x+r,d+.068);
        if(index<4&&project){
          for(const u of [-r/2,r/2])sheet(trim,f,h,top,x+u-.025,x+u+.025,d+.064);
          box(f,m.grey,x,h-.11,d+.061,2*r+.21,.104,.247);
        }
        if(index<5&&!stair&&(i+n*2+phase)%5===1)condenser(m,f,x+.093,h-.386,d);
        if(n===0&&stair){
          box(f,m.dark,x,1.093,.229,2.306,2.3,.541);
          sheet(m.coal,f,.033,2.103,x-.82,x+.82,.506);
          box(f,m.chalk,x,2.312,.503,2.501,.182,1.512);
        }
      }
      if(i%4===1)m.grey.strut(f(x+stride*.5,.148,.067),f(x+stride*.5,eave,.067),.092);
    }
    box(f,m.dark,0,.235,.098,length-1.718,.402,.24);
  }
  const f:Face=(u,y,d=0)=>axis(-u,y,-length-d);
  for(let n=0;n<6;n++)for(const x of [-width*.204,width*.204]){
    sheet(glass(m,n),f,n*pitch+1.047,n*pitch+2.518,x-.821,x+.821,.048);
    sheet(m.chalk,f,n*pitch+1.041,n*pitch+2.526,x-.034,x+.034,.068);
  }
}

export function roof(m:Trim,f:Face,row:Pick<LongchuanHouse,'width'|'length'|'eave'>){
  const {width,length,eave}=row;
  const half=width*.5+.33,a=-length-.28,b=-5.87,h=eave+.036;
  // The painted concrete end cap stands beyond the red tiled ridge.
  const p=f(-half,h,a),q=f(half,h,a),s=f(half,h,b),t=f(-half,h,b);
  const u=f(0,h+2.102,a+3.05),v=f(0,h+2.102,b-3.05);
  m.red.quad(p,t,v,u,0,0,7,length/2);
  m.red.quad(q,u,v,s,0,0,length/2,7);
  m.red.triangle(p,u,q);
  m.red.triangle(s,v,t);
  for(const [l,r]of [[p,u],[q,u],[s,v],[t,v],[u,v]])m.ridge.strut(l,r,.178,6);
  const count=Math.round((length-11)/13.07);
  for(let i=0;i<count;i++){
    const d=a+7.86+(b-a-15.58)*(i+.5)/count;
    box(f,m.dark,0,h+1.882,d,2.36,1.31,1.92);
    box(f,m.grey,0,h+2.572,d,2.68,.126,2.119);
    box(f,m.chalk,half*.48,h+1.098,d-2.911,.497,1.156,.514);
  }
  box(f,m.enamel,0,h+.109,-2.696,width+.212,.153,5.521);
  for(const side of [-1,1])box(f,m.grey,side*(width/2-.18),h+.256,-2.944,.119,.278,5.87);
}

function building(m:Trim,row:LongchuanHouse,i:number,south:boolean,relative:(point:Point)=>Point){
  const {pitch,width,eave}=row;
  const f=localFace(...relative(row.east),-row.yaw-Math.PI/2);
  const shape=(ring:Plan)=>ring.map(([x,d])=>planPoint(f,x,d));
  botanySlab(m.g,shape(row.ring()),eave-.196,m.enamel.material);
  m.g.extrude({points:shape(row.ring(.422))},eave-.205,.235,m.chalk.material);
  m.g.extrude({points:shape(row.ring(.368))},eave-.27,.074,m.dark.material);
  const edge=row.ring(.009).slice(1,-1);
  for(let n=1;n<6;n++){
    const h=n*pitch+.108;
    for(let j=1;j<edge.length;j++){
      const [x,d]=edge[j-1],[a,b]=edge[j];
      m.grey.quad(f(x,h,d),f(x,h+.033,d),f(a,h+.033,b),f(a,h,b));
    }
  }
  const r=width/2;
  bay(m,f,-r+2.911,4.169,pitch,i);
  if(south){
    box(f,m.dark,-.182,eave*.492,.19,4.518,eave*.981,.449);
    for(let n=0;n<6;n++){
      const y=.961+n*pitch;
      sheet(glass(m,n),f,y,y+1.641,-2.105,1.773,.431,0,n,2,n+1);
      for(let j=1;j<=5;j++)sheet(m.chalk,f,y,y+1.641,-2.135+j*.655,-2.068+j*.655,.45);
      box(f,m.grey,-.158,y+1.697,.608,4.053,.103,.542);
      for(const x of [3.554,5.844]){
        arch(m,f,x,y,.642);
        if(n===4||(i===1&&n===2))awning(m,f,x,y);
      }
      if(n===1){
        box(f,m.grey,-.198,y-.196,.541,3.992,.091,.716);
        m.grey.strut(f(-2.074,y-.101,.741),f(1.686,y-.101,.741),.038);
      }
      if(n===1||n===3||n===4)condenser(m,f,3.551,y-.427,.082);
    }
  }else{
    bay(m,f,r-2.69,3.681,pitch,i+6);
    sheet(m.ochre,f,-.012,2.917,-r+.821,r-.821,.028);
  }
  for(const x of [-r+5.264,south?2.525:r-4.77])
    m.chalk.strut(f(x,.019,.073),f(x,eave-.199,.073),.095,6);
  for(let n=2;n<6;n++)if((n+i)%3)condenser(m,f,-r+1.796,n*pitch+.792,.968);
  lengths(m,f,row,i);
  roof(m,f,row);
}

function frontage(m:Trim,unit:LongchuanFrontage,font:Font,relative:(p:Point)=>Point){
  const {a,b,w,depth,style,height:h}=unit;
  const f=front(relative(a),relative(b)),half=w/2;
  const shop=style==='shop',wall=style==='render';
  botanySlab(m.g,unit.points.map(relative),h,(wall?m.ochre:shop?m.coal:m.brick).material);
  if(wall){
    const n=Math.round(w/3.794);
    box(f,m.brick,0,h-.064,-.11,w,.137,depth+.117);
    box(f,m.dark,0,.182,-.121,w,.42,depth+.102);
    for(let j=0;j<n;j++){
      const u=-half+.187+j*w/n;
      box(f,m.ridge,u,h/2,-.062,.347,h+.024,.421);
      box(f,m.brick,u,h+.072,-.048,.426,.139,.456);
    }
    return;
  }
  const n=Math.max(2,Math.round(w/(shop?2.05:3.49))),pitch=(w-.643)/n;
  for(let j=0;j<n;j++){
    const x=(j+.5-n/2)*pitch,r=pitch/2-(shop?.053:.232);
    const door=style==='plaque'&&j===Math.floor(n/2);
    const lo=shop||door?.129:.842,hi=shop?2.855:2.557;
    box(f,m.coal,x,(hi+lo)/2,.027,2*r+.146,hi-lo+.098,.107);
    sheet(m.windows[door?0:2],f,lo,hi,x-r,x+r,.089,0,0,2,2);
    box(f,shop?m.grey:m.chalk,x,lo-.03,.093,2*r+.235,.074,.166);
    if(shop||door){
      box(f,m.grey,x,(lo+hi)*.5,.122,.048,hi-lo,.049);
      box(f,m.grey,x,hi-.351,.112,r*2,.053,.061);
      if(door)for(const u of [-.114,.114])box(f,m.chalk,u,1.144,.186,.051,.742,.103);
    }else{
      for(let k=0;k<15;k++){
        const u=x-r+(k+.5)*r*2/15;
        sheet(m.grey,f,lo,hi,u-.017,u+.017,.152);
      }
      box(f,m.grey,x,1.792,.154,r*2,.032,.048);
    }
  }
  box(f,shop?m.dark:m.grey,0,h-.424,.04,w+.055,.892,.463);
  box(f,m.coal,0,h-.931,.034,w,.117,.426);
  for(let j=1;j<Math.ceil(w/1.21);j++){
    const u=-half+w*j/Math.ceil(w/1.21);
    sheet(m.grey,f,h-.854,h-.041,u-.016,u+.016,.281);
  }
  if(shop){
    box(f,m.grey,0,h+.027,-depth*.46,w+.122,.069,depth+.48);
    return;
  }
  const back=front(relative(unit.points[2]),relative(unit.points[3]));
  const span=length(unit.points[2],unit.points[3])*.5;
  m.red.quad(f(half,h+.01,.096),back(-span,h+.76),back(span,h+.76),f(-half,h+.01,.096),0,0,w,depth);
  if(unit.start)m.ridge.strut(f(half,h+.012,.093),back(-span,h+.761),.081);
  if(unit.start)m.brick.triangle(back(-span,h+.757),back(-span,h),f(half,h));
  m.ridge.strut(f(-half,h+.012,.093),back(span,h+.761),.081);
  if(unit.end)m.brick.triangle(back(span,h),back(span,h+.757),f(-half,h));
  sheet(m.brick,back,h-.084,h+.76,-span,span,0);
  if(style==='plaque'){
    const field=new Members(m.g,m.finish('Property office plaque',0x8e302a,.131,.542,.099));
    const gold=m.finish('Brass sign',0xe9cc89,.371,.467,.143);
    box(f,m.chalk,-1.939,3.128,.313,8.461,1.034,.129);
    box(f,field,-1.939,3.128,.401,8.374,.941,.087);
    printSign(m.g,f,font,'上海徐房物业有限公司',[-1.939,3.128,.452],6.934,.494,gold);
    field.flush();
  }
}

function quayRail(m:Trim,relative:(q:Point)=>Point){
  const a=relative(railA),b=relative(railB),f=front(a,b),w=length(a,b);
  const high=bridgeTop(bridgeLocal(...railA)[1]),low=bridgeTop(bridgeLocal(...railB)[1]);
  const edge=(t:number,y:number,d=0)=>f(w*(.5-t),y+high+(low-high)*t,d);
  m.dark.quad(edge(0,-.394,.082),edge(0,.053,.082),edge(1,.053,.082),edge(1,-.394,.082));
  m.dark.quad(edge(1,-.394,-.126),edge(1,.053,-.126),edge(0,.053,-.126),edge(0,-.394,-.126));
  for(const y of [.057,.975])m.coal.strut(edge(0,y),edge(1,y),.081,4,.104);
  for(let i=0;i<=28;i++){
    const t=i/28,post=i%7===0;
    m.coal.strut(edge(t,-.043),edge(t,.985),post?.073:.032,4,post?.108:.043);
  }
  // A low strip of corrugated backing sits just behind the iron bars.
  m.grey.quad(edge(0,-.23,-.091),edge(0,.842,-.091),edge(1,.842,-.091),edge(1,-.23,-.091));
  for(let i=0;i<20;i++){
    const t=(i+.5)/20;
    m.grey.strut(edge(t,-.189,-.089),edge(t,.842,-.089),.063,4,.051);
  }
  const at=([x,z]:Point):[number,number,number]=>[x,.65+walkGrade+.002,z];
  for(let j=1;j<bankWalk.length;j++){
    if(bankWalk[j]===bendHead[0])continue;
    const a=at(relative(bankWalk[j-1])),b=at(relative(bankWalk[j]));
    m.grey.strut(a,b,.067,4,.018);
  }
}

export function yard(m:Trim,p:Plot,i:number,relative:(q:Point)=>Point,plantBeds?:(plants:Plants)=>void){
  const {points,trees,paths}=longchuanYards[i],plants=new Plants(p);
  if(longchuanYards[i].key===longchuanCanalHomes)quayRail(m,relative);
  const grass=p.surface('Courtyard grass','turf',0x718549,0,.95,.003);
  p.surface('bark-ridge','bark',0x574a3b,.028,.921,.004);
  const path=m.finish('Courtyard aggregate',0xab9e87,.029,.871,.024);
  botanySlab(m.g,points.map(relative),.65+yardGrade,grass);
  for(const strip of paths)botanySlab(m.g,strip.map(relative),.65+walkGrade,path);
  for(const [j,q] of trees.entries()){
    const [x,z]=relative(q),h=7.842+Math.sin(j*4.1+i)*1.21;
    plants.tree(j%3?'camphor':'plane',x,.65+yardGrade,z,h,2.864+.49*Math.cos(j*1.244));
    plants.tuft(leaf.privet,x+.39,-.103,z,3.67,.973,4,.234);
  }
  if(i===1||i===2){
    const line=huabinLongchuanWaters[0].points.map(relative);
    for(const j of i===1?[0,1,2]:[4,5,6]){
      const a=line[j],b=line[j+1],l=length(a,b),f=front(a,b);
      box(f,m.dark,0,-.039,0,l+.086,.563,.213);
      box(f,m.grey,0,.238,0,l+.103,.099,.321);
      for(let k=0;k<l/2.011;k++){
        const u=(k+.261)*2.011/l;
        if(u>.97||Math.sin(16*u+j)>.704)continue;
        const [x,z]=between(a,b,u);
        if(i===2){
          // The passage narrows to about 1.5 m at the first gable.
          // Keep the strip of reeds inside the stone edging here.
          if(j!==4||k<3)plants.tuft(leaf.blade,x,-.068,z+.441,.887,.473,3,.136);
          if(j!==4&&k%3===1)plants.tuft(leaf.privet,x,-.084,z+.641,1.113,.739,4,.147);
          continue;
        }
        if(k%3===1)plants.tuft(leaf.privet,x,-.084,z-.687,1.261,.844,4,.159);
        else plants.tuft(k%3?leaf.blade:leaf.panicle,x,-.074,z-.429,1.133,.534,3,.111);
      }
    }
  }
  plantBeds?.(plants);
  plants.flush();
  const children=p.finish().children;
  if(children.length)m.g.group.add(...children);
}

export const longchuanRows:ShanghaiSite[]=longchuanGroups.map(({key,origin,name,houses,fronts},i)=>({
  key,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Longchuan '+name,origin,lots,material),m=surfaces(site);
    const relative=([x,z]:Point):Point=>[x-origin[0],z-origin[1]];
    houses.forEach((row,j)=>{
      if('stepped' in row)luochengRow(m,relative,condenser);
      else building(m,row,j,key===longchuanCanalHomes,relative);
    });
    for(const unit of fronts)frontage(m,unit,font,relative);
    yard(m,new Plot(material,font,0,0,key+' planting'),i,relative);
    for(const batch of m.batches)batch.flush();
    return site.group();
  },
}));
