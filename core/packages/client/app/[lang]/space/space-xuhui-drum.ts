import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { fourthWindows, terraceSoffit, threeDoor, fourDoor, threeFront, fourFront } from './space-shanghai-west-tank-plan';
import { tau } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { Sheet } from './space-xuhui-sheet';
import { clamp, deg, half, polar, polar3, right, type Drum } from './space-xuhui-survey';

type Opening = {
  t:number; y:number; width:number; height:number;
  shape:'pill'|'square'|'tube'|'stage';
};

// Angles run from the south towards the river. SFAP and OPEN both show
// several different window families. The blind, north-facing sectors and
// their mechanical apertures are approximations.
function openings(d:Drum):Opening[] {
  const result:Opening[]=[];
  const add=(angle:number,y:number,width:number,height:number,shape:Opening['shape'])=>{
    result.push({t:angle*deg,y:y+d.base,width,height,shape});
  };
  const circle=(a:number,b:number,w=.54)=>add(a,b,w,w,'pill');
  const slot=(a:number,b:number,w=5.8)=>add(a,b,w,1.32,'pill');
  if(d.n<=2)add(-90,1.04,3.78,3.78,'tube');
  switch(d.n) {
    case 1:
      for(const [t,h] of [[-65,1.6],[-50,2.2],[-43,4.8],[-31,7.6],[-22,1.3],[-5,3.4],[10,5.9],[25,8.3],
        [41,3.1],[56,4.7],[73,7.2],[111,8.6],[129,3.9],[146,6.6],[-157,4.1],[-122,5.4]])circle(t,h,.66);
      add(92,1.25,1.58,2.5,'square');
      break;
    case 2:
      for(const [t,h] of [[-64,4.83],[-46,9.26],[-35,1.13],[-25,5.21],[6,1.3],[46,1.4],[74,4.98],
        [89,9.1],[135,4.95],[155,9.2],[-171,5.3],[-137,9.28],[-121,1.1]])circle(t,h,1.06);
      slot(-57,1.05,4.53); slot(-20,9.18); slot(1,5.15); slot(27,1.22,5.2);
      slot(43,5.12); slot(37,9.21,5.55); slot(111,9.15); slot(-147,5.1,4.8);
      add(117,2.8,1.12,2.32,'square');
      break;
    case 3:
      add(threeDoor.t/deg,threeDoor.h/2,threeDoor.width,threeDoor.h,'square');
      break;
    case 4:
      for(const [a,y,w,h] of fourthWindows)add(a,y,w,h,'pill');
      add(fourDoor.t/deg,fourDoor.y-d.base+fourDoor.h/2,fourDoor.width,fourDoor.h,'square');
      break;
    case 5:
      // The two boxes pass through the shell. Remove the cylindrical
      // envelope between the jambs, leaving the actual metal head above.
      for(const a of [-90,90])add(a,8.82,2*d.r*Math.asin(8.52/d.r),10.09,'stage');
      for(const [t,h] of [[-41,6.4],[-21,8.94],[-6,10.83],[8,5.96],[26,8.32],[43,13.46],
        [139,7.83],[145,12.2],[163,10.4],[-159,12.07],[-144,6.5]])circle(t,h,.54);
      add(26,1.3,1.45,2.6,'square');
      break;
  }
  return result;
}

function cutWidth(o:Opening,dx:number) {
  if(o.shape==='stage'||o.shape==='square')return o.height/2;
  const r=o.height/2;
  const e=clamp(Math.abs(dx)-(o.width/2-r),0,r);
  return Math.sqrt(Math.max(0,r*r-e*e));
}

// Put the fixed access ladder on a blind plate sector for each tank. These
// angles are kept in the survey frame so the roof landing can reuse the same
// centreline without inventing a second local coordinate system.
export function tankMaintenanceAngle(d:Drum) {
  switch(d.n) {
    case 1:return 180*deg;
    case 2:return 180*deg;
    case 3:return -80*deg;
    case 4:return -175*deg;
    case 5:return 110*deg;
  }
}

function maintenanceLadder(p:Plot,d:Drum) {
  const t=tankMaintenanceAngle(d), radius=d.r+.17;
  const at=(tangent:number,y:number,rad=radius):Vec3=>{
    const q=polar3(d.x,d.z,rad,t,y);
    return [q[0]+Math.cos(t)*tangent,q[1],q[2]-Math.sin(t)*tangent];
  };
  const bottom=d.base+.22,top=d.eave-.42;
  for(const side of [-.34,.34])p.beam('zinc',at(side,bottom),at(side,top),.055,6,.05);
  for(let y=bottom+.39;y<top-.08;y+=.54)
    p.beam('steel',at(-.39,y),at(.39,y),.043,5,.043);

  // A narrow fall-arrest cage is spaced at roughly 1.8 m. The three-sided
  // hoops sit 0.28 m off the ladder face and stay legible at street distance.
  for(let y=bottom+1.65;y<top-.35;y+=1.8){
    p.beam('steel',at(-.34,y),at(-.54,y,radius+.29),.036,4,.036);
    p.beam('steel',at(.34,y),at(.54,y,radius+.29),.036,4,.036);
    p.beam('steel',at(-.54,y,radius+.29),at(.54,y,radius+.29),.036,4,.036);
  }
  // Foot brackets and the small top tie prevent the ladder from reading as a
  // decal on the shell when the camera is close to the white plate.
  for(const side of [-.34,.34])
    p.beam('zinc',at(side,bottom-.02,radius-.03),at(side,bottom-.02,radius+.25),.045,5,.045);
  p.beam('zinc',at(-.34,top,radius),at(.34,top,radius),.045,5,.045);
}

