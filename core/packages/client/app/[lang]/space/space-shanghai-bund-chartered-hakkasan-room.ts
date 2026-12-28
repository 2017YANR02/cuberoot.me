import * as THREE from 'three';
import { ceiling, both, level, pi, seq, type Frame, type Room } from './space-shanghai-bund-chartered-hakkasan-kit';

// Work inside the dogleg on the north return. The fifth floor sits above
// the 18.695 m cornice and below the 23.291 m underside of the roof deck.
function surfaces(k:Room) {
  const {box,add,m}=k;
  for (const [west,east,north,south] of [[9.445,.627,-13.61,14.41],[20.665,9.445,-8.96,14.41]]) {
    const u=(south+north)/2,v=(west+east)/2,w=south-north,d=west-east;
    const ground=new THREE.PlaneGeometry(w,d,Math.ceil(w/.77),Math.ceil(d/.77)).rotateX(-pi/2);
    add(ground,[u,0,v],m.slate);
    const soffit=new THREE.PlaneGeometry(w,d,Math.ceil(w/1.56),Math.ceil(d/1.56)).rotateX(pi/2);
    add(soffit,[u,ceiling,v],m.charcoal);
    box(north,ceiling/2,v,.182,ceiling+.013,d+.041,m.plum);
    box(north+.11,.133,v,.052,.266,d,m.lacquer);
  }
  box(14.41,ceiling/2,10.647,.182,ceiling+.011,20.05,m.plum);
  box(14.304,.134,10.649,.041,.268,20.039,m.lacquer);
  box(-11.273,ceiling/2,9.445,4.868,ceiling+.015,.19,m.lacquer);
  box(2.725,ceiling/2,20.665,23.48,ceiling+.015,.165,m.lacquer);
  // Flush timber and brass floor inserts leave continuous chair clearances.
  for(const [x,z,w,d] of [[-2.65,2.582,21.513,3.615],[11.322,4.698,5.812,7.759],
    [0,7.146,10.176,3.956],[.017,14.976,13.758,8.239],[12.719,15.505,3.127,9.529]]) {
    add(new THREE.PlaneGeometry(w,d,Math.ceil(w/.874),Math.ceil(d/.861)).rotateX(-pi/2),[x,.003,z],m.walnut);
    for(const s of both) {
      add(new THREE.PlaneGeometry(w,.023).rotateX(-pi/2),[x,.006,z+s*(d/2-.046)],m.bronze);
      add(new THREE.PlaneGeometry(.023,d-.102).rotateX(-pi/2),[x+s*(w/2-.046),.006,z],m.bronze);
    }
  }
}

function windows(k:Room) {
  const {m,box,spot}=k;
  // These are the inner linings of the actual sashes in charteredAttic.
  // Retain the historic mullions, sill heights, glazing depths and piers.
  const windows=[-11.347,-4.96,0,4.96,11.347];
  let last=-13.533;
  function pier(a:number,b:number) {
    const w=b-a;
    box((a+b)/2,ceiling/2,.66,w,ceiling,.072,m.lacquer);
    for (const s of both) {
      box((a+b)/2+s*(w/2-.142),2.01,.713,.039,4.009,.047,m.gold);
      box((a+b)/2+s*(w/2-.242),2.01,.704,.022,4.005,.022,m.bronze);
    }
  }
  for(const x of windows) {
    const wing=Math.abs(x)>9;
    const w=wing?1.892:3.758,sill=(wing?19.15:19.083)-level,top=(wing?21.971:21.838)-level;
    pier(last,x-w/2);
    last=x+w/2;
    box(x,sill/2,.663,w,sill,.074,m.plum);
    box(x,sill-.011,.739,w+.193,.064,.236,m.pearl);
    box(x,(top+ceiling)/2,.659,w,ceiling-top,.078,m.lacquer);
    box(x,top+.046,.705,w+.327,.154,.175,m.pearl);
    for(const s of both)box(x+s*(w/2+.061),.5*(sill+top),.712,.173,top-sill,.139,m.pearl);
    box(x,3.596,.835,w+.376,.142,.392,m.bronze);
    box(x,3.523,.923,w+.291,.022,.054,m.amberGlow);
    spot(x,ceiling,1.308,.324);
  }
  pier(last,14.334);
  // Slim bronze blades between the celadon booths leave an open sightline
  // through the centre bay at sitting and standing heights.
  for(const x of [-7.876,-2.48,2.48,7.728]) {
    box(x,ceiling/2,1.075,.458,ceiling,.725,m.lacquer);
    box(x,.217,1.082,.548,.427,.795,m.stone);
    box(x,3.91,1.094,.593,.342,.852,m.bronze);
    box(x,3.672,2.411,.182,.138,2.187,m.bronze);
    box(x,.215,2.442,.214,.397,2.115,m.lacquer);
    for(const i of seq(10)) {
      const z=1.534+.208*i;
      box(x,1.995,z,.179,3.259,.049,i%3===0?m.gold:m.bronze,.154);
    }
    box(x,1.996,3.469,.159,3.607,.109,m.lacquer);
    box(x,1.986,3.531,.076,3.291,.017,m.amberGlow);
  }
}

