import { between, length, type Point, type Plan } from './space-shanghai-block';
import { apron, point, type Opera } from './space-shanghai-shanghai-grand-opera-kit';
import { soffitAt } from './space-shanghai-shanghai-grand-opera-fan';

// Three wedge-shaped fly towers, with the low Open Stage facing Jiming
// Road. Structural roof levels above external grade are from the Shanghai
// BIM Centre's project account. The taller screens and slots follow the
// post-completion views; the grilles are simplified at their actual depth.
type Turret = {
  footprint: Plan; level: number; height: number; bays: number;
  roofPitch: number; opening: [number,number];
};
const profiles: Turret[] = [
  { footprint:[[-51.8,62.3],[-16.3,77.4],[-34.8,136.4],[-95.6,108.5]],
    level:44.05, height:45.50, bays:8, roofPitch:.53, opening:[.18,.75] },
  { footprint:[[25,74.8],[55.7,55.7],[94.6,99.4],[42.1,131]],
    level:37.05, height:38.14, bays:7, roofPitch:.41, opening:[.22,.68] },
  { footprint:[[66.1,-17.5],[110.3,-28.1],[110.3,28.4],[66.1,16.7]],
    level:25.95, height:27.04, bays:7, roofPitch:.18, opening:[.15,.79] },
];

function tower({m,quad,top,face,bar}: Opera, p: Turret, index: number) {
  const base=p.footprint, level=p.level+apron, crown=p.height+apron;
  const centroid: Point=[base.reduce((n,q)=>n+q[0],0)*.25,base.reduce((n,q)=>n+q[1],0)*.25];
  const cap=base.map(q=>between(q,centroid,index===2 ? .053 : .073));
  const inside=cap.map(q=>between(q,centroid,.042));
  const deck=base.map(q=>soffitAt(q)+1.72);
  const innerFace=index===2 ? 3 : 0;
  const [openLeft,openRight]=p.opening;
  const baseOfWindow=Math.max(deck[innerFace],deck[(innerFace+1)%4])+.24;
  const ledge=baseOfWindow+(index===2 ? 3.34 : 4.21);
  for (let j=0;j<4;j++) {
    const end=(j+1)%4;
    const a=base[j],b=base[end],c=cap[j],d=cap[end];
    const za=crown-(j===2||j===3 ? p.roofPitch : 0), zb=crown-(end===2||end===3?p.roofPitch:0);
    const n=Math.ceil(length(a,b)/.615);
    const left=Math.round(openLeft*n),right=Math.round(openRight*n);
    function grid(i: number) {
      const t=i/n, foot=between(a,b,t), head=between(c,d,t), z=za+(zb-za)*t;
      const h=soffitAt(foot)+.224;
      const middle=between(foot,head,(ledge-h)/(z-h));
      return {foot,head,z,h,middle};
    }
    for(let i=0;i<n;i++) {
      const s=grid(i), t=grid(i+1);
      const window=j===innerFace && i>=left && i<right;
      const u=window?s.middle:s.foot, v=window?t.middle:t.foot;
      const hu=window?ledge:s.h, hv=window?ledge:t.h;
      // Alternating folds give the fly tower a narrow lit and shaded face
      // whichever side of the river the observer stands on.
      const fold=between(between(u,v,.33),centroid,-.00455);
      const seam=between(between(s.head,t.head,.33),centroid,-.00455);
      quad(m.fin,point(u,hu),point(s.head,s.z),point(seam,s.z*.67+t.z*.33),point(fold,hu*.67+hv*.33));
      quad(m.satin,point(fold,hu*.67+hv*.33),point(seam,s.z*.67+t.z*.33),point(t.head,t.z),point(v,hv));
      if (window) {
        const w=between(s.middle,centroid,.035), r=between(t.middle,centroid,.035);
        face(m.cut,s.foot,t.foot,s.h,baseOfWindow,t.h,baseOfWindow);
        face((i-left)%6===0 ? m.champagne : m.glow,w,r,baseOfWindow,ledge);
        top(m.soffit,u,v,r,w,ledge);
        top(m.fin,w,r,t.foot,s.foot,baseOfWindow);
        if ((i-left)%3===0) {
          const post=between(u,centroid,.033);
          bar(post,between(v,centroid,.033),ledge-.095,.18,.147,m.silver);
          bar(post,between(post,r,.093),(baseOfWindow+ledge)/2,ledge-baseOfWindow,.11,m.black);
        }
        if(i===left) face(m.satin,w,u,baseOfWindow,ledge);
        if(i===right-1) face(m.satin,v,r,baseOfWindow,ledge);
      }
    }
    quad(m.chalk,point(c,za),point(inside[j],za),point(inside[end],zb),point(d,zb));
    face(m.seam,inside[end],inside[j],level,zb,level,za);
  }
  top(m.black,inside[0],inside[3],inside[2],inside[1],level);
  // Access rails and silver equipment grilles are set below the upstand.
  const pct=Math.min(.48,crown-level-.42);
  for (let i=1;i<p.bays;i++) {
    const t=i/p.bays;
    const a=between(inside[0],inside[index===2?3:1],t);
    const b=between(inside[index===2?1:3],inside[2],t);
    bar(a,b,level+pct*.5,pct,.56,m.satin);
  }
  for (let i=1;i<23;i++) {
    const t=i/23;
    const a=between(inside[0],inside[index===2?1:3],t);
    const b=between(inside[index===2?3:1],inside[2],t);
    bar(a,b,level+.078,.155,.21,m.seam);
  }
}

export function stageTowers(k: Opera) {
  profiles.forEach((p,i)=>tower(k,p,i));
}
