import * as THREE from 'three';
import { pi, type Studio } from './space-bund-regent-interiors-kit';
import { panel } from './space-shanghai-swfc-lobby-kit';

// Original low relief on silk. The three horizon lines are cut separately,
// leaving a fine return between the folds to catch the gallery lighting.
export function landscape(k: Studio, x: number, y: number, z: number, variant: number) {
  const { m, add, place, strip, rod } = k;
  place(x,y,z,0,()=>{
    panel(k,m.linen,0,0,0,2.12,2.134,m.wenge);
    if (variant>0) {
      add(m.ochre,new THREE.CircleGeometry(.238,36),.326,.299,.023);
      for (let i=0;i<9;i++) {
        const a=-.842+i*.157;
        const high=.024+.824*Math.cos(i*.368);
        const move=.136+.117*Math.sin(i*.482);
        const tip=a+move;
        strip(i%3===0?m.walnut:m.smoke,11,(t,upper)=>[
          a+move*t*t+(upper?-.006:.006),-.871+(high+.871)*t,.026+i*.001
        ]);
        for(const s of [-1,1]) {
          strip(m.walnut,9,(t,upper)=>[
            tip-.032+t*.137*s,high-.244+t*.201+(upper?1:-1)*s*(.002+Math.sin(pi*t)*.036),.041
          ]);
        }
      }
      add(m.ochre,new THREE.PlaneGeometry(.084,.11),.721,-.699,.026);
      return;
    }
    add(m.ochre,new THREE.CircleGeometry(.158,32),variant*.398,.439,.023);
    const layers = [m.grey,m.walnut,m.smoke];
    layers.forEach((mat,j)=>{
      strip(mat,48,(u,high)=>{
        const t=variant*(2*u-1);
        const ridge=.354*Math.sin(t*2.56+j*1.52)+.082*Math.cos(t*12+j*.72)+.046*Math.sin(t*23+j*.75)
          +.021*Math.sin(t*52);
        const height=.512-j*.21+ridge*(.73-j*.11);
        return [u*1.862-.931,high ? height-.457 : -.844,.026+j*.004];
      });
    });
    for(let i=0;i<3;++i) {
      const u=variant*(-.425+.117*i), v=.516+.092*Math.cos(i);
      rod(m.smoke,[u-.046,v+.031,.028],[u,v,.028],.01,.007,false);
      rod(m.smoke,[u,v,.028],[u+.047,v+.015,.028],.009,.007,false);
    }
    add(m.ochre,new THREE.PlaneGeometry(.08,.1),.781,-.709,.038);
  });
}

// A porcelain-white spray for the desk and the host's table. The outer
// ring turns down over the calyx and the smaller petals fold inward.
export function whiteBloom(k: Studio, x: number, y: number, z: number, r: number, phase: number) {
  const { m, place, strip, ball } = k;
  place(x,y,z,phase,()=>{
    for (let i=0;i<9;i++) {
      const a=i*2.39996;
      const h=i<5 ? .51 : .89;
      const span=i<5 ? 1.017 : .636;
      strip(m.pearl,4,(t,high)=>{
        const u=(t-.5)*1.85;
        const v=high?1-.291*u*u:.173;
        const angle=a+u*.893;
        return [Math.sin(angle)*r*span*v, r*(high?h-.15*u*u+.133*Math.cos(3*a):-.304),Math.cos(angle)*r*span*v];
      });
    }
    ball(m.gold,0,r*.26,0,r*.197,r*.362,r*.184,5);
    for (const a of [0,pi*.837]) place(0,-r*.38,0,a,()=>{
      strip(m.leaf,4,(t,high)=>[r*(high?1:-1)*(.009+.325*Math.sin(pi*t)),
        r*(.471*Math.sin(t*pi)-.226*t),r*t*1.577]);
    });
  });
}
