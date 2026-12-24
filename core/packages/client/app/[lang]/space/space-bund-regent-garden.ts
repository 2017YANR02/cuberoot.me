import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { onFace, panel, type Face } from './space-shanghai-block';
import { drum, move, pool, tau, type Paint } from './space-bund-regent-kit';

function noise(i:number) {
  const x=Math.sin(i*14.1348+31.173)*7483.13171;
  return x-Math.floor(x);
}

// A fine twig and alternating leaves for the last few centimetres along
// the silhouette. Batch by pigment and keep the flat leaf faces unlit
// from the reverse side, where they almost always touch the shrub.
function sprays(g:CityGeometry,f:Face,w:number,y:number,h:number,d:number,m:Paint,tone:number) {
  const vertices:number[][]=[[],[]],uv:number[]=[];
  const quad=(shade:number,a:Vec3,b:Vec3,c:Vec3,e:Vec3)=>{
    vertices[shade].push(...a,...b,...c,...a,...c,...e);
  };
  const [x,,z]=f(0,0);
  const alongTerrace=z>14.3&&x<19.1;
  const close=alongTerrace&&y>4.5;
  const step=close?.097:alongTerrace?.168:.443;
  const leaves=close?10:alongTerrace?6:4;
  let n=tone*133+x*39.7;
  const shoot=(u:number,v:number,nx:number,nz:number,top:boolean)=>{
    const a=n++;
    const reach=(.019+noise(a+.953)*.038);
    const sway=.102*(noise(a+1.547)-.5);
    const rise=h+.017+noise(a+1.102)*.074;
    const base=top?rise-.162:.009;
    const point=(t:number,s:number,out=0,up=0):Vec3=>{
      const lateral=t*sway+s,push=reach*t+out;
      return f(u+nx*push+nz*lateral, y+base+t*(rise-base)+up, v+nz*push-nx*lateral);
    };
    quad(0,point(0,-.005),point(0,.005),point(1,.0034),point(1,-.0034));
    if(alongTerrace) quad(0,point(0,0,-.005),point(0,0,.005),point(1,0,.0034),point(1,0,-.0034));
    const count=top?4:leaves;
    for(let i=0;i<count;i++) {
      const t=(i+.24+noise(a+i+.774)*.54)/count;
      const sign=i%2?1:-1;
      const length=sign*(.019+.024*noise(a+i+4.264));
      const lean=.009+.026*noise(a+i+7.832);
      const lift=.017+.036*noise(a+i+.515);
      const size=.012+.014*noise(a+i+1.844);
      const scale=size/Math.hypot(lift,length);
      const vein=(edge:number,tip:number)=>point(t,length*tip+edge*lift*scale,lean*tip+.004*edge,
        lift*tip-edge*length*scale);
      quad(1,vein(-1,0),vein(1,0),vein(1,1),vein(-1,1));
      const base=Math.floor(4*noise(i+a+3.443))*.25;
      const lo=base+.002,hi=base+.248;
      uv.push(11.002,lo,11.498,lo,11.498,hi,11.002,lo,11.498,hi,11.002,hi);
    }
  };
  for(const side of [-1,1]) {
    const row=Math.ceil(w/step),end=Math.ceil(d/step);
    for(let i=0;i<row;i++) {
      const u=w*((i+.219+.614*noise(n+.341))/row-.5);
      shoot(u,side*(d/2-.009),0,side,false);
    }
    for(let i=0;i<end;i++) {
      const v=d*((i+.208+.67*noise(n+.244))/end-.5);
      shoot(side*(w/2-.009),v,side,0,false);
    }
  }
  const fill=Math.ceil(w*d/(step*.303));
  for(let i=0;i<fill;i++) {
    const a=tau*noise(i+n*.139);
    shoot(w*(noise(n+4.25)-.5)*.93,d*(noise(n+2.21)-.5)*.93,Math.cos(a),Math.sin(a),true);
  }
  for(let i=0;i<vertices.length;i++) {
    const data=vertices[i];
    if(!data.length)continue;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(data,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(i?new Float32Array(uv):new Float32Array(data.length/3*2),2));
    geo.computeVertexNormals();
    g.add(geo,i?m.spring:m.wood);
  }
}

