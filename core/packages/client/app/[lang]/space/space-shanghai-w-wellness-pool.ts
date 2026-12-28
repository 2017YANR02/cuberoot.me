import * as THREE from 'three';
import { basin, holes } from './space-shanghai-w-wellness-basin';
import { letters, plant } from './space-shanghai-w-wellness-trim';
import { both, ceiling, endFit, endPool, poolY, west, type Wellness } from './space-shanghai-w-wellness-kit';

const pitch=.342,rise=poolY/9;

function shell(k:Wellness){
  const {m,slab,run,place,limit,bar,tube,coin}=k;
  // Keep both existing slabs intact. A ventilated plinth houses the basin
  // over the banquet hall. The two access flights are cut into the ends.
  const deck=run(endFit,endPool);
  slab(m.tile,[[west,endFit],...deck,[16.61,endPool],[16.61,endPool-pitch*8],
    [13.05,endPool-pitch*8],[13.05,endPool],[west,endPool]],.006,poolY-.006,holes);
  const width=limit(endFit)[0];
  for(const [a,b] of [[west,24.14],[27.63,width-.085]]){
    bar(m.wall,(a+b)*.5,ceiling*.5,endFit-.089,b-a,ceiling-.002,.178);
    bar(m.gold,(a+b)*.5,poolY+.101,endFit+.012,b-a,.19,.024);
    for(let i=0;i<(b-a)/.629-1;i++){
      const x=a+.426+i*.629;
      bar(i%3===1?m.silver:m.gold,x,3.398,endFit+.022,.041,3.011,.044);
    }
  }
  bar(m.wall,25.885,ceiling-.53,endFit-.088,3.49,1.06,.176);
  bar(m.wick,25.885,ceiling-1.068,endFit-.088,3.377,.019,.076);
  place(25.885,ceiling-.591,endFit-.196,Math.PI,()=>letters(k,'WET',0,0,0,.364));
  for(const [x,z,heading,w] of [[25.885,endFit,0,3.49],[14.83,endPool-8*pitch,Math.PI,3.56]]) {
    place(x,0,z,heading,()=>{
      for(let i=0;i<8;i++){
        const h=rise*(i+1),v=-(7.5-i)*pitch;
        bar(m.tile,0,h*.5+.002,v,w-.013,h-.004,pitch-.001);
        bar(m.carbon,0,h+.004,v-.098,w-.049,.008,.044);
        bar(m.wick,0,h-.041,v-.18,w-.167,.019,.019);
      }
      for(const side of both){
        const u=(w*.5-.092)*side;
        for(const i of [0,3,7]){
          const z=-(7.5-i)*pitch;
          coin(m.silver,u,rise*(i+1)+.426,z,.025,.856,8);
          coin(m.silver,u,rise*(i+1)+.028,z,.068,.056,8);
        }
        tube(m.silver,[[u,.841,-3.027],[u,.904,-2.989],[u,1.003,-2.636],
          [u,2.287,-.13],[u,2.428,.237],[u,2.428,.391],[u,1.572,.391]],.031,16);
      }
    });
  }
  for(const x of [13.083,16.577]){
    const z=endPool-pitch*4;
    bar(m.glass,x,poolY+.519,z,.023,.965,pitch*8);
    bar(m.silver,x,poolY+.04,z,.064,.079,pitch*8);
    bar(m.silver,x,poolY+1.031,z,.059,.061,pitch*8);
  }
}

