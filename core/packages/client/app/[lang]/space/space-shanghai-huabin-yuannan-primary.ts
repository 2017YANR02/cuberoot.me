import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, localFace, planPoint, type Face, type Point, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { schoolCore, schoolJunctions, schoolWindow } from './space-shanghai-huabin-school-window';
import {
  arcadePath, backboard, beds, classroomWing, classPitch, connections, course, coveredPorch, fieldKey, football,
  gardenTable, gateLeaf, innerRadius, laneWidth, northWing, playingField, portico, primaryAnchor, primaryAngle,
  primaryAt, primaryPlots, rearWing, roundedWing, schoolKey, schoolWalls, seats, signU, signV,
  trackCentre, trees, westWing,
} from './space-shanghai-huabin-yuannan-primary-plan';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

type Site=ReturnType<typeof block>;
type Plot=typeof primaryPlots[number];
type Canopy=ReturnType<typeof neighboringTrees>;
function district(site:Site,plot:Plot) {
  const {g,finish}=site;
  const coat=(role:string,color:number,metal=.065,rough=.741,night=.025)=>
    new Members(g,finish(role,color,metal,rough,night));
  const city=civicFinishes(finish);
  const [x,z]=primaryAt([0,0]);
  const f=localFace(x-primaryAnchor[0],z-primaryAnchor[1],primaryAngle);
  const local=([u,v]:Point)=>planPoint(f,u,v);
  const m={
    ivory:coat('Ivory frames',0xe7e4d7),peach:coat('Salmon piers',0xdeb599),
    teal:coat('Aqua stucco',0x8ac3be),gold:coat('Brass',0xf7ce77,.198,.391,.168),
    orange:coat('Ochre wall',0xba8254),blue:coat('Rooftop court',0x8985a3),
    green:coat('Enamel',0x28735d),red:coat('Oxide',0xa84d3e),
    iron:coat('Iron',0x444743,.384,.582),steel:coat('Silver',0xa3acab,.425,.483),
    stone:coat('Grey tiled skirt',0x85847e),roof:coat('Flat roof',0x787974),
    glass:new Members(g,curtain(finish('Classroom glass',0x4a6066,.369,.264,.003),'entrance')),
    pitch:coat('Striped turf',0x4f8436,.012,.81),grass:coat('Turf',0x356940,.018,.792),
    paint:coat('Pitch lines',0xe2e3d2,.019,.793),
  };
  for(const {plan,top,finish:role} of plot.patches) {
    const ground=role==='track'?city('brick-red-running-track'):role==='turf'?m.grass.material:city(role);
    const holes=role==='track'?[playingField.map(local)]:role==='turf'?[football.map(local)]:undefined;
    g.extrude({points:plan.map(local),holes},-.254,top+.254,ground);
  }
  function mass(plan:Plan,lo:number,hi:number,mat:Members) {
    g.extrude({points:plan.map(local)},lo,hi-lo,mat.material);
  }
  return {site,f,local,m,mass};
}
type Scene=ReturnType<typeof district>;

function perimeter(f:Face,plan:Plan,edge:(face:Face,w:number,index:number)=>void) {
  plan.forEach(([a,b],i)=>{
    const [c,d]=plan[(i+1)%plan.length];
    edge(shift(f,(a+c)/2,(b+d)/2,Math.atan2(b-d,a-c)),Math.hypot(c-a,d-b),i);
  });
}
function classroomWindows({m}:Scene,face:Face,width:number,count:number,
  bottom:number,first:number,floors:number,doors:number[],porch=false) {
  const top=floors*classPitch,pitch=width/count;
  const half=pitch/2-.354;
  let edge=-width/2;
  for(let k=0;k<count;k++) {
    const u=(k+.5)*pitch-width/2,l=u-half,r=u+half;
    sheet(m.teal,face,bottom,top,edge,l,0);
    if(k&&porch)box(face,m.peach,u-pitch*.5,top*.5,.142,.311,top,.341);
    let base=bottom;
    for(let n=first;n<floors;n++){
      const entry=!n&&doors.includes(k),y=n*classPitch;
      const lo=y+(entry?.037:.917),hi=y+3.405;
      sheet(m.teal,face,base,lo,l,r,0);
      schoolWindow(face,m.ivory,m.glass,l,r,lo,hi,4,2,k*4);
      if(entry){
        for(const s of [-1,1])box(face,m.steel,u+s*.105,lo+1.132,.046,.031,.533,.064);
      }else box(face,m.ivory,u,lo-.061,.066,2*half+.143,.121,.319);
      base=hi;
    }
    sheet(m.teal,face,base,top,l,r,0);
    edge=r;
  }
  sheet(m.teal,face,bottom,top,edge,width*.5,0);
}

