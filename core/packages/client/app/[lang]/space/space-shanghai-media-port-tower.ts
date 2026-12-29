import {between, counterclockwise, front, scaled, sides, type Plan, type Point} from './space-shanghai-block';
import {makeMediaPort, pavement, type MediaPortKit} from './space-shanghai-media-port-kit';
import type {ShanghaiSite} from './space-shanghai-lujiazui';
import {displayBays} from './space-shanghai-media-port-retail';
import type {Font} from 'three/addons/loaders/FontLoader.js';

// L1, the programme production centre. Two mapped wings, thirteen levels,
// one recessed central core. The east return terminates the visual axis
// from M1. The end elevations have projecting frames instead of the tightly
// spaced full-height sunshades on the two long sides.
const west=865171644,east=865171645;
const shoulder=8.34,roof=65.22,top=70;
const pitch=(roof-shoulder)/12;

function shell(k:MediaPortKit,plan:Plan,hand:number,font:Font) {
  const {m,strip,slab,drum}=k;
  sides(plan,(a,b,i,w)=>{
    const f=front(a,b),r=w/2,inner=i===(hand?3:1);
    const end=i===0||i===2,n=end?20:30;
    const phase=hand*103+i*31;
    if(i===2)displayBays(k,f,w,pavement,shoulder-pavement,phase,[font,'L1']);
    else {
      strip(m.arcade,f,-r,r,pavement,shoulder,0,phase*1.49,10.299,n*1.49,5.136);
      strip(m.base,f,-r,r,pavement,pavement+.28,.014);
      strip(m.reveal,f,-r,r,shoulder-1.19,shoulder,.04);
      strip(m.light,f,-r,r,shoulder-1.21,shoulder-1.14,.102);
      strip(m.sill,f,-r,r,4.94,5.05,.029);
      for(let j=0;j<n;j++){
        const u=r-j*w/n;
        m.sill.strut(f(u,pavement,.048),f(u,shoulder,.048),.089);
        if(j%5===2&&!inner){
          const [x,,z]=f(u,0,.98);
          drum(m.hull,[x,z],pavement,shoulder-.28,.307,10);
          drum(m.dark,[x,z],pavement,pavement+.3,.33,10);
        }
      }
    }
    strip(m.office,f,-r,r,shoulder,roof,0,phase,0,n,4.32*12);
    strip(m.vent,f,-r,r,roof,top-.25,0,0,0,w,top-roof);
    strip(m.sill,f,-r,r,top-.25,top,.036);
    m.reveal.strut(f(-r,shoulder-.23,.53),f(r,shoulder-.23,.53),1.62,4,.46);
    for(let j=0;j<12;j++){
      const y=shoulder+j*pitch;
      strip(m.reveal,f,-r,r,y,y+.69,.018);
      strip(m.sill,f,-r,r,y+.025,y+.11,.064);
    }
    for(let j=0;j<=n;j++){
      const u=r-w*j/n;
      strip(m.dark,f,u-.046,u+.046,shoulder,top-.3,.075);
      if(inner)continue;
      if(end&&j%2!==0)continue;
      const d=end?.67:.46+.19*Math.cos(j*Math.PI*.4);
      const t=end?.14:.087;
      // Project each blade in its own face frame so the thin return is
      // always aligned with the corner, even at the angled service wing.
      const h=top-.18;
      m.hull.quad(f(u-t,shoulder,d),f(u+t,shoulder,d),f(u+t,h,d),f(u-t,h,d));
      for(const side of [-1,1]){
        const p=u+side*t,l=side>0?shoulder:h,v=side>0?h:shoulder;
        m.sill.quad(f(p,l,.03),f(p,v,.03),f(p,v,d),f(p,l,d));
      }
      m.hull.quad(f(u-t,h,d),f(u+t,h,d),f(u+t,h,.02),f(u-t,h,.02));
      if(j===0||j===n)m.cold.strut(f(u,shoulder+.08,d+.04),f(u,h,d+.04),.058);
    }
    if(end){
      for(let j=1;j<=12;j++){
        const y=shoulder+j*pitch+.09;
        for(let b=0;b<n/2;b++) {
          const u=r-b*2*w/n-.14,v=u-2*w/n+.28;
          // Centre stiles set back between the projecting two-bay loops.
          const d=.53+.091*((b+j)%2);
          m.hull.strut(f(u,y,d),f(v,y,d),.162,4,.23);
          strip(m.sill,f,v,u,y-.38,y-.13,d-.17);
        }
      }
    }
    if(!inner){
      m.rib.strut(f(-r,top-.15,.37),f(r,top-.15,.37),.75,4,.28);
      m.cold.strut(f(-r,top-.32,.73),f(r,top-.32,.73),.067);
    }
  });
  const c=between(plan[0],plan[2],.5);
  slab(m.base,plan,.01,pavement);
  slab(m.reveal,plan,roof-.18,roof);
  const parapet=scaled(plan,.986,c);
  sides(parapet,(a,b)=>{
    const p:Point=between(c,a,1/.986);
    const q:Point=between(c,b,1/.986);
    m.vent.quad([a[0],roof,a[1]],[b[0],roof,b[1]],[b[0],top-.04,b[1]],[a[0],top-.04,a[1]]);
    m.sill.quad([p[0],top,p[1]],[a[0],top,a[1]],[b[0],top,b[1]],[q[0],top,q[1]]);
  });
  const plant=scaled(plan,.68,c);
  slab(m.vent,plant,roof,roof+3.52);
  slab(m.base,scaled(plant,1.016,c),roof+3.52,roof+3.72);
  for(let j=0;j<4;j++)for(let i=0;i<2;i++){
    const at=between(between(plant[0],plant[3],.16+.215*j),between(plant[1],plant[2],.16+.215*j),.21+.58*i);
    drum(m.sill,at,roof+3.72,roof+4.11,1.65,12);
    drum(m.dark,at,roof+4.1,roof+4.144,1.427,12);
    drum(m.vent,at,roof+4.144,roof+4.25,.412,8);
  }
}

export const mediaProduction:ShanghaiSite={
  key:'westBundMediaProduction',ways:[west,east],
  build(lots,material,font) {
    const k=makeMediaPort('L1 production',lots,material);
    const {m,strip,slab,outline}=k;
    const a=counterclockwise(outline(west)),b=counterclockwise(outline(east));
    if(a.length!==4||b.length!==4)throw Error('Review L1 wings on Yunxiu Road');
    shell(k,a,0,font);
    shell(k,b,1,font);
    const shaft=[between(a[1],a[2],.16),between(b[0],b[3],.16),between(b[0],b[3],.82),between(a[1],a[2],.82)];
    sides(shaft,(p,q,i,w)=>{
      if(i%2)return;
      const f=front(p,q),r=w/2;
      strip(m.office,f,-r,r,shoulder,roof-.12,0,12,0,14,51.84);
      strip(m.vent,f,-r,r,roof-.12,roof+.94);
      for(let j=1;j<14;j++) {
        const u=r-w*j/14;
        m.dark.strut(f(u,shoulder,.062),f(u,roof+.94,.062),.145);
      }
      m.light.strut(f(-r,shoulder-.144,.16),f(r,shoulder-.144,.16),.079);
    });
    slab(m.base,shaft,shoulder-.29,shoulder);
    slab(m.sill,shaft,roof+.87,roof+1.08);
    slab(m.granite,[[ -223,-4],[-129,-18.6],[-121,37],[-214,52]],-.024,pavement-.015);
    return k.complete();
  }
};
