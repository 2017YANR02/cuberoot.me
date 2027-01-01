import { Box3, ShapeGeometry, Vector3 } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, type Plan, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export type Sail=[Vec3,Vec3,Vec3];

function area(a:Point,b:Point,c:Point) {
  return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
}

function clip(shape:Plan,a:Point,b:Point,normal:number) {
  const result:Plan=[];
  for(let i=0;i<shape.length;i++) {
    const p=shape[i],q=shape[(i+1)%shape.length];
    const u=area(a,b,p)*normal,v=area(a,b,q)*normal;
    if(u>=0)result.push(p);
    if(u*v<0)result.push(between(p,q,u/(u-v)));
  }
  return result;
}

// Match the three outward-facing inscriptions in the plan view. Split
// each stroke at the fabric seams before lifting it onto the two cones.
// https://k.sina.com.cn/article_7517400647_1c0126e4705902jkqe.html
export function sailLetters(ink:Members,font:Font,panels:Sail[]) {
  const fabric=panels.map(panel=>({
    points:panel.map(([x,,z]):Point=>[x,z]),
    heights:panel.map(p=>p[1]),
    bounds:new Box3().setFromPoints(panel.map(p=>new Vector3(...p))),
  }));
  for(const [i,letter] of [...'黄浦滨江'].entries()) {
    const shape=new ShapeGeometry(font.generateShapes(letter,1),3);
    shape.computeBoundingBox();
    const center=shape.boundingBox!.getCenter(new Vector3());
    const size=shape.boundingBox!.getSize(new Vector3());
    const pos=shape.getAttribute('position'),index=shape.index!.array;
    for(const s of [-1,0,1]) {
      const signs:Plan=Array.from({length:pos.count},(_,j):Point=>{
        const u=(i-1.5)*3.423+(pos.getX(j)-center.x)*2.432/size.x;
        const v=(pos.getY(j)-center.y)/size.y;
        return s ? [-20.273+s*u,s*(21.347-1.783*v)] : [-35.728+1.994*v,u];
      });
      const range=new Box3().setFromPoints(signs.map(([x,z])=>new Vector3(x,0,z)));
      for(const {points:[a,b,c],heights:[h,k,l],bounds} of fabric) {
        if(bounds.min.x>range.max.x||bounds.max.x<range.min.x||
          bounds.min.z>range.max.z||bounds.max.z<range.min.z)continue;
        const den=area(a,b,c),normal=Math.sign(den);
        if(Math.abs(den)<1e-7)continue;
        const at=(p:Point):Vec3=>[p[0],h+.048+
          ((k-h)*area(a,p,c)+(l-h)*area(a,b,p))/den,p[1]];
        for(let j=0;j<index.length;j+=3) {
          let shape:Plan=[signs[index[j]],signs[index[j+1]],signs[index[j+2]]];
          shape=clip(shape,a,b,normal);
          shape=clip(shape,b,c,normal);
          shape=clip(shape,c,a,normal);
          for(let n=2;n<shape.length;n++) {
            const p=shape[0],q=shape[n-1],r=shape[n];
            if(area(p,q,r)<-.00001)ink.triangle(at(p),at(q),at(r));
          }
        }
      }
    }
    shape.dispose();
  }
}
