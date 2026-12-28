import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { QuayLight } from './space-bund-quay-light';
import { riverFinish } from './space-bund-river-finish';
import { between, counterclockwise, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';
import { offset } from './space-xuhui-kit';
import { heading } from './space-xuhui-survey';
import { grade, up } from './space-shanghai-west-grove-tower-plan';

export class Maritime extends Plot {
  readonly glow=new QuayLight();
  readonly plants=new Plants(this);
  constructor(material:MaterialFactory,font:Font,title:string) {
    super(material,font,0,0,title);
    riverFinish(this.paint('plaza',0xbcb5ac,.042,.86,.076),'esplanade');
    this.surface('granite','pavers',0xc9c6bd,.058,.77,.08);
    this.surface('concrete','concrete',0xa49d96,.048,.85,.066);
    this.surface('timber','wood',0x63534e,.059,.71,.103);
    this.surface('lawn','turf',0x77964f,.008,.94,.015);
    this.surface('bark-ridge','bark',0x574638,.021,.88,.012);
    this.paint('ink',0x343a3e,.28,.61,.047);
    this.paint('silver',0xb2babe,.63,.348,.146);
    this.paint('enamel',0xe6e4dd,.282,.46,.149);
    this.paint('plank',0xa08061,.022,.687,.083);
    this.paint('rope',0xb89364,.051,.827,.011);
    this.paint('opal',0xffefd2,.081,.4,3.63);
    this.paint('amber',0xffb060,.041,.41,2.81);
    this.paint('blush',0xc74572,.002,.793,.077).side=THREE.DoubleSide;
    this.paint('petal',0xf7a4bf,.005,.746,.064).side=THREE.DoubleSide;
  }

  // Meter-scale UVs are unwrapped around the cylindrical shell.
  skin(k:string,a:[number,number,number],b:[number,number,number],
       c:[number,number,number],d:[number,number,number]) {
    const [u,v,r]=a,[s,t]=c;
    const pos=([q,h,m]:typeof a):[number,number,number]=>[m*Math.sin(q),h,m*Math.cos(q)];
    this.batch(k).triangle(pos(a),pos(b),pos(c),r*u,v,r*s,v,r*s,t);
    this.batch(k).triangle(pos(a),pos(c),pos(d),r*u,v,r*s,t,r*u,t);
  }

  top(key:string,outer:Plan,h:number,holes:Plan[]=[]) {
    const path=(ring:Plan)=>ring.map(([x,z])=>new THREE.Vector2(x,z));
    const points=outer.concat(...holes);
    for (const [i,j,k] of THREE.ShapeUtils.triangulateShape(path(outer),holes.map(path))) {
      const a=points[i],b=points[k],c=points[j];
      this.batch(key).triangle(up(a,h),up(b,h),up(c,h),...a,...b,...c);
    }
  }
  edge(k:string,rim:Plan,y0:number,y1:number,inside=false) {
    const loop=counterclockwise(rim);
    if(inside) loop.reverse();
    for(let j=0;j<loop.length;j++) {
      const a=loop[j],b=loop[(j+1)%loop.length];
      this.quad(k,up(a,y0),up(a,y1),up(b,y1),up(b,y0));
    }
  }

  walk(path:Plan,begin:(d:number)=>Point,end:(d:number)=>Point,y0=grade,y1=y0) {
    const band=(key:string,offset:number,w:number,h:number)=>{
      const row=(i:number,d:number)=>i===0?begin(d):i===path.length-1?end(d):offsetPoint(path,i,d);
      for(let i=1;i<path.length;i++) {
        const n=Math.ceil(length(path[i-1],path[i])/12);
        const v=(j:number,sign:number)=>{
          const d=offset+w*.5*sign;
          const rise=y0-grade+(y1-y0)*(i-1+j/n)/(path.length-1);
          return up(between(row(i-1,d),row(i,d),j/n),h+rise);
        };
        for(let j=0;j<n;j++) this.quad(key,v(j,-1),v(j,1),v(j+1,1),v(j+1,-1));
      }
    };
    band('granite',0,5.82,.226);
    for(const side of [-1,1])band('concrete',side*.86,.182,.234);
  }

  // Light granite kerb, stainless posts with rail and four intermediate tubes.
  fence(a:Point,b:Point,inset=.31,base=grade,protection=true) {
    const l=length(a,b),n=Math.ceil(l/2.15),t=heading(a,b);
    const at=(s:number,v=0)=>offset(...a,t,s,inset+v);
    if(inset>=.22) this.stick('concrete',at(0),at(l),base+.041,.168,.453);
    for(let j=0;j<n;j++) {
      const s=(j+.083)*l/n;
      this.beam('ink',up(at(s),base+.03),up(at(s),base+1.105),.063);
      if(j%8===5)this.beam('silver',up(at(s),base+.03),up(at(s,-.095),base+.46),.083);
    }
    const parts=Math.ceil(l/11.4);
    for(let j=0;j<parts;j++) {
      const u=j*l/parts,v=(j+1)*l/parts;
      for(const h of (protection?[.272,.465,.658,.851,1.091]:[.49,1.091])) {
        this.beam(h>1?'silver':'ink',up(at(u),base+h),up(at(v),base+h),h>1 ? .074 : .025);
      }
      this.beam('amber',up(at(u+.047,-.031),base+1.039),up(at(v-.047,-.031),base+1.039),.019);
      this.glow.lamp(up(at((u+v)*.5,1.2),base+1),3.84,.297);
    }
  }
  seat(pt:Point,t:number,w=2.16,h=grade) {
    for(const sign of [-1,1]) {
      const [x,z]=offset(...pt,t,sign*w*.343,0);
      this.box('concrete',x,h+.182,z,.236,.369,.515,t);
      this.box('ink',x,h+.369,z,.242,.052,.641,t);
    }
    for(let j=-2;j<=2;j++) {
      const [x,z]=offset(...pt,t,0,j*.133);
      this.box('plank',x,h+.433,z,w,.081,.123,t);
    }
    this.glow.shade(up(pt,h),w*.72,.92,t,.786);
  }
  bollard(x:number,z:number,h=grade) {
    this.pole('ink',x,z,h-.054,h+.143,.249,8);
    this.pole('silver',x,z,h+.119,h+1.014,.146,8);
    this.pole('opal',x,z,h+1.014,h+1.159,.156,8);
    this.box('ink',x,h+1.168,z,.179,.049,.179);
    this.glow.lamp([x,h+1.08,z],3.249,.63);
  }
  override finish() {
    this.plants.flush();
    const group=super.finish();
    this.glow.bake(group,this.finishMaterial('plaza'),3.4);
    for(const mesh of group.children) if(mesh instanceof THREE.Mesh) {
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
      if(['xuhui-curtain-v1','xuhui-pool-v1'].includes(mesh.material.userData.spaceShaderKey))mesh.castShadow=false;
    }
    return group;
  }
}
