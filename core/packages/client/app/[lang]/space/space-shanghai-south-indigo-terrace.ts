import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { deck, endFace, flank, halfLength, halfWidth, pi, sides, type IndigoKit } from './space-shanghai-south-indigo-kit';

function bar(k: IndigoKit) {
  const { g, m, box, rect, pane, sign, drum, soft } = k;
  const front = endFace(-1, 11.82);
  const top = deck + 4.51;
  box(m.oak, -7.639, top, 1.678, 8.699, .239, 17.861);
  box(m.dark, -7.621, deck + 2.278, 10.264, 8.445, 4.659, .371);
  box(m.dark, 4.134, deck + 2.217, 1.616, 15.159, 4.433, 17.201);
  // Glazed doors slide back against the fixed leaves. The opening leads
  // directly to the lower path between the raised banquettes and the rail.
  for (const [u,w] of [[-1.135, .846],[5.955, 7.853]]) {
    pane(m.clear, front, u, deck + 2.147, 0, w, 4.268);
    for (const s of sides) rect(m.dark, front, u + s * w / 2, deck + 2.156, 0, .11, 4.392, .178);
  }
  for (const z of [3.96,5.91,7.86]) rect(m.dark, front, z, deck+2.16, 0, .086,4.391,.146);
  rect(m.dark,front,4.193,deck+3.28,0,11.719,.118,.205);
  rect(m.lamp,front,.664,deck+3.175,.061,2.538,.037,.062);
  pane(m.clear,front,.657,deck+3.765,0,2.703,1.004);
  const river = flank(-1,-7.536,6.924);
  pane(m.clear,river,0,deck+2.196,0,8.55,4.382);
  for (let i = 0; i <= 5; i++) rect(m.dark,river,(i-2.5)*1.712,deck+2.21,0,.09,4.43,.138);
  pane(m.blue,flank(-1,4.184,7.018),0,deck+2.199,.019,15.292,4.405,239,7,9);
  pane(m.blue,endFace(1,11.823),-1.687,deck+2.202,0,17.641,4.421,264,7,10);
  box(m.brick,-3.739,deck+2.196,.076,.383,4.424,9.871);
  box(m.marble,-5.977,deck+.573,.146,1.038,1.142,8.174);
  box(m.dark,-5.974,deck+1.16,.143,1.276,.094,8.387);
  box(m.lamp,-6.54,deck+1.108,.154,.066,.069,8.262);
  for (let j = 0; j < 3; j++) {
    const h = deck + .874 + j * .624;
    box(m.oak,-4.069,h,.116,.364,.077,7.498);
    box(m.lamp,-3.976,h+.041,.126,.089,.05,7.423);
    for (let i = 0; i < 15; i++) {
      const z = (i-7)*.475;
      const b = [m.gold,m.jade,m.copper,m.steel][(i+j)%4];
      const size = .14 + .087 * Math.abs(Math.sin(i*1.37+j));
      drum(b,-4.121,h+.039+size/2,z,.04,size,.068,6);
      drum(b,-4.121,h+.075+size,z,.023,.093,.026,6);
    }
  }
  sign(endFace(-1,3.945),'CHAR',[.045,deck+3.256,.015],2.167,.655,m.gold);
  for (const z of [-3.49,-1.795,-.214,1.843,3.496]) {
    box(m.dark,-5.984,deck+3.652,z,.026,1.533,.03);
    drum(m.copper,-5.981,deck+2.804,z,.074,.319,.258);
    drum(m.lamp,-5.981,deck+2.633,z,.216,.036);
  }
  for (const z of [-2.998,-1.52,-.004,1.637,3.235]) {
    drum(m.dark,-7.109,deck+.023,z,.224,.044,.267);
    drum(m.gold,-7.109,deck+.394,z,.036,.711,.051,8);
    soft(m.plum,-7.118,deck+.789,z,.471,.159,.459,.067);
    soft(m.plum,-7.314,deck+.988,z,.105,.413,.472,.046);
  }
  // Two shallow stemmed glasses, each with its own coaster and orange
  // slice. The outer bowl and the liquid have different tapers.
  for (const z of [.143,1.513]) {
    const x = -6.311;
    drum(m.honey,x,deck+1.212,z,.092,.011,.094,10);
    drum(m.steel,x,deck+1.221,z,.041,.008,.041,10);
    drum(m.steel,x,deck+1.265,z,.006,.087,.007,7);
    drum(m.clear,x,deck+1.341,z,.075,.076,.008,12);
    drum(m.silk,x,deck+1.34,z,.058,.052,.009,12);
    g.add(new THREE.CylinderGeometry(.033,.033,.008,10).rotateZ(pi / 2),m.gold,[x,deck+1.385,z+.066]);
  }
  for (let i = 0; i < 11; i++) box(m.copper,-7.68,deck+4.321,(i-5)*1.554+1.556,8.26,.163,.193);
}

