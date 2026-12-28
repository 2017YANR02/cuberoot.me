import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { trim } from './space-shanghai-swfc-deck-kit';
import { bottomRuns, halfRun, low, high, landing, mid, start } from './space-shanghai-swfc-transfer-plan';
import { sheets } from './space-shanghai-swfc-transfer-sheets';
import type { Vec3 } from './space-state';

type Flight = { run:number; rise:number; steps:number };

// Work uphill along +X. Half-risers at the combs ease the change from flat
// landing to full steps. Each tread is a real horizontal walking surface.
function escalator(k: Studio, {run,rise,steps}: Flight) {
  const {m}=k;
  const tread=sheets(k,m.grey), riser=sheets(k,m.smoke), gap=sheets(k,m.ink);
  const band=sheets(k,m.ochre), steel=sheets(k,m.silver), pane=sheets(k,m.glass);
  const w=.497, step=run/steps;
  const h=(i:number)=>rise*Math.min(1,Math.max(0,(i-.5)/(steps-1)));
  for (let i=0;i<steps;i++) {
    const a=step*i, b=step*(i+1), top=h(i+1), base=h(i);
    tread.floor(a,b,-w,w,top);
    riser.quad([a,base,-w],[a,base,w],[a,top,w],[a,top,-w]);
    // Black cleats, nosing and yellow safety strips stay below 4 mm.
    band.floor(a+.002,a+.017,-w+.012,w-.012,top+.002);
    gap.floor(a+.019,a+.033,-w+.03,w-.03,top+.0018);
    for (const s of both) {
      const z=s*(w-.021);
      band.floor(a+.018,b-.003,z-.008,z+.008,top+.0021);
    }
    for (let j=-10;j<=10;j++) {
      const z=j*.044;
      gap.floor(a+.037,b-.003,z-.003,z+.003,top+.0018);
      gap.quad([a-.0017,base+.005,z-.003],[a-.0017,base+.005,z+.003],
        [a-.0017,top-.007,z+.003],[a-.0017,top-.007,z-.003]);
    }
  }
  for (const s of both) {
    const e=s<0 ? 0 : run, f=s<0 ? 0 : rise;
    steel.floor(e+(s<0 ? -landing : 0),e+(s>0 ? landing : 0),-halfRun,halfRun,f);
    const x=e+s*.53;
    gap.floor(x-.005,x+.005,-.66,.66,f+.0018);
    for (let i=-16;i<=16;i++) {
      const u=e+s*.213, z=i*.029;
      riser.floor(u-.206,u+.206,z-.003,z+.003,f+.0015);
    }
    const comb=e+s*.439;
    band.floor(comb-.013,comb+.013,-.5,.5,f+.0023);
    trim(k,m.smoke,e+s*landing*.5,f-.122,0,landing,.229,halfRun*2-.002);
    for(const sign of both) {
      trim(k,m.silver,e+s*.272,f+.122,sign*.617,.548,.233,.206);
      trim(k,m.ink,e+s*.552,f+.131,sign*.62,.02,.113,.126);
      trim(k,s>0?m.petal:m.jade,e+s*.568,f+.144,sign*.62,.016,.051,.067);
    }
  }
  // Form the brushed side skirt and the two depths of the glass runners.
  const angle=Math.atan2(rise,run), len=Math.hypot(rise,run);
  trim(k,m.smoke,run/2,rise/2-.266,0,len,.308,halfRun*2-.009,0,angle);
  for (const s of both) {
    const skin=(z:number,lo:number,hi:number,part:ReturnType<typeof sheets>) =>
      part.quad([0,lo,s*z],[run,rise+lo,s*z],[run,rise+hi,s*z],[0,hi,s*z],s>0);
    skin(.512,-.206,.241,steel);
    skin(.509,.169,.213,gap);
    skin(.639,.255,.897,pane);
    for(const [z,y,t,d] of [[.652,.248,.067,.231],[.751,.111,.244,.061],
      [.638,.327,.051,.061],[.638,.894,.038,.069]]) {
      trim(k,m.silver,run/2,rise/2+y,z*s,len,t,d,0,angle);
    }
    for (let j=1,count=Math.ceil(run/1.527);j<count;j++) {
      const x=j*run/count, y=j*rise/count;
      trim(k,m.silver,x,y+.587,s*.638,.011,.536,.023);
      trim(k,m.smoke,x,y+.351,s*.637,.127,.086,.055);
    }
    const line: Vec3[]=[];
    // Both rounded newels return into the housing just above the combs.
    for (let i=0;i<=10;i++) {
      const a=i*pi/10, x=-.465-.336*Math.sin(a), y=.582-.356*Math.cos(a);
      line.push([x,y,s*.639]);
      if(i>0) {
        const [p,q]=line[i-1];
        pane.quad([p,q,s*.639],[x,y,s*.639],[-.11,y,s*.639],[-.11,q,s*.639]);
      }
    }
    pane.quad([-.11,.273,s*.639],[0,.273,s*.639],[0,.9,s*.639],[-.11,.9,s*.639]);
    for (let i=0,n=Math.ceil(run/.77);i<=n;i++) line.push([run*i/n,rise*i/n+.938,s*.639]);
    pane.quad([run,rise+.273,s*.639],[run+.11,rise+.273,s*.639],
      [run+.11,rise+.9,s*.639],[run,rise+.9,s*.639]);
    for (let i=0;i<=10;i++) {
      const a=i*pi/10, x=run+.465+.336*Math.sin(a), y=rise+.582+.356*Math.cos(a);
      line.push([x,y,s*.639]);
      if (i>0) {
        const [p,q]=line[line.length-2];
        pane.quad([p,q,s*.639],[x,y,s*.639],[run+.11,y,s*.639],[run+.11,q,s*.639]);
      }
    }
    k.tube(m.piano,line,.044,Math.ceil(len/.289)+27);
    // The straight visible part of the belt has a wider flattened crown.
    trim(k,m.piano,run/2,rise/2+.956,s*.639,len,.038,.094,0,angle);
    for (const end of [0,1]) {
      const y=rise*end, x=run*end+(end ? .28 : -.28);
      const axle=new THREE.CylinderGeometry(.042,.042,.077,8).rotateX(pi/2);
      k.add(m.silver,axle,x,y+.579,s*.639);
    }
  }
  for (const batch of [tread,riser,gap,band,steel,pane]) batch.flush();
}

export function flights(k: Studio) {
  for (const {u,z} of bottomRuns)
    k.place(u,0,z,-pi/2,()=>escalator(k,low));
  for (const s of both)
    k.place(start,mid,s*.802,pi,()=>escalator(k,high));
}
