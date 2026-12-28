import type { Vec3 } from './space-state';
import type { Atrium } from './space-shanghai-super-brand-kit';
import { both, levels, stepsWell } from './space-shanghai-super-brand-plan';

// Spanish Steps at the eastern end, between levels four and five. The
// heart sits on the long centre landing; both flanking routes stay open.
export function spanishSteps(k:Atrium){
  const {m,box}=k;
  const [x,z]=stepsWell[1],rear=stepsWell[2][1],lo=levels[3],hi=levels[4];
  const rise=(hi-lo)/26,join=z+12*.42,resume=rear-14*.41;
  const t=(j:number)=>j>=12?resume+(j-12)*.41:z+j*.42;
  function tread(start:number,end:number,y:number,w:number,step=true){
    const p=(u:number,v:number,h=0):Vec3=>[u,y+h,v];
    const mat=(color:typeof m.stone,a:number,b:number,h:number)=>{
      color.quad(p(a,start,h),p(a,end,h),p(b,end,h),p(b,start,h));
    };
    mat(m.stone,-x,x,0);
    mat(m.red,-w,w,.008);
    for(const side of both){
      const edge=side*w;
      mat(m.gold,edge-.058,edge+.058,.014);
    }
    if(step){
      m.paint.quad(p(-x,start,-rise),p(-x,start),p(x,start),p(x,start,-rise));
      // A brass nose and an opal line under every second return.
      m.gold.strut(p(-x,start,.012),p(x,start,.012),.044,4,.021);
      if(Math.round((y-lo)/rise)%2===0)m.warm.strut(p(-x,start,-.069),p(x,start,-.069),.026);
    }
  }
  for(let j=0;j<26;j++){
    const end=j===11?join:t(j+1);
    tread(t(j),end,lo+(j+1)*rise,3.344+.833*Math.abs(12-j)/14);
  }
  const y=lo+12*rise;
  tread(join,resume,y,3.344,false);
  for(const s of both){
    const rail=s*(x-.094),posts:Vec3[]=[];
    for(let j=0;j<=26;j++){
      const a=lo+rise*j;
      if(j%3===0 || j===26 || j===12){
        const post=(v:number)=>{
          const p:Vec3=[rail,a+1.06,v];
          posts.push(p);
          m.gold.strut([rail,a,v],p,.058);
        };
        if(j===12)post(join);
        post(t(j));
      }
    }
    m.metal.chain(posts,.093);
    for(let j=1;j<posts.length;j++) {
      const a=posts[j-1],b=posts[j];
      const low=(p:Vec3):Vec3=>[p[0],p[1]-.883,p[2]];
      m.glass.quad(low(a),a,b,low(b));
    }
  }
  const under=(u:number,v:number,y:number):Vec3=>[u,y-.285,v];
  for(const [a,b,h,t] of [[z,join,lo,y],[join,resume,y,y],[resume,rear,y,hi]]){
    m.paint.quad(under(-x,a,h),under(x,a,h),under(x,b,t),under(-x,b,t));
    for(const s of both){
      m.paint.quad(under(x*s,a,h),under(x*s,b,t),[x*s,Math.max(t+.02,hi-.162),b],
        [x*s,Math.max(h+.02,hi-.162),a]);
    }
  }
  const edge=(a:Vec3,b:Vec3)=>{
    const rail=(p:Vec3):Vec3=>[p[0],hi+1.127,p[2]];
    m.glass.quad(a,rail(a),rail(b),b);
    m.metal.strut(rail(a),rail(b),.098);
    m.charcoal.strut(a,b,.135);
    // Each corner belongs to the return. Do not stamp the same post at
    // the origin of both the cross piece and the left-hand return.
    for(let i=a[0]===b[0]?0:1;i<6;i++) {
      const p:Vec3=[a[0]+(b[0]-a[0])*i/6,hi,a[2]+(b[2]-a[2])*i/6];
      m.gold.strut(p,rail(p),.041);
    }
  };
  edge([-x,hi,z],[x,hi,z]);
  for(const s of both)edge([s*x,hi,z],[s*x,hi,rear]);
  const c=(join+resume)/2;
  box(m.charcoal,[0,y+.113,c],[3.77,.214,1.174]);
  box(m.gold,[0,y+.244,c],[3.81,.052,1.221]);
  const outline:Vec3[]=[];
  for(let i=0;i<36;i++){
    const a=i*Math.PI/18;
    outline.push([1.547*Math.sin(a)**3,y+1.962+.096*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)),c]);
  }
  m.red.chain(outline,.293,8,true);
  m.gold.strut([0,y+.242,c],[0,y+.495,c],.173);
}
