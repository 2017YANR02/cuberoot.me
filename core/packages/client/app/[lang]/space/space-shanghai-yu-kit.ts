import { DoubleSide, ExtrudeGeometry, ShapeUtils, Vector2, Vector3 } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { plantMaterial } from './space-shanghai-planting';
import { gardenLighting, yuFinish } from './space-shanghai-yu-lighting';
import { lantern, lattice, rail, wall } from './space-shanghai-yu-woodwork';

// Plaques are stored in reading order. The mesh draws glyphs from left to right.
export const rightToLeft = (text: string) => Array.from(text).reverse().join('');

export type V = [number, number, number];
export type P = [number, number];
export type YFrame = (x: number, y: number, z: number) => V;

// The plan uses the city's east/south axes in metres. Keep the timber joints
// near a local origin all the way through Float32 conversion and glTF export.
export function frame(x: number, z: number, yaw = 0, y = 0): YFrame {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return (u, h, v) => [x + c*u - s*v, y+h, z + s*u + c*v];
}
export function offset(f: YFrame, x: number, y: number, z: number, yaw = 0): YFrame {
  const q = frame(x,z,yaw,y);
  return (u,h,v) => f(...q(u,h,v));
}

// Lamps and painted timber share the city's continuous time-of-day uniform.
// The last component is linear emission at full night, never a daylight tint.
const finishes = {
  tile: [0x383b39, .07, .69, .038], tileEdge: [0x625f57,.08,.62,.065],
  tileLight: [0x827e72,.08,.64,.06], black: [0x211f1c,.05,.66,.03],
  shadow: [0x201914,0,1,.02], plaster: [0xe7e2d7,0,.86,.086], lime: [0xe7d0ac,0,.83,.15],
  stone: [0xb7b3a9,.02,.81,.08], granite: [0x716e68,.04,.81,.06],
  marble: [0xc9c0b0,.05,.62,.11], paving: [0x8b887f,.01,.86,.054],
  wood: [0x5f3428,.02,.62,.19], ebony: [0x3d241c,.02,.58,.14],
  red: [0x9f3428,.02,.48,.26], wine: [0x722026,.02,.56,.22],
  cedar: [0x9f6a42,0,.65,.16], gold: [0xd3a051,.49,.33,.59],
  jade: [0x325954,.08,.52,.14], blue: [0x244455,.08,.57,.13],
  glass: [0x557077,.32,.25,.1], paper: [0xf0c181,.01,.76,1.42],
  amber: [0xff9c35,.09,.42,2.6], light: [0xffc16c,.1,.35,4.65],
  lantern: [0xff3420,.02,.63,2.5], rock: [0x958c79,0,.96,.05],
  rockLight: [0xafa893,0,.94,.07], rockDark: [0x635e52,0,.98,.05],
  moss: [0x66673c,0,.96,.055], bark: [0x554335,0,.99,.043],
  leaf: [0x4c6934,0,.93,.095], pine: [0x254936,0,.94,.09],
  bamboo: [0x7e9540,0,.86,.096], grass: [0x707c44,0,.92,.053],
  flower: [0xf8e5c1,0,.81,.28], pink: [0xe6948b,0,.8,.22],
  lotus: [0x488557,0,.82,.09],
  // Shallow jade water gets small ripples and soft shoreline lift in the
  // Yu Garden finish shader.
  water: [0x2f736c,.22,.17,.16],
} as const;
export type Finish = keyof typeof finishes;
export const courtLevel = -.37;

