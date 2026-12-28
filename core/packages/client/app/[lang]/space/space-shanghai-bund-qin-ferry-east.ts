import { localFace, type Face, type Plan } from './space-shanghai-block';
import { pair, rect, street, type FerryKit } from './space-shanghai-bund-qin-ferry-kit';

// The angular green and straw-coloured screen sits in the gap between the
// rounded terminal corner and the stone building at the foot of the ramp.
function foldedGlazing(k:FerryKit,f:Face,width:number) {
  const {m,batch,bar,plate}=k;
  const top=[11.465,11.995,12.291,11.91,12.218,12.291,11.657,11.472];
  const u=(i:number)=>width*(i/7-.5);
  const x=(i:number)=>width*[-.502,-.287,-.136,-.037,.024,.139,.277,.502][i];
  const point=(i:number,high:boolean)=>high?f(u(i),top[i],0):f(x(i),4.008,0);
  plate(m.dark,f,0,7.669,-.072,width,7.394,.129);
  for(let i=0;i<7;i++){
    const a=point(i,false),b=point(i+1,false),c=point(i+1,true),d=point(i,true);
    const middle=f(u(i)*.69+x(i)*.31,6.74+1.673*Math.sin(.876+i*1.24),.063);
    batch(m.iron).triangle(a,b,middle);
    batch(i===0||i===6?m.iron:m.teal).triangle(a,middle,d);
    batch(i%3===2?m.lime:m.teal).triangle(b,c,middle);
    batch(i%3===1?m.lime:m.teal).triangle(middle,c,d);
    batch(m.glass).quad(f(x(i),4.008,.081),f(x(i+1),4.008,.081),f(u(i+1),top[i+1],.081),f(u(i),top[i],.081));
    bar(m.dark,a,middle,.126);
    bar(m.dark,b,middle,.139);
    bar(m.dark,middle,d,.104);
    bar(m.dark,d,c,.117);
    bar(m.dark,a,d,.125);
    if(i===1||i===5)bar(m.dark,f(x(3),4.008,.139),d,.147);
    if(i===6)bar(m.dark,b,c,.131);
  }
  for(const t of pair)plate(m.dark,f,t*(width/2-.069),7.685,.017,.153,7.43,.211);
  plate(m.iron,f,0,4.02,.018,width,.18,.182);
}

function entranceScreen(k:FerryKit){
  const {m,slab,box,bar}=k;
  const a=7.887,b=12.257,c=-7.532,d=-.292;
  const w=b-a;
  const mid=(a+b)/2;
  for(const side of pair){
    foldedGlazing(k,localFace(mid,side>0?d:c,side>0?0:Math.PI),w);
    foldedGlazing(k,localFace(side>0?b:a,(c+d)*.5,-side*Math.PI/2),d-c);
  }
  slab(m.asphalt,rect(a,b,c,d),11.361,.166);
  slab(m.white,rect(a-.052,b+.048,c-.058,d+.039),4.004,.354);
  box(m.wall,11.564,1.986,-3.78,1.452,3.454,7.228);
  for(const z of [-6.935,-3.892,-.731]){
    box(m.wall,8.041,1.991,z,.391,3.472,.382);
    box(m.iron,8.041,.519,z,.42,.518,.41);
    box(m.white,10.016,3.576,z,4.243,.238,.38);
    bar(m.lamp,[9.49,3.421,z],[10.248,3.421,z],.114,.088);
  }
  slab(m.tile,rect(10.001,12.394,-7.79,.204),street,.426);
}

function serviceCanopy(k:FerryKit) {
  const {m,bar,box,slab}=k;
  // Way 1370140184 is tagged building=roof. Service way 1370138601
  // continues east below the canopy, with no solid wall across its axis.
  const plan:Plan=[[11.414,-22.439],[19.143,-22.255],[19.241,-7.739],[12.431,-7.682]];
  slab(m.white,plan,4.944,.29);
  slab(m.zinc,[[11.59,-22.29],[19.012,-22.102],[19.106,-7.869],[12.549,-7.824]],4.986,.049);
  slab(m.stone,[[11.397,-22.449],[19.149,-22.276],[19.248,-7.741],[12.424,-7.67],
    [12.394,-7.79],[11.279,-7.79],[11.279,-16.312]],street,.409);
  for(const z of [-21.893,-18.571,-12.036,-8.283]){
    const west=11.72+(z+22)*.069;
    for(const x of [west,18.78]){
      box(m.white,x,2.489,z,.358,4.469,.386);
      box(m.tile,x,.448,z,.409,.381,.424);
      box(m.white,x,4.417,z,.571,.453,.547);
    }
    box(m.wall,(west+18.78)/2,4.489,z,19.265-west,.392,.471);
    bar(m.lamp,[14.531,4.259,z],[16.642,4.259,z],.137,.087);
  }
  for(const side of pair){
    const a=side===1?19.109:11.58,b=side===1?19.182:12.548;
    bar(m.white,[a,4.761,-22.225],[b,4.761,-7.836],.231,.554);
    bar(m.zinc,[a,5.042,-22.225],[b,5.042,-7.836],.252,.055);
  }
  for(const z of [-18.947,-11.527]){
    for(let j=0;j<6;j++)box(m.zinc,14.486+.249*j,street+.009,z+.044*j,.162,.015,.022);
    for(const x of [13.078,17.88]){
      k.disk(m.iron,x,street+.342,z,.078,.692,.076,8);
      k.disk(m.steel,x,street+.676,z,.083,.047,.083,8);
      k.disk(m.amber,x,street+.527,z,.081,.083,.081,8);
    }
  }
}

export function eastPassage(k:FerryKit){
  entranceScreen(k);
  serviceCanopy(k);
}