function cornices(k:Room) {
  const {m,box,spot}=k;
  // Ribs stop at the brass picture rail. Its concealed strip bounces off
  // the dark ceiling, with a separate line in blue over the dining cage.
  for (const x of [-7.876,-2.48,2.48,7.728]) {
    box(x,4.093,5.077,.421,.354,8.794,m.lacquer);
    box(x,3.908,5.077,.221,.036,8.763,m.bronze);
    for(const z of [4.696,8.082])spot(x,3.891,z,.539);
  }
  for(const z of [4.23,5.683]) {
    box(-2.593,4.131,z,21.866,.283,.146,m.bronze);
    box(-2.591,4.002,z,21.781,.045,.04,m.amberGlow);
  }
  for (const x of [-7.882,-2.473,2.473,7.882]) {
    box(x,4.029,15.086,.368,.496,11.269,m.lacquer);
    for(const s of both)box(x+.199*s,3.913,15.086,.046,.068,11.209,m.azure);
  }
  for(const z of [10.329,15.046,19.729]) {
    box(.009,3.734,z,17.875,.162,.364,m.lacquer);
    box(.015,3.647,z,17.811,.036,.037,m.bronze);
    for(const x of [-5.04,-.132,5.04])spot(x,3.651,z,.787);
  }
}

function suite(k:Room) {
  const {box,spot,m}=k;
  // A two-leaf pocket door pulled completely into the side reveals.
  for(const [a,b] of [[.665,5.778],[7.626,8.755]]) {
    box(8.241,ceiling/2,(a+b)/2,.176,ceiling,b-a,m.plum);
    for(const s of both)box(8.35,.977,(a+b)/2+s*((b-a)/2-.066),.059,1.954,.054,m.bronze);
  }
  box(8.241,3.568,6.702,.176,1.402,1.867,m.lacquer);
  box(8.241,2.857,6.702,.334,.122,2.254,m.bronze);
  for(const s of both) {
    const z=6.702+s*.923;
    box(8.246,1.408,z,.353,2.825,.148,m.lacquer);
    box(8.059,1.402,z,.035,2.799,.058,m.gold);
    box(8.241,1.401,z-s*.099,.085,2.812,.091,m.plum);
    box(8.244,1.107,z-s*.145,.034,.367,.031,m.gold);
  }
  box(11.342,ceiling/2,8.739,6.19,ceiling,.152,m.plum);
  // Gold fluting in the window suite, repeated between broad leather panels.
  for(const x of [8.35,14.273]) for(const i of seq(5)) {
    const z=1.18+i*.952;
    for(const s of both) box(x,2.052,z+s*.393,.047,4.104,.042,m.bronze);
    box(x,2.014,z,.052,3.915,.599,m.lacquer);
    box(x,2.016,z-.28,.057,3.926,.019,m.gold);
  }
  for(const x of [8.782,13.881]) {
    box(x,4.083,4.71,.243,.379,7.973,m.lacquer);
    for(const z of [2.473,6.783])spot(x,3.894,z,.69);
  }
  // An inset service cupboard behind the loose chairs.
  const back=k.frame(11.341,8.354,pi);
  back.box(0,.448,0,4.787,.894,.592,m.lacquer);
  back.box(0,.915,.012,4.913,.065,.672,m.stone);
  for(const i of seq(6)) {
    const x=(i-2.5)*.779;
    back.box(x,.466,.301,.754,.731,.043,m.walnut);
    back.box(x+.268*(i%2?-1:1),.649,.337,.048,.121,.056,m.gold);
  }
  for(const x of [-2.086,0,2.086]) {
    back.box(x,2.255,-.262,.156,2.61,.158,m.bronze);
    back.box(x,2.232,-.181,.057,2.235,.033,m.amberGlow);
  }
}

function panel(k:Room,f:Frame,width:number) {
  f.box(0,1.627,.024,width,3.239,.056,k.m.plum);
  for(const s of both) {
    f.box(0,1.62+1.478*s,.067,width-.074,.047,.049,k.m.bronze);
    f.box((width/2-.081)*s,1.623,.071,.057,2.95,.047,k.m.bronze);
  }
}

function aisles(k:Room) {
  const {box,frame,m}=k;
  box(-.01,ceiling/2,9.419,10.373,ceiling,.149,m.lacquer);
  box(-8.304,ceiling/2,9.419,1.344,ceiling,.15,m.plum);
  box(11.033,ceiling/2,9.419,6.757,ceiling,.15,m.plum);
  for(const s of both) {
    const x=s*6.411;
    box(x,3.559,9.421,2.483,1.447,.153,m.lacquer);
    box(x,2.825,9.426,2.673,.127,.348,m.bronze);
    for(const j of both) {
      const u=x+j*1.163;
      box(u,1.398,9.411,.223,2.812,.347,m.lacquer);
      box(u,1.394,9.228,.061,2.798,.047,m.gold);
      box(u,1.397,9.601,.062,2.797,.043,m.azure);
    }
  }
  for(const z of [10.673,19.277]) {
    panel(k,frame(-8.862,z,-pi/2),2.12);
    box(-8.688,1.925,z,.138,.643,.073,m.amberGlow);
    box(-8.685,2.259,z,.234,.078,.211,m.bronze);
    box(-8.685,1.598,z,.234,.078,.211,m.bronze);
    k.bounce(-8.354,1.921,z,.387);
  }
  for (const x of [-6.587,-2.184,2.184,6.587]) {
    const door=frame(x,20.569,pi);
    door.box(0,1.583,0,3.935,3.161,.072,m.plum);
    door.box(0,2.743,.063,2.072,.124,.172,m.bronze);
    for(const s of both) {
      door.box(.459*s,1.336,.068,.896,2.664,.076,m.lacquer);
      door.box(.848*s,1.372,.105,.048,2.427,.055,m.bronze);
      door.box(.096*s,1.192,.144,.049,.557,.067,m.gold);
      door.box(1.674*s,1.625,.093,.046,3.146,.14,m.gold);
    }
  }
}

export function shellLining(k:Room) {
  surfaces(k);
  windows(k);
  cornices(k);
  suite(k);
  aisles(k);
}
