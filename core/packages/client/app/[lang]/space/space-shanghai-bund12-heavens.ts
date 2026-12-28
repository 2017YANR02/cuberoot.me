import * as THREE from 'three';
import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { inlay, type Inlay } from './space-shanghai-bund12-inlay';
import { centre, oct, series, sides, tau, type Kit, type Mat } from './space-shanghai-bund12-kit';

const radius=6.669, rise=6.31, base=13.502, cap=.929;
const ringRadius=(t:number)=>radius*Math.cos(t);
const level=(t:number)=>base+rise*Math.sin(t);
const rosette=ringRadius(cap);
const facets=96;

function sky(k:Kit) {
  const {m,g}=k;
  const fields=new Map<Mat,number[]>();
  const point=(i:number,t:number):Vec3=>{
    const a=(i%facets)*tau/facets,r=ringRadius(t);
    return [r*Math.sin(a),level(t),centre+r*Math.cos(a)];
  };
  function course(lower:number, upper:number, mat:Mat, alternate?:Mat, pitch=1) {
    for(let i=0;i<facets;i++) {
      const q=alternate && Math.floor(i/pitch)%2 ? alternate : mat;
      const batch=fields.get(q)??[];
      const a=point(i,lower),b=point(i+1,lower),c=point(i,upper),d=point(i+1,upper);
      batch.push(...a,...c,...b,...c,...d,...b);
      fields.set(q,batch);
    }
  }
  course(0,.029,m.deep);
  course(.029,.054,m.aureate);
  course(.054,.094,m.ink,m.ochre,2);
  course(.094,.113,m.cream);
  course(.113,.162,m.red,m.aureate,4);
  course(.162,.181,m.ink);
  course(.181,.202,m.ochre);
  for(let j=0;j<5;j++)course(.202+.063*j,.202+.063*(j+1),m.blue,m.leaf,8);
  course(.517,.536,m.ochre);
  course(.536,.555,m.ink);
  course(.555,.573,m.aureate);
  course(.573,.641,m.red,m.deep,6);
  course(.641,.673,m.cream);
  course(.673,.703,m.ink);
  for(let j=0;j<5;j++)course(.703+.035*j,.703+.035*(j+1),m.ochre,m.aureate,2);
  course(.878,.902,m.cream);
  course(.902,cap,m.ink);
  for (const [mat,points] of fields) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(points.length*2/3),2));
    geo.computeVertexNormals();
    g.add(geo,mat);
  }
}

