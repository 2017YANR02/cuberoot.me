import * as THREE from 'three';
import { between, length, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import { tree } from './space-shanghai-planting';
import type { Vec3 } from './space-state';
import { bearing, centre, east, gardenEdge } from './space-bund-rock-lane-plan';
import { local, point, sides, site, type Lane } from './space-bund-rock-lane-kit';

// Irregular clumps under the trees. Smooth leaf normals keep the silhouette
// faceted without making the clipped shrubs look like cut stone.
export function shrub(h: Lane, f: Face, u: number, y: number, d: number,
  width: number, height: number, depth: number, light = false) {
  const crown = new THREE.IcosahedronGeometry(1,width > 2 || width < .64 ? 1 : 0);
  crown.setAttribute('normal',crown.getAttribute('position').clone());
  const a = f(0,0), b = f(1,0);
  crown.rotateY(Math.sin(5.09*u + 1.176*d)).scale(width*.57,height*.57,depth*.57)
    .rotateY(-Math.atan2(b[2]-a[2],b[0]-a[0]));
  h.g.add(crown,light ? h.m.green : h.m.hedge, f(u,y,d));
}

// The 2010 planting record specifies Liriodendron tulipifera on the
// garden side. Keep the mature avenue continuous and use the same leaf
// atlas as the adjacent park. The atlas is a broadleaf proxy.
function tulipTrees(h: Lane) {
  const {g,m,turn,box,rod} = h;
  const stations = [
    943.92,961.82,970.16,978.61,987.57,996.12,1004.61,1013.27,1021.8,
    1030.43,1039.91,1048.84,1057.58,1066.11,1074.67,
    1090.32,1098.39,1106.52,1114.4,1121.93,1128.72,1135.15,1155.92,1164.49,1172.96,
  ];
  stations.forEach((z,i) => {
    const hotel = z > 1087;
    const x = centre(z) + (hotel ? 6.08 : 4.61);
    const f = site(x,z,bearing(centre,z));
    const w = hotel ? 1.44 : 1.72, h0 = z < 953 || (z > 1083 && z < 1128) ? .391 : .146;
    const height = 8.62 + 1.3 * Math.cos(i * 2.73) + .548 * Math.sin(i);
    const spread = height * (.362 + .037 * Math.cos(i * 1.25));
    // Open stone frame, gravel and three tied bamboo standards. The
    // narrow hotel sidewalk is kept to the west of the planters.
    box(f,[0,h0 * .44,0],[w-.105,h0*.91,w-.105],m.mulch);
    const frame = h0 > .2 ? m.stone : m.coping;
    for (const s of sides) {
      box(f,[0,h0*.47,s*(w/2-.038)],[w,h0*1.06,.076],frame);
      box(f,[s*(w/2-.039),h0*.47,0],[.078,h0*1.057,w-.158],frame);
    }
    tree(g,f(0,h0*.765,0),height,spread,m.bark,m.branch);
    const root = height * .0227;
    turn(f(0,h0*.82,0),[[root*1.46,0],[root*1.12,.12],[root,.34]],m.bark,9,false);
    for (let k=0; k<8; k++) {
      const theta = k*2.39 + i*.85, d = (.207 + k*.028) * w;
      const pebble = new THREE.IcosahedronGeometry(1,0).scale(.089,.033,.059).rotateY(theta+.39);
      g.add(pebble,k%3===0?m.stone:m.coping,f(Math.cos(theta)*d,h0*.894,Math.sin(theta)*d));
    }
    const tie = 2.1 + .162 * Math.sin(i + .6);
    const r = height * .018 + .011;
    turn(f(0,tie,0),[[r+.009,-.058],[r+.008,.06]],m.dark,9,false);
    for (let k = 0; k < 3; k++) {
      const angle = 2 * Math.PI * k / 3 + .142 * Math.sin(i*3);
      const a = Math.cos(angle), b = Math.sin(angle);
      const foot = w * .39;
      g.beam(f(a*foot,h0*.853,b*foot),f(a*r,tie+.231,b*r),.057,m.oak,.057,true);
      rod(f,[a*(r+.037),tie-.082,b*(r+.037)],[a*(r+.021),tie+.042,b*(r+.021)],.073,m.iron);
      const next = angle + 2*Math.PI/3;
      rod(f,[a*r,tie+.087,b*r],[Math.cos(next)*r,tie+.087,Math.sin(next)*r],.036,m.oak);
      if (height>9.17) rod(f,[a*.68,h0*.9,b*.68],[a*(r+.029),tie+.017,b*(r+.029)],.012,m.steel);
    }
  });
}

function verge(h: Lane) {
  const {g,m,rod} = h;
  const f = site(0,0);
  const edge = (z: number): Point => [east(z),z];
  function garden(a: number,b: number,depth: number) {
    const line = [edge(a), ...gardenEdge.filter(([,z]) => z > a && z < b), edge(b)];
    const inside = line.map(([x,z]): Point => [x + depth,z - (z===1029.24 ? 2.12 : 0)]);
    const turf = [...line,...inside.reverse()].map(([x,z]) => local(x,z));
    g.extrude({points:turf},-.304,.292,m.hedge);
    for (let i=1; i<line.length; i++) {
      const [x,z] = line[i-1], [x1,z1] = line[i];
      g.beam(point(x+.057,.034,z),point(x1+.057,.034,z1),.114,m.coping,.132);
    }
    const count = Math.round((b-a)/1.19);
    for (let i=0; i<count; i++) {
      const z = a + (b-a)*(i+.5)/count;
      const range = 1.12 + .21*Math.cos(i*1.582);
      shrub(h,f,east(z)+range,.283,z,1.89,.81+.174*Math.sin(i*.84),1.79,i%7===2);
      if (i%2 === 0) shrub(h,f,east(z)+.48,.18,z+.4,.77,.486,1.362,i%4===2);
      if (i%3 === 1) shrub(h,f,east(z)+2.06,.52,z-.48,2.26,1.589,2.615);
    }
  }
  garden(957.76,1029.24,5.17);
  garden(1036.51,1083.54,5.28);
  const grove = [
    [961.61,4.29,11.79,4.86],
    [972.52,3.14,9.17,3.67],[980.76,4.6,12.39,5.36],[993.2,3.84,11.59,4.24],
    [1001.79,3.36,9.64,3.36],[1011.43,3.06,11.54,4.69],[1021.74,4.15,10.93,3.79],
    [1041.47,3.63,11.63,4.53],[1053.09,3.91,10.43,4.09],[1062.85,2.91,8.78,3.73],
    [1072.77,4.06,10.87,4.13],[1080.23,3.13,8.58,3.97],
  ];
  for (const [z,d,h0,r] of grove) tree(g,point(east(z)+d,-.04,z),h0,r,m.bark,m.branch);

  // Pick up the gravel drive at its exported western edge. Its height is
  // measured directly from the two existing No. 33 curb endpoints.
  const driveN = [point(east(1030.23),0,1030.23),point(-1445.29334,-.163,1024.45614)];
  const driveS = [point(east(1034.93),0,1034.93),point(-1444.93743,-.163,1028.89189)];
  ribbon(g,driveN,driveS,m.alley);
  for (const edge of [driveN,driveS.slice().reverse()]) {
    ribbon(g,edge,edge.map(([x,,z])=>[x,-.319,z]),m.coping);
  }

  // An inset garden and a low steel chain in front of the hotel arcade.
  const hedge: Plan = [[-1448.93,1096.89],[-1444.6,1095.36],[-1442.04,1113.43],[-1439.49,1130.42],
    [-1443.67,1131.18],[-1446.79,1112.71]];
  g.extrude({points:hedge.map(([x,z])=>local(x,z))},-.082,.156,m.mulch);
  for (let i=0; i<hedge.length; i++) {
    const a = hedge[i], b = hedge[(i+1)%hedge.length];
    const n = Math.floor(length(a,b)/.91);
    for (let j=0; j<n; j++) {
      const [x,z] = between(a,b,(j+.5)/n);
      shrub(h,f,x,.331,z,1.14,.64+.044*Math.sin(i+j),1.23,j%5===2);
    }
  }
  for (const [x,z,hh,r] of [[-1446.37,1099.82,7.44,2.64],[-1444.94,1109.54,6.69,2.56],[-1443.46,1118.84,8.13,2.99],
    [-1442.17,1127.54,7.31,2.61]]) tree(g,point(x,.059,z),hh,r,m.bark,m.branch);
  const a: Point = [-1443.39,1136.06], b: Point = [-1441.95,1147.67];
  for (let i=0; i<=4; i++) {
    const [x,z] = between(a,b,i/4);
    h.turn(point(x,0,z),[[.089,-.012],[.089,.034],[.047,.066],[.042,.616],
      [.058,.631],[.042,.652],[.042,.708],[.066,.718],[.053,.747],
      [.069,.792],[.051,.836],[.016,.858]],m.steel,9);
    if (i === 4) continue;
    for (let j=0; j<6; j++) {
      const at = (k: number): Vec3 => {
        const [u,v] = between(a,b,(i+k/6)/4);
        return [u,.684-.108*Math.sin(k*Math.PI/6),v];
      };
      rod(f,at(j),at(j+1),.017,m.iron);
    }
  }
}

export function garden(h: Lane) {
  const {m,box,plank} = h;
  tulipTrees(h);
  verge(h);
  // Recessed verge seats face the west-side facades across the street.
  for (const z of [967.35,991.97,1016.47,1044.29,1069.69]) {
    const f = site(east(z)-.52,z,bearing(east,z)+Math.PI);
    const width = z===1016.47 ? 2.34 : 1.933;
    for (const s of sides) {
      box(f,[s*width*.381,.187,0],[.154,.394,.532],m.coping);
      box(f,[s*width*.381,.394,0],[.114,.053,.556],m.iron);
    }
    for (let j=-2; j<=2; j++) plank(f,[0,.434,j*.112],[width,.061,.1]);
  }
}
