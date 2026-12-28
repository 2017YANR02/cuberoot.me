import { axis,globeY,levels,pole,polar,sleeve,tau,type Lodge } from './space-shanghai-pearl-lodge-kit';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';

const radius=7.35, bay=tau/24;
// The old 24 by 16 globe is untouched above and below these four rows.
const heights=Array.from({length:5},(_,i)=>globeY+radius*Math.cos(Math.PI*(10-i)/16));
const radii=heights.map(h=>Math.sqrt(radius**2-(h-globeY)**2));
const west=Math.PI-axis-3*bay;
const terrace=[4.74,6.745,6.745,5.074];
export const stairWell:Plan=[[1.30,-2.58],[3.50,-2.58],[3.50,.28],[1.30,.28]];
export const atrium:Plan=[[-3.10,-3.38],[1.16,-3.38],[1.16,.28],[-3.10,.28]];

// Each clear aperture is five complete old longitude bays wide. Split a
// chord at its midpoint, leaving no cracks against either original cap.
function windows(k:Lodge) {
  const {m,rod,panel}=k;
  for(let w=0;w<3;w++){
    const start=west+(w-1)*tau/3;
    function point(i:number,y:number,shift=0):Vec3{
      let j=0;
      while(j<3 && y>heights[j+1])j++;
      const blend=(y-heights[j])/(heights[j+1]-heights[j]);
      const r=radii[j]+(radii[j+1]-radii[j])*blend;
      return polar(r*(i%2?Math.cos(bay/2):1)+shift,start+i*bay/2,y);
    }
    for(let i=0;i<=10;i++){
      for(let j=0;j<4;j++){
        const lo=heights[j],hi=heights[j+1];
        if(i<10)panel(w===0&&i<5&&j<2?m.tint:m.clear,
          point(i,lo),point(i,hi),point(i+1,hi),point(i+1,lo));
        rod(i%2?m.steel:m.dark,point(i,lo,-.022),point(i,hi,-.022),i%2?.023:.046,4);
      }
      if(i===10)continue;
      for(const [h,h1] of [[heights[0],.052],[2.599,2.88],[5.372,heights[4]]]) {
        const a=start+i*bay/2,b=a+bay/2;
        const p=polar(6.72,a,h),q=polar(6.72,b,h),s=polar(6.72,b,h1),t=polar(6.72,a,h1);
        panel(m.dark,p,q,s,t);
        panel(m.steel,point(i,h,.004),point(i,h1,.004),point(i+1,h1,.004),point(i+1,h,.004));
        panel(m.dark,p,point(i,h),point(i+1,h),q);
        panel(m.dark,t,s,point(i+1,h1),point(i,h1));
        const y=h+.025;
        rod(m.light,point(i,y,.016),point(i+1,y,.016),.017,5);
      }
      // Narrow clear fins support the flush viewing panes behind the sill.
      if(i%2===1)for(const [lo,hi] of [[.055,2.594],[2.883,5.367]]) {
        const a=start+i*bay/2;
        panel(m.clear,polar(6.765,a,lo),polar(6.765,a,hi),point(i,hi,-.026),point(i,lo,-.026));
      }
    }
  }
}

// Tangent arcs cut the three original 9 m shafts out of every floor.
// Nothing passes through a shaft, even where only a slim reveal is visible.
function outline(r:number) {
  const c=Math.acos((pole*pole+sleeve*sleeve-r*r)/(2*pole*sleeve));
  const half=Math.atan2(sleeve*Math.sin(c),pole-sleeve*Math.cos(c));
  const edge:Plan=[],cores:Plan[]=[],windows:Plan[]=[];
  for(let i=0;i<3;i++){
    const angle=tau*i/3,ca=Math.cos(angle),sa=Math.sin(angle);
    const core:Plan=[],window:Plan=[];
    for(let j=0;j<=20;j++) {
      const t=c*(j/10-1),u=pole-sleeve*Math.cos(t),v=sleeve*Math.sin(t);
      const p:[number,number]=[u*ca-v*sa,u*sa+v*ca];
      core.push(p);edge.push(p);
    }
    for(let j=0;j<=24;j++) {
      const a=angle+half+(tau/3-2*half)*j/24;
      const p:[number,number]=[r*Math.cos(a),r*Math.sin(a)];
      window.push(p);if(j!==0&&j!==24)edge.push(p);
    }
    cores.push(core);windows.push(window);
  }
  return {edge,cores,windows};
}

function floors(k:Lodge){
  const {m,loop,side,plane}=k;
  for(let i=0;i<4;i++){
    const h=levels[i],p=outline(terrace[i]);
    const holes:Plan[]=i===0?[]:i===1?[stairWell]:[stairWell,atrium];
    plane([m.onyx,m.stone,m.stone,m.ash][i],p.edge,h,holes);
    const below=h-(i===0?.045:.15);
    const soffit=i===3?outline(terrace[2]).edge:p.edge;
    plane(i===0?m.dark:m.plaster,soffit,below,holes,true);
    side(m.dark,loop(soffit,below),loop(p.edge,h));
    for(const hole of holes)side(m.steel,loop(hole,h),loop(hole,below));
    for(const core of p.cores){
      side(m.stone,loop(core,h+(i===3?2.08:2.65)),loop(core,h),true);
      // A recessed skirting protects each cylinder at floor level.
      const inset=core.map(([x,z]):[number,number]=>[x*.996,z*.996]);
      side(m.dark,loop(inset,h+.094),loop(inset,h),true);
    }
    if(i===0 || i===3)for(const arc of p.windows){
      side(m.navy,loop(arc,h+(i===3?2.08:2.65)),loop(arc,h),true);
    }
    if(i===3){
      // Step back into the original spherical cap above the starry ceiling.
      const crown=p.edge.map(([u,v]):[number,number]=>{
        const f=4.14/Math.hypot(u,v);
        return [u*f,v*f];
      });
      side(m.navy,loop(crown,h+2.97),loop(p.edge,h+2.08));
      plane(m.navy,crown,h+2.97,[],true);
    }
  }
}
export function envelope(k:Lodge) {
  windows(k);
  floors(k);
}