function badge(k:Kit,j:number) {
  const {m}=k, theta=.358, p=k.radial((j+.5)*tau/12,ringRadius(theta));
  // The circular plaques lie tangent to their individual zodiac panels.
  // Lift the edges inside the chords of the vault rather than painting a
  // coplanar second surface over the curved glass.
  const sine=Math.sin(theta),cosine=Math.cos(theta);
  const a=inlay(k,(x,y,d)=>p.pos(x*.01,level(theta)+.01*y*cosine-(.109+d*.003)*sine,
    .01*y*sine+(.109+d*.003)*cosine));
  const {stroke,spot,fill}=a;
  spot(m.aureate,0,0,0,79,79,32);
  spot(m.ink,1,0,0,74,74,32);
  spot(m.cream,2,0,0,66,66,32);
  spot(m.red,3,0,0,60,60,32);
  for(const s of sides) {
    fill(m.ochre,0,[s*83,0],[s*102,8],[s*115,0],[s*102,-8]);
    spot(m.cream,2,s*101,0,3,3,6);
  }
  const line=(...pts:Point[])=>stroke(m.cream,4,6,...pts);
  const arc=(x:number,y:number,r:number,from:number,to:number,n=10)=>
    series(n+1).map((i):Point=>[x+r*Math.cos(from+(to-from)*i/n),y+r*Math.sin(from+(to-from)*i/n)]);
  switch(j) {
    case 0: // Aquarius.
      for(const h of [10,-12])line([-41,h],[-26,h+11],[-12,h],[3,h+11],[17,h],[31,h+11],[43,h]);
      break;
    case 1:
      for(const s of sides)line([33*s,35],[19*s,21],[14*s,0],[19*s,-21],[33*s,-35]);
      line([-35,0],[35,0]);
      break;
    case 2:
      line([0,-34],[0,5]);
      for(const s of sides)line([0,5],[9*s,25],[21*s,33],[31*s,29],[36*s,18],[33*s,7],[25*s,4]);
      break;
    case 3:
      line(...arc(0,-9,22,0,tau,18));
      line([-32,31],[-18,16],[0,13],[18,16],[32,31]);
      break;
    case 4:
      for(const s of sides) {
        line([-30,34*s],[-12,28*s],[12,28*s],[30,34*s]);
        line([-14*s,-28],[-14*s,28]);
      }
      break;
    case 5:
      for(const s of sides){
        stroke(m.cream,4,6,...arc(19*s,9*s,11,0,tau,12));
        line([-29*s,17*s],[-11*s,25*s],[12*s,24*s],[22*s,20*s]);
      }
      break;
    case 6:
      line(...arc(-23,-8,12,0,tau,12));
      line([-11,-9],[-17,11],[-14,28],[-3,36],[12,30],[14,19],[7,-12],[11,-30],[24,-34],[32,-26]);
      break;
    case 7:
      line([-39,21],[-33,27],[-25,22],[-25,-25]);
      line([-25,16],[-14,26],[-7,17],[-7,-23]);
      line([-7,16],[6,26],[13,18],[13,-17],[30,-31]);
      line([13,-1],[29,12],[36,8],[33,-11],[10,-32]);
      break;
    case 8:
      line([-35,-8],[-16,-8],[-23,8],[-17,21],[0,27],[17,21],[23,8],[16,-8],[35,-8]);
      line([-36,-22],[36,-22]);
      break;
    case 9:
      line([-36,22],[-29,29],[-22,22],[-22,-22]);
      line([-22,15],[-12,25],[-4,17],[-4,-22]);
      line([-4,15],[7,25],[15,17],[15,-18],[24,-26],[37,-17]);
      fill(m.cream,5,[27,-15],[41,-11],[38,-25]);
      break;
    case 10:
      line([-26,-31],[30,30]);line([4,29],[30,30],[32,5]);line([-29,6],[5,-26]);
      break;
    case 11:
      line([-34,15],[-28,26],[-19,28],[-15,11],[-10,-24],[0,1],[6,19],[15,26],[23,21],[22,8],[10,-13],[-2,-32]);
      line(...arc(22,-14,11,0,tau));
      break;
  }
  a.flush();
}

function lions(k:Kit) {
  const {m}=k;
  for(const j of series(8)) {
    const v=.786,b=k.radial((j+.5)*oct,ringRadius(v));
    const p=inlay(k,(x,y,d)=>b.pos(x*.01,level(v)+y*.0071-.082-d*.002,y*.0071+.081+d*.002));
    const {spot,fill,stroke}=p;
    spot(m.deep,0,0,0,54,54,20);
    const mane=series(28).map((i):Point=>{
      const r=i%2?37:49;
      return [r*Math.cos(i*tau/28),r*Math.sin(i*tau/28)];
    });
    fill(m.aureate,1,...mane);
    for(const s of sides) {
      spot(m.red,2,26*s,21,10,12,8);
      spot(m.ochre,3,17*s,0,11,19,8);
      stroke(m.ink,4,5,[7*s,5],[19*s,12]);
      fill(m.cream,5,[12*s,1],[14*s,7],[21*s,8]);
      spot(m.cream,5,9*s,-12,11,11,8);
    }
    fill(m.ink,6,[-10,-3],[10,-3],[0,-12]);
    stroke(m.red,7,4,[-8,-23],[0,-27],[8,-23]);
    p.flush();
  }
}

