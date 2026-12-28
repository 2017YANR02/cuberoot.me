import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, onFace, panel, planPoint, type Face, type Lot, type Plan } from './space-shanghai-block';
import { at, axisX, axisD, yaw, frame } from './space-shanghai-bund-communications-hall-kit';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export type Mat=THREE.Material;
export type Museum=ReturnType<typeof museumKit>;
export const floor=.109, height=2.704, width=5.22, end=24.56, turn=17.54;
export const left=-10.67, right=9.09, pier=.94;
export const side=Math.PI/2;

export function museumKit(lots:Lot,material:MaterialFactory,font:Font) {
  const {points}=lots.get('way/178405872')!;
  const {g,outline,finish,group}=block('Bund 14 Model Workers Museum',
    [(points[5][0]+points[6][0])/2,(points[5][1]+points[6][1])/2],lots,material);
  g.group.position.y=-.44;
  const lot=outline(178405872),street=front(lot[6],lot[5]);
  // d is measured away from the river. Carry the upper hall's alignment
  // under its slab, with the bottom of the exhibits at the existing sill.
  const entry:Face=(x,y,t=0)=>street(x,y+floor,t);
  const lane=frame(entry,axisX,axisD,yaw);
  const colour=(key:string,tint:number,role:PeaceInteriorRole,m=.041,r=.54)=>
    peaceInteriorFinish(finish(key,tint,m,r,.001),role);
  const m={
    ivory:colour('polished limestone',0xf6ebe1,'marble',.071,.196),
    white:colour('painted metal',0xf9f3eb,'plaster',.039,.44),
    shadow:colour('recessed grille',0x272128,'paper',.046,.745),
    grey:colour('hanging walls',0xa4a5a8,'plaster',.037,.52),
    zinc:colour('light alloy',0xb2b9be,'brass',.52,.258),
    steel:colour('polished steel',0x35333c,'brass',.42,.165),
    glass:regentGlass(finish('acrylic covers',0xd6e5e7,.067,.115,.001)),
    maple:colour('maple cases',0xd8b284,'walnut',.063,.34),
    oak:colour('oiled oak',0x95572d,'walnut',.067,.431),
    bronze:colour('dark bronze',0x71442e,'brass',.42,.304),
    gold:colour('gilt edge',0xffc453,'brass',.465,.23),
    warm:colour('entry panels',0xd58661,'paper',.042,.483),
    red:colour('vermilion panels',0xb42319,'paper',.075,.275),
    orange:colour('tangerine panels',0xef6023,'paper',.076,.284),
    blue:colour('cobalt panels',0x124581,'paper',.071,.282),
    navy:colour('ink blue',0x123154,'paper',.046,.581),
    azure:colour('blue figures',0x478dc8,'paper',.036,.46),
    leaf:colour('bromeliad foliage',0x386038,'paper',.023,.61),
    sage:colour('green highlights',0x6da474,'paper',.023,.551),
    opal:colour('opal centres',0xfffbed,'opal',.038,.389),
    pale:colour('screen borders',0xfff4d9,'paper',.043,.365),
    ice:colour('portrait blue',0xbbdcf3,'paper',.061,.273),
    mist:colour('portrait green',0xbcdfd8,'paper',.061,.273),
    rose:colour('portrait rose',0xf7d9d7,'paper',.061,.273),
    ruby:colour('medal display',0xf52336,'paper',.061,.274),
  };
  m.leaf.side=m.sage.side=m.ruby.side=THREE.DoubleSide;

  const box=(f:Face,x:number,y:number,d:number,w:number,h:number,l:number,mat:Mat)=>
    panel(g,f,[w,h,l],[x,y+h/2,-d],mat);
  const slab=(f:Face,ring:Plan,y:number,h:number,mat:Mat)=>
    g.extrude({points:ring.map(([x,d])=>planPoint(f,x,-d))},f(0,y)[1],h,mat);
  const round=(f:Face,x:number,y:number,d:number,r:number,h:number,mat:Mat,top=r,n=12)=>
    onFace(g,f,new THREE.CylinderGeometry(top,r,h,n).translate(x,y+h/2,-d),mat);
  const flat=new Map<Mat,number[]>();
  function batch(mat:Mat) {
    let xyz=flat.get(mat);
    if(!xyz) { xyz=[]; flat.set(mat,xyz); }
    return xyz;
  }
  function tri(a:Vec3,b:Vec3,c:Vec3,mat:Mat) {
    batch(mat).push(...a,...b,...c);
  }
  function quad(a:Vec3,b:Vec3,c:Vec3,d:Vec3,mat:Mat) {
    batch(mat).push(...a,...b,...c,...a,...c,...d);
  }
  const sheet=(f:Face,x:number,y:number,d:number,w:number,h:number,mat:Mat)=>
    quad(at(f,x-w/2,y,d),at(f,x+w/2,y,d),at(f,x+w/2,y+h,d),at(f,x-w/2,y+h,d),mat);
  const tile=(f:Face,x:number,y:number,d:number,w:number,l:number,mat:Mat,down=false)=>{
    const p=at(f,x-w/2,y,d-l/2),q=at(f,x+w/2,y,d-l/2);
    const r=at(f,x+w/2,y,d+l/2),s=at(f,x-w/2,y,d+l/2);
    if(down) quad(p,s,r,q,mat); else quad(p,q,r,s,mat);
  };
  const stroke=(f:Face,x:number,y:number,u:number,v:number,d:number,t:number,mat:Mat)=>{
    const s=.5*t/Math.hypot(u-x,v-y),a=s*(v-y),b=s*(x-u);
    quad(at(f,x+a,y+b,d),at(f,u+a,v+b,d),at(f,u-a,v-b,d),at(f,x-a,y-b,d),mat);
  };
  function ring(f:Face,x:number,y:number,d:number,r:number,w:number,mat:Mat,n=16,a=0,b=2*Math.PI) {
    const pt=(i:number,t:number)=>at(f,x+t*Math.cos(a+(b-a)*i/n),y+t*Math.sin(a+(b-a)*i/n),d);
    for(let i=0;i<n;i++) {
      if(w>=r) tri(pt(i,r),pt(i+1,r),at(f,x,y,d),mat);
      else quad(pt(i,r),pt(i+1,r),pt(i+1,r-w),pt(i,r-w),mat);
    }
  }
  const done=()=>{
    for(const [mat,xyz] of flat) {
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(xyz.length/3*2),2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    flat.clear();
    const result=group();
    const [ux,,uz]=street(1,0);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const backlit=new Set<Mat>([m.ruby,m.mist,m.rose,m.ice,m.pale]);
    for(const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      const {position:p,normal:n,uv}=mesh.geometry.attributes;
      const lit=backlit.has(mesh.material);
      for(let i=0;i<p.count;i++) {
        const rx=p.getX(i),rz=p.getZ(i),y=p.getY(i)-floor;
        const u=ux*rx+uz*rz, d=uz*rx-ux*rz;
        if(mesh.material===m.glass) { uv.setXY(i,u+d,y); continue; }
        const x=(u-axisX)*c+(d-axisD)*s, z=(d-axisD)*c-(u-axisX)*s;
        const axis=Math.abs(x);
        const ribbon=z>=0 && z<19.64;
        const close=ribbon ? Math.min(width-axis,axis-pier) :
          z>=0 ? Math.min(width-axis,end-z) :
          Math.min(Math.abs(Math.abs(u)-3.84),Math.abs(left-u),Math.abs(right-u),Math.abs(turn-d));
        const edge=Math.exp(-3.9*Math.max(0,close));
        const shade=(.079+.204*edge)*Math.exp(-Math.abs(y)*2.85);
        const wash=Math.exp(-Math.abs(y-1.35)*1.09);
        const up=Math.max(0,n.getY(i));
        const open=.939+.04*up-.133*edge-shade;
        const warm=d<16 && u> -4 ? .142 : .048;
        uv.setXY(i,lit ? 1 : Math.max(.36,open),warm*(.71+.38*up)+wash*(lit?.135:.023));
      }
    }
    return result;
  };
  return {g,m,font,street,entry,lane,box,round,slab,tri,quad,sheet,tile,stroke,ring,done};
}
