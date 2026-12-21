import * as THREE from 'three';
import type { Vec3 } from './space-state';
import type { CivicWorks } from './space-shanghai-civic';
import { front, length, onFace, panel, ribbon, type Point } from './space-shanghai-block';
import { lift, member } from './space-shanghai-walkway';
import { gardenHouse } from './space-shanghai-youlong';
import residence from './space-shanghai-youlong-plan.json';

type Window = [string,string,...Point,...Point,number,number,number,number,number];

// The two-storey house has fanlights, cream frames and individual bricks
// around each arched head. The modern glazed extension has a separate roof.
export function youlongWindows(site: CivicWorks) {
  const {g,surface}=site;
  const frame=surface('teak-trim'), stone=surface('buff-limestone'), joint=surface('brown-granite');
  for (const [m,infill,x,z,X,Z,base,spring,rise,w,d] of residence.arches as Window[]) {
    const face=front([X,Z],[x,z]), half=length([x,z],[X,Z])/2;
    const arc=(t:number,offset=0):Point => [(half+offset)*Math.cos(t),spring+(rise+offset)*Math.sin(t)];
    const glass=new THREE.Shape();
    glass.moveTo(-half,base);
    glass.lineTo(-half,spring);
    glass.absellipse(0,spring,half,rise,Math.PI,0,true);
    glass.lineTo(half,base);
    const geo=new THREE.ShapeGeometry(glass,12);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++) geo.attributes.uv.setXY(i,p.getX(i)+half,p.getY(i)-base);
    onFace(g,face,geo,surface(infill));
    const brick=surface(m);
    const height=spring-base;
    for(const side of [-1,1]) {
      panel(g,face,[w,height,d],[side*(half+w/2),(base+spring)/2,.009],brick);
      panel(g,face,[.083,height,.079],[side*(half-.029),(base+spring)/2,.047],frame);
      panel(g,face,[w+.085,.095,d+.081],[side*(half+w/2),spring-.045,.053],stone);
    }
    const size=Math.PI/17;
    for(let j=0;j<17;j++) {
      const a=j*size,b=a+size,mid=j===8;
      const block=new THREE.Shape();
      const r=mid?w+.066:w;
      const points=[arc(a),arc(a,r),arc(b,r),arc(b)];
      block.moveTo(...points[0]);
      for(const p of points.slice(1)) block.lineTo(...p);
      block.closePath();
      onFace(g,face,new THREE.ExtrudeGeometry(block,{depth:d,bevelEnabled:false})
        .translate(0,0,mid?-.021:-.052),mid?stone:brick);
      const pos=(t:number,h:number,out:number) => face(...arc(t,h),out);
      member(g,frame,pos(a,-.021,.039),pos(b,-.021,.039),.052,.07);
      if(j>0) member(g,joint,pos(a,.012,.078),pos(a,w,.078),.012);
    }
    for(let j=1;j<6;j++) member(g,frame,face(0,spring,.034),face(...arc(j*Math.PI/6),.034),.034);
    for(const f of [-.5,0,.5]) panel(g,face,[f===0?.069:.033,height,.077],[half*f,base+height/2,.033],frame);
    for(const f of [.333,.667,1]) panel(g,face,[2*half,f===1?.078:.036,.083],[0,base+f*height,.038],frame);
  }
  gardenHouse(site);
}

// Accumulate length over the complete edge before placing blades. A short
// span on the inside of the helix must not get the same count as the outside.
export function picketRail({g,surface}: CivicWorks, path: Vec3[], height: number) {
  const ivory=surface('silver-aluminium'), teak=surface('dark-oak');
  const silver:number[]=[],green:number[]=[];
  let travelled=0, next=.088;
  for(let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i];
    const span=Math.hypot(b[0]-a[0],b[2]-a[2]);
    if(span<.001)continue;
    const dx=(b[0]-a[0])/span,dz=(b[2]-a[2])/span;
    member(g,ivory,lift(a,.097),lift(b,.097),.112,.081);
    member(g,teak,lift(a,height-.203),lift(b,height-.203),.238,.068);
    member(g,surface('warm-led'),lift(a,height-.244),lift(b,height-.244),.184,.013);
    for(;next<travelled+span;next+=.166) {
      const u=next-travelled;
      const x=a[0]+u*dx, z=a[2]+u*dz, y=a[1]+(b[1]-a[1])*u/span;
      const corners:Point[]=[[-.023,-.048],[.023,-.048],[.023,.048],[-.023,.048]];
      const point=(i:number,v:number,pos:number[]) => {
        const [s,t]=corners[i%4];
        pos.push(x+dx*s-dz*t,y+(v?height:.122),z+dz*s+dx*t);

      };
      for(let j=0;j<4;j++) {
        const pos=j%2===0?silver:green;
        point(j,0,pos); point(j,1,pos); point(j+1,0,pos);
        point(j+1,0,pos); point(j,1,pos); point(j+1,1,pos);
      }
      for(const j of [0,3,1,1,3,2])point(j,1,silver);
    }
    travelled+=span;
  }
  for(const [pos,m] of [[silver,ivory],[green,surface('pale-green-return')]] as const) {
    if(!pos.length)continue;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length*2/3),2));
    geo.computeVertexNormals();
    g.add(geo,m);
  }
}

export function cyclePaint({g,surface}: CivicWorks,left: Vec3[],right: Vec3[]) {
  const paint=surface('off-white-paint');
  const along=(k:number,f:number):Vec3=>new THREE.Vector3(...left[k]).lerp(new THREE.Vector3(...right[k]),f).toArray();
  const inset=(t:number)=>left.map((_,k)=>lift(along(k,t),.009));
  ribbon(g,inset(.97),inset(.999),paint);
  let distance=0,next=.173;
  const a=inset(.5);
  for(let i=1;i<a.length;i++) {
    const from=new THREE.Vector3(...a[i-1]),to=new THREE.Vector3(...a[i]);
    const span=from.distanceTo(to);
    for(;next<distance+span;next+=.387){
      const point=from.clone().lerp(to,(next-distance)/span);
      g.add(new THREE.CircleGeometry(.036,9).rotateX(-Math.PI/2),paint,point.toArray());
    }
    distance+=span;
  }
}
