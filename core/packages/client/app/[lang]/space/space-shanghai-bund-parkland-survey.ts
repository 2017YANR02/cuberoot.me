import { between, length, localFace, planPoint, type Plan, type Point } from './space-shanghai-block';
import { lawnY, pathY, signs, tau, up, type Park } from './space-shanghai-bund-parkland-kit';

// Way 656626140 in the park survey frame. The delta to the 28 m parallel
// of the bundLanding quay is a granite apron, not more planted ground.
const seam:Plan=[
  [-227.064,50.179],[-57.737,53.62],[35.867,55.536],[207.76,54.105],
  [303.085,55.948],[372.164,53.507],[398.821,53.457],[445.248,60.005],[576.892,80.57],
];
const parkEdge:Plan=[
  [-160.283,49.588],[.159,55.191],[173.157,54.726],[286.897,54.577],
  [383.628,51.043],[400.325,51.839],[491.801,65.747],[566.98,78.718],
];
function ordinate(line:Plan,x:number) {
  let i=1;
  while(i<line.length-1&&line[i][0]<x)i++;
  const a=line[i-1],b=line[i];
  return between(a,b,(x-a[0])/(b[0]-a[0]))[1];
}
// The two adjacent lots have separately surveyed walkable entrances and
// boarding galleries. Only the halls and the terminal garden are cut out.
const terminal:Plan=[
  [-159.32,-25.4],[-156.34,-29.6],[-151.22,-32.46],[-121.5,-33.1],[-97.54,-32.28],
  [-77.81,-30.08],[-72.71,-24.8],[-71.59,-16.82],[-72.16,-11.74],[-76.43,-3.92],
  [-84.33,3.45],[-94.65,9.32],[-106.42,14.27],[-122.91,16.79],[-141.07,17.14],
  [-152.64,14.38],[-158.88,9.17],[-159.69,2.13],
];
const pierOne:Plan=[
  [-100.29,39.34],[-63.48,28.93],[-60.04,29.15],[-57.43,30.9],[-55.99,34.13],
  [-59.04,37.78],[-72.63,45.75],[-76.97,46.54],[-82.9,46.36],[-95.13,46.09],
  [-98.76,44.72],[-100.89,43.21],[-101.28,41.23],
];
const pierTwo:Plan=[
  [217.04,20.77],[218.56,26.02],[230,25.31],[227.91,27.48],[222.03,29.72],
  [218.96,34.53],[217.24,41.14],[219.67,43.31],[221.84,43.4],[226.19,42.28],
  [230.42,39.54],[235.53,37.59],[235.42,34.04],
  [237.49,30.48],[239.73,29.29],[240.53,26.53],[240.48,22.78],[238.03,20.05],[233.59,18.33],
];
const split=76;
const north:Point=[split,-96.885];
const leftEdge:Plan=[
  [-160.283,49.588],[-160.193,28.117],[-161.162,-38.108],[-112.426,-39.143],
  [-112.467,-49.698],[-73.171,-48.161],[-30.078,-46.91],[-33.144,-91.408],[64.247,-95.624],north,
];
const rightEdge:Plan=[
  north,[144.211,-104.201],[188.621,-109.86],[189.423,-99.273],[184.841,-97.81],
  [181.932,-95.213],[180.152,-91.962],[179.44,-89.088],[179.914,-84.757],[181.351,-81.74],
  [185.294,-78.63],[181.472,-71.812],[177.292,-73.04],[173.228,-64.563],[176.07,-44.349],
  [177.834,-35.075],[182.09,-26.603],[190.414,-18.288],[201.522,-9.304],[215.979,-.599],
  [224.632,3.327],[233.083,5.825],[242.283,7.685],[252.005,8.686],[375.558,-3.837],
  [462.329,12.251],[542.184,42.768],[574.353,40.667],[584.429,41.393],
  [584.032,63.272],[580.756,73.345],[576.038,77.405],[566.98,78.718],
];

