import { between, localFace, offsetPoint, onFace, planPoint, roundedPlan, type Face, type Plan, type Point } from './space-shanghai-block';
import { BoxGeometry } from 'three';
import { boarding, lobby, pair, roof, type Pier } from './space-shanghai-bund-pier-east-kit';
import { ferry } from './space-shanghai-bund-pier-east-boarding';
import type { Vec3 } from './space-state';

// Cream seat pans with curved steel side rails. Each bench is supported
// by one common beam and two splayed feet, as in the original terminal.
function seats(k:Pier,f:Face,y:number,n:number,blue=false) {
  const {m,stock,box,rod}=k;
  const pitch=.685,width=n*pitch,pad=blue?m.ink:m.plaster;
  const arc:Point[]=[[-.395,1.045],[-.301,.683],[-.251,.524],[-.176,.458],[.067,.435],[.297,.473]];
  box(f,[width-.059,.093,.103],[0,y+.291,-.04],m.steel);
  for(const s of pair){
    const x=s*(width*.5-.374);
    for(const r of pair){
      rod(f(x,y+.301,-.042),f(x+s*.109,y+.057,r*.328),.071,m.chrome,6);
      box(f,[.277,.07,.118],[x+s*.122,y+.048,r*.33],m.frame);
    }
    rod(f(x,y+.259,-.039),f(x,y+.402,-.04),.073,m.alloy);
  }
  for(let i=0;i<n;i++) {
    const x=(i-(n-1)*.5)*pitch;
    const at=(j:number,s:number,t=0)=>f(x+s*.286,y+arc[j][1]-.052*t,arc[j][0]-.046*t);
    for(let j=0;j<arc.length-1;j++){
      stock(pad).quad(at(j,-1),at(j+1,-1),at(j+1,1),at(j,1));
      stock(m.alloy).quad(at(j,-1,1),at(j,1,1),at(j+1,1,1),at(j+1,-1,1));
      for(const s of pair)rod(at(j,s,.426),at(j+1,s,.426),.044,m.chrome,4,.069);
    }
    rod(at(0,-1,.443),at(0,1,.443),.048,m.alloy);
    rod(at(5,-1,.376),at(5,1,.376),.044,m.alloy);
    for(const r of pair)rod(f(x+r*.171,y+.294,-.052),f(x+r*.171,y+.412,.021),.043,m.steel);
  }
  for(let i=0;i<=n;i++){
    const x=(i-n*.5)*pitch;
    const rests:Vec3[]=[f(x,y+.294,-.059),f(x,y+.389,-.246),f(x,y+.671,-.247),
      f(x,y+.694,-.171),f(x,y+.694,.165),f(x,y+.663,.241),f(x,y+.429,.228),f(x,y+.296,-.036)];
    stock(m.chrome).chain(rests,.034,4);
    box(f,[.065,.037,.308],[x,y+.713,.013],m.frame);
  }
}

function column(k:Pier,x:number,z:number,dir:number,both=true){
  const {m,disk,rod,box}=k;
  const f=localFace(x,z,dir);
  for(const base of both?[lobby,boarding]:[lobby]){
    const stop=base===lobby?boarding-.375:roof-.354;
    const h=stop-base-1.574;
    disk(f(0,base+h*.5,0),.304,h,m.green,16);
    disk(f(0,base+.11,0),.318,.219,m.steel);
    disk(f(0,base+h-.069,0),.313,.132,m.chrome);
    for(const s of pair) {
      const a=f(s*.029,base+h-.037,0),b=f(s*1.011,stop,0);
      rod(a,b,.169,m.green,10);
      box(f,[.278,.101,.281],[s*1.011,stop-.021,0],m.steel);
      rod(f(s*.191,base+h+.183,0),f(s*.358,base+h+.483,0),.117,m.chrome,8);
    }
    rod(f(-.537,base+h+.782,0),f(.537,base+h+.782,0),.07,m.green,8);
    rod(f(0,base+h+.065,0),f(0,stop,0),.051,m.chrome,6);
  }
}

// Broad, shallow white luminaires hung from a black acoustic raft.
function raft(k:Pier,f:Face,h:number,w:number,d:number,n:number,p:number){
  const {m,box,disk}=k;
  box(f,[w,.109,d],[0,h-.042,0],m.frame);
  for(const s of pair){
    box(f,[w-.143,.071,.042],[0,h-.083,s*(d/2-.052)],m.warm);
    box(f,[.044,.069,d-.103],[s*(w/2-.059),h-.079,0],m.alloy);
  }
  const r=Math.min(w/n,d/p)*.404;
  for(let i=0;i<n;i++)for(let j=0;j<p;j++){
    const u=(i+.5-n/2)*w/n,v=(j+.5-p/2)*d/p;
    const offset=.193+.073*Math.cos(i*1.83+j*2.58);
    disk(f(u,h-offset*.5-.053,v),.05,offset,m.steel,8);
    disk(f(u,h-offset-.103,v),r,.128,m.plaster,12,r*.66);
    disk(f(u,h-offset-.179,v),r*.841,.031,(i+j)%4?m.light:m.warm,12);
  }
}

