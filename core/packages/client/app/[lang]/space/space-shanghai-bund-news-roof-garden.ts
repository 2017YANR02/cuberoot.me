import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { pots, soilTop } from './space-shanghai-bund-news-roof-beds';
import { foliage, tip, type Sprays } from './space-shanghai-bund-news-roof-foliage';
import { sides, steps, tau, type Material, type Roof } from './space-shanghai-bund-news-roof-kit';

const turn=2.399963229728653;
const between=(a:Vec3,b:Vec3,t:number):Vec3=>[
  a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t,
];

// A broken, irregular interior mass gives some visual depth under the
// individual leaves. Preserve the same perturbation on adjacent faces.
function crown(k:Roof,mat:Material,o:Vec3,w:number,h:number,d:number,phase:number) {
  const geo=new THREE.IcosahedronGeometry(1,1);
  const {position:pos,normal,uv}=geo.attributes;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const r=.948+.091*Math.sin(13*x+5*y+phase)*Math.cos(3*x+8*z-.9*phase);
    pos.setXYZ(i,w*r*x,h*r*y,d*r*z);
    const len=Math.hypot(x/w,y/h,z/d);
    normal.setXYZ(i,x/w/len,y/h/len,z/d/len);
    uv.setXY(i,w*x+d*z*.46,h*y-d*z*.54);
  }
  k.g.add(geo,mat,o);
}

function tuft(k:Roof,s:Sprays,o:Vec3,a:number,scale:number) {
  const {m}=k;
  for(const j of steps(21)) {
    const angle=a+j*turn;
    const t=Math.sqrt((j+.5)/21);
    const start=tip(o,angle,t*.041*scale,0);
    const height=scale*(.34-.354*t+.037*Math.sin(2.79*j+a));
    const spread=scale*(.094+.179*t+.028*Math.cos(2.95*j+.731*a));
    s.blade(j%7===0?m.pale:j%3===0?m.fresh:m.green,
      start,angle,spread,height,.011*scale,scale*(.127+.051*Math.sin(j+a)));
  }
}

function bunch(k:Roof,s:Sprays,base:Vec3,a:number,size:number,red:boolean,flower:boolean) {
  const {m}=k;
  const stem=tip(base,a,.033*size,.094*size);
  s.twig(base,stem,.0041*size,.0027*size,m.deep);
  for(let i=0;i<5;i++) {
    const t=(i+.41)/5,angle=a+turn*i-.785;
    const origin=between(base,stem,t);
    const width=(.026+.004*Math.cos(3*angle))*size;
    const length=(.109-.027*t+.018*Math.sin(4*angle))*size;
    const light=i>2 && Math.cos(3.25*a+turn*i)>.06;
    const mat=red && i>2 ? m.copper : light?m.fresh:i>=2?m.green:m.deep;
    s.leaf(mat,origin,angle,length,(.095*t-.042+.023*Math.cos(a+i))*size,width,.032*size);
  }
  if(flower) s.bloom(stem,a,.043*size);
  else s.leaf(red?m.copper:m.fresh,stem,a+.87,.052*size,.075*size,.019*size,.014*size);
}

function shrub(k:Roof,s:Sprays,f:Face,u:number,h:number,r:number,phase:number,red:boolean) {
  const {m}=k;
  // Thirty terminal sprays on an ellipsoid, with leaf clusters following
  // the two unequal side elevations of the building.
  const core=f(u,soilTop+.414*h,-.068);
  s.twig(f(u,soilTop-.014,-.065),core,.024,.016,m.bark,6);
  crown(k,m.shadow,core,.194,.372*h,.69*r,phase);
  for(const j of steps(4)){
    const t=phase+tau*j/4;
    const p=f(u+.47*r*Math.cos(t),soilTop+h*(.49+.112*Math.sin(t)),.128*Math.sin(t)-.066);
    crown(k,j===1?m.middle:m.shadow,p,.111,h*.298,.173,phase+.41*j);
  }
  for(const j of steps(30)) {
    const t=turn*j+phase,hue=(j+.567)/30,edge=Math.sqrt(1-hue*hue);
    const a=.942+.098*Math.cos(3*t+phase),x=r*Math.cos(t)*edge*a;
    const z=.231*Math.sin(t)*edge*a;
    const p=f(u+x,soilTop+h*(.308+.581*hue+.039*Math.sin(8*t)),z-.061);
    s.twig(core,p,.005,.0039);
    const angle=Math.atan2(p[2]-core[2],p[0]-core[0]);
    const bloom=!red && (j*5+Math.floor(phase*9))%7<2 && j>7;
    bunch(k,s,p,angle,.84+.179*Math.sin(3*t),red&&j>12,bloom);
  }
}
function potPlant(k:Roof,s:Sprays,base:Vec3,phase:number) {
  const {m}=k;
  // Low woody canopy on a forked stem. Even its highest spray stays
  // below the inner return roof, leaving the silhouettes of both flags.
  const fork=tip(base,phase,.048,.326);
  s.twig(base,fork,.038,.023,m.bark,8);
  for(const j of steps(4)) {
    const a=phase+turn*j;
    const top=tip(fork,a,j===3?.067:.216,j===3?.436:.23+.083*Math.cos(a));
    const joint=between(fork,top,.53);
    s.twig(fork,joint,.017,.011,m.bark,6);
    s.twig(joint,top,.013,.007,m.bark,6);
    crown(k,j===3?m.middle:m.shadow,top,.209,.15,.213,a);
    for(const i of steps(15)) {
      const t=i*turn+a;
      const y=(i+.32)/15;
      const end=tip(top,t,(.127+.117*Math.sqrt(1-y*y)),.284*y-.138);
      s.twig(top,end,.0058,.0031);
      bunch(k,s,end,t,.891+.19*Math.sin(t),false,i%4===1);
    }
  }
  for(const i of steps(4)) {
    const a=phase+tau*i/4;
    tuft(k,s,tip(base,a,.138,.003),a,.671);
  }
}

export function gardenPlants(k:Roof) {
  const leaves=foliage(k);
  for(const side of sides) {
    const f=k.planterAt(side);
    for(const [i,u] of [-2.042,-1.225,-.409,.408,1.226,2.04].entries()){
      const x=(i+.75)*turn+side;
      const h=[.686,.445,.351,.415,.477,.633][i]+.029*Math.sin(x);
      shrub(k,leaves,f,u,h,.364,x,i===1||i===4);
    }
    for(const i of steps(11)) {
      const a=turn*i+side*.517;
      const u=(i-5)*.433;
      tuft(k,leaves,f(u,soilTop-.006,.16+.036*Math.cos(a)),a,.858+.152*Math.sin(a));
    }
    for(const {x,z,scale} of pots) {
      const p:Vec3=[x*side,.458*scale,z];
      if(scale===1)potPlant(k,leaves,p,.827*side);
      else {
        tuft(k,leaves,p,side,1.128);
        for(const i of steps(5)) {
          const a=i*turn+side,b=tip(p,a,.119,0);
          const end=tip(b,a,.049,.153+.079*Math.cos(a));
          leaves.twig(b,end,.004,.003);
          bunch(k,leaves,end,a,.939,false,true);
        }
      }
    }
  }
  leaves.scatter();
}
