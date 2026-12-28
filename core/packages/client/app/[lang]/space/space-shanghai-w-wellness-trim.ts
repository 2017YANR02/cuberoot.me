import * as THREE from 'three';
import type { Plan } from './space-shanghai-block';
import { both, type Wellness } from './space-shanghai-w-wellness-kit';

// Individual thin, bent light bars on the entry fascia.
const strokes: Record<string,Plan[]> = {
  F:[[[.76,1],[0,1],[0,0]],[[0,.53],[.56,.53]]],
  I:[[[.36,1],[.36,0]]],
  T:[[[0,1],[.82,1]],[[.41,1],[.41,0]]],
  W:[[[0,1],[.191,0],[.435,.71],[.679,0],[.872,1]]],
  E:[[[.72,1],[0,1],[0,0],[.72,0]],[[0,.53],[.56,.53]]],
  A:[[[0,0],[.379,1],[.758,0]],[[.164,.362],[.592,.362]]],
  Y:[[[0,1],[.398,.423],[.799,1]],[[.398,.423],[.398,0]]],
};
export function letters({bar,m}:Wellness,word:'FIT'|'WET'|'AWAY',x:number,y:number,z:number,h:number) {
  [...word].forEach((ch,i)=>{
    const at=x+(i-(word.length-1)/2)*1.054*h;
    for(const path of strokes[ch]){
      for(let j=1;j<path.length;j++){
        const [a,b]=path[j-1],[c,d]=path[j];
        bar(m.wick,at+((a+c)*.5-.396)*h,y+((b+d)*.5-.5)*h,z,
          (Math.hypot(c-a,d-b)+.026)*h,.067*h,.036,0,Math.atan2(d-b,c-a));
      }
    }
  });
}

export function plant({m,turn,coin,add}:Wellness,x:number,y:number,z:number,size=1) {
  turn(m.plaster,x,y,z,[[.177,0],[.264,.406],[.262,.449],[.241,.449],[.236,.386]],1,12);
  coin(m.carbon,x,y+.379,z,.235,.031,10);
  coin(m.gold,x,y+.061,z,.192,.062,12,.177);
  for(let i=0;i<13;i++){
    const heading=2.39996*i,l=size*(.371+.111*(i%4)),h=size*(.331+.137*((i+2)%5));
    const p=[0,0,0,l*.311,h*.747,-.069,l*.601,h*.855,0,
      l*.311,h*.747,.069,l,h*.671,0,l*.593,h*.93,.009];
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,.35,0,.56,.5,.33,1,1,1,.572,.53],2));
    geo.setIndex([0,1,2,0,2,3,1,4,2,3,2,4, 0,5,1,0,3,5,1,5,4,3,4,5]);
    geo.computeVertexNormals();
    add(m.leaf,geo.rotateY(heading),x,y+.404,z);
  }
}

export function drinkStation(k:Wellness,x:number,z:number,heading:number) {
  const {m,place,bar,coin,ring}=k;
  place(x,0,z,heading,()=>{
    bar(m.piano,0,.517,0,2.513,1.034,.719);
    bar(m.silver,0,1.039,0,2.62,.056,.754);
    for(const side of both){
      bar(m.wall,.592*side,.543,.371,1.15,.91,.063);
      for(let i=-4;i<=4;i++)bar(m.gold,.592*side+i*.116,.542,.41,.022,.887,.027);
    }
    for(let i=0;i<2;i++){
      const x=-.802+i*.492;
      coin(m.piano,x,1.173,0,.186,.205,12,.2);
      coin(i?m.tangerine:m.lemon,x,1.431,0,.174,.315);
      coin(m.glass,x,1.465,0,.181,.407);
      coin(m.silver,x,1.681,0,.184,.035);
      coin(m.piano,x,1.715,0,.035,.047);
      bar(m.silver,x,1.292,.186,.051,.041,.108);
      bar(m.silver,x,1.268,.227,.023,.05,.025);
    }
    for(let i=0;i<3;i++){
      const x=.074+.129*i;
      coin(m.plaster,x,1.178,0,.053,.211,10,.041);
      for(let j=0;j<3;j++)ring(m.silver,x,1.244+.021*j,0,.052,.003,.052,false,10);
    }
    for(let i=0;i<4;i++) bar(m.duvet,.813,1.106+i*.081,.014,.394,.078,.293);
  });
}
