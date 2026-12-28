import {ShapeGeometry,type Material} from 'three';
import {roof,sides,type Terminal} from './space-shanghai-qichang-ferry-kit';
import type {Vec3} from './space-state';

// The shared sign typeface omits these characters. Stroke centrelines are
// placed directly on each board, in a 20-unit square with Y increasing up.
const extra:Record<string,number[][]>={
  其:[[1.8,16.5,18.2,16.5],[5.4,19.3,5.4,6],[14.6,19.3,14.6,6],[5.4,13,14.6,13],[5.4,9.6,14.6,9.6],
    [.55,6,19.45,6],[7.2,4.6,4.6,2.3,1.7,.84],[12.5,4.5,15.4,3.1,18.3,.76]],
  栈:[[.55,14.5,7.81,14.5],[4.31,19.44,4.31,.68],[4.18,14,.38,6],[4.7,12.4,7.1,9.4],
    [8.3,14.1,18.25,15.61],[7.8,9.75,19.17,11.61],[12.1,19.4,12.45,12,13.33,7.6,14.96,3.6,17.9,1.1,19.11,4.6],
    [15,19,17.4,17.3],[18,9.05,15.86,6.31,11.7,3.3,7,1.1]],
  售:[[6,19.2,1.35,13.45],[4.15,16.7,4.15,8.1],[4.15,17,18.6,17],[10.4,19.1,11.85,17],
    [11.55,16.81,11.55,9.24],[4.1,14.43,17.83,14.43],[4.1,11.86,17.83,11.86],[4.1,9.26,19,9.26],
    [4.1,.61,4.1,6.79,16.81,6.79,16.81,.61],[4.1,1.63,16.8,1.63]],
  票:[[.96,18.59,19.04,18.59],[7.32,18.54,7.32,11.72],[12.68,18.54,12.68,11.72],
    [2.95,11.63,2.95,15.41,17.05,15.41,17.05,11.63,2.95,11.63],[3.01,8.74,16.99,8.74],[.79,5.91,19.21,5.91],
    [10,5.8,10,.96,7.33,.96],[5.86,4.41,1.87,1.22],[14.21,4.52,18.63,1.39]],
  处:[[5.89,19.17,.86,10.12],[4.86,15.39,9.32,15.39,8.5,9.74,6.41,5,1.18,1],[3.71,11.83,6.01,6.76,9.85,2.88,14.64,1.43,19.48,1.45],
    [12.63,19.27,12.63,4.43],[12.73,13.17,18.78,8.9]],
  运:[[1.33,18.61,5.11,15.53],[.91,11.3,4.65,11.3,4.65,4.12],[.95,1.1,4.65,4.12,8.19,1.92,19.2,1.52],
    [7.86,17.32,17.95,17.32],[6.13,12.76,19.18,12.76],[12.08,12.62,7.63,5.2,17.29,6.37],[14.44,9.53,18.21,4.59]],
  欢:[[1.27,16.7,7.9,16.7,6.21,9.35,3.77,4.6,1,1.8],[1.5,12.1,8.4,4.41],[12.1,19.33,10.8,15,8.52,10.42],
    [11.2,15.13,18.75,15.13,17.27,10.75],[13.38,12.3,12.87,7.31,11.24,4.16,7.35,.99],[13.44,10.52,15.12,5.72,19,1.09]],
  迎:[[1.6,18.79,4.59,15],[.68,11.74,4.43,11.74,4.43,4.03],[.9,1.17,4.43,4.03,8.9,1.42,19.2,1.42],
    [10.83,18.13,7.27,16.63,7.27,6.42,10.26,7.76],[12.48,3.65,12.48,16.59,17.83,16.59,17.83,7.1,15.47,7.1]],
  您:[[6.61,19.26,1,13.52],[4.37,16.11,4.37,9.4],[11.03,19.22,8.17,14.54],[10.23,17.13,18.96,17.13,17.04,14.66],
    [13.56,16.89,13.56,9.42,11.5,9.42],[10.43,14.08,7.8,10.4],[16.3,13.58,18.95,10.42],
    [3.21,6.4,1.04,2],[6.01,7.11,6.01,1.91,7.66,1.02,14.13,1.02,15.39,4.23],[9.07,7.79,11.83,4.81],[16.19,6.73,19.07,2.92]],
};

