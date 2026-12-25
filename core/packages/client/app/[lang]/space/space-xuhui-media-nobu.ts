import type { Plot } from './space-xuhui-plot';
import type { Plan } from './space-shanghai-block';
import { plaza, right } from './space-xuhui-survey';
import { Plants } from './space-xuhui-botany';
import { Elevation, cradle, guard, mediaFinishes, office, plantRoom, roofTracks } from './space-xuhui-media-bays';
import { arrival } from './space-xuhui-media-lobby';

// The design institute gives 120 m and 25 storeys, rather than the height
// inferred from the OSM level count. The open plant screen adds two bays.
const w=65.17,d=42.84;
const podium=17.51;
const roof=111.38;
const cap=120+plaza;
const pitch=(roof-podium)/21;
const top=(i:number)=>podium+i*pitch;
const length=44,depth=29;

type Opening={bottom:number;end:number;south:number;east:number};
const atria:Opening[]=[
  {bottom:4,end:8,south:16,east:19},
  {bottom:12,end:16,south:35,east:25},
];
type Direction='south'|'east'|'north'|'west';

// On the south-east corner, fins stop at two multi-storey sky lobbies.
// The soffit, returns and glass are separate surfaces: narrow views around
// the corner and through the panes reveal a real depth of several metres.
function hall(f:Elevation,a:Opening) {
  const width=w*(length-a.south)/length,span=d*a.east/depth;
  const y0=top(a.bottom),y1=top(a.end),h=y1-y0;
  const corner=f.side(w/2,d/2);
  const centre=corner.side(-width/2,-span/2);
  for(const y of [y0,y1]){
    const sign=y===y0?-1:1;
    centre.block('brushed',0,y+sign*.138,0,width+1.079,.394,span+1.07);
    centre.block('silver',0,y+sign*.038,0,width+.727,.094,span+.72);
    centre.block('honey',0,y+sign*.245,0,width+1.116,.057,span+1.104);
  }
  const cut=Math.min(width,span)*.217;
  const inner=corner.side(-cut,-cut);
  inner.block('shadow-pane',-(width-cut)*.5,y0+h/2,-(span-cut)*.5,width-cut,h-.121,span-cut);
  for(const [face,measure,bays] of [
    [corner.side(-width/2,0),width,length-a.south],
    [corner.side(0,-span/2,-right),span,a.east],
  ] as const){
    const m=measure/2;
    face.sheet('curtain',-m,m,y0+.071,y1-.071,-.121);
    face.block('panel',measure===width?-m:m,y0+h/2,-cut*.5,.182,h,cut);
    const n=Math.ceil(bays/3);
    for(let j=0;j<=bays;j++){
      const x=measure*j/bays-m;
      face.block('brushed',x,y0+h/2,-.079,.056,h-.124,.125);
      if(j%3===0)face.block('silver',x,y0+h/2,.021,.084,h-.096,.17);
    }
    for(let level=0;level<4;level++){
      const y=y0+level*pitch;
      for(let j=0;j<n;j++){
        const start=-m+j*measure/n;
        // Warm metal shields and recessed feature lighting behind the glass.
        const span=measure/n;
        if(Math.abs(start+span*.5)<m-cut*.66){
          face.sheet(j%3?'panel':'champagne',start+.17,start+span-.17,y+.12,y+pitch-.38,-cut+.057);
          face.sheet('honey',start+.24,start+span-.24,y+pitch-.411,y+pitch-.25,-cut+.129);
        }
      }
      face.block('brushed',0,y+.036,-.036,measure,.064,.089);
      if(level>0)face.block('silver',0,y,-cut+.419,measure,.145,.761);
    }
    for(let i=0;i<n;i++){
      const x=-m+(i+.5)*measure/n;
      face.block('light',x,y1-.17,-1.31,measure/n*.78,.063,.069);
      if(i%2===0)face.block('champagne',x,y0+h/2,-1.59,.302,h,.394);
    }
  }
}

function skin(face:Elevation,dir:Direction) {
  const long=dir==='north'||dir==='south';
  const size=long?w:d,n=long?length:depth;
  const pane=size/n,mid=size/2;
  const slots=dir==='east'||dir==='south'?atria:[];
  const open=(j:number,i:number)=>slots.some(a=>j>=a.bottom&&j<a.end&&
    (dir==='south'?i>=a.south:i<a.east));
  const p=face.p;
  for(let j=0;j<21;j++){
    const y=top(j),rate=p.random()*.374+.037;
    let lit=false;
    for(let i=0;i<n;i++){
      if(open(j,i))continue;
      if(i%4===0||p.random()<.31)lit=p.random()<rate;
      const u=pane*i-mid;
      const k=office(p,lit);
      const tone=k==='pane'||k==='steel-blue'?'ocean':k;
      face.sheet(tone,u,u+pane,y,y+pitch-.843,0);
      face.sheet('shadow-pane',u,u+pane,y+pitch-.843,y+pitch,0);
      if(lit&&k!=='pane'){
        face.sheet(k==='lobby'?'honey':'led',u+.131,u+pane-.131,y+pitch-1.042,y+pitch-.991,.026);
      }else if(j%4===1&&i%5===0){
        face.sheet('brushed',u+.037,u+pane-.038,y+pitch-1.48,y+pitch-1.424,.048);
      }
    }
    // One unbroken transom per run, trimmed back at the corner voids.
    let first=0,last=n;
    for(const a of slots)if(j>=a.bottom&&j<a.end){
      if(dir==='south')last=a.south;
      else first=a.east;
    }
    face.block('brushed',(first+last)*pane/2-mid,y+pitch-.075,.02,(last-first)*pane,.112,.083);
  }
  const high=cap-roof;
  face.sheet('shadow-pane',-mid,mid,roof,cap,0);
  face.sheet('liner',mid,-mid,roof,cap,-.079);
  for(let i=0;i<=n;i++){
    const x=pane*i-mid;
    let start=0;
    const spine=(a:number,b:number)=>{
      if(b<=a)return;
      const height=top(b)-top(a);
      const len=.375+.127*Math.cos(.54*i+.39);
      // A dark, folded aluminium fin with a bright leading edge.
      face.block('blade',x,(top(a)+top(b))/2,len/2,.125,height,len+.02);
      face.block('fin',x-.016,(top(a)+top(b))/2,len+.021,.082,height,.049);
    };
    for(const a of slots){
      if(dir==='south'?i<a.south:i>a.east)continue;
      spine(start,a.bottom);
      start=a.end;
    }
    spine(start,21);
    face.block('blade',x,roof+high/2,.119,.118,high,.341);
    if(i%2===0)face.block('silver',x,roof+high/2,-.205,.116,high,.37);
  }
  for(const y of [roof+1.582,roof+4.43,cap-.144]){
    face.block('brushed',0,y,.07,size,.083,.162);
  }
  for(let i=0;i<11;i++){
    const y=roof+5.019+i*.227;
    face.block('blade',0,y,.101,size,.113,.129);
  }
  face.block('silver',0,cap-.051,-.094,size+.059,.176,.686);
  face.block('liner',0,podium-.105,.077,size+.067,.239,.812);
}

