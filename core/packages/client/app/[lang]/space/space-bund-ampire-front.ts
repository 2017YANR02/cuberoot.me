import * as THREE from 'three';
import { localFace, type Point } from './space-shanghai-block';
import { basement, east, ends, opening, sequence, type Ampire, type Opening } from './space-bund-ampire-kit';
import { entrance, pennant } from './space-bund-ampire-entrance';
import { oriel } from './space-bund-ampire-oriel';

// One pair of banded Ionic supports per aedicule. Stone feet sit on
// corbels below the line of the sill and carry a shell-headed pediment.
function pediment({ arch, box, g, m, relief }: Ampire, x: number) {
  for (const s of ends) {
    const u=x+1.205*s;
    box(east,u,5.272,.148,.368,.414,.304,m.grey);
    box(east,u,5.215,.222,.273,.29,.244,m.stone);
    for (const side of ends) {
      const t=u+side*.118;
      g.add(new THREE.CylinderGeometry(.058,.021,.228,8),m.grey,east(t,5.213,.345));
      g.add(new THREE.TorusGeometry(.062,.019,5,12),m.stone,east(t,5.326,.346));
    }
    g.add(new THREE.SphereGeometry(.074,9,5).scale(1,1.25,.65),m.grey,east(u,5.251,.348));
    box(east,u,5.419,.211,.507,.111,.385,m.cream);
    box(east,u,5.555,.204,.435,.137,.364,m.grey);
    box(east,u,5.698,.243,.546,.121,.451,m.stone);
    box(east,u,5.829,.229,.498,.122,.397,m.cream);
    g.add(new THREE.CylinderGeometry(.182,.213,1.783,16),m.stone,east(u,6.762,.216));
    for (const y of [5.889,7.47])
      g.add(new THREE.CylinderGeometry(.229,.226,.062,14),m.cream,east(u,y,.216));
    for (const y of [6.032,6.617,7.206]) {
      box(east,u,y,.219,.444,.274,.412,m.cream);
      box(east,u,y-.135,.223,.476,.061,.456,m.grey);
    }
    box(east,u,7.564,.21,.449,.106,.436,m.stone);
    box(east,u,7.744,.209,.527,.192,.471,m.grey);
    box(east,u,7.881,.243,.625,.071,.522,m.cream);
    box(east,u,8.123,.171,.436,.396,.398,m.stone);
    for (const t of ends) {
      const v=u+t*.173;
      const coil=sequence(22).map(i=>{
        const a=1.74+i*.441, r=.143-i*.00566;
        return new THREE.Vector3(v+t*Math.cos(a)*r,7.702+Math.sin(a)*r,.495+i*.0009);
      });
      const curve=new THREE.CatmullRomCurve3(coil);
      g.add(new THREE.TubeGeometry(curve,22,.024,5,false),m.cream);
      g.add(new THREE.CylinderGeometry(.133,.149,.105,14).rotateX(Math.PI/2),m.stone,east(v,7.703,.44));
      g.add(new THREE.SphereGeometry(.041,8,5),m.grey,east(v,7.701,.516));
    }
    g.add(new THREE.SphereGeometry(.139,12,8).scale(1,.719,1),m.stone,east(u,8.846,.221));
    box(east,u,8.724,.194,.334,.117,.37,m.grey);
  }
  box(east,x,8.033,.061,1.984,.207,.281,m.grey);
  box(east,x,8.239,.131,2.89,.126,.51,m.shade);
  for (const i of sequence(24))
    box(east,x+(i-11.5)*.116,8.34,.359,.077,.126,.127,m.cream);
  box(east,x,8.457,.188,3.026,.116,.588,m.stone);
  box(east,x,8.549,.191,3.139,.091,.653,m.cream);
  const spring = 8.577, span = 1.047;
  const dome = opening(x,spring-.24,2*span,span+.24,span);
  const outline: Point[] = sequence(25).map(i=>[x+span*Math.cos(i*Math.PI/24),spring+span*Math.sin(i*Math.PI/24)]);
  relief(east,outline,-.012,.222,m.grey);
  arch(east,dome,-.27,-.201,.184,.073,m.shade);
  arch(east,dome,-.223,-.159,.178,.145,m.cream);
  arch(east,dome,-.159,-.062,.167,.124,m.stone);
  arch(east,dome,-.062,.004,.156,.232,m.grey);
  arch(east,dome,-.009,.046,.158,.294,m.cream);
  g.add(new THREE.SphereGeometry(.117,12,8),m.stone,east(x,9.679,.239));
  // The small escutcheon and wreath are carved into the tympanum.
  const shield: Point[]=[[x-.196,9.109],[x,9.064],[x+.196,9.109],[x+.19,8.893],
    [x+.151,8.815],[x,8.746],[x-.151,8.815],[x-.19,8.893]];
  relief(east,shield,.197,.085,m.stone);
  for (const [i,a] of shield.entries()) {
    const b=shield[(i+1)%shield.length];
    g.beam(east(...a,.281),east(...b,.281),.021,m.cream,.021,true);
  }
  for (const t of [-1,0,1]) {
    g.beam(east(x+t*.082,9.079,.254),east(x+t*.115,9.177,.25),.039,m.stone);
    g.add(new THREE.SphereGeometry(.031,7,5),m.stone,east(x+t*.115,9.166,.251));
  }
  for (const s of ends) {
    const stem=sequence(10).map(j=>{
      const a=.28+j*.299;
      return new THREE.Vector3(x+s*(.268+.226*Math.sin(a)),8.867-.273*Math.cos(a),.238);
    });
    g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stem),13,.022,5,false),m.stone);
    for (const j of sequence(7)) {
      const a = .44+j*.366;
      const leaf = new THREE.SphereGeometry(1,8,5).scale(.046,.117,.047).rotateZ(s*(a-.61));
      g.add(leaf,m.stone,east(x+s*(.267+.189*Math.sin(a)),8.858-.249*Math.cos(a),.254));
    }
    g.add(new THREE.TorusGeometry(.122,.021,5,14,Math.PI*1.75).rotateZ(.622),
      m.stone,east(x+s*.596,8.735,.228));
  }
}

