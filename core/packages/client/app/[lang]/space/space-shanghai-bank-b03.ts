import { BufferGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Shape, type Material, type Mesh } from 'three';
import { between, block, length, localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// South slab facing East Changzhi Road, within OSM way/1222957368.
// https://www.openstreetmap.org/way/612410366
// https://www.fang.com/xiaoqu/sh-1210000669/ (March 2011 album)
// Street corner, end wall, shops, balconies and the four-column gate:
// https://imgs.soufunimg.com/house/2011_03/28/sh/1301295475999_000.jpg
// https://imgs.soufunimg.com/house/2011_03/28/sh/1301295474475_000.jpg
// https://imgs.soufunimg.com/house/2011_03/28/sh/1301295466016_000.jpg
// The coarse map assigns 20 floors to all three slabs. Use the south
// elevation's visible rhythm, including the commercial base and roof
// setbacks. Floor pitch, court side, ground-level recesses and plant are
// inferred. The four shop fascias carry no assumed current tenants.
const way = 612410366;
const pair = [-1, 1];
const row = (n: number) => Array.from({ length: n }, (_, i) => i);
const retail = 5.48, pitch = 3.29, floors = 15;
const roof = retail + pitch * floors;

export const bankB03: ShanghaiSite = {
  key: 'bankB03', ways: [way],
  build(lots, material) {
    const points = lots.get('way/' + way)!.points;
    const a = points[1], b = points[2], anchor = between(a, b, .5);
    const { g, finish, group, outline } = block('Hetai Rose Garden East Changzhi frontage', anchor, lots, material);
    const yaw = Math.atan2(a[1] - b[1], b[0] - a[0]), c = Math.cos(yaw), s = Math.sin(yaw);
    const base = outline(way).map(([x, z]): Point => [c * x - s * z, s * x + c * z]);
    const half = length(a, b) / 2, bay = half / 2, depth = -(base[0][1] + base[3][1]) / 2;
    const south = localFace(0, -1.84, 0), north = localFace(0, -depth, Math.PI);
    const cream = finish('pale tiled walls', 0xddd5c7, .032, .82, .027);
    const clay = finish('warm lower tile', 0xa48069, .028, .81, .018);
    const cap = finish('porcelain nosings', 0xf0e8d9, .064, .583, .046);
    const steel = finish('balcony rails', 0x353d41, .53, .391, .029);
    const clear = finish('blue bay windows', 0x71959f, .36, .225, .058);
    const dim = finish('recessed glazing', 0x394e58, .319, .274, .039);
    const lit = finish('occupied windows', 0x887561, .195, .344, .786);
    const fascia = finish('shopfront battens', 0x8c4831, .186, .518, .04);
    const gold = finish('gate lettering', 0xb28745, .576, .316, .153);
    const batches = new Map<Material, number[]>();
    function quad(m: Material, v0: Vec3, v1: Vec3, v2: Vec3, v3: Vec3) {
      let data = batches.get(m);
      if (!data) batches.set(m, data = []);
      data.push(...v0, ...v1, ...v2, ...v0, ...v2, ...v3);
    }
    // A projecting panel is open only where it enters the supporting wall.
    function face(f: Face, x: number, y: number, z: number, w: number, h: number, m: Material,
      back?: number, ledges = true) {
      const l = x - w / 2, r = x + w / 2, t = y + h / 2, b = y - h / 2;
      const A = f(l,b,z), B = f(r,b,z), C = f(r,t,z), D = f(l,t,z);
      quad(m,A,B,C,D);
      if (back === undefined) return;
      const E = f(l,b,back), F = f(r,b,back), G = f(r,t,back), H = f(l,t,back);
      quad(m,E,A,D,H);
      quad(m,B,F,G,C);
      if (ledges) {
        quad(m,D,C,G,H);
        quad(m,E,F,B,A);
      }
    }
    const box = (x: number, y: number, z: number, w: number, h: number, d: number, m: Material) =>
      g.box([w,h,d],[x,y,z],m);
    const warm = (i: number, j: number) => (i * 17 + j * 29 + i * j * 7 + 109) % 31 < 6;
    // Sloping metal flashings return through the tiled wall at the high
    // edge. This also avoids a second coplanar sill behind every light.
    function sill(f: Face, x: number, y: number, z: number, width: number) {
      const l = x - width / 2, r = x + width / 2;
      quad(cap, f(l,y-.088,z+.122), f(r,y-.088,z+.122), f(r,y+.056,z-.009), f(l,y+.056,z-.009));
    }
    // Sink the foundations through both the walking level and the original
    // city ground at world Y -1. The slab meets the surveyed four corners.
    g.extrude({ points: base }, -.431, .676, clay);
    const mid = -(depth + 1.84) / 2;
    const tier = (bottom: number, top: number, m: Material) =>
      box(0, (bottom + top) / 2, mid, half * 2, top - bottom, depth - 1.84, m);
    const belt = (y: number, h: number, out: number) =>
      box(0, y, mid, half * 2 + out * 2, h, depth - 1.84 + out * 2, cap);
    const change = retail + pitch * 2;
    tier(.216, change, clay);
    tier(change, roof + .41, cream);
    belt(change, .184, .226);
    belt(roof - pitch * 3, .137, .183);
    belt(roof + .315, .227, .46);
    belt(roof + .581, .329, .237);

    // Four bowed balcony stacks, each subdivided into the paired household
    // bays seen in the photograph. Vary the depth of later glazed infills.
    function balcony(x: number, i: number, j: number) {
      const y = retail + i * pitch, top = y + pitch;
      const open = (3 * i + j * 11) % 7 < 2;
      const curve = (n: number) => 1.914 - .102 * (n - 2) ** 2;
      const span = bay - 5.15;
      const u = (n: number) => x + span * (n - 2) / 4;
      const sill = (n: number, h: number, offset = 0) => south(u(n), h, curve(n) + offset);
      const far = (n: number, h: number) => south(u(n), h, -.03);
      const low = y - .128, high = y + .142;
      for (const n of row(4)) {
        const p = n + 1;
        quad(cap, sill(n,low), sill(p,low), sill(p,high), sill(n,high));
        quad(cap, sill(n,high), sill(p,high), far(p,high), far(n,high));
        quad(cream, far(n,low), far(p,low), sill(p,low), sill(n,low));
        const back = open ? 1.25 : .153;
        const pane = warm(i, j * 2 + Math.floor(n / 2)) ? lit : (i + j + n) % 4 > 1 ? dim : clear;
        quad(pane, sill(n,y+.13,-back), sill(p,y+.13,-back), sill(p,top-.109,-back), sill(n,top-.109,-back));
        face(south, (u(n)+u(p))*.5, y+pitch/2, (curve(n)+curve(p))*.5-back+.022, .046, pitch-.194, steel);
        if (n > 0) {
          const z = curve(n) - back;
          face(south, u(n), y + pitch / 2, z + .042, .054, pitch - .195, steel);
        }
        // Segmented black rails follow each chord, with a heavier upper cap.
        for (const h of open || i % 4 === 2 ? [.32,.55,.78,1,1.19] : [.53,1.18]) {
          const thickness = h > 1.12 ? .077 : .044;
          quad(steel, sill(n,y+h,-.069), sill(p,y+h,-.069),
            sill(p,y+h+thickness,-.069), sill(n,y+h+thickness,-.069));
        }
      }
      for (const n of [0,4]) {
        const edge = [far(n,low),sill(n,low),sill(n,high),far(n,high)] as const;
        if (n === 0) quad(cap,...edge);
        else quad(cap,edge[3],edge[2],edge[1],edge[0]);
      }
      for (const n of [0,2,4])
        face(south, u(n), y+.68, curve(n)-.033, .059, 1.176, steel, curve(n)-.093, false);
      for (const sign of pair) {
        const xb = x + sign * (bay / 2 - 1.416);
        face(south, xb, y + 1.652, .854, 1.83, 2.014, warm(i+7, 2*j+sign+3) ? lit : clear, -.027, false);
        face(south, xb, y + .621, .951, 1.993, .157, cap, -.017);
        face(south, xb, y + 2.674, .919, 1.94, .115, cream, -.018);
        face(south, xb + sign * .269, y + 1.67, .869, .049, 2.026, steel);
        const ac = x + sign * (span / 2 - .32);
        if ((i * 5 + j + sign) % 6 !== 0) {
          const t = y + (sign === -1 ? 1.214 : 1.947);
          face(south, ac, t, 1.724, .726, .554, cream, 1.287);
          const ring = (v: number) => south(ac + .224 * Math.cos(v), t + .212 * Math.sin(v), 1.736 - .014*Math.cos(v));
          quad(steel, ring(0), ring(Math.PI/3), ring(2*Math.PI/3), ring(Math.PI));
          quad(steel, ring(Math.PI), ring(4*Math.PI/3), ring(5*Math.PI/3), ring(0));
        }
      }
    }
    for (const j of row(4)) {
      const x = (j - 1.5) * bay;
      for (const i of row(floors)) balcony(x, i, j);
      for (const sign of pair) {
        const u = x + sign * ((bay-5.15)/2+.044);
        face(south, u, (retail+roof)/2, 1.531, .153, roof-retail+.21, cream, -.036);
      }
      face(south, x, roof+.246, 1.953, bay-4.92, .749, cream, -.054);
      face(south, x, roof+.639, 2.018, bay-4.84, .169, cap, -.049);
    }

    // The tiled end walls have a pair of slit windows and a wider central
    // light. The rear rail of service windows follows the courtyard face.
    for (const sign of pair) {
      const end = localFace(sign * half, mid, -sign * Math.PI/2);
      for (const u of [-6.861, 6.872]) face(end, u, roof/2, .113, .103, roof-.13, cap, -.023);
      for (const i of row(floors)) {
        const y = retail + pitch * i + 1.673;
        for (const [u,w] of [[-3.451,.633], [-1.601,1.282], [1.442,.514]]) {
          face(end, u * sign, y, .038, w, 1.743, warm(i+5,sign+3) && w>1 ? lit : dim);
          sill(end, u * sign, y-.835, 0, w+.123);
        }
      }
    }
    for (const j of row(20)) {
      const x = (j - 9.5) * half / 10;
      const stair = j % 5 === 2;
      if (stair) face(north, x, (roof+retail)/2, .49, 2.47, roof-retail+.44, clay, -.037);
      for (const i of row(floors)) {
        const y = retail + (i+.519) * pitch, z = stair ? .564 : .088;
        const w = stair ? 1.364 : (j % 5 === 1 ? 1.92 : 1.61);
        face(north, x, y, z-.047, w, 1.683, warm(i+2,j) ? lit : j%3 ? clear : dim);
        sill(north, x, y-.811, stair ? .49 : 0, w+.095);
      }
    }

    // Shopfronts project toward the street. Keep the apartment entrances
    // and the deeper stair returns on the court side of the same slab.
    const shop = localFace(0, 4.661, 0);
    box(0, 2.471, 1.386, half*2+.052, 5.801, 6.55, clay);
    box(0, 5.387, 1.51, half*2+.477, .244, 6.95, cap);
    box(0, 5.189, 4.825, half*2+.327, .209, .281, clear);
    for (const j of row(12)) {
      const w = half / 6, x = (j - 5.5) * w;
      face(shop,x,1.963,.063,w-.145,3.45,j%5 === 1 ? lit : dim,-.024);
      face(shop,x,4.341,.285,w-.048,1.473,fascia,-.023);
      for (const sign of pair) {
        face(shop,x+sign*.842,1.927,.149,.076,3.508,steel,.051);
        face(shop,x+sign*(w/2-.143),1.882,.337,.204,3.72,clay,-.045);
      }
      face(shop,x,3.098,.127,w-.31,.092,steel,.046);
      face(shop,x,.115,.862,w-.069,.222,cream,-.039);
      face(shop,x,3.619,.405,w-.042,.087,cap,.203);
      if (j%3 === 0) {
        const entry = (j - 4.5) * w;
        face(north,entry,1.977,.128,2.79,3.672,dim,-.039);
        face(north,entry,1.987,.186,.118,3.718,steel,.021);
        face(north,entry,3.938,1.864,4.967,.334,cap,-.04);
        face(north,entry,.163,1.46,3.56,.318,cream,-.034);
      }
    }

    // The low roof has paired raised caps over the bay-window spines.
    for (const side of pair) {
      const x = side * bay;
      box(x,roof+1.14,-5.69,5.21,2.182,8.421,cream);
      box(x,roof+2.245,-5.656,5.752,.258,8.889,cap);
      for (const k of pair) {
        face(south,x+k*1.416,roof+1.38,.744,1.833,1.372,dim,.27);
        face(south,x+k*1.416,roof+.701,.836,1.942,.149,cap,.243);
      }
      box(x,roof+1.887,-11.833,5.046,3.156,4.145,clay);
      box(x,roof+3.495,-11.811,5.295,.178,4.373,cap);
      for (const k of pair) {
        const u = x+k*1.294;
        box(u,roof+1.242,-15.296,1.943,1.105,1.842,steel);
        for (const i of row(4)) box(u,roof+.883+.234*i,-16.205,1.791,.089,.188,cream);
      }
    }

    // The entrance occupies the east end inside the parcel, not the road.
    // The forecourt stays clear between the two pairs of columns.
    const gateX = half + 5.168, gateZ = 5.61;
    box(gateX,-.18,1.787,10.24,.513,8.141,clay);
    const gate = localFace(gateX,gateZ,0);
    for (const side of pair) for (const z of [gateZ-.763,gateZ-4.049]) {
      const x = gateX + side * 4.093;
      box(x,.409,z,1.161,.787,1.141,cream);
      box(x,.864,z,1.002,.187,1.018,cap);
      g.add(new CylinderGeometry(.367,.42,3.987,16,1,true),cap,[x,2.879,z]);
      for (const [y,r,h] of [[.987,.457,.102],[4.727,.412,.145],[4.848,.496,.131]])
        g.add(new CylinderGeometry(r,r,h,12),cream,[x,y,z]);
      box(x,4.966,z,1.024,.174,1.047,cap);
    }
    box(gateX,5.273,gateZ-2.376,10.325,.593,4.75,cap);
    const pediment = new Shape();
    pediment.moveTo(-5.152,5.461);
    pediment.lineTo(5.152,5.461);
    pediment.lineTo(0,8.219);
    pediment.closePath();
    g.add(new ExtrudeGeometry(pediment,{depth:4.546,bevelEnabled:false}),cream,gate(0,0,-4.49));
    face(gate,0,5.551,.208,10.373,.192,cap,-.071);
    for (const side of pair) {
      g.beam(gate(0,8.21,.054),gate(side*5.306,5.432,.054),.213,cap,.285 + side * .008);
      g.beam(gate(0,7.978,.064),gate(side*4.637,5.537,.064),.077,cap,.126 + side * .006);
    }

    // Individually drawn inscription from the entrance photograph. Use
    // two sloping faces per stroke so each letter beds into the pediment.
    function letter(x: number, y: number, size: number, lines: Plan[]) {
      const p = (u: number,v: number,z: number) => gate(x + (u-5)*size/10, y + (5-v)*size/10,z);
      for (const line of lines) for (let i=1;i<line.length;i++) {
        const [a,b] = line[i-1], [c,d] = line[i];
        const t = .478 / Math.hypot(c-a,d-b), u = (d-b)*t, v = (a-c)*t;
        quad(gold,p(a+u,b+v,.047),p(a,b,.154),p(c,d,.154),p(c+u,d+v,.047));
        quad(gold,p(a,b,.154),p(a-u,b-v,.047),p(c-u,d-v,.047),p(c,d,.154));
      }
    }
    letter(-.381,7.107,.571,[
      [[4,1],[.5,2]],[[.4,4],[4.5,4]],[[2.5,2],[2.5,9.6]],[[2.4,4],[.2,7.6]],
      [[2.5,5],[4.5,7]],[[5.6,8.9],[5.6,2.6],[9.2,2.6],[9.2,8.5]],[[5.5,8],[9.3,8]],
    ]);
    letter(.381,7.107,.571,[
      [[1,1.7],[9,1.7]],[[1.8,3],[8.3,3]],[[.4,4.3],[9.5,4.3]],[[5,.3],[3.3,4.7],[.3,7]],
      [[6,4.2],[9.7,6.6]],[[5,4.6],[5,9.3],[3.6,9.3]],[[2.6,6],[3.7,6.9]],[[4,7.4],[1.2,8.7]],
      [[7.6,5.9],[6.5,6.9]],[[5.9,7.3],[8.7,9]],
    ]);
    const jade: Plan[] = [[[.3,1.8],[3.7,1.8]],[[2,1.7],[2,7.8]],[[.3,4.6],[3.7,4.6]],[[.2,8.4],[3.9,7.2]]];
    letter(-1.032,6.226,.841,[...jade,[[6,.4],[4.2,4.7]],[[5.4,2.6],[9.7,2.6]],
      [[8.5,2.7],[7.1,6.9],[4.4,9.5]],[[5.2,4],[6.9,7.6],[9.6,9.5]]]);
    letter(0,6.226,.841,[...jade,[[6.6,.2],[5.8,1.7]],[[4.3,1.7],[9,1.7],[9,5.5],[4.3,5.5],[4.3,1.7]],
      [[4.3,3.6],[9,3.6]],[[6.6,1.8],[6.6,5.3],[5.4,8.2],[3.7,9.6]],[[6.9,5.6],[6.9,9],[9.7,9],[9.7,8]],
      [[8.6,5.9],[7.7,7.6],[9.3,7.1]]]);
    letter(1.032,6.226,.841,[
      [[1,9.7],[1,.8],[9,.8],[9,9.7]],[[1,9.1],[9,9.1]],[[2.9,2.6],[7.1,2.6]],
      [[2.2,4.3],[7.8,4.3]],[[4,4.4],[3.7,6.5],[2.3,7.9]],[[5.7,4.4],[5.7,7.4],[7.5,7.4],[7.7,6.7]],
    ]);
    for (const [m,data] of batches) {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(data,3));
      geo.setAttribute('uv', new Float32BufferAttribute(new Float32Array(data.length/3*2),2));
      geo.computeVertexNormals();
      g.add(geo,m);
    }
    const result = group();
    for (const part of result.children as Mesh[]) {
      part.geometry.rotateY(yaw);
      part.geometry.computeBoundingSphere();
    }
    return result;
  },
};
