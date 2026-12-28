import * as THREE from 'three';
import type { Plan, Point } from './space-shanghai-block';
import { both, clear, pi } from './space-shanghai-bund-palace-residence-plan';
import { type House, row } from './space-shanghai-bund-palace-residence-kit';
import { book, loungeChair, mug, pendant, sketchbook, table } from './space-shanghai-bund-palace-residence-objects';

// Broad western head, pinched eastern tail. The plan shows a carved
// continuous banquette wrapping the head of the white communal table.
function pear(k:House) {
  const {m,loft,place,post}=k;
  const outline:Plan=row(36).map(i=>{
    const a=2*pi*i/36;
    return [2.712*Math.cos(a),1.119*Math.sin(a)*(1+.437*Math.cos(a))];
  });
  const bench:Plan=row(48).map(i=>{
    const a=2*pi*i/48;
    return [3.235*Math.cos(a),1.846*Math.sin(a)*(1+.201*Math.cos(a))];
  });
  place(2.128,-13.982,.163,()=>{
    loft(m.teak,bench,0,0,[[.929,.002],[.942,.076]]);
    loft(m.oak,bench,0,0,[[.944,.075],[.982,.191],[1,.397],[.996,.428]]);
    loft(m.leather,bench,0,0,[[.992,.428],[1,.467],[.979,.52]]);
    loft(m.ivory,outline,0,0,[[.8,.518],[.832,.653],[.961,.714],[.985,.753]],false);
    loft(m.oak,outline,0,0,[[.985,.753],[1,.766],[.998,.793]],false);
    loft(m.ivory,outline,0,0,[[.998,.793],[.996,.807],[.987,.817]]);
    for(const [i,[x,z]] of ([[-.477,-.586],[1.162,.697],[1.831,-.482]] as Plan).entries()) {
      mug(k,x,z,.818,[m.indigo,m.ash,m.red][i]);
    }
    sketchbook(k,.322,.086,.819,.13);
    book(k,1.371,.818,-.513,.23,m.indigo);
    post(m.frosted,-1.051,-.114,.816,.995,.081,.061,12);
    for(const t of both) {
      k.beam(m.moss,[-1.051,.932,-.114],[-1.052+t*.067,1.225,-.092],.009);
      k.add(t<0?m.ochre:m.red,new THREE.IcosahedronGeometry(.052,0),-1.052+t*.067,1.218,-.092);
    }
  });
}

// Inset oval raft over the dining area, with staggered industrial lamps.
// The warm diffusers sit well above the circulation zone.
function ceiling(k:House) {
  const {m,box,post,loft}=k;
  const y=clear-.106;
  const ring:Plan=row(32).map<Point>(i=>[2.132+3.712*Math.cos(2*pi*i/32),-13.94+2.177*Math.sin(2*pi*i/32)]);
  loft(m.ash,ring,2.132,-13.94,[[.99,y],[1,y+.031],[1,y+.071]],false,true);
  loft(m.lamp,ring,2.132,-13.94,[[.99,y+.071],[.998,y+.094]],false);
  for(const [i,x] of [-.312,1.016,2.513,3.922,5.183].entries()) {
    const z=-14.093+.163*(x-1.91)+(i%2?.222:-.204);
    pendant(k,x,z,2.347+.087*(i%2),.321,y);
    if(i>0&&i<4) pendant(k,x-.218,z+(i%2?-.816:.834),2.548,.239,y);
  }
  for(const x of [6.52,7.873,9.192])pendant(k,x,-14.09,2.618,.327);
  // Exposed red riser between the stair core and south-facing brick piers.
  post(m.red,4.674,-16.663,.007,clear+.004,.061,.061,10);
  for(const h of [.194,1.257,3.215]) {
    post(m.iron,4.674,-16.663,h,h+.052,.077,.076,10);
    box(m.iron,4.674,h+.026,-16.734,.096,.046,.149);
  }
}

export function dining(k:House) {
  const {m,box,fill}=k;
  pear(k);
  ceiling(k);
  fill(m.concrete,-2.082,1.278,.001,3.382,-11.133,-11.039);
  for(let j=0;j<3;j++){
    const x=-1.501+j*1.106;
    box(m.ivory,x,1.617,-11.168,1.093,3.151,.071);
    box(m.steel,x+.446,1.313,-11.221,.021,.431,.036);
  }
  loungeChair(k,8.726,-15.792,.038);
  loungeChair(k,10.697,-15.737,.683);
  table(k,9.633,-15.406,.412,.422);
  book(k,9.602,.424,-15.413,.126,m.red);
  // Removable notice board resting against the stair, seen from the kitchen.
  k.place(2.985,-11.467,.651,()=>{
    for(const s of both)k.beam(m.teak,[s*.442,.006,-.083],[s*.442,1.99,.089],.038);
    k.add(m.iron,new THREE.BoxGeometry(.931,1.627,.041).rotateX(.087),0,1.105,.002);
    for(const i of row(7)){
      const h=.728+.151*i;
      k.add(i===5?m.ochre:m.ash,new THREE.BoxGeometry(.486+.206*Math.sin(2*i),.021,.006)
        .rotateX(.087),.018,h,(h-1.105)*.087-.023);
    }
  });
}
