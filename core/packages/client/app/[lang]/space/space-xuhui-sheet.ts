import * as THREE from 'three';
import type { Vec3 } from './space-state';
import type { Point } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';

// Batches curved panels and botanical cards with authored UVs and normals.
// Decks, steelwork and other sharp edges use the ordinary Members batches.
export class Sheet {
  private pos=new Float32Array(3*2048);
  private nor=new Float32Array(this.pos.length);
  private tex=new Float32Array(2*2048);
  private count=0;
  constructor(private p:Plot, private k:string) {}
  private vertex(a:Vec3,n:Vec3,uv:Point) {
    if(this.count>=this.pos.length/3){
      const grow=(a:Float32Array)=>{ const b=new Float32Array(a.length*2); b.set(a); return b; };
      this.pos=grow(this.pos); this.nor=grow(this.nor); this.tex=grow(this.tex);
    }
    const i=this.count++;
    this.pos.set(this.p.point(...a),3*i);
    this.nor.set(n,3*i);
    this.tex.set(uv,2*i);
  }
  quad(a:Vec3,b:Vec3,c:Vec3,d:Vec3,na:Vec3,nb:Vec3,nc:Vec3,nd:Vec3,
       ua:Point,ub:Point,uc:Point,ud:Point) {
    this.vertex(a,na,ua);this.vertex(b,nb,ub);this.vertex(c,nc,uc);
    this.vertex(a,na,ua);this.vertex(c,nc,uc);this.vertex(d,nd,ud);
  }
  flush() {
    if(!this.count)return;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(this.pos.slice(0,3*this.count),3));
    g.setAttribute('normal',new THREE.BufferAttribute(this.nor.slice(0,3*this.count),3));
    g.setAttribute('uv',new THREE.BufferAttribute(this.tex.slice(0,2*this.count),2));
    this.p.g.add(g,this.p.finishMaterial(this.k));
    this.count=0;
  }
}
