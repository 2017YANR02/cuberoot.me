import * as THREE from 'three';
import { pi, row, signs, rearWall, wallX, type Bank, type Frame } from './space-shanghai-bund07-kit';

// Only the customer side of the ground floor is interpreted here. The count
// and depth of the desks are estimates within the existing five central bays.
const pitch = 2.364;
const half = 1.5*pitch;
const deskZ = -9.615;
const top = 1.037;
const soffit = 2.778;

function bankMark(k:Bank,f:Frame) {
  // The outer silhouette follows the existing cast marks on either side of
  // the main entrance. Preserve the two pierced fields in the enamel.
  const mark = new THREE.Shape();
  mark.moveTo(0,.78).lineTo(-.38,.24).bezierCurveTo(-.77,-.302,-.304,-.478,0,-.77)
    .bezierCurveTo(.304,-.478,.77,-.302,.38,.24).closePath();
  const topHole = new THREE.Path();
  topHole.moveTo(0,.59).lineTo(-.286,.179).lineTo(0,-.158).lineTo(.286,.179).closePath();
  mark.holes.push(topHole);
  for(const s of signs) {
    const cut=new THREE.Path();
    cut.moveTo(.33*s,.092).lineTo(.059*s,-.223).lineTo(.059*s,-.555)
      .bezierCurveTo(.272*s,-.354,.528*s,-.216,.33*s,.092).closePath();
    mark.holes.push(cut);
  }
  f.add(k.m.blue,new THREE.ExtrudeGeometry(mark,{depth:.069,curveSegments:9,bevelEnabled:false})
    .scale(.509,.509,.509));
}

// A few characteristic profile changes are kept even on the deep wall,
// since this surface is seen through the glass from the visitor's side.
function backdrop(k:Bank) {
  const {m,room}=k;
  const f=room.at(0,0,rearWall);
  f.box(m.dark,0,2.171,.138,7.187,3.987,.211);
  f.box(m.stone,0,2.274,.285,6.77,3.461,.088,.51);
  f.box(m.green,0,.331,.28,6.893,.442,.122);
  for(const s of signs){
    f.box(m.brass,3.409*s,2.235,.324,.042,3.527,.032);
    f.box(m.sand,3.509*s,2.232,.318,.134,3.73,.057);
    f.box(m.walnut,2.427*s,1.182,.336,1.652,1.023,.037);
    for(const i of row(6))f.box(m.dark,s*(1.759+i*.267),1.187,.359,.031,.973,.026);
    f.box(m.walnut,2.218*s,2.46,.334,.018,3.092,.013);
    f.box(m.brass,0,2.374+s*.939,.349,6.74,.019,.017);
  }
  bankMark(k,f.at(-.913,2.339,.339));
  f.text(m.navy,'盘谷银行',.288,2.513,.351,1.743,.334);
  f.text(m.blue,'Bangkok Bank',.288,2.109,.35,1.768,.234);
  for(const q of [-2.421,-1.214,0,1.214,2.421]){
    f.drum(m.bronze,q,4.147,.624,.097,.137,.109);
    f.drum(m.cream,q,4.078,.624,.079,.02);
    f.light(q,3.873,.628,.4);
  }
  f.box(m.ivory,0,4.247,.436,7.243,.16,.86);
  f.box(m.brass,0,4.196,.878,7.264,.034,.044);
}

