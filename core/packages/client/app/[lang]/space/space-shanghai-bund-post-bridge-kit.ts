import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { heritageFinish } from './space-bund-heritage-finish';
import { bundWalkFinish } from './space-bund-bundwalk-finish';
import { riverFinish } from './space-bund-river-finish';
import { QuayLight } from './space-bund-quay-light';
import { bearing, level, offset, origin, skew, stations } from './space-shanghai-bund-post-bridge-grade';

export type Mat = THREE.Material;
export const pair = [-1,1] as const;
export const seq = (count:number) => Array.from({length:count},(_,i)=>i);
export const evenly = (a:number,b:number,n:number) => seq(n+1).map(i=>a+(b-a)*i/n);
export const cuts = (a:number,b:number) => [a,...stations.filter(t=>t>a+.0001 && t<b-.0001),b];
export const walk = (z:number) => level(z)+.172;
export const along = (s:number,x:number) => s-x*skew;
export const axisPoint = (x:number,y:number,s:number):Vec3 => [x,y,along(s,x)];

export type Works = ReturnType<typeof bridgeWorks>;
export function bridgeWorks(lots:Lot, material:MaterialFactory, font:Font) {
  const {g,finish,group}=block('Sichuan Road Bridge',origin,lots,material);
  const light=new QuayLight();
  const m={
    pier:riverFinish(finish('waterline granite',0xaba591,.041,.825,.049),'granite'),
    shell:heritageFinish(finish('mineral paint',0xe0ded3,.031,.801,.096),'granite'),
    relief:heritageFinish(finish('cast reliefs',0xf1eee1,.043,.71,.13),'trim'),
    panels:heritageFinish(finish('illuminated coffers',0xd6d2c8,.038,.806,.146),'granite'),
    tower:heritageFinish(finish('tapered pylons',0xeae8dd,.031,.749,.097),'column'),
    soffit:riverFinish(finish('shaded concrete',0x807c70,.016,.871,.058),'granite'),
    granite:heritageFinish(finish('dressed coping',0xbcb7a9,.029,.766,.068),'granite'),
    quay:heritageFinish(finish('quay masonry',0xa7a6a0,.029,.813,.057),'ashlar'),
    paving:riverFinish(finish('quayside slabs',0xb3ab9e,.042,.791,.061),'esplanade'),
    tiles:heritageFinish(finish('pressed pavers',0x9a9790,.028,.841,.082),'paving'),
    terrazzo:bundWalkFinish(finish('south bank glazed tiles',0xc7c3b3,.084,.523,.135),'margin'),
    path:heritageFinish(finish('warm paving',0xa98f77,.027,.792,.067),'paving'),
    road:riverFinish(finish('asphalt',0x424747,.024,.916,.065),'road'),
    iron:heritageFinish(finish('painted steel',0x354043,.437,.53,.065),'bronze'),
    bronze:heritageFinish(finish('cast lettering',0x492e22,.52,.456,.185),'bronze'),
    steel:heritageFinish(finish('galvanised metal',0x9ba2a2,.58,.357,.061),'bronze'),
    gap:finish('deep joints',0x282a29,.049,.894,.026),
    gold:finish('amber lines',0xe4ae44,.029,.726,.193),
    white:finish('road paint',0xe5e1d4,.023,.761,.148),
    lamp:finish('street lenses',0xffe5ad,.092,.319,3.73),
    wash:finish('concealed uplights',0xffcf8e,.037,.415,1.73),
    orange:finish('rescue orange',0xe84a22,.046,.635,.13),
    red:finish('red signal',0xfb2d19,.09,.475,3.21),
    green:finish('green signal',0x32e1ae,.097,.379,2.817),
  };

  // A ribbon of arbitrary quads can follow both the camber and skew.
  // Emit all faces with the same finish into a single vertex buffer.
  const batches=new Map<Mat,{xyz:number[];uv:number[]}>();
  const unit:Point[]=[[0,0],[1,0],[1,1],[0,1]];
  const quad=(mat:Mat,a:Vec3,b:Vec3,c:Vec3,d:Vec3,uv:Point[]=unit) => {
    let batch=batches.get(mat);
    if (!batch) {batch={xyz:[],uv:[]};batches.set(mat,batch);}
    batch.xyz.push(...a,...b,...d,...b,...c,...d);
    batch.uv.push(...uv[0],...uv[1],...uv[3],...uv[1],...uv[2],...uv[3]);
  };
  // Stations run in positive local Z. Each section starts at its bottom
  // left and winds counterclockwise, seen from the south end of the bridge.
  const sweep=(mat:Mat,samples:number[],section:(s:number)=>Vec3[],caps=false) => {
    let a=section(samples[0]);
    if (caps) quad(mat,a[3],a[2],a[1],a[0]);
    for (let j=1; j<samples.length; ++j) {
      const b=section(samples[j]);
      for (let i=0; i<a.length; ++i) {
        const next=(i+1)%a.length;
        quad(mat,a[i],a[next],b[next],b[i]);
      }
      a=b;
    }
    if (caps) quad(mat,a[0],a[1],a[2],a[3]);
  };
  const band=(mat:Mat,samples:number[],x:number,w:number,low:(z:number)=>number,
    high:(z:number)=>number,caps=false) =>
    sweep(mat,samples,z=>[[x-w/2,low(z),z],[x+w/2,low(z),z],
      [x+w/2,high(z),z],[x-w/2,high(z),z]],caps);
  const barrel=(p:Vec3,r:number,h:number,mat:Mat,top=r,n=10)=>
    g.add(new THREE.CylinderGeometry(top,r,h,n),mat,p);
  const lens=(p:Vec3,x:number,y:number,z:number,mat:Mat)=>
    g.add(new THREE.SphereGeometry(1,12,6).scale(x,y,z),mat,p);

  function build() {
    for(const [mat,{xyz,uv}] of batches) {
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    const result=group();
    light.bake(result,m.paving,1.92);
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      const geo=mesh.geometry, {position:p,normal:n}=geo.attributes;
      // The original road bends about half a metre west at midspan. Use the
      // same piecewise alignment on every layer, including the lamp cables.
      for (let i=0;i<p.count;++i) {
        const z=p.getZ(i), slope=(offset(z+.01)-offset(z-.01))*50;
        p.setX(i,p.getX(i)+offset(z));
        const a=n.getX(i),b=n.getY(i),c=n.getZ(i)-slope*a;
        const k=1/Math.hypot(a,b,c);
        n.setXYZ(i,a*k,b*k,c*k);
      }
      geo.rotateY(bearing);
      geo.computeBoundingSphere();
    }
    return result;
  }
  return {g,m,font,quad,sweep,band,barrel,lens,light,build};
}
