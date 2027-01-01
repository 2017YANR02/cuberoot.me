import { grades } from './space-shanghai-huabin-street-grade';
import {
  climbingAngle, climbingDepth, climbingFace, climbingLanding, climbingLeg, climbingSplay,
  climbingWidth, discRim, hawthornHills, hawthornKey, hawthornLevel, hawthornMat,
  hawthornTrees, landingLevel, turntable, turntableRadius,
} from './space-shanghai-huabin-street-shore-hawthorn-plan';
import { parkDatum, parkFace, parkPoint } from './space-shanghai-huabin-street-shore-park-plan';
import { shoreOrigin } from './space-shanghai-huabin-street-shore-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function blossoms(p:Plot) {
  // Flush inlays on the open rubber, outside the mounds and the disc.
  for(const [u,v,r] of [[-11.58,66.34,.675],[-8.29,65.29,.916],[-3.743,65.15,.441],
    [-.04,63.31,.743],[.267,68.238,1.052],[3.86,69.472,.715],[-5.73,71.978,.88],
    [-10.178,73.187,1.013],[-3.256,74.817,.538],[2.942,74.348,.925]]) {
    const phase=p.random()*Math.PI,petal=(i:number)=>{
      const t=i*Math.PI/25,s=r*(.518+.482*Math.abs(Math.cos(2.5*t)));
      return parkFace(u+s*Math.sin(t+phase),hawthornLevel+.006,v+s*Math.cos(t+phase));
    };
    const name=r>.8?'pink':'cream',hub=parkFace(u,hawthornLevel+.006,v);
    for(let i=0;i<50;i++)p.tri(name,hub,petal(i),petal(i+1));
    const middle=(i:number)=>parkFace(u+.159*r*Math.sin(i*Math.PI/7),hawthornLevel+.009,v+.159*r*Math.cos(i*Math.PI/7));
    for(let i=1;i<13;i++)p.tri('ochre',middle(0),middle(i),middle(i+1));
  }
}

function landing(p:Plot) {
  const outer=climbingLanding(),inner=climbingLanding(.113);
  p.slab('landing',inner,hawthornLevel-.008,landingLevel);
  for(let i=0;i<outer.length;i++){
    const j=(i+1)%outer.length;
    const rim=grades([outer[i],landingLevel],[outer[j],landingLevel],[inner[j],landingLevel],[inner[i],landingLevel]);
    for(const face of rim)p.tri('rim',...face);
  }
}

function climbing(p:Plot) {
  const w=climbingWidth/2,top=1.774;
  const f=(x:number,y:number,z:number)=>climbingFace(x,y+landingLevel,z);
  const box=(k:string,x:number,h:number,z:number,width:number,height:number,depth:number)=>
    p.box(k,...f(x,h,z),width,height,depth,climbingAngle);
  box('timber',0,top-.031,0,climbingWidth+.364,.188,.182);
  box('wood',0,top+.073,0,climbingWidth+.437,.078,.266);
  for(const sign of [-1,1]) {
    // Raking supports project beyond the boards at the feet. Cross ties
    // span the open ends of the A-frame, below the ridge.
    const leg=(h:number,d:number)=>{
      const t=1-h/top;
      return f(sign*(w+.05+t*(climbingLeg-w-.05)),h,d*(.034+t*(climbingSplay-.034)));
    };
    for(const d of [-1,1]){
      box('frame',sign*climbingLeg,.026,d*climbingSplay,.249,.052,.259);
      p.beam('timber',leg(.061,d),leg(top,d),.205,8);
      p.beam('steel',leg(.032,d),leg(.229,d),.226,8);
      p.beam('frame',leg(.219,d),leg(.264,d),.239,8);
      p.beam('frame',leg(.278,d),leg(.836,-d),.077,8);
    }
    for(const h of [.387,1.216]){
      p.beam('frame',leg(h,-1),leg(h,1),.112,8);
      for(const d of [-1,1]){
        const t=1-h/top,x=sign*(w+.05+t*(climbingLeg-w-.05)),z=d*(.034+t*(climbingSplay-.034));
        box('steel',x,h,z,.21,.095,.204);
        box('frame',x+.108*sign,h,z,.019,.05,.05);
      }
    }
    box('frame',sign*(w+.062),top-.012,0,.145,.14,.234);
    box('steel',sign*(w+.147),top-.012,0,.036,.071,.071);
  }
  for(const d of [-1,1]) {
    const point=(x:number,h:number,depth=0)=>f(d*x,h,d*(climbingDepth-h*.405+depth));
    for(const x of [-w+.071,-.615,.615,w-.071]){
      p.beam('timber',point(x,.079,-.093),point(x,top-.14,-.093),.137,8);
    }
    for(const h of [.189,.837,1.531]){
      const t=1-h/top,outer=w+.05+t*(climbingLeg-w-.05),splay=.034+t*(climbingSplay-.034);
      p.beam('frame',point(-w,h,-.129),point(w,h,-.129),.12,8);
      for(const side of [-1,1]){
        p.beam('frame',point(side*w,h,-.129),f(d*side*outer,h,d*splay),.12,8);
      }
    }
    const span=w+.03;
    for(let i=0;i<11;i++){
      const lo=.074+i*.154,hi=lo+.147,side=i%4===1?'timber':'wood';
      const a=point(-span,lo),b=point(span,lo),c=point(span,hi),e=point(-span,hi);
      const A=point(-span,lo,-.059),B=point(span,lo,-.059),C=point(span,hi,-.059),E=point(-span,hi,-.059);
      p.quad(side,a,b,c,e);p.quad(side,E,C,B,A);
      p.quad('timber',a,e,E,A);p.quad('timber',b,B,C,c);
      p.quad(side,a,A,B,b);p.quad(side,c,C,E,e);
      for(const x of [-span+.105,span-.105]){
        const h=(lo+hi)/2;
        box('frame',d*x,h,d*(climbingDepth-h*.405),.034,.034,.023);
      }
    }
    for(let i=0;i<5;i++)for(let j=0;j<6;j++) {
      const u=-1.49+j*.592+.227*(p.random()-.5),h=.273+i*.297+.134*(p.random()-.5);
      const key=['red','ochre','frame','cream'][(i*5+j*3)%4];
      const rim=(k:number,r:number,out:number)=>{
        const a=k*Math.PI/4;
        return point(u+out*.18+r*Math.cos(a),h+out*.39+r*.814*Math.sin(a),out);
      };
      const fixing=rim(0,0,.069);
      for(let k=0;k<8;k++){
        const a=rim(k,.055,.059),b=rim(k+1,.055,.059),c=rim(k+1,.012,.07),e=rim(k,.012,.07);
        p.quad(key,rim(k,.082,-.004),rim(k+1,.082,-.004),b,a);
        p.quad(key,a,b,c,e);
        p.tri('steel',fixing,e,c);
      }
    }
  }
}