function upperGable({ box, g, relief, m }: Ampire, x: number) {
  relief(east,[[x-1.647,16.285],[x+1.647,16.285],[x,17.892]],.016,.114,m.stone);
  box(east,x,16.322,.119,1.901,.124,.28,m.grey);
  box(east,x,16.454,.11,2.104,.128,.348,m.cream);
  for (const side of ends) {
    const u=x+side*.79;
    box(east,u,15.675,.073,.142,1.174,.197,m.stone);
    box(east,u,16.152,.129,.197,.117,.275,m.shade);
    g.add(new THREE.CylinderGeometry(.103,.044,.204,8),m.cream,east(u,15.211,.146));
    box(east,x+side*1.889,16.182,.081,.367,.183,.494,m.grey);
  }
  // Fold each course at the ridge, sharing a mitre at the apex.
  for (const [dx,dy,z,w,d,mat] of [
    [1.92,16.141,.16,.222,.489,m.shade],
    [1.973,16.269,.204,.264,.607,m.stone],
    [2.024,16.424,.219,.087,.659,m.cream],
    [2.054,16.487,.174,.046,.597,m.dark],
  ] as const) {
    const a=Math.atan2(1.877,dx), h=w*.5/Math.cos(a);
    const edge=(s:number,t:number):Point=>[x+s*(dx+t*w*.5*Math.sin(a)),dy+t*w*.5*Math.cos(a)];
    relief(east,[edge(-1,1),edge(-1,-1),[x,dy+1.877-h],edge(1,-1),edge(1,1),[x,dy+1.877+h]],
      z-d/2,d,mat);
  }
  for (let i=-2; i<=2; i++) {
    const u=x+i*.156, r=i%2===0?.149:.09;
    relief(east,[[u-.075,16.792],[u,16.792+r],[u+.075,16.792],[u,16.792-r]],.126,.028,m.fired);
  }
}