export function ground(k:Park,east:boolean) {
  const {m,batch}=k;
  const edge=east?rightEdge:leftEdge;
  const holes=east?[pierTwo]:[pierOne,terminal];
  const x0=east?split:parkEdge[0][0],x1=east?560.7:split;
  const xs=[x0,...[...seam,...parkEdge].map(p=>p[0]).filter(x=>x>x0&&x<x1),x1].sort((a,b)=>a-b);
  const top:Plan=[],bottom:Plan=[];
  for(const x of xs) {
    const z=ordinate(seam,x);
    top.push([x,Math.min(ordinate(parkEdge,x),z-.211)]);
    bottom.push([x,z+.018]);
  }
  const points=[...edge,...top.slice(east?0:1).reverse()];
  k.surface(points,lawnY,m.lawn,holes);
  for(let i=1;i<edge.length;i++) {
    const a=edge[i-1],b=edge[i];
    batch(m.ink).quad(up(a,-.108),up(a,lawnY),up(b,lawnY),up(b,-.108));
  }
  // Keep the seam level just below the numbered gateway paths. End caps
  // at the common split are intentionally omitted on both halves.
  for(let i=1;i<top.length;i++) {
    const p=top[i-1],q=top[i],r=bottom[i],s=bottom[i-1];
    batch(m.slab).quad(up(p,.183),up(s,.183),up(r,.183),up(q,.183));
    batch(m.ink).quad(up(p,.062),up(p,.183),up(q,.183),up(q,.062));
  }
  return {points,holes};
}

// Numbering follows the 2021 Hongkou promenade access plan, running east.
// The short approaches meet the skew edge at both corners of the opening.
export function gate(k:Park,x:number,z:number,width:number) {
  const w=width/2,base=ordinate(seam,x);
  const left=ordinate(seam,x-w)+.019,right=ordinate(seam,x+w)+.019;
  k.slab([[x-w,z],[x+w,z],[x+w,right],[x-w,left]],.206,.153,k.m.walk);
  k.roads.push({center:[[x,z],[x,base]],width:w});
}

export function jog(k:Park,points:Plan) {
  const {m}=k;
  const height=pathY+.014;
  k.path(points,2.53,height,m.track,.139);
  for(const side of signs)k.strip(points,side*1.19-.018,side*1.19+.018,height+.0052,m.white);
  let station=8.4;
  for(let i=1;i<points.length;i++) {
    const p=points[i-1],q=points[i],d=length(p,q);
    while(station<d) {
      const [x,z]=between(p,q,station/d);
      const angle=Math.atan2(q[1]-p[1],q[0]-p[0]);
      for(const side of signs) {
        const f=localFace(x,z,angle+(side===1?0:Math.PI));
        const xy=(u:number,v:number)=>planPoint(f,u,v+.565);
        k.surface([xy(-.61,.041),xy(.24,.041),xy(.16,.197),xy(.61,0),
          xy(.16,-.197),xy(.24,-.041),xy(-.61,-.041)],height+.006,m.white);
        const runner:Plan=[
          [.075,-.226],[.151,-.194],[.212,-.119],[.309,-.183],[.353,-.118],[.195,-.019],
          [.117,-.093],[.044,.024],[.213,.114],[.229,.366],[.127,.366],[.118,.187],
          [-.061,.111],[-.182,.259],[-.415,.245],[-.415,.139],[-.233,.151],
          [-.111,-.023],[-.046,-.14],[-.155,-.123],[-.226,-.019],[-.295,-.064],[-.197,-.208],
        ];
        k.surface(runner.map(([x,z])=>xy(x-1.299,z)),height+.007,m.white);
        const head=Array.from({length:10},(_,i)=>xy(-1.124+.083*Math.cos(i*tau/10),-.31+.083*Math.sin(i*tau/10)));
        k.surface(head,height+.007,m.white);
      }
      station+=48.1;
    }
    station-=d;
  }
}
