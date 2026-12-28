import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { QuayLight } from './space-bund-quay-light';
import { riverFinish } from './space-bund-river-finish';
import { between, counterclockwise, length, offsetPoint, type Point, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';
import { offset } from './space-xuhui-kit';
import { level, up } from './space-shanghai-west-grove-survey';

// Use the same atlas and finishes as the rest of the West Bund. All
// furniture and planting batches stay local until the site is placed.
export class Grove extends Plot {
  readonly light = new QuayLight();
  readonly flora = new Plants(this);

  constructor(material: MaterialFactory, font: Font) {
    super(material,font,0,0,'Longhua north bank');
    riverFinish(this.paint('esplanade',0xbfb6a7,.04,.84,.057),'esplanade');
    riverFinish(this.paint('tide stone',0x998e80,.06,.78,.054),'granite');
    exteriorFinish(this.paint('track',0x884949,.02,.9,.16),'tarmac');
    exteriorFinish(this.paint('asphalt',0x8c8984,.04,.91,.048),'tarmac');
    exteriorFinish(this.paint('plank',0x96715c,.05,.65,.096),'timber');
    this.surface('flags','pavers',0xa79e90,.041,.84,.099);
    this.surface('boardwalk','wood',0x614d44,.032,.67,.089);
    this.surface('precast','concrete',0xcec7ba,.062,.77,.113);
    this.surface('turf','turf',0x7b974b,0,.94,.012);
    this.surface('bark-ridge','bark',0x635342,.02,.87,.016);
    this.surface('water','pool',0x4b6663,.28,.21,.013);
    this.surface('cycle','asphalt',0x545457,.014,.94,.052);
    this.paint('rope',0xb69f75,0,.81,.012);
    this.paint('line',0xe5dfce,.06,.71,.149);
    this.paint('ink',0x343a3d,.43,.55,.056);
    this.paint('posts',0x535d63,.39,.51,.107);
    this.paint('steel',0xa5afb1,.6,.31,.144);
    this.paint('corten',0x8f4932,.29,.69,.107);
    this.paint('lifering',0xe95624,.061,.65,.253);
    this.paint('amber',0xffba68,.041,.38,2.84);
    this.paint('opal',0xffefce,.04,.37,3.9);
  }

  // Constrained caps keep the water exposed in both recesses. The
  // physical UVs on the paving get local lamp and contact-shade data
  // at the end of construction, once all fittings have been placed.
  cap(key:string, rim:Plan, y:number, holes:Plan[]=[]) {
    const shape=(points:Plan)=>points.map(([x,z])=>new THREE.Vector2(x,z));
    const all=rim.concat(...holes);
    for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(shape(rim),holes.map(shape))) {
      const a=all[i],b=all[k],c=all[j];
      this.batch(key).triangle(up(a,y),up(b,y),up(c,y),...a,...b,...c);
    }
  }

  surround(key:string, rim:Plan, bottom:number, top:number, inside=false) {
    const pts=counterclockwise(rim);
    if(inside) pts.reverse();
    for(let i=0;i<pts.length;i++) {
      const a=pts[i],b=pts[(i+1)%pts.length];
      this.batch(key).quad(up(a,bottom),up(a,top),up(b,top),up(b,bottom),0,bottom,length(a,b),top);
    }
  }

  ribbon(key:string,axis:Plan,y:number,width:number,shift=0,seam?:(d:number)=>Point,end?:(d:number)=>Point) {
    const at=(i:number,side:number)=>{
      const d=shift+side*width*.5;
      if(i===0 && seam) return seam(d);
      if(i===axis.length-1 && end) return end(d);
      return offsetPoint(axis,i,d);
    };
    let s=0;
    for(let i=1;i<axis.length;i++) {
      const span=length(axis[i-1],axis[i]), n=Math.ceil(span/13);
      const row=(j:number,side:number)=>up(between(at(i-1,side),at(i,side),j/n),y);
      for(let j=0;j<n;j++)
        this.batch(key).quad(row(j,-1),row(j,1),row(j+1,1),row(j+1,-1),
          s+span*j/n,shift-width*.5,s+span*(j+1)/n,shift+width*.5);
      s+=span;
    }
  }

  // Return the path to the ground level on both sides of the approach.
  ramp(key:string,width:number,a:(d:number)=>Point,b:(d:number)=>Point,y0:number,y1:number) {
    const r=width/2;
    this.quad(key,up(a(-r),y0),up(a(r),y0),up(b(r),y1),up(b(-r),y1));
    this.quad('precast',up(a(-r),-.19),up(a(-r),y0),up(b(-r),y1),up(b(-r),-.19));
    this.quad('precast',up(b(r),-.19),up(b(r),y1),up(a(r),y0),up(a(r),-.19));
  }

  // Teak slats sit on twin cantilevered channels, with a set-back concrete foot.
  seat(pt:Point,a:number,w:number,base=level) {
    const at=(x:number,d:number)=>offset(...pt,a,x,d);
    for (const side of [-1,1]) {
      const [x,z]=at(side*w*.349,0);
      this.box('precast',x,base+.18,z,.224,.37,.442,a);
      this.box('ink',x,base+.381,z,.12,.063,.687,a);
    }
    for(let j=-2;j<=2;j++) {
      const [x,z]=at(0,j*.14);
      this.box('plank',x,base+.446,z,w,.076,.129,a);
    }
    this.light.shade(up(pt,base),w*.677,.81,a,.71);
  }

  lantern(pt:Point,low=false) {
    const [x,z]=pt, h=low?2.92:4.48;
    this.pole('posts',x,z,level-.06,.543,.225,8);
    this.pole('steel',x,z,.48,h-1.015,.129,8);
    this.pole('opal',x,z,h-1.02,h-.067,.161,8);
    this.box('posts',x,h-.016,z,.17,.101,.173);
    this.light.shade(up(pt,level),.63,.64);
    this.light.lamp(up(pt,h-.51),low?5:7,.78);
  }

  override finish() {
    this.flora.flush();
    const group=super.finish();
    this.light.bake(group,this.finishMaterial('esplanade'),4.1);
    for (const child of group.children) if (child instanceof THREE.Mesh) {
      child.geometry.computeBoundingBox();
      child.geometry.computeBoundingSphere();
      if (child.material===this.finishMaterial('water')) child.castShadow=false;
    }
    return group;
  }
}
