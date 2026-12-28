import { between, length, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { fillet, type Cmg } from './space-shanghai-west-spire-kit';

export function fronds(k: Cmg, x: number, y: number, z: number, h: number, n = 14) {
  const { m } = k;
  for (let i=0;i<n;i++) {
    const a = 2.39996*i+x+z;
    const height = h * (.56+.44*(i+1)/n);
    const r = h * (.41-.27*i/n);
    const p = (d: number, dy: number, w = 0): Vec3 =>
      [x+d*Math.cos(a)-w*Math.sin(a),y+dy,z+d*Math.sin(a)+w*Math.cos(a)];
    const base = p(r*.153,0), stem = p(r*.391,height*.578), peak=p(r*.66,height), tip=p(r,height-r*.12);
    const mat = i % 4 === 2 ? m.bud : m.leaf;
    mat.triangle(base,p(r*.25,height*.493,r*.07),stem);
    for (const dir of [-1,1]) {
      const fold=p(.615*r,height*.893,dir*h*.053);
      mat.triangle(stem,fold,peak);
      mat.triangle(peak,fold,tip);
    }
  }
}

export function pot(k: Cmg, x: number, y: number, z: number, scale = 1) {
  const { m, drum } = k;
  drum(m.ink,x,y+scale*.036,z,.19*scale,.068*scale,10);
  drum(m.ivory,x,y+scale*.314,z,.23*scale,.52*scale,12,.194*scale);
  drum(m.rug,x,y+scale*.575,z,.214*scale,.024*scale);
  fronds(k,x,y+scale*.582,z,1.082*scale,17);
}

export function flowerPosy(k: Cmg, x: number, y: number, z: number, h: number) {
  const { m, drum } = k;
  drum(m.ivory,x,y+.091*h,z,h*.132,h*.183,8,h*.095);
  fronds(k,x,y+h*.184,z,h*.216,13);
  for (let j=0;j<9;j++) {
    const a=j*2.39996, r=.037+.084*j/9;
    const color = j%3 ? m.ivory : m.gold;
    const u=x+Math.cos(a)*r*h, v=z+Math.sin(a)*r*h, ht=y+h*(.46-.012*j);
    m.leaf.strut([x,y+.168*h,z],[u,ht,v],.008*h);
    for (let t=0;t<5;t++) {
      const b=a+t*Math.PI*.4;
      const at = (w:number,d:number,dy:number):Vec3 =>
        [u+(w*Math.cos(b)-d*Math.sin(b))*h,ht+dy*h,v+(w*Math.sin(b)+d*Math.cos(b))*h];
      color.quad(at(.004,0,0),at(.042,.028,.01),at(.061,0,.03),at(.042,-.028,.01));
    }
  }
}

export function planter(k: Cmg, x:number, y:number, z:number, w:number, d:number) {
  const {m,slab}=k;
  slab(m.stone,fillet(x,z,w,d,.338),y+.48,.483);
  slab(m.ink,fillet(x,z,w-.21,d-.21,.244),y+.5,.036);
  const count=Math.ceil(Math.max(w,d)*1.95);
  for (let i=0;i<count;i++) {
    const t=(i+.5)/count-.5, thick=.5*Math.sin(i*1.91+x);
    const u=x+(w>=d?t:thick)*(w-.7),v=z+(d>w?t:thick)*(d-.7);
    fronds(k,u,y+.496,v,.663+.284*Math.sin(i*.984+v),8);
  }
}

export function rail(k:Cmg,a:Point,b:Point,y:number) {
  const {m,box,sheet}=k;
  const steps = Math.ceil(length(a,b) / 1.78);
  const mid=between(a,b,.5), yaw=Math.atan2(b[1]-a[1],b[0]-a[0]);
  box(m.steel,mid[0],y+1.213,mid[1],length(a,b)+.016,.069,.092,yaw);
  box(m.ink,mid[0],y+.08,mid[1],length(a,b)-.013,.157,.136,yaw);
  for (let i=0;i<steps;i++) {
    const p=between(a,b,i/steps),q=between(a,b,(i+1)/steps);
    sheet(m.glass,p,q,y+.141,y+1.19);
    const [x,z] = between(p,q,.022);
    box(m.steel,x,y+.628,z,.049,1.197,.078,yaw);
  }
}
