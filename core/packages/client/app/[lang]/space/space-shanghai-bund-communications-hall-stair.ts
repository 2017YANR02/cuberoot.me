import * as THREE from 'three';
import { onFace, type Face, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { at, both, frame, type Hall } from './space-shanghai-bund-communications-hall-kit';

// Retain the original lower steps and the bowed bronze rail. Only add
// what was invisible from outside, including the wall rail and nosings.
function turn(k:Hall,sign:number) {
  const {stairs:f,g,m,box,slab,run}=k;
  const pt=(r:number,j:number):[number,number]=>[
    sign*(2.115+r*Math.cos(j*Math.PI/12)),5.624+r*Math.sin(j*Math.PI/12),
  ];
  const support=frame(f,sign*3.245,2.569,Math.PI/2);
  const wedge=new THREE.Shape();
  wedge.moveTo(.026,.059); wedge.lineTo(3.118,.059);
  wedge.lineTo(3.118,2.136); wedge.lineTo(.026,.093); wedge.closePath();
  onFace(g,support,new THREE.ExtrudeGeometry(wedge,{depth:1.188,bevelEnabled:false}).translate(0,0,-.594),m.bevel);
  const cheek: Plan=Array.from({length:7},(_,i)=>pt(1.741,i));
  cheek.push([sign*2.115,7.636],[sign*3.93,7.636],[sign*3.93,5.624]);
  slab(f,cheek,.061,3.11,m.amber);
  for(let i=0;i<6;i++) {
    const top=.064+.164*(i+14);
    const footprint=[pt(.474,i),pt(1.744,i),pt(1.744,i+1),pt(.474,i+1)];
    slab(f,footprint,.071,top-.21,m.bevel);
    const a=pt(.48,i), b=pt(1.742,i);
    g.beam(at(f,a[0],top-.017,a[1]),at(f,b[0],top-.017,b[1]),.026,m.brass,.043);
    g.beam(at(f,a[0],top-.057,a[1]),at(f,b[0],top-.057,b[1]),.049,m.walnut,.025);
  }

  const hand:Vec3[]=[at(f,sign*3.735,1.009,2.093),at(f,sign*3.735,1.044,2.542)];
  for(let i=0;i<=13;i++) {
    const y=1.084+.164*i, d=2.569+.235*i;
    hand.push(at(f,sign*3.738,y,d));
    if(i%4===1) g.beam(at(f,sign*3.744,y-.056,d),at(f,sign*3.902,y-.156,d),.052,m.brass,.04,true);
  }
  for(let i=1;i<=6;i++) {
    const [x,d]=pt(1.621,i);
    const y=3.216+i*.146;
    hand.push(at(f,x,y,d));
    if(i%2===1) g.beam(at(f,x,y-.037,d),at(f,x,y-1.144,d),.037,m.bronze);
  }
  hand.push(at(f,sign*1.754,4.095,7.252));
  run(hand,.034,m.bronze,30,7);
  run(hand.map(([x,y,z]):Vec3=>[x,y+.024,z]),.014,m.brass,29,5);
  box(f,sign*1.791,3.177,7.26,.053,.931,.056,m.walnut);
  for(const d of [2.08,2.473]) box(f,sign*3.815,.884,d,.175,.055,.043,m.brass);
}

function landingLeaf(k:Hall,f:Face,centre:number,open:boolean) {
  const {g,m,box,sheet}=k;
  const w=.613;
  sheet(f,centre,.107,0,w-.046,1.895,m.glass);
  box(f,centre,.028,0,w,.105,.058,m.alloy);
  box(f,centre,1.989,0,w,.066,.055,m.alloy);
  for(const sign of both) {
    box(f,centre+sign*(w/2-.022),.108,.002,.047,1.897,.059,m.alloy);
    box(f,centre+sign*(w/2-.053),.137,.001,.016,1.836,.019,m.bronze);
    box(f,centre,.131,sign*.022,w-.082,.015,.018,m.brass);
  }
  if(open) {
    for(const sign of both) {
      const x=centre+.214;
      g.beam(at(f,x,.839,sign*.09),at(f,x,1.215,sign*.09),.036,m.bronze,.036,true);
      for(const y of [.862,1.192]) g.beam(at(f,x,y,sign*.083),at(f,x,y,0),.029,m.brass,.029,true);
    }
  }
}

function doors(k:Hall) {
  const {foyer:f,stairs,g,box,round,m}=k;
  // Stainless saddle spans the 96 mm seam between the two existing slabs.
  box(f,0,-.122,7.739,2.637,.125,.149,m.sand);
  box(f,0,.001,7.623,2.635,.014,.175,m.bronze);
  for(let i=-2;i<=2;i++) box(f,0,.014,7.623+i*.027,2.598,.004,.008,m.brass);
  box(f,0,2.063,7.646,2.684,.064,.285,m.bronze);
  box(f,0,2.112,7.724,2.752,.048,.286,m.alloy);
  for(const sign of both) {
    box(f,sign*1.301,-.002,7.637,.058,2.088,.262,m.bronze);
    box(f,sign*.64,.012,7.635,.049,2.078,.156,m.alloy);
    landingLeaf(k,frame(f,.953*sign,7.64),0,false);
    landingLeaf(k,frame(f,.635*sign,7.72,Math.PI/2),.321,true);
    for(const y of [.183,1.79]) round(f,.635*sign,y,7.728,.028,.106,m.brass,.028,8);
  }
  // The south wing is held against the drum. Leave its original fixed
  // posts where they were and add the thin exposed stile on the open edge.
  box(stairs,-1.004,.071,1.933,.079,2.252,.05,m.walnut);
  for(const y of [.177,2.069]) round(stairs,-1.014,y,1.165,.031,.118,m.brass,.031,10);
  g.beam(at(stairs,-1.068,.381,1.899),at(stairs,-1.068,2.28,1.899),.017,m.brass);
}

export function stair(k:Hall) {
  for(const sign of both) turn(k,sign);
  doors(k);
}