function chariot(k:Kit,p:Inlay) {
  const {m}=k,{fill,spot,stroke}=p;
  for(const [x,y] of [[-126,-84],[-12,-78]]) {
    spot(m.ink,4,x,y,63,63,24);
    spot(m.ochre,5,x,y,58,58,24);
    spot(m.red,6,x,y,50,50,24);
    for(const j of series(10))stroke(m.aureate,7,5,[x,y],[x+49*Math.sin(j*tau/10),y+49*Math.cos(j*tau/10)]);
    spot(m.ink,8,x,y,14,14);spot(m.cream,9,x,y,6,6);
  }
  fill(m.ink,10,[-217,22],[-103,-1],[18,12],[47,77],[69,63],[51,1],[4,-75],[-130,-67]);
  fill(m.ochre,11,[-202,13],[-101,-11],[22,3],[55,66],[45,1],[-13,-69],[-120,-61]);
  fill(m.red,12,[-153,-6],[-54,-19],[25,-7],[7,-28],[-92,-49]);
  for(let j=0;j<6;j++)spot(m.cream,13,-124+j*21,-28-Math.sin(j*.6)*8,5,5,6);
  for(let j=0;j<4;j++) {
    const h=j*10+14;
    const q=(u:number,v:number):Point=>[u*(.8+.09*j)+49-j*11,v*(.83+.073*j)+93-j*53];
    const coat=[m.ochre,m.red,m.aureate,m.cream][j];
    const shade=[m.red,m.ink,m.red,m.ochre][j];
    // A compact canter stride, with the far pair of legs set back.
    fill(shade,h,q(55,9),q(5,-12),q(-10,-47),q(-42,-45),q(-49,-55),q(-3,-60),q(33,-33));
    fill(shade,h+1,q(133,-4),q(177,-32),q(212,-36),q(220,-50),q(204,-45),q(171,-43),q(115,-21));
    fill(m.ink,h+2,q(-4,20),q(9,37),q(63,31),q(107,32),q(142,86),q(156,104),q(164,95),
      q(177,106),q(177,93),q(211,74),q(207,55),q(197,50),q(169,61),q(157,29),q(153,0),q(118,-26),q(70,-25),q(17,-12));
    fill(coat,h+3,q(2,17),q(14,33),q(66,26),q(109,28),q(143,83),q(167,89),q(181,80),q(208,71),
      q(202,55),q(167,68),q(152,28),q(148,3),q(115,-21),q(71,-20),q(17,-7));
    fill(shade,h+4,q(95,36),q(61,42),q(79,51),q(49,57),q(111,66),q(104,76),q(144,91),q(114,38));
    fill(coat,h+4,q(115,-12),q(158,0),q(188,-17),q(207,-28),q(217,-26),q(218,-38),q(186,-29),q(156,-16),q(111,-26));
    fill(coat,h+5,q(41,-2),q(12,-29),q(-18,-39),q(-51,-21),q(-48,-35),q(-18,-53),q(19,-40),q(65,-14));
    fill(shade,h+5,q(10,31),q(-25,37),q(-57,20),q(-91,19),q(-49,8),q(-11,24));
    stroke(m.aureate,h+6,4,q(115,-13),q(137,18),q(146,55),q(172,86));
    stroke(m.ink,h+7,3,q(197,75),q(189,57));spot(m.ink,h+8,...q(173,76),3.9,3.9,7);
    stroke(m.ochre,h+8,2,q(189,58),q(100,41),[-13,65]);
  }
}

function sun(k:Kit,p:Inlay) {
  const {m}=k, {spot,fill,stroke}=p;
  const x=-86,y=114;
  const sunburst=(r:number,a:number):Point=>[x+Math.cos(a)*r,y+Math.sin(a)*r];
  for(const j of series(34)) {
    const a=j*tau/34;
    fill(j%2?m.aureate:m.cream,3,sunburst(44,a-.064),sunburst(j%2?187:173,a),sunburst(44,a+.064));
  }
  spot(m.aureate,4,x,y,105,105,48);spot(m.ochre,5,x,y,92,92,48);spot(m.red,6,x,y,78,78,48);
  spot(m.cream,7,x,y,70,70,48);
  fill(m.red,58,[-118,85],[-183,108],[-244,98],[-283,58],[-266,53],[-241,66],[-217,55],[-184,68],[-150,56]);
  fill(m.ink,59,[-151,18],[-144,61],[-115,88],[-74,91],[-45,74],[-42,33],[-56,-2],[-106,-9]);
  fill(m.skin,60,[-140,21],[-140,58],[-108,83],[-75,87],[-49,71],[-48,38],[-62,1],[-107,-5]);
  fill(m.red,61,[-115,91],[-143,60],[-145,32],[-183,24],[-127,-17],[-66,-11],[-104,44]);
  fill(m.blue,62,[-127,50],[-106,41],[-103,2],[-139,-16],[-174,17]);
  stroke(m.aureate,63,5,[-151,24],[-139,4],[-125,-5],[-103,5]);
  stroke(m.skin,64,19,[-51,66],[-20,43],[6,66]);
  stroke(m.skin,64,16,[-132,64],[-169,43],[-196,70]);
  spot(m.skin,65,6,69,12,12,8);spot(m.skin,66,-198,72,10,11,8);
  for(const j of series(11)) {
    const a=.06+Math.PI*j/10;
    fill(m.aureate,63,sunburst(24,a-.142),sunburst(j%2?58:47,a),sunburst(24,a+.142));
  }
  spot(m.ink,64,x,y,31,36,18);
  fill(m.skin,65,[-105,132],[-71,134],[-65,114],[-57,106],[-65,103],[-67,91],[-81,86],[-84,75],[-101,76],[-101,94],[-111,108]);
  fill(m.ochre,66,[-113,105],[-117,128],[-104,144],[-77,146],[-63,132],[-72,125],[-89,134],[-99,116],[-99,103]);
  stroke(m.ink,67,4,[-84,115],[-71,116]);stroke(m.red,67,3,[-79,97],[-68,97]);
  stroke(m.aureate,68,6,[-110,124],[-82,137],[-62,130]);
}

