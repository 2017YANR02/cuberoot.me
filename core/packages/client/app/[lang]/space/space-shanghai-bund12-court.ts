import * as THREE from 'three';
import type { Point } from './space-shanghai-block';
import { apothem, apron, floor, lip, mould, octagon, sides, type Bay, type Kit } from './space-shanghai-bund12-kit';
import { throughArch } from './space-shanghai-bund12-rotunda';

// The original banking floor continues underneath the upper light court.
// Limits here come from the existing inner walls, not from a replacement lot.
export const south=-22.883, north=26.351, west=-38.873;
export const eaves=9.345, pitch=6.803;
export const nave=-28.04, span=33*.3048/2, run=120*.3048/2;
export const eastBar=nave+span, westBar=nave-span;
const room:Point[]=[[south,west],[north,west],[north,lip],...apron,[south,lip]];
const clerestory:Point[]=[[-run,eastBar],[run,eastBar],[run,westBar],[-run,westBar]];
const publicDesk=4.84;

function parquet(k:Kit) {
  const {g,m}=k,b=k.at();
  // The oak and stone surfaces meet on a common sub-floor. The first few
  // centimetres of each apron are under the arch reveal, not a second floor.
  g.extrude({points:room},floor-.315,.292,m.deep);
  const a=run-.718, h=publicDesk;
  const timber:Point[]=[[-a+.86,nave+h],[a-.86,nave+h],[a,nave+h-.86],[a,nave-h+.86],
    [a-.86,nave-h],[-a+.86,nave-h],[-a,nave-h+.86],[-a,nave+h-.86]];
  g.extrude({points:room,holes:[timber]},floor-.028,.028,m.ash);
  g.extrude({points:timber},floor-.023,.023,m.wood);
  const outline=(w:number,mat:THREE.Material,height:number,offset:number)=>{
    const ring=timber.map(([x,z]):Point=>[x-Math.sign(x)*offset,z-Math.sign(z-nave)*offset]);
    for(let i=0;i<ring.length;i++) {
      const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
      const face=k.at((x+u)/2,(z+v)/2,Math.atan2(z-v,u-x));
      face.add(mat,new THREE.PlaneGeometry(Math.hypot(u-x,v-z),w).rotateX(-Math.PI/2),0,floor+height);
    }
  };
  outline(.145,m.deep,.002,0);
  outline(.036,m.edge,.0035,.116);
  outline(.044,m.oak,.003,.183);
  // Continuous quarter-sawn parquet sprigs sit over the shared wood grain.
  // Flat pieces have no concealed caps or sides.
  for(let row=-7;row<=7;row++) {
    const d=nave+row*.591;
    b.add(m.oak,new THREE.PlaneGeometry(33.02,.009).rotateX(-Math.PI/2),0,floor+.0016,d);
    for(let j=-8;j<8;j++) {
      const x=(j+(row%2?.844:.311))*1.924;
      b.add(m.oak,new THREE.PlaneGeometry(.011,.579).rotateX(-Math.PI/2),x,floor+.0016,d+.296);
    }
  }
  for(const x of [south+.63,north-.71]) {
    for (const offset of [0,.213]) {
      const s=Math.sign(x);
      b.add(m.deep,new THREE.PlaneGeometry(offset?.034:.103,29.28).rotateX(-Math.PI/2),x-s*offset,floor+.003,-23.79);
    }
  }
  for(const z of [west+.52,west+.699])b.add(m.deep,new THREE.PlaneGeometry(47.86,.073).rotateX(-Math.PI/2),1.724,floor+.003,z);
  for(const s of sides) {
    for(const delta of [0,.177]) {
      b.add(m.deep,new THREE.PlaneGeometry(13.93,.058).rotateX(-Math.PI/2),s*14.825,floor+.004,lip-.76-delta);
      b.add(m.deep,new THREE.PlaneGeometry(13.93,.058).rotateX(-Math.PI/2),s*14.825,floor+.004,lip-5.72-delta);
    }
  }
}

