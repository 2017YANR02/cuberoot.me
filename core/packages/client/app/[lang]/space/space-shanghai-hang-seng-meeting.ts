import * as THREE from 'three';
import { tree } from './space-shanghai-planting';
import type { Plan } from './space-shanghai-block';
import { meeting as y, halfTurn, quarter, signs, type Frame, type Studio } from './space-shanghai-hang-seng-kit';

// The owner's plan gives an eleven-metre clear perimeter zone, 2.70 m
// ceiling and 100 mm raised floor. Retain the 6.4 m column rhythm and
// step with the two corner curtain walls. Fittings interpret the tenant
// meeting suite photographs, not a claim about who occupies this floor.
const ceiling=y+2.7;
const perimeter:Plan = [
  [-21.735,3.2],[-11.08,3.2],[-11.08,11.05],[-3.2,11.05],[-3.2,21.735],
  [-16.83,21.735],[-16.83,20.786],[-20.786,20.786],[-20.786,16.83],[-21.735,16.83],
];

function shell(k:Studio) {
  const {root,m,slab}=k;
  k.floorFinish(m.wool,perimeter,y-.183,y,[
    [-21.735,-11.08,3.2,11.05],[-21.735,-3.2,11.05,16.83],[-20.786,-3.2,16.83,20.786],[-16.83,-3.2,20.786,21.735],
  ],.485);
  slab(m.plaster,perimeter,ceiling,.083);
  const faces = [root,root.sub(0,0,quarter)];
  for (const [index,f] of faces.entries()) {
    const s=index===0?-1:1;
    f.box(m.plaster,s*17.003,y+1.35,21.142,.321,2.7,1.306);
    f.box(m.inlay,s*18.792,y+.584,20.754,3.811,.078,.162);
    f.box(m.plaster,10.016*s,y+.361,21.48,13.613,.727,.542);
    f.box(m.coping,10.029*s,y+.745,21.415,13.64,.056,.667);
    f.box(m.frame,10.012*s,y+.782,21.528,13.437,.033,.103);
    for (const x of [3.38,6.4,9.6,12.8,16.056]){
      f.box(m.plaster,s*x,y+1.35,21.543,1.41,2.7,.404);
      if(x!==3.38&&x!==9.6) f.box(m.plaster,s*x,y+1.35,21.082,1.331,2.696,.574);
    }
    for (let i=0;i<11;i++) f.box(m.reveal,s*(3.751+1.241*i),y+.381,21.201,.012,.689,.025);
    for(let j=0;j<4;j++){
      const u=s*(4.8+j*3.2);
      f.box(m.metal,u,y+2.621,21.722,1.736,.134,.167);
      if(j===0||j===2)for(let b=0;b<(j?6:13);b++)
        f.box(m.coping,u,y+2.544-b*.035,21.687,1.666,.02,.065);
    }
  }
  root.box(m.plaster,-3.246,y+1.35,16.414,.142,2.7,10.738);
  root.box(m.plaster,-7.084,y+1.35,11.17,7.944,2.7,.236);
  root.box(m.plaster,-11.202,y+1.35,7.288,.258,2.7,8.164);
  root.box(m.plaster,-16.419,y+1.35,3.309,10.673,2.7,.23);
  for(const [x,w] of [[-18.977,5.493],[-12.558,2.837]]) {
    root.face(m.glass,x-w/2,x+w/2,y,ceiling,11.188);
    root.box(m.frame,x,y+.04,11.188,w,.071,.062);
    root.box(m.metal,x,y+1.201,11.188,w,.024,.034);
    for(const s of signs)root.box(m.frame,x+s*w/2,y+1.35,11.188,.071,2.703,.084);
    root.box(m.frame,x,ceiling-.056,11.188,w,.101,.101);
    if(w>4)root.box(m.frame,x,y+1.35,11.188,.08,2.706,.09);
  }
  root.box(m.frame,-15.106,ceiling-.077,11.188,2.291,.163,.126);
  for (const x of [-16.39,-13.82]) {
    root.box(m.metal,x,y+1.1,11.318,.041,.752,.042);
    for (const h of [.794,1.41])root.box(m.metal,x,y+h,11.243,.04,.04,.129);
  }

  // The four openings on each wall and the corner use transparent glass.
  for(let j=0;j<10;j++){
    const x=-3.73-1.756*j;
    root.box(m.reveal,x,ceiling-.009,16.383,.012,.018,10.219);
    if(j%2) {
      root.box(m.metal,x,ceiling-.038,16.383,.202,.073,9.889);
      for(const z of [13.32,16.278,19.244])root.box(m.light,x,ceiling-.079,z,.127,.027,2.739);
      for(const z of [11.695,20.874])root.box(m.frame,x,ceiling-.079,z,.092,.031,.311);
    }
  }
  for(const z of [11.779,20.284,8.781,5.382]){
    const x=z>10?-12.036:-16.467, w=z>10?16.431:9.593;
    root.box(m.metal,x,ceiling-.034,z,w,.065,.316);
    for (const s of signs)root.box(m.frame,x,ceiling-.072,z+s*.062,w-.213,.026,.041);
  }
  for(let i=0;i<7;i++){
    const z=11.994+i*1.464;
    root.box(m.metal,-3.369,y+1.35,z,.109,2.691,1.43);
    root.box(m.plaster,-3.432,y+1.482,z,.025,1.011,1.426);
    root.box(m.frame,-3.373,y+1.35,z-.729,.119,2.698,.017);
  }
}