function plant(k:Pier,x:number,z:number,y:number,twist:number) {
  const {m,disk,stock,rod}=k;
  disk([x,y+.291,z],.29,.561,m.plaster,14,.371);
  disk([x,y+.56,z],.383,.051,m.plaster,14);
  disk([x,y+.588,z],.347,.024,m.frame,14);
  for(let i=0;i<17;i++){
    const angle=i*2.401+twist;
    const f=localFace(x,z,angle);
    const radius=.24+.3*(i%5)/4;
    const top=y+1.71-.146*(i%5);
    const stem=f(.015,y+.604,0),end=f(radius,top-.16,0);
    const a=f(radius*.607,top,-.091),b=f(radius*.537,top+.048,.003),c=f(radius*.607,top,.091);
    const p=f(radius*.25,top-.278,0);
    rod(stem,p,.026,m.green);
    stock(m.leaves).quad(b,p,c,end);
    stock(m.leaves).quad(b,end,a,p);
    stock(m.leaves).triangle(p,a,c);
    stock(m.leaves).triangle(a,end,c);
  }
}

function serviceMonitor(k:Pier,f:Face,y:number,u:number){
  const {g,m,box,rod}=k;
  box(f,[.31,.029,.21],[u,y+.017,.013],m.frame);
  rod(f(u,y+.024,.031),f(u,y+.257,.019),.056,m.steel);
  onFace(g,f,new BoxGeometry(.49,.297,.067).rotateX(-.124).translate(u,y+.348,.036),m.black);
  onFace(g,f,new BoxGeometry(.448,.263,.013).rotateX(-.124).translate(u,y+.343,.072),m.ink);
  const screen:Face=(x,h,z=0)=>f(u+x,y+.343+h*.992+z*.124,.081-h*.124+z*.992);
  ferry(k,screen,-.112,-.01,.006,.182);
  for (let j=0;j<3;j++) {
    box(screen,[.144-j*.022,.013,.004],[.107-.011*j,.049-j*.049,.002],j?m.go:m.light);
  }
  box(f,[.331,.019,.113],[u,y+.014,.188],m.steel);
}

function carpet(k:Pier,f:Face,a:number,b:number,y:number){
  const {m,slab,stock}=k;
  slab(roundedPlan(f,a,b,2.7,28),y+.009,.019,m.ocean);
  for(let i=0;i<3;i++) {
    const rim=roundedPlan(f,a-.127-.07*i,b-.128-.079*i,2.7,28);
    const inner=roundedPlan(f,a-.156-.07*i,b-.156-.079*i,2.7,28);
    const at=([x,z]:Point):Vec3=>[x,y+.012,z];
    for(let j=0;j<rim.length;j++){
      const b=(j+1)%rim.length;
      stock(i===0?m.ink:m.green).quad(at(rim[j]),at(inner[j]),at(inner[b]),at(rim[b]));
    }
  }
}

function desk(k:Pier,f:Face,y:number,manned=false){
  const {m,box,slab}=k;
  const w=manned?1.893:1.038;
  slab(roundedPlan(f,w,.476,4,24),y+.904,.798,m.oak);
  slab(roundedPlan(f,w-.064,.377,4,22),y+.128,.126,m.frame);
  slab(roundedPlan(f,w+.042,.511,4,26),y+.992,.101,m.plaster);
  box(f,[1.51*w,.66,.052],[0,y+.488,.473],m.green);
  box(f,[1.47*w,.037,.029],[0,y+.757,.509],m.warm);
  for(let j=-7;j<=7;j++)box(f,[.016,.497,.026],[j*.096*w,y+.427,.514],m.chrome);
  serviceMonitor(k,f,y+.992,manned?-.662:-.36);
  if(manned)serviceMonitor(k,f,y+.992,.762);
  box(f,[.219,.191,.251],[w-.283,y+1.081,.116],m.frame);
  box(f,[.141,.009,.18],[w-.288,y+1.179,.128],m.go);
}

