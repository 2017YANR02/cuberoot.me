import { localFace } from './space-shanghai-block';
import { lifts, monitor, salon, swivel } from './space-shanghai-century-finance-fittings';
import { back, hall, pair, pi, soffit, south, span, type CenturyKit } from './space-shanghai-century-finance-kit';
import type { Vec3 } from './space-state';

function pendant(k: CenturyKit) {
  const { m, box } = k;
  const z = 2.451;
  // The negative space in the centre is continuous from ceiling to floor.
  // Floor inlays and the concentric pendant share one setting-out point.
  const at = (i: number, r: number, y: number): Vec3 =>
    [30+r*Math.cos(i*pi/16), y, z+r*Math.sin(i*pi/16)];
  box(m.white, 30, 10.319, z, 21.94, .403, 14.064);
  for (const s of pair) {
    box(m.bronze, 30+s*10.834, 9.949, z, .217, .354, 13.997);
    box(m.lamp, 30+s*10.711, 9.969, z, .066, .147, 13.83);
    box(m.bronze, 30, 9.949, z+s*6.871, 21.531, .354, .212);
    box(m.lamp, 30, 9.969, z+s*6.751, 21.396, .147, .063);
  }
  for (let i = 0; i < 32; i++) {
    m.walnut.strut(at(i,5.841,10.01), at(i+1,5.841,10.01), .712, 4, .301);
    m.lamp.strut(at(i,5.598,9.872), at(i+1,5.598,9.872), .147, 4, .127);
    if (i%4 === 0) {
      m.bronze.strut(at(i,3.338,7.448), at(i,3.338,10.122), .052);
      m.bronze.strut(at(i,1.869,7.955), at(i,1.869,10.122), .036);
    }
    for (const [r,y] of [[3.338,7.565], [1.869,8.092]]) {
      m.bronze.strut(at(i,r,y), at(i+1,r,y), .202, 4, .226);
      m.lamp.strut(at(i,r,y-.163), at(i+1,r,y-.163), .171, 4, .127);
      for (const t of [i+.201,i+.664]) {
        const bottom = y-.623-.339*Math.cos(pi*t/4);
        m.lamp.strut(at(t,r,bottom), at(t,r,y-.097), .088);
        m.bronze.strut(at(t,r,bottom-.053), at(t,r,bottom), .104);
        const [x,underside,v] = at(t,r,bottom-.053);
        m.lamp.quad([x+.048,underside,v+.048], [x-.048,underside,v+.048], [x-.048,underside,v-.048], [x+.048,underside,v-.048]);
      }
    }
    for (const [r,width] of [[3.338,.147], [3.061,.043], [1.869,.074]]) {
      const part = width > .1 ? m.stone : m.bronze;
      part.quad(at(i,r,hall+.009), at(i,r-width,hall+.009),
        at(i+1,r-width,hall+.009), at(i+1,r,hall+.009));
    }
  }
}

function lobbyWall(k: CenturyKit) {
  const { m, box, cylinder, seal, initials } = k;
  box(m.alabaster, span/2, 5.507, back+.108, span, 9.996, .227);
  box(m.marble, 28.757, 5.529, -5.309, 55.674, 10.018, .699);
  box(m.stone, 28.756, hall+.149, -4.918, 55.688, .293, .149);
  lifts(k, false);
  box(m.walnut, 30, 7.494, -4.824, 23.153, 5.791, .301);
  box(m.marble, 30, 7.359, -4.596, 15.322, 4.78, .224);
  for (const s of pair) {
    for (let i = 0; i < 11; i++) {
      const x = 30+s*(7.976 + i*.297);
      box(m.bronze, x, 7.412, -4.564, .096, 5.197, .311);
    }
    for (const x of [30+s*11.47, 30+s*25.41]) {
      const z = x < 10 || x > 51 ? 1.084 : -.029;
      cylinder(m.bronze, x, (hall+soffit)/2, z, .591, soffit-hall, 18);
      cylinder(m.stone, x, hall+.181, z, .652, .364, 18);
      for (let i = 0; i < 5; i++) {
        const y = hall + .442 + i*2.177;
        m.steel.strut([x,y,z], [x,y+.047,z], 1.206, 16);
      }
      cylinder(m.walnut, x, 10.19, z, .838, .607, 16, .608);
    }
  }
  seal(south, 26.377, 7.355, -4.456, 1.542);
  initials(south, 31.991,7.36,-4.437, 6.219, 1.917, .109);
  for (const x of [10.289, 49.678]) {
    for (let i = 0; i < 18; i++) {
      const u = x+(i-8.5)*.791;
      box(i%3 ? m.walnut : m.bronze, u, 10.168, 2.176, .133, .683, 13.942);
      if (i%3 === 0) box(m.lamp, u, 9.793, 2.176, .084, .087, 13.526);
    }
  }
}

