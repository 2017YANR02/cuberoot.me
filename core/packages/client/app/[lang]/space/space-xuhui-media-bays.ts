import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { type Plot } from './space-xuhui-plot';
import { offset, ring, tau } from './space-xuhui-kit';
import { leaf, type Plants } from './space-xuhui-botany';
import { between, heading, mix, right } from './space-xuhui-survey';

// A facade is viewed from outside. U runs left to right, D towards the street.
// Building centres reuse the same frame, with local depth positive south.
export class Elevation {
  constructor(readonly p:Plot,readonly x:number,readonly z:number,readonly angle=0){}
  at(u:number,d=0):Point {return offset(this.x,this.z,this.angle,u,d);}
  pt(u:number,y:number,d=0):Vec3 {
    const [x,z]=this.at(u,d);
    return [x,y,z];
  }
  block(k:string,u:number,y:number,d:number,w:number,h:number,t:number) {
    this.p.box(k,...this.pt(u,y,d),w,h,t,this.angle);
  }
  sign(k:string,text:string,u:number,y:number,d:number,w:number,h:number,t=.08) {
    this.p.text(k,text,...this.pt(u,y,d),w,h,this.angle,t);
  }
  side(u:number,d:number,a=0) {
    return new Elevation(this.p,...this.at(u,d),this.angle+a);
  }
  sheet(k:string,u0:number,u1:number,y0:number,y1:number,d:number) {
    this.p.quad(k,this.pt(u0,y0,d),this.pt(u1,y0,d),this.pt(u1,y1,d),this.pt(u0,y1,d));
  }
  entrance(w:number,grade:number,h:number,panels:number,trim='silver') {
    const c=w/panels,top=h+grade;
    this.block('liner',0,grade+h*.5,0,w+.4,h,.28);
    for(let i=0;i<panels;i++) {
      const x=c*(i+.5)-w*.5;
      this.sheet(i===0||i===panels-1?'pane':'lobby',x-c/2,x+c/2,grade+.085,top-.12,.15);
      this.block(trim,x-c/2,grade+h*.5,.214,.082,h,.13);
      if(i%2===0&&i>0){
        for(const dx of [-.136,.136]){
          const u=x-c/2+dx;
          this.block(trim,u,grade+1.22,.361,.053,1.15,.066);
          for(const y of [.742,1.696])this.block(trim,u,grade+y,.295,.052,.047,.16);
        }
      }
    }
    this.block(trim,w/2,grade+h*.5,.214,.08,h,.13);
    this.block(trim,0,grade+.074,.19,w,.109,.16);
    this.block(trim,0,top-.102,.221,w+.22,.237,.2);
    this.block('light',0,top+.028,.226,w-.21,.048,.08);
    this.block('liner',0,top-.152,.337,.54,.15,.14);
    this.sheet('silver',-w/2,w/2,grade+1.38,grade+1.435,.187);
  }
}

export function mediaFinishes(p:Plot) {
  // The darkest glass stays reflective. Desks run in short groups, with a
  // few warm individual offices and long strips of cool fluorescent light.
  p.surface('shadow-pane','glazing',0x142839,.54,.19,.02);
  p.surface('steel-blue','glazing',0x336088,.46,.202,.08);
  p.surface('office','glazing',0x6a8fa6,.452,.222,.68);
  p.surface('lobby','glazing',0x9d998e,.46,.232,1.06);
  p.paint('champagne',0xc7b399,.49,.37,.113);
  p.paint('brushed',0x62666b,.46,.37,.021);
  p.paint('led',0xe4efff,.14,.26,2.74);
  p.paint('warning',0xd53023,.19,.22,4.6);
}

export function office(p:Plot,open:boolean){
  const r=p.random();
  return open?(r<.22?'lobby':r<.79?'office':'pane'):
    (r<.27?'shadow-pane':r<.903?'steel-blue':'pane');
}