function blockWing(scene:Scene,plan:Plan,floors:number,front=false) {
  const {f,m,mass}=scene;
  const roof=floors*classPitch;
  mass(schoolCore(plan),-.267,roof,m.teal);
  mass(plan,roof-.041,roof+.078,m.roof);
  perimeter(f,plan,(face,width,i)=>{
    const south=front&&i===10;
    const courtyard=plan===northWing&&i===3;
    const parapet=front?.538:.473;
    box(face,m.ivory,0,roof+parapet/2,.019,width+.029,parapet,.246);
    box(face,m.steel,0,roof+parapet+.036,.034,width+.062,.071,.286);
    if(!south&&!courtyard)box(face,m.stone,0,.315,.024,width,.591,.088);
    for(let n=1;n<=floors;n++)
      box(face,m.ivory,0,n*classPitch-.179,.068,width+.103,.358,.252);
    if(width<2.666||plan===westWing&&i===3)return sheet(m.teal,face,-.267,roof,-width/2,width/2,0);
    const row=(left:number,right:number,count:number,doors:number[]=[],first=0)=>{
      const lo=first?first*classPitch:-.267;
      if(right-left<2.666)return sheet(m.teal,face,lo,roof,left,right,0);
      classroomWindows(scene,shift(face,(left+right)/2,0),right-left,count,lo,first,floors,doors,true);
    };
    if(south){
      const centre=(plan[i][0]+plan[i+1][0])/2;
      const [a,b]=portico.map(([u])=>u-centre);
      row(-width/2,a,7);
      row(a,b,2,[0,1]);
      row(b,width/2,7);
      return;
    }
    const bounds=schoolJunctions(face,width,connections.map(p=>p.map(scene.local)));
    bounds.push([width/2,width/2]);
    let edge=-width/2;
    for(const [end,next] of bounds){
      const count=Math.round((end-edge)/3.812);
      row(edge,end,count,courtyard&&count>=3?[Math.floor(count/2)]:[]);
      if(next-end>.001){
        sheet(m.teal,face,-.267,2*classPitch,end,next,0);
        if(floors>2)row(end,next,Math.round((next-end)/3.812),[],2);
      }
      edge=next;
    }
  });
}

function roofCourt({f,m}:Scene) {
  const y=classPitch*2;
  // Narrow lavender roof surface with a smaller turquoise centre.
  box(f,m.blue,33.42,y+.107,33.134,41.18,.089,10.79);
  box(f,m.teal,33.18,y+.158,33.182,35.64,.058,5.812);
  for(const s of [-1,1]) {
    box(f,m.ivory,33.18,y+.192,33.182+2.667*s,34.991,.023,.071);
    box(f,m.ivory,33.18+17.499*s,y+.192,33.182,.071,.023,5.413);
    const line=shift(f,33.42,33.134+5.456*s);
    for(let j=-15;j<=15;j++)
      box(line,m.steel,j*1.375,y+1.058,0,.058,1.876,.063);
    for(let j=0;j<6;j++)box(line,m.ivory,0,y+.68+j*.253,0,41.343,.049,.047);
  }
  for(const s of [-1,1]) {
    const end=shift(f,33.42+20.625*s,33.134,Math.PI/2);
    for(let j=-3;j<=3;j++)box(end,m.steel,j*1.367,y+1.058,0,.058,1.876,.064);
    for(let j=0;j<6;j++)box(end,m.ivory,0,y+.68+j*.253,0,10.975,.049,.047);
  }
}

