import * as THREE from 'three';
import { type Plan, type Point } from './space-shanghai-block';
import { atBack, count, sides, type Hall } from './space-shanghai-bund-news-hall-kit';
import type { Vec3 } from './space-state';

// Xinhua's 2025 account identifies one hundred different seal-script
// longevity signs. These strokes are a new interpretation of that subject;
// the individual historical seals and their order are not documented.
function strokes(head:number,foot:number) {
  const crown:Plan[][]=[
    [[[-7.5,8.1],[7.5,8.1]],[[-4.7,6],[4.7,6]]],
    [[[-7,6.3],[-7,8.55],[7,8.55],[7,6.3]],[[-4.5,6.18],[4.5,6.18]]],
    [[[-7.5,9.8],[-7.5,7.94],[7.5,7.94],[7.5,9.8]],[[-7.5,5.9],[7.5,5.9]]],
    [[[-7.6,7.53],[-5.3,9.26],[0,8.04],[5.3,9.26],[7.6,7.53]],[[-5.86,5.8],[5.86,5.8]]],
    [[[-7.7,6],[-5.1,8.1],[5.1,8.1],[7.7,6]],[[-4.1,6],[4.1,6]]],
  ];
  const mouth:Plan[]=[
    [[-7.95,-3.56],[-1.63,-3.56],[-1.63,-9.5],[-7.95,-9.5]],
    [[-7.94,-4.6],[-6.82,-3.3],[-2.77,-3.3],[-1.6,-4.6],
      [-1.6,-8.2],[-2.77,-9.7],[-6.82,-9.7],[-7.94,-8.2]],
    [[-8.3,-3.28],[-1.31,-3.28],[-1.81,-8.56],[-4.77,-10.04],[-7.82,-8.56]],
    [[-8.28,-4.25],[-4.81,-3.05],[-1.28,-4.25],[-1.28,-9.56],[-8.28,-9.56]],
    [[-8.21,-3.29],[-1.43,-3.29],[-1.43,-9.67],[-8.21,-9.67]],
  ];
  const l=foot===4?8.42:7.48;
  const q=head===3?.22:0;
  const open:Plan[]=[
    ...crown[head],[[0,10.51],[0,5.92-q]],
    [[-l,3.89-q],[l,3.89-q],[l,1.70],[-5.36,1.70]],
    [[0,1.70],[0,-.81]],
    foot%2===0?[[-8.95,-.81],[8.95,-.81]]:[[-8.95,-2.05],[-8.95,-.81],[8.95,-.81],[8.95,-2.05]],
    [[.64,-4.22],[8.97,-4.22]],
    [[6.13,-2.06],[6.13,-9.71],[foot===0?3.4:1.52,-9.71]],
    head%2===0?[[1.61,-6.18],[3.05,-7.67]]:[[1.48,-6.88],[3.46,-6.88]],
  ];
  if(foot===4) open.push([[-6.16,-6.55],[-3.44,-6.55]]);
  return { open, loop:mouth[foot] };
}

