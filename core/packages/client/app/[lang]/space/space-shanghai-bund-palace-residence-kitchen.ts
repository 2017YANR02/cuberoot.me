import * as THREE from 'three';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import { shell } from './space-bund-palace-kit';
import { both, clear, inset, pi } from './space-shanghai-bund-palace-residence-plan';
import { type House, row, soft } from './space-shanghai-bund-palace-residence-kit';
import { barrel, mug, table, taskLight } from './space-shanghai-bund-palace-residence-objects';

// Cabinet fronts meet on the same mitered line as the five-sided oriel.
// Keep the stone counter just below the lower sash. The shelf glass is
// separate from the actual clear hotel glazing.
function kitchenRun(k:House) {
  const {m,slab,box,place,fill,post}=k;
  const edge=(d:number):Plan=>[...inset(shell,d).slice(1,7),[6.662,-d]];
  const strip=(a:number,b:number)=>[...edge(a),...edge(b).reverse()];
  slab(m.iron,strip(.557,1.009),.006,.105);
  slab(m.grey,strip(.552,1.068),.104,.777);
  const front=edge(1.095);
  for(let i=1;i<front.length;i++){
    const a=front[i-1],b=front[i],w=length(a,b), count=Math.max(1,Math.round(w/.591));
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    for(const j of row(count)){
      const [x,z]=between(a,b,(j+.5)/count);
      place(x,z,angle,()=>{
        box(m.ash,0,.444,.009,w/count-.009,.661,.039);
        box(m.steel,0,.724,-.016,.134,.016,.031);
      });
    }
  }
  // The inset at the corner is measured on the diagonal. Cut the stone
  // instead of laying a grey panel on top of a solid countertop.
  const rim=edge(.547),nose=edge(1.137),a=rim[4],b=rim[5],c=nose[4],d=nose[5];
  const tapMid=between(a,b,.51), sinkMid=between(tapMid,between(c,d,.51),.516);
  const yaw=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const map=(x:number,z:number):Point=>[sinkMid[0]+x*Math.cos(yaw)-z*Math.sin(yaw),sinkMid[1]+x*Math.sin(yaw)+z*Math.cos(yaw)];
  const sink:Plan=[map(-.35,-.179),map(.35,-.179),map(.35,.172),map(-.35,.172)];
  slab(m.ivory,strip(.547,1.137),.775,.831,[sink]);
  place(...sinkMid,yaw,()=>{
    fill(m.steel,-.355,.355,.773,.78,-.181,.173);
    post(m.iron,.018,0,.779,.783,.037,.034,9);
    post(m.steel,.16,.224,.831,1.147,.018,.017,8);
    box(m.steel,.16,1.137,.137,.034,.034,.206);
    post(m.steel,.16,.051,1.063,1.132,.013,.015,8);
    box(m.steel,.225,.916,.219,.136,.015,.019);
  });
  // Eighteen personal cubbies, behind two frosted sliding screens.
  fill(m.ash,4.632,6.664,.831,3.187,-.536,-.424);
  for(const x of [4.633,5.314,5.993,6.661])box(m.ivory,x,2.009,-.714,.049,2.357,.541);
  for(let i=0;i<=6;i++)box(m.ash,5.648,.845+i*.388,-.709,2.048,.038,.536);
  for(const j of row(18)){
    const x=4.964+j%3*.675,y=1.032+Math.floor(j/3)*.389;
    box(m.frosted,x,y,-.989,.636,.347,.019);
    box(m.steel,x+.22,y+.083,-1.004,.117,.064,.009);
    for(const side of both)box(m.iron,x+.22+side*.025,y+.083,-1.009,.011,.034,.003);
  }
  // The narrow freestanding fridge tower faces the island.
  fill(m.steel,6.009,6.648,.004,2.296,-3.783,-1.259);
  for(const j of row(3)){
    const z=-1.703-j*.832;
    for(const [y,h] of [[.354,.582],[1.481,1.598]]) {
      box(m.ash,5.979,y,z,.062,h,.819);
      box(m.steel,5.935,y+h*.166,z-.339,.056,h*.457,.023);
    }
    box(m.dark,5.941,1.884,z-.035,.016,.148,.317);
    for(const s of both)box(s<0?m.moss:m.wick,5.929,1.886,z+s*.071,.011,.035,.051);
  }
  // Induction hob and separate stainless microwave on the counter.
  box(m.dark,-2.907,.842,.644,1.137,.022,.438);
  for(const x of [-3.265,-2.916,-2.559]) {
    k.add(m.steel,new THREE.RingGeometry(.121,.13,18).rotateX(-pi/2),x,.854,.683);
    box(m.red,x,.855,.466,.061,.003,.009);
  }
  box(m.steel,3.682,1.024,-.804,.624,.381,.439);
  box(m.dark,3.618,1.024,-1.033,.424,.247,.023);
  box(m.glass,3.609,1.028,-1.052,.391,.211,.013);
  for(const y of [.968,1.083]) k.add(m.iron,new THREE.CylinderGeometry(.035,.031,.047,9).rotateX(pi/2),3.918,y,-1.043);
  for(const [j,mat] of [m.iron,m.ivory,m.moss,m.teak,m.steel,m.red].entries()) {
    const p=between(rim[1],rim[2],.134+j*.145), q=between(nose[1],nose[2],.134+j*.145);
    const [x,z]=between(p,q,.533),h=.957+.034*(j%3);
    post(mat,x,z,.832,h,.052,.049,9);
    post(m.steel,x,z,h,h+.017,.052,.052,9);
  }
  // Kettle, two cups and a low chopping board.
  post(m.steel,1.948,-.845,.829,1.034,.093,.077,14);
  post(m.iron,1.948,-.845,1.034,1.059,.077,.047,12);
  k.add(m.dark,new THREE.TorusGeometry(.068,.011,5,9,pi).rotateZ(-pi/2),2.023,.956,-.845);
  k.beam(m.steel,[1.875,.953,-.844],[1.802,1.019,-.848],.046);
  mug(k,1.511,-.8,.832,m.ivory);mug(k,1.311,-.878,.832,m.red);
  slab(m.oak,soft(2.665,-.836,.462,.342,.029,2),.831,.849);
}

