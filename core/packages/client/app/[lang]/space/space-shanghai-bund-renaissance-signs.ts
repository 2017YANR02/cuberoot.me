import * as THREE from 'three';
import { onFace, type Face, type Plan } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { high, south, west, type Hotel } from './space-shanghai-bund-renaissance-kit';

// Centred forms for bronze castings and for the smaller printed wayfinding.
function mount(k:Hotel, f:Face, a:Members, path:THREE.Shape[], at:Vec3, w:number, h:number, depth:number) {
  const geo = depth ? new THREE.ExtrudeGeometry(path,{depth,bevelEnabled:false,curveSegments:3})
    : new THREE.ShapeGeometry(path,2);
  geo.computeBoundingBox();
  const box=geo.boundingBox!, centre=box.getCenter(new THREE.Vector3());
  const size=box.getSize(new THREE.Vector3());
  geo.translate(-centre.x,-centre.y,0).scale(w/size.x,h/size.y,1).translate(...at);
  // Cull collinear contour samples at engraving scale, before the
  // shared face transform or the GLB weld can turn them into slivers.
  const p=geo.getAttribute('position'), index=geo.index;
  const keep:number[]=[], v=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3();
  for (let i=0;i<(index?.count??p.count);i+=3) {
    const j=index?index.getX(i):i, l=index?index.getX(i+1):i+1, t=index?index.getX(i+2):i+2;
    v.fromBufferAttribute(p,j); b.fromBufferAttribute(p,l); c.fromBufferAttribute(p,t);
    if (b.sub(v).cross(c.sub(v)).lengthSq()>1e-14) keep.push(j,l,t);
  }
  geo.setIndex(keep);
  onFace(k.g,f,geo,a.material);
}
export function print(k:Hotel,f:Face,a:Members,text:string,at:Vec3,w:number,h:number) {
  mount(k,f,a,k.font.generateShapes(text,1),at,w,h,0);
}

// Draw the flared leg and curved serifs of the silhouette visible over
// Henan Road. The counter is an opening even on the lobby sculpture.
export function monogram(k:Hotel, f:Face, a:Members, at:Vec3, height:number, depth:number, stained=false) {
  const r=new THREE.Shape();
  r.moveTo(.015,.982);
  r.bezierCurveTo(.29,.994,.634,1.013,.658,.745);
  r.bezierCurveTo(.67,.61,.574,.53,.439,.494);
  r.bezierCurveTo(.675,.416,.636,-.022,.943,.041);
  r.lineTo(.951,.018);
  r.bezierCurveTo(.517,-.144,.589,.442,.276,.461);
  r.lineTo(.242,.462); r.lineTo(.242,.126);
  r.quadraticCurveTo(.243,.056,.367,.055);
  r.lineTo(.368,.028); r.lineTo(.003,.028); r.lineTo(.004,.052);
  r.quadraticCurveTo(.123,.061,.123,.131);
  r.lineTo(.123,.852); r.quadraticCurveTo(.123,.938,.015,.952); r.closePath();
  const cut=new THREE.Path();
  cut.moveTo(.242,.514); cut.lineTo(.242,.939);
  cut.bezierCurveTo(.39,.946,.53,.903,.527,.735);
  cut.bezierCurveTo(.526,.585,.459,.524,.242,.514);
  r.holes.push(cut);
  if(!stained) return mount(k,f,a,[r],at,height*.942,height,depth);
  // Clip the front of the lobby sculpture into separate pieces of
  // coloured glass. Keep the same open counter and the bronze edge.
  const front=new THREE.ShapeGeometry(r,5);
  front.computeBoundingBox();
  const mid=front.boundingBox!.getCenter(new THREE.Vector3());
  const size=front.boundingBox!.getSize(new THREE.Vector3());
  const v=front.attributes.position, ix=front.index!;
  const [x,y,d]=at;
  const point=(j:number)=>new THREE.Vector2((v.getX(j)-mid.x)/size.x,(v.getY(j)-mid.y)/size.y);
  const pos=(p:THREE.Vector2)=>f(x+p.x*height*.942,y+p.y*height,d);
  const gradient=(p:THREE.Vector2)=>p.y+.69*p.x;
  const clip=(path:THREE.Vector2[],h:number,keep:number)=>{
    const out:THREE.Vector2[]=[];
    for(let j=0;j<path.length;j++) {
      const p=path[j],q=path[(j+1)%path.length];
      const a=keep*(gradient(p)-h),b=keep*(gradient(q)-h);
      if(a>=0) out.push(p);
      if(a*b<0) out.push(p.clone().lerp(q,a/(a-b)));
    }
    return out;
  };
  const {m}=k;
  const palette=[m.cyan,m.mint,m.blue,m.jade,m.rose,m.cyan,m.oak,m.jade,m.mint];
  for (let j=0;j<ix.count;j+=3) {
    const path=[point(ix.getX(j)),point(ix.getX(j+1)),point(ix.getX(j+2))];
    for(let b=0;b<palette.length;b++) {
      const poly=clip(clip(path,.19*b-.855,1),.19*b-.665,-1);
      for (let i=2;i<poly.length;i++) {
        const [o,p,q]=[poly[0],poly[i-1],poly[i]];
        if(p.clone().sub(o).cross(q.clone().sub(o))>1e-7)
          palette[b].triangle(pos(o),pos(p),pos(q));
      }
    }
  }
  front.dispose();
}

