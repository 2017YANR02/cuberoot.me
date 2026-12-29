import { IcosahedronGeometry } from 'three';
import { block, front, length, localFace, offsetPoint, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial, tree } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// Dezhou Road entrance, immediately north of the plaza. The aerial shows
// a single flat roof over two different uses. The deep north porch bears
// the sign 公共厕所. The glazed south room faces the plaza.
// https://www.openstreetmap.org/way/865188875
// https://mt1.google.com/vt/lyrs=s&x=878088&y=428669&z=20
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821123421864Q3&pos=1_1&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821111204973Q3&pos=1_0&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821123017570Q3&pos=1_7&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821123417363Q3&pos=1_0&z=4
const way = 865188875;
const centre: Point = [-2981.925, 9670.325];
const parapet = 4.68, head = 3.36;
type Opening = { x: number; width: number; kind: 'porch' | 'doors' | 'view' | 'vent'; tilt?: number; lit?: boolean };

export const bankQ02: ShanghaiSite = {
  key: 'bankQ02',
  ways: [way],
  build(lots, material) {
    const { g, finish, group, outline } = block('Yaohua Dezhou Road park amenities', centre, lots, material);
    g.group.position.y = -.44;
    const ring: Plan = lots.has('way/' + way) ? outline(way)
      : [[-9.175, -10.425], [4.325, -13.125], [9.125, 10.375], [-4.275, 13.175]];
    const floor = localFace(0, 0, -.2014);
    const [north, east, south, west] = ring.map((p, i) => front(p, ring[(i + 1) % 4]));
    const m = {
      cedar: new Members(g, exteriorFinish(finish('Rosewood battens', 0xc79379, .03, .64, .095), 'timber')),
      dark: new Members(g, finish('Bronze frames and shadow gaps', 0x383334, .34, .49, .009)),
      grey: new Members(g, finish('Zinc and screened glazing', 0x758081, .34, .42, .045)),
      clear: new Members(g, architecturalGlass(finish('Low iron glazing', 0x98b7c2, .13, .16, .012))),
      warm: new Members(g, finish('Lit room linings', 0xf7d5a3, .08, .57, .57)),
      led: new Members(g, finish('Porch and garden lamps', 0xffe9c8, .09, .38, 1.8)),
      stone: new Members(g, exteriorFinish(finish('Granite setts', 0xb1ada5, .035, .74, .025), 'terrace')),
      green: new Members(g, finish('Hedge', 0x687e44, .01, .95, .019)),
      track: new Members(g, exteriorFinish(finish('Running track', 0x974e43, .015, .88, .017), 'tarmac')),
    };
    const leaves = plantMaterial(finish('Park canopy', 0x8b9a5e, .02, .95, .009));
    g.extrude({ points: ring }, -.7, .7, m.stone.material);
    g.extrude({ points: ring }, 3.94, .31, m.stone.material);

    // The rear of each reveal stays behind the glass. Small top-hung
    // sashes swing clear of the vertical battens on the long sides.
    function window(f: Face, o: Opening, sill: number) {
      const { x, width: w, kind, lit } = o;
      const slot = kind === 'vent', door = kind === 'doors';
      const l = x-w/2, r = x+w/2, h = head-sill, mid = (sill+head)/2;
      const depth = slot ? .48 : door ? 3.1 : 1.46;
      solid(lit ? m.warm : m.grey, f, [x, mid, -depth], [w+.09, h+.05, .05]);
      for (const u of [l, r]) {
        solid(m.dark, f, [u, mid, -depth/2], [.073, h, depth+.04]);
      }
      for (const y of [sill+.03, head-.03]) {
        solid(m.dark, f, [x, y, -depth/2], [w, .06, depth+.04]);
      }
      if (slot) {
        const bottom = (o.tilt ?? 0) - .035;
        const a = f(l+.05, sill+.06, bottom), b = f(r-.05, sill+.06, bottom);
        const c = f(r-.05, head-.06, -.04), d = f(l+.05, head-.06, -.04);
        m.clear.quad(a, b, c, d);
        m.dark.chain([a,b,c,d], .044, 4, true);
        return;
      }
      m.clear.quad(f(l, sill, -.103), f(r, sill, -.103), f(r, head, -.103), f(l, head, -.103));
      if (door) {
        for (const u of [x-1.16, x, x+1.16]) solid(m.dark, f, [u, 1.31, -.093], [.045, 2.62, .081]);
        solid(m.dark, f, [x, 2.63, -.086], [w, .062, .104]);
        for (const u of [x-.092, x+.092]) {
          m.stone.strut(f(u, .61, .036), f(u, 2.03, .036), .027, 8);
          for (const y of [.69, 1.95]) m.stone.strut(f(u, y, -.096), f(u, y, .036), .023);
        }
        solid(m.cedar, f, [x+.83, .51, -2.07], [1.8, 1.02, .58]);
        solid(m.stone, f, [x+.83, 1.04, -2.07], [1.94, .06, .65]);
      } else {
        for (const u of [l+.82, r-.82]) {
          solid(m.dark, f, [u, mid, -.104], [.077, h, .15]);
        }
        for (const u of [l+.41, r-.41]) solid(m.dark, f, [u, 1.19, -.104], [.82, .069, .14]);
        const drop = lit ? (x > 5 ? 1.04 : .36) : 1.21;
        solid(m.grey, f, [x, head-drop/2, -.32], [w-.1, drop, .043]);
        solid(m.dark, f, [x, head-drop, -.32], [w-.08, .025, .065]);
        // Part-height privacy film and a second plane of screens break up
        // the back light at low angles from the opposite bank.
        const sign = x > 5 ? 1 : -1;
        const shade = x > 5 ? 1.35 : .73;
        solid(m.grey, f, [x, .636, -.163], [w-.116, 1.003, .026]);
        solid(m.grey, f, [x+sign*(w/2-shade/2-.058), 1.64, -1.22], [shade, 3.16, .082]);
        solid(m.dark, f, [x+sign*(w/2-shade-.09), 1.64, -1.157], [.065, 3.16, .069]);
        solid(m.stone, f, [x-.18, .806, -.883], [w-1.69, .071, .418]);
        if (lit && x < 5) {
          solid(m.cedar, f, [x-sign*.82, 1.752, -1.285], [.72, 1.07, .105]);
          solid(m.stone, f, [x-sign*.82, 1.752, -1.219], [.625, .97, .035]);
        }
        solid(m.cedar, f, [x-.19, .43, -.79], [w-.71, .116, .57]);
        for (const dx of [-1.16, 1.16]) solid(m.dark, f, [x+dx, .255, -.79], [.074, .36, .48]);
      }
      if (lit) {
        solid(m.led, f, [x, head-.145, -.62], [w*.74, .046, .139]);
        solid(m.led, f, [x, 2.745, -1.119], [w*.44, .033, .073]);
      }
    }

    // Split battens above and below real openings, retaining the full
    // thickness of the wood reveal at the jambs and at the parapet.
    function wall(i: number, f: Face, holes: Opening[]) {
      const span = length(ring[i], ring[(i+1)%4]);
      const strip = (l: number, r: number, y: number, top: number) => {
        const h = top-y, mid = (top+y)*.5;
        solid(m.dark, f, [(l+r)/2, mid, -.11], [r-l, h, .22]);
        const count = Math.max(1, Math.round((r-l)/.131)), pitch = (r-l)/count;
        for (let k = 0; k < count; k++) {
          const a = l+(k+.152)*pitch, b = l+(k+.848)*pitch;
          const d = k%9 === 1 ? .129 : .119;
          m.cedar.quad(f(a,y,d), f(b,y,d), f(b,top,d), f(a,top,d), a,y,b,top);
          m.cedar.quad(f(a,y), f(a,y,d), f(a,top,d), f(a,top));
          m.cedar.quad(f(b,y,d), f(b,y), f(b,top), f(b,top,d));
          m.cedar.quad(f(a,top,d), f(b,top,d), f(b,top), f(a,top));
          if (y > 0) m.cedar.quad(f(a,y), f(b,y), f(b,y,d), f(a,y,d));
        }
      };
      let cursor = -span/2;
      for (const o of holes) {
        const a = o.x-o.width/2, b = o.x+o.width/2;
        const sill = o.kind === 'vent' ? 1.98 : o.kind === 'view' ? .094 : 0;
        const top = o.kind === 'porch' ? 3.84 : head;
        strip(cursor, a, 0, parapet);
        strip(a, b, top, parapet);
        if (sill > .1) strip(a, b, 0, sill);
        else if (sill > 0) solid(m.dark, f, [o.x, sill/2, -.107], [o.width, sill, .241]);
        if (o.kind !== 'porch') window(f, o, sill);
        cursor = b;
      }
      strip(cursor, span/2, 0, parapet);
      solid(m.grey, f, [0, parapet-.019, -.142], [span, .046, .31]);
    }
    const flank = (side: number): Opening[] => {
      const holes: Opening[] = [
        { x: 8.97*side, width: 4.91, kind: 'view', lit: side > 0 },
        { x: 3.66*side, width: 4.83, kind: 'view', lit: true },
      ];
      for (const [k, u] of [.32, -1.68, -3.72, -5.77, -7.83, -9.89].entries()) {
        holes.push({ x: side*u, width: .61, kind: 'vent', tilt: (k+side)%3 === 0 ? .29 : .034, lit: (k+side)%3 !== 1 });
      }
      return holes.sort((a,b) => a.x-b.x);
    };
    wall(0, north, [{ x: 0, width: 7.62, kind: 'porch' }]);
    wall(1, east, flank(-1));
    wall(2, south, [
      { x: -4.32, width: 4.01, kind: 'view' },
      { x: -.17, width: 3.69, kind: 'doors', lit: true },
    ]);
    wall(3, west, flank(1));

    // The north opening is a sheltered walk-in court with separated
    // side entries. Keep the back screens dark behind the warmer soffit.
    solid(m.dark, north, [0, 1.94, -3.76], [7.84, 3.88, .18]);
    solid(m.grey, north, [0, 3.87, -1.86], [7.64, .098, 3.73]);
    for (const side of [-1,1]) {
      solid(m.grey, north, [side*3.87, 1.92, -1.04], [.14, 3.84, 2.09]);
      solid(m.dark, north, [side*4.88, 1.92, -2.9], [.15, 3.84, 1.8]);
      solid(m.dark, north, [side*4.39, 1.92, -3.76], [1.14, 3.84, .17]);
      solid(m.stone, north, [side*1.38, 1.48, -3.63], [2.66, 2.94, .1]);
      solid(m.grey, north, [side*1.38, 1.64, -3.546], [2.13, 1.26, .089]);
      solid(m.warm, north, [side*1.38, 2.388, -3.51], [2.27, .092, .07]);
      for (const z of [-.63, -2.72]) solid(m.led, north, [side*2.27, 3.804, z], [.29, .034, .29]);
      for (const x of [.62, 1.54, 2.46]) {
        m.grey.chain([north(side*x,.91,-3.27), north(side*x,1.088,-3.27), north(side*x,1.088,-3.12)], .036, 6);
      }
    }
    solid(m.stone, north, [0,.86,-3.16], [5.48,.13,.7]);
    solid(m.dark, north, [0,.42,-3.29], [5.24,.84,.39]);

    // The south entrance has a cantilevered glass cover and two pulls.
    for (const u of [-2.32,-1.27,-.17,.93,1.98]) solid(m.grey, south, [u,3.8,.76], [.058,.125,1.65]);
    solid(m.grey, south, [-.17,3.815,1.56], [4.42,.093,.07]);
    m.clear.quad(south(-2.38,3.861,0), south(-2.38,3.861,1.62), south(2.04,3.861,1.62), south(2.04,3.861,0));
    solid(m.warm, south, [-.17,3.73,.23], [3.7,.044,.075]);
    solid(m.grey, south, [2.32,2.52,.15], [.98,.52,.053]);

    // Directional plaques on both approaches. The four characters on
    // the north lintel use strokes measured against the timber module.
    function symbol(f: Face, u: number, y: number, d: number, colour: Members) {
      for (const side of [-1,1]) {
        const x = u+side*.089;
        solid(colour, f, [x,y+.129,d], [.055,.053,.019]);
        solid(colour, f, [x,y+.029,d], [.068,.123,.02]);
        for (const s of [-1,1]) {
          colour.strut(f(x+s*.02,y-.022,d), f(x+s*.024,y-.147,d), .026);
          colour.strut(f(x+s*.036,y+.086,d), f(x+s*.069,y-.015,d), .023);
        }
        if (side > 0) colour.triangle(f(x-.076,y-.06,d+.013), f(x+.076,y-.06,d+.013), f(x,y+.086,d+.013));
      }
    }
    for (const [f,x] of [[south,5.98],[west,-11.22]] as const) {
      solid(m.stone, f, [x, 2.565, .164], [1.04, .494, .074]);
      symbol(f, x, 2.565, .215, m.dark);
    }
    symbol(north, -1.058, 4.247, .19, m.stone);
    solid(m.stone, north, [4.265,2.022,.166], [.711,.348,.082]);
    solid(m.grey, north, [-3.715,1.768,-1.1], [.096,.691,.462]);
    solid(m.stone, north, [-3.651,1.768,-1.1], [.038,.601,.376]);
    const letters: Plan[] = [
      [[3,9],[1.9,7],[.3,5.5]], [[6.5,9],[7.6,7],[9.4,5.6]],
      [[4.6,6.5],[2.4,2.9],[1.2,1.44],[8.2,2.27]], [[6.67,4.5],[8.86,.7]],
      [[12,7.3],[20,7.3]], [[14.3,9.32],[14.3,3.82]], [[17.8,9.32],[17.8,3.82]],
      [[11.3,3.82],[20.63,3.82]], [[14.18,2.74],[11.84,.82]], [[17.96,2.76],[20.3,.8]],
      [[31.38,9],[23.32,9],[23.32,4.62],[22.51,.8]], [[24.8,3],[24.8,7.49],[28.36,7.49],[28.36,3]],
      [[26.57,6.4],[26.57,3.2],[25.98,1.91],[24.12,.69]], [[27.19,2.34],[28.97,.85]],
      [[29.82,7.03],[29.82,2.97]], [[31.47,8.15],[31.47,.96],[30.18,.96]],
      [[37.91,9.42],[34.56,8.74],[34.56,3.51],[33.55,.88]], [[34.56,6.81],[37.85,6.81],[37.85,3.97],[34.56,3.97]],
      [[42.33,9.51],[39.3,8.42],[39.3,4.11],[39.01,2.03],[38.06,.85]], [[39.3,5.93],[42.82,5.93]], [[41.6,5.93],[41.6,.64]],
    ];
    letters.forEach((line, i) => {
      for (let j=1; j<line.length; j++) {
        const [x,y] = line[j-1], [a,b] = line[j], k = .44 / length(line[j-1], line[j]);
        const dx = (b-y)*k, dy = (x-a)*k;
        const p = (u:number, v:number) => north(u*.043-.75, v*.043+4.028, .189+i*.0003);
        m.stone.quad(p(x+dx,y+dy),p(a+dx,b+dy),p(a-dx,b-dy),p(x-dx,y-dy));
      }
    });

    // The two adjoining dark roof units, smaller upstands and piping
    // follow the orthophoto. Only the taller casings rise over the parapet.
    for (const x of [-1.66,1.48]) {
      solid(m.grey, floor, [x, 4.415, -5.08], [2.43,.33,3.65]);
      solid(m.dark, floor, [x, 4.846, -5.08], [2.14,.58,3.45]);
      for (const sign of [-1,1]) {
        solid(m.grey, floor, [x+sign*1.04, 5.137, -5.08], [.076,.08,3.51]);
        for (let j = 0; j < 5; j++) {
          solid(m.grey, floor, [x+sign*1.076, 4.665+j*.092, -5.08], [.044,.031,3.3]);
        }
        const z = -5.08+sign*.84;
        const hub = floor(x,5.156,z);
        for (let j=0; j<16; j++) {
          const p = (i:number, r:number, h:number) => floor(x+Math.cos(i*Math.PI/8)*r, h, z+Math.sin(i*Math.PI/8)*r);
          m.grey.strut(p(j,.694,5.186),p(j+1,.694,5.186),.035);
          if (j%2 === 0) m.grey.triangle(hub,p(j+1.49,.63,5.158),p(j+.24,.58,5.158));
        }
        solid(m.stone, floor, [x,5.189,z], [.27,.077,.27]);
      }
    }
    for (const [x,z,w,h] of [[-3.14,-1.74,1.12,.78],[3.02,-1.58,1.08,.89],[2.77,2.51,.71,.49]]) {
      solid(m.stone, floor, [x,4.25+h/2,z], [w,h,w]);
      solid(m.dark, floor, [x,4.296+h,z], [w*.94,.104,w*.94]);
      solid(m.grey, floor, [x,4.37+h,z], [w+.14,.065,w+.14]);
    }
    m.grey.chain([floor(2.77,4.49,2.51),floor(2.77,4.49,1.23),floor(1.41,4.49,1.23),floor(1.41,4.49,-3.32)], .103, 8);
    for (const x of [-4.7,4.7]) for (const z of [-9.25,9.25]) {
      solid(m.grey, floor, [x,4.313,z], [.296,.132,.296]);
      m.grey.strut(floor(x,4.371,z), floor(x,4.721,z), .118, 8);
    }

    // Keep the riverside pier clear. The orthogonal north path, the brick
    // red run and the cycle lane have separate levels through the plaza.
    // https://www.openstreetmap.org/way/730658599
    // https://www.openstreetmap.org/way/441860473
    // https://www.openstreetmap.org/way/1038601337
    function route(points: Plan, width: number, level: number, batch: Members) {
      const edge = (d: number) => points.map((_, i) => offsetPoint(points,i,d));
      const path = [...edge(width*.5), ...edge(-width*.5).reverse()];
      g.extrude({ points: path }, -.64, .64+level, batch.material);
    }
    const run: Plan = [[-22,-48],[-18,21],[-16,29],[-15.2,34]];
    const cycle: Plan = [[21,-45],[26,-16],[28,7],[30,20],[31,27],[31,37]];
    const plaza: Plan = [[-47,30],[-16,29],[31,27],[41,26]];
    route(plaza, 8.08, -.18, m.stone);
    route(run, 3.65, -.14, m.track);
    route(cycle, 4.72, -.157, m.dark);
    for (const side of [-1,1]) {
      route(run.map((_,i) => offsetPoint(run,i,1.66*side)), .081, -.128, m.stone);
      route(cycle.map((_,i) => offsetPoint(cycle,i,2.18*side)), .093, -.146, m.stone);
    }
    const northPaving = [planPoint(north,-4.1,0), planPoint(north,4.1,0), planPoint(north,4.1,2.86), planPoint(north,-4.1,2.86)];
    g.extrude({ points: northPaving }, -.67, .659, m.stone.material);
    route([planPoint(north,3.91,1.34),[-13.49,-13.01],[-20.1,-14.51]], 2.19, -.095, m.stone);
    route([planPoint(south,-.15,.98), [5.51,20.95],[6,26.14]], 4.58, -.105, m.stone);
    solid(m.stone, south, [-2.35,-.321,1.241], [8.31,.616,2.482]);
    solid(m.stone, south, [-2.35,-.353,2.69], [8.31,.584,.42]);

    // Planting in front of the service wing stays below sill height.
    // Leave a break at the north walk and the two glazed bays.
    for (const [x,z,h,r] of [[-13,-6.17,6.8,2.89],[-11.76,2.34,7.33,3.02],[-8.35,14.21,6.15,2.26],
      [13.87,7.64,7.74,3.24],[5.41,-20.66,7.02,3.06],[-29.8,-14.64,8.58,3.42],[-36.3,18.22,7.65,3.07]]) {
      tree(g, [x,-.47,z], h, r, m.dark.material, leaves);
      if (x < -20) continue;
      const mulch: Plan = [];
      for (let i=0; i<12; i++) {
        const a = i*Math.PI/6;
        mulch.push([x+.93*Math.cos(a),z+.93*Math.sin(a)]);
        if (i%4 === 1) m.cedar.strut([x+1.28*Math.cos(a),-.49,z+1.28*Math.sin(a)], [x,2.01,z], .069);
      }
      g.extrude({ points: mulch }, -.61, .318, m.track.material);
    }
    for (const f of [east,west]) {
      for (let i=0; i<14; i++) {
        const x = -11.17+i*1.68, height = .55+.117*Math.sin(i*1.86);
        const shrub = new IcosahedronGeometry(1, 0);
        shrub.rotateZ(i*1.31).scale(1.14, height, 1.28).rotateY(-.25+.28*Math.sin(i*1.8));
        g.add(shrub, m.green.material, f(x, -.118, 1.21+.19*Math.sin(i*3.9)));
      }
    }
    for (const [x,z] of [[-16.83,-8.89],[-16.71,1.02],[-15.99,10.45],[-15.25,19.94],[15.34,14.49]]) {
      g.box([.255,.464,.274], [x,-.286,z], m.dark.material);
      g.box([.209,.031,.225], [x,-.042,z], m.led.material);
    }
    for (const [x,z] of [[-17.49,-12.4],[-15.62,6.56],[24.6,10.05],[-9.12,22.98]]) {
      m.dark.strut([x,-.52,z], [x,4.48,z], .121, 8);
      m.dark.strut([x,4.41,z], [x-.52,4.41,z], .072, 6);
      g.box([.531,.135,.346], [x-.56,4.36,z], m.dark.material);
      g.box([.467,.041,.282], [x-.56,4.285,z], m.led.material);
    }
    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