// A shallow brass relief recalls the river panorama in the former banking
// exhibition. It is cut from profiles, with no photographic textures.
function relief(k: CenturyKit) {
  const { m, box, band, cylinder, fronds } = k;
  box(m.walnut, 10.107, 4.169, -4.619, 14.06, 6.369, .714);
  box(m.lamp, 10.107, 4.213, -4.235, 13.584, 5.231, .083);
  for (const y of [1.467,6.952]) box(m.bronze, 10.107, y, -4.123, 13.941, .235, .258);
  const heights = [1.379,1.724,2.092,1.392,1.96,1.83,1.242,1.374,1.683,2.117,1.907,2.712,2.462,2.015];
  for (let i = 0; i < heights.length; i++) {
    const x = 3.847 + .958*i, h = heights[i];
    box(m.bronze, x, 2.24 + h/2, -4.116, .967, h, .184);
    box(m.walnut, x, 2.26 + h, -3.999, .979, .077, .147);
    for (let j = 0; j < 3; j++) {
      const a = x-.306+j*.307;
      for (let n = 0; n < 3; n++) {
        const y = 2.438 + n*h*.25;
        band(m.walnut, south, a-.066,a+.066,y,y+.186,-4.015);
      }
    }
    if (i===4 || i===9) {
      const height = 2.24+h;
      box(m.bronze, x, height+.426, -4.029, .672, .837, .353);
      cylinder(m.walnut, x, height+1.024, -4.007, .066, .441, 8, .449);
      m.bronze.strut([x,height+1.144,-4.002], [x,height+1.626,-4.002], .049);
    }
  }
  for (let j = 0; j < 13; j++) {
    const h = 1.69 + .038*j;
    m.bronze.strut([3.439,h,-4.143], [16.744,h,-4.143], .071, 4, .023);
  }
  // A side-on ferry interrupts the lower waterline. The brass rail and
  // dark wheelhouse are separate from the more distant stone skyline.
  m.walnut.quad([10.994,1.979,-3.956], [11.319,1.705,-3.956],
    [14.61,1.705,-3.956], [14.971,1.979,-3.956]);
  box(m.bronze, 12.926, 2.125, -3.925, 2.566, .294, .137);
  box(m.walnut, 12.92, 2.301, -3.913, 2.761, .065, .17);
  box(m.bronze, 13.511, 2.451, -3.94, .622, .269, .146);
  box(m.walnut, 12.268, 2.537, -3.946, .205, .456, .158);
  for (let i = 0; i < 8; i++) {
    const u = 11.776+.298*i;
    band(m.walnut,south,u,u+.184,2.069,2.177,-3.849);
  }
  box(m.stone, 10.062, hall+.235, -3.67, 13.522, .476, .943);
  for (let j = 0; j < 18; j++) fronds(3.643+j*.759, hall+.472, -3.614, .813, 8);
}

function service(k: CenturyKit) {
  const { m, box, band, pot } = k;
  const x = 22.113, z = 2.483;
  box(m.walnut, x, hall+.493, z, 5.416, .986, .82);
  box(m.marble, x, hall+1.012, z, 5.575, .097, 1.013);
  box(m.bronze, x, hall+.598, z+.428, 5.17, .683, .052);
  box(m.lamp, x, hall+.158, z+.426, 5.221, .047, .051);
  for (const s of pair) {
    const u = x+s*1.432;
    monitor(k, localFace(u,z+.079,pi), hall+1.059, true);
    swivel(k, localFace(u,z-.969,0), hall);
    pot(x+s*3.442, hall, z, 1.354);
  }
  // Inset information wall and three self-service terminals on the east.
  box(m.walnut, 49.156, 4.229, -4.691, 12.093, 6.473, .551);
  box(m.seal, 49.156, 4.983, -4.316, 10.198, 3.334, .257);
  band(m.screen, south, 44.221,54.091,3.478,6.491,-4.167);
  for (let i = 0; i < 24; i++) {
    const u = 44.54 + i*.389;
    const y = 4.725 + .357*Math.cos(i*.48) + .537*Math.sin(i*.178);
    band(m.steel, south, u-.132,u+.132,3.773,y,-4.141);
    if (i > 0) {
      const prev = 4.725 + .357*Math.cos((i-1)*.48) + .537*Math.sin((i-1)*.178);
      m.night.strut([u-.389,prev+.568,-4.12], [u,y+.568,-4.12], .071);
    }
  }
  for (const u of [45.312, 49.156, 53]) {
    box(m.alloy, u, hall+.957,-2.854, 1.129,1.91,.894);
    box(m.seal, u, hall+1.291,-2.393, .93,.953,.089);
    band(m.screen, south, u-.372,u+.372,hall+1.093,hall+1.614,-2.339);
    box(m.alloy, u, hall+.891,-2.206, 1.017,.129,.461);
    box(m.stone, u, hall+.974,-2.151, .377,.057,.211);
    box(m.vermilion, u, hall+1.896,-2.379, 1.104,.212,.119);
    box(m.lamp, u, hall+.634,-2.395,.483,.041,.043);
  }
}

export function centuryLobby(k: CenturyKit) {
  const { m, box, pot } = k;
  lobbyWall(k);
  pendant(k);
  relief(k);
  service(k);
  salon(k, 9.857, hall, 2.117);
  salon(k, 7.023, hall, 10.342, .293);
  salon(k, 48.642, hall, 7.794, -.117);
  for (const [x,z] of [[2.79,5.627],[14.649,6.014],[15.47,.06],[24.971,8.543],
    [35.028,8.543],[40.422,6.55],[53.929,8.712],[54.572,2.665]]) pot(x,hall,z,1.48);
  for (const x of [17.617,42.383]) {
    box(m.stone, x, hall+.006, 3.117, .113, .012, 12.439);
    box(m.bronze, x+.132, hall+.006, 3.117, .046, .012, 12.439);
  }
}