// Rectangular and round seals share the same underlying stroke graph.
// Miter the corners and bevel both sides into the dark red backing. All
// the lettering is batched as two relief meshes without a font or bitmap.
function sealField(k: Hall) {
  const face:number[]=[], bevel:number[]=[];
  const quad=(v:number[],a:Vec3,b:Vec3,c:Vec3,d:Vec3)=>v.push(...a,...b,...c,...a,...c,...d);
  for(const cell of count(100)) {
    const code=(37*cell+19)%100;
    const style=Math.floor(code/25);
    const pitch=.254;
    const x0=(cell%10-4.5)*pitch,y0=1.789+(4.5-Math.floor(cell/10))*pitch;
    const {open,loop}=strokes(code%5,Math.floor(code/5)%5);
    const width=[.529,.545,.496,.566][style];
    const shape=([u,v]:Point):Point=>{
      const x=u/9.75,y=v/11.26;
      if(style===1) return [x*.112*Math.sqrt(1-.52*y*y),y*.111*Math.sqrt(1-.41*x*x)];
      if(style===2) return [x*.081,y*.117];
      if(style===3) return [x*.113*(1-.21*Math.abs(y)),y*.100*(1-.128*x*x)];
      return [x*.108,y*.108];
    };
    function carve(path:Plan,layer:number,closed=false) {
      const pts=path.map(shape),n=pts.length;
      const dir=(a:Point,b:Point):Point=>{
        const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
        return [-dy/len,dx/len];
      };
      const nodes=pts.map((p,i)=>{
        const a=pts[(i+n-1)%n],b=pts[(i+1)%n];
        const start=!closed && i===0, end=!closed && i===n-1;
        const [ax,ay]=start ? dir(p,b) : dir(a,p);
        const [bx,by]=end ? dir(a,p) : dir(p,b);
        const r=.00944*width/(1+ax*bx+ay*by);
        const point=(side:number,high:boolean)=>{
          const f=r*side*(high?.864:1.19);
          return atBack(x0+p[0]+f*(ax+bx),y0+p[1]+f*(ay+by),high?.201+layer*.00021:.188);
        };
        return {r:point(-1,true), l:point(1,true), k:point(-1,false), j:point(1,false)};
      });
      for(let i=0;i<n-(closed?0:1);i++) {
        const a=nodes[i],b=nodes[(i+1)%n];
        quad(face,a.r,b.r,b.l,a.l);
        quad(bevel,a.l,b.l,b.j,a.j);
        quad(bevel,a.k,b.k,b.r,a.r);
      }
      if(!closed) {
        const a=nodes[0],b=nodes[n-1];
        quad(bevel,a.k,a.r,a.l,a.j);
        quad(bevel,b.j,b.l,b.r,b.k);
      }
    }
    open.forEach((path,i)=>carve(path,i));
    carve(loop,0,true);
  }
  for(const data of [face,bevel]) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(data,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(2*data.length/3),2));
    geo.computeVertexNormals();
    k.g.add(geo,data===face?k.m.gold:k.m.bronze);
  }
}

export function longevityRelief(k:Hall) {
  const {m,frame,box,light,bar}=k;
  const {slab}=frame(atBack);
  const y=1.789;
  slab(m.nero,0,y,.076,3.095,3.095,.157);
  slab(m.bronze,0,y,.148,2.958,2.958,.038);
  slab(m.wine,0,y,.178,2.861,2.861,.023);
  for(const [offset,w,depth,mat] of [
    [1.455,.096,.182,m.walnut],[1.487,.022,.208,m.gold],
    [1.401,.039,.197,m.bronze],[1.365,.022,.207,m.gold],
    [1.302,.012,.193,m.bronze],
  ] as const) {
    for(const side of sides) {
      slab(mat,0,y+side*offset,depth,2*offset+w,w,.031);
      slab(mat,side*offset,y,depth,w,2*offset-w,.031);
    }
  }
  for(const sx of sides) for(const sy of sides) {
    const x=sx*1.437,v=y+sy*1.437;
    k.g.add(new THREE.BoxGeometry(.089,.089,.032).rotateZ(Math.PI/4),m.bronze,atBack(x,v,.224));
    k.oval(m.gold,...atBack(x,v,.244),.025,.025,.012,0,8,4);
  }
  // Three slender picture lights, fixed to the back wall.
  for(const i of [-1,0,1]) {
    const u=i*.917;
    for(const sign of sides) bar(m.bronze,atBack(u+sign*.307,3.493,.044),
      atBack(u+sign*.307,3.567,.463),.024,true);
    box(m.bronze,...atBack(u,3.576,.488),.797,.064,.103,.018);
    box(m.opal,...atBack(u,3.541,.467),.734,.016,.067);
    light(...atBack(u,3.456,.476),.296);
  }
  sealField(k);
}