export class YuKit {
  private g = new CityGeometry();
  private batches = new Map<string,Members>();
  private local: (p:V)=>V;
  constructor(name:string, private lots:Lot, private material:MaterialFactory, private font:Font, [x,z]:P,
    readonly roads:ShanghaiRoad[], readonly polygons:ShanghaiPolygon[]) {
    this.local = p => [p[0]-x,p[1],p[2]-z];
    this.g.group.position.set(x,courtLevel,z);
    this.g.group.name = name;
  }
  finish() {
    for (const batch of this.batches.values()) batch.flush();
    return this.g.finish();
  }
  private batch(m:Finish) {
    let batch = this.batches.get(m);
    if (!batch) {
      const [rgb,metal,rough,light] = finishes[m];
      const surface = gardenLighting(this.material(rgb,metal,rough,light),yuFinish(m));
      surface.name = 'Yu Garden ' + m;
      surface.side = DoubleSide;
      batch = new Members(this.g,surface);
      this.batches.set(m,batch);
    }
    return batch;
  }
  outline(id:number):P[] {
    const route=this.roads.find(r=>r.id===id);
    if (route) return route.points.map(([x,z])=>[x,z]);
    const ring=(this.lots.get('way/'+id) ?? this.polygons.find(p=>p.id==='way/'+id))?.points;
    if (!ring?.length) throw new Error('Missing Yu Garden footprint '+id);
    return ring.slice(0,-1).map(([x,z])=>[x,z]);
  }
  tri(m:Finish,a:V,b:V,c:V) {
    const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],i=c[0]-a[0],j=c[1]-a[1],l=c[2]-a[2];
    // The last rib of a fan can meet the first at its apex.
    if ((v*l-w*j)**2+(w*i-u*l)**2+(u*j-v*i)**2<1e-17) return;
    this.batch(m).triangle(this.local(a),this.local(b),this.local(c));
  }
  quad(m:Finish,a:V,b:V,c:V,d:V) {
    this.tri(m,a,b,c); this.tri(m,a,c,d);
  }
  tileTri(m:Finish,a:V,b:V,c:V,ua:P,ub:P,uc:P) {
    this.batch(m).triangle(this.local(a),this.local(b),this.local(c),...ua,...ub,...uc);
  }
  beam(m:Finish,a:V,b:V,width:number,sides=4,depth=width) {
    this.batch(m).strut(this.local(a),this.local(b),width,sides,depth);
  }
  line(m:Finish,points:V[],width:number,sides=4,closed=false) {
    if (points.length>1) this.batch(m).chain(points.map(this.local),width,sides,closed);
  }
  spray(m:'leaf'|'pine'|'bamboo',a:V,b:V,c:V,d:V) {
    const key='shoot '+m;
    let batch=this.batches.get(key);
    if (!batch) {
      const color={leaf:0xc1d896,pine:0x8bae85,bamboo:0xf0efa3}[m];
      const surface=plantMaterial(this.material(color,0,.9,.008));
      surface.name='Yu Garden '+key;
      batch=new Members(this.g,surface);
      this.batches.set(key,batch);
    }
    // Left section of the packed tree_small_02 atlas, stem at the bottom.
    batch.quad(this.local(a),this.local(b),this.local(c),this.local(d),.002,.995,.445,.005);
  }
  box(m:Finish,[x,y,z]:V,size:V,yaw=0) {
    this.panel(m,frame(x,z,yaw,y),[0,0,0],size);
  }
  panel(m:Finish,f:YFrame,[x,y,z]:V,[w,h,d]:V) {
    const ring = (v:number)=>[f(x-w/2,v,z-d/2),f(x+w/2,v,z-d/2),f(x+w/2,v,z+d/2),f(x-w/2,v,z+d/2)];
    const a=ring(y-h/2),b=ring(y+h/2);
    this.quad(m,a[0],a[1],a[2],a[3]); this.quad(m,b[3],b[2],b[1],b[0]);
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      this.quad(m,a[i],b[i],b[j],a[j]);
    }
  }
  slab(m:Finish,points:P[],bottom:number,height:number) {
    const ring=points.filter(([x,z],i)=>{ const a=points[(i+1)%points.length]; return x!==a[0] || z!==a[1] });
    if (ring.length<3) return;
    const p=ring.map(([x,z])=>new Vector2(x,z));
    if (ShapeUtils.isClockWise(p)) p.reverse();
    const base=p.map(({x,y:z}):V=>[x,bottom,z]), top=p.map(({x,y:z}):V=>[x,bottom+height,z]);
    for (const [a,b,c] of ShapeUtils.triangulateShape(p,[])) {
      this.tri(m,base[a],base[b],base[c]); this.tri(m,top[c],top[b],top[a]);
    }
    for (let i=0;i<p.length;i++) {
      const j=(i+1)%p.length;
      this.quad(m,base[i],top[i],top[j],base[j]);
    }
  }
  post(m:Finish,base:V,radius:number,height:number,segments=10,topRadius=radius) {
    const [x,y,z]=base;
    const p=(i:number,r:number,h:number):V=>[x+r*Math.cos(i*2*Math.PI/segments),y+h,z+r*Math.sin(i*2*Math.PI/segments)];
    for(let i=0;i<segments;i++) {
      const a=p(i,radius,0),b=p(i+1,radius,0),c=p(i+1,topRadius,height),d=p(i,topRadius,height);
      this.quad(m,a,d,c,b);
      if(i>0 && i+1<segments) {
        this.tri(m,p(0,radius,0),a,b); this.tri(m,p(0,topRadius,height),c,d);
      }
    }
  }
  ball(m:Finish,[x,y,z]:V,[rx,ry,rz]:V,segments=10,rings=6) {
    const layer = (j:number)=>Array.from({length:segments},(_,i):V=>{
      const a=i*Math.PI*2/segments, b=(j/rings-.5)*Math.PI;
      return [x+rx*Math.cos(a)*Math.cos(b),y+ry*Math.sin(b),z+rz*Math.sin(a)*Math.cos(b)];
    });
    let low=layer(0);
    for(let j=1;j<=rings;j++) {
      const high=layer(j);
      for(let i=0;i<segments;i++) {
        const n=(i+1)%segments;
        this.quad(m,low[i],high[i],high[n],low[n]);
      }
      low=high;
    }
  }
  sign(f:YFrame,text:string,[x,y,z]:V,w:number,h:number,ink:Finish='gold',panel:Finish|null='black') {
    if (panel) {
      this.panel(panel,f,[x,y,z],[w,h,.074]);
      const t=Math.min(h*.046,.03);
      for (const s of [-1,1]) {
        this.panel(ink,f,[x,y+s*(h/2-1.5*t),z+.041],[w-2*t,t,.014]);
        this.panel(ink,f,[x+s*(w/2-1.5*t),y,z+.041],[t,h-2*t,.014]);
      }
    }
    for (const ch of text) if(!this.font.data.glyphs[ch]) throw new Error('Missing Yu Garden glyph '+ch+' in '+text);
    const letters=new ExtrudeGeometry(this.font.generateShapes(text,1),{curveSegments:2,depth:.015,bevelEnabled:false});
    letters.computeBoundingBox();
    const size=letters.boundingBox!.getSize(new Vector3()), c=letters.boundingBox!.getCenter(new Vector3());
    const scale=Math.min(w*(panel?.83:.98)/size.x,h*(panel?.72:.98)/size.y);
    const v=letters.attributes.position;
    const pt=(i:number)=>f(x+scale*(v.getX(i)-c.x),y+scale*(v.getY(i)-c.y),z+(panel?.038:0)+v.getZ(i));
    for(let i=0;i<v.count;i+=3) this.tri(ink,pt(i),pt(i+1),pt(i+2));
    letters.dispose();
  }
  lantern = lantern.bind(null,this);
  rail = rail.bind(null,this);
  wall = wall.bind(null,this);
  lattice = lattice.bind(null,this);
}