function workstation(k:Bank,f:Frame) {
  const {m}=k;
  // Staff desk and monitor backs. No customer or account data is shown.
  f.box(m.walnut,0,.769,-.739,pitch-.016,.064,.627);
  f.box(m.dark,0,.707,-.991,pitch-.052,.058,.086);
  for (const s of signs)f.box(m.iron,s*.891,.363,-.928,.048,.735,.069);
  const monitor=f.at(.417,0,-.743,.129);
  monitor.round(m.iron,0,.817,0,.313,.029,.228,.048);
  monitor.box(m.silver,0,.946,0,.047,.231,.052);
  monitor.box(m.iron,0,1.161,.007,.594,.354,.061);
  monitor.box(m.mat,0,1.144,.047,.397,.237,.041);
  monitor.box(m.silver,0,1.156,.073,.063,.024,.014);
  for(const j of row(9))monitor.box(m.iron,-.137+.034*j,1.226,.069,.017,.033,.008);
  const chair=f.at(.007,0,-1.507,-.212);
  chair.drum(m.iron,0,.268,0,.036,.316,.036,8);
  for(const i of row(5)){
    const foot=chair.at(0,0,0,2*pi*i/5);
    foot.beam(m.iron,[0,.139,0],[.273,.091,0],.039,.047);
    foot.add(m.iron,new THREE.CylinderGeometry(.052,.052,.029,9).rotateX(pi/2),.267,.052,0);
  }
  chair.round(m.mat,0,.445,0,.477,.092,.457,.084);
  chair.box(m.iron,0,.605,-.225,.083,.381,.045);
  chair.add(m.mat,new THREE.SphereGeometry(1,12,8).scale(.244,.273,.061).rotateX(-.114),0,.772,-.219);
  for(const s of signs) {
    chair.box(m.iron,s*.246,.536,0,.025,.215,.043);
    chair.round(m.iron,s*.246,.651,0,.047,.032,.248,.018,2);
  }
}

function transactionWindow(k:Bank,desk:Frame,i:number) {
  const {m}=k;
  // One clear sheet on each side of a low opening, plus the full-width
  // upper pane. The opening has its own bronze sill, not a painted void.
  const opening=.49;
  const width=pitch-.112;
  const throat=.137;
  desk.pane(m.glass,0,(soffit+top+throat)/2,0,width,soffit-top-throat);
  for(const s of signs){
    desk.pane(m.glass,s*(width+opening)/4,top+throat*.5,0,(width-opening)/2,throat);
    desk.box(m.silver,s*(opening/2+.018),top+throat*.5,.003,.034,throat,.037);
  }
  desk.box(m.silver,0,top+throat,.002,opening+.052,.02,.038);
  desk.box(m.bronze,0,top+.013,.011,.492,.024,.32);
  desk.box(m.iron,0,top+.026,.04,.431,.011,.151);
  desk.round(m.silver,0,top+.031,.051,.397,.009,.117,.026);
  desk.box(m.walnut,0,.555,0,pitch-.072,.81,.82);
  desk.box(m.dark,0,.143,.006,pitch-.048,.275,.777);
  desk.box(m.green,0,.237,.421,pitch-.033,.133,.091);
  desk.box(m.dark,0,.637,.421,pitch-.04,.706,.046);
  desk.box(m.walnut,0,.626,.449,pitch-.185,.546,.021);
  for(const s of signs) {
    desk.box(m.brass,0,.632+s*.279,.466,pitch-.19,.013,.009);
    desk.box(m.brass,s*(pitch-.19)*.5,.632,.466,.014,.56,.009);
  }
  for(const q of row(11))desk.box(m.dark,(q-5)*.173,.64,.469,.021,.467,.019);
  desk.box(m.brass,0,.303,.457,pitch-.028,.038,.044);

  const plaque=desk.at(0,2.918,.586);
  plaque.box(m.brass,0,0,-.036,.455,.351,.064);
  plaque.box(m.navy,0,0,-.002,.412,.316,.027);
  plaque.text(m.paper,String(i+2),0,0,.02,.094,.192);
  // A perforated speaker and small pen cradle recur at each bay.
  const speaker=desk.at(.517,1.398,.024);
  speaker.add(m.silver,new THREE.CylinderGeometry(.08,.08,.031,16).rotateX(pi/2));
  speaker.add(m.iron,new THREE.CylinderGeometry(.059,.059,.009,16).rotateX(pi/2),0,0,.019);
  for(const q of row(5)){
    const d=(q-2)*.018;
    speaker.box(m.silver,0,d,.025,.11-d*d*22,.007,.0045);
  }
  const cradle=desk.at(-.602,top,.293);
  cradle.round(m.navy,0,.012,0,.219,.024,.14,.028,3);
  cradle.beam(m.silver,[-.042,.018,0],[.014,.149,.015],.012,.012,true);
  cradle.drum(m.brass,-.044,.031,0,.023,.027,.017,9);
  cradle.tube(m.iron,[[.015,.148,.016],[.095,.071,.026],[.104,.027,-.042],[.05,.026,-.011]],.003,9,4);
  // Number holders and signature slips overlap on the white marble ledge.
  const holder=desk.at(.799,top,.273,.079);
  holder.box(m.navy,0,.007,0,.264,.014,.27);
  holder.box(m.paper,0,.019,.003,.221,.01,.236);
  for(const r of row(4))holder.box(m.blue,0,.0246,-.051+r*.031,.148,.0015,.006);
  holder.box(m.silver,0,.0241,-.095,.083,.014,.021);
  workstation(k,desk);
}

