import * as THREE from 'three';
import { oval, RIGHT, type Courtyard, type CourtFrame } from './space-shanghai-bund-shuyin-kit';
import { balcony, basket, bracket, lights, lantern, post, roof, sides } from './space-shanghai-bund-shuyin-timber';
import { table, tea } from './space-shanghai-bund-shuyin-study';
import type { Plan } from './space-shanghai-block';

function well(k:Courtyard) {
  // The octagonal stone well lies just outside the west gable of the hall.
  const x=5.108,z=38.059;
  const f=k.frame(x,z),{m}=f;
  for(const [r,h,y] of [[.744,.299,.21],[.61,.873,.293],[.665,.995,.865]]) {
    k.floor(oval(x,z,r,r,8),y,h,m.sill,[oval(x,z,.405,.405,8)]);
  }
  f.cylinder(m.ink,0,0,.216,.242,.399,.399,8);
  for(let i=0;i<8;i++) {
    const rim=f.sub(0,0,Math.PI*i/4).sub(0,.5637);
    for(const s of sides){
      rim.box(m.dark,0,.607+s*.151,0,.432,.014,.009);
      rim.box(m.dark,s*.109,.594,.002,.013,.524,.008);
    }
  }
}

function perforatedWall(f:CourtFrame) {
  const {m,box}=f;
  const doorway:Plan=[[-1.046,.191],[-1.046,2.146],[-.736,2.654],[0,2.93],[.736,2.654],[1.046,2.146],[1.046,.191]];
  const voids=[2.648,4.847].map(x=>oval(x,1.981,.796,.813,8));
  f.elevation(m.lime,[[-2.309,.188],...doorway,[6.414,.188],[6.414,3.696],[-2.309,3.696]],-.138,.276,voids);
  for(const [a,b] of doorway.slice(1).map((p,i)=>[doorway[i],p])) {
    f.beam(m.sill,[a[0],a[1],.119],[b[0],b[1],.119],.172,.114);
  }
  box(m.dark,2.038,3.671,0,8.826,.153,.51);
  box(m.tile,2.053,3.811,0,8.894,.156,.656);
  for(const x of [2.648,4.847]){
    f.elevation(m.brickFace,oval(x,1.981,.877,.895,8),.105,.092,[oval(x,1.981,.737,.749,8)]);
    f.elevation(m.dark,oval(x,1.981,.425,.445,8),-.044,.088,[oval(x,1.981,.338,.352,8)]);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      f.beam(m.brickFace,[x+.377*Math.cos(a),1.981+.369*Math.sin(a),0],
        [x+.76*Math.cos(a+.243),1.981+.796*Math.sin(a+.243),0],.056);
    }
  }
  for(let i=0;i<5;i++) {
    f.add(m.brickFace,new THREE.OctahedronGeometry(1).scale(.178,.082,.063).rotateZ(.31*(i-2)),
      (i-2)*.161,3.289-Math.abs(i-2)*.061,.146);
  }
}

function boat(k:Courtyard) {
  // The west side meets the gallery. Water passes around the three other
  // sides. The old boat interior is suggested with arched canopy beams and
  // pendant baskets below the two outer frames.
  const f=k.frame(32.356,14.78), {m,box,slab,add}=f;
  // Keep the submerged foundation clear of the finished walking level.
  slab(m.brick,-3.77,3.647,.046,.286,-2.071,2.071);
  slab(m.deck,-3.829,3.769,.277,.544,-2.317,2.317);
  roof(f,7.851,5.374,3.901,1.037,{barrel:true,rolls:.266});
  for(const x of [-3.514,-1.193,1.19,3.519]) {
    for(const s of sides)post(f,x,s*2.03,.544,3.982,.112);
    const cross=f.sub(x,0,RIGHT);
    cross.elevation(m.strip,[[-2.12,3.746],[-1.654,4.082],[-.91,4.302],[0,4.485],
      [.91,4.302],[1.654,4.082],[2.12,3.746],[2.12,4.015],[1.59,4.313],
      [.89,4.586],[0,4.712],[-.89,4.586],[-1.59,4.313],[-2.12,4.015]],-.083,.166);
  }
  for(const s of sides) {
    const side=f.sub(0,s*2.037,s<0?Math.PI:0);
    balcony(side,7.062,.544,21);
    box(m.frame,0,3.901,s*2.064,7.354,.265,.206);
    for(const dir of sides) {
      basket(f,dir*1.193,3.813,s*2.038);
      bracket(side,dir*3.47,3.827,-dir,.651);
    }
    box(m.strip,0,1.713,s*2.052,7.064,.087,.195);
    add(m.strip,new THREE.CylinderGeometry(.052,.052,7.22,8).rotateZ(RIGHT),0,4.638,s*.588);
  }
  balcony(f.sub(3.592,0,-RIGHT),4.184,.544,14);
  table(f,.544,1.777,.74);
  tea(f,1.38);
  for(const z of [-.946,.946]) {
    f.cylinder(m.strip,0,z,.544,.932,.216,.192,10);
    f.cylinder(m.wood,0,z,.923,.995,.238,.238,10);
  }
  lantern(f,1.194,3.578,0,4.521,.204);
}

