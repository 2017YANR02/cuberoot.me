import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import { facade } from './space-xuhui-elements';
import { panel, segment } from './space-xuhui-dome-mall-common';
import { mix, right } from './space-xuhui-survey';
import signs from './space-shanghai-inscriptions.json';

// Keep the retained billboards and the wraparound screen, using original
// static river motifs in place of time-limited advertising campaigns.
export function posterPalette(p:Plot) {
  p.paint('estuary',0x1b6174,.114,.594,1.339);
  p.paint('tide',0x4ba8a0,.087,.528,1.247);
  p.paint('cinnabar',0xae3a39,.067,.57,1.487);
  p.paint('peach',0xf99751,.073,.493,1.934);
}

type Poster=0|1|2|3|4;
type Skin=(x:number,y:number,d:number)=>Vec3;

function sun(p:Plot,at:Skin,x:number,y:number,r:number,k:string,d:number){
  const circle=(t:number)=>at(x+r*Math.cos(t),y+r*Math.sin(t),d);
  for(let i=0;i<40;i++)p.tri(k,at(x,y,d),circle(i*Math.PI/20),circle((i+1)*Math.PI/20));
}

export function cornerScreen(p:Plot,turn:Point,yaw:number) {
  // Projecting over the round frontage. Replace the sharp joint with a
  // quadratic fillet shared by the lower soffit, LED grid and top flashing.
  const f=facade(p,...turn,yaw);
  const extent=12.534,bend=.447,low=10.767,high=18.314;
  const skin:Skin=(x,y,d)=>{
    if(x< -bend)return f.at(d,y,-x);
    if(x>bend)return f.at(-x,y,-d);
    const t=(x+bend)/(bend*2);
    return f.at(d-(bend+d)*t*t,y,(bend+d)*(1-t)**2-d);
  };
  const outline:Plan=[];
  for(const x of [-extent,-bend,-bend*.5,0,bend*.5,bend,extent]){
    const [u,,v]=skin(x,low,0);
    outline.push([u,v]);
  }
  const [u,,v]=f.at(-extent,low,extent);
  outline.push([u,v]);
  p.slab('smoked',outline,low-.179,high+.143);
  for(let j=0;j<9;j++){
    f.box('steel',-extent*.5,low-.186,extent*(j+.5)/9,extent-.064,.032,.051);
    f.box('steel',-extent*(j+.5)/9,low-.186,extent*.5,.051,.032,extent-.064);
  }
  const ribbon=(key:string,y:(t:number)=>number,h:number,d:number)=>{
    // Equal samples over both straight sides, extra vertices on the turn.
    for(const [a,b,n] of [[-extent,-bend,16],[-bend,bend,6],[bend,extent,16]]){
      p.patch(key,n,1,(s,t)=>{
        const x=mix(a,b,s);
        return skin(x,y(x)+t*h,d);
      });
    }
  };
  ribbon('estuary',()=>low,high-low,.028);
  ribbon('silver',()=>low-.163,.169,.095);
  ribbon('champagne',()=>high-.019,.142,.091);
  sun(p,skin,-7.298,15.539,2.051,'peach',.081);
  sun(p,skin,-7.299,15.536,1.676,'cinnabar',.099);
  // A few line-cut waterfront silhouettes in front of the setting sun.
  // All marks remain geometric, reusable in Blender and independent of
  // the web typography or a remote billboard image.
  const mark=(x:number,y:number,w:number,h:number,d:number,k:string)=>{
    const a=x-w*.5,b=x+w*.5;
    p.quad(k,skin(a,y,d),skin(b,y,d),skin(b,y+h,d),skin(a,y+h,d));
  };
  for(const [x,w,h] of [[-9.661,.563,1.042],[-8.928,1.174,1.516],[-7.433,.785,1.261],[-6.649,.948,.77]]){
    mark(x,13.122,w,h,.129,'estuary');
    mark(x,13.116+h,w*.882,.061,.141,'peach');
  }
  for(let i=0;i<9;i++){
    const a=-5.992+i*.429,b=a+.429;
    const u=(x:number)=>skin(x,13.519+.726*(1-((x+4.076)/1.947)**2),.134);
    p.quad('tide',skin(a,13.109,.134),skin(b,13.109,.134),u(b),u(a));
  }
  mark(-3.928,13.061,4.799,.085,.139,'light-box');
  for(let i=0;i<10;i++){
    const curve=(x:number)=>low+.19+.165*i+.23*Math.sin(x*.767+i*.21)+.368*(1+Math.cos(x*.371-i*.223));
    ribbon(i%5===4?'light-box':i%2?'tide':'peach',curve,i%2?.093:.065,.147+i*.009);
  }
  const text=(x:number,y:number,d:number,angle:number,label:string,w:number,h:number)=>{
    const [a,,b]=skin(x,y,d);
    p.text('light-box',label,a,y,b,w,h,angle+yaw,.046);
  };
  text(-2.897,16.279,.117,-right,signs.gateM,3.751,.819);
  text(6.339,15.975,.118,Math.PI,'GATE M',9.538,2.046);
  f.box('champagne',-extent+.074,(low+high)/2,-.104,.112,high-low,.127);
  f.box('champagne',.093,(low+high)/2,extent-.063,.119,high-low,.119);
}

