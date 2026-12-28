import * as THREE from 'three';
import { ribbon, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { applyShanghaiMarking, shanghaiStreetMaterial } from './space-shanghai-streets';
import { anchor, axis, centre, east, gardenEdge, north, shopfront, slope, south, west } from './space-bund-rock-lane-plan';
import { local, point, site, type Lane, type Mat } from './space-bund-rock-lane-kit';
import type { Vec3 } from './space-state';

// The shared street in Shanghai Street Design Guidelines §2, p. 57 has
// flush granite courses. There is no vertical curb between the two rows
// of short bollards. The only level changes are at the two city streets
// and the already-authored Union Church apron.
export function lanes(h: Lane) {
  const {g, m, finish} = h;
  // Road mesh root/2/2 turns slightly at the west arm of the junction.
  // Use the same road edge for the apron, gutter, crossing and kerb wall.
  const brink = (x: number) => x < -1454.75
    ? 1186.60022 + (x+1454.75)*.01006
    : 1186.775 + (x+1433)*.00803;
  const rows = [...new Set([north, south, 1184.4, 931.2,
    ...[...shopfront, ...axis, ...gardenEdge].map(p => p[1]).filter(z => z > north && z < south)])]
    .sort((a, b) => a - b);
  const split = (z: number) => {
    const left = west(z), right = east(z);
    const a = left + (z < 1092.6 ? 3.22 : 2.16);
    const b = centre(z) + 3.22;
    return [left, a - .165, a + .165, b - .163, b + .163, right - (z >= 1184.4 ? .89 : 1.61), right];
  };
  function section(z: number) {
    return split(z).map((x, i) => {
      const y = i === 6 ? -.12 * THREE.MathUtils.clamp((931.2 - z) / (931.2 - 927.8424), 0, 1)
        : z === south && i !== 0 ? -.194 : 0;
      return point(x, y, z === south ? brink(x) : z);
    });
  }
  function stone(geo: THREE.BufferGeometry, mat: Mat) {
    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i) + anchor[1];
      const u = pos.getX(i) - (centre(z) - anchor[0]);
      const grade = slope(centre,z,6);
      uv.setXY(i, u / Math.hypot(1,grade), pos.getZ(i) * 1.009 + u * grade);
    }
    g.add(geo, mat);
  }
  function surface(a: Vec3[], b: Vec3[], mat: Mat, marking = false) {
    const positions: number[] = [], uv: number[] = [];
    for (let i = 1; i < a.length; i++) {
      positions.push(...a[i-1], ...b[i-1], ...a[i], ...a[i], ...b[i-1], ...b[i]);
      for (const sign of [-1,1,-1,-1,1,1]) uv.push(marking ? sign * .215 : -1000, marking ? .215 : 0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    if (mat === m.street || mat === m.pavement || mat === m.gutter) stone(geo, mat);
    else g.add(geo, mat);
  }
  const levels = rows.map(section);
  const bands = [m.pavement,m.gutter,m.street,m.gutter,m.pavement,m.pavement];
  bands.forEach((mat,i) => surface(levels.map(p => p[i+1]), levels.map(p => p[i]), mat));

  const skirt = (line: Vec3[]) => ribbon(g, line, line.map(([x,,z]) => [x,-.342,z]), m.coping);
  skirt(levels[levels.length-1]);
  skirt(levels.map(p => p[6]).reverse());

  // The north curb bends parallel to South Suzhou Road. The diagonal
  // turn into the church stays free of furniture and falls 120 mm.
  const top = levels[0];
  const lip = top.map(([x],i) => {
    const t = (x - top[0][0]) / (top[6][0] - top[0][0]);
    return point(-1486.54 + t * 27.6257, i === 6 ? -.12 : -.2, 886.75 + t * (north - 886.75));
  });
  // One endpoint of the fan meets the existing forecourt, so the last
  // sector has a single triangle instead of a zero-width return.
  surface(lip.slice(0,-1), top.slice(0,-1), m.street);
  const tip = new THREE.BufferGeometry();
  tip.setAttribute('position', new THREE.Float32BufferAttribute([...lip[5],...top[5],...top[6]],3));
  tip.setAttribute('uv', new THREE.Float32BufferAttribute([0,0,0,0,0,0],2));
  tip.computeVertexNormals();
  stone(tip,m.street);
  skirt(lip.slice().reverse());
  skirt([lip[0],top[0]]);

  function apron(p: Plan, cutouts: Plan[] = []) {
    const at = ([x,z]: Point) => local(x,z);
    const geo = new THREE.ShapeGeometry(shanghaiShape({points:p.map(at), holes:cutouts.map(c => c.map(at))}));
    geo.rotateX(-Math.PI / 2);
    g.add(geo,m.alley);
  }
  const edge = (z: number): Point => [west(z),z];
  // Cross streets and passages use the threshold coordinates of the
  // adjoining authors. The western seam of the last three passages also
  // matches the splash pool court at the Rockbund Art Museum.
  apron([edge(921),[-1491.4,921.45],[-1494,921.16],[-1494.58,932.15],edge(931.9)]);
  apron([edge(949.6),[-1507.8,950.8],[-1533.2,953],[-1538.4,954.2],
    [-1538.4,963.1],[-1523.5,961],[-1500.5,958.36],edge(956.8)]);
  apron([edge(1036.8),[-1493.6,1038.48],[-1493.4,1041.9],[-1492.22,1041.55],edge(1039.7)]);
  // The service court behind the Association Building returns to Hong
  // Kong Road between the rear elevations of ways 11636796 and 1198906117.
  apron([[-1538.4,963.1],[-1523.5,961],[-1500.5,958.36],[-1496.88,988.6],
    [-1501.6,989.28],[-1494.12,1038.44],[-1493.6,1038.48],[-1493.4,1041.9],
    [-1492.22,1041.55],[-1489.69,1064.98],[-1496.69,1065.86],[-1496.69,1064.54],[-1498.11,1051.3],
    [-1500.61,1023.1],[-1503.32,1008.5],[-1506.69,982.69],[-1501.49,982.16],
    [-1504.18,967.58],[-1529.33,970.38],[-1534.49,970.93],[-1538.4,970.93]]);
  // Return around the west side of the YWCA. The service passage opening
  // is less than a metre wide where 446944632 meets the rear court.
  apron([edge(1092.6),[-1484,1093.86],[-1485.85,1094.25],[-1492.65,1094.89],
    [-1504.31,1096.19],[-1508.01,1067.15],[-1496.69,1065.86],[-1496.69,1064.54],
    [-1530.56,1068.76],[-1534.44,1069.24],[-1534.44,1082.96],[-1518.76,1080.8],
    [-1518.39,1088.21],[-1510.16,1087.14],[-1508.89,1103.12],[-1494.48,1101.2],
    [-1492.2,1124.7],[-1482.3,1125.03],[-1485.4,1101],[-1471.59,1099.45],
    [-1468.3,1100.12],edge(1101.4)]);
  skirt([point(-1534.44,0,1069.24),point(-1534.44,0,1082.96)]);
  // Both Ampire turrets wrap behind their returns. Continue the lane
  // into those re-entrant corners rather than cutting a straight chord.
  apron([edge(1119.75),[-1465.1,1121.42],[-1466.35,1122.57],[-1482.3,1125.03],[-1481.38,1127.15],
    [-1480.84,1127.37],[-1470.65,1126],[-1469.34,1127.53],[-1466.12,1126.16],
    [-1464.15,1126.42],[-1463.39,1127.72],edge(1131.52),edge(1124.7)]);
  apron([edge(1154.19),[-1459.94,1154.54],[-1459.56,1159.04],[-1464.83,1159.85],
    [-1465.81,1161.85],[-1476.7,1162.1],[-1476.7,1169.5],edge(1169.5),edge(1161.213)]);

  // Peninsula arcade. Follow the rotunda and the stepped hotel outline
  // down to the exact joint with the northern Beijing Road sidewalk.
  const join: Point = [east(south),brink(east(south))];
  apron([...gardenEdge.filter(([,z]) => z >= 1088 && z < south),join,[-1433,brink(-1433)],[-1433,1176.322],
    [-1434.2,1176.12],[-1434.2,1173.5],[-1438.5,1173.4],[-1438.1,1150.4],[-1434,1150.4],
    [-1434,1146.5],[-1430.08,1146.5],[-1430.58,1134.99],[-1435.47,1134.92],
    [-1439.33,1107],[-1438.31,1105.8],[-1440.1,1103.47],[-1440.47,1101],
    [-1440.26,1097.49],[-1438.83,1095.15],[-1436.55,1092.96],[-1434.6,1092.4],
    [-1431.65,1092.21],[-1429.3,1092.91],[-1427.59,1094.22],[-1427.47,1090.85]]);
  skirt([point(join[0],0,join[1]),point(-1433,0,brink(-1433))]);

  // The flush panel grid opposite True Light Building abuts the church
  // court. Its recessed sockets are visible in the 2023 street survey.
  const corner: Point = [-1445.77,940.64];
  ribbon(g,[point(east(927.8424),-.12,927.8424),point(-1446.3777,-.12,937.3991)],
    [point(east(931.2),0,931.2),point(corner[0],0,corner[1])],m.alley);
  const sx = -1468.92, sz = 942.11, w = 1.11, d = 1.03, nx = 12, nz = 10;
  apron([[east(931.2),931.2],corner,[-1446.38,953.1],[-1450.6,962.15],[-1459.4,965.1],
    [-1464.4,961.71],[-1465.64,957.76],[east(957.76),957.76],[east(957.2),957.2],
    [east(949.5),949.5],[east(943),943]],[[[sx,sz],[sx+w*nx,sz],[sx+w*nx,sz+d*nz],[sx,sz+d*nz]]]);
  const grid = site(sx,sz);
  h.box(grid,[nx*w/2,-.092,nz*d/2],[nx*w,.095,nz*d],m.coping);
  for (let i=0; i<nx; i++) for (let j=0; j<nz; j++) {
    const u = (i+.5)*w, v = (j+.5)*d;
    h.box(grid,[u,-.023,v],[w-.009,.046,d-.009],m.stone);
    g.add(new THREE.CircleGeometry(.034,8).rotateX(-Math.PI/2),m.iron,grid(u,.004,v));
    g.add(new THREE.CircleGeometry(.015,6).rotateX(-Math.PI/2),m.glass,grid(u,.007,v));
  }

  // The eastern zebra at the Yifeng corner meets both curb cuts. A
  // shallow continuous base closes the tiny offset in the mapped road.
  const bed = shanghaiStreetMaterial((...args) => finish('Beijing Road asphalt',...args),false,true);
  const stripe = finish('Beijing Road crossing',0xe3e0d5,.013,.84,.255);
  applyShanghaiMarking(stripe);
  const line = (x: number, y: number) => [point(x,y,brink(x)),point(x,y,1197.6751+(x+1445.5)*.0081)];
  surface(line(-1443.95,-.194),line(-1447.05,-.194),bed);
  // The two old road strips leave a small triangular gap at Yifeng's
  // rounded northwest kerb. Continue the asphalt beneath the return.
  const cornerBase = (x: number) => [point(x,-.195,1197.4),point(x,-.195,1198.2)];
  surface(cornerBase(-1453.7),cornerBase(-1454.8),bed);
  for (let j = 0; j < 12; j++) {
    const z = 1187.05 + .925 * j;
    const side = (d: number) => [point(-1447.05,-.186,z+d),point(-1443.95,-.186,z+d)];
    surface(side(-.215),side(.215),stripe,true);
  }
}
