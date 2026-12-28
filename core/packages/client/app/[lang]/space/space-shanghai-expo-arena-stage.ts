import { localFace, panel, type Face } from './space-shanghai-block';
import { DEG, level, type Arena, type Skin } from './space-shanghai-expo-arena-kit';
import type { Vec3 } from './space-state';

// One possible concert arrangement. The animated displays are represented
// by a still, abstract light pattern with no event artwork or performance.
function screen(k:Arena,f:Face,w:number,h:number,full:boolean) {
  const {quad,m}=k;
  const rect=(mat:Skin,x:number,y:number,width:number,height:number,d:number)=>
    quad(mat,f(x-width/2,y-height/2,d),f(x+width/2,y-height/2,d),f(x+width/2,y+height/2,d),f(x-width/2,y+height/2,d));
  rect(m.black,0,0,w,h,0);
  for(const sign of [-1,1]) {
    rect(m.blue,0,sign*h*.484,w,.028*h,.044);
    rect(m.ice,0,sign*h*.464,w,.007*h,.052);
    if(!full) continue;
    for(let i=0;i<12;i++){
      const height=h*(.145+.533*Math.sin(.29*i+.24)**2);
      rect(i%3?m.blue:m.rose,sign*w*(.25+.02*i),-.04*h,w*.012,height,.066);
      rect(m.ice,sign*w*(.25+.02*i),-.04*h+height/2,w*.012,.016*h,.072);
    }
  }
  const n=full?64:24;
  for(let i=0;i<n;i++) {
    const a=360*i/n,b=360*(i+.934)/n;
    const p=(v:number,r:number,d:number)=>f(h*r*Math.cos(v*DEG),h*r*Math.sin(v*DEG),d);
    const r=.313+.07*Math.sin(5*a*DEG)**2;
    quad(i<n/2?m.blue:m.rose,p(a,r,.091),p(b,r,.091),p(b,.211,.091),p(a,.211,.091));
    if(full) quad(m.white,p(a,.201,.08),p(b,.201,.08),p(b,.195,.08),p(a,.195,.08));
  }
}

function rig(k:Arena) {
  const {m,quad,beam,box}=k;
  // Roof trusses, steel grid, four-sided video cube and hanging lighting bars.
  for(let i=-4;i<=4;i++){
    const x=i*12,d=41-i*i*.59;
    box(m.graphite,x,29.89,0,.37,.46,d*2);
    box(m.shade,x,28.47,0,.184,.252,d*2);
    for(let j=-12;j<12;j++) {
      const a=j%2===0?28.53:29.9,b=j%2===0?29.9:28.53;
      quad(m.trim,[x,a,j*d/12],[x,b,(j+1)*d/12],[x,b+.109,(j+1)*d/12],[x,a+.109,j*d/12]);
    }
    if(i%2===0) {
      for(const s of [-1,1]) {
        const z=7.4*i+s*2.74;
        box(m.shade,0,29.2,z,108,.255,.257);
      }
    }
  }
  for(const x of [-22,-7,8,23]){
    box(m.trim,x,24.79,0,.16,.134,38);
    for(const d of [-18,0,18]) beam(m.graphite,[x,24.81,d],[x,30.21,d],.064);
    for(let i=-8;i<=8;i++){
      const z=i*2.11;
      box(m.graphite,x,24.49,z,.551,.532,.551);
      const mat=i%3!==0?m.white:x<0?m.ice:m.rose;
      quad(mat,[x-.205,24.2,z-.204],[x-.205,24.2,z+.204],[x+.205,24.2,z+.204],[x+.205,24.2,z-.204]);
    }
  }
  const c:Vec3=[-2.13,20.44,0];
  box(m.graphite,...c,9.22,5.62,9.22);
  box(m.blue,c[0],17.59,0,9.51,.252,9.51);
  box(m.graphite,c[0],17.411,0,9.55,.163,9.55);
  box(m.black,c[0],17.29,0,8.71,.093,8.71);
  for(const s of [-1,1]) {
    box(m.ice,c[0],17.291,s*4.534,9.09,.061,.104);
    box(m.ice,c[0]+s*4.534,17.291,0,.104,.061,8.83);
  }
  for(let n=0;n<4;n++) {
    const axis=localFace(c[0],c[2],n*Math.PI/2);
    const f:Face=(u,h,d=0)=>axis(u,c[1]+h,4.643+d);
    screen(k,f,9.186,5.258,false);
    beam(m.trim,axis(3.47,23.21,3.47),axis(3.47,30.21,3.47),.093);
  }
}

export function concert(k:Arena) {
  const {m,box,quad}=k;
  const h=level.floor+1.26;
  const f=localFace(26.51,0,Math.PI/2);
  // The stage and apron meet the catwalk edge to edge. The front stairs
  // can be used from the arena floor without stepping through a barricade.
  const side=(x:number,z:number,u:number,v:number)=>{
    quad(m.graphite,[x,level.floor,z],[x,h-.058,z],[u,h-.058,v],[u,level.floor,v]);
    quad(m.trim,[x,h-.058,z],[x,h,z],[u,h,v],[u,h-.058,v]);
  };
  for(const [a,b,r] of [[.02,4.3,5.61],[4.3,20.3,1.625],[20.3,27.3,10.98]]) {
    quad(m.tread,[a,h,-r],[a,h,r],[b,h,r],[b,h,-r]);
    for(const s of [-1,1]) {
      side(a,s*r,b,s*r);
      box(m.rose,(a+b)/2,h-.143,s*(r+.018),b-a,.07,.052);
    }
  }
  for(const s of [-1,1]) {
    side(.02,1.56*s,.02,5.61*s);
    side(4.3,1.625*s,4.3,5.61*s);
    side(20.3,1.625*s,20.3,10.98*s);
  }
  side(27.3,-10.98,27.3,10.98);
  for(let i=0;i<7;i++) {
    const x=.02-.378*(7-i),y=level.floor+i*.18;
    for(const z of [-1.56,1.56]) {
      quad(m.graphite,[x,level.floor,z],[x,y+.18,z],[x+.378,y+.18,z],[x+.378,level.floor,z]);
    }
    quad(m.shade,[x,y,-1.56],[x,y,1.56],[x,y+.18,1.56],[x,y+.18,-1.56]);
    quad(m.tread,[x,y+.18,-1.56],[x,y+.18,1.56],[x+.378,y+.18,1.56],[x+.378,y+.18,-1.56]);
  }
  box(m.black,26.93,10.77,0,.69,18.6,22.08);
  screen(k,(u,y,d=0)=>f(u,y+10.296,d),21.48,13.86,true);
  for(const s of [-1,1]) {
    for(let j=0;j<4;j++) {
      const x=21.15+j*1.53;
      box(m.black,x,9.69,s*10.18,.83,16.44,.98);
      box(j%2===0?m.blue:m.rose,x-.434,9.69,s*10.18,.052,16.01,.129);
    }
    for(let j=0;j<7;j++) {
      const angle=(j-1)*.047;
      const v=localFace(21.5+angle*angle*8.2,s*9.78,Math.PI*.5+s*.157);
      panel(k.g,v,[1.87,.574,.964],[0,18.66-j*.621,0],m.graphite);
    }
    box(m.graphite,21.45,21.191,s*9.78,.075,4.61,.075);
    for(let i=0;i<4;i++) box(m.shade,21.67,h+.344,s*(3.25+i*2.03),.835,.69,1.631);
  }
  rig(k);
}