function westWindow(k:Kit,x:number) {
  const {m}=k, b=k.at(x,west);
  const r=1.762, spring=5.674, sill=1.179;
  throughArch(b,m.ash,2.78,sill,spring,r,9.15,.164,true);
  b.box(m.ivory,0,sill-.055,.091,4.197,.154,.246);
  // The modelled light court retains its original west wall. A frosted
  // inner sash admits diffuse light, without inventing a view onto the river.
  b.panel(m.frost,0,(spring+sill)/2,-.172,2*r,spring-sill);
  b.add(m.frost,new THREE.CircleGeometry(r,28,0,Math.PI),0,spring,-.172);
  mould(b,m.ivory,0,spring,0,[[r+.326,.008],[r+.328,.089],[r+.251,.191],[r+.181,.128],[r+.055,.162],[r,.056]]);
  mould(b,m.bronze,0,spring,0,[[r,.043],[r-.067,.044],[r-.084,-.094]]);
  mould(b,m.bronze,0,spring,0,[[.786,-.076],[.768,-.048],[.723,-.051],[.711,-.114]],18);
  for(let j=1;j<10;j++){
    const a=Math.PI*j/10;
    b.beam(m.bronze,[0,spring,-.095],[r*Math.cos(a),spring+r*Math.sin(a),-.095],.038);
  }
  b.box(m.bronze,0,spring,-.075,r*2,.159,.142);
  b.box(m.edge,0,spring+.054,.006,2*r,.039,.032);
  b.box(m.ivory,0,spring+r+.116,.091,.301,.465,.277);
  for(const sign of sides) {
    b.box(m.ivory,sign*(r+.096),(sill+spring)/2,.081,.215,spring-sill,.224);
    b.box(m.blush,sign*(r+.279),(sill+spring)/2,.041,.103,spring-sill,.137);
    b.box(m.ochre,sign*(r+.13),spring-.037,.116,.484,.121,.226);
    b.box(m.bronze,sign*(r-.033),(sill+spring)/2,-.038,.087,spring-sill,.108);
    for(const offset of [.434,1.292]) {
      b.box(m.bronze,sign*offset,(sill+spring)/2,-.063,.043,spring-sill,.118);
    }
  }
  for(const y of [1.709,2.749,3.772,4.787])b.box(m.bronze,0,y,-.074,2*r-.119,.047,.081);
}

function rear(k:Kit) {
  const {m}=k, b=k.at();
  b.box(m.blush,0,(floor+1.179)/2,west-.082,38.92,1.179-floor,.164);
  for(let i=-3;i<=3;i++)westWindow(k,i*5.56);
  for (const side of sides) {
    const x=side<0?south:north, gap=Math.abs(x)-19.46;
    const u=x-side*gap/2;
    b.box(m.ash,u,4.692,west-.087,gap+.01,8.943,.166);
    b.box(m.blush,u,2.993,west+.025,gap-.409,4.893,.069);
    b.frame(m.ivory,u,2.988,west+.089,gap-.277,5.014,.131,.092);
  }
  for(const [y,h,d,mat] of [[.383,.251,.164,m.deep],[.6,.184,.126,m.ivory],[7.948,.087,.116,m.deep],
    [8.123,.214,.14,m.ivory],[8.574,.047,.16,m.ochre],[8.715,.247,.31,m.ivory]] as const) {
    b.box(mat,(north+south)/2,y,west+.011,north-south,h,d);
  }
}

function sideDoor(k:Kit,b:Bay,u:number) {
  const {m}=k;
  b.frame(m.ivory,u,2.372,.136,3.908,4.294,.152,.357);
  b.frame(m.bronze,u,2.362,.288,3.668,4.163,.092,.137);
  b.box(m.deep,u,4.573,.227,4.169,.197,.469);
  b.box(m.ivory,u,4.694,.249,4.316,.1,.516);
  for(const s of sides) {
    const x=u+s*.872;
    b.box(m.oak,x,2.314,.153,1.718,4.057,.082);
    b.frame(m.edge,x,2.469,.192,1.621,3.561,.049,.023);
    for(const [y,h] of [[1.234,.77],[2.997,2.059]]) {
      b.box(m.wood,x,y,.201,1.407,h,.049);
      b.frame(m.bronze,x,y,.239,1.411,h,.057,.067);
    }
    b.box(m.edge,x-s*.578,1.481,.283,.067,.61,.158);
  }
}