export function poster(p:Plot,start:Point,end:Point,low:number,high:number,index:Poster){
  const f=segment(p,start,end);
  const r=f.width/2,h=high-low,y=low+h/2;
  const bg=['cinnabar','estuary','smoked','tide','light-box'][index];
  const shade=['peach','tide','peach','light-box','cinnabar'][index];
  f.box('zinc',0,y,.221,f.width+.51,h+.441,.718);
  f.box('smoked',0,y,.6,f.width+.211,h+.218,.088);
  panel(p,f,bg,-r,r,low,high,.663);
  for(const s of [-1,1]){
    f.box('steel',s*(r+.143),y,.611,.229,h+.399,.226);
    f.box('silver',0,y+s*(h+.213)*.5,.601,f.width+.207,.179,.273);
    f.box('smoked',s*r*.652,y,-.293,.116,h-.422,.934);
  }
  const count=Math.ceil(f.width/2.534);
  for(let j=0;j<count;j++){
    const x=f.width*((j+.5)/count-.5);
    f.beam('steel',[x,high+.116,.487],[x,high+.739,1.583],.059);
    f.box('smoked',x,high+.694,1.631,.376,.144,.232);
    f.box('light-box',x,high+.61,1.627,.291,.039,.186);
  }
  const point=(x:number,y:number,d:number)=>f.at((x-.5)*2*r,low+h*y,d);
  const radius=.273*Math.min(f.width,h);
  if(index===0||index===3){
    const n=index===0?17:13;
    const cx=index===0?r*.168:-r*.081;
    const cy=low+(index===0?.474:.516)*h;
    for(let j=0;j<n;j++){
      const t=j*Math.PI*2/n;
      const petal=(u:number,v:number)=>{
        const a=t+.43*u+v*4.47/n;
        const len=radius*(.162+u*(1+.073*Math.sin(t*5)));
        return f.at(cx+Math.cos(a)*len,cy+Math.sin(a)*len,.711);
      };
      p.patch(j%5===2?'light-box':j%3===1?'peach':shade,3,1,petal);
    }
    sun(p,f.at,cx,cy,radius*.111,'light-box',.722);
  }else if(index===1){
    // A pair of cut-paper sails, two overlapping hulls and the horizon.
    sun(p,f.at,.276*r,low+h*.592,radius*.701,'peach',.694);
    for(const [u,v,k,d] of [[.483,.331,1,.735],[.751,.274,.479,.779]]){
      const loc=(x:number,y:number)=>point(u+k*x,v+k*y,d);
      p.tri('light-box',loc(-.24,.052),loc(-.017,.043),loc(-.017,.519));
      p.tri('tide',loc(.009,.051),loc(.218,.106),loc(.009,.427));
      p.quad('peach',loc(-.241,-.028),loc(.16,-.028),loc(.291,.038),loc(-.294,.023));
    }
  }else if(index===2){
    for(let j=0;j<7;j++){
      const k=j%3===0?'peach':j%2===1?'cinnabar':'light-box';
      p.patch(k,21,1,(s,t)=>{
        const a=(1-s)*Math.PI;
        const d=.373-.044*j+.027*t;
        return point(.5+d*Math.cos(a),.282+d*Math.sin(a),.701);
      });
    }
  }else{
    sun(p,f.at,-r*.326,low+h*.728,radius*.627,'peach',.701);
    for(let i=0;i<5;i++){
      const a=i*.14+.128,b=a+.124;
      const k=i%2?'estuary':'tide';
      const rise=.453+.039*i;
      p.quad(k,point(a,.129,.742),point(b,.129,.742),point(b,rise+.079,.742),point(a,rise,.742));
    }
  }
  const bands=index===3?0:index===1?7:4;
  for(let i=0;i<bands;i++){
    p.patch(i%3===2&&index!==4?'light-box':shade,14,1,(u,v)=>{
      const dy=.091+i*.031+.046*Math.sin(u*6.144+i*.467+index)+.009*v;
      return point(u,dy,.831);
    });
  }
  if(index===0||index===2){
    f.label('light-box',index===0?'WEST BUND':'GATE M',0,high-h*.129,.734,
      f.width*.773,Math.min(h*.102,f.width*.121),.043);
  }
}
