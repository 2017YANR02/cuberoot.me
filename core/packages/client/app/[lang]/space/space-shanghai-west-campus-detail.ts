import { DoubleSide } from 'three';
import { block, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import type { Finish } from './space-xuhui-finishes';

// Work in the horizontal grid of the corresponding authored/alibaba-xuhui-*
// parent. Its datum in the city is +0.12 m, whereas block() anchors at -0.65 m.
export function exterior(label:string, centre:Point, yaw:number, lots:Lot, material:MaterialFactory) {
  const site=block(label,centre,lots,material);
  const members:Members[]=[];
  function finish(name:string, colour:number, metal:number, rough:number, light=0, shader?:Finish, both=false) {
    const m=site.finish(name,colour,metal,rough,light);
    if(shader)m.userData.spaceShaderKey='xuhui-'+shader+'-v1';
    if(both)m.side=DoubleSide;
    const batch=new Members(site.g,m);
    members.push(batch);
    return batch;
  }
  function complete() {
    const level=.12-site.g.group.position.y;
    for(const m of members)m.flush(geometry=>{
      if(yaw)geometry.rotateY(-yaw);
      geometry.translate(0,level,0);
    });
    return site.group();
  }
  return {finish,complete};
}

// Develop one continuous metal section along the face. The path runs from
// the rear of the sill towards the viewer, then up and back over the head.
export function fold(m:Members, at:Face, left:number, right:number, path:Point[]) {
  let run=.12;
  for(let i=1;i<path.length;i++){
    const [a,v]=path[i-1], [b,w]=path[i];
    const end=run+Math.hypot(b-a,w-v);
    m.quad(at(right,a,v),at(right,b,w),at(left,b,w),at(left,a,v),.1,run,right-left+.1,end);
    run=end;
  }
}

export function solid(m:Members, at:Face, centre:Vec3, size:Vec3) {
  const [x,h,z]=centre, [w,t,d]=size;
  const left=x-w/2,right=x+w/2,b=h-t/2,top=h+t/2,back=z-d/2,out=z+d/2;
  const a=at(left,b,back),c=at(right,b,back),e=at(right,b,out),g=at(left,b,out);
  const A=at(left,top,back),C=at(right,top,back),E=at(right,top,out),G=at(left,top,out);
  m.quad(a,c,e,g,0,0,d,w); m.quad(A,G,E,C,0,0,w,d);
  m.quad(a,A,C,c,0,0,w,t); m.quad(c,C,E,e,0,0,d,t);
  m.quad(e,E,G,g,0,0,w,t); m.quad(g,G,A,a,0,0,d,t);
}

export type EdgeGarden=ReturnType<typeof gardenMaterials>;
export function gardenMaterials(make:ReturnType<typeof exterior>['finish']) {
  return {
    tray:make('planter return',0xa7a79c,.23,.55,.017),
    soil:make('growing medium',0x4d4536,.02,.95),
    green:make('low foliage',0x517041,.015,.87,.014,undefined,true),
    tips:make('new growth',0x859556,.01,.85,.016,undefined,true),
    wood:make('timber seat',0xa5734f,.04,.58,.008,'wood'),
  };
}

// Narrow roof-edge planters. The earth sits below a folded lip, the slatted
// seat faces the deck and each blade starts inside the soil, below its surface.
export function plantedEdge(p:EdgeGarden, at:Face, floor:number, length:number, seed:number) {
  const half=length/2;
  solid(p.tray,at,[0,floor+.145,0],[length,.524,.92]);
  solid(p.soil,at,[0,floor+.416,0],[length-.09,.04,.84]);
  for(const s of [-1,1]){
    solid(p.tray,at,[0,floor+.434,s*.443],[length,.073,.056]);
    solid(p.tray,at,[s*(half-.024),floor+.434,0],[.048,.073,.826]);
    solid(p.tray,at,[s*length*.315,floor+.17,-.67],[.095,.54,.46]);
  }
  for(let j=0;j<4;j++)solid(p.wood,at,[0,floor+.464,-.527-j*.112],[length-.17,.064,.104]);
  const count=Math.ceil(length/.228);
  for(let k=0;k<count;k++){
    const x=(k+.5)/count*length-half, a=seed+k*2.39996;
    const z=.174*Math.sin(a), y=floor+.416;
    const height=.31+.095*Math.cos(a*1.92)+.111*Math.sin(x*1.46+seed);
    for(let j=0;j<6;j++){
      const angle=a+j*2.0944+(j>2?.69:0),s=Math.sin(angle),c=Math.cos(angle);
      const reach=j>2?.104:.201, h=height*(j>2?1.25:.82)+.08;
      const l=at(x-s*.044,y,z+c*.044),r=at(x+s*.044,y,z-c*.044);
      const mid=at(x+c*reach*.31,y+h*.67,z+s*reach*.31);
      const tip=at(x+c*reach,y+h,z+s*reach);
      const leaf=(k+j)%4===0?p.tips:p.green;
      leaf.triangle(l,r,mid); leaf.triangle(l,mid,tip); leaf.triangle(mid,r,tip);
    }
  }
}
