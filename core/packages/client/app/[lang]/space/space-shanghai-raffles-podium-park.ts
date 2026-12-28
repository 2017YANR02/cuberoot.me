import { length, localFace, type Face, type Plan } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { bench, planeTree } from './space-shanghai-raffles-podium-arrivals';
import { courts, ellipse } from './space-shanghai-raffles-podium-atrium';
import { park, run, turn, type Podium } from './space-shanghai-raffles-podium-kit';

// The official 2023 aerial shows a football pitch and two padel courts in
// place of the long lawn visible in the architect's 2021 roof photograph.
// https://www.shhk.gov.cn/xwzx/002008/002008040/20230430/81f3eecb-354d-40bc-a9d9-5997612f9993.html
const turf=park+.105;

function sports(k:Podium) {
  const {m,mesh,box,face}=k;
  const white=mesh(m.ivory);
  function fencedCourt(f:Face,a:number,b:number,door:number,padel:boolean) {
    box(f,0,park+.052,0,2*a,.106,2*b,m.pitch);
    const sides=[
      [turn(f,0,b),a],[turn(f,0,-b,Math.PI),a],
      [turn(f,-a,0,Math.PI/2),b],[turn(f,a,0,-Math.PI/2),b],
    ] as const;
    const high=padel?3.246:4.719;
    sides.forEach(([edge,w],i)=>{
      const intervals=i===0?[[-w,door-1.031],[door+1.031,w]]:[[-w,w]];
      for(const [l,r] of intervals) {
        if(padel)face(edge,l,r,turf,turf+2.499,0,m.guard);
        const low=padel?2.499:0;
        face(edge,l,r,turf+low,turf+high,0,m.net,r-l,high-low);
        const n=Math.max(1,Math.round((r-l)/(padel?3.717:5.913)));
        for(let j=0;j<=n;j++){
          const v=l+.052+(r-l-.104)*j/n;
          mesh(m.steel).strut(edge(v,park),edge(v,turf+high),.097);
        }
      }
      box(edge,0,turf+high,0,w*2,.098,.105,m.steel);
      if(padel)box(edge,0,turf+2.499,0,w*2,.055,.061,m.steel);
    });
    function paint(x:number,z:number,w:number,d:number) {
      const y=turf+.005;
      white.quad(f(x-w/2,y,z-d/2),f(x-w/2,y,z+d/2),f(x+w/2,y,z+d/2),f(x+w/2,y,z-d/2));
    }
    for(const s of [-1,1]) {
      paint(0,s*(b-.289),2*a-.514,.118);
      paint(s*(a-.289),0,.118,2*b-.674);
      if(padel) {
        paint(0,s*6.928,2*a-.66,.092);
        box(f,s*(a-.188),turf+.539,0,.091,1.078,.102,m.graphite);
      } else {
        paint(s*(a-6.814),0,.111,11.101);
        for(const u of [-1,1])paint(s*(a-3.588),u*5.53,6.513,.099);
        const goal=turn(f,s*(a-1.32),0,-s*Math.PI/2);
        white.chain([goal(-1.51,turf),goal(-1.51,turf+2.059),goal(1.51,turf+2.059),goal(1.51,turf)],.092);
        for(const u of [-1,1])white.strut(goal(u*1.51,turf+2.059),goal(u*1.51,turf,-1.158),.096);
        mesh(m.net).quad(goal(-1.51,turf+2.059),goal(-1.51,turf,-1.158),
          goal(1.51,turf,-1.158),goal(1.51,turf+2.059),0,2.363,3.02,0);
      }
    }
    if(padel) {
      paint(0,0,.094,13.777);
      face(f,-a+.145,a-.145,turf,turf+.938,0,m.net,2*a-.29,.938);
      box(f,0,turf+.944,0,2*a-.309,.045,.06,m.ivory);
    } else {
      paint(0,0,.117,2*b-.64);
      const ring=(i:number,r:number)=>f(r*Math.cos(i*Math.PI/14),turf+.009,r*Math.sin(i*Math.PI/14));
      for(let i=0;i<28;i++)white.quad(ring(i,3.271),ring(i,3.167),ring(i+1,3.167),ring(i+1,3.271));
      for(const s of [-1,1])for(const x of [-19.32,3.33,19.32]){
        const z=(b+.14)*s;
        box(f,x,turf+2.832,z,.147,5.721,.15,m.graphite);
        box(f,x,turf+5.694,z,.939,.391,.214,m.graphite);
        box(f,x,turf+5.696,z-s*.124,.871,.321,.051,m.opal);
      }
    }
  }
  fencedCourt(localFace(6.392,-50.88,-.022),22.837,10.991,0,false);
  for(const x of [38.025,51.073])fencedCourt(localFace(x,-51.4,-.023),5.113,10.231,.013,true);
}

