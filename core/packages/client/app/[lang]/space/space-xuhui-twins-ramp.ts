import { between, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { facade } from './space-xuhui-elements';
import type { Plot } from './space-xuhui-plot';
import { cubic, mix, plaza } from './space-xuhui-survey';
import { at, normal, shifted, type Node } from './space-xuhui-twins-layout';
import { galleryLevel, parapet, rampGate } from './space-xuhui-twins-podium';

const grade=plaza+.126;

// The two banks of moving steps meet the same flat platform as the
// accessible curved ramp. No escalator steps continue through the pavement.
function escalator(p:Plot,top:Point,bottom:Point) {
  const n=normal(top,bottom);
  const foot=(s:number,w:number,y:number)=>at(shifted(between(top,bottom,s),n,w),y);
  const edge=(s:number,w:number,h:number)=>foot(s,w,mix(galleryLevel,grade,s)+h);
  const count=23;
  for(const dir of [-1,1]){
    const a=dir*.969-.662,b=dir*.969+.662;
    for(let j=0;j<count;j++) {
      const s=j/count,t=(j+1)/count,y=mix(galleryLevel,grade,s);
      p.quad('waist',foot(s,b,y),foot(s,a,y),foot(t,a,y),foot(t,b,y));
      p.quad('steel',edge(t,a,0),edge(t,b,0),foot(t,b,y),foot(t,a,y));
      p.beam('honey',foot(t,b,y+.011),foot(t,a,y+.011),.026);
    }
    for(const x of [a-.068,b+.068]){
      p.quad('rail',edge(0,x,.125),edge(0,x,1.039),edge(1,x,1.039),edge(1,x,.125));
      p.beam('waist',edge(0,x,1.067),edge(1,x,1.067),.104,6);
      p.beam('steel',edge(0,x,-.152),edge(1,x,-.152),.284,4,.63);
      p.beam('light',edge(0,x,.117),edge(1,x,.117),.048);
      for(const s of [0,1]) {
        const w=s?1:-1;
        const [x1,y,z1]=edge(s,x,1.067);
        const elbow:Vec3=[x1+w*.457,y,z1];
        p.beam('waist',[x1,y,z1],elbow,.104,6);
        p.beam('waist',elbow,[elbow[0]+w*.197,y-.209,z1],.104,6);
        p.beam('steel',[elbow[0]+w*.197,y-.209,z1],[elbow[0]+w*.197,y-1.072,z1],.088);
      }
    }
  }
}

// The sweep is visible from the south lawn. Its outside edge runs under
// the canopy without cutting through the row of branching columns.
export function gardenRamp(p:Plot,ring:Node[]) {
  const gate=rampGate(ring);
  const head:Point=[-248.638,142.361];
  const path=cubic([-307.417,182.498],[-274.214,172.154],[-251.931,156.404],head,36);
  const h=(i:number)=>mix(grade,galleryLevel,i/(path.length-1));
  const section=(i:number,w:number,extra=0)=>{
    const q=path[i],n=normal(path[i-1]??q,path[i+1]??q);
    return at(shifted(q,n,w),h(i)+extra);
  };
  const w=1.879;
  for(let i=1;i<path.length;i++){
    const a=i-1,b=i;
    p.quad('granite-pavers',section(a,w),section(a,-w),section(b,-w),section(b,w));
    p.quad('panel',section(a,-w,-.421),section(a,w,-.421),section(b,w,-.421),section(b,-w,-.421));
    for(const v of [-w,w]){
      const u=v>0?a:b,t=v>0?b:a;
      p.quad('blade',section(u,v,-.421),section(u,v,.142),section(t,v,.142),section(t,v,-.421));
      p.quad('rail',section(u,v,.142),section(u,v,1.132),section(t,v,1.132),section(t,v,.142));
      p.beam('steel',section(a,v,1.162),section(b,v,1.162),.085);
      p.beam('honey',section(a,v,.089),section(b,v,.089),.115);
      p.beam('steel',section(a,v,.073),section(a,v,1.162),.055);
    }
    if(i%6===3&&i>7){
      const [x,y,z]=section(i,0);
      p.pole('blade',x,z,grade-.181,y-.251,.448,7);
      p.beam('steel',section(i,w,-.453),section(i,-w,-.453),.228,4,.381);
    }
  }
  const lip=(w:number):Point=>{
    const [x,,z]=section(path.length-1,w);
    return [x,z];
  };
  const stop:Plan=[[-246.181,136.72],[-246.181,142.965],lip(-w),lip(w)];
  p.slab('panel',[...gate.slice().reverse(),...stop],galleryLevel-.416,galleryLevel+.009);
  parapet(p,[gate[0],stop[0],[stop[0][0],137.934]],galleryLevel);
  parapet(p,[[stop[0][0],141.526],stop[1],stop[2]],galleryLevel);
  parapet(p,[stop[3],gate[gate.length-1]],galleryLevel);
  const top:Point=[stop[0][0],139.73];
  escalator(p,top,[-237.729,139.73]);
  for(const x of [-253.371,-260.109]){
    p.pole('steel',x,139.801,grade-.271,galleryLevel-.334,.382,8);
    p.beam('blade',[x,grade+1.46,139.801],[x+1.665,galleryLevel-.326,139.801],.17);
  }
  const f=facade(p,-238.063,139.728);
  f.box('steel',.694,grade-.047,0,1.596,.141,3.701);
  for(const z of [-.941,.941])f.box('light',1.42,grade+.034,z,.039,.029,1.375);
}