// Sample the four straight runs and four fillets at fixed divisions. A
// matching index on another floor follows the same mullion through the taper.
export function fillet(f:Elevation,w:number,d:number,r:number,nx:number,nz:number,nr:number):Plan {
  const x=w/2-r,z=d/2-r;
  const a:Plan=[[-x,-z],[x,-z],[x,z],[-x,z]];
  const out:Plan=[];
  for(let j=0;j<4;j++) {
    const b=a[(j+1)%4],m=j%2?nz:nx;
    for(let i=0;i<m;i++){
      const [u,v]=between(a[j],b,i/m);
      out.push(f.at(u+r*Math.cos((j-1)*right),v+r*Math.sin((j-1)*right)));
    }
    for(let i=0;i<nr;i++){
      const t=(j-1+i/nr)*right;
      out.push(f.at(b[0]+r*Math.cos(t),b[1]+r*Math.sin(t)));
    }
  }
  return out;
}

export function panel(p:Plot,k:string,a:Point,b:Point,low:number,high:number) {
  p.quad(k,[a[0],low,a[1]],[a[0],high,a[1]],[b[0],high,b[1]],[b[0],low,b[1]]);
}

export function guard(p:Plot,path:Plan,y:number,closed=false,brass=false) {
  for(let i=0;i<path.length-(closed?0:1);i++) {
    const a=path[i],b=path[(i+1)%path.length];
    panel(p,'rail',a,b,y+.06,y+1.11);
    const m=Math.ceil(Math.hypot(b[1]-a[1],b[0]-a[0])/3.3);
    for(let j=0;j<m;j++)p.pole('brushed',...between(a,b,j/m),y,y+1.1,.048,4);
  }
  p.line(brass?'champagne':'silver',path,y+1.119,.069,.069,closed);
  p.line('brushed',path,y+.075,.066,.148,closed);
}

export function planter(p:Plot,plants:Plants,x:number,y:number,z:number,w:number,d:number,
                        count:number,h:number,a=0) {
  p.box('precast',x,y+.185,z,w,.38,d,a);
  p.box('verge',x,y+.37,z,w-.214,.095,d-.214,a);
  for(let j=0;j<count;j++){
    const [u,v]=offset(x,z,a,(j+.5-count*.5)*w/count,(p.random()-.5)*d*.25);
    const height=h*(.93+.134*p.random());
    plants.tree(h>6?'plane':j%2?'lime':'camphor',u,y+.408,v,height,height*.354,h>=8);
  }
  const n=Math.ceil(w*d*.813);
  for(let i=0;i<n;i++){
    const [u,v]=offset(x,z,a,(w-.7)*(p.random()-.5),(d-.57)*(p.random()-.5));
    plants.tuft(i%8?leaf.privet:leaf.spiraea,u,y+.39,v,1.09,.63+.19*p.random(),3,.19);
  }
}

export function plantRoom(f:Elevation,w:number,d:number,level:number,h:number){
  f.block('panel',0,level+h/2,0,w,h,d);
  f.block('silver',0,level+h,0,w+.2,.115,d+.2);
  for(const s of [-1,1]){
    f.block('liner',0,level+h*.51,s*d*.5,w-.35,h*.72,.05);
    for(let i=0;i<7;i++)f.block('brushed',0,level+h*(i*.095+.21),s*(d*.5+.066),w-.23,.081,.145);
  }
  const count=Math.max(1,Math.floor(w/(d*.83)));
  for(let i=0;i<count;i++){
    const r=Math.min(w/count,d)*.387;
    const [x,z]=f.at(w*((i+.5)/count-.5));
    fanDeck(f.p,x,z,r,level+h+.07);
  }
}
function fanDeck(p:Plot,x:number,z:number,r:number,y:number) {
  p.slab('liner',ring(x,z,r,12),y-.02,y+.053);
  for(let j=0;j<6;j++) {
    const a=j*tau/6;
    const [u,v]=offset(x,z,a,r*.454,0);
    p.box('brushed',u,y+.07,v,r*.83,.025,r*.226,a+.205);
  }
  p.line('silver',ring(x,z,r,12),y+.118,.061,.068,true);
  p.pole('panel',x,z,y+.068,y+.17,r*.34,8);
}