function terraceFurniture(k: IndigoKit) {
  const { g, m, box, drum, rod, soft } = k;
  const level = deck + .36;
  // Two lit risers lead to the higher, sheltered strip. The back wall
  // of the northwest terrace is planted right up to the overhang.
  box(m.oak,-13.43,deck+.171,-4.178,3.349,.378,5.757);
  box(m.oak,-13.47,deck+.08,-1.124,3.225,.2,.36);
  box(m.blueLamp,-13.472,deck+.108,-.932,3.187,.043,.029);
  box(m.blueLamp,-13.439,deck+.269,-1.291,3.214,.039,.024);
  box(m.green,-11.874,deck+2.226,-4.304,.326,4.458,5.692);
  for (let i=0; i<137; i++) {
    const leaf = new THREE.OctahedronGeometry(1).scale(.117,.288,.181).rotateX(1.068*Math.sin(i*1.73));
    g.add(leaf, i%4 ? m.green : m.fern, [-12.034,level+.226+.432*Math.floor(i/16),-6.882+(i%16)*.34]);
  }
  box(m.oak,-14.955,level+.699,-4.552,.369,.126,4.792);
  box(m.oak,-15.026,level+.321,-4.549,.423,.112,4.822);
  for (const z of [-6.698,-4.576,-2.351]) box(m.dark,-14.98,level+.353,z,.119,.726,.183);
  for (const z of [-5.739,-3.247]) {
    box(m.dark,-12.57,level+.189,z,.912,.374,2.294);
    soft(m.vermilion,-12.235,level+.642,z,.185,.718,2.298,.078);
    soft(m.vermilion,-12.633,level+.402,z,.815,.17,2.237,.076);
    for (let j=0; j<11; j++) box(m.trim,-12.67,level+.491,z+(j-5)*.188,.671,.014,.048);
    box(m.dark,-13.51,level+.225,z,.479,.456,.965);
    box(m.oak,-13.523,level+.461,z,.557,.069,1.044);
    drum(m.silk,-13.511,level+.582,z,.064,.171,.059,8);
  }

  function stool(x: number, z: number, side: number) {
    for (const a of sides) for (const b of sides)
      rod(m.vermilion,[x+.224*a,deck,z+.206*b],[x+.176*a,deck+.744,z+.157*b],.029);
    box(m.vermilion,x,deck+.756,z,.402,.063,.385);
    box(m.dark,x,deck+.79,z,.353,.023,.333);
    for (const a of sides) {
      box(m.vermilion,x+.199*a,deck+.29,z,.023,.023,.381);
      rod(m.vermilion,[x-.16,deck+.757,z+.171*side],[x+.175*a,deck+.921,z+.189*side],.029);
    }
    box(m.vermilion,x,deck+.927,z+.196*side,.412,.04,.046);
  }
  for (const side of sides) {
    for (const z of [-8.628,-6.102,-3.58,-1.052,2.729,5.548,8.42]) {
      const x = side * 17.594;
      box(m.dark,x,deck+.549,z,.092,1.103,.092);
      box(m.dark,x,deck+.033,z,.379,.065,.393);
      box(m.oak,x,deck+1.091,z,1.123,.09,.613);
      drum(m.silk,x,deck+1.207,z,.046,.151,.06,8);
      stool(x,z-.611,-1);
      stool(x,z+.611,1);
    }
  }
  for (const x of [-10.546,-7.565,-4.642,2.899,6.141,9.338]) {
    box(m.dark,x,deck+.494,-11.417,.115,1.011,.115);
    box(m.oak,x,deck+1.042,-11.419,.997,.079,1.008);
    stool(x-.673,-11.414,-1);
    stool(x+.673,-11.414,1);
  }
  for (const [x,z] of [[-13.869,5.029],[-13.784,8.99],[14.76,-7.09],[14.07,3.213],[-14.006,-11.261]]) {
    drum(m.dark,x,deck+.318,z,.374,.63,.254,9);
    k.oval(m.green,x,deck+.847,z,.417,.457,.399);
  }
}

