import type { Face, Point } from './space-shanghai-block';
import { both, frame, seq, TAU, type Hotel } from './space-shanghai-expo-intercontinental-kit';

// The two approach lanes are ways 204303346 and 204303347. Keep all
// jets and metalwork in the median between them, clear of the drop-off.
export function expoArrival(h:Hotel) {
  const {A,box,m,drum,bar,deck,batch}=h;
  const pool=frame(A,4.52,10.826,-.009);
  box(pool,0,.091,0,10.97,.21,1.882,m.night);
  deck(pool,-5.421,5.421,-.876,.876,.223,m.pool);
  for(const s of both){
    box(pool,0,.197,s*.896,10.981,.146,.118,m.storm);
    box(pool,s*5.427,.197,0,.124,.141,1.787,m.storm);
    box(pool,0,.212,s*.959,10.897,.046,.018,m.chrome);
    for(const i of seq(14)){
      const x=s*(1.77+i*.245);
      const height=.31+.58*Math.sin(Math.PI*(i+1)/15)**2;
      const z=s*.32;
      drum(pool,x,.253,z,.039,.061,m.chrome,6);
      bar(pool(x,.266,z),pool(x-.044*s,height,z-.025),.023,m.clear,5);
      bar(pool(x,.284,z+.031),pool(x-.046*s,height-.009,z-.005),.011,m.chrome);
    }
  }
  drum(pool,0,.457,0,.181,.512,m.zinc,14);
  drum(pool,0,.291,0,.348,.163,m.chrome,16);
  // Narrow bent stainless bands twist on a closed diamond-like axis.
  // Their real slots let the canopy, lanterns and water show through.
  const strip=(t:number,u:number)=>{
    const r=1.61+.83*u*Math.sin(2*t);
    return pool(
      r*Math.sin(t)*(.90+.1*Math.sin(t)**2),
      2.28+1.663*Math.cos(t)+u*.67*Math.sin(2*t)*Math.cos(t),
      .12*Math.sin(2*t)+.72*u*Math.cos(2*t)
    );
  };
  for(const i of seq(27)){
    const u=i/13-1;
    for(const j of seq(32)){
      const a=j*TAU/32,b=(j+1)*TAU/32;
      batch(i===0||i===26?m.zinc:m.chrome).quad(strip(a,u-.019),strip(b,u-.019),strip(b,u+.019),strip(a,u+.019));
    }
  }
  for(const s of both){
    pine(h,A,s*5.586,-2.77);
    for(const j of seq(5)){
      const x=s*(8.2+j*2.572);
      drum(A,x,.34,1.191,.104,.688,m.storm,10);
      drum(A,x,.686,1.191,.107,.088,m.brass,10);
      drum(A,x,.736,1.191,.084,.026,m.glow,10);
    }
  }
}

function pine(h:Hotel,f:Face,x:number,z:number) {
  const {m,box,bar,oval,turn}=h;
  const base=frame(f,x,z);
  box(base,0,.344,0,1.372,.718,1.143,m.storm);
  box(base,0,.714,0,1.405,.066,1.148,m.night);
  turn(base,0,0,[[.125,.708],[.115,1.13],[.059,2.47]],m.wood,7);
  const branches:Point[]=[[-.46,1.19],[.534,1.447],[-.22,1.76],[.181,2.04],[-.11,2.346],[.038,2.536]];
  for(const [i,[a,b]] of branches.entries()){
    const t=.196*Math.sin(i*2.8);
    bar(base(0,b-.292,0),base(a,b,t),.074,m.wood,6);
    const span=.517-i*.039;
    oval(base,a,b,t,span,.163,span*.86,m.leaf,8,4);
  }
}