export function roofTracks(p:Plot,outline:Plan,y:number) {
  p.line('brushed',outline,y+.199,.14,.24,true);
  p.line('silver',outline,y+.354,.21,.09,true);
  for(let i=0;i<outline.length;i+=2){
    const pt=outline[i];
    p.box('precast',pt[0],y+.067,pt[1],.39,.19,.51,heading(pt,outline[(i+1)%outline.length]));
  }
}

// Rotating building maintenance boom above a pair of roof rails.
export function cradle(f:Elevation,y:number,length:number) {
  const p=f.p;
  f.block('brushed',0,y+.43,0,3.1,.53,2.38);
  p.pole('silver',f.x,f.z,y+.62,y+1.91,1.52,10);
  f.block('panel',-.56,y+1.95,0,3.21,.84,1.98);
  f.block('liner',-1.85,y+2.03,0,1.4,.96,1.77);
  for(const side of [-1,1]) {
    p.beam('silver',f.pt(-.48,y+2.37,side*.39),f.pt(length,y+4,side*.39),.22,4,.39);
    p.beam('brushed',f.pt(-1.2,y+2.45,side*.67),f.pt(1.32,y+3.745,side*.4),.118);
    p.beam('brushed',f.pt(1.32,y+3.745,side*.4),f.pt(length,y+4,side*.39),.071);
    p.beam('liner',f.pt(length,y+4,side*.39),f.pt(length,y+.85,side*.39),.038);
  }
  f.block('silver',length,y+.83,0,.87,.38,1.67);
  for(let i=0;i<7;i++) {
    const t=i/6;
    f.block('panel',mix(-.48,length,t),mix(y+2.37,y+4,t),0,.14,.12,.91);
  }
}

// A pane is a tilted plane in its own metal cassette. The folded reveals
// connect to the undeformed shared grid, leaving no slivers between panes.
// Traversal follows the perimeter, with the street on the right of the edge.
export function cassette(p:Plot,a:Point,b:Point,c:Point,d:Point,y0:number,y1:number,k:string,
                         lift:number,tilt:number,yaw:number,frame:string,bar:boolean) {
  const angle=heading(a,b);
  function at(u:number,v:number,out:number):Vec3 {
    const pt=between(between(a,b,u),between(c,d,u),v);
    const [x,z]=offset(...pt,angle,0,-out);
    return [x,mix(y0,y1,v),z];
  }
  function pane(u:number,v:number,d=0){
    return at(u,v,lift+tilt*(v-.5)+yaw*(u-.5)+d);
  }
  const border=.076/Math.hypot(b[0]-a[0],b[1]-a[1]),end=1-border;
  const lip=.089/(y1-y0),upper=1-lip;
  const outside=[at(0,0,0),at(0,1,0),at(1,1,0),at(1,0,0)];
  const corners=[[border,lip],[border,upper],[end,upper],[end,lip]];
  const inside=corners.map(([u,v])=>pane(u,v));
  const rim=corners.map(([u,v])=>pane(u,v,.104));
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    p.quad(frame,outside[i],outside[j],rim[j],rim[i]);
    p.quad(i===1?'liner':'brushed',rim[i],rim[j],inside[j],inside[i]);
  }
  const [lo,hi,far,near]=inside;
  if(bar) {
    const l=pane(border,.906),r=pane(end,.906);
    p.quad(k,lo,l,r,near);
    p.quad('shadow-pane',l,hi,far,r);
    if(k==='office'||k==='lobby'){
      p.quad(k==='lobby'?'honey':'led',pane(.149,.874,.017),pane(.149,.888,.017),
        pane(.848,.888,.017),pane(.848,.874,.017));
    }
  } else p.quad(k,lo,hi,far,near);
}