function chair(k:Studio, f:Frame, x:number,z:number) {
  const {m}=k;
  f.cushion(m.plaster,0,y+.413,0,.533,.072,.526,.117);
  f.cushion(m.fabric,0,y+.467,0,.501,.081,.498,.114);
  f.cushion(m.plaster,0,y+.736,.264,.537,.435,.094,.044,.103);
  f.cushion(m.fabric,0,y+.756,.222,.473,.361,.059,.024,.103);
  for(const s of signs) {
    f.bar(m.metal,[s*.244,y+.385,.199],[s*.303,y+.067,-.221],.026,5);
    f.bar(m.metal,[s*.25,y+.385,-.179],[s*.296,y+.067,.255],.026,5);
    f.bar(m.plaster,[s*.254,y+.471,.209],[s*.297,y+.676,.09],.028,5);
    f.bar(m.plaster,[s*.279,y+.401,-.169],[s*.297,y+.676,-.174],.026,5);
    f.box(m.plaster,s*.291,y+.676,-.044,.051,.05,.335);
    for (const d of [-.221,.255]) f.add(m.frame,new THREE.CylinderGeometry(.046,.046,.045,7).rotateZ(quarter),s*.302,y+.048,d);
  }
  k.shadow(x,z,.517,.513,y);
}

function conference(k:Studio) {
  const {root,m}=k;
  const x=-10.735, z=16.37;
  for (let i=0;i<4;i++) {
    const u=x+(i-1.5)*1.428;
    root.cushion(m.plaster,u,y+.75,z,1.415,.082,1.979,.046);
    root.box(m.reveal,u,y+.694,z,1.387,.054,1.844);
    for(const s of signs) {
      const d=z+s*1.523;
      chair(k,root.sub(u,d,(s===1?0:halfTurn)+.046*Math.sin(u*5)),u,d);
      root.box(m.metal,u+s*.454,y+.37,z+s*.698,.082,.741,.083);
      root.box(m.wool,u+.174,y+.807,z+s*.649,.298,.019,.229);
      root.box(m.coping,u+.157,y+.822,z+s*.643,.257,.014,.201);
      root.bar(m.ink,[u+.353,y+.804,z+s*.551],[u+.362,y+.804,z+s*.731],.014,6);
      root.drum(m.marble,u-.305,y+.854,z+s*.478,.059,.126,.062,9);
      root.drum(m.oak,u-.305,y+.917,z+s*.478,.053,.006,.053,9);
      root.add(m.marble,new THREE.TorusGeometry(.032,.009,4,8),u-.363,y+.857,z+s*.478);
    }
    root.box(m.frame,u,y+.801,z,.371,.022,.153);
    root.box(m.metal,u,y+.814,z,.202,.006,.093);
    k.shadow(u,z,1.416,1.579,y);
  }
  for(const s of signs)chair(k,root.sub(x+s*3.424,z,-s*quarter),x+s*3.424,z);
  const f=root.sub(-4.316,16.081,quarter);
  k.shadow(-4.316,16.081,.816,1.21,y);
  f.box(m.frame,0,y+.789,0,.121,1.474,.079);
  f.box(m.frame,0,y+1.529,0,2.64,1.522,.159);
  f.box(m.ink,0,y+1.529,.091,2.537,1.422,.028);
  f.box(m.inlay,0,y+2.37,0,.221,.146,.165);
  f.add(m.ink,new THREE.CylinderGeometry(.038,.038,.051,8).rotateX(quarter),0,y+2.366,.094);
  for(const s of signs){
    f.box(m.frame,s*.511,y+.137,-.072,.059,.101,.773);
    f.bar(m.frame,[0,y+.432,0],[s*.511,y+.151,-.043],.042);
    for (const d of [-.416,.29]) f.drum(m.ink,s*.512,y+.046,d,.054,.083);
  }
  root.box(m.metal,-13.491,ceiling-.081,z,.058,.163,.076);
  root.cushion(m.plaster,-13.491,ceiling-.191,z,.43,.137,.368,.041);
  root.add(m.ink,new THREE.CylinderGeometry(.048,.052,.073,9).rotateZ(quarter),-13.26,ceiling-.187,z-.071);
  const rack=root.sub(-7.627,11.832);
  k.shadow(-7.627,11.832,6.104,.703,y);
  rack.box(m.oak,0,y+.39,0,6.104,.771,.703);
  rack.box(m.coping,0,y+.794,0,6.144,.068,.751);
  for(let i=0;i<6;i++){
    rack.box(m.reveal,(i-2.5)*1.013,y+.421,.354,.991,.626,.039);
    rack.box(m.metal,(i-2.5)*1.013+.303,y+.601,.393,.183,.019,.039);
    rack.box(m.oak,(i-2.5)*1.013,y+1.67,-.483,.979,1.659,.096);
  }
  rack.box(m.light,0,y+2.517,-.387,5.988,.046,.162);
  for(let j=0;j<2;j++){
    rack.box(m.frame,-1.957+j*.42,y+.998,.007,.31,.334,.382);
    rack.drum(m.metal,-1.957+j*.42,y+1.151,.007,.156,.058,.149);
  }
  rack.drum(m.plaster,1.689,y+1.011,0,.126,.373,.109,10);
  for(let j=0;j<7;j++){
    const x=1.691+.241*Math.cos(j*2.417), h=1.619+.133*Math.sin(j*1.49);
    rack.bar(m.green,[1.681,y+1.19,0],[x,y+h,.068*Math.cos(j)],.014,5);
    rack.add(m.coping,new THREE.IcosahedronGeometry(.076),x,y+h,.068*Math.cos(j));
  }
}