function windows(k:Courtyard) {
  const f=k.frame(31.494,27.926), {box,slab,m}=f;
  slab(m.floor,-2.457,2.459,.194,.38,-2.278,2.278);
  roof(f,5.277,5.106,3.719,1.33,{rolls:.28});
  for(const s of sides) {
    const face=f.sub(s*2.31,0,-s*RIGHT);
    const opening=oval(0,1.967,.944,.944,24);
    face.elevation(m.lime,[[-2.181,.38],[2.181,.38],[2.181,3.641],[-2.181,3.641]],-.093,.186,[opening]);
    face.elevation(m.dark,oval(0,1.967,1.038,1.038,24),-.124,.253,[oval(0,1.967,.916,.916,24)]);
    face.box(m.strip,0,1.963,0,1.861,.061,.07);
    for (const u of [-.487,0,.487])face.box(m.strip,u,1.96,0,.065,u===0?1.876:1.576,.067);
    for(const dir of sides)post(f,s*2.309,dir*2.167,.38,3.668,.096);
    box(m.strip,0,3.501,s*2.154,4.872,.221,.222);
  }
  box(m.frame,0,.894,-2.164,4.586,1.049,.129);
  lights(f.sub(0,-2.167),4.518,1.419,3.44,6);
  for(const u of [-1.475,1.475])box(m.deck,u,.597,.354,.636,.449,1.497);
}

function stage(k:Courtyard) {
  const f=k.frame(32.406,3.64), {m,slab,box}=f;
  const y=.801;
  slab(m.brick,-4.713,4.632,.114,.666,-2.707,2.765);
  slab(m.deck,-4.776,4.716,.664,y,-2.777,2.826);
  for(let i=0;i<3;i++)box(m.sill,-3.668,.256+i*.076,3.705-i*.361,1.733,.201+i*.147,.363);
  for(const s of sides) {
    for(const x of [-4.311,-2.21,2.21,4.311])post(f,x,s*2.436,y,4.342,.134);
    box(m.frame,0,4.198,s*2.432,9.285,.232,.248);
    box(m.red,s*2.239,2.511,2.392,.317,3.342,.099);
    bracket(f.sub(0,2.445),s*2.199,4.13,-s,.819);
  }
  box(m.ink,0,2.441,-2.431,8.892,3.285,.102);
  for(let i=0;i<11;i++)box(m.strip,(i-5)*.824,2.461,-2.357,.054,3.376,.061);
  roof(f,9.484,6.093,4.428,1.409,{rolls:.32});
}

export function easternGarden(k:Courtyard) {
  const f=k.frame(),{m}=f;
  well(k);
  const pool:Plan=[[29.369,7.43],[33.187,7.021],[36.877,7.873],[37.237,10.43],[36.893,13.647],
    [37.112,18.517],[35.879,21.767],[32.861,21.513],[31.69,20.893],[28.986,19.885],[28.98,10.235]];
  k.floor(pool,.174,.25,m.lake);
  for(let i=0;i<pool.length;i++){
    const [x,z]=pool[i],[u,v]=pool[(i+1)%pool.length];
    f.beam(m.sill,[x,.265,z],[u,.265,v],.154,.161);
  }
  f.slab(m.floor,26.662,28.915,.184,.38,6.794,32.432);
  roof(k.frame(27.839,19.202,RIGHT),25.405,2.469,3.552,.735,{rolls:.37});
  for(let i=0;i<9;i++) {
    const z=7.715+i*2.933;
    if(i===2||i===3)continue;
    post(f,28.779,z,.38,3.617,.092);
    f.box(m.frame,27.66,3.498,z,2.377,.166,.156);
  }
  f.box(m.frame,28.777,3.39,19.212,.146,.186,25.473);
  perforatedWall(k.frame(31.062,23.483));
  stage(k);
  boat(k);
  windows(k);
}