function porch({f,m,mass}:Scene) {
  const h=2*classPitch;
  mass(coveredPorch,4.35,4.816,m.stone);
  const mid=(portico[0][0]+portico[1][0])/2;
  for(const [u,v] of portico) {
    box(f,m.peach,u,2.342,v,.426,4.381,.419);
    box(f,m.stone,u,.35,v,.47,.524,.474);
    const front=shift(f,u,39.41);
    box(front,m.peach,0,h*.5+.512,.196,.526,h+.835,.481);
    box(front,m.ivory,0,h+.998,.178,.658,.151,.554);
    for(const a of [-1,1])box(front,m.ivory,a*.304,h*.5+.492,.436,.079,h+.878,.092);
  }
  box(f,m.ivory,mid,4.718,42.953,10.713,.412,.221);
  for(let i=-2;i<=2;i++){
    const e=mid+i*2.087;
    m.stone.strut(f(e,4.97,39.674),f(e,4.386,42.96),.109);
    box(f,m.stone,e,4.32,41.112,.084,.086,3.431);
  }
  box(f,m.teal,mid,h+.512,39.613,9.251,1.42,.404);
  box(f,m.ivory,mid,h+1.238,39.622,9.783,.132,.519);
  const crest=shift(f,mid,39.877);
  for(const x of [-1,1]){
    m.gold.strut(crest(0,h+.181,.154),crest(x*.378,h+.756,.154),.105);
    m.gold.strut(crest(0,h+.181,.154),crest(x*.241,h+1.136,.154),.109);
  }
  box(crest,m.gold,0,h+.169,.154,.581,.126,.136);
}

function gate({site,f,m,mass}:Scene,font:Font) {
  // The western entrance is an approximation. Keep the gold upright
  // lettering and the round mint-and-white wing visible from the lane.
  mass(schoolCore(roundedWing),-.26,3.991,m.teal);
  mass(roundedWing,3.964,4.343,m.ivory);
  perimeter(f,roundedWing,(face,w,i)=>{
    if(i<2)return sheet(m.teal,face,-.26,3.964,-w/2,w/2,0);
    sheet(m.teal,face,-.26,1.071,-w/2,w/2,0);
    sheet(m.glass,face,1.071,2.953,-w/2,w/2,0,0,0,Math.ceil(w/1.72),1);
    sheet(m.teal,face,2.953,3.964,-w/2,w/2,0);
    box(face,m.steel,0,3.154,.029,w+.067,.111,.248);
    box(face,m.stone,0,.346,.025,w+.016,.531,.083);
  });
  const t=shift(f,signU,signV,Math.PI/2);
  box(t,m.orange,0,2.416,-.836,1.136,5.046,2.193);
  box(t,m.gold,0,4.636,.293,.446,.037,.086);
  Array.from(signs.yuannanPrimary).forEach((letter,i)=>{
    printSign(site.g,t,font,letter,[.016,3.976-i*.734,.294],.531,.577,m.iron.material);
    printSign(site.g,t,font,letter,[0,3.999-i*.734,.331],.529,.579,m.gold.material);
  });
  for(const x of [-1,1]) {
    m.gold.strut(t(.017,4.694,.322),t(.194*x,4.841,.322),.071);
    m.gold.strut(t(.017,4.694,.323),t(.332*x,4.758,.322),.045);
  }
  const side=shift(f,2.29,54.33,Math.PI/2);
  for(const y of [.991,2.882]){
    box(side,m.orange,0,y,.033,14.187,.836,.094);
    box(t,m.teal,1.366,y+.765,-1.851,1.732,.676,.212);
  }
  for(let k=0;k<9;k++)box(side,m.iron,-6.27+k*1.57,2.391,.148,.061,3.714,.085);
  const [[x0,v],,[x1]]=gateLeaf;
  const iron=shift(f,x0,v+.056);
  const crest=(i:number)=>2.356+.224*Math.sin(i*Math.PI/15);
  for(let i=0;i<=15;i++){
    const step=(x1-x0)/15;
    box(iron,m.iron,i*step,(crest(i)+.163)/2,0,i%15?.024:.083,crest(i)-.163,.064);
    if(i===15)continue;
    for(const h of [-.218,0])
      m.iron.strut(iron(i*step,h+crest(i),0),iron((i+1)*step,h+crest(i+1),0),.051);
  }
  for(const y of [.18,.443])box(iron,m.iron,(x1-x0)/2,y,0,x1-x0,.067,.057);
  for(const p of schoolWalls){
    const [[a,b],,[d,e]]=p;
    const long=d-a>e-b;
    const face=shift(f,(a+d)*.5,(b+e)*.5,long?0:Math.PI/2);
    const w=Math.max(d-a,e-b),n=Math.ceil(w/3.339);
    box(face,m.peach,0,.229,0,w,.543,.27);
    box(face,m.stone,0,.51,0,w,.067,.312);
    for(let i=0;i<=n;i++)box(face,m.peach,(i/n-.5)*w,1.154,0,.26,1.738,.268);
    for(const y of [.627,.994,1.363,1.754,1.918])box(face,m.iron,0,y,0,w,.059,.036);
  }
}