function harvest(k:Kit,p:Inlay) {
  const {m}=k,{fill,spot,stroke}=p;
  for(const s of sides) {
    const d=s<0?71:87; const x=117*s;
    const at=(u:number,v:number):Point=>[x+u*s,v-205];
    spot(s<0?m.ink:m.blue,d,...at(0,12),86,67,20);
    fill(s<0?m.blue:m.leaf,d+1,at(-97,-20),at(-34,23),at(7,27),at(47,11),at(91,-3),at(19,-65),at(-26,-59));
    fill(m.cream,d+2,at(-65,-22),at(-17,14),at(17,-34),at(33,-17),at(44,-27),at(17,-51),at(-13,-20));
    spot(m.skin,d+3,...at(-5,40),23,26,12);
    fill(m.ochre,d+4,at(-22,48),at(-18,68),at(9,71),at(27,51),at(13,18),at(8,44),at(-3,55));
    stroke(m.ink,d+5,3,at(-22,42),at(-10,42));
    stroke(m.skin,d+5,12,at(-14,12),at(-46,-12),at(-80,5));
    if (s<0) {
      spot(m.cream,d+6,...at(0,81),23,23,22);
      spot(m.ink,d+7,...at(-7,88),21,21,20);
      for(const j of series(6))spot(m.cream,d+8,...at(43+8*j,-13+27*Math.sin(j*4)),3,3,4);
    } else {
      fill(m.ochre,d+6,at(-11,-33),at(-43,21),at(-76,24),at(-48,-17));
      for(const j of series(8)) {
        const u=j%4, v=Math.floor(j/4);
        spot([m.red,m.ochre,m.aqua][j%3],d+7,...at(-74+11*u,24+v*10),6,7,8);
      }
      for(const j of series(5))stroke(m.aureate,d+8,3,at(-48,26),at(-69+j*10,36+23*Math.sin(j*.79)));
    }
  }
}

export function heavens(k:Kit) {
  const {m}=k;
  sky(k);
  for (let i=0;i<12;i++)badge(k,i);
  lions(k);
  const scale=rosette/351;
  // The seated harvest figure, crescent and the chariot occupy the circular
  // centre. The horses advance west, from the Bund towards the banking floor.
  const p=inlay(k,(u,v,d)=>[v*scale,level(cap)-.0011*d,centre-u*scale]);
  p.spot(m.aureate,0,0,0,354,354,96);
  p.spot(m.cream,1,0,0,340,340,96);
  // The eastern half of the medallion is night. Join the two semicircles
  // at their common chord to avoid overlaid surfaces at this distance.
  for(const s of sides) {
    const half=series(49).map((i):Point=>[326*s*Math.sin(i*tau/96),326*Math.cos(i*tau/96)]);
    p.fill(s<0?m.ink:m.blue,2,...half);
  }
  for(const [u,v] of [[-218,-128],[-149,-93],[-246,-74],[-279,21],[-146,-241],[-212,149],[-64,-257],[-52,-187]]) {
    p.fill(m.cream,3,[u-7,v],[u-1.6,v+1.6],[u,v+11],[u+1.6,v+1.6],[u+7,v],[u+1.6,v-1.6],[u,v-11],[u-1.6,v-1.6]);
  }
  for(const i of series(48)) {
    const x=314*Math.sin(i*tau/48),y=314*Math.cos(i*tau/48);
    p.spot(i%2?m.cream:m.aureate,4,x,y,5,5,4);
  }
  chariot(k,p);
  sun(k,p);
  harvest(k,p);
  p.flush();
}