// Clip the envelope to the planter, then break up just its top and ends.
// The broad faces retain enough relief for the rectangular topiary to catch
// the light when passing it obliquely at a dining table.
export function hedge(g:CityGeometry,f:Face,w:number,y:number,h:number,d:number,m:Paint,tone=0) {
  const count=Math.max(3,Math.ceil(w/.281));
  const box=new THREE.BoxGeometry(w,h,d,count,Math.max(2,Math.round(h/.36)),2);
  const attr=box.getAttribute('position');
  for(let i=0;i<attr.count;i++) {
    const x=attr.getX(i),z=attr.getZ(i),dy=attr.getY(i);
    const k=x+z*2.79+dy*3.869+tone*17;
    const round=Math.min(.042,h/6);
    const crown=dy>0&&Math.abs(z)>.43*d;
    const ex=x-Math.sign(x)*(Math.abs(x)>.48*w&&crown?round:0);
    const ey=y+dy+h*.5-(crown?round:0);
    const ez=z-Math.sign(z)*(crown?round:0);
    attr.setXYZ(i,ex+.039*(noise(k)-.5),ey+.061*(noise(k+1)-.5),ez+.048*(noise(k+2)-.5));
  }
  onFace(g,f,box,tone%3===2?m.leaf:m.green);
  sprays(g,f,w,y,h,d,m,tone);
}

export function boxwood(g:CityGeometry,f:Face,w:number,y:number,d:number,m:Paint,tone=0,h=.764) {
  const plinth=y>5&&y<6&&f(0,0)[2]>15?.423+h*.303:.438;
  panel(g,f,[w-.064,.067,d-.057],[0,y+.039,0],m.black);
  panel(g,f,[w,plinth-.042,d],[0,y+(plinth+.057)/2,0],m.frame);
  panel(g,f,[w+.022,.022,d+.023],[0,y+plinth-.019,0],m.brass);
  panel(g,f,[w-.025,.017,d-.023],[0,y+plinth+.009,0],m.reveal);
  hedge(g,f,w-.098,y+plinth+.011,h-(plinth-.438)*.733,d-.084,m,tone);
}

// A hand-pruned bay tree in a tapered bronze tub. The crown combines
// a perturbed hull with small individual leaves around the silhouette.
export function bayTree(g:CityGeometry,f:Face,y:number,size:number,m:Paint,seed:number) {
  const root=move(f,0,0);
  const r=.711*size;
  const at=(x:number,dy:number,z:number)=>root(x*size,y+dy*size,z*size);
  drum(g,at(0,.34,0),.391*size,.673*size,m.frame,.526*size,4);
  drum(g,at(0,.664,0),.543*size,.047*size,m.brass,.543*size,4);
  drum(g,at(0,.681,0),.509*size,.026*size,m.reveal,.508*size,4);
  drum(g,at(0,1.36,0),.055*size,1.437*size,m.wood,.029*size,9);
  for(let i=0;i<4;i++) {
    const theta=tau*i*.25+.81,x=Math.cos(theta),z=Math.sin(theta);
    g.beam(at(.321*x,.656,.321*z),at(.032*x,1.36,.032*z),.019*size,m.wood);
    g.beam(at(0,1.372,0),at(.351*x,2.119,.349*z),.024*size,m.wood);
  }
  const geo=new THREE.IcosahedronGeometry(1,2),p=geo.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),dy=p.getY(i),z=p.getZ(i);
    const s=r*(.859+noise(seed+x*31.42+dy*96.11+z*77.96)*.146);
    p.setXYZ(i,x*s,dy*s*1.089,z*s);
  }
  geo.computeVertexNormals();
  g.add(geo,m.green,at(0,2.298,0));
  for(let j=0;j<122;j++) {
    const a=j*2.399963+seed,dy=(j+.5)/61-1;
    const ring=Math.sqrt(1-dy*dy),c=Math.cos(a)*ring,s=Math.sin(a)*ring;
    const branch=.658+noise(j+3*seed)*.068;
    const leaf=new THREE.OctahedronGeometry(.068*size,0);
    leaf.scale(.57,1.68,.72).rotateZ(noise(j+1)*1.847).rotateY(a);
    g.add(leaf,j%4===0?m.leaf:m.green,at(c*branch,2.298+dy*branch*1.067,s*branch));
  }
  pool(m,at(.23,.769,.24),.368,1.94);
}