function lounge(k:Studio) {
  const {m,root}=k;
  const f=root.sub(-20.142,7.241,-quarter);
  k.shadow(-20.142,7.241,.978,6.33,y);
  f.cushion(m.oak,0,y+.232,.063,6.33,.443,.977,.119);
  f.cushion(m.green,0,y+.727,-.368,6.324,.819,.197,.084,-.041);
  for(let i=-2;i<=2;i++) f.cushion(m.fabric,i*1.244,y+.483,.086,1.227,.177,.788,.092);
  for(const s of signs) {
    f.drum(m.metal,s*1.521,y+.057,1.213,.378,.091,.376,12);
    f.drum(m.oak,s*1.521,y+.41,1.213,.078,.708,.092,9);
    f.drum(m.plaster,s*1.521,y+.773,1.213,.568,.072,.568,20);
    const z=7.241-s*1.521;
    k.shadow(-18.929,z,.743,.743,y);
    chair(k,root.sub(-17.996,z,-quarter-.08*s),-17.996,z);
    f.drum(m.light,s*1.521,y+2.162,1.213,.288,.208,.16,16);
    f.bar(m.frame,[s*1.521,y+2.221,1.213],[s*1.521,ceiling,1.213],.025);
  }
  const cabinet=root.sub(-11.831,7.105,quarter);
  k.shadow(-11.831,7.105,.871,6.138,y);
  cabinet.box(m.oak,0,y+1.335,-.427,7.561,2.666,.141);
  for (let j=0;j<32;j++)cabinet.box(m.clay,(j-15.5)*.214,y+1.34,-.325,.064,2.675,.094);
  cabinet.box(m.oak,0,y+.474,0,6.138,.941,.871);
  cabinet.box(m.marble,0,y+.951,.01,6.216,.054,.895);
  for(const h of [1.532,2.124]) {
    cabinet.box(m.oak,0,y+h,-.08,6.131,.063,.411);
    cabinet.box(m.light,0,y+h-.037,.087,6.011,.018,.066);
  }
  for (let j=0;j<13;j++) {
    const h=.189+(j%4)*.022;
    cabinet.box([m.coping,m.green,m.clay,m.ink][j%4],-2.1+.087*j,y+1.564+h/2,-.063,.075,h,.211);
  }
  for (const z of [4.415,10.217]){
    root.drum(m.inlay,-13.675,y+.313,z,.224,.607,.344,12);
    k.shadow(-13.675,z,.542,.542,y);
    tree(k.g,root.f(-13.675,y+.512,z),1.512,.451,m.oak,m.foliage);
  }
  const screen=root.sub(-16.053,3.424);
  screen.box(m.oak,0,y+1.35,.034,6.54,2.698,.094);
  for(let i=0;i<32;i++)screen.box(m.clay,(i-15.5)*.204,y+1.35,.085,.08,2.698,.062);
  screen.box(m.frame,0,y+2.541,.174,4.457,.084,.146);
  screen.box(m.light,0,y+2.498,.181,4.341,.031,.102);
  // Three relief panels echo the paired arched profiles on the crown.
  for (let i=-1;i<=1;i++) {
    const u=i*1.414;
    screen.box(m.oak,u,y+1.473,.141,1.305,1.578,.08);
    screen.box(m.plaster,u,y+1.473,.185,1.243,1.518,.024);
    for(let j=0;j<2;j++) {
      const x=u+(j===0?-.118:.12),h=y+1.28-i*.17+.235*j;
      const mat=j===0?m.green:m.fabric;
      screen.face(mat,x-.314,x+.314,y+.866,h,.206-j*.004);
      screen.add(mat,new THREE.CircleGeometry(.314,12,0,halfTurn),x,h,.206-j*.004);
    }
  }
}

export function riverMeeting(k:Studio) {
  shell(k);
  conference(k);
  lounge(k);
}