export function word(k:Terminal,mat:Material,label:string,x:number,y:number,z:number,width:number,h:number,depth=0,face=1){
  const b=k.batch(mat),pitch=width/label.length;
  [...label].forEach((char,i)=>{
    if(char===' ')return;
    const centre=x+face*(i-(label.length-1)/2)*pitch;
    const at=(a:number,c:number,d=depth):Vec3=>[centre+face*a,y+c,z+face*d];
    const back=([u,v,w]:Vec3):Vec3=>[u,v,w-face*depth];
    const edge=(a:Vec3,c:Vec3)=>b.quad(a,back(a),back(c),c);
    if(extra[char]){
      for(const path of extra[char])for(let j=2;j<path.length;j+=2){
        const u=path[j-2],v=path[j-1],dx=path[j]-u,dy=path[j+1]-v;
        const t=.775/Math.hypot(dx,dy);
        const p=(s:number,a:number)=>at((u-10+s*dx-a*t*dy)*.046*pitch,(v-10+s*dy+a*t*dx)*.05*h);
        const corners=[p(-t*.41,-1),p(1+t*.41,-1),p(1+t*.41,1),p(-t*.41,1)];
        b.quad(corners[0],corners[1],corners[2],corners[3]);
        if(depth)corners.forEach((a,j)=>edge(a,corners[(j+1)%4]));
      }
      return;
    }
    if(!k.font.data.glyphs[char])throw Error('Missing Qichang Ferry inscription '+char);
    const g=new ShapeGeometry(k.font.generateShapes(char,1),3);
    g.computeBoundingBox();
    const {min,max}=g.boundingBox!,pos=g.attributes.position,ix=g.index!;
    const w=Math.min(.89*pitch,h*(max.x-min.x)/(max.y-min.y)*1.09);
    const p=(j:number)=>at(w*((pos.getX(j)-min.x)/(max.x-min.x)-.5),h*((pos.getY(j)-min.y)/(max.y-min.y)-.5));
    const outline=new Map<string,[Vec3,Vec3]>();
    for(let j=0;j<ix.count;j+=3){
      const ids=[ix.getX(j),ix.getX(j+1),ix.getX(j+2)];
      const [a,c,d]=ids.map(p);
      if(Math.abs((c[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(c[1]-a[1]))<1.25e-7)continue;
      b.triangle(a,c,d);
      if(depth)ids.forEach((u,s)=>{
        const v=ids[(s+1)%3];
        if(!outline.delete(v+'/'+u))outline.set(u+'/'+v,[p(u),p(v)]);
      });
    }
    for(const [a,c] of outline.values())edge(a,c);
    g.dispose();
  });
}

export function badge(k:Terminal,x:number,y:number,z:number,w:number,face=1){
  const {m,batch}=k;
  const p=(u:number,v:number):Vec3=>[x+face*w*u,y+w*v,z];
  const red=batch(m.red),green=batch(m.teal);
  red.quad(p(-.055,-.238),p(.055,-.238),p(.055,.552),p(-.055,.552));
  red.quad(p(-.484,.331),p(.484,.331),p(.484,.433),p(-.484,.433));
  for(const s of sides){
    const path=[[.009,.24],[.41,.24],[.385,.109],[.278,-.099],[.117,-.214],[.117,-.065],[.215,.022],[.283,.133],[.009,.133]];
    // Polygon triangulation at the stem is kept separate from the two waves.
    const a=(u:number,v:number)=>p(s*u,v);
    const quad=(i:number,j:number,l:number,r:number)=>{
      const q=[i,j,l,r].map(n=>a(path[n][0],path[n][1]));
      if(s===1)q.reverse();
      red.quad(q[0],q[1],q[2],q[3]);
    };
    quad(0,1,7,8);quad(1,2,6,7);quad(2,3,5,6);
    if(s===1)red.triangle(a(.117,-.065),a(.117,-.214),a(.278,-.099));
    else red.triangle(a(.278,-.099),a(.117,-.214),a(.117,-.065));
  }
  for(let i=0;i<12;i++){
    const wave=(j:number,h:number)=>p(j/12-.5,-.386+.092*Math.abs(Math.sin(j*Math.PI/4))+h);
    green.quad(wave(i,-.083),wave(i+1,-.083),wave(i+1,0),wave(i,0));
  }
}

export function crown(k:Terminal){
  const {m,box,bar}=k;
  const y=roof+.338,z=21.563;
  for(let i=-3;i<=3;i++){
    const x=i*1.761;
    bar(m.zinc,[x,roof,z],[x,y+1.539,z],.054);
    bar(m.zinc,[x,roof,z-1.73],[x,y+1.421,z-.04],.056);
    box(m.iron,x,roof+.036,z-1.731,.34,.071,.196);
  }
  for(const t of [.119,.577,1.133])box(m.zinc,0,y+t,z,10.988,.038,.068);
  for(let i=0;i<3;i++)bar(m.navy,[-5.387+.283*i,y+.613,z+.071],[-5.099+.283*i,y+1.523,z+.071],.189,.11);
  word(k,m.navy,'上海交运',-2.652,y+1.033,z+.083,3.812,.848,.046);
  word(k,m.navy,'SHANGHAI JIAOYUN',-2.648,y+.27,z+.092,3.828,.23);
  word(k,m.navy,'上海轮渡',3.352,y+1.037,z+.083,3.891,.846,.046);
  word(k,m.navy,'SHANGHAI FERRY',3.351,y+.27,z+.092,3.835,.23);
  badge(k,.397,y+.919,z+.136,1.221);
  // A separate red and green ferry device stands in the open gable facing
  // the river. Its support is visible through the triangular aperture.
  for(const s of sides){
    for(const t of [3.14,8.674]){
      const x=s*10.193;
      const foot=t<4?10.179:s>0?8.196:10.763;
      bar(m.enamel,[x,foot,t],[x,11.69,t],.39,.414);
      bar(m.enamel,[x,11.54,t],[0,14.912,t],.46,.419);
      bar(m.zinc,[x*.92,11.63,t-.219],[0,14.671,t-.219],.051);
      bar(m.steel,[x*.895,11.416,t],[0,14.212,t],.147,.242);
    }
    for(const a of [.054,.48,.979]){
      const x=s*a*10.193,h=14.82-3.37*a;
      bar(m.enamel,[x,h,3.144],[x,h,8.685],.208,.244);
    }
    bar(m.iron,[s*.911,roof+.046,3.174],[s*.911,14.433,3.174],.104);
    bar(m.zinc,[s*.911,14.222,3.167],[s*.911,roof+.033,5.942],.084);
  }
  for(const h of [12.664,13.771,14.707])box(m.iron,0,h,2.856,3.129,.071,.076);
  badge(k,0,13.868,2.805,3.598,-1);
  badge(k,0,13.868,2.92,3.598);
}

export function portSign(k:Terminal) {
  const {m,box,batch}=k;
  const x=-.81,z=24.065;
  box(m.zinc,x,4.035,z,10.293,1.197,.167);
  box(m.blue,x,4.033,z+.089,10.242,1.16,.035);
  box(m.ochre,x,3.543,z+.109,10.249,.164,.021);
  box(m.enamel,-3.735,4.031,z+.121,1.69,1.156,.028);
  for(const s of sides){
    const panel=batch(m.enamel),cx=-3.735+s*.845;
    const p=(a:number):Vec3=>[cx+s*.213*(1-Math.cos(a)),4.384+.229*Math.sin(a),z+.136];
    const c:Vec3=[cx,4.613,z+.136];
    for(let j=0;j<5;j++){
      const a=p(j*Math.PI/10),b=p((j+1)*Math.PI/10);
      if(s===1)panel.triangle(c,a,b);else panel.triangle(c,b,a);
    }
  }
  badge(k,-3.735,4.024,z+.15,.937);
  word(k,m.enamel,'其昌栈渡口',.631,4.227,z+.115,4.064,.548,.049);
  word(k,m.enamel,'QI CHANG ZHAN PIER',.635,3.803,z+.117,3.427,.193,.021);
}
