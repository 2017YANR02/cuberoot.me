import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import {
  between, block, front, length, localFace, onFace, panel, removeCollinearCaps,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The east return of Jinyang Li, not a second copy of the arch on bankC07.
// https://www.openstreetmap.org/way/1371845611 (residential, no height tag)
// https://finance.sina.com.cn/jjxw/2024-10-29/doc-incuehuh2232674.shtml
// https://n.sinaimg.cn/spider20241029/267/w640h427/20241029/afa8-f06b2a23398d12acbe6e078e27392a13.jpg
// https://www.shhk.gov.cn/xwzx/002006/20190508/7199b7c0-1af5-4569-b321-b3e6f25eeab3.html
// The 2024 photo shows two painted shopfronts, an iron skirt and vertical
// boarding. Passage-side openings, ridge section and light levels estimated.
type Mat = THREE.Material;
type Opening = [x: number, bottom: number, width: number, top: number, panes: number, glow: boolean];
const sides = [-1, 1] as const;
const way = 1371845611;

export const bankU03: ShanghaiSite = {
  key: 'bankU03', ways: [way],
  build(lots, material) {
    const { g, finish, outline, group } = block('Jinyang Li east corner', [814, -96], lots, material);
    g.group.position.y = -1.002;
    const [a, b, c, d] = outline(way);
    if (Math.abs(length(a,d) - 11.102) > .08 || Math.abs(length(c,d) - 15.543) > .08)
      throw Error('Check the Jinyang Li east abutment against the lane survey');
    // At the sharp north tip the mapped outline is only 18 cm from the
    // carriageway. Retain both side alignments, pulling the lower wall
    // back 1.27 m to the east spring of the arch and the raised pavement.
    const north = between(a, b, 1.425 / length(a,b));
    const corner = between(d, c, 1.59 / length(d,c));
    const foot: Plan = [north, b, c, corner];
    const street = front(corner, north), width = length(north, corner);
    const rear = front(b, c), half = length(b, c) / 2;
    const lead = heritageFinish(finish('folded iron and downpipes', 0x343439, .237, .578, .048), 'bronze');
    const brick = exteriorFinish(finish('pale grey brickwork', 0x9ea9a6, .034, .82, .071), 'brick');
    const red = heritageFinish(finish('rose red brick and paint', 0xac583f, .015, .84, .068), 'brick');
    const cream = heritageFinish(finish('limestone and cream paint', 0xdccfb9, .051, .716, .093), 'trim');
    const wood = heritageFinish(finish('maroon tongue and groove', 0x60383b, .031, .631, .077), 'wood');
    const teal = heritageFinish(finish('green joinery', 0x2e5352, .106, .577, .083), 'wood');
    const tile = exteriorFinish(finish('fired tiles', 0x5b5351, .037, .766, .068), 'tile');
    const pane = heritageFinish(finish('closed windows', 0x536772, .225, .242, .061), 'window');
    const warm = heritageFinish(finish('muted window light', 0xb39a72, .107, .306, .682), 'window');
    const box = (f: Face, m: Mat, x: number, y: number, z: number, w: number, h: number, t: number) =>
      panel(g, f, [w,h,t], [x,y,z], m);
    const relief = (f: Face, m: Mat, plan: Plan, z: number, depth: number, cuts: Opening[] = []) => {
      const shape = new THREE.Shape(plan.map(([x, y]) => new THREE.Vector2(x, y)));
      for (const [x,lo,w,hi] of cuts) {
        const path = new THREE.Path();
        path.moveTo(x-w/2,lo); path.lineTo(x-w/2,hi);
        path.lineTo(x+w/2,hi); path.lineTo(x+w/2,lo); path.closePath();
        shape.holes.push(path);
      }
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0,0,z);
      removeCollinearCaps(geo);
      onFace(g, f, geo, m);
    };
    const wall = (f: Face, m: Mat, span: number, lo: number, hi: number, cuts: Opening[], top: Plan = []) => {
      relief(f, m, [[-span/2,lo],[span/2,lo],[span/2,hi],...top,[-span/2,hi]], -.219, .219, cuts);
      for (const [x,base,w,head,n,glow] of cuts) {
        const transom = n ? base : head - .554, h = head - transom, mid = head - h/2;
        const sash = m === wood ? wood : teal;
        box(f, glow ? warm : pane, x, mid, -.174, w+.029, h+.026, .044);
        const count = n || 3;
        for (let k = 0; k <= count; k++) {
          const end = k === 0 || k === count;
          box(f, sash, x + w*(k/count-.5), mid, -.095, end ? .085 : .049, h+.067, .132);
        }
        for (const t of n ? [0,.41,.758,1] : [0,1])
          box(f, sash, x, transom + h*t, -.077, w+.04, .064, .139);
        if (!n) {
          for (const sign of sides) {
            const at = x + sign*w/4, dh = transom - base;
            box(f, wood, at, base + dh/2, -.125, w/2-.009, dh+.012, .092);
            box(f, cream, x + sign*(w/2+.073), base+(head-base)/2, -.045, .174, head-base+.128, .218);
            for (const y of [.15,.88,1.86]) box(f, teal, at, base+y, -.073, w/2-.03, .07, .059);
            for (const edge of sides) box(f, teal, at + edge*(w/4-.068), base+dh/2, -.065, .05, dh-.038, .049);
            box(f, lead, x + sign*.093, 1.18, -.033, .052, .235, .142);
          }
          box(f, lead, x, (base+transom)/2, -.136, .029, transom-base, .056);
          box(f, cream, x, base-.044, -.066, w+.377, .121, .331);
          box(f, cream, x, head+.082, -.019, w+.429, .19, .245);
          box(f, red, x, head+.227, .026, w+.661, .109, .154);
        } else {
          box(f, m === wood ? wood : cream, x, base-.057, -.059, w+.218, .124, .303);
          if (m !== wood) {
            box(f, red, x, head+.103, -.004, w+.406, .224, .094);
            box(f, cream, x, head+.079, .036, .194, .303, .103);
            for (const sign of sides) {
              for (const y of [base+.077,head-.079])
                box(f, red, x+sign*(w/2+.093), y, -.009, .18, .172, .092);
            }
          }
        }
      }
    };

    g.extrude({ points: foot.map(p => between(p, [0,0], -.003)) }, -.095, .239, tile);
    g.extrude({ points: foot.map(p => between(p, [0,0], .004)) }, 3.416, .128, wood);
    // Folded roof set out from the rear wall. Its two end walls are not
    // parallel, so each tile course spans a different measured distance.
    const depth = (p: Point) => ((b[1]-c[1])*(p[0]-c[0]) - (b[0]-c[0])*(p[1]-c[1])) / (2*half);
    const nearDepth = depth(corner), farDepth = depth(north);
    const section: Face = (v, y, t = 0) => {
      const l = between(c, corner, v / nearDepth), r = between(b, north, v / farDepth);
      const [x,z] = between(l, r, t);
      return [x,y,z];
    };
    const peak = 4.55, ridgeY = 9.439, eaves = 7.104;
    const rearRow: Opening[] = [];
    for (let i = 0; i < 4; i++) {
      const x = (i-1.5)*3.13;
      rearRow.push(i%2 ? [x,.178,1.3,2.857,0,false] : [x,1.124,1.643,2.922,3,i===2]);
      rearRow.push([x,4.232,1.855,6.326,4,i===0]);
    }
    wall(rear, brick, half*2, .108, eaves, rearRow);
    for (const sign of sides) {
      const right = sign === 1, p = right ? north : c, q = right ? b : corner;
      const span = length(p,q), f = front(p,q), limit = right ? farDepth : nearDepth;
      const at = (v: number) => sign * span*(v/limit-.5);
      const gable: Plan = [[at(2*peak),eaves],[at(peak),ridgeY]];
      if (!right) gable.reverse();
      const cuts: Opening[] = [];
      for (const [i,v] of (right ? [2.4,6.58,11.35,16.67] : [1.928,5.821,9.982]).entries()) {
        const x = at(v);
        cuts.push(!right && i===1 ? [x,.181,1.368,2.92,0,false] : [x,1.269,1.463,2.855,3,false]);
        cuts.push([x,4.397,1.559,6.314,3,(!right && i===0) || (right && i===2)]);
      }
      wall(f, brick, span, .103, eaves, cuts, gable);
      box(f, tile, 0, .298, -.032, span-.068, .351, .144);
      box(f, red, 0, 3.468, -.025, span-.031, .177, .158);
      box(f, cream, 0, 3.577, .014, span-.056, .053, .101);
      const x = at(peak);
      box(f, red, x, 8.012, -.018, 1.01, .897, .114);
      box(f, lead, x, 8.016, .036, .792, .692, .072);
      for (let i=0; i<6; i++) box(f, teal, x, 7.726+i*.115, .075, .794, .047, .081);
      for (const e of sides)
        g.beam(f(x,ridgeY+.057,.025), f(at(peak+e*peak),eaves+.067,.025), .172, cream, .134);
    }
    const roof: Plan = [[-.189,6.915],[peak,9.344],[9.289,6.915],[9.289,7.096],[peak,9.525],[-.189,7.096]];
    relief(section, tile, roof, -.012, 1.024);
    for (const sign of sides) {
      for (let row=1; row<=15; row++) {
        const step = row/15, v = peak + sign*4.73*step, y = 9.531-2.424*step;
        g.beam(section(v,y,-.0125),section(v,y,1.0125),.066,tile,.088);
      }
    }
    g.beam(section(peak,9.526,-.018),section(peak,9.526,1.018),.209,lead,.241);
    // The front range narrows at the gate. Run the seams between the
    // gutter and the street at their actual unequal lengths.
    const abut = (k: number): Point => { const [x,,z] = section(9.07,0,k); return [x,z]; };
    const roofPlan = [north,abut(1),abut(0),corner].map(p => between(p,[0,0],-.012));
    g.extrude({ points: roofPlan }, 7.026, .169, tile);
    for (let i=1; i<16; i++) {
      const [x,z] = between(north,corner,i/16);
      const [u,v] = abut(1-i/16);
      g.beam([x,7.193,z],[u,7.193,v],.037,lead,.043);
    }
    for (const sign of sides) {
      const [x,z] = sign<0 ? north : corner;
      const [u,v] = abut(sign<0 ? 1 : 0);
      g.beam([x+(x-u)*.012,7.163,z+(z-v)*.012],[u+(u-x)*.007,7.163,v+(v-z)*.007],.143,lead,.153);
    }
    for (const x of [-half+.238,half-.258]) {
      box(rear, lead, x, 3.659, .047, .085, 6.998, .097);
      for (const y of [.583,3.483,6.682]) box(rear, lead, x, y, .031, .176, .062, .17);
    }
    box(rear, lead, 0, 7.07, .092, 2*half+.306, .196, .204);
    box(rear, cream, 0, 3.482, -.016, 2*half-.093, .137, .169);

    // Painted masonry, with a narrow pitched metal skirt below the
    // projecting wooden storey. No apertures or retail lights in the mural.
    box(street, red, 0, 1.771, -.113, width, 3.304, .226);
    box(street, tile, 0, .202, -.064, width-.048, .211, .184);
    const upper: Face = (x,y,z=0) => street(x-.129,y,z+.485);
    const frames: Opening[] = [[-3.632,4.241,2.487,6.489,4,false],[0,4.236,2.466,6.475,4,true],[3.543,4.213,2.211,6.497,4,false]];
    wall(upper, wood, width-.502, 3.392, 7.087, frames);
    for (const sign of sides) box(upper, wood, sign*(width-.594)/2, 5.25, -.337, .157, 3.709, .75);
    box(street, lead, -.113, 3.275, .202, width-.401, .615, .597);
    box(street, wood, -.114, 7.045, .234, width-.386, .226, .918);
    box(street, tile, -.095, 7.185, .271, width-.317, .133, 1.028);
    for (let k=0; k<60; k++) {
      const x = (k-29.5)*.18;
      const opening = frames.find(([u,,w]) => Math.abs(u-x) < w/2+.104);
      for (const [l,h] of opening ? [[3.55,4.116],[6.571,6.946]] : [[3.548,6.947]])
        box(upper, lead, x, (l+h)/2, -.006, .019, h-l, .029);
    }
    onFace(g, street, new THREE.BoxGeometry(width-.29,.093,.944).rotateX(.374).translate(-.096,3.61,.366), brick);
    for (let k = 0; k<9; k++) {
      const x = (k-4)*1.264-.108;
      g.beam(street(x,3.202,.479),street(x,3.451,.796),.063,lead);
    }
    box(street, brick, -.098, 3.436, .807, width-.289, .106, .082);
    box(street, lead, -.108, 3.384, .835, width-.287, .043, .061);
    for (const x of [-5.493,4.998]) {
      box(street, lead, x, 1.758, .091, .091, 3.328, .096);
      box(street, lead, x, 5.345, .521, .09, 3.57, .092);
      for (const y of [.315,1.544,2.914,3.934,5.183,6.734])
        box(street, lead, x, y, y>3 ? .476 : .028, .172, .062, .187);
    }
    // Match bankC07's east impost in its own frame. Its underside is at
    // 3.0205 m and the lane remains unobstructed, including the arch axis.
    const gate = localFace(-8.8279,.1125,Math.atan2(12.4,-18.7));
    box(gate, red, -2.233, 1.491, -.769, .556, 3.106, 1.926);
    box(gate, brick, -2.233, .197, -.166, .601, .464, .808);
    box(gate, cream, -2.233, 1.602, .194, .328, 2.276, .036);
    box(gate, red, -2.233, 2.954, -.091, .597, .151, .611);

    // Shallow painted arches in two groups follow the photograph. Use
    // coloured silhouettes for the barber chair and the clothes on display.
    const flat = (m: Mat,x: number,y: number,w: number,h: number,z: number) =>
      box(street,m,x,y,z-.009,w,h,.018);
    function arch(m: Mat,x: number,span: number,lo: number,spring: number,rise: number,z: number) {
      const points: Plan = [[x-span/2,lo],[x+span/2,lo]];
      for (let k = 0; k<=12; k++) {
        const t=k*Math.PI/12;
        points.push([x+span/2*Math.cos(t),spring+rise*Math.sin(t)]);
      }
      relief(street,m,points,z-.015,.015);
    }
    for (const [x,w] of [[-4.649,1.147],[-.758,1.118],[.593,1.155],[4.235,1.085]]) {
      arch(cream,x,w,.249,2.116,.387,.01);
      arch(teal,x,w-.148,.272,2.104,.294,.019);
      flat(cream,x,2.067,w-.127,.076,.028);
      flat(lead,x,1.226,w-.309,1.149,.029);
      flat(pane,x,1.218,w-.376,1.071,.037);
      for (const y of [.982,1.395]) flat(lead,x,y,w-.347,.051,.043);
      flat(lead,x,1.228,.044,1.114,.045);
    }
    for (const [x,w] of [[-2.701,2.543],[2.449,2.371]]) {
      arch(teal,x,w,.244,2.235,.596,.012);
      flat(wood,x,1.242,w-.215,1.87,.022);
      flat(pane,x,1.276,w-.386,1.713,.032);
      flat(cream,x,1.009,w-.422,1.086,.041);
      flat(lead,x,1.574,w-.411,.062,.047);
      for (const s of sides) flat(teal,x+s*(w/2-.193),1.281,.086,1.726,.044);
      for (let i=-2; i<=2; i++) flat(teal,x+i*(w-.388)/6,1.869,.031,.538,.045);
      flat(lead,x,2.154,w-.192,.069,.037);
      flat(cream,x,.394,w-.337,.071,.038);
      for (const side of sides) {
        const root = x + side*.053, u = x + side*.618;
        relief(street,lead,[[root-.018,2.242],[root+.018,2.242],[u+.018,2.706],[u-.018,2.706]],.009,.011);
      }
    }
    flat(lead,-2.687,.565,.734,.071,.055);
    flat(wood,-2.687,.776,.183,.406,.056);
    flat(teal,-2.648,.996,.805,.161,.061);
    flat(wood,-2.989,1.203,.167,.503,.064);
    flat(lead,-2.976,1.449,.206,.115,.067);
    flat(wood,-2.514,1.256,.594,.079,.063);
    flat(lead,-2.309,1.138,.067,.244,.064);
    box(street,cream,-3.986,1.623,.014,.21,1.184,.044);
    for (let k=0; k<5; k++) {
      const y=1.079+k*.206;
      relief(street,k%2 ? teal : red,[[-4.087,y],[-3.884,y+.109],[-3.884,y+.193],[-4.087,y+.084]],.031,.014);
    }
    for (const [x,m] of [[1.889,wood],[2.46,teal],[3.016,red]] as const) {
      flat(lead,x,1.528,.039,.185,.052);
      relief(street,m,[[x-.226,.589],[x-.137,1.238],[x-.226,1.167],[x-.267,1.331],
        [x-.082,1.471],[x,1.409],[x+.082,1.471],[x+.267,1.331],[x+.226,1.167],[x+.137,1.238],[x+.226,.589]],.036,.021);
    }
    // The figures belong to the wall painting. Keep the outermost colour
    // within 9 cm of the wall and out of the pedestrian strip.
    for (const side of sides) {
      const x = side<0 ? -3.43 : 3.476;
      const paint = (m: Mat, contour: Plan, z: number) =>
        relief(street,m,contour.map(([u,y]): Point => [x-side*u,y]),z-.016,.016);
      for (const foot of sides) {
        const u = .097*foot;
        paint(teal,[[.068*foot,.984],[u-.045,.311],[u+.036,.311],[.101+u,.968]],.049);
        paint(lead,[[u-.057,.348],[u-.073,.251],[u+.118,.253],[u+.105,.293],[u+.024,.341]],.061);
      }
      paint(cream,[[-.024,1.354],[-.104,1.587],[-.068,1.804],[.078,1.791],[.114,1.639],
        [.15,1.589],[.114,1.565],[.087,1.494],[.037,1.497],[.058,1.357]],.054);
      paint(lead,[[-.125,1.526],[-.174,1.691],[-.134,1.815],[-.054,1.871],[.094,1.85],
        [.161,1.749],[.019,1.68],[-.027,1.571],[-.019,1.473]],.068);
      paint(side<0 ? wood : red,[[-.225,.76],[-.162,1.143],[-.173,1.39],[-.046,1.51],
        [.119,1.387],[.147,1.204],[.201,.782]],.063);
      paint(side<0 ? brick : teal,[[-.156,.693],[-.093,1.131],[.107,1.175],[.228,.693]],.075);
      paint(cream,[[.054,1.199],[.216,1.09],[.421,1.266],[.488,1.363],[.386,1.334],
        [.202,1.207],[.077,1.311]],.078);
      paint(side<0 ? red : wood,[[-.126,1.353],[-.084,1.156],[.088,1.104],[.171,1.263],[.033,1.389]],.086);
    }
    return group();
  },
};