// Window heights are from the 25 m scale on the DCA Yuanmingyuan Road
// elevation. Note the upper loggia's striped piers and its separate apron.
function bays(k: Ampire, s: number) {
  const { box, wall, sash, arch, awning, relief, pipe, g, m } = k;
  const centre = s*6.681;
  const store = [3.525,6.681,9.837].map(x=>opening(x*s,1.383,1.512,2.48,0,.344));
  const first = [3.548,6.681,9.812].map((x,i)=>
    i===1 ? opening(x*s,5.696,1.89,2.17,0,.344) : opening(x*s,5.696,1.571,2.412,.164,.255));
  const gallery = [3.678,6.681,9.684].map(x=>opening(x*s,10.137,2.22,2.526,.203,.29));
  const attic = [3.718,6.681,9.644].map((x,i)=>
    i===1 ? opening(x*s,14.358,1.288,1.814,0,.193) : opening(x*s,14.358,1.897,1.352,0,.228));
  const holes = [...store.map(o=>basement(o.x)),...store,...first,...gallery,...attic];
  wall(east,[[s*2.334,-.12],[s*11.996,-.12],[s*11.996,16.369],[centre+s*1.953,16.369],
    [centre,18.194],[centre-s*1.953,16.369],[2.334*s,16.369]],holes);
  function shop(o: Opening, i: number) {
    const f=localFace(o.x,0,0);
    // Keep the copper stops around the through-glazed exhibition windows.
    for (const t of ends) {
      box(f,t*.718,2.611,-.276,.062,2.456,.081,m.dark);
      box(f,t*.657,2.611,-.235,.027,2.452,.034,m.copper);
      box(f,0,2.623+t*1.19,-.267,1.423,.057,.094,m.dark);
    }
    box(f,0,1.462,-.208,1.408,.023,.028,m.copper);
    box(f,0,3.996,.012,2.241,.406,.119,m.grey);
    box(f,0,3.846,.052,1.647,.077,.163,m.stone);
    box(f,0,1.37,-.079,1.569,.104,.358,m.grey);
    box(f,0,.984,.031,1.609,.468,.104,m.russet);
    box(f,0,.773,.076,1.644,.069,.11,m.fired);
    k.blindArch(f);
    awning(f,0,1.665+(i===1?.021:0),3.76);
  }
  store.forEach(shop);
  first.forEach(o=>{
    sash(east,o,null);
    if (o.rise) {
      arch(east,o,.018,.237,.004,.061,m.clay,23);
      arch(east,o,-.014,.025,-.022,.117,m.fired);
      arch(east,o,.226,.289,.008,.073,m.clay);
      for (const side of ends) {
        const a=2*Math.atan(2*o.rise/o.w);
        const x=o.x+side*(o.w/2+.248*Math.sin(a));
        const y=o.sill+o.h-o.rise+.248*Math.cos(a);
        box(east,x,(y+7.593)/2,.033,.086,y-7.593,.091,m.clay);
        box(east,x,7.601,.047,.119,.057,.137,m.fired);
      }
    }
  });
  pediment(k,centre);
  pennant(k,s,centre);
  for (const [y,h,z,d,mat] of [
    [1.33,.081,.019,.114,m.stone],[4.251,.069,.009,.134,m.fired],
    [4.409,.218,.038,.141,m.russet],[4.548,.084,.079,.192,m.fired],
    [4.629,.067,.113,.242,m.clay],[4.707,.072,.144,.277,m.grey],
    [5.167,.836,.056,.179,m.stone],[5.592,.083,.108,.269,m.grey],
    [5.681,.072,.069,.283,m.cream],[9.759,.065,.049,.153,m.fired],
    [10.008,.092,.081,.224,m.clay],[10.085,.087,.153,.383,m.stone],
    [13.372,.075,.061,.267,m.fired],[13.852,.936,.036,.167,m.stone],
    [14.327,.076,.096,.281,m.grey],[14.393,.063,.114,.284,m.cream],
  ] as const) box(east,6.837*s,y,z,9.076,h,d,mat);

  for (const i of sequence(43)) {
    const u=s*(2.531+i*.204);
    box(east,u,9.913,.057,.105,.177,.184,m.clay);
    box(east,u,9.865,.052,.136,.071,.123,m.russet);
  }
  gallery.forEach((o,i)=>{
    sash(east,o,s===1 ? [m.blue,m.amber,m.warm][i] : [m.warm,m.amber,m.blue][i],4,1);
    arch(east,o,-.012,.045,-.033,.121,m.fired);
    arch(east,o,.046,.705,.004,.035,m.clay,28);
    arch(east,o,.715,.782,.014,.071,m.clay);
    const x=o.x;
    relief(east,[[x-.114,12.564],[x+.114,12.564],[x+.207,13.374],[x-.207,13.374]],.038,.206,m.grey);
    relief(east,[[x-.075,12.614],[x+.075,12.614],[x+.126,13.31],[x-.126,13.31]],.235,.044,m.stone);
    box(east,x,13.324,.135,.484,.124,.363,m.cream);
    box(east,x,13.279,.175,.382,.063,.293,m.grey);
    box(east,x,13.397,.154,.512,.041,.361,m.stone);
    box(east,x,13.848,.141,.246,.965,.208,m.russet);
    box(east,x,14.379,.153,.332,.099,.237,m.cream);
  });
  for (const x of [5.18,8.182]) for (const y of [10.382,11.288,12.176])
    box(east,x*s,y,.004,.774,.413,.058,m.stone);
  attic.forEach((o,i)=>{
    sash(east,o,i===1&&s<0 ? m.warm : i===2 ? m.amber : m.blue,i===1?2:3,1);
    if (i!==1) {
      // Each of the three short attic sashes has its own paired panes.
      for (const j of [-1,0,1]) box(east,o.x+j*o.w/3,15.034,-.194,.027,1.26,.038,m.timber);
      box(east,o.x,15.763,.026,2.066,.128,.173,m.grey);
    }
  });
  upperGable(k,centre);
  for (const [u,width] of [[3.484,2.283],[9.941,2.511]]) {
    const x=u*s;
    box(east,x,16.026,.031,width,.351,.249,m.stone);
    box(east,x,16.099,.135,width,.133,.376,m.shade);
    box(east,x,16.202,.116,width,.119,.531,m.dark);
    box(east,x,16.291,.148,width,.056,.637,m.grey);
    for (const t of ends) {
      const f=x+t*.613;
      g.beam(east(f,16.315,.347),east(f,16.524,.385),.044,m.dark);
      box(east,f,16.557,.386,.168,.087,.144,m.dark);
      box(east,f,16.572,.305,.128,.073,.028,m.light);
    }
    g.beam(east(x-width/2,16.499,.351),east(x+width/2,16.499,.351),.021,m.dark);
  }
  // The end firewalls sit above the lower, curved side wings.
  const u=s*11.609;
  box(east,u,8.628,.098,.783,17.502,.375,m.brick);
  for (const [h,w,d,z,mat] of [
    [1.339,.807,.402,.096,m.stone],[4.631,.989,.561,.126,m.clay],
    [4.735,1.078,.602,.125,m.grey],[5.812,.795,.416,.103,m.stone],
    [10.432,.814,.431,.098,m.stone],[17.215,.868,.423,.111,m.grey],
    [17.359,.915,.507,.131,m.stone],[17.484,1.105,.586,.099,m.cream],
  ] as const) box(east,u,h,z,w,h===10.432?.456:.113,d,mat);
  g.add(new THREE.CylinderGeometry(.331,.201,.279,10),m.stone,east(u,17.658,.062));
  g.add(new THREE.CylinderGeometry(.334,.333,.063,10),m.cream,east(u,17.827,.062));
  pipe(east,s*11.112,.239,16.063,.254);
  pipe(east,s*2.428,.242,16.055,.278);
}

export function ampireFront(k: Ampire) {
  entrance(k);
  oriel(k);
  for (const side of ends) bays(k,side);
}