const tail=localFace(-2.45,-14.138,36.4*Math.PI/180);
function gallery(k:Pier){
  const {m,box,rod}=k;
  // At the landward end the link toward the underground concourse
  // terminates at a bank of doors. The city ground remains intact.
  for(const h of [lobby,boarding]){
    const ceiling=(h===lobby?boarding-.392:roof-.359);
    const height=ceiling-h;
    box(tail,[1.197,height,5.352],[1.177,h+height*.5,.152],m.plaster);
    box(tail,[.211,2.746,3.15],[1.834,h+1.374,.083],m.frame);
    for(const s of pair){
      const z=s*.732+.083;
      box(tail,[.092,2.547,1.434],[1.959,h+1.276,z],m.steel);
      box(tail,[.047,1.533,1.268],[2.011,h+1.623,z],m.ink);
      box(tail,[.058,.061,1.309],[2.047,h+1.105,z],m.chrome);
      const handle=s*.21+.084;
      rod(tail(2.104,h+.953,handle),tail(2.104,h+1.56,handle),.041,m.alloy,8);
      for(const dy of [1.017,1.508])rod(tail(2.014,h+dy,handle),tail(2.105,h+dy,handle),.034,m.chrome);
      box(tail,[.117,height-.11,.179],[1.788,h+height*.5,s*2.332],m.oak);
    }
    box(tail,[.077,.089,1.497],[1.827,h+2.917,.128],m.go);
    const p=planPoint(tail,6.87,.164);
    const f=localFace(p[0],p[1],36.4*Math.PI/180);
    raft(k,f,ceiling,8.231,3.023,6,2);
    carpet(k,f,4.037,2.063,h);
    for(const s of pair){
      const seat=planPoint(f,.127,s*1.633);
      seats(k,localFace(seat[0],seat[1],36.4*Math.PI/180+(s>0?Math.PI:0)),h,5,s>0);
    }
  }
  for(const s of pair){
    const pos=planPoint(tail,10.66,s*1.853);
    plant(k,pos[0],pos[1],lobby,.314*s);
  }
}

export function lounges(k:Pier) {
  gallery(k);
  floorInlay(k,lobby,[[-6.609,-5.86],[-6.888,-4.624],[-8.12,-2.34],[-8.663,.439],
    [-7.735,2.865],[-4.135,3.507],[2.992,3.835],[5.74,2.954],[7.281,.436],[9.837,-.243]]);
  floorInlay(k,boarding,[[4.52,.812],[5.986,1.159],[6.165,2.571],[4.743,3.816],
    [.354,4.687],[-3.061,4.706],[-3.433,6.222],[-2.3,8.081]]);
  const left=localFace(-10.73,-.06,-Math.PI/2);
  const upper=localFace(-10.173,.17,0);
  const service=localFace(-3.139,-3.411,Math.PI/2);
  desk(k,service,lobby);
  desk(k,localFace(8.449,-4.617,.635),boarding,true);
  carpet(k,upper,3.379,2.326,boarding);
  carpet(k,localFace(-11.517,-.118,0),2.467,2.449,lobby);
  seats(k,left,lobby,5);
  seats(k,localFace(-10.796,.223,Math.PI/2),boarding,5);
  seats(k,localFace(-9.824,.223,-Math.PI/2),boarding,5,true);
  seats(k,localFace(.286,5.703,Math.PI),lobby,5,true);
  seats(k,localFace(6.813,-4.093,.699),lobby,4);
  for(const [x,z,r] of [[-9.775,3.472,.053],[-9.289,-3.739,.107],[6.967,3.733,-.374],[3.082,-3.126,-.212]]) {
    column(k,x,z,r);
  }
  raft(k,localFace(-10.06,.154,0),boarding-.382,6.367,4.295,5,3);
  for(const h of [lobby,boarding]){
    const ceiling=h===lobby?boarding-.381:roof-.357;
    raft(k,localFace(6.993,-.487,0),ceiling,4.532,5.306,3,4);
    raft(k,localFace(-1.991,3.692,.083),ceiling,8.73,2.814,6,2);
    plant(k,-12.83,1.921,h,.75);
    plant(k,8.856,3.633,h,1.573);
    plant(k,-5.901,5.129,h,2.224);
  }
  plant(k,-8.963,-3.047,lobby,3.24);
  plant(k,2.07,-3.188,boarding,1.476);
}

// Inlaid bands in the terminal's blue and green palette, running from the
// lower threshold around the foot of the escalators and up to the gate.
// All strips share edges and use a single horizontal surface per colour.
function floorInlay(k:Pier,h:number,points:Plan){
  const {m,stock}=k;
  let path=points;
  for(let j=0;j<2;j++){
    const smooth:Plan=[path[0]];
    for(let i=1;i<path.length;i++)smooth.push(
      between(path[i-1],path[i],.25),between(path[i-1],path[i],.75));
    smooth.push(path[path.length-1]);
    path=smooth;
  }
  const p=(i:number,w:number):Vec3=>{
    const t=i/(path.length-1);
    const [x,z]=offsetPoint(path,i,w*(.27+.62*Math.sin(t*Math.PI)**2));
    return [x,h+.006,z];
  };
  const band=(a:number,b:number,mat:typeof m.green)=>{
    for(let i=1;i<path.length;i++){
      stock(mat).quad(p(i-1,a),p(i-1,b),p(i,b),p(i,a));
    }
  };
  band(-.751,-.092,m.ocean);
  band(-.092,.024,m.ink);
  band(.083,.246,m.green);
  band(.261,.304,m.gold);
}
