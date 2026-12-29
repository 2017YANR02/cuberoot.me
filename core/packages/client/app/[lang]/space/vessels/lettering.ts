import * as THREE from 'three';
import names from '../space-shanghai-inscriptions.json';
import { hullX } from './hull-lines';
import { mesh, type ShipKit, type XYZ } from './kit';

// Narrow, square-ended channel letters without an asynchronous font load.
// Letter height, spacing and layout follow the Pearl Tower berth model.
// Coordinates are in a ten-unit square measured from the upper left.
const paths:Record<string,number[][]>={
  '上':[[4.5,0,4.5,9.4],[4.5,4,9,4],[0,9.4,10,9.4]],
  '海':[[.5,.3,2,1.6],[0,3.1,1.6,4.2],[.2,9.5,2,6],[4.4,0,2.6,3],[3.8,1.3,10,1.3],
    [4,3,9,3,8.3,9.6,7,9.6],[4,3,3.1,8,10,8],[2.6,5.5,10,5.5],[5.7,3.5,6.6,4.8],[5.4,6.1,6.3,7.3]],
  '之':[[4,.1,5.7,1.9],[.7,3,8.7,3,6.1,5.4,3,7.4],[.2,9.3,2.4,7.4,5.4,9.1,9.8,9.4]],
  '星':[[1.6,.5,8.4,.5,8.4,4.1,1.6,4.1,1.6,.5],[1.8,2.3,8.3,2.3],
    [1.9,4.9,.4,7.1],[1.6,5.9,9.3,5.9],[1.6,7.7,8.6,7.7],[5,4.7,5,9.5],[0,9.5,10,9.5]],
  '中':[[.5,2.4,9.5,2.4,9.5,7,.5,7,.5,2.4],[5,0,5,10]],
  '国':[[.5,.5,9.5,.5,9.5,9.5,.5,9.5,.5,.5],[2.2,2.6,7.8,2.6],[2.4,4.9,7.6,4.9],
    [2,7.4,8,7.4],[5,2.6,5,7.4],[6.4,5.9,7.2,6.8]],
  '广':[[4.7,0,5.9,1.6],[9.8,2,2.1,2,2,6,.5,9.5]],
  '电':[[.6,1.8,8.6,1.8,8.6,6.9,.6,6.9,.6,1.8],[.6,4.3,8.6,4.3],[4.6,0,4.6,8.6,5.3,9.5,8.8,9.5,9.7,8.2]],
  '5':[[9,.5,1.2,.5,.7,4.8,6.6,4.8,8.6,6,8.6,8,6.6,9.4,.4,9.4]],
  G:[[9,1.4,7.5,.5,3.3,.5,1,2.2,.3,5,1,8,3.3,9.5,7.5,9.5,9.4,8.3,9.4,5.1,5.5,5.1]],
  ' ':[],F:[[.9,9.5,.9,.5,9.3,.5],[.9,4.7,7.6,4.7]],
  E:[[9.3,.5,.9,.5,.9,9.5,9.3,9.5],[.9,4.8,7.7,4.8]],
  Y:[[.5,.4,5,5.3,9.5,.4],[5,5.3,5,9.5]],
  R:[[.8,9.5,.8,.5,7,.5,9.1,2,9.1,4,7,5.2,.8,5.2],[5.2,5.2,9.5,9.5]],
  A:[[.5,9.6,5,.3,9.5,9.6],[2.4,6.4,7.6,6.4]],N:[[.8,9.5,.8,.5,9.2,9.5,9.2,.5]],
  T:[[.2,.5,9.8,.5],[5,.5,5,9.5]],I:[[5,.5,5,9.5],[2,.5,8,.5],[2,9.5,8,9.5]],
  O:[[3,.4,7,.4,9.3,2.2,9.3,7.8,7,9.6,3,9.6,.7,7.8,.7,2.2,3,.4]],
  S:[[9,1.3,7,.4,2.8,.4,.7,1.7,.7,3.3,2.3,4.3,7.6,5.6,9.3,6.6,9.3,8.3,7.3,9.6,2.7,9.6,.7,8.4]],
};

type Surface=(u:number,v:number,depth:number)=>XYZ;
export function inscription(group:THREE.Group,m:THREE.Material,text:string,width:number,height:number,weight:number,face:Surface,depth=0) {
  const vertices:number[]=[],indices:number[]=[];
  const advance=width/text.length;
  const quad=(a:number,b:number,c:number,d:number)=>indices.push(a,b,c,a,c,d);
  for(const [i,char] of [...text].entries()) for(const path of paths[char]) {
    const u=(j:number)=>(i+.5+(path[j]-5)*.076)*advance-width*.5;
    const v=(j:number)=>(.5-path[j+1]*.1)*height;
    for(let j=2;j<path.length;j+=2) {
      const x=u(j-2),y=v(j-2),dx=u(j)-x,dy=v(j)-y;
      const w=weight*.5/Math.hypot(dx,dy);
      const a=dx*w,b=dy*w,base=vertices.length/3;
      for(const z of depth ? [depth,0] : [0]) {
        for(const [s,t] of [[0,-1],[1,-1],[1,1],[0,1]]) {
          const edge=2*s-1;
          vertices.push(...face(x+dx*s-b*t+a*edge*.54,y+dy*s+a*t+b*edge*.54,z));
        }
      }
      quad(base,base+1,base+2,base+3);
      if(depth) {
        quad(base+4,base+7,base+6,base+5);
        for(let k=0;k<4;k++) {
          const c=base+k,d=base+(k+1)%4;
          quad(c,c+4,d+4,d);
        }
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  mesh(group,m,g);
}

export function buildStarNames(kit:ShipKit) {
  const group=kit.part('star-names','equipment','船名与灯字','Name and illuminated signs',[0,9,5.5]);
  const red=kit.lamp(0xff303a,1.38);
  for(const side of [-1,1]) {
    const sign=(x:number,y:number,z:number):Surface=>(u,v,d)=>[side*(x+d),y+v,z-side*u];
    inscription(group,red,names.cruiseName,5.15,.786,.071,sign(6.94,8.28,14.57),kit.detail ? .08 : 0);
    if(!kit.detail) continue;
    inscription(group,kit.lamp(0xfff9ed,1.21),names.cruiseSponsor,4.64,.776,.073,sign(6.735,11.04,2.21+side*1.134),.086);
    const fiveG=sign(6.734,11.197,2.21-side*2.813);
    inscription(group,red,'5G',3.13,1.157,.162,(u,v,d)=>fiveG(u+v*.189,v,d),.091);
  }
}

export function antonisBowName(kit:ShipKit,shell:THREE.Group,side:number) {
  const paint=kit.paint(0xf4efde,.68);
  inscription(shell,paint,'ANTONIS',8.06,1.172,.148,(u,v)=>{
    const z=-95.34-u*side,y=7.33+v;
    return [side*(hullX('antonis',z,y)+(kit.detail ? .054 : .147)),y,z];
  });
}
