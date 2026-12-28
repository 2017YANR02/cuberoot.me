import * as THREE from 'three';
import { studio, type Studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { block, Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;
export type Room = ReturnType<typeof interior>;

export function interior(site:ReturnType<typeof block>) {
  const k=studio(site), {m,add}=k;
  const finish=(name:string,role:Parameters<typeof regentFinish>[1],colour:number,
    light=.34,rough=.68,metal=0)=>regentFinish(site.finish(name,colour,metal,rough,light),role);
  m.plaster=finish('Blush plaster','solid',0xe6c8cb,.39);
  m.washed=finish('Opal pink','lacquer',0xf1ddd8,.38,.37);
  m.bronze=finish('Anodised bronze','metal',0x795458,.265,.31,.57);
  m.gold=finish('Cane gold','metal',0xd1ab6c,.39,.26,.68);
  m.silver=finish('Shower chrome','metal',0xd2d5d9,.392,.146,.78);
  m.mirror=finish('Mirror tiles','mirror',0xb7c4d2,.28,.115,.81);
  m.frost=finish('Smoky mirror','mirror',0x87909e,.225,.176,.745);
  m.aqua=finish('Table lacquer','lacquer',0x336662,.362,.19,.14);
  m.grey=finish('Ash linen','linen',0xa8a1a8,.326,.86);
  m.linen=finish('Dove linen','linen',0xd7cfce,.395,.83);
  m.petal=finish('Rose ceramic','lacquer',0xbc718f,.38,.29,.082);
  m.ochre=finish('Pearlescent tile','lacquer',0xd78da8,.37,.24,.09);
  m.river=finish('Cornflower wool','rug',0x7e91ad,.36,.91);
  m.pearl=finish('Cloud yarn','cloth',0xaebcd3,.39,.925);
  m.silk=finish('Steel blue throw','velvet',0x667b9b,.351,.89);
  m.walnut=finish('Smoked veneer','walnut',0x604345,.32,.42);
  m.shell=finish('Bathroom stone','calacatta',0xebdde0,.38,.258);
  m.glow=finish('Opal cover','shade',0xffe9d2,.812,.45);
  m.wick=finish('LED reflector','wick',0xffe4c4,1.17,.37);

  const trim=(colour:Mat,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0,roll=0)=>{
    const geo=new THREE.BoxGeometry(w,h,d);
    if(tilt)geo.rotateX(tilt);
    if(roll)geo.rotateZ(roll);
    add(colour,geo,x,y,z);
  };
  // Sample a draped cloth or an upholstery profile in its own frame.
  // Closed sections share one seam and a continuous normal around the edge.
  function net(colour:Mat,rows:number,n:number,at:(u:number,v:number)=>Vec3,flip=false,loop=false) {
    const pos:number[]=[],uv:number[]=[],index:number[]=[],stride=n+(loop?0:1);
    for(let i=0;i<=rows;i++)for(let j=0;j<stride;j++) {
      pos.push(...at(i/rows,j/n));
      uv.push(i/rows,j/n);
      if(i===rows||j===n)continue;
      const a=i*stride+j,b=a+stride,c=i*stride+(j+1)%stride,d=c+stride;
      if(flip)index.push(a,c,b,b,c,d);
      else index.push(a,b,c,c,b,d);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    add(colour,geometry);
  }
  // Sections are height, half-width, half-depth, and optional drift in z.
  function skin(colour:Mat,sections:[number,number,number,number?][],exponent=.6,n=28) {
    const curve=(t:number)=>Math.abs(t)<1e-7?0:Math.sign(t)*Math.abs(t)**exponent;
    net(colour,sections.length-1,n,(u,v)=>{
      const [y,w,d,z=0]=sections[Math.round(u*(sections.length-1))];
      const a=2*Math.PI*v;
      return [w*curve(Math.cos(a)),y,z+d*curve(Math.sin(a))];
    },false,true);
  }
  function face(colour:Mat,outline:Plan,z:number,depth=0) {
    const shape=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)));
    const geo=depth?new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false}):new THREE.ShapeGeometry(shape);
    add(colour,geo,0,0,z-depth/2);
  }
  const coin=(mat:Mat,x:number,y:number,z:number,r:number,d:number,n=18)=>
    add(mat,new THREE.CylinderGeometry(r,r,d,n).rotateX(Math.PI/2),x,y,z);
  return {...k,trim,net,skin,face,coin};
}

export function cove(k:Studio,x:number,z:number,wide=false) {
  const {m,disc}=k, r=wide?.069:.047;
  disc(m.silver,x,2.643,z,r,.014,r,1,20);
  disc(m.piano,x,2.635,z,r*.828,.013,r*.828,.934,18);
  disc(m.wick,x,2.626,z,r*.632,.009,r*.632,1,16);
}
