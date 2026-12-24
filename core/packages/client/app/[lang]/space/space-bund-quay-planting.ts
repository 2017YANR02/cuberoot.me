import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { localFace, panel, type Face, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { QuayLight } from './space-bund-quay-light';
import type { QuayPalette } from './space-bund-quay';

type Mat = THREE.Material;
type Colors = Record<'jade'|'reed'|'tip'|'rose'|'ivory'|'soil',Mat>;

const tau=2*Math.PI;
const sequence=(n:number)=>Array.from({length:n},(_,i)=>i);
function seed(k:number) {
  const val=Math.sin(129.27*k+31.041)*4673.86;
  return val-Math.floor(val);
}

// Small garden borders, not billboards. Curved blades, stems and flowers
// share six finishes for the entire quay. Coordinates stay in the site's
// frame, including the irregular cut edges along the garden path.
export function quayPlanting(g:CityGeometry, m:QuayPalette, colors:Colors, xy:(x:number,z:number)=>Point, light:QuayLight) {
  const faces=new Map<Mat,number[]>();
  const tri=(mat:Mat,a:Vec3,b:Vec3,c:Vec3)=>{
    const batch=faces.get(mat)??[];
    batch.push(...a,...b,...c);
    faces.set(mat,batch);
  };
  const {jade,reed,tip,rose,ivory,soil}=colors;
  for(const mat of [jade,reed,tip,rose,ivory])mat.side=THREE.DoubleSide;
  const frame=(p:Vec3,angle:number)=>{
    const s=Math.sin(angle),c=Math.cos(angle);
    return (out:number,h:number,offset=0):Vec3=>[p[0]+out*c-offset*s,p[1]+h,p[2]+out*s+offset*c];
  };

  function clump(p:Vec3,h:number,id:number,flower:boolean) {
    const blades=flower?12:17;
    for(let j=0;j<blades;j++) {
      const k=id*277+j;
      const a=j*2.39996+id, reach=h*(.22+seed(k+6)*.61);
      const top=h*(.62+seed(k+1)*.64);
      const f=frame(p,a), w=flower?.019+seed(k+3)*.032:.009+seed(k+2)*.015;
      const mat=seed(k+4)>.66?reed:seed(k+5)>.36?jade:tip;
      const root=f(.015,.003), l=f(reach*.28,top*.557,-w),r=f(reach*.28,top*.557,w);
      const end=f(reach,top*(1.021-.422*reach/h),.072*Math.sin(a));
      const vein=f(reach*.411,top*.744,.023);
      tri(mat,root,l,r);
      tri(mat,l,vein,r);
      tri(mat,l,end,vein);
      tri(mat,r,vein,end);
    }
    if(!flower) {
      // Fine seed heads above the grass, angled towards the water.
      for(let j=0;j<3;j++){
        const f=frame(p,id+j*2.18),t=h*(1.02+.44*seed(id+j));
        tri(jade,f(.04,.02,-.005),f(.097,t),f(.04,.02,.005));
        for(let k=0;k<6;k++) {
          const side=k%2?1:-1;
          tri(ivory,f(.068,t*(.747+.036*k)),f(.133,t*(.822+.041*k),.029*side),f(.087,t*(.826+.032*k)));
        }
      }
      return;
    }
    for(let j=0;j<4;j++) {
      const f=frame(p,id+1.528*j);
      const b=f(.057+.104*seed(id+j+1),h*(.8+seed(id+j)*.42));
      tri(jade,f(.01,0,-.013),b,f(.01,0,.013));
      const pigment=seed(id*.17+j*.013)<.59?rose:ivory;
      for(let i=0;i<5;i++) {
        const at=frame(b,id+i*tau/5),size=.041+.018*seed(id+j+i);
        const edge=at(size,.012+.011*Math.cos(i));
        tri(pigment,b,at(size*.677,.009,-.022),edge);
        tri(pigment,b,edge,at(size*.677,.009,.022));
      }
      const heart=frame(b,j*2.453);
      tri(tip,heart(-.014,.013),heart(.009,.012,.012),heart(.017,.012,-.014));
    }
  }

  function bed(f:Face,w:number,y:number,d:number,k:number,count:number,h:number,planter=false) {
    if(planter) {
      const p=f(0,y),q=f(1,y);
      const angle=Math.atan2(q[2]-p[2],q[0]-p[0]);
      for(const i of sequence(Math.ceil(w))) {
        const u=((i+.5)/Math.ceil(w)-.5)*w;
        light.shade(f(u,y),1.33,d+.369,angle);
        for (const t of [-1,1]) light.lamp(f(u,y,t*(d*.5+.036)),1.049,.128);
      }
      panel(g,f,[w-.133,.114,d-.097],[0,y-.36,0],m.dark);
      panel(g,f,[w,.367,d],[0,y-.143,0],m.basalt);
      for(const s of [-1,1]) {
        panel(g,f,[w+.013,.043,.051],[0,y+.023,s*(d*.5-.016)],m.cap);
        panel(g,f,[w-.094,.015,.018],[0,y-.255,s*(d*.5+.004)],m.led);
        panel(g,f,[.048,.045,d],[s*(w-.038)*.5,y+.016,0],m.cap);
      }
    }
    panel(g,f,[w-.079,.069,d-.076],[0,y-.023,0],soil);
    for(let i=0;i<count;i++) {
      const id=k*811+i;
      const u=(i+.5)/count*(w-.156)-w*.5+.078;
      const v=(seed(id)-.5)*(d-.189);
      const height=h*(.57+.26*Math.cos(u*2.3)+.44*seed(id+.91));
      clump(f(u,y,v),height,id,Math.sin(u*2.41+k)>.01);
      if(i%3===1) {
        g.add(new THREE.IcosahedronGeometry(.209,0).scale(1.54,.71,1.1),
          i%2?jade:reed,f(u,y+.076,-v*.61));
      }
    }
  }
  const at=(x:number,z:number,a=0)=>localFace(...xy(x,z),a);
  // Keep the 4.5 m through path, crossings and benches unobstructed.
  for(const [k,z] of [839.05,846.88,854.54,862.17,868.714].entries()) {
    const f=at(-1173.15-(z-834)*.064,z,1.635);
    bed(f,k===4?4.12:6.46,-.385,.744,k+1,k===4?21:35,.528);
  }
  for(const [k,z] of [840.131,849.44,858.09,865.431].entries()) {
    const f=at(-1164.97-(z-835)*.061,z,1.636);
    bed(f,k===3?2.55:5.88,-.385,.801,k+11,k===3?12:31,.462);
  }
  // Low flanking beds on the terrace side, never in the unobstructed
  // six metre band along the actual water's edge.
  const borders=[
    [-1149.26,879.32,8.63,.019],[-1137.35,879.29,4.482,-.018],
    [-1124.82,878.63,6.57,-.023],[-1106.331,877.333,6.788,-.009],
    [-1092.472,878.113,7.84,.024],[-1075.61,879.51,8.061,.019],
  ];
  for(const [i,[x,z,len,a]] of borders.entries()) {
    const f=at(i===0?x+3.965:x,z,a);
    bed(f,len,-.118,.625,i+23,Math.ceil(len*5.33),.552,true);
  }
  for(const [i,[x,z,a]] of [[-1175.052,871.65,.235],[-1166.74,874.72,.183],
    [-1158.725,875.922,.092],[-1160.19,835.77,0]].entries()) {
    bed(at(x,z,a),2.482,-.104,.886,i+44,16,.631,true);
  }
  for(const [mat,values] of faces) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(values,3));
    const uv=new Float32Array(values.length/3*2);
    for(let j=0;j<values.length;j+=3) {
      uv[2*j/3]=values[j];
      uv[2*j/3+1]=values[j+1]+values[j+2];
    }
    geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    geometry.computeVertexNormals();
    g.add(geometry,mat);
  }
}
