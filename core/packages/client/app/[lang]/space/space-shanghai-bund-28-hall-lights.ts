import * as THREE from 'three';
import { axis, pair, pi, type Frame, type Hall } from './space-shanghai-bund-28-hall-kit';

export const lampX = 1.40;
export const lampZ = 2.13;
export const beamBottom = 4.373;

// The four fittings in the crossing have eight curved arms and a central
// opal diffuser. Each is hung from a ceiling beam by a short linked chain.
function chandelier(k: Hall, x: number, z: number) {
  const {frame,m}=k;
  const f=frame(x,beamBottom,z);
  f.spin(m.metal,0,0,0,[[.018,-.132],[.041,-.122],[.039,-.109],[.087,-.068],
    [.092,-.051],[.091,-.031],[.106,-.023],[.106,.012]],12);
  for (let i=0;i<4;i++) {
    const link = new THREE.TorusGeometry(.024,.006,4,9).scale(.76,1.36,1);
    if (i%2) link.rotateY(pi/2);
    f.add(m.metal,link,0,-.143-.049*i,0);
  }
  f.spin(m.metal,0,0,0,[[.024,-.859],[.162,-.781],[.181,-.739],[.164,-.694],
    [.066,-.628],[.066,-.486],[.098,-.451],[.071,-.412],[.094,-.376],
    [.098,-.342],[.068,-.321],[.023,-.321],[.018,-.297]],14);
  f.spin(m.opal,0,0,0,[[.009,-1.005],[.098,-.986],[.182,-.924],[.218,-.864],
    [.233,-.807],[.227,-.773],[.177,-.726]],20);
  f.spin(m.gold,0,0,0,[[.164,-.773],[.23,-.77],[.235,-.754],[.223,-.74],[.168,-.737]],18);
  f.cylinder(m.metal,0,-1.007,0,.023,.039,.042,10);
  for (let i=0;i<8;i++) {
    const a=frame(x,beamBottom,z,i*pi/4+pi/8);
    a.strip(m.metal,[[.131,-.713,0],[.178,-.784,0],[.276,-.801,0],[.388,-.74,0],
      [.438,-.637,0],[.446,-.52,0]],.014,8);
    a.strip(m.metal,[[.096,-.706,0],[.193,-.615,0],[.265,-.616,0],[.312,-.65,0],
      [.302,-.696,0],[.276,-.679,0]],.008,8,4);
    a.strip(m.gold,[[.273,-.785,0],[.352,-.698,0],[.368,-.621,0],[.338,-.566,0],
      [.291,-.577,0],[.307,-.604,0]],.007,7,4);
    a.spin(m.metal,.446,-.524,0,[[.016,-.016],[.033,.024],[.041,.038],[.035,.052],
      [.061,.065],[.062,.085]],8);
    a.spin(m.opal,.446,-.451,0,[[.043,0],[.055,.046],[.082,.116],[.087,.163],
      [.079,.177],[.034,.189],[.006,.191]],9);
    a.cylinder(m.gold,.446,-.452,0,.059,.011,.061,8);
    a.bar(m.gold,[.052,-.422,0],[.099,-.659,0],.016,.021);
  }
  k.light(x,beamBottom-.941,z,.294);
  k.light(x,beamBottom-.164,z,.11);
}

export function wallLamp(k: Hall, f: Frame) {
  const {m}=k;
  f.box(m.metal,0,0,.023,.115,.238,.049);
  f.coin(m.gold,0,.057,.049,.041,.026,12);
  f.strip(m.metal,[[0,-.051,.029],[0,-.126,.093],[0,-.116,.186],[0,-.04,.224],[0,.011,.226]],.015,7);
  f.spin(m.metal,0,0,.226,[[.013,-.024],[.042,.035],[.069,.046],[.07,.063]],10);
  f.spin(m.opal,0,0,.226,[[.057,.052],[.068,.087],[.083,.178],[.114,.227],[.105,.247],[.006,.247]],12);
  k.light(...f.point(0,.109,.226),.14);
}

export function globe(k: Hall, x: number, top: number, z: number, bottom: number) {
  const {m}=k;
  const f=k.frame(x,bottom,z);
  const run = top-bottom;
  f.cylinder(m.metal,0,run-.039,0,.06,.09,.127);
  f.cylinder(m.metal,0,(run+.395)/2,0,.013,run-.389,.013,8);
  for (const s of pair) f.bar(m.gold,[s*.097,.435,0],[s*.029,run-.061,0],.009);
  f.spin(m.opal,0,0,0,[[.008,0],[.115,.04],[.182,.124],[.221,.244],[.214,.331],[.183,.39]],16);
  f.spin(m.metal,0,0,0,[[.193,.362],[.203,.376],[.199,.395],[.136,.422],[.073,.446],[.038,.48]],16);
  f.cylinder(m.gold,0,.398,0,.189,.015,.186,16);
  f.cylinder(m.metal,0,-.007,0,.014,.027,.032,10);
  k.light(x,bottom+.068,z,.41);
}

export function fittings(k: Hall) {
  for (const s of pair) {
    for (const t of pair) chandelier(k,s*lampX,t*lampZ);
    wallLamp(k,k.frame(s*(axis-.306),2.141,.025,s*pi/2));
    wallLamp(k,k.frame(s*3.838,2.026,4.321,pi));
  }
  globe(k,-1.31,6.272,-9.968,5.077);
  globe(k,.184,8.596,-2.96,7.458);
}