export function bankingCounter(k:Bank) {
  const {m,room}=k;
  backdrop(k);
  const f=room.at(0,0,deskZ);
  f.round(m.stone,0,top-.05,0,2*half+.384,.1,1.102,.137,4);
  f.round(m.green,0,top-.132,0,2*half+.31,.066,1.037,.101,4);
  f.round(m.brass,0,top-.101,0,2*half+.32,.014,1.051,.104,4);
  for(const j of [-1,0,1])transactionWindow(k,f.at(j*pitch,0,0),j);
  for(const j of [-1.5,-.5,.5,1.5]) {
    const x=j*pitch;
    f.box(m.dark,x,.561,.359,.084,.794,.174);
    f.box(m.brass,x,.602,.452,.033,.639,.032);
    f.box(m.bronze,x,1.927,.003,.116,1.792,.169);
    f.box(m.brass,x,1.919,.092,.027,1.717,.017);
    if(Math.abs(j)<1){
      // Short privacy returns stop well above the level of the writing ledge.
      f.box(m.silver,x,1.065,.295,.032,.043,.464);
      f.box(m.silver,x,1.504,.289,.031,.042,.429);
      f.box(m.silver,x,1.294,.495,.018,.406,.018);
      f.at(x,1.296,.286,pi/2).pane(m.glass,0,0,0,.391,.421);
    }
  }
  // Transom canopy rests on both end piers. Slim downlights illuminate
  // numbered recesses without creating additional live point lights.
  f.box(m.dark,0,2.933,-.014,7.556,.349,1.043);
  f.box(m.green,0,2.793,.509,7.632,.083,.079);
  f.box(m.walnut,0,2.966,.509,7.614,.218,.087);
  f.box(m.brass,0,3.103,.513,7.685,.049,.139);
  f.box(m.sand,0,3.232,.008,7.767,.214,1.193);
  for(const j of [-1,0,1])for(const s of signs){
    const x=j*pitch+s*.525;
    f.drum(m.brass,x,2.757,.288,.069,.043,.071,12);
    f.drum(m.cream,x,2.73,.288,.057,.021,.059,12);
    f.light(x,2.629,.287,.453);
  }
  // Shallow timber and obscured glass screens mark the end of the
  // accessible area. The model does not open into private offices.
  for(const s of signs){
    const p=f.at(s*3.864,0,0);
    p.box(m.green,0,.538,.029,.382,1.081,.876);
    p.box(m.stone,0,2.845,.021,.322,3.592,.684,.46);
    p.box(m.brass,0,1.096,.032,.405,.053,.91);
    p.box(m.sand,0,3.377,.037,.474,.164,1.207);
    p.box(m.brass,0,3.472,.027,.433,.039,1.178);
    const width=wallX-3.967;
    const wing=f.at(s*(wallX-width/2),0,-.033);
    wing.box(m.dark,0,2.256,0,width,4.537,.214);
    wing.box(m.sand,0,3.92,.129,width-.068,1.105,.076);
    wing.box(m.walnut,0,1.686,.105,width-.106,3.324,.047);
    wing.box(m.linen,0,2.163,.129,width-.338,1.684,.034);
    for(const i of row(7))wing.box(m.bronze,(i-3)*.295,2.172,.164,.014,1.711,.051);
    for(const y of [.179,1.298,3.069,3.379])wing.box(m.bronze,0,y,.145,width-.071,.056,.066);
    for(const t of signs)wing.box(m.sand,t*.531,.731,.134,.967,.862,.02);
  }
}
