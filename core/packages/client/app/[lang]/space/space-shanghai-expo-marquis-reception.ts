import type { Vec3 } from './space-state';
import { axis, ends, pi, type Marquis, type RoomFrame } from './space-shanghai-expo-marquis-kit';

function checkIn(k:Marquis, f:RoomFrame) {
  const {m}=k;
  const {box,panel,rod,drum}=f;
  // The counter narrows to a brass plinth. Alternate mitres give it
  // actual triangular faces instead of painting the relief on a box.
  box(m.brass,[0,.099,0],[3.745,.151,.811]);
  const edge = (i:number): Vec3 => [(-2.16+i*1.08)*.916,.169,.36];
  for(let i=0;i<4;i++) {
    const x=-2.16+i*1.08;
    const mitre: Vec3 = [edge(i)[0]+.882,.169,.36];
    panel(i%2?m.black:m.walnut,edge(i),mitre,[x+.863,1.09,.51],[x,1.09,.51]);
    panel(m.brass,mitre,edge(i+1),[x+1.08,1.09,.51],[x+.863,1.09,.51]);
  }
  box(m.black,[0,1.108,0],[4.427,.089,1.09]);
  box(m.glow,[0,1.056,.517],[4.246,.018,.015]);
  box(m.walnut,[0,.58,-.29],[3.96,.932,.247]);
  for(const s of ends) {
    const lip=edge(s>0?4:0), back:Vec3=[s*1.98,.169,-.41], top:Vec3=[s*2.16,1.09,-.51];
    const front:Vec3=[s*2.16,1.09,.51];
    if(s>0) panel(m.black,lip,back,top,front);
    else panel(m.black,back,lip,front,top);
    const x=.974*s;
    box(m.chrome,[x,1.175,-.174],[.363,.028,.207]);
    box(m.mullion,[x,1.294,-.201],[.077,.231,.072]);
    box(m.mullion,[x,1.466,-.192],[.532,.326,.036],.015,-.157);
    box(m.brass,[x,1.467,-.171],[.092,.014,.009]);
    box(m.walnut,[x+.293,1.165,.297],[.331,.025,.252]);
    box(m.bed,[x+.293,1.183,.297],[.209,.011,.228]);
    rod(m.brass,[x+.231,1.199,.314],[x+.344,1.199,.274],.012);
    // Card reader with a raised display and metallic cradle.
    box(m.mullion,[x-.201,1.203,.317],[.111,.092,.207],.012,-.176);
    box(m.chrome,[x-.201,1.263,.347],[.087,.014,.086],0,-.176);
  }
  drum(m.brass,[0,1.179,.129],.121,.051);
  drum(m.glow,[0,1.332,.129],.093,.28,.112);
  for(const j of ends) rod(m.mullion,[j*.12,1.166,.13],[j*.12,1.53,.13],.014);
  rod(m.mullion,[-.126,1.53,.13],[.126,1.53,.13],.014);
}

function salon(k:Marquis, f:RoomFrame) {
  const {m}=k;
  // Scalloped bucket backs. The open front faces each table, leaving
  // aisles on both sides of the marble inlay and under the bridges.
  function bucket(frame:RoomFrame) {
    const {drum,panel,box}=frame;
    drum(m.brass,[0,.132,0],.328,.14,.299,12);
    drum(m.wine,[0,.296,0],.499,.259,.409,16);
    drum(m.cloth,[0,.477,.032],.439,.138,.455,16,.917);
    const row = (a:number,level:number):Vec3=> {
      const r = [.487,.553,.459,.398][level];
      const y=level===0?.339:level===3?.464:.753+.223*Math.cos(a);
      return [r*Math.sin(a),y,-r*Math.cos(a)];
    };
    for(let i=0;i<12;i++) {
      const a=(i-6)*.326, b=a+.326;
      for(let j=0;j<3;j++)
        panel(j===1?m.walnut:m.wine,row(b,j),row(a,j),row(a,j+1),row(b,j+1));
      if(i===0) panel(m.walnut,row(a,0),row(a,1),row(a,2),row(a,3));
      if(i===11) panel(m.walnut,row(b,3),row(b,2),row(b,1),row(b,0));
    }
    box(m.cloth,[0,.659,-.286],[.52,.314,.169],.067,-.214);
  }
  for (const side of ends) {
    bucket(f.child([side*1.367,0,-.07],-side*pi*.45));
    bucket(f.child([side*.76,0,1.249],-side*pi*.825));
  }
  const {drum,box,rod,oval}=f;
  drum(m.brass,[0,.106,0],.373,.135,.439,18);
  drum(m.walnut,[0,.286,0],.273,.257,.349,20);
  drum(m.black,[0,.456,0],.657,.103,.623,24);
  drum(m.limestone,[0,.52,0],.621,.029,.621,24);
  box(m.wine,[.224,.568,.115],[.269,.072,.344]);
  box(m.bed,[.226,.567,.121],[.255,.051,.344]);
  drum(m.brass,[-.118,.648,-.073],.057,.228,.109);
  for(const i of ends) {
    rod(m.leaves,[-.118,.75,-.073],[-.119+i*.074,.899,-.12],.011);
    oval(m.flower,[-.119+i*.074,.899,-.12],[.083,.063,.066],6);
  }
}