function tankMarking(p:Plot,d:Drum) {
  const t=tankMaintenanceAngle(d), radius=d.r+.16;
  const [x,z]=polar(d.x,d.z,radius,t), y=d.base+2.22;
  p.radial('liner',d.x,d.z,d.r+.08,t,y,2.55,.68,.065);
  p.radial('chalk',d.x,d.z,d.r+.118,t,y+.37,2.63,.055,.075);
  p.radial('signal',d.x,d.z,d.r+.12,t,y-.22,.17,.12,.035);
  p.text('ink','TANK '+d.n,x,y,z,2.34,.41,-t,.034);
}

function trim(p:Plot,d:Drum,o:Opening) {
  const {x,z,r}=d;
  const point=(u:number,y:number,off:number)=>polar3(x,z,r+off,o.t+u/r,o.y+y);
  if(o.shape==='stage'||o.shape==='tube') return;
  if(o.shape==='square'){
    const [u,v]=[o.width/2,o.height/2];
    // Gallery doors are hung open on the retained jambs, with new hardware.
    const open=d.n===3||d.n===4;
    if(!open){
      p.radial('liner',x,z,r-.16,o.t,o.y,o.width+.03,o.height,.075);
      p.radial('lip',x,z,r-.1,o.t,o.y,o.width-.12,o.height-.09,.065);
    }
    for(const s of [-1,1]){
      p.beam('zinc',point(s*u,-v,0),point(s*u,v,0),.08,4,.31);
      p.beam('chalk',point(-u,s*v,0),point(u,s*v,0),.09,4,.26);
    }
    if(!open)p.beam('ink',point(u-.16,-.28,-.021),point(u-.16,.12,-.021),.044,6);
    p.radial('liner',x,z,r+.15,o.t,o.y+v+.14,o.width+.18,.085,.43);
    p.radial('light',x,z,r+.19,o.t,o.y+v+.094,.66,.026,.18);
    return;
  }

  // Nested return, dark gasket, raised lip, and a slim weather-cap. The
  // capsule is drawn on the developed sheet, including the rounded reveals.
  const h=o.height/2, flat=(o.width-o.height)/2;
  const curve=(dl:number)=>{
    const arr:Point[]=[];
    const count=flat?14:11;
    for(const sign of [1,-1]){
      for(let i=0;i<=(flat?count:count-1);i++){
        const a=-right+half*i/count;
        arr.push([sign*(flat+(h+dl)*Math.cos(a)),sign*(h+dl)*Math.sin(a)]);
      }
      if(flat){
        const nx=Math.ceil(flat*2/.46);
        for(let i=1;i<nx;i++)arr.push([sign*flat*(1-i*2/nx),sign*(h+dl)]);
      }
    }
    return arr;
  };
  const borders:[string,number,number][]=[
    ['liner',0,-.18],['liner',-.013,-.123],['zinc',.002,-.029],
    ['seam',.014,.022],['chalk',.045,.016],['lip',.05,-.016],
  ];
  let prev:Vec3[]=[];
  for(const [k,dl,off] of borders) {
    const next=curve(dl).map(([u,v])=>point(u,v,off));
    for(let i=0;i<prev.length;i++){
      const j=(i+1)%next.length;
      p.quad(k,prev[i],next[i],next[j],prev[j]);
    }
    prev=next;
  }
  if(flat>0) {
    for(const u of [-o.width/6,o.width/6]){
      p.beam('graphite',point(u,-h,-.125),point(u,h,-.125),.037,4,.071);
      p.beam('zinc',point(u-.015,-h,-.099),point(u-.015,h,-.099),.012);
    }
    p.beam('liner',point(-flat,-h+.01,.035),point(flat,-h+.01,.035),.024,4,.08);
  }
}

