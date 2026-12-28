import { localFace, type Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { pi, signs, type Hotel } from './space-shanghai-bund-renaissance-kit';

// Feather pillows, a folded contrast border and the short bands of
// coloured silk on the higher backed armchairs at the picture window.
export function cushion(k:Hotel,f:Face,[u,y,d]:Vec3,a:Members,accent:Members,roll=0) {
  const {m,soft}=k;
  soft(a,f,[.454,.414,.172],[u,y,d],.072,-.231,roll);
  for (const [t,c] of [[-.122,accent],[-.055,m.oak],[.015,m.linen],[.121,accent]] as const) {
    const at=(s:number,v:number)=>f(u+(t+s)*Math.cos(roll)-v*Math.sin(roll),
      y+v*Math.cos(roll)+(t+s)*Math.sin(roll),d+.089-v*.235);
    c.quad(at(.012,-.167),at(.012,.167),at(-.012,.167),at(-.012,-.167));
  }
}

export function sofa(k:Hotel,x:number,y:number,z:number,angle:number,width:number,a:Members) {
  const {m,soft,part}=k;
  const f=localFace(x,z,angle);
  const count=width>1.6?3:1, w=(width-.26)/count;
  part(m.wood,f,[width-.21,.105,.641],[0,y+.069,-.037]);
  part(a,f,[width-.091,.173,.757],[0,y+.193,-.025]);
  for(let i=0;i<count;i++) {
    const u=(i-(count-1)*.5)*w;
    soft(a,f,[w-.009,.176,.66],[u,y+.351,.07],.069);
    soft(a,f,[w+.019,.525,.162],[u,y+.576,-.294],.069,-.166);
  }
  for (const s of signs) {
    soft(a,f,[.142,.439,.764],[s*(width-.151)*.5,y+.361,-.018],.057,-.043,s*.058);
    if(count>1||s===1) cushion(k,f,[s*(width/2-.438),y+.627,-.079],s===1?m.wine:m.oak,m.cyan,-.15*s);
  }
}

export function armchair(k:Hotel,x:number,y:number,z:number,angle:number,a:Members) {
  const {m,soft,part}=k;
  const f=localFace(x,z,angle);
  for(const u of signs) for (const d of signs)
    part(m.wood,f,[.058,.2,.058],[u*.328,y+.124,d*.277]);
  part(a,f,[.74,.195,.674],[0,y+.261,0]);
  soft(a,f,[.662,.152,.593],[0,y+.39,.087],.057);
  // A continuously curved backshell, with low flared wings.
  const point=(j:number,outer:boolean,top:boolean)=>{
    const angle=(j/12-.5)*pi*1.14, r=(outer?.438:.348)+(top?.034:0);
    const h=top?.582+.327*Math.max(0,Math.cos(angle)):.178;
    return f(r*Math.sin(angle),y+h,.029-r*Math.cos(angle)+(top?-.054:0));
  };
  for (let j=0;j<12;j++) {
    const l=point(j,true,false),u=point(j,true,true),r=point(j+1,true,false),v=point(j+1,true,true);
    const p=point(j,false,false),q=point(j,false,true),b=point(j+1,false,false),c=point(j+1,false,true);
    a.quad(l,u,v,r);
    a.quad(b,c,q,p);
    a.quad(u,q,c,v);
    a.quad(l,r,b,p);
    if (!j) a.quad(p,q,u,l);
    if (j===11) a.quad(r,v,c,b);
  }
}

export function cageTable(k:Hotel,x:number,y:number,z:number,r=.51,h=.473) {
  const {m,drum}=k;
  drum(m.bronze,[x,y+h-.032,z],r+.011,.041,20);
  drum(m.marble,[x,y+h-.009,z],r,.021,20);
  const ring=(v:number)=>Array.from({length:16},(_,j):Vec3=>
    [x+(r-.052)*Math.cos(j*pi/8),y+v,z+(r-.052)*Math.sin(j*pi/8)]);
  const a=ring(.019),b=ring(h-.046);
  m.bronze.chain(a,.024,4,true);
  for(let j=0;j<16;j++) m.bronze.strut(a[j],b[j],.013);
}

export function orchid(k:Hotel,[x,y,z]:Vec3,s=1) {
  const {m,bead,drum}=k;
  drum(m.black,[x,y+.064*s,z],.071*s,.131*s,10,.098*s);
  const stem=(j:number):Vec3=>[x-.288*s*Math.sin(j*.192),y+s*(.112+.39*Math.sin(j*.351)),z+.071*s*j/6];
  for(let j=1;j<=6;j++) {
    m.leaf.strut(stem(j-1),stem(j),.008*s);
    if(j<3) continue;
    const [a,b,c]=stem(j);
    for (let i=0;i<4;i++) {
      const t=i*1.571+.21*j;
      bead(i===0?m.wine:m.rose,[a+s*.036*Math.cos(t),b+s*.027*Math.sin(t),c],.033*s,.033*s,.026*s);
    }
    bead(m.glow,[a,b,c+.014*s],.012*s,.019*s,.019*s);
  }
  for (const t of [.24,2.42,4.51]) {
    const top:Vec3=[x+.198*s*Math.cos(t),y+.276*s,z+.198*s*Math.sin(t)];
    m.leaf.quad([x,y+.111*s,z],[x+.072*s,y+.191*s,z+.047*s],top,[x-.026*s,y+.15*s,z-.026*s]);
  }
}
export function floorLamp(k:Hotel,x:number,y:number,z:number,h:number,lantern=false) {
  const {m,drum,lights}=k;
  drum(m.bronze,[x,y+.019,z],.194,.038,14);
  drum(m.steel,[x,y+.46*h,z],.019,.92*h,7);
  const top=lantern?h*.884:.345;
  drum(m.opal,[x,y+h-top/2,z],lantern?.138:.244,top,14,lantern?.131:.228);
  for(const v of [h-top,h]) drum(m.bronze,[x,y+v,z],lantern?.158:.245,.018,14);
  if (lantern) for(let i=0;i<6;i++) {
    const at=(r:number,v:number):Vec3=>[x+r*Math.cos(i*pi/3),y+v,z+r*Math.sin(i*pi/3)];
    m.bronze.chain([at(.15,h-top),at(.194,.28*h),at(.197,.81*h),at(.152,h)],.014);
  }
  lights.push([x,y+h-.19,z],[x,y+h-top-.1,z]);
}

export function printPanel(k:Hotel,f:Face,u:number,y:number,d:number,w:number,h:number) {
  const {m,part,pane}=k;
  part(m.wood,f,[w+.069,h+.065,.05],[u,y,d]);
  pane(m.wall,f,u-w/2,u+w/2,y-h/2,y+h/2,d+.028);
  const p=(x:number,v:number)=>f(u+(x-.5)*w,y+(v-.5)*h,d+.032);
  m.blue.quad(p(.39,.52),p(.342,.93),p(.07,.93),p(.07,.52));
  m.jade.quad(p(.92,.53),p(.92,.92),p(.35,.93),p(.454,.516));
  m.wine.quad(p(.926,.081),p(.918,.521),p(.53,.509),p(.377,.081));
  m.oak.quad(p(.369,.08),p(.507,.494),p(.067,.491),p(.074,.08));
}