// Two characters on the 159 plaque are absent from the shared sign subset.
// Small cast strokes use the same square body as the neighbouring glyphs.
const yu: Plan[] = [
  [[.018,.911],[.308,.911],[.154,.713]],[[.082,.799],[.233,.608]],
  [[.014,.608],[.326,.608],[.277,.441]],[[.188,.608],[.188,.062],[.086,.062]],
  [[.582,.977],[.356,.728]],[[.53,.896],[.816,.896],[.674,.728]],
  [[.409,.545],[.409,.728],[.913,.728],[.913,.545],[.409,.545]],
  [[.667,.71],[.654,.546],[.519,.447],[.344,.39]],
  [[.576,.477],[.662,.39],[.681,.241],[.674,.1],[.627,.04],[.511,.04]],
  [[.623,.415],[.493,.312],[.339,.252]],[[.653,.303],[.515,.19],[.321,.094]],
  [[.947,.472],[.794,.329]],[[.72,.529],[.797,.296],[.974,.086]],
];
const wan:Plan[] = [
  [[.035,.933],[.965,.933]],[[.424,.921],[.4,.59],[.364,.411],[.29,.221],[.085,.031]],
  [[.39,.61],[.866,.61],[.82,.15],[.773,.057],[.573,.057]],
];
function brush(paths:Plan[], d:number) {
  return paths.map(p=>{
    const edge=(i:number)=> {
      const dx=p[i+1][0]-p[i][0],dy=p[i+1][1]-p[i][1];
      return new THREE.Vector2(-dy,dx).normalize();
    };
    const half=(sign:number)=>p.map(([x,y],i)=>{
      const a=edge(Math.max(0,i-1)),b=edge(Math.min(i,p.length-2));
      const offset=a.clone().add(b).multiplyScalar(sign*d/(2*(1+a.dot(b))));
      return new THREE.Vector2(x,y).add(offset);
    });
    return new THREE.Shape([...half(1),...half(-1).reverse()]);
  });
}
function hotelName(k:Hotel, f:Face, a:Members, [x,y,z]:Vec3, h:number, vertical=false) {
  [...'上海豫园万丽酒店'].forEach((c,i)=>{
    const form=c==='豫'?brush(yu,.063):c==='万'?brush(wan,.088):k.font.generateShapes(c,1);
    const pitch=(i-3.5)*h*(vertical?1.31:1.16);
    const centre:Vec3 = vertical?[x,y-pitch,z]:[x+pitch,y,z];
    mount(k,f,a,form,centre,c==='豫'?h:h*.958,h,vertical?.136:0);
  });
}
export function towerName(k:Hotel) {
  const {m}=k;
  monogram(k,south,m.letters,[-21.18,high-4.63,15.564],4.05,.23);
  hotelName(k,south,m.letters,[-19.24,high-14.83,15.566],1.487,true);
  monogram(k,west,m.letters,[12.92,high-4.56,25.86],3.19,.18);
  hotelName(k,west,m.letters,[13.81,high-14.13,25.861],1.325,true);
}
export function plaque(k:Hotel,f:Face,a:Members,[x,y,z]:Vec3,w:number) {
  monogram(k,f,a,[x,y+w*.237,z],w*.211,.018);
  print(k,f,a,'RENAISSANCE',[x,y+w*.036,z],w,.114*w);
  print(k,f,a,'SHANGHAI YU GARDEN HOTEL',[x,y-w*.097,z],w,.053*w);
  hotelName(k,f,a,[x,y-w*.211,z],w*.083);
}