// Slice the developed cylinder at all jambs and round ends. Each strip
// terminates at the opening, so neither glass nor a door is just a sticker.
export function tankShell(p:Plot,d:Drum) {
  const {x,z,base,r,eave}=d;
  const cuts=openings(d);
  const perimeter=tau*r;
  const stops:number[]=[];
  for(let i=0;i<=144;i++)stops.push(-half*r+perimeter*i/144);
  const apertures:{s:number;o:Opening}[]=[];
  for(const o of cuts){
    trim(p,d,o);
    for(const turn of [-1,0,1]){
      const s=(o.t+turn*tau)*r;
      if(Math.abs(s)>half*r+o.width/2)continue;
      apertures.push({s,o});
      for(const edge of [-1,1]){
        stops.push(s+edge*o.width/2);
        if(o.shape==='square'||o.shape==='stage')continue;
        for(let i=0;i<7;i++)stops.push(s+edge*(o.width-o.height+o.height*Math.sin(right*i/7))/2);
      }
    }
  }
  const marks=stops.sort((a,b)=>a-b).filter((v,i)=>Math.abs(v)<=half*r+.00001&&(!i||v-stops[i-1]>.0008));
  const body=new Sheet(p,'shell'),pane=new Sheet(p,'pane');
  const at=(s:number,h:number,radius:number)=>polar3(x,z,radius,s/r,h);
  const normal=(s:number):Vec3=>[Math.sin(s/r),0,Math.cos(s/r)];
  const glass=(a:number,b:number,lo:number,hi:number,low:number,high:number)=>{
    const p1=at(a,lo,r-.152),p2=at(b,low,r-.152),p3=at(b,high,r-.152),p4=at(a,hi,r-.152);
    if(hi-lo<.0001)p.tri('pane',p1,p2,p3);
    else if(high-low<.0001)p.tri('pane',p1,p2,p4);
    else pane.quad(p1,p2,p3,p4,normal(a),normal(b),normal(b),normal(a),[a,lo],[b,low],[b,high],[a,hi]);
  };
  for(let i=1;i<marks.length;i++){
    const a=marks[i-1],b=marks[i],mid=(a+b)/2;
    const included=apertures.filter(({s,o})=>Math.abs(mid-s)<o.width/2).sort((m,n)=>m.o.y-n.o.y);
    const front=d.n===3?threeFront:d.n===4?fourFront:undefined;
    let lo=front&&Math.abs(mid/r)<front.half?front.head:base-.26,low=lo;
    const steel=(hi:number,high:number)=>{
      if(hi<=lo+.0001&&high<=low+.0001)return;
      if(hi<lo-.001||high<low-.001)throw Error('Check openings at tank '+d.n+' near '+mid);
      const p1=at(a,lo,r),p2=at(b,low,r),p3=at(b,high,r),p4=at(a,hi,r);
      if(hi-lo<.0001)p.tri('shell',p1,p2,p3);
      else if(high-low<.0001)p.tri('shell',p1,p2,p4);
      else body.quad(p1,p2,p3,p4,normal(a),normal(b),normal(b),normal(a),
        [a,lo-base],[b,low-base],[b,high-base],[a,hi-base]);
    };
    for(const {s,o} of included) {
      const m=cutWidth(o,a-s),n=cutWidth(o,b-s);
      const bottom=Math.max(base-.26,o.y-m),rightBottom=Math.max(base-.26,o.y-n);
      if(bottom<lo-.005||rightBottom<low-.005) throw Error('Clashing tank '+d.n+' apertures near '+mid);
      steel(bottom,rightBottom);
      // The interior supplies clear curved panes below the 4th tank terrace.
      if(o.shape==='pill' && (d.n!==4 || o.y+o.height/2>=terraceSoffit))
        glass(a,b,bottom,o.y+m,rightBottom,o.y+n);
      lo=o.y+m;low=o.y+n;
    }
    steel(eave,eave);
  }
  body.flush();pane.flush();
  // Rolled eaves, drain channels and the two reinforced wind girders.
  p.band('chalk',x,z,r+.049,eave-.067,.145,.134,144);
  p.band('lip',x,z,r+.025,base+.031,.13,.062,144);

  // The white shell is assembled from narrow rolled sheets. Subtle rings and
  // vertical joints are deliberately kept outside the smooth body so they
  // survive the close walkaround views without changing the opening cuts.
  for(const y of [base+3.85,base+7.7,base+11.55]) {
    if(y<eave-.62)p.band('seam',x,z,r+.061,y,.047,.029,144);
  }
  const seams= d.r>12 ? 24 : 20;
  for(let i=0;i<seams;i++) {
    const t=i*tau/seams;
    const clear=cuts.every(o=>{
      const delta=Math.atan2(Math.sin(t-o.t),Math.cos(t-o.t));
      return Math.abs(delta)>o.width/(2*r)+.05;
    });
    if(!clear)continue;
    p.beam('seam',polar3(x,z,r+.088,t,base+.16),polar3(x,z,r+.088,t,eave-.2),.026,4,.022);
  }
  maintenanceLadder(p,d);
  tankMarking(p,d);
  if(d.n>=4){
    const y=d.n===4?13.91:13.78;
    // The stage spans interrupt tank 5's continuous steel ring.
    const gap=d.n===5?Math.asin(8.52/r):0;
    for(const t of [0,half]){
      p.band('seam',x,z,r+.18,y,.2,.079,80,t-right+gap,t+right-gap);
      p.band('chalk',x,z,r+.185,y+.046,.21,.027,80,t-right+gap,t+right-gap);
      for(let i=-13;i<=13;i++){
        const a=t+i*6.5*deg;
        if(Math.abs(a-t)>=right-gap-.02)continue;
        const a1=polar3(x,z,r-.015,a,y-.28),a2=polar3(x,z,r+.14,a,y-.031);
        p.beam('lip',a1,a2,.033);
      }
    }
  }
}