function island(k:House) {
  const {m,loft,box,post,place}=k;
  // A continuous rounded counter straightens at its western end. The
  // seating follows the counter, leaving the route to the south open.
  const x=.454,z=-3.371;
  const outline=soft(x,z,5.725,1.255,.312,5).map<Point>(([u,v])=>[u,v-.114*Math.max(0,.21-u)**1.423]);
  loft(m.oak,outline,x,z,[[.986,.764],[.999,.789],[1,.844],[.997,.856]],false,true);
  loft(m.steel,outline,x,z,[[.997,.856],[.996,.874],[.992,.881]]);
  for(const u of [-1.773,.413,2.661]) {
    const d=z-.114*Math.max(0,.21-u)**1.423;
    post(m.iron,u,d,.009,.775,.104,.087,12);
    post(m.steel,u,d,.006,.046,.253,.248,12);
  }
  for(const d of both) {
    for(const [i,u] of [-1.343,-.286,.763,1.805].entries()) {
      const v=z-.114*Math.max(0,.21-u)**1.423+d*(.799+(i===2?.039:0));
      barrel(k,u,v,d>0?.058:pi+.094);
    }
  }
  for(const [j,u] of [-.813,1.014,2.637].entries()) {
    const r=j===1?.188:.134;
    k.turn(j===1?m.red:m.ash,u,z,[[r*.51,.885],[r*.904,.941],[r,.984],[r*.931,.99],[r*.889,.946],[r*.426,.898]],14);
    post(m.paper,u,z,.887,.899,r*.487,r*.439,12);
    for(let a=0;a<5;a++){
      const fruit=new THREE.IcosahedronGeometry(.047,0);
      k.add(a%3===0?m.moss:a%3===1?m.ochre:m.red,fruit,u+.054*Math.cos(a*1.263),.956+.016*Math.sin(a*3),z+.054*Math.sin(a*1.263));
    }
  }
  place(-1.921,-3.873,.236,()=>{
    box(m.paper,0,.883,0,.219,.004,.172);
    box(m.indigo,-.067,.891,.015,.009,.01,.145);
  });
}

export function kitchen(k:House) {
  const {m,box,fill,round,post}=k;
  kitchenRun(k);
  island(k);
  const h=clear-.091;
  for(const x of [-4.11,-2.38,-.66,1.04,2.742,4.439,5.931]) {
    for(const z of [-1.348,-4.937])taskLight(k,x,z,.055,h);
  }
  // Breakfast niche alongside the enclosed service stair. Its two round
  // tables remain below the steel counter and the view across the room.
  fill(m.oak,-3.28,.419,.007,.332,-6.862,-6.179);
  round(m.leather,-1.437,.405,-6.427,3.639,.178,.617,.069);
  round(m.leather,-1.462,.732,-6.698,3.58,.597,.139,.054,-.091);
  for(const x of [-2.301,-.487])table(k,x,-5.894,.394,.734,true);
  box(m.brick,1.341,1.759,-6.802,1.538,3.511,.189);
  for(let j=0;j<4;j++){
    const y=1.443+.391*j;
    box(m.ash,1.316,y,-6.543,1.385,.046,.35);
    for(let i=0;i<4;i++)post([m.iron,m.oak,m.indigo,m.paper][(j+i)%4],.873+.30*i,-6.553,y+.023,y+.173,.071,.078,9);
  }
}