function canopy(k:Wellness){
  const {m,bar,place,coin,spot}=k;
  // The original mall carries a garden over this bay. Keep its roof intact
  // and build the photographed amber suspended grid just below the soffit.
  const x=26.455,z=71.341;
  place(x,ceiling,z,0,()=>{
    for(const s of both) {
      bar(m.gold,0,-.411,s*5.931,27.722,.136,.212);
      bar(m.wick,0,-.338,s*5.78,27.373,.048,.059);
      bar(m.orange,0,-.207,s*5.621,27.36,.396,.119,-s*.24);
      bar(m.gold,s*13.773,-.409,0,.182,.139,11.673);
      bar(m.orange,s*13.582,-.199,0,.18,.363,11.118,0,s*.21);
      bar(m.wick,s*13.63,-.364,0,.067,.045,11.275);
    }
    for(let i=-8;i<=8;i++) {
      const u=i*1.681;
      bar(m.silver,u,-.164,0,.072,.308,11.223);
      bar(m.carbon,u,-.321,0,.066,.019,11.271);
      if(Math.abs(i)%3===1)bar(m.wick,u+.047,-.102,0,.044,.042,11.124);
    }
    for(let i=-4;i<=4;i++){
      const v=i*1.365;
      bar(m.gold,0,-.218,v,26.916,.113,.057);
      bar(m.silver,0,-.317,v,26.831,.019,.081);
    }
    for(let i=-8;i<8;i++)for(let j=-4;j<4;j++){
      const u=(i+.5)*1.681,v=(j+.5)*1.365;
      const glass=Math.abs(j+.5)<1.08;
      bar(glass?m.glass:m.tangerine,u,-.281,v,1.614,.024,1.312);
      if(glass)bar(m.plaster,u,-.027,v,1.593,.041,1.292);
    }
    for(const s of both){
      for(let i=0;i<5;i++) {
        const u=(i-2)*5.163;
        coin(m.silver,u,-.331,s*5.551,.086,.076,8);
        coin(m.wick,u,-.373,s*5.551,.062,.017,8);
      }
    }
  });
  for(const [u,v] of [[18.46,64.313],[25.89,64.313],[33.79,64.313],
    [18.767,77.982],[26.376,78.38],[31.921,78.2],[39.67,78.102],[20.347,80.668]])spot(u,v);
  for(const [u,v] of [[16.976,77.164],[22.895,77.713],[30.114,77.733],[36.975,77.264]]){
    const y=(ceiling+poolY)*.5;
    coin(m.mirror,u,y,v,.321,ceiling-poolY,18);
    coin(m.carbon,u,poolY+.091,v,.351,.176);
    coin(m.gold,u,poolY+.182,v,.357,.021);
    coin(m.gold,u,ceiling-.213,v,.419,.344);
    coin(m.wick,u,ceiling-.395,v,.399,.033);
  }
}

function lounger(k:Wellness,x:number,z:number,a:number) {
  const {m,place,bar,add,coin}=k;
  place(x,poolY,z,a,()=>{
    bar(m.carbon,0,.163,0,.793,.139,1.981);
    bar(m.silver,0,.226,-.412,.778,.109,1.209);
    bar(m.duvet,0,.304,-.403,.758,.101,1.212);
    bar(m.carbon,0,.474,.516,.786,.186,.954,-.626);
    bar(m.duvet,0,.573,.447,.742,.111,.923,-.626);
    bar(m.lemon,0,.784,.639,.552,.139,.292,-.626);
    for(const s of both){
      bar(m.silver,s*.362,.091,0,.049,.175,1.83);
      bar(m.gold,s*.409,.315,-.4,.027,.036,1.218);
      bar(m.gold,s*.408,.577,.541,.028,.036,1.029,-.626);
    }
    add(m.towel,new THREE.CylinderGeometry(.102,.102,.46,10).rotateZ(Math.PI*.5),.02,.454,-.678);
    coin(m.silver,.674,.212,.222,.031,.371,8);
    coin(m.piano,.674,.412,.222,.205,.047,10);
    coin(m.glass,.674,.516,.222,.042,.149,8,.033);
  });
}

export function indoorWet(k:Wellness) {
  shell(k);
  basin(k);
  canopy(k);
  for(const [x,z,a] of [[19.925,79.858,.069],[21.622,79.838,-.051],
    [32.814,78.919,-.171],[34.628,78.786,-.064],[36.35,78.622,.047],
    [12.943,68.771,1.571],[12.938,71.072,1.571],[40.325,69.277,-1.571],
    [40.372,71.329,-1.571]])lounger(k,x,z,a);
  for(const [x,z] of [[12.436,77.305],[17.761,81.233],[23.505,80.898],
    [37.666,79.237],[41.303,76.374],[40.43,65.57]])plant(k,x,poolY,z,1.1);
}