function buildings(scene:Scene,font:Font) {
  const {m,mass,f}=scene;
  blockWing(scene,classroomWing,2,true);
  blockWing(scene,northWing,3);
  blockWing(scene,rearWing,1);
  blockWing(scene,westWing,1);
  for(const [i,p] of connections.entries()) {
    const bottom=i?3.427:-.171;
    mass(schoolCore(p),bottom,2*classPitch+.085,m.teal);
    mass(p,2*classPitch+.061,2*classPitch+.541,m.ivory);
    perimeter(f,p,(face,width,j)=>{
      if(j%2===0)return sheet(m.teal,face,bottom,2*classPitch+.061,-width/2,width/2,0);
    const count=Math.max(2,Math.round(width/2.114));
      classroomWindows(scene,face,width,count,bottom,i,2,[]);
    });
  }
  roofCourt(scene);
  porch(scene);
  gate(scene,font);
}

function athletics({m,f}:Scene) {
  const flat=(surface:Members,a:number,b:number,w:number,d:number,y:number)=>
    surface.quad(f(a-w*.5,y,b+d*.5),f(a+w*.5,y,b+d*.5),f(a+w*.5,y,b-d*.5),f(a-w*.5,y,b-d*.5));
  const paint=(r:number,half?:number)=>{
    const inner=course(r,half),outer=course(r+.079,half);
    const p=([u,v]:Point)=>f(u,.111,v);
    inner.forEach((a,i)=>{
      const j=(i+1)%inner.length;
      m.paint.quad(p(a),p(inner[j]),p(outer[j]),p(outer[i]));
    });
  };
  const [u,v]=trackCentre;
  for(let j=0;j<=4;j++)paint(innerRadius+j*laneWidth);
  for(const s of [-1,1]) {
    flat(m.paint,u+16.73*s,v-(innerRadius+2*laneWidth)*s,.11,4*laneWidth,.117);
    for(let j=0;j<4;j++)flat(m.paint,u+s*(15.6-j*.639),v-(innerRadius+(j+.5)*laneWidth)*s,
      .072,laneWidth,.115);
  }
  const [[x,z],,[a,b]]=football;
  for(let i=0;i<12;i++)flat(i%2?m.pitch:m.grass,x+(i+.5)*(a-x)/12,v,(a-x)/12,b-z,.082);
  for(const end of [x,a])flat(m.paint,end,v,.111,b-z,.121);
  for(const edge of [z,b])flat(m.paint,u,edge,a-x,.112,.12);
  flat(m.paint,u,v,.104,b-z,.119);
  paint(3.2,0);
  for(const s of [-1,1]) {
    const end=u+s*(a-x)*.5;
    flat(m.paint,end-s*4.963,v,.083,10.845,.119);
    for(const side of [1,-1])flat(m.paint,end-s*2.483,v+side*5.42,5,.082,.12);
    const goal=shift(f,end,v,-Math.PI/2*s);
    for(const j of [-1,1]) {
      box(goal,m.ivory,j*1.616,1.194,.166,.073,2.183,.071);
      m.steel.strut(goal(j*1.616,2.211,.166),goal(j*1.616,.132,1.164),.047);
      for(let k=1;k<=5;k++)
        m.steel.strut(goal(j*1.616,2.211-k*.32,.166+k*.154),goal(j*1.616,2.211-k*.32,.166),.019);
    }
    box(goal,m.ivory,0,2.294,.166,3.309,.076,.077);
    for(let k=-8;k<=8;k++)
      m.steel.strut(goal(k*.181,2.211,.166),goal(k*.181,.132,1.164),.021);
  }
  const post=shift(f,...backboard);
  box(post,m.green,0,1.697,0,.264,3.439,.279);
  m.green.strut(post(0,2.811,0),post(0,3.467,1.385),.136);
  box(post,m.ivory,0,3.571,1.421,1.811,1.097,.059);
  for(const x of [-.893,.893])box(post,m.green,x,3.576,1.461,.048,1.127,.07);
  for(const y of [3.027,4.112])box(post,m.green,0,y,1.461,1.801,.048,.07);
  for(const x of [-.31,.31])box(post,m.red,x,3.364,1.452,.043,.441,.028);
  for(const y of [3.153,3.572])box(post,m.red,0,y,1.452,.651,.043,.028);
  const tip=(i:number)=>post(Math.cos(i*Math.PI/8)*.228,3.155,1.746+Math.sin(i*Math.PI/8)*.228);
  for(let i=0;i<16;i++)m.red.strut(tip(i),tip(i+1),.024);
}