function centreFlowers(k:Marquis, f:RoomFrame) {
  const {m}=k;
  const {drum,rod,oval,panel} = f;
  drum(m.brass,[0,.06,0],1.741,.056,1.751,48);
  drum(m.black,[0,.095,0],1.661,.038,1.683,48);
  drum(m.walnut,[0,.263,0],.531,.31,.818,24);
  drum(m.black,[0,.664,0],.696,.516,.512,24);
  drum(m.brass,[0,.957,0],.881,.106,.705,24);
  drum(m.limestone,[0,1.047,0],1.224,.107,1.186,32);
  drum(m.chrome,[0,1.399,0],.48,.62,.295,16);
  drum(m.brass,[0,1.669,0],.5,.047,.5,20);
  for(let j=0;j<16;j++) {
    const a=j*pi/8;
    rod(m.brass,[.295*Math.sin(a),1.109,.295*Math.cos(a)],[.466*Math.sin(a),1.667,.466*Math.cos(a)],.019);
  }
  // Small sprays face out. The folded petals turn back on the central
  // bud so they remain visible from above on either of the bridges.
  const bloom=(p:Vec3,a:number,r:number,white:boolean,full:boolean)=>{
    const b=f.child(p,pi/2-a);
    const tint=white?m.bed:m.flower;
    b.oval(tint,[0,0,0],[r*.62,r*.574,r*.489],7);
    b.oval(m.brass,[0,r*.039,r*.461],[r*.24,r*.237,r*.153],6);
    const n=full?7:5;
    for(let j=0;j<n;j++) {
      const theta=2*pi*j/n+a;
      const pt=(t:number,lateral:number,z:number):Vec3=>[
        r*(Math.cos(theta)*t-Math.sin(theta)*lateral),
        r*(Math.sin(theta)*t+Math.cos(theta)*lateral),r*z];
      for(const sign of ends) {
        const u=sign<0?sign:0, v=sign>0?sign:0;
        const edge=(s:number)=>pt(.94-.144*s*s,.308*s,.412+.147*s*s);
        const inner=(s:number)=>pt(.28,.112*s,.054+.056*s*s);
        b.panel(tint,inner(u),edge(u),edge(v),inner(v));
        b.panel(tint,inner(v),edge(v),pt(.943-.144*u*u,.313*u,.373+.144*u*u),pt(.27,.114*u,.036));
      }
    }
  };
  // Asymmetric branching stems in a flared vase over the circular inlay.
  for(let i=0;i<13;i++) {
    const a=i*2.39996, r=.67+.34*Math.sin(i*1.42), h=2.236+.297*Math.sin(i*1.85);
    const pt=(t:number,q=0):Vec3=>[(.116+r*t)*Math.cos(a)-q*Math.sin(a),1.613+(h-1.613)*t,
      (.116+r*t)*Math.sin(a)+q*Math.cos(a)];
    rod(m.walnut,pt(0),pt(1),.023);
    for(const side of ends) {
      const stem = pt(.73,.171*side);
      rod(m.leaves,pt(.336),stem,.016);
      panel(m.leaves,pt(.311),pt(.557,.174*side),pt(.754,.264*side),pt(.614,.107*side));
      if(i%2) oval(i%3?m.flower:m.bed,stem,[.093,.084,.089],6);
      else bloom(stem,a+side*.52,.129,i%3===0,false);
    }
    bloom(pt(1),a,.184,i%4===0,true);
  }
}

function bellCart(k:Marquis, f:RoomFrame) {
  const {m}=k;
  const {box,rod,drum}=f;
  box(m.walnut,[0,.263,0],[1.204,.101,.702],.048);
  box(m.wine,[0,.327,0],[1.143,.042,.653]);
  for(const side of ends) {
    for(const a of ends) {
      const x=side*.487, z=a*.232;
      rod(m.mullion,[x,.139,z-.039],[x,.139,z+.039],.167,.167,true);
      rod(m.brass,[x,.137,z],[x,.257,z],.053);
      rod(m.brass,[x,.317,z],[x,1.466,z],.031);
      rod(m.brass,[x,1.466,z],[side*.324,1.737,z],.031);
    }
    rod(m.brass,[-.332,1.737,side*.232],[.332,1.737,side*.232],.033);
    rod(m.brass,[side*.487,1.284,-.234],[side*.487,1.284,.234],.041);
  }
  rod(m.brass,[0,1.737,-.232],[0,1.737,.232],.033);
  drum(m.brass,[0,1.789,0],.063,.093);
  for(const j of ends) {
    const x=j*.219,y=j<0?.674:.757;
    box(j<0?m.cloth:m.wine,[x,y,0],[.388,(y-.348)*2,.486],.071);
    const high=y*2-.349;
    for(const side of ends) rod(m.mullion,[x+.092*side,high,0],[x+.092*side,high+.106,0],.027);
    rod(m.brass,[x-.094,high+.105,0],[x+.094,high+.105,0],.031);
    for(let i=-2;i<=2;i++) box(m.brass,[x+i*.059,y,.245],[.006,.45,.008]);
  }
}

export function reception(k:Marquis) {
  const {frame}=k;
  checkIn(k,frame([5.63,0,axis-6.26],-.132));
  checkIn(k,frame([17.16,0,axis+6.35],pi-.184));
  salon(k,frame([5.48,0,axis+6.92],pi));
  salon(k,frame([17.21,0,axis-6.93]));
  centreFlowers(k,frame([11.31,0,axis]));
  bellCart(k,frame([21.144,0,axis+4.81],.263));
  for(const side of ends) {
    const {drum,oval}=frame([25.16,0,axis+side*4.289]);
    drum(k.m.black,[0,.542,0],.43,1.067,.269,14);
    oval(k.m.leaves,[0,1.3,0],[.608,.536,.608],10);
  }
}