function flank(k:Kit,x:number,sign:number) {
  const {m}=k, b=k.at(x,0,-sign*Math.PI/2);
  // Keep the end bay on its own masonry joint, aligned with the two
  // sides of the lantern. The side doors sit in the flanking wall runs.
  const wall=(left:number,right:number,projection:number)=>{
    const u=(left+right)*.5*sign,w=right-left;
    b.box(m.ash,u,4.671,-.079,w,8.947,.16+projection*2);
    b.box(m.blush,u,1.189,.011+projection,w,1.894,.062);
    for(const [y,h,d,mat] of [[.385,.268,.161,m.deep],[.596,.133,.104,m.ivory],[2.165,.096,.134,m.ivory],
      [7.912,.117,.135,m.deep],[8.121,.231,.279,m.ivory],[8.548,.073,.199,m.ochre],[8.687,.171,.318,m.ivory]] as const)
      b.box(mat,u,y,.003+projection,w,h,d);
  };
  wall(west-.006,westBar,0);
  wall(eastBar,lip+.006,0);
  wall(westBar,eastBar,.016);
  for(const z of [-11.923,-35.811]) sideDoor(k,b,z*sign);
  for(const z of [-16.96,-21.02,-25.91,-30.38]) {
    const u=sign*z;
    b.frame(m.ivory,u,4.924,.076,3.697,4.901,.146,.121);
    b.frame(m.ochre,u,4.924,.147,3.497,4.669,.043,.047);
    b.panel(m.blush,u,4.924,.044,3.399,4.606);
    b.frame(m.deep,u,4.924,.065,3.216,4.416,.073,.061);
    for(let j=-5;j<=5;j++) {
      b.box(m.bronze,u+j*.229,6.657,.079,.049,.488,.065);
    }
    b.frame(m.ivory,u,6.657,.113,2.571,.598,.07,.084);
  }
}

function cheek(k:Kit,sign:number) {
  const {m}=k;
  const l=7.744, r=sign<0?-south:north;
  const b=k.at(sign*(l+r)/2,lip,Math.PI);
  const w=r-l;
  b.box(m.ash,0,4.685,-.094,w+.136,8.937,.179);
  b.box(m.deep,0,.412,.046,w,.317,.105);
  b.box(m.ivory,0,.658,.042,w,.112,.169);
  b.box(m.ivory,0,7.79,.09,w,.167,.211);
  b.box(m.deep,0,8.354,.036,w,.096,.166);
  for(let j=0;j<3;j++) {
    const x=(j-1)*w/3;
    const span=w/3-.44;
    b.frame(m.blush,x,4.182,.051,span,6.322,.224,.127);
    b.frame(m.ivory,x,4.182,.147,span-.292,6.038,.117,.13);
    b.frame(m.edge,x,4.183,.129,span-.664,5.782,.035,.051);
  }
}

function ceiling(k:Kit) {
  const {g,m}=k;
  const edge=octagon(7.441), roof:Point[]=[
    [south-.257,west-.269],[north+.249,west-.269],[north+.249,lip+.063],
    [edge[1][0],lip+.063],edge[2],edge[3],edge[4],edge[5],[edge[6][0],lip+.063],[south-.257,lip+.063],
  ];
  g.extrude({points:roof,holes:[clerestory]},9.014,.412,m.plaster);
  // The annular wall above the five openings closes the underside of
  // the octagon where it meets the gallery's lower attic.
  g.extrude({points:octagon(apothem+.458),holes:[octagon(7.403)]},8.186,1.049,m.ash);
  const perimeter=octagon(7.78);
  for (let i=1;i<=5;i++){
    const [x,z]=perimeter[i],[u,d]=perimeter[i+1];
    const beam=k.at((x+u)/2,(z+d)/2,Math.atan2(z-d,u-x));
    beam.box(m.ivory,0,8.771,0,Math.hypot(u-x,d-z)+.063,.318,.276);
    beam.box(m.ochre,0,8.542,0,Math.hypot(u-x,d-z),.084,.171);
  }
}

export function court(k:Kit) {
  parquet(k);
  rear(k);
  for(const s of sides) {
    flank(k,s<0?south:north,s);
    cheek(k,s);
  }
  ceiling(k);
}
