import { DoubleSide } from 'three';
import type { Vec3 } from './space-state';
import { deck, rad, radialFront, type Promenade } from './space-shanghai-pearl-walk-kit';
import ring from './space-shanghai-ring-plan.json';

// Tie the outer shoots to the interpolated crown of the existing scalloped
// trough. The long inner flower rail has no breaks. The outer one stops at
// each portal, so its sampling interval starts over there.
function lip(t: number, inner: boolean) {
  let l=0, r=360;
  if (!inner) for (const [start,end] of ring.thresholds) {
    if (end < t) l=end;
    else if (start > t) { r=start; break; }
    else throw new Error('Pearl Walk planter crosses a threshold');
  }
  const pitch=(r-l)/Math.ceil((r-l)*2.7);
  const i=(t-l)/pitch, base=Math.floor(i), f=i-base;
  const wave=(k: number) => {
    const a=(l+pitch*k)*rad;
    return .041*Math.sin(a*153)+.023*Math.sin(a*321)+.047*Math.cos(a*82);
  };
  return wave(base)*(1-f)+wave(base+1)*f;
}

// Pink winter azaleas and the ivy that hangs over the glass side of the
// flower rail. Keep the existing broad masses and add individual shoots
// only in the close, accessible sections around the viewing points.
export function railBlooms(site: Promenade) {
  const {surface,finish,skin}=site;
  const greens=[surface('shaded-ivy'),surface('spring-ivy')];
  const rose=finish('azalea petals',0xf697a5,.023,.78,.107);
  const blush=finish('azalea tips',0xffd2cf,.031,.815,.084);
  const throat=finish('azalea throat',0xbd2657,.025,.766,.124);
  for (const m of [...greens,rose,blush,throat]) m.side=DoubleSide;

  function shoot(inner: boolean, a: number, seed: number) {
    const face=radialFront(a,inner ? 53.9 : 63.6,inner);
    const undulation=lip(a,inner), y=deck+1.079+undulation;
    const offset=-.46*undulation;
    const t=seed*2.399963;
    const levels=5+seed%5;
    const stem=(i: number,d=0): Vec3 => {
      if (i===0) return face(d,y-.021,.454+offset);
      if (i===1) return face(d+.019*Math.cos(t),y+.115,.573+offset);
      const k=i-2;
      return face(.035*Math.sin(t+k*.848)+d+.007*Math.cos(t)*k,
        y+.078-.064*k,.679+.013*Math.sin(t-k*.572));
    };

    for (let i=1;i<=levels;i++) {
      skin.quad(greens[0],stem(i-1,-.004),stem(i,-.004),stem(i,.004),stem(i-1,.004));
      if (i===1) continue;
      const root=stem(i), c=Math.cos(t+i), side=i%2 ? 1 : -1;
      const w=.065+c*.016;
      const at=(u: number,v: number,d: number): Vec3 => {
        const shift=face(side*u*w,v*w,d*w);
        const origin=face(0,0);
        return [root[0]+shift[0]-origin[0],root[1]+shift[1],root[2]+shift[2]-origin[2]];
      };
      const ridge=at(.473,-.316,.541),tip=at(1.07,-1.047+c*.29,.825);
      const shade=greens[(i+seed)%2];
      for (const s of [-1,1]) {
        const lobe=at(.44+s*.371,-.298+s*.428,.205);
        const cheek=at(.625+s*.196,-.53+s*.314,.446);
        skin.triangle(shade,root,lobe,ridge);
        skin.triangle(shade,ridge,lobe,cheek);
        skin.triangle(shade,ridge,cheek,tip);
      }
    }

    // Each trumpet opens towards the sky or towards the pedestrian side.
    // Five scalloped lobes fold around the narrower contrasting throat.
    const heads=seed%4 ? 2 : 1;
    for (let j=0;j<heads;j++) {
      const origin=stem(1+j), axis=t+j*1.61;
      const r=.047+.008*Math.cos(axis), elevation=j ? .086+.27*Math.sin(t) : .917+.267*Math.cos(t);
      const c=Math.cos(elevation), s=Math.sin(elevation);
      const cup=(k: number,rho: number,z: number): Vec3 => {
        const u=r*rho*Math.cos(axis+k*Math.PI*.4), v=r*rho*Math.sin(axis+k*Math.PI*.4);
        const p=face(u,v*c+r*z*s,r*z*c-v*s), q=face(0,0);
        return [origin[0]+p[0]-q[0],origin[1]+p[1],origin[2]+p[2]-q[2]];
      };
      for (let k=0;k<5;k++) {
        const l=cup(k,.39,.356),h=cup(k+1,.39,.356),tip=cup(k+.5,1.183,.852);
        const m=(k+seed+j)%3 ? rose : blush;
        skin.triangle(throat,origin,l,h);
        skin.triangle(m,l,cup(k,.818,.713),tip);
        skin.triangle(m,l,tip,h);
        skin.triangle(m,h,tip,cup(k+1,.818,.713));
      }
    }
  }

  let serial=0;
  for (const [inside,lo,hi,n] of [
    [1,18,29,34],[1,42,47,13],[1,112,117,13],[1,189,197,18],
    [1,225,234,25],[1,333,341,17],[0,34,38,9],[0,72,78,15],
    [0,168,171,8],[0,219,224,13],[0,240,246,13],[0,344,349,12],
  ]) {
    for (let i=0;i<n;i++) {
      const t=lo+(hi-lo)*(i+.5+.254*Math.sin(serial*1.837))/n;
      shoot(inside===1,t,serial++);
    }
  }
}