export function indigoTerrace(k: IndigoKit) {
  const { m, box, rect, pane, sign, emblem } = k;
  const roof = 112;
  box(m.oak,0,deck-.157,0,36.78,.314,24.58);
  // The room side and the roof services sit behind a deep, open stone
  // frame on both ends. Keep the three viewing sides open to the sky.
  box(m.stone,0,deck+4.694,1.602,24.006,.434,17.592);
  box(m.buff,0,107.96,1.59,23.902,4.033,17.533);
  box(m.steel,0,110.034,1.59,23.99,.338,17.584);
  box(m.dark,0,110.26,1.573,21.694,.183,15.885);
  box(m.steel,0,110.86,1.547,2.327,1.191,11.412);
  for (const s of sides) {
    const face = endFace(s,12.07);
    rect(m.stone,face,0,roof-2.481,-.381,23.674,4.962,.764);
    rect(m.dark,face,0,107.117,.028,19.539,.359,.144);
    sign(face,'hotel',[-5.958,109.77,.014],4.798,1.351);
    emblem(face,-2.115,109.862,.141,1.94);
    sign(face,'INDIGO',[3.771,109.679,.016],9.131,1.469);
    for (const d of sides) {
      box(m.stone,s*11.672,(deck+107.188)/2,d*10.718,.822,107.188-deck,2.249);
      box(m.lamp,s*12.115,deck+.29,d*10.666,.135,.239,1.363);
      const z = d*3.61+1.56;
      box(m.steel,s*6.616,110.861,z,6.671,1.077,4.753);
      box(m.dark,s*6.616,111.42,z,6.36,.082,4.379);
      for (let j=-4;j<=4;j++) box(m.steel,s*6.616,111.506,z+j*.459,6.17,.126,.208);
    }
    const side = flank(s,0,s<0 ? 7.23 : 10.425);
    pane(m.blue,side,0,106.584,.053,21.918,2.663,283+s*14,8,14);
    for (let j=0;j<15;j++) rect(m.dark,side,(j-7)*1.566,106.607,.095,.07,2.81,.17);
    for (const y of [105.231,107.935]) rect(m.dark,side,0,y,.076,22.087,.147,.246);
    for (let j=0;j<7;j++) rect(m.dark,side,0,108.447+j*.219,.044,10.941,.073,.142);
    box(m.dark,s*11.782,deck+4.328,1.474,.338,.248,18.029);
  }
  // The terrace has an opaque knee wall, a luminous strip below its
  // wood coping, a glass windbreak and a stainless handrail.
  for (const s of sides) for (const end of [false,true]) {
    const face = end ? endFace(s,halfLength-.126) : localFace(0,s*(halfWidth-.105),s<0 ? pi : 0);
    const span = end ? 24.477 : 36.449;
    rect(m.dark,face,0,deck+.471,0,span,.962,.217);
    rect(m.trim,face,0,deck+.672,.103,span-.022,.479,.115);
    rect(m.blueLamp,face,0,deck+.862,-.117,span-.178,.083,.032);
    rect(m.oak,face,0,deck+.958,-.032,end ? 23.962 : 36.844,.084,.364);
    pane(m.clear,face,0,deck+1.126,.056,span-.041,.299);
    rect(m.steel,face,0,deck+1.281,.047,span-.039,.046,.067);
    const count = end ? 12 : 18;
    for (let j=0;j<count;j++) rect(m.steel,face,span*((j+.5)/count-.5),deck+1.121,.037,.043,.334,.059);
  }
  bar(k);
  terraceFurniture(k);
}
