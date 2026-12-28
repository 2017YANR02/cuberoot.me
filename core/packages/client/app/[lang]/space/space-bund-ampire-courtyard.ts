import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { ends, opening, sequence, type Ampire, type Opening } from './space-bund-ampire-kit';

// The west wall faces the reflecting bowl in Museum Square. The windows of
// the original stair are offset half a storey from the occupied rooms.
const west = localFace(0, -18.45, Math.PI);

export function ampireCourtyard(k: Ampire) {
  const { g, box, m, wall, arch, sash, pipe, lamp, plane, relief } = k;
  const upper = [-14.633,-10.137,-6.873,-3.554,3.554,6.873,10.137,14.633];
  const ground = [-14.633,-10.137,-6.873,3.554,6.873,10.137,14.633];
  const landings = [opening(0,.059,1.996,2.325,.425,.578), opening(0,3.286,1.677,3.539,.8385,.34),
    opening(0,7.974,1.699,2.383,0,.35), opening(0,10.849,1.686,2.242,0,.34)];
  const windows: Opening[] = [];
  for (const u of upper) {
    windows.push(opening(u,5.609,1.353,2.247,.086,.243), opening(u,10.096,1.358,2.23,.096,.243));
    if (Math.abs(u)<11) windows.push(opening(u,14.218,1.318,1.436,0,.194));
  }
  const lobby = ground.map(x=>{
    const outer=Math.abs(x)>12;
    return opening(x,outer?.281:.775,outer?1.503:1.195,outer?3.614:3.146,.138,.333);
  });
  const doors=[-3.705,-1.952].map(x=>opening(x,.08,1.121,2.074,0,.244));
  wall(west,[[-18.42,-.115],[16.8,-.115],[16.8,13.397],[11.996,13.397],
    [11.996,16.264],[-11.996,16.264],[-11.996,13.397],[-18.42,13.397]],
  [...windows,...landings,...lobby,...doors],m.brick,[
    [-16.168,2.993,-17.83,-15.397],[-13.098,2.993,-13.863,-11.238],
    [13.098,2.993,11.132,13.863],[16.168,2.993,15.397,16.775],
    [-4.513,1.889,-5.546,-4.279,1.943],[-2.829,1.889,-3.132,-2.526,3.443],
  ]);

  windows.forEach((o,i)=>{
    const glass=[m.blue,m.blue,m.amber,m.warm,m.blue,m.amber,m.blue][i%7];
    sash(west,o,glass,2,o.sill<14?1:0);
    box(west,o.x,o.sill-.047,-.053,o.w+.15,.109,.383,m.grey);
    box(west,o.x,o.sill-.011,.117,o.w+.237,.058,.106,m.stone);
    if (!o.rise) return;
    if (o.sill>9) arch(west,o,.216,.281,.009,.052,m.clay);
    box(west,o.x,o.sill-.299,.03,1.096,.068,.107,m.clay);
  });
  lobby.forEach(o=>{
    const x=o.x, outer=Math.abs(x)>12;
    arch(west,o,.007,.302,-.01,.041,m.clay,19);
    arch(west,o,.283,.336,.001,.052,m.fired);
    box(west,x,o.sill+o.h/2,-.348,o.w+.061,o.h+.074,.041,outer?m.blue:m.shop);
    for (const s of ends) box(west,x+s*(o.w/2-.032),o.sill+o.h/2,-.273,.067,o.h,.085,m.timber);
    if (outer) {
      for (const [y,h] of [[.414,.262],[2.862,.284]]) box(west,x,y,-.293,o.w,h,.161,m.wood);
      for (const s of ends) lamp(west,x+s*1.535,2.993,.008);
      box(west,x,.056,.278,2.142,.218,.82,m.step);
      box(west,x,.208,.143,1.889,.118,.574,m.step);
    }
  });
  // Two separate podia to the north and one continuous run to the south.
  for (const [u,w] of [[-10.063,2.788],[-6.926,2.738],[6.866,9.681]]) {
    box(west,u,.347,.316,w,.794,.715,m.step);
    box(west,u,.742,.339,w+.036,.068,.723,m.grey);
    box(west,u,.153,.756,w+.238,.416,.259,m.step);
  }
  const planter=7.811;
  box(west,planter,.882,.346,2.098,.23,.38,m.dark);
  box(west,planter,.997,.346,2.132,.036,.413,m.grey);
  for (const i of sequence(13)) {
    const x=planter+(i-6)*.154;
    const h=.144+.099*Math.sin(1.764*i)**2;
    const z=.339+.081*Math.cos(i*1.941);
    g.add(new THREE.IcosahedronGeometry(1,0).scale(.192,h,.165).rotateY(i),
      m.leaf,west(x,1.023+h*.317,z));
    for (let j=0; j<5; j++) {
      const a=j*Math.PI*.4+i*.607, r=h*(.89+.214*Math.cos(i+j));
      const leaf=new THREE.OctahedronGeometry(1).scale(.041,r,.061).rotateX(.78+.38*Math.cos(2.791*j)).rotateY(a);
      g.add(leaf,(i+2*j)%5<2?m.sprout:m.leaf,
        west(x+r*.671*Math.sin(a),1.047+h*.66,z+r*.671*Math.cos(a)));
    }
  }
  doors.forEach((o,i)=>{
    box(west,o.x,1.122,-.252,o.w+.004,o.h+.013,.069,m.timber);
    box(west,o.x,1.127,-.199,o.w-.16,o.h-.21,.068,m.wood);
    box(west,o.x+.363,1.131,-.141,.052,.218,.061,m.brass);
    for (const s of ends) box(west,o.x+s*.602,1.112,.043,.13,2.159,.139,m.grey);
    box(west,o.x,2.216,.074,1.567,.184,.214,m.grey);
    lamp(west,o.x-(i?.877:.808),1.889,.042);
  });
  // Slender freestanding camera post just clear of the service doors.
  const post=-3.195;
  g.beam(west(post,.009,.626),west(post,2.817,.626),.064,m.dark,.064,true);
  g.add(new THREE.CylinderGeometry(.078,.099,.126,10),m.dark,west(post,.056,.626));
  box(west,post,2.787,.686,.107,.158,.206,m.grey);
  for (const s of ends) {
    const u=post+s*.103;
    g.beam(west(post,2.824,.693),west(u,2.826,.714),.041,m.dark);
    g.beam(west(u,2.874,.648),west(u+s*.052,2.8,.883),.102,m.cream,.113);
    g.beam(west(u+s*.052,2.8,.883),west(u+s*.059,2.789,.919),.073,m.ink,.073,true);
  }
  const tunnel=landings[0];
  plane(west,0,1.253,-.589,2.078,2.479,m.shade);
  box(west,0,1.032,-.567,1.618,2.103,.082,m.step);
  for (const s of ends) {
    box(west,s*1.186,1.061,.013,.393,2.151,.167,m.russet);
    box(west,s*1.074,1.05,.105,.096,2.1,.196,m.clay);
    box(west,s*1.125,1.962,.132,.361,.134,.262,m.grey);
  }
  arch(west,tunnel,.018,.379,.002,.109,m.clay,25);
  arch(west,tunnel,.344,.436,.008,.157,m.russet);
  arch(west,tunnel,-.021,.071,.008,.182,m.grey);
  landings.slice(1).forEach((o,i)=>{
    sash(west,o,i<2?null:m.blue,2,1,i===0);
    box(west,0,o.sill-.101,-.045,2.044,.153,.424,m.grey);
    box(west,0,o.sill-.022,.121,2.132,.062,.18,m.stone);
    if (o.rise) arch(west,o,0,.217,.005,.058,m.clay,31);
  });
  // Carved apron of the square landing window, just above the large arch.
  for (const s of ends) {
    box(west,s*.959,9.066,.051,.223,2.821,.158,m.russet);
    box(west,s*1.067,10.326,.124,.237,.217,.245,m.clay);
    relief(west,[[s*.827,7.808],[s*.816,7.388],[s*.416,7.219],[s*.116,7.65]],.012,.117,m.clay);
    for (const j of sequence(4)) {
      g.add(new THREE.SphereGeometry(.074,7,5).scale(1,1.231,.689),m.fired,
        west(s*(.184+j*.138),7.516+.08*Math.sin(j*2.182),.144));
    }
  }
  g.add(new THREE.TorusGeometry(.178,.045,6,16),m.clay,west(0,7.61,.118));
  box(west,0,10.521,.074,2.138,.134,.199,m.fired);

  for (const [u,w] of [[-9.938,16.899],[9.369,14.817]]) {
    for (const y of [4.667,9.129,12.983])
      box(west,u,y,.05,w,.088,.155,m.fired);
    box(west,u,4.735,.048,w-.026,.071,.227,m.clay);
    // The lower of the paired string courses rises over every first-floor
    // sash. One continuous profile gives it tangent joints at the piers.
    const course: [number,number][]=[[u-w/2,8.336]];
    for (const x of upper.filter(x=>x*u>0)) for (let i=-4; i<=4; i++) {
      const t=i/4;
      course.push([x+.948*t,8.336+.154*(1-t*t)]);
    }
    course.push([u+w/2,8.336]);
    relief(west,[...course,...course.slice().reverse().map(([x,y]):[number,number]=>[x,y+.093])],-.013,.146,m.russet);
  }
  for (const [u,w] of [[-15.208,6.423],[14.398,4.8]]) {
    box(west,u,13.538,-.082,w,.93,.255,m.brick);
    box(west,u,14.115,-.078,w+.039,.216,.394,m.stone);
    box(west,u,14.258,-.079,w+.097,.087,.449,m.grey);
  }
  for (const u of [-11.872,-5.021,5.012,11.871]) {
    pipe(west,u,.217,15.935,.156);
    box(west,u,14.641,-.019,.434,2.723,.239,m.russet);
    box(west,u,13.312,.031,.546,.163,.272,m.clay);
    box(west,u,13.461,.048,.662,.112,.327,m.fired);
  }
  for (const x of [-11.693,11.693]) box(west,x,14.768,-.263,.564,3.089,.543,m.brick);
  box(west,0,15.912,.098,24.134,.209,.334,m.russet);
  box(west,0,16.046,.173,24.241,.088,.383,m.clay);
  box(west,0,16.168,.214,24.385,.134,.433,m.dark);
}
