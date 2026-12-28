import { between, length, planPoint, roundedPlan, type Face, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { circle, deck, frame, line, radius, seq, signs, type Hotel } from './space-shanghai-bund-banyan-kit';
import { clubChair, lamp, lowTable, orchid, planter, sofa } from './space-shanghai-bund-banyan-furnishings';

// The handrail follows a continuous setback across the ends of the
// sawtooth windows. The street rail stops where the lift cores take over.
function rails(k: Hotel,rear: Plan) {
  const { west,w,east,e,arc,m,box,wall }=k;
  const rim=radius-.612;
  const front:Plan=[
    planPoint(west,-7*w+.171,rim),...seq(4).map(i=>planPoint(arc(i),0,rim)),
    planPoint(east,6*e-.21,rim),
  ];
  const a=planPoint(west,-29.7,12.731),b=planPoint(west,-9.575,12.742);
  const c=planPoint(east,9.604,12.74),d=planPoint(east,27.126,12.74);
  const runs:Plan[]=[
    [a,...rear.slice(-4,-1),front[0]],front,[front[front.length-1],rear[1],rear[2],d],
    [c,...rear.slice(3,-4),b],
  ];
  for(const run of runs) for(let j=1;j<run.length;j++) {
    const a=run[j-1],b=run[j],w=length(a,b),panes=Math.max(1,Math.round(w/1.558));
    const f=frame(line(a,b),0,0,0,deck);
    box(f,w/2,.088,0,w+.011,.173,.137,m.bronze);
    box(f,w/2,1.158,0,w+.019,.058,.082,m.nickel);
    box(f,w/2,1.094,0,w+.012,.023,.039,m.gold);
    for(let i=0;i<panes;i++) {
      const u=w*i/panes,v=w*(i+1)/panes;
      wall(f,u+.01,v-.01,.158,1.126,0,m.clear);
      k.post(f,u,.645,.023,.034,1.059,.081,m.brass);
      if(i%2===0) wall(f,u+.022,u+.038,.189,1.091,-.017,m.lamp);
    }
  }
}

function doors(k: Hotel,f: Face) {
  const {m,box,wall,logo}=k;
  box(f,0,1.506,0,4.898,3.014,.533,m.bronze);
  for (const s of signs) {
    box(f,s*.533,1.291,.316,1.043,2.588,.094,m.iron);
    wall(f,s*.53-.456,s*.53+.456,.116,2.518,.372,m.dark);
    for(let i=0;i<3;i++) box(f,s*(.173+i*.051),1.345,.391,.019,2.391,.037,m.brass);
    box(f,1.282*s,1.372,.373,.304,2.716,.193,m.brass);
    box(f,s*1.874,1.437,.361,.459,1.37,.162,m.lamp);
    for(let j=0;j<6;j++) box(f,s*1.875,.798+j*.249,.457,.487,.024,.153,m.bronze);
    planter(k,frame(f,s*2.708,.48),.391,1.066);
  }
  box(f,0,3.044,.419,5.181,.142,1.076,m.bronze);
  box(f,0,2.954,.823,5.018,.049,.047,m.gold);
  logo(f,'TALES',0,2.815,.309,1.249,.187,m.lamp,.022);
}

function parasol(k: Hotel,f: Face,r: number) {
  const {m,drum,quad,beam}=k;
  drum(f,0,.072,0,.319,.134,m.dark,.279,10);
  drum(f,0,1.372,0,.038,2.691,m.cane,.029,9,true);
  drum(f,0,2.732,0,.062,.145,m.brass,.032,8);
  const at=(i:number,t:number,y:number):Vec3=>[
    t*r*Math.cos(i*circle/8),y,t*r*Math.sin(i*circle/8),
  ];
  for(let i=0;i<8;i++) {
    const j=i+1;
    beam(f,at(i,.013,2.588),at(i,1.005,2.231),.023,m.brass);
    beam(f,[0,1.967,0],at(i,.473,2.41),.021,m.cane);
    const v=(i:number,t:number,y:number)=>f(...at(i,t,y));
    quad(m.canvas,v(i,.018,2.677),v(i,.549,2.432),v(j,.549,2.432),v(j,.018,2.677));
    quad(m.canvas,v(i,.549,2.432),v(i,1,2.241),v(j,1,2.241),v(j,.549,2.432));
    quad(m.canvas,v(i,1,2.241),v(i,1,2.164),v(j,1,2.164),v(j,1,2.241));
  }
}

function table(k: Hotel,f: Face,shade: boolean) {
  const {m,box,drum}=k;
  box(f,0,.037,0,.509,.068,.511,m.iron);
  box(f,0,.377,0,.086,.681,.087,m.brass);
  box(f,0,.706,0,.849,.062,.821,m.bronze);
  box(f,0,.737,0,.798,.021,.779,m.canvas);
  for (const s of signs) {
    clubChair(k,frame(f,s*.768,.013,s*Math.PI/2),true);
    drum(f,s*.257,.822,-.161,.049,.145,s===1?m.jade:m.amber,.057,8);
  }
  lamp(k,frame(f,.017,.082,0,.747));
  if (shade) parasol(k,frame(f,0,-.948),1.792);
}

function privateGarden(k: Hotel,f: Face) {
  const {m,box,beam,wall}=k;
  // The sheltered eastern lounge opens south towards the river.
  for(const x of signs) {
    for(const z of signs) {
      k.post(f,x*3.492,1.481,z*2.234,.139,2.963,.14,m.bronze);
      box(f,x*3.49,.836,z*2.231,.252,1.662,.252,m.jade);
      planter(k,frame(f,x*3.106,z*1.716),.325,1.189);
    }
    box(f,x*3.487,2.935,0,.122,.183,4.698,m.brass);
    box(f,0,2.981,x*2.235,7.21,.163,.174,m.bronze);
    box(f,0,2.875,x*2.231,6.822,.032,.044,m.lamp);
    sofa(k,frame(f,x*1.775,-.407,x*Math.PI/2),2.593,true);
    for(const z of signs) {
      beam(f,[x*3.488,2.313,z*2.229],[x*2.79,2.921,z*2.229],.067,m.brass);
    }
  }
  for (const i of seq(14)) box(f,(i-6.5)*.47,3.046,0,.169,.082,4.719,m.cane);
  wall(f,-3.469,3.469,.055,2.922,-2.249,m.clear);
  for (const i of seq(22)) k.post(f,(i-10.5)*.311,1.406,-2.192,.078,2.821,.074,m.cane);
  lowTable(k,frame(f,0,-.47),.689,true);
}

function trellis(k: Hotel,f: Face) {
  const {m,box,beam,logo}=k;
  for (const s of signs) {
    k.post(f,s*4.156,1.732,0,.162,3.464,.207,m.jade);
    box(f,s*4.152,3.419,.96,.145,.145,2.26,m.bronze);
  }
  for (const z of [0,1.978]) box(f,0,3.502,z,8.688,.128,.131,m.brass);
  for(let i=0;i<17;i++) {
    const x=(i-8)*.497;
    box(f,x,3.51,.989,.074,.083,2.141,m.bronze);
    if(i%3===0) {
      const stalk=frame(f,x,1.917);
      const h=2.668+.448*Math.sin(i*1.97);
      beam(stalk,[0,3.468,0],[.061,h,0],.013,m.leaf);
      for(const j of seq(10)) {
        const a=1.664*j,y=h+(3.427-h)*j/10,s=frame(stalk,.033,0,a,y);
        k.quad(j%3===2?m.sage:m.leaf,s(0,0),s(.084,.039,.076),s(.181,-.183),s(.071,.039,-.077));
      }
    }
  }
  box(f,0,1.392,0,8.486,2.795,.296,m.leaf);
  box(f,0,1.564,.197,5.428,2.14,.135,m.jade);
  for (let i=-7;i<=7;i++) {
    box(f,i*.362,1.574,.269,.019,2.027,.033,m.brass);
  }
  logo(f,'TALES',0,1.869,.33,3.676,.737,m.lamp,.056);
  logo(f,'SHANGHAI',0,1.193,.297,2.176,.263,m.gold,.033);
  for(const s of signs) {
    planter(k,frame(f,s*3.555,.618),.489,1.308);
    planter(k,frame(f,s*2.726,.576),.327,.772);
  }
}

export function terrace(k: Hotel,rear: Plan) {
  const { west,east,hall,m,box }=k;
  const W=frame(west,0,0,0,deck),E=frame(east,0,0,0,deck),H=frame(hall,0,0,0,deck);
  rails(k,rear);
  doors(k,frame(W,-16.652,13.131));
  doors(k,frame(E,17.562,13.976));
  trellis(k,frame(W,-24.557,13.172));
  privateGarden(k,frame(E,32.696,18.877));
  for (const [x,z] of [[-36.772,20.62],[-31.943,20.61],[-25.121,20.66],[-12.982,20.98],[-7.906,20.81]]) {
    table(k,frame(W,x,z),x< -33 || x> -11 || x===-25.121);
  }
  for (const [x,z] of [[6.491,20.67],[11.968,20.532],[21.367,20.749],[26.243,20.651]]) {
    table(k,frame(E,x,z),x<7 || x===21.367);
  }
  for (const s of signs) {
    const f=s<0?W:E;
    const lounge=frame(f,s*(s<0?37.649:4.523),15.93);
    sofa(k,lounge,3.637,true);
    lowTable(k,frame(lounge,0,1.272),.552,true);
    for(const a of signs) planter(k,frame(lounge,2.38*a,.475),.339,1.141);
    const garden=frame(f,s*11.181,15.491);
    box(garden,0,.323,0,3.089,.624,.874,m.cane);
    for (const n of seq(4)) planter(k,frame(garden,(n-1.5)*.692,0,0,.608),.252,.716,9);
    planter(k,frame(H,s*7.862,16.684),.465,1.016);
    planter(k,frame(H,s*8.827,16.012),.371,1.649);
  }
  table(k,frame(H,-8.645,19.55,-.291),false);
  table(k,frame(H,8.577,19.351,.329),false);
  bar(k,frame(H,0,16.181));
}

// The 2025 TALES installation is a pair of wind-swept metal sails.
// Successive narrow chain curtains hang from two different bow curves.
// Slightly separated ribbons leave a real sightline through to the skyline.
function sails(k: Hotel,f: Face) {
  const { m,beam,quad,drum }=k;
  for(const s of signs) {
    const g=frame(f,0,s*.843);
    const edge=(i:number,high:boolean):Vec3=>{
      const t=i/44,x=(t-.5)*9.847;
      const bow=Math.sin(t*Math.PI);
      const y=3.942+s*(t-.5)*1.429-.639*bow;
      return [x,y+(high?.548+.954*bow:0),s*.582*bow+.189*Math.sin(t*circle)];
    };
    for (const i of seq(44)) {
      const a=edge(i,false),b=edge(i+1,false),c=edge(i+1,true),d=edge(i,true);
      // Three joined faces per longitudinal rib. A shared mitre at
      // every sample avoids caps or hairline gaps across the arc.
      const rib=(p:Vec3,q:Vec3,r:number,mat:typeof m.jade)=>{
        const at=([x,y,z]:Vec3,h:number,t:number)=>g(x,y+h,z+t);
        quad(mat,at(p,-r,r),at(q,-r,r),at(q,r,0),at(p,r,0));
        quad(mat,at(q,-r,-r),at(p,-r,-r),at(p,r,0),at(q,r,0));
        quad(mat,at(p,-r,-r),at(q,-r,-r),at(q,-r,r),at(p,-r,r));
      };
      rib(a,b,.025,m.brass);
      rib(d,c,.033,m.jade);
      // A twisted chain catches alternating sky and reflected lamplight.
      const v=(p:Vec3,x:number,z:number)=>g(p[0]+x,p[1],p[2]+z);
      const trim=(a:Vec3,b:Vec3,x:number)=>quad(m.canvas,v(a,x,-.011),v(a,x+.029,.019),
        v(b,x+.028,-.015),v(b,x,.019));
      trim(a,d,.034);
      trim(a,d,.131);
      k.post(g,a[0]+.087,(a[1]+d[1])/2,a[2],.026,d[1]-a[1],.057,i%4===0?m.gold:m.nickel);
    }
    for(const i of [0,44]) {
      const [x,y,z]=edge(i,true);
      drum(g,x,y/2,z,.084,y,m.jade,.075,10);
      drum(g,x,.552,z,.149,1.094,m.brass,.141,10);
      beam(g,[x,y-1.223,z],edge(i===0?4:40,false),.051,m.brass);
    }
  }
  for (const s of signs) {
    beam(f,[s*4.92,4.45-s*.71,-.843],[s*4.92,4.45+s*.71,.843],.064,m.jade);
  }
}

function bar(k: Hotel,f: Face) {
  const {m,plate,box,turn,drum,wall}=k;
  const counters=roundedPlan(f,4.504,1.25,5,44);
  plate(counters,deck+.001,.999,m.jade);
  plate(roundedPlan(f,4.569,1.293,5,44),deck+.102,.089,m.brass);
  plate(roundedPlan(f,4.684,1.425,5,44),deck+.965,.057,m.gold);
  plate(roundedPlan(f,4.709,1.452,5,44),deck+1.017,.081,m.canvas);
  counters.forEach((a,i)=>{
    const b=counters[(i+1)%counters.length];
    for(const t of [.149,.649]) {
      const p=between(a,b,t);
      const q=frame(line(p,b),0,0,0,deck);
      k.post(q,0,.583,.012,.04,.816,.056,m.brass);
    }
  });
  box(f,0,1.181,-.461,5.653,.181,.578,m.bronze);
  box(f,0,1.262,-.451,5.59,.049,.539,m.lamp);
  box(f,0,1.169,.011,6.041,.132,.341,m.jade);
  for(let i=0;i<25;i++) {
    const x=(i-12)*.216,h=.132+.053*Math.cos(i*2.36);
    const tint=[m.rose,m.bronze,m.jade,m.amber,m.iron][i%5];
    turn(f,x,1.289,-.469,[[.052,0],[.051,h],[.027,h+.041],[.019,h+.127]],tint,8);
    drum(f,x,1.422+h,-.469,.021,.027,m.brass,.022,6);
    wall(f,x-.035,x+.035,1.319,1.348+h*.37,-.416,m.canvas);
  }
  for(const i of seq(8)) {
    const x=(i-3.5)*.911,z=2.052-.035*Math.abs(x)**2;
    const seat=frame(f,x,z);
    box(seat,0,.052,0,.487,.096,.472,m.bronze);
    box(seat,0,.413,0,.071,.703,.072,m.brass);
    box(seat,0,.269,-.071,.387,.032,.283,m.brass);
    drum(seat,0,.767,0,.242,.091,m.cane,.254,12);
    drum(seat,0,.845,0,.252,.084,m.jade,.233,12);
    const cup=frame(f,x,z-.94,0,1.101);
    turn(cup,0,0,0,[[.046,0],[.009,.011],[.008,.119],[.068,.193]],m.nickel,8);
    drum(cup,0,.192,0,.062,.009,i%2?m.rose:m.amber,.06,8);
    if(i%2===0) lamp(k,frame(cup,.292,-.271));
  }
  for(const s of signs) {
    orchid(k,frame(f,3.941*s,0,0,1.099),.912,m.rose);
    lamp(k,frame(f,4.242*s,-.554,0,1.096));
  }
  sails(k,f);
}
