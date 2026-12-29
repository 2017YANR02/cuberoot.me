import type { Font } from 'three/addons/loaders/FontLoader.js';
import { wordmark, type Face } from './space-shanghai-block';
import type { MediaPortKit } from './space-shanghai-media-port-kit';

// Showrooms below the black and white enamel blades. All props are behind
// the clear front, including the top rail and the illuminated shelf noses.
export function displayBays(k:MediaPortKit,f:Face,span:number,y:number,height:number,phase:number,title?:[Font,string]){
  const {m,strip}=k;
  const n=Math.max(1,Math.round(span/1.53)),pitch=span/n,w=span/2;
  const h=y+height,transom=h-1.17;
  const recess=.52;
  strip(m.arcade,f,-w,w,y,transom,0,phase*1.49,10.299,n*1.49,5.136);
  strip(m.reveal,f,-w,w,transom-.028,h,.08);
  strip(m.sill,f,-w,w,y,y+.21,recess);
  m.sill.strut(f(-w,h-.19,.18),f(w,h-.19,.18),1.06,4,.309);
  m.sign.strut(f(-w,transom+.025,recess),f(w,transom+.025,recess),.072);
  const cap=(a:number,b:number,u:number)=>{
    m.reveal.quad(f(u,a),f(u,b),f(u,b,recess),f(u,a,recess));
    m.sill.strut(f(u,a,recess),f(u,b,recess),.073);
  };
  cap(y,transom,w);
  for(let j=0;j<n;j++){
    const u=w-pitch*j,v=u-pitch;
    strip(m.glass,f,v+.021,u-.021,y+.21,transom,recess);
    m.dark.strut(f(v,y,recess),f(v,transom,recess),.074);
    const bay=(phase+j)%7;
    if(bay===0||bay===1){
      const hinge=bay?u-.106:v+.106;
      m.copper.strut(f(hinge,y+.721,recess+.097),f(hinge,y+1.881,recess+.097),.055,6);
      for(const off of [.75,1.84])m.dark.strut(f(hinge,y+off,recess),f(hinge,y+off,recess+.103),.042);
      m.dark.strut(f(u,transom-.688,recess),f(v,transom-.688,recess),.063);
      continue;
    }
    if(j>0&&bay===2)cap(y,transom,u);
    const beam=(l:number,r:number,a:number,b:number,z:number,d:number,k:keyof typeof m)=>{
      m[k].strut(f(v+l,y+a,z),f(v+r,y+a,z),d,4,b);
    };
    if(bay===5||bay===6){
      beam(.017,pitch-.017,1.36,2.56,.084,.056,bay===6?'timber':'dark');
      for(let i=0;i<5;i++){
        const t=.38+i*.456;
        beam(.02,pitch-.02,t,.047,.252,.327,'copper');
        beam(.12,pitch-.12,t-.023,.023,.393,.024,'light');
        for(let b=0;b<3;b++) {
          const x=.14+b*(pitch-.22)/3,hh=.128+.13*(.5+.5*Math.sin(i*11+b+phase));
          beam(x,x+.134,t+.026+.5*hh,hh,.194,.148,(i+b)%3===0?'chalk':'sill');
        }
      }
    } else {
      beam(.027,pitch-.027,.37,.63,.272,.396,'timber');
      beam(.011,pitch-.011,.697,.043,.276,.41,'chalk');
      const mid=(u+v)/2;
      m.dark.strut(f(mid,transom,.259),f(mid,transom-.543,.259),.022);
      m.sign.strut(f(mid,transom-.562,.259),f(mid,transom-.687,.259),.262,8);
      if(bay===3){
        // Small triangular paper displays in a bronze, suspended frame.
        const hoop=Array.from({length:16},(_,i)=>f(mid+.48*Math.cos(i*Math.PI/8),y+1.49+.47*Math.sin(i*Math.PI/8),.258));
        m.copper.chain(hoop,.024,5,true);
        m.chalk.triangle(f(mid-.32,y+1.16,.237),f(mid+.29,y+1.32,.237),f(mid+.13,y+1.925,.237));
        m.copper.strut(f(mid,y+2.03,.251),f(mid,transom-.07,.251),.019);
      }
    }
  }
  if(title&&span>8){
    const [font,label]=title;
    const width=Math.min(span-.57,.504*label.length);
    wordmark(k.g,f,font,label,[0,transom+.456,.124],width,.503,m.sign.material,
      {weight:0,depth:.087,spacing:.146,curveSegments:3});
  }
}