function cloudSwing(k:Podium) {
  const {m,box,mesh,text}=k;
  const f=localFace(-30.122,-49.161,.118);
  const shell=mesh(m.ivory),rope=mesh(m.honey);
  // Lobed white canopy built up from transverse sections. The side frames
  // carry a steel beam and two independent pairs of yellow ropes.
  const sections=[
    [-2.339,.031],[-2.247,.332],[-2.044,.551],[-1.758,.667],[-1.362,.613],
    [-1.047,.823],[-.791,.893],[-.466,.809],[-.142,.902],[.172,.979],[.508,.923],
    [.866,.717],[1.186,.788],[1.525,.783],[1.913,.657],[2.162,.438],[2.328,.017],
  ];
  function skin(i:number,j:number) {
    const [x,r]=sections[i],t=j*Math.PI/6;
    return f(x,turf+3.817+r*Math.cos(t),r*Math.sin(t));
  }
  for(let i=1;i<sections.length;i++)for(let j=0;j<12;j++){
    shell.quad(skin(i-1,j),skin(i-1,j+1),skin(i,j+1),skin(i,j));
    if(i===1)shell.triangle(skin(0,j+1),skin(0,j),f(sections[0][0],turf+3.817));
    if(i===sections.length-1)shell.triangle(skin(i,j),skin(i,j+1),f(sections[i][0],turf+3.817));
  }
  // Project the small park mark onto the same facets as the canopy.
  const name=labels.rafflesCityBund.slice(-3,-1)+labels.bundPark.slice(-2);
  const print:Face=(x,y,z=0)=>{
    const j=sections.findIndex(q=>q[0]>=x);
    const [u,r]=sections[j-1],[v,h]=sections[j];
    const depth=r+(h-r)*(x-u)/(v-u)-Math.abs(y-turf-3.817)*Math.tan(Math.PI/12);
    return f(x,y,depth+z);
  };
  text(print,name,-.118,turf+3.817,.019,1.129,.234,m.graphite);
  box(f,0,turf+3.203,0,3.632,.13,.143,m.steel);
  for(const side of [-1,1]) {
    const x=side*1.791;
    shell.strut(f(x,turf+2.592),f(x,turf+3.484),.121,8);
    shell.strut(f(x,turf+.967,-.636),f(x,turf+.967,.636),.056);
    for(const sign of [-1,1]){
      shell.strut(f(x,turf,1.033*sign),f(x,turf+2.664),.099,6);
      box(f,x,turf+.026,sign*1.036,.282,.061,.25,m.steel);
      const u=side*.695+sign*.371;
      rope.strut(f(u,turf+.517),f(u,turf+3.188),.027);
      box(f,u,turf+2.864,0,.096,.192,.097,m.steel);
      for(const v of [-1,1])shell.strut(f(u,turf+.537),f(u,turf+.461,v*.166),.023);
    }
    box(f,side*.695,turf+.448,0,.823,.065,.369,m.ivory);
  }
  const sign=turn(f,.367,-3.911,-.057);
  for(let i=-1;i<2;i++) {
    const x=i*2.417;
    box(sign,x,turf+1.866,0,2.297,3.728,.143,i===0?m.ivory:m.mint);
    for(let j=0;j<3;j++)text(sign,['RA','FFL','ES'][j],x+.297*(j%2?1:-1),turf+3.039-j*.844,
      .079,1.223,.623,i===0?m.mint:m.ivory);
    text(sign,'PARK',x,turf+.479,.081,1.455,.38,i===0?m.mint:m.ivory);
  }
  for(const side of [-1,1]){
    const b=turn(f,side*3.912,1.673,side*.34);
    box(b,0,turf+.244,0,1.918,.498,.606,m.ivory);
    if(side<0) {
      text(b,name,-.201,turf+.241,.309,.928,.205,m.graphite);
    } else {
      text(b,'RAFFLES PARK',0,turf+.237,.307,1.397,.148,m.graphite);
    }
  }
  box(f,0,turf+.169,-3.513,7.516,.365,.537,m.leaves);
}