function spinner(p:Plot) {
  const [x,z]=turntable,y=hawthornLevel,r=turntableRadius;
  p.slab('frame',discRim(.274),y-.058,y+.109);
  p.taper('steel',[x,y+.109,z],[x,y+.334,z],.346,.279,14);
  p.slab('frame',discRim(r-.076),y+.298,y+.399);
  p.lathe('red',x,z,[[r-.121,y+.327],[r-.031,y+.337],[r,y+.381],
    [r-.016,y+.441],[r-.061,y+.465],[r-.123,y+.442],[r-.157,y+.397]],32);
  p.slab('tread',discRim(r-.143),y+.391,y+.408);
  p.slab('steel',discRim(.189),y+.408,y+.433);
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3,u=x+.133*Math.sin(angle),v=z+.133*Math.cos(angle);
    p.slab('frame',Array.from({length:6},(_,j)=>[u+.015*Math.sin(j*Math.PI/3),v+.015*Math.cos(j*Math.PI/3)]),y+.431,y+.445);
  }
}

export const huabinLongtengHawthorn:ShanghaiSite={
  key:hawthornKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...shoreOrigin,'Hawthorn flower playground');
    p.surface('red','asphalt',0xc34542,.02,.918,.017);
    p.surface('landing','asphalt',0xa63732,.017,.925,.02);
    p.surface('rim','asphalt',0xdd6961,.018,.921,.019);
    p.surface('rise','asphalt',0xcf514b,.018,.899,.022);
    p.surface('cap','asphalt',0xda6257,.018,.895,.023);
    p.surface('pink','asphalt',0xef9d96,.012,.921,.021);
    p.surface('cream','asphalt',0xf7dbcc,.015,.913,.02);
    p.surface('wood','wood',0xad7042,.03,.719,.039);
    p.surface('timber','wood',0x905c37,.035,.764,.025);
    p.paint('ochre',0xf0b242,.027,.783,.046);
    p.paint('frame',0x384347,.325,.423,.021);
    p.paint('steel',0x9ba4a5,.62,.363,.057);
    p.paint('tread',0x48413d,.018,.826,.027);
    p.slab('red',hawthornMat,parkDatum-.031,hawthornLevel);
    for(const face of hawthornHills()){
      const [a,b,c]=face;
      const lift=.5*(Math.max(a[1],b[1],c[1])+Math.min(a[1],b[1],c[1]))-hawthornLevel;
      p.tri(lift>.336?'cap':lift>.089?'rise':'red',...face);
    }
    blossoms(p);
    landing(p);
    climbing(p);
    spinner(p);
    const {tree,plants}=streetTrees(p);
    for(const [u,v] of hawthornTrees) {
      const [x,z]=parkPoint(u,v);
      tree([x,parkDatum,z],5.982+p.random()*.867,1.937+.374*p.random(),5,'quay');
      for(let i=0;i<5;i++){
        const t=i*Math.PI*.4;
        plants.tuft(leaf.privet,x+.694*Math.sin(t),parkDatum,z+.694*Math.cos(t),1.21,.476+.377*p.random(),5,.202);
      }
    }
    // Two cut-ins leave open approaches between the loops and the mat.
    for(const [u,v,r,h] of [[-12.27,59.69,.91,.849],[-11.15,60.13,1.19,1.127],[-10.91,61.29,1.14,.816],
      [-9.07,60.23,1.03,.933],[-8.12,59.88,.889,.697],[-8.69,60.69,.711,.433],
      [.644,56.728,.85,.799],[1.76,56.305,1.095,1.279],[2.586,57.166,1.221,.979],
      [3.817,56.91,1.078,.896],[3.245,58.59,1.277,1.247],[4.221,59.015,.76,.912],
      [2.991,60.976,.88,.731],[3.444,62.27,1.328,.912],[4.498,62.784,.98,.787],
      [2.844,63.92,.871,.51],[3.441,64.886,.898,.793],[4.677,66.026,.916,.527]]){
      const [x,z]=parkPoint(u,v);
      plants.bush(x,parkDatum,z,r,h,p.random()<.24);
      for(let i=0;i<5;i++){
        const t=i*1.257;
        plants.tuft(leaf.blade,x+.8*r*Math.cos(t),parkDatum,z+.8*r*Math.sin(t),.615,.233+.22*p.random());
      }
    }
    plants.flush();
    return p.finish();
  },
};
