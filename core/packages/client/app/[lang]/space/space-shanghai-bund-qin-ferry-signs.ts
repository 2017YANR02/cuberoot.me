import * as THREE from 'three';
import type { Face, Plan } from './space-shanghai-block';
import { back, front, pair, roof, type FerryKit } from './space-shanghai-bund-qin-ferry-kit';

// Hand-set strokes for the characters missing from the small city sign font.
// A 20-unit square keeps the terminal name aligned with the existing glyphs.
const strokes:Record<string,number[][]>={
  其:[[1.8,16.7,18.2,16.7],[5.3,20,5.3,5],[14.7,20,14.7,5],[6,12.7,14,12.7],[6,8.8,14,8.8],
    [1,5,19,5],[7.8,4.1,5,2,1.8,.6],[12.3,4.2,15,2.3,18.4,.6]],
  栈:[[.4,14,7,14],[4.1,20,4.1,.4],[4,13,.4,5],[4,12,6.4,8],[8,14,19,16],[7.2,9,19.5,11.5],
    [11.4,20,12.4,11,14.5,4.5,17.8,1.7,19.4,2.4,19.8,5],[17.8,9.2,15.6,6.1,12.5,3.9,7,1.2],[15,19.8,17.3,17.9]],
  秦:[[2,17,18,17],[3,14,17,14],[1,11,19,11],[10,20,9,15,7,11,4,8,1,6],[13,11,16,8,19,6],
    [14,9,7,8],[10,8,10,.5],[4,5.7,16,5.7],[9,5.5,6,3,2,1.8],[11,5.5,14,3,18,1.8]],
  皇:[[9.4,20,8,17.7],[4,10,4,17.6,16,17.6,16,10],[4,14,16,14],[4,10.7,16,10.7],
    [2,8,18,8],[3.6,4.9,16.4,4.9],[1,1.3,19,1.3],[10,8,10,1]],
  树:[[.4,14,7,14],[4.1,20,4.1,.4],[4,13,.4,5],[4,12,6.4,8],[7.6,16,12,16,11,10,9,5,6,2],
    [7.4,12,12.5,3.5],[13,14.4,20,14.4],[17.5,20,17.5,1.6,14.6,1.5],[13.6,11,15.4,6.4]],
  推:[[.4,14,6,14],[3.4,20,3.4,1,1,1],[.4,7.8,6,10],[10,20,5.7,11],[8.6,16.5,8.6,.5],[9,16,19,16],[13,19.7,14.4,16],[14,15.8,14,1.8],[9,11,18,11],[9,6.4,18,6.4],[9,1.8,19,1.8]],
  处:[[6,20,.6,10],[5,16,9,16,7.4,9,5,4,.5,.8],[3,12,5,6,10,2,19,1.3],[12,19,12,4],[13,14,19,9]],
  运:[[1.3,19,5,15.5],[.6,11,4,11,4,4],[.6,1.2,4,4,8,1.5,19.6,1.5],[7.4,17.5,17.5,17.5],
    [6,12.5,19,12.5],[12,12.4,7.6,5.2,17,6.3],[14.9,10.1,18.6,4.3]],
  售:[[6,20,1,13],[4,16.5,4,7.8],[5,17.4,18.6,17.4],[10.7,19.8,12.2,17.4],[11.5,17,11.5,9.5],
    [4,14.6,17,14.6],[4,12,17,12],[4,9.4,19,9.4],[4,0,4,6.7,16.8,6.7,16.8,0],[4,1,17,1]],
  票:[[1,18.5,19,18.5],[7.5,18.4,7.5,11.1],[12.5,18.4,12.5,11.1],[3,11.1,3,15.2,17,15.2,17,11.1,3,11.1],
    [3.4,8.4,16.6,8.4],[1,5.7,19,5.7],[10,5.6,10,1,7,1],[5.5,4,1.5,1],[14.3,4,18.6,1]],
};
export function print(k:FerryKit,f:Face,mat:THREE.Material,text:string,x:number,y:number,z:number,w:number,h:number) {
  const pitch=w/text.length,b=k.batch(mat);
  [...text].forEach((letter,i)=>{
    if(letter===' ')return;
    const cx=x+(i-(text.length-1)/2)*pitch;
    const paths=strokes[letter];
    if(paths){
      for(const path of paths) for(let j=2;j<path.length;j+=2){
        const a=path[j-2],p=path[j-1],dx=path[j]-a,dy=path[j+1]-p;
        const t=.818/Math.hypot(dx,dy);
        const point=(end:number,side:number)=>f(cx+(a-10+dx*end-dy*t*side)*pitch*.043,y+(p-10+dy*end+dx*t*side)*h*.047,z);
        b.quad(point(-t*.57,-1),point(1+t*.57,-1),point(1+t*.57,1),point(-t*.57,1));
      }
      return;
    }
    const glyph=k.font.data.glyphs[letter];
    if(!glyph)throw new Error('Missing Qinhuangdao sign character '+letter);
    const geo=new THREE.ShapeGeometry(k.font.generateShapes(letter,1),3);
    geo.computeBoundingBox();
    const {max,min}=geo.boundingBox!,ix=geo.index!,positions=geo.attributes.position;
    const width=Math.min(.864*pitch,h*(max.x-min.x)/(max.y-min.y)*1.14);
    const p=(n:number)=>f(cx+((positions.getX(ix.getX(n))-min.x)/(max.x-min.x)-.5)*width,
      y+((positions.getY(ix.getX(n))-min.y)/(max.y-min.y)-.5)*h,z);
    for(let j=0;j<ix.count;j+=3) {
      const a=p(j),c=p(j+1),d=p(j+2);
      // Collinear font samples collapse when positions are stored as floats.
      const crossX=(c[1]-a[1])*(d[2]-a[2])-(c[2]-a[2])*(d[1]-a[1]);
      const crossZ=(c[0]-a[0])*(d[1]-a[1])-(c[1]-a[1])*(d[0]-a[0]);
      if(Math.hypot(crossX,crossZ)>3e-8)b.triangle(a,c,d);
    }
    geo.dispose();
  });
}