// Planting is cut around the actual rooflight rims so nothing seals a well.
function garden(k:Podium) {
  const {g,m,box}=k;
  const beds:Plan[]=[
    [[-25,-19],[-12,-25],[9,-24],[18,-16],[19,-8],[11,3],[2,4.71],[-12,4.4],[-23,-3]],
    [[-22,42],[-7,32],[10,34],[13,43],[4,58],[-14,64],[-24,57]],
    [[49,-20],[52,-31],[80,-57],[95,-43],[80,-14],[66,-7],[56,-11]],
    [[-79,-46],[-63,-48],[-54,-44],[-50,-34],[-57,-25.4],[-75,-25.4],[-80,-33]],
    [[13.58,35.2],[31,31.2],[37.3,40.4],[34.7,53.81],[10,56.2],[15,44.3]],
    [[33.46,29.6],[40.2,19.8],[51,17.3],[52.6,25],[49.435,30.971],[44.1,35.9],[37.71,37.1]],
    [[47,9],[53,-8.5],[71,-4.8],[56.69,13.4],[49.22,14.36]],
  ];
  for(const [i,points] of beds.entries()){
    const rim=ellipse(courts[i],.713);
    g.extrude({points,holes:[rim]},park,.223,i%2?m.turf:m.leaves);
  }
  // The long peripheral hedges step back at the two office returns.
  const border:Plan[]=[
    [[-87,-60],[-81,-66.9],[-53,-67],[-52,-61],[-68,-60],[-75,-53],[-81,-52]],
    [[-96,-38],[-93,-42],[-83,-35],[-83,-21],[-95,-29]],
    [[-52,-20],[-42,-21],[-33,-13],[-34,1],[-48,-9]],
    [[-24,67],[-15,65],[8,59],[27,59],[27,67],[10,67],[1,75],[-22,74]],
    [[31,58],[38,52],[51,56],[57,63],[49,77],[32,76]],
    [[86.5,-13],[91.5,-29],[99,-32],[99,-18],[85,-2],[80,-6]],
    [[64,-59],[63,-69],[71,-69],[90,-60],[95,-53],[93,-47],[81,-59]],
    [[18,30],[32,25],[32,28],[26,31],[17,32]],
  ];
  for(const [i,points] of border.entries()) {
    g.extrude({points},park,.366,i%3===0?m.turf:m.leaves);
    const a=points[0],b=points[1];
    const w=length(a,b);
    box(run(a,b),0,park+.184,0,w,.376,.213,m.ivory);
  }
  const lawn:Plan=[[-48,-55.19],[-45.88,-60.842],[-19.33,-61.17],[-18.954,-35.41],
    [-26.799,-32.681],[-34.186,-37.253],[-41.622,-37.17]];
  g.extrude({points:lawn},park,.105,m.turf);
  for(const [i,[x,z,heading,w]] of [
    [-17.38,7.48,-2.897,4.91],[17.831,-23.522,-.71,3.571],[-28.372,-17.214,1.259,3.337],
    [-9.228,30.421,-.618,4.15],[-52.92,-23.15,-.51,4.29],[49.773,-32.369,.627,3.94],
  ].entries()) {
    const f=localFace(x,z,heading);
    bench(k,f,park,w);
    const t=turn(f,w*.5+1.412,0);
    box(t,0,park+.253,0,2.065,.507,2.044,m.limestone);
    box(t,0,park+.569,0,1.818,.184,1.815,m.leaves);
    planeTree(k,t,park+.535,3.019+(i%2)*.644,i);
  }
  for(let j=0;j<7;j++) {
    const f=localFace(-25.6+j*4.705,-28.82,.017);
    box(f,0,park+.396,0,.134,.779,.132,m.graphite);
    box(f,0,park+.754,0,.154,.126,.16,m.opal);
  }
}

function roofPlant(k:Podium) {
  const {m,box,mesh}=k;
  const f=localFace(3.764,-65.979,-.023);
  box(f,0,park+.423,0,95.384,.842,5.761,m.louvre);
  box(f,0,park+.871,0,95.172,.125,5.623,m.steel);
  for(let i=0;i<14;i++){
    const x=(i-6.5)*6.784;
    box(f,x,park+1.325,0,6.511,.931,4.415,m.louvre);
    for(const d of [-1.531,1.531]) {
      const point=(j:number,r:number)=>f(x+d+Math.cos(j*Math.PI/6)*r,park+1.813,r*Math.sin(j*Math.PI/6));
      for(let j=0;j<12;j++)mesh(m.graphite).triangle(point(j,1.193),point(j,0),point(j+1,1.193));
    }
  }
  // Low parapet below the folded upper facades and their maintenance caps.
  const edges=[...k.p.slice(26),k.p[0]];
  for(let i=0;i<10;i++) {
    if(i===4||i===5)continue;
    const a=edges[i],b=edges[i+1];
    box(run(a,b),0,park+.614,-.239,length(a,b),1.228,.472,m.graphite);
  }
}

export function roofPark(k:Podium) {
  garden(k);
  roofPlant(k);
  sports(k);
  cloudSwing(k);
}
