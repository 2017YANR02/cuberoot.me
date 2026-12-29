import { IcosahedronGeometry, Mesh, PlaneGeometry, type Material } from 'three';
import { block, front, onFace, panel, planPoint, sides, wall, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// New Bund WTC I, retail west of the two office towers. OSM way 863176779
// encloses the block, including the lanes. Its 12 m fallback is not a survey.
// Benoy's masterplan, FL1, FL2, elevations and Terrence Zhang's photos:
// https://www.archdaily.com/888485/the-new-bund-world-trade-center-phase-i-in-shanghai-benoy
// https://www.openstreetmap.org/way/863176779
// The seven plans fit the street grid in metres. The upper setbacks, floor
// pitches, roof equipment and shop fittings are estimates. East is +X.
const rect = (x: number, z: number, right: number, south: number): Plan =>
  [[x,z],[right,z],[right,south],[x,south]];

type Pavilion = {
  ground: Plan; second: Plan; third: Plan;
  door: number; clay: number[]; plant: [x: number, z: number, width: number, length: number];
};

const pavilions: Pavilion[] = [
  // Dongyu Road, from the north corner to the low southern pavilion.
  {
    ground: rect(-36,-40.9,-24.4,-27.6), second: rect(-36.6,-41,-24,-27.1),
    third: rect(-36.6,-41,-24,-27.1), door: 2, clay: [0,1,3], plant: [-29,-35,5,6],
  },
  {
    ground: [[-44,-20],[-33,-20],[-33,-12],[-28,-12],[-28,12],[-33,12],[-33,20],[-44,20]],
    second: [[-44.6,-20.3],[-31,-20.3],[-31,13.5],[-36,13.5],[-36,20],[-44.6,20]],
    third: rect(-44.6,-17,-31.8,12), door: 7, clay: [], plant: [-38,-10,7.8,8.5],
  },
  {
    ground: rect(-35,27,-17.1,40.6), second: rect(-35.2,26,-17,41),
    third: rect(-34,29,-22,40.7), door: 0, clay: [1,2], plant: [-30,33,4.1,3.1],
  },
  // Stagger the two centre shops either side of the upper courtyard.
  {
    ground: [[-21,-32],[-6,-32],[-6,-22],[1.3,-22],[1.3,-10],[-21,-10]],
    second: [[-20,-32],[-5,-32],[-5,-20],[2,-20],[2,-9.2],[-20,-9.2]],
    third: [[-19,-31],[-7,-31],[-7,-21],[-1,-21],[-1,-10],[-19,-10]],
    door: 4, clay: [0,1,5], plant: [-14,-18,5.6,8.4],
  },
  {
    ground: [[-13,8],[4,8],[4,32],[-12,32],[-12,24],[-17,24],[-17,15],[-13,15]],
    second: rect(-12.6,8.6,4.4,32.4), third: rect(-11.6,9,4,30),
    door: 0, clay: [1,2,3], plant: [-3,23,9.2,6.2],
  },
  // The long north and south wings step around the open east gallery.
  {
    ground: [[2,-41],[35,-41],[35,-29],[31,-29],[31,-22],[40,-22],[40,-6],[15,-6],[15,-27],[2,-27]],
    second: [[3,-41],[35,-41],[35,-20],[44,-20],[44,-7],[14,-7],[14,-26],[3,-26]],
    third: [[7,-40],[34,-40],[34,-26],[28,-26],[28,-7.6],[15,-7.6],[15,-27],[7,-27]],
    door: 6, clay: [0,1,3,6,7], plant: [23,-30,8.4,9],
  },
  {
    ground: [[10,6],[34,6],[34,19],[28,19],[28,28],[36,28],[36,41],[9,41],[9,26],[14,26],[14,17],[10,17]],
    second: [[13,8],[44,8],[44,24],[32,24],[32,41],[8,41],[8,25],[13,25]],
    third: [[14,9],[28,9],[28,27],[32,27],[32,41],[10,41],[10,26],[14,26]],
    door: 6, clay: [1,3,4,5,6], plant: [20,32,13.2,5],
  },
];

export const bankE07: ShanghaiSite = {
  key: 'bankE07',
  ways: [863176779],
  build(lots, material) {
    const { g, outline, finish, group } = block('New Bund WTC I west shops', [-2060.275,10494.8], lots, material);
    const [,nw,ne] = outline(863176779);
    const yaw = Math.atan2(nw[1] - ne[1], ne[0] - nw[0]);
    const pane = curtain(finish('Blue grey shop windows', 0x527183, .24, .19), 'dining');
    const clear = architecturalGlass(finish('Clear rails and doors', 0xa0c2cb, .15, .14));
    const dark = finish('Blackened steel', 0x263039, .49, .32, .05);
    const stone = exteriorFinish(finish('Granite pavers', 0xb1afa8, .06, .67, .08), 'square');
    const clay = finish('Copper ceramic plate', 0xab653e, .09, .59, .14);
    const buff = finish('Honey ceramic plate', 0xdc9f71, .08, .57, .13);
    const pearl = finish('Ivory ceramic plate', 0xe5d7bf, .07, .55, .13);
    const leaf = bedding(finish('Terrace planting', 0x537044, .02, .86, .054));
    const lamp = finish('Warm shop soffits', 0xffcf90, .06, .4, 1.26);
    // block() uses a -0.65 m origin. Set a 14 cm kerb above the -1 m
    // street and carry the base 5 cm below grade even at the four corners.
    const floor = -.21, footing = -.4, walk = 5.48, upper = 10.6, roof = 15.8;
    g.box([90,floor-footing,82.7], [0,(floor+footing)/2,0], stone);

    // Map each pane to a whole lighting cell. Offset the section in UV
    // space to vary the blinds and table lights between adjoining shops.
    const sheet = (f: Face, m: Material, u: number, y: number, d: number,
      w: number, h: number, section = 0) => {
      const geo = new PlaneGeometry(w,h).translate(u,y,d);
      if (m === pane) {
        const uv = geo.getAttribute('uv');
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, (section * 11 + uv.getX(i) * Math.round(w/1.57)) * 1.413,
            (Math.floor(y / 5.2) + uv.getY(i)) * 4.4);
        }
      }
      onFace(g,f,geo,m);
    };
    // Three exposed faces on a glazing bar, four on a freestanding post.
    // Their ends disappear into the slab and handrail.
    const post = (f: Face, u: number, base: number, h: number, d: number, free = false) => {
      const r = free ? .034 : .053;
      const points: Plan = [
        planPoint(f,u+r,d-r),planPoint(f,u+r,d+r),planPoint(f,u-r,d+r),planPoint(f,u-r,d-r),
      ];
      wall(g,points,base,base+h,dark,points,free);
    };
    const rail = (f: Face, w: number, y: number, out: number) => {
      sheet(f,clear,0,y+.55,out,w,1.1);
      panel(g,f,[w,.077,.091],[0,y+1.1,out],dark);
      const count = Math.max(1,Math.round(w/4.3));
      for (let i = 0; i <= count; i++) post(f,(i/count-.5)*(w-.1),y,1.1,out,true);
    };

    const entry = (f: Face, span: number, h: number) => {
      // Real gap in the shopfront behind both glazed leaves, with the
      // return walls, counter and lit shelf recessed into the pavilion.
      const w = 4.6;
      for (const sign of [-1,1]) {
        sheet(f,pane,sign*(span+w)/4,floor+h/2,0,(span-w)/2,h,sign+3);
        const n = Math.ceil((span-w)/5.8);
        for (let i=1; i<n; i++) post(f,sign*(w+(span-w)*i/n)/2,floor,h,.041);
        panel(g,f,[(span-w)/2,.1,.114],[sign*(span+w)/4,4.13,.031],dark);
        panel(g,f,[.18,h,2.8],[sign*w/2,floor+h/2,-1.31],dark);
        panel(g,f,[.092,3.38,.16],[sign*1.21,floor+1.69,-.28],dark);
        panel(g,f,[.055,1.29,.09],[sign*.21,floor+1.35,-.17],pearl);
      }
      panel(g,f,[w,h,.17],[0,floor+h/2,-2.62],clay);
      panel(g,f,[3.12,1.02,.6],[0,floor+.51,-2.17],buff);
      panel(g,f,[3.58,.08,.15],[0,floor+2.46,-2.45],lamp);
      sheet(f,clear,0,floor+h/2,-.28,w,h);
      panel(g,f,[w,.12,.19],[0,floor+3.38,-.28],dark);
      panel(g,f,[w+.8,.22,1.84],[0,4.18,.85],dark);
      panel(g,f,[w+.32,.041,.112],[0,4.055,1.48],lamp);
    };

    // The east wings carry striped ceramic screens, the west curtain wall
    // has alternating opaque infill panels. Keep the box window heads proud
    // of both the tile face and its narrow shadow joints.
    const colours = [buff,clay,pearl,buff,clay,buff,buff,pearl,clay];
    const ceramic = (f: Face, u: number, y: number, w: number, h: number, d: number, seed: number) => {
      const n = Math.ceil(w/.69), pitch = w/n;
      for (let i = 0; i < n; i++) {
        sheet(f,colours[(i+seed)%colours.length],u+((i+.5)/n-.5)*w,y,d,pitch-.017,h);
      }
    };
    for (const [index, p] of pavilions.entries()) {
      const plans = [p.ground,p.second,p.third];
      const levels = [floor,walk,upper,roof];
      plans.forEach((points, level) => {
        const base = levels[level] + (level ? .16 : 0), top = levels[level+1];
        const h = top-base-.34, y = base+h/2;
        // Extend soffits to the overhanging upper plan. Inward setbacks
        // still expose the terrace cap of the previous storey.
        if (level) g.extrude({points},base-.16,.16,dark);
        g.extrude({points},top-.34,.34,dark);
        sides(points,(a,b,side,span) => {
          const f = front(a,b);
          const seed = index*29 + side*3 + level;
          if (level === 0 && side === p.door) {
            entry(f,span,h);
            if (index === 6) {
              for (const sign of [-1,1]) ceramic(f,sign*(span-5.6)/2,y,5.6,h,.118,seed);
            }
            return;
          }
          if (level > 0 && p.clay.includes(side)) {
            sheet(f,dark,0,y,0,span,h);
            ceramic(f,0,y,span,h,.043,seed-level);
            if (span < 7) return;
            const w = span * (level === 1 ? .46 : .61);
            const offset = (span-w) * (side%2 ? .24 : -.24);
            const d = level === 1 ? .23 : 1.18;
            panel(g,f,[w,3.97,d+.08],[offset,y,d/2],dark);
            sheet(f,pane,offset,y,d+.05,w-.28,3.66,seed);
            for (const sign of [-1,1]) {
              panel(g,f,[.093,3.72,.133],[offset+sign*w*.19,y,d+.09],dark);
            }
          } else {
            sheet(f,pane,0,y,0,span,h,seed);
            const count = Math.max(1,Math.round(span/3.14));
            for (let i = 0; i < count; i++) {
              const u = (i/count-.5)*span;
              post(f,u,base,h,.041);
              if (level && (index === 1 || index === 3 || index === 4)) {
                const band = (i+side+level)%3;
                sheet(f,band === 0 ? stone : pearl,u+span/count/2,base+.41+band*.14,
                  .037,span/count-.12,band === 0 ? .63 : .42);
              }
            }
            panel(g,f,[span,.097,.12],[0,top-1.27,.023],dark);
            if (!level && span >= 8 && p.clay.includes(side)) {
              const width = Math.min(span*.38,5.45);
              ceramic(f,(span-width)/2,y,width,h,.112,seed);
            }
          }
        });
      });
      const [x,z,w,d] = p.plant;
      g.box([w,1.84,d],[x,roof+.92,z],stone);
      for (let i=0; i<5; i++) g.box([w-.54,.135,.1],[x,roof+.24+i*.313,z+d/2],dark);
      g.box([w-.81,.43,d-.92],[x,roof+2.055,z],dark);
      for (const side of [-1,1]) {
        g.box([.91,.51,d+.87],[x+side*(w/2+.84),roof+.255,z],leaf);
      }
      if (index === 1) g.box([10.8,.28,12.6],[-38.2,roof+.14,4.3],leaf);
      if (index >= 5) g.box([11,.32,8.2],[21.6,roof+.16,index === 5 ? -13.6 : 16.2],leaf);
      sides(p.third,(a,b,_side,span) => {
        if (span>10) rail(front(a,b),span-.34,roof,-.18);
      });
      if (index >= 5) {
        const z1 = index === 5 ? -20 : 8, z2 = index === 5 ? -7 : 24;
        rail(front([44,z1],[44,z2]),z2-z1-.28,upper,-.15);
        rail(front([34,z1],[44,z1]),9.8,upper,-.15);
        rail(front([44,z2],[34,z2]),9.8,upper,-.15);
      }
    }

    // One continuous second-level deck. Its edges stop at the shop walls
    // and the rail runs leave openings to all seven units and the stair.
    const gallery: Plan = [
      [-27.51,-27.1],[-24.49,-27.1],[-24.49,-14.3],[-20,-14.3],[-20,-9.2],
      [10.8,-9.2],[10.8,-12],[14,-12],[14,-7],[38,-7],[38,-3.88],[14,-3.88],
      [14,4.88],[38,4.88],[38,8],[13,8],[13,8.6],[-12,8.6],[-12,5.04],
      [10.8,5.04],[10.8,-5.62],[-24.49,-5.62],[-24.49,10.3],[-12.6,10.3],
      [-12.6,13.7],[-24.49,13.7],[-24.49,26],[-27.51,26],[-27.51,4],
      [-31,4],[-31,-4],[-27.51,-4],
    ];
    g.extrude({points:gallery},walk-.47,.47,dark);
    g.extrude({points:gallery},walk,.065,clay);
    const guard = (x: number,z: number,x2: number,z2: number) => {
      const f = front([x,z],[x2,z2]), run = Math.hypot(x2-x,z2-z);
      rail(f,run,walk+.065,-.07);
      if (run>7) panel(g,f,[run-.28,.056,.075],[0,walk-.491,-.21],lamp);
    };
    guard(-24.49,-27.1,-24.49,-14.3);
    guard(-24.49,-14.3,-20,-14.3);
    guard(2,-9.2,10.8,-9.2);
    guard(10.8,-9.2,10.8,-12);
    guard(10.8,-12,14,-12);
    guard(38,-7,38,-3.88);
    guard(38,-3.88,14,-3.88);
    guard(14,-3.88,14,4.88);
    guard(14,4.88,38,4.88);
    guard(38,4.88,38,8);
    guard(13,8.6,4.4,8.6);
    guard(-12,8.6,-12,5.04);
    guard(-12,5.04,10.8,5.04);
    guard(10.8,5.04,10.8,1.56);
    guard(10.8,-1.56,10.8,-5.62);
    guard(10.8,-5.62,-24.49,-5.62);
    guard(-24.49,-5.62,-24.49,10.3);
    guard(-24.49,10.3,-12.6,10.3);
    guard(-12.6,13.7,-24.49,13.7);
    guard(-24.49,13.7,-24.49,26);
    guard(-27.51,26,-27.51,4);
    guard(-27.51,4,-31,4);
    guard(-31,-4,-27.51,-4);
    guard(-27.51,-4,-27.51,-27.1);

    const rise = (walk+.065-floor)/32;
    for (let i=0; i<32; i++) {
      g.box([.32,rise+.016,3.12],[.72+i*.32,floor+rise*(i+.5)-.008,0],buff);
    }
    for (const z of [-1.51,1.51]) {
      g.beam([.56,floor,z],[10.8,walk-.14,z],.23,dark);
      g.beam([.56,floor+1.13,z],[10.8,walk+1.17,z],.094,dark);
      for (let i=0; i<6; i++) g.box([.065,1.16,.065],[.62+i*2.02,floor+.58+i*rise*6.31,z],dark);
    }
    // The pergola is open above the passage between the two projecting bays.
    for (const x of [17,36.5]) {
      for (const z of [-6,7]) g.beam([x,walk,z],[x,10.12,z],.195,dark);
      g.box([.24,.35,13.3],[x,10.12,.5],dark);
    }
    for (let i=0; i<10; i++) g.box([19.7,.2,.18],[26.75,10.36,-5.82+i*1.4],dark);
    for (const [x,z] of [[-26,-18],[-26,1],[-26,19],[-10,-7],[8,-7],[8,7],[40,21],[40,11],[42,-9],[42,-18]]) {
      g.beam([x,floor,z],[x,walk+.015,z],.6,dark,.6,true);
    }
    for (const [x,z] of [[-19.6,-1.7],[6.6,17],[6,-17],[-.6,-36],[-38,24]]) {
      g.box([3.5,.48,4.7],[x,floor+.24,z],stone);
      g.box([3.13,.57,4.29],[x,floor+.746,z],leaf);
      const h = 3.65 + Math.abs(x)%1.7;
      g.beam([x,floor+.9,z],[x,h,z],.22,clay);
      g.add(new IcosahedronGeometry(1,0).scale(1.94,2.36,1.91).rotateY(x),leaf,[x,h,z]);
    }
    // The detail worker sends vertex buffers, so bake the OSM bearing.
    const result = group();
    for (const mesh of result.children) if (mesh instanceof Mesh) mesh.geometry.rotateY(yaw);
    return result;
  },
};