function gardens({f,m}:Scene,canopy:Canopy) {
  for(const [i,[u,v]] of trees.entries()){
    const height=i>=33?4.493:6.372+1.723*Math.sin(i*.873);
    canopy.tree(f(u,.111,v),height,height*.422,5);
  }
  for(let i=1;i<=12;i++){
    const [a,b]=arcadePath(i);
    for(const s of [-1,1]){
      const [x,,z]=f(a,.12,b+1.614*s);
      canopy.plants.bush(x,.129,z,.859,.526+.139*Math.sin(i+s),false);
    }
  }
  for(const [i,p] of beds.entries()) {
    if(i<6)continue;
    const [[x,z],,[a,b]]=p;
    const n=Math.ceil((a-x)/1.361);
    for(let j=0;j<n;j++) {
      const [u,,v]=f(x+(j+.5)*(a-x)/n,.131,(b+z)/2+.351*Math.cos(j));
      canopy.plants.bush(u,.149,v,1.174,.771+.117*Math.sin(i-j),false);
    }
  }
  // Pale round stone furniture in the public courtyard photograph.
  for(const [i,[u,v]] of [gardenTable,...seats].entries()){
    const h=i?.431:.814,r=i?.442:1.072;
    m.stone.strut(f(u,.013,v),f(u,h,v),r*.563,10);
    m.ivory.strut(f(u,h-.063,v),f(u,h+.037,v),r,16);
  }
}

export const yuannanPrimarySites:ShanghaiSite[]=primaryPlots.map(plot=>({
  key:plot.key,ways:[],requires:[1365674799],
  build(lots,material,font){
    const site=block(plot.key,primaryAnchor,lots,material);
    const scene=district(site,plot);
    if(plot.key===schoolKey)buildings(scene,font);
    const canopy=plot.key===fieldKey?neighboringTrees(material,font,'Yuannan primary school field'):undefined;
    if(canopy){
      athletics(scene);
      gardens(scene,canopy);
    }
    for(const batch of Object.values(scene.m))batch.flush();
    const group=site.group();
    if(canopy)group.add(...canopy.finish());
    return group;
  },
}));
