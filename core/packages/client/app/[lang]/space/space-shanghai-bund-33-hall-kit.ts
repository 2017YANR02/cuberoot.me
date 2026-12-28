import * as THREE from 'three';
import { type Point, type block } from './space-shanghai-block';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { studio, both, pi } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

export { both, pi };
export type Mat=THREE.Material;
export const soffit=4.39;
export const topCeiling=4.56;

// Only the large faces need a light-bake grid. Cabinet rails, ventilation
// grilles and architectural profiles use a single span per straight member.
export function atelier(site:ReturnType<typeof block>) {
  const k=studio(site);
  const {m,add,place}=k;
  m.ochre=regentFinish(site.finish('Old gold damask',0xc19254,0,.74,.3),'velvet');
  m.lacquer=regentFinish(site.finish('Cordoba leather',0x834931,.05,.48,.31),'lacquer');
  m.shale=regentFinish(site.finish('Noir mantel',0x393231,.07,.23,.24),'calacatta');
  m.rug=regentFinish(site.finish('Woven border',0x845d4d,0,.91,.29),'rings');
  m.aqua=regentFinish(site.finish('Deep blue satin',0x2c4251,.03,.65,.29),'velvet');
  m.maple=regentFinish(site.finish('Honey maple',0xbd865a,.02,.38,.31),'walnut');
  m.walnut=regentFinish(site.finish('Polished teak',0x67402a,.04,.34,.31),'walnut');
  m.wenge=regentFinish(site.finish('Ebonised rails',0x392723,.04,.35,.25),'walnut');
  m.silk=regentFinish(site.finish('Oyster moire',0xf2dfbd,0,.69,.34),'linen');
  m.grey=regentFinish(site.finish('Lake Geneva',0x87a0a2,.04,.51,.34),'linen');
  function bar(mat:Mat,x:number,y:number,z:number,w:number,h:number,d:number) {
    add(mat,new THREE.BoxGeometry(w,h,d),x,y,z);
  }
  function plane(mat:Mat,x:number,y:number,z:number,w:number,h:number,nx=1,ny=1) {
    add(mat,new THREE.PlaneGeometry(w,h,nx,ny),x,y,z);
  }
  function matting(mat:Mat,x:number,y:number,z:number,w:number,d:number,spacing=1.15) {
    const surface=new THREE.PlaneGeometry(w,d,Math.ceil(w/spacing),Math.ceil(d/spacing));
    add(mat,surface.rotateX(-pi/2),x,y,z);
  }
  function thread(mat:Mat,a:Vec3,b:Vec3,d:number) {
    k.rod(mat,a,b,d,d,false);
  }
  function mark(mat:Mat,x:number,y:number,z:number,w:number,h:number,d:number) {
    add(mat,new THREE.OctahedronGeometry(1).scale(w,h,d),x,y,z);
  }
  function trim(mat:Mat,x:number,y:number,z:number,w:number,h:number,b:number,d:number) {
    for(const sign of both) {
      bar(mat,x,y+sign*(h-b)/2,z,w,b,d);
      bar(mat,x+sign*(w-b)/2,y,z,b,h-1.98*b,d*.94);
    }
  }
  function carpet(x:number,z:number,w:number,d:number,mat:Mat=m.rug) {
    bar(mat,x,.005,z,w,.016,d);
    matting(mat,x,.014,z,w-.054,d-.054,.55);
    for(const [a,b,c] of [[.09,.022,m.silk],[.18,.084,m.wenge],[.25,.026,m.ochre]] as const)
      for (const s of both) {
        matting(c,x,.015,z+s*(d/2-a),w-2*a+b,b);
        matting(c,x+s*(w/2-a),.015,z,b,d-2*a-b);
      }
    for(const s of both) for(const t of both) {
      const side=x+s*(w/2-.43),end=z+t*(d/2-.43);
      place(side,0,end,pi/4,()=>{
        matting(m.ochre,0,.016,0,.197,.197);
        matting(m.wenge,0,.017,0,.135,.135);
        matting(m.silk,0,.018,0,.082,.082);
      });
    }
  }
  function crown(x:number,z:number,w:number,d:number,y:number) {
    for(const [off,drop,b,mat] of [[.15,.079,.139,m.plaster],[.235,.039,.038,m.gold],[.335,.035,.052,m.linen]] as const)
      for(const s of both) {
        bar(mat,x,y-drop/2,z+s*(d/2-off),w-2*off+b,drop,b);
        bar(mat,x+s*(w/2-off),y-drop/2,z,b,drop*.99,d-2*off-b+.004);
      }
  }
  // A round-ended table top made of a circular centre with shortened
  // quadrants. The fillet is large enough to read from standing height.
  function oblong(mat:Mat,x:number,y:number,z:number,w:number,d:number,h:number,r:number) {
    const ring:Point[]=[];
    for(let i=0;i<4;i++)for(let j=0;j<=3;j++) {
      const a=(i+j/3)*pi/2;
      ring.push([x+(i===0||i===3?1:-1)*(w*.5-r)+r*Math.cos(a),
        z+(i<2?1:-1)*(d*.5-r)+r*Math.sin(a)]);
    }
    k.slab(mat,ring,y-h/2,h);
  }
  return {...k,bar,plane,matting,mark,thread,trim,carpet,crown,oblong};
}
export type Atelier=ReturnType<typeof atelier>;