function towerTop(f:Elevation){
  const p=f.p;
  const path:Plan=[[-30,-19],[30,-19],[30,19],[-30,19]].map(([x,z])=>f.at(x,z));
  f.block('brushed',0,roof-.057,0,w-.025,.174,d-.054);
  roofTracks(p,path,roof+.055);
  const lower=f.side(-5.81,1.983,.019);
  lower.block('panel',0,roof+1.953,0,25.3,3.81,10.429);
  lower.block('brushed',0,roof+3.896,0,25.42,.219,10.548);
  for(const sign of [-1,1]){
    const face=lower.side(0,5.22*sign,sign>0?0:Math.PI);
    for(let j=0;j<7;j++){
      face.block(j===4?'liner':'brushed',(j-3)*3.51,roof+1.77,.061,2.836,2.62,.153);
    }
    for(let i=0;i<7;i++)face.block('panel',0,roof+.721+i*.336,.214,23.811,.134,.185);
    for(const x of [-17,-5,7])plantRoom(f.side(x,sign*13.343),10.762,5.493,roof+.02,2.23);
    for(const v of [-12,-5,2,9]){
      f.block('silver',24.515*sign,roof+.675,v,4.921,1.313,4.281);
      for(let t=-1;t<=1;t++)f.block('liner',sign*24.515+t*1.401,roof+1.322,v,.691,.062,3.363);
    }
    for(const v of [-1,1]){
      const [x,z]=f.at(sign*32.357,v*21.177);
      p.pole('brushed',x,z,cap-.372,cap+.219,.143,6);
      p.pole('warning',x,z,cap+.211,cap+.492,.282,6);
    }
  }
  // Insulated roof ducts and low brackets feeding the fan banks.
  for(const s of [-1,1]){
    const z=13.343*s;
    f.block('fin',-5.162,roof+.82,z-3.36*s,34.382,1.19,1.315);
    for(let j=0;j<16;j++){
      f.block('silver',-21.64+j*2.169,roof+.82,z-3.36*s,.106,1.292,1.404);
    }
    for(const u of [-16,-6,5]){
      f.block('panel',u,roof+.855,z-5.417*s,.928,1.341,4.114);
      for(let k=0;k<4;k++){
        f.block('silver',u,roof+.855,z-(3.97+k*1.163)*s,1.081,1.438,.084);
      }
    }
    const shaft=lower.side(s*3.628,0);
    for(let i=0;i<6;i++)shaft.block('blade',i*.567,roof+4.116,0,.386,.216,7.084);
    const mast=f.at(30.19*s,16.787*s);
    p.pole('silver',...mast,roof,cap+.336,.18,8);
    p.pole('warning',...mast,cap+.317,cap+.716,.257,8);
  }
  const rails:Plan=[[-18.212,6.957],[6.715,6.957],[6.715,-2.901],[-18.212,-2.901]].map(([x,z])=>f.at(x,z));
  guard(p,rails,roof+4.013,true);
  plantRoom(f.side(14.63,0,right),12.647,8.666,roof+.014,3.151);
  cradle(f.side(-22.91,-17.17,.02),roof+.117,10.202);
  cradle(f.side(13.67,16.281,.03),roof+.117,10.036);
}

export function norbuland(p:Plot){
  mediaFinishes(p);
  p.paint('blade',0x202e39,.49,.344,.029);
  p.paint('fin',0xa4b0b8,.46,.366,.104);
  p.surface('ocean','glazing',0x28465e,.523,.205,.056);
  const frame=new Elevation(p,-185.45,432.5,-.014);
  const west=frame.side(-w/2,0,right);
  skin(frame.side(0,d/2),'south');
  skin(frame.side(w/2,0,-right),'east');
  skin(frame.side(0,-d/2,Math.PI),'north');
  skin(west,'west');
  for(const a of atria)hall(frame,a);
  towerTop(frame);
  west.block('blade',12.68,111.56,.418,11.62,.235,.505);
  west.block('blade',12.68,114.18,.418,11.62,.235,.505);
  west.sign('led','诺布',12.68,113.822,.674,11.736,3.933,.156);
  west.sign('led','NORBULAND',12.68,110.647,.687,11.734,1.239,.092);
  const plants=new Plants(p);
  arrival(frame,plants,w,d,podium);
  plants.flush();
}