// Three waves and the paired red bows from the municipal ferry marque.
export function emblem(k:FerryKit,f:Face,x:number,y:number,z:number,w:number,solid=false) {
  const {m,g}=k;
  const strip=(plan:Plan,mat:THREE.Material)=>{
    const shape=new THREE.Shape(plan.map(([u,v])=>new THREE.Vector2(u*w,v*w)));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:w*(solid?.055:.009),bevelEnabled:false});
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++)pos.setXYZ(i,...f(x+pos.getX(i),y+pos.getY(i),z+pos.getZ(i)));
    geo.computeVertexNormals();g.add(geo,mat);
  };
  strip([[-.048,.46],[.048,.46],[.048,.325],[.48,.325],[.48,.238],[.048,.238],[.048,-.218],[-.048,-.218],[-.048,.238],[-.48,.238],[-.48,.325],[-.048,.325]],m.red);
  for(const s of pair){
    strip([[.071*s,.19],[.235*s,.158],[.478*s,.216],[.428*s,.044],[.298*s,-.106],[.117*s,-.206],
      [.117*s,-.102],[.262*s,.005],[.324*s,.088],[.21*s,.065],[.071*s,.095]],m.red);
  }
  for(const h of [-.251,-.378]){
    const wave:Plan=Array.from({length:13},(_,i)=>[(i-6)/12,h+.062*Math.abs(Math.sin(i*Math.PI/4))]);
    strip([...wave,...wave.slice().reverse().map(([u,v]):[number,number]=>[u,v-.085])],m.teal);
  }
}

export function roofSigns(k:FerryKit){
  const {m,box,bar}=k;
  for(const x of [-5.063,-3.057,-1.062,1.464,3.189,5.096]){
    bar(m.zinc,[x,roof,-7.166],[x,roof+1.101,-7.166],.031);
    bar(m.zinc,[x,roof+1.044,-7.14],[x,roof,-6.3],.036);
  }
  for(const y of [.084,.425,1.192])box(m.zinc,0,roof+y,-7.221,10.22,.022,.026);
  for(let i=0;i<3;i++)bar(m.navy,[5.032-i*.269,roof+.156,-7.26],[4.729-i*.269,roof+1.171,-7.26],.193,.164);
  print(k,front,m.navy,'上海交运',-2.36,roof+.829,7.265,3.71,.692);
  print(k,front,m.navy,'SHANGHAI JIAOYUN',-2.364,roof+.263,7.267,3.622,.249);
  print(k,front,m.navy,'上海轮渡',3.057,roof+.829,7.265,3.85,.692);
  print(k,front,m.navy,'SHANGHAI FERRY',3.053,roof+.263,7.267,3.81,.249);
  emblem(k,front,.363,roof+.659,7.218,1.153,true);
  for(const s of pair){
    const x=s*.776;
    bar(m.iron,[x,roof,6.921],[x,roof+1.947,6.921],.087);
    bar(m.zinc,[x,roof+1.883,6.915],[x,roof,5.126],.054);
  }
  box(m.iron,0,roof+1.41,6.94,1.977,.068,.072);
  emblem(k,back,0,roof+1.316,6.984,2.363,true);
}
