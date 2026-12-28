import * as THREE from 'three';
import type { Plan, Point } from './space-shanghai-block';
import { sides, pi, type Kit } from './space-shanghai-shangri-lobby-kit';

// Two original silk landscapes on the tall end walls. The motifs are
// drawn in metres, directly on the framed silk, with no photographic maps.
function landscape(k: Kit, season: number) {
  const {m, box, add, triangle} = k;
  const w=5.63,h=7.868;
  box(m.walnut,0,h/2,-.305,w+.95,h+.369,.618);
  box(m.linen,0,h/2,.03,w+.093,h+.066,.075);
  for (const s of sides) {
    box(m.gold,s*(w*.5+.058),h/2,.069,.097,h+.111,.085);
    box(m.bronze,s*(w*.5+.213),h/2,.025,.201,h+.228,.102);
    box(m.glow,s*(w*.5+.534),h/2,-.298,.116,h+.053,.509);
    box(m.gold,0,h/2+s*h*.5,.084,w+.097,.094,.04);
    for (let j=0;j<17;j++) {
      const x=s*(w*.5+.219);
      const y=.228+.462*j;
      triangle(m.gold,[[x-.078,y,.09],[x,y-.114,.09],[x+.078,y,.09],[x,y+.114,.09]],[0,1,2,0,2,3]);
    }
  }
  const patch = (mat:THREE.Material,points:Plan,depth:number) => {
    const shape = new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
    add(mat,new THREE.ShapeGeometry(shape),0,0,depth);
  };
  const ellipse = (mat:THREE.Material,x:number,y:number,z:number,rx:number,ry:number,n=9) =>
    add(mat,new THREE.CircleGeometry(1,n).scale(rx,ry,1),x,y,z);
  const stroke = (mat:THREE.Material,a:Point,b:Point,width:number,depth:number) => {
    const [x,y]=a,[u,v]=b,t=Math.atan2(v-y,u-x);
    const r=width*Math.sin(t),s=width*Math.cos(t);
    patch(mat,[[x+r,y-s],[u+r*.42,v-s*.42],[u-r*.42,v+s*.42],[x-r,y+s]],depth);
  };
  const rand = (j:number) => .5+.5*Math.sin(j*3.3+.413*Math.cos(j*9.31));
  ellipse(season>0?m.ochre:m.garnet,1.19*season,6.68,.086,.461,.461,26);
  for(let i=0;i<6;i++) {
    const x=season*(.96+.078*i);
    stroke(m.linen,[x-.577,6.547-.078*i],[x+.812,6.56-.074*i],.039,.091);
  }
  for(let j=0;j<5;j++) {
    const mat=[m.grey,m.inkWash,m.olive,m.aqua,m.shale][j];
    const peak=-season*(j%2===0?-1:1);
    const top:Plan=Array.from({length:53},(_,i)=>{
      const x=w*(i/52-.5),a=x*peak;
      const valley=Math.pow((a+2.837)/5.684,1.123);
      const ridge=5.131-1.089*j+valley*(1.386+.522*j);
      const edge=Math.sin(3.23*x+j)*.192+.173*rand(x*9+j)+Math.cos(x*5.54+j*1.718)*.414;
      return [x,ridge+edge];
    });
    const z=.103+j*.012;
    patch(mat,[[-w*.5,0],...top,[w*.5,0]],z);
    for (let i=2;i<49;i+=3) {
      const [x,y]=top[i];
      const bottom=Math.max(.236,y-.68-.9*rand(i+j));
      const d=Math.max(-2.72,Math.min(2.72,x-.164*peak));
      stroke(j<3?m.linen:m.grey,[x,y-.05],[d,bottom],.023+rand(i)*.038,z+.003);
    }
  }
  // Mist, falls and a narrow sweep of water below the dark foreground ridge.
  for(let i=0;i<3;i++) {
    const x=-season*(1.897+.053*i);
    stroke(m.satin,[x,3.08-.078*i],[x-.049,.799+.05*i],.027,.168);
  }
  const lake:Plan=[[-2.798,.085],[-2.798,.592],[-1.722,.723],[-1.14,.978],[-.455,.852],
    [.41,1.04],[1.48,.696],[2.803,.866],[2.803,.081]];
  patch(m.inkWash,lake,.178);
  for(let j=0;j<11;j++) {
    const x=-1.979+rand(j*1.49)*3.48;
    stroke(m.satin,[x,.176+.052*j],[x+.736,.178+.051*j],.011,.184);
  }
  // The broken silhouette of a pine leans across the open sky.
  const side=season;
  const b:Plan=[[2.62,.57],[2.12,2.37],[2.26,3.56],[1.682,4.536],[1.783,5.076],[1.21,5.98],[.467,6.086]];
  const trunk=b.map(([x,y]): Point=>[side*x,y]);
  for(let j=1;j<trunk.length;j++) {
    const a=trunk[j-1], p=trunk[j];
    stroke(m.walnut,a,p,.139-.016*j,.195);
    if (j<2) continue;
    const tip:Point=[p[0]-side*(.545+.528*rand(j)),p[1]+.282];
    stroke(m.shale,p,tip,.058,.199);
    for(let i=0;i<10;i++) {
      const x=tip[0]+side*(.793*rand(i+j*9)-.395),y=tip[1]+.207*rand(i+j)-.121;
      ellipse(i%4===0 ? m.leaf : m.shale,x,y,.206+.002*i,.093+.153*rand(i),.105,7);
    }
  }
  for(let i=0;i<3;i++) {
    const x=-season*(.17+.378*i),y=6.701+.273*i;
    stroke(m.shale,[x,y],[x-.108,y+.079],.019,.24);
    stroke(m.shale,[x,y],[x+.089,y+.063],.017,.239);
  }
  box(m.garnet,-2.29,1.018,.214,.21,.276,.013);
  for (let i=0;i<3;i++) box(m.linen,-2.346+.045*i,1.013,.229,.016,.176-.036*i,.021);
}

export function art(k:Kit,{arc}:{arc:Plan}) {
  for(const s of sides) {
    const z=arc[s===1?6:0][1]-.739*s;
    k.place(-7.732,1.729,z,s===1?pi:0,()=>landscape(k,s));
    k.box(k.m.walnut,-7.719,1.131,z,6.966,.701,1.27);
    k.box(k.m.gold,-7.719,1.494,z,7.052,.045,1.33);
    k.box(k.m.shale,-7.719,1.561,z,7.086,.096,1.373);
    for (const t of sides) {
      k.turn(k.m.olive,-7.719+t*2.353,1.611,z-s*.404,
        [[.117,0],[.13,.045],[.211,.33],[.194,.432],[.095,.528],[.076,.684],[.112,.719]],1,10);
    }
  }
}
