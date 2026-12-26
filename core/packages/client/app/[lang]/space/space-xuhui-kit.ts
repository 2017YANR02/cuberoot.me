import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { wordmark, type Plan, type Point } from './space-shanghai-block';
import { tree, plantMaterial } from './space-shanghai-planting';
import type { Vec3 } from './space-state';

// X and Z are metres in the same survey frame as huangpu.json. Keep buffers
// local to each parcel, including street furniture only centimetres across.
export const tau=Math.PI*2;
export function offset(x:number,z:number,a:number,u:number,v:number):Point {
  return [x+Math.cos(a)*u-Math.sin(a)*v,z+Math.sin(a)*u+Math.cos(a)*v];
}
export function ring(x:number,z:number,r:number,n=48,rz=r):Plan {
  return Array.from({length:n},(_,i)=>[x+r*Math.cos(i*tau/n),z+rz*Math.sin(i*tau/n)]);
}
export function arc(x:number,z:number,r:number,start:number,end:number,n:number):Plan {
  return Array.from({length:n+1},(_,i)=>[x+r*Math.cos(start+(end-start)*i/n),z+r*Math.sin(start+(end-start)*i/n)]);
}

export class Parcel {
  readonly g=new CityGeometry();
  private batches=new Map<string,Members>();
  private seed=233;
  constructor(private material:MaterialFactory, private font:Font,private cx:number, private cz:number, private title:string) {
    this.g.group.position.set(cx,0,cz);
    this.g.group.name=title;
    this.seed=Math.abs(Math.round(cx*29+cz*113));
  }
  random() {
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return this.seed/4294967296;
  }
  paint(key:string,color:number,metal=0,rough=.76,light=0) {
    if (this.batches.has(key)) throw Error('Duplicate finish '+key);
    const m=this.material(color,metal,rough,light);
    m.name=key;
    this.batches.set(key,new Members(this.g,m));
    return m;
  }
  protected batch(k:string) {
    const out=this.batches.get(k);
    if (!out) throw Error('Unknown West Bund finish '+k);
    return out;
  }
  palette() {
    this.paint('limestone',0xe4dece,.05,.68);
    this.paint('granite',0xb0a89c,.06,.78);
    this.paint('slate',0x62666a,.08,.78);
    this.paint('graphite',0x283138,.4,.47);
    this.paint('steel',0x909aa0,.57,.42);
    this.paint('silver',0xe6e8e6,.49,.32,.035);
    this.paint('teak',0xa66840,.04,.52);
    this.paint('brass',0xb38152,.5,.3);
    this.paint('azure',0x466478,.55,.23,.058);
    this.paint('smoke',0x253e50,.47,.27,.036);
    this.paint('light',0xffebc3,.1,.36,3.85);
    this.paint('amber',0xffbb65,.1,.37,2.6);
    this.paint('orange',0xff6700,.1,.34,1.65);
    this.paint('lawn',0x76964e,0,.94);
    this.paint('shade',0x46683e,0,.95);
    this.paint('hedge',0x487338,0,.92);
    this.paint('lime',0x91a94c,0,.89);
    this.paint('bark',0x614536,0,.91);
    plantMaterial(this.paint('leaves',0x92ad6a,0,.88,.003));
    this.paint('russet',0xbc5327,0,.84);
    this.paint('gold',0xd6a543,0,.85);
    this.paint('heather',0x9e72b9,0,.89);
    return this;
  }
  point(x:number,y:number,z:number):Vec3 { return [x-this.cx,y,z-this.cz]; }
  quad(k:string,a:Vec3,b:Vec3,c:Vec3,d:Vec3){
    this.batch(k).quad(this.point(...a),this.point(...b),this.point(...c),this.point(...d));
  }
  tri(k:string,a:Vec3,b:Vec3,c:Vec3) {
    this.batch(k).triangle(this.point(...a),this.point(...b),this.point(...c));
  }
  box(k:string,x:number,y:number,z:number,w:number,h:number,d:number,a=0) {
    const f=this.batch(k);
    const u=Math.cos(a)*w/2,v=Math.sin(a)*w/2,p=-Math.sin(a)*d/2,q=Math.cos(a)*d/2;
    const b=this.point(x-u-p,y-h/2,z-v-q),c=this.point(x+u-p,y-h/2,z+v-q);
    const e=this.point(x+u+p,y-h/2,z+v+q),g=this.point(x-u+p,y-h/2,z-v+q);
    const up=([i,j,l]:Vec3):Vec3=>[i,j+h,l];
    const B=up(b),C=up(c),E=up(e),G=up(g);
    f.quad(b,c,e,g); f.quad(B,G,E,C);
    f.quad(b,B,C,c); f.quad(c,C,E,e); f.quad(e,E,G,g); f.quad(g,G,B,b);
  }
  beam(k:string,a:Vec3,b:Vec3,width:number,sides=4,depth=width) {
    this.batch(k).strut(this.point(...a),this.point(...b),width,sides,depth);
  }
  line(k:string,path:Plan,y:number,w:number,depth=w,closed=false) {
    this.batch(k).chain(path.map(([x,z])=>this.point(x,y,z)),w,4,closed,depth);
  }
  slab(k:string,plan:Plan,bottom:number,top:number) {
    const pts=plan.map(([x,z])=>new THREE.Vector2(x-this.cx,z-this.cz));
    const b=this.batch(k);
    const p=(i:number,h:number):Vec3=>[pts[i].x,h,pts[i].y];
    for(const [i,j,l] of THREE.ShapeUtils.triangulateShape(pts,[])) {
      b.triangle(p(i,top),p(l,top),p(j,top));
      b.triangle(p(i,bottom),p(j,bottom),p(l,bottom));
    }
    const flip=THREE.ShapeUtils.isClockWise(pts);
    for(let i=0;i<pts.length;i++) {
      const j=(i+1)%pts.length;
      const a=flip?j:i,c=flip?i:j;
      b.quad(p(a,bottom),p(a,top),p(c,top),p(c,bottom));
    }
  }
  strip(k:string,path:Plan,y:number,width:number) {
    // Continuous mitered edges keep joins clear of z-fighting.
    let last:Vec3|undefined,other:Vec3|undefined;
    for(let i=0;i<path.length;i++){
      const a=path[i-1]??path[i],b=path[i+1]??path[i];
      const [x,z]=path[i],yaw=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const [x1,z1]=offset(x,z,yaw,0,width/2),[x2,z2]=offset(x,z,yaw,0,-width/2);
      const p=this.point(x1,y,z1),q=this.point(x2,y,z2);
      if(last&&other)this.batch(k).quad(other,last,p,q);
      last=p;other=q;
    }
  }
  oval(k:string,x:number,y:number,z:number,rx:number,ry:number,rz:number,segments=8) {
    const g=new THREE.SphereGeometry(1,segments,Math.max(4,segments/2));
    g.scale(rx,ry,rz);
    this.g.add(g,this.batch(k).material,this.point(x,y,z));
  }
  text(k:string,label:string,x:number,y:number,z:number,w:number,h:number,a=0,depth=.08) {
    wordmark(this.g,(u,level,out=0)=>{
      const [px,pz]=offset(x,z,a,u,out);
      return this.point(px,level,pz);
    },this.font,label,[0,y,0],w,h,this.batch(k).material,{depth,weight:0,spacing:.045});
  }
  tree(x:number,y:number,z:number,h=7,r=2.7,fall=false) {
    tree(this.g,this.point(x,y,z),h,r,this.batch('bark').material,this.batch('leaves').material);
    if(fall) {
      for(let j=0;j<8;j++){
        const d=2.4*j;
        this.oval(j%3?'russet':'gold',x+r*.65*Math.sin(d),y+h*(.62+j*.037),z+r*.65*Math.cos(d),r*.57,h*.12,r*.53,6);
      }
    }
  }
  bed(x:number,z:number,y:number,w:number,d:number,a=0,blooms=false) {
    this.box('slate',x,y+.19,z,w,.38,d,a);
    this.box('limestone',x,y+.4,z,w+.05,.08,d+.05,a);
    this.box('hedge',x,y+.58,z,w-.16,.3,d-.16,a);
    for(let i=0;i<w*d*.82;i++) {
      const [X,Z]=offset(x,z,a,(this.random()-.5)*(w-.55),(this.random()-.5)*(d-.55));
      const r=.22+.21*this.random();
      this.oval(blooms&&i%5===0?'heather':i%4?'hedge':'lime',X,y+.74,Z,r,r*.64,r,6);
    }
  }
  bench(x:number,y:number,z:number,a=0,w=2.6) {
    for(const side of [-1,1]){
      const [u,v]=offset(x,z,a,(w/2-.31)*side,0);
      this.box('graphite',u,y+.22,v,.098,.44,.52,a);
    }
    for(let j=-2;j<=2;j++) {
      const [u,v]=offset(x,z,a,0,j*.127);
      this.box('teak',u,y+.46,v,w,.078,.11,a);
    }
  }
  lamp(x:number,y:number,z:number,a=0,h=5) {
    const [u,v]=offset(x,z,a,1.1,0),[s,t]=offset(x,z,a,1.5,0);
    this.beam('graphite',[x,y,z],[x,y+h,z],.13,8);
    this.beam('graphite',[x,y+h-.16,z],[u,y+h,v],.1);
    this.box('steel',s,y+h,t,1,.13,.36,a);
    this.box('light',s,y+h-.075,t,.92,.03,.31,a);
    this.box('graphite',x,y+.27,z,.22,.54,.22,a);
  }
  finish() {
    for(const m of this.batches.values())m.flush();
    const group=this.g.finish();
    for(const child of group.children) if(child instanceof THREE.Mesh) child.name=this.title+' '+child.material.name;
    return group;
  }
}
