import { block, counterclockwise, front, length, panel, planPoint, scaled, wall,
  type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Hetai Rose Garden, long northern slab facing the other two blocks.
// OSM way 612410364 in 1222957368. The estate description at
// house.leju.com/sh/41263/xinxi/ gives 18 floors. Retain the local map's
// 64 m envelope, including the recessed top storey and lift overruns.
// www.fang.com/xiaoqu/sh-1210000669/ (2011 photos 1301295475999 and
// 1301295463516): rounded end loggias, bands, paired oriels and AC stacks.
// Core spacing, Tangshan Road entrances and roof dimensions are estimates.
const way = 612410364;
const step = 3.17, main = 3.81, terrace = main + 16 * step;
const level = (i: number) => i ? main + (i-1)*step : .18;
const sides = [-1, 1];

export const bankB01: ShanghaiSite = {
  key: 'bankB01',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Hetai Rose Garden north slab', [-344, -119], lots, material);
    const [nw, sw, se, ne] = outline(way);
    const facade = front(se, sw);
    const span = length(sw, se);
    // The balcony fronts lie close to the surveyed outline. Recess the
    // structure itself and preserve the slight taper of both end walls.
    const left = planPoint(facade, -span/2, -1.14);
    const right = planPoint(facade, span/2, -1.14);
    const south = front(right, left), north = front(nw, ne);
    const plan = counterclockwise([nw, left, right, ne]);
    const pitch = span/6, back = length(nw, ne)/6;

    const shell = finish('ivory tile', 0xddd5c7, .047, .72, .044);
    const clay = finish('rose tile plinth', 0xa48069, .031, .77, .036);
    const trim = finish('porcelain copings', 0xf2ebe1, .12, .54, .071);
    const metal = finish('anthracite iron', 0x343a3a, .41, .37, .026);
    const zinc = finish('zinc housings', 0x9d9a8e, .329, .48, .04);
    const roof = finish('roof screed', 0x79766d, .04, .81, .03);
    const warm = finish('canopy lamps', 0xffd49a, .07, .33, 1.36);
    const doors = new Members(g, curtain(finish('sliding windows', 0x637b88, .36, .237), 'apartment'));
    const guard = new Members(g, architecturalGlass(finish('balcony glass', 0x71929b, .33, .187)));
    const white = new Members(g, trim), bars = new Members(g, metal);
    const deck = (base: Plan, y: number, h: number, size: number) =>
      g.extrude({ points: scaled(base, size) }, y, h, trim);
    g.extrude({ points: scaled(plan, 1.001) }, -.13, level(3)+.16, clay);
    g.extrude({ points: plan }, level(3)-.05, terrace-level(3)+.038, shell);
    for (const i of [3, 14]) deck(plan, level(i)-.137, .188, 1.008);
    deck(plan, terrace-.103, .242, 1.012);

    // A run of panes has independent floor and suite UV coordinates, so
    // reflections and lit rooms do not repeat at each lift core after dusk.
    function strip(m: Members, f: Face, a: Point, b: Point, lo: number, hi: number,
      start = 0, end = 1, floor = 0) {
      m.quad(f(b[0],lo,b[1]), f(b[0],hi,b[1]), f(a[0],hi,a[1]), f(a[0],lo,a[1]),
        end, floor, start, floor+1);
    }
    function window(f: Face, x: number, w: number, bottom: number, top: number,
      depth: number, u: number, i: number, panes: number) {
      const a = x-w/2, b = x+w/2;
      strip(doors, f, [a,depth], [b,depth], bottom, top, u, u+panes, i);
      white.quad(f(a,bottom,-.018), f(b,bottom,-.018),
        f(b,bottom,depth+.05), f(a,bottom,depth+.05));
      if (depth < .1) return;
      strip(doors, f, [a+.127,-.021], [a,depth], bottom, top, u-1, u, i);
      strip(doors, f, [b,depth], [b-.127,-.021], bottom, top, u+panes, u+panes+1, i);
      white.quad(f(a,top,-.013), f(a,top,depth+.037), f(b,top,depth+.037), f(b,top,-.013));
      strip(white, f, [a-.021,depth+.041], [b+.021,depth+.041], bottom-.113, bottom+.016);
      strip(white, f, [a-.018,depth+.032], [b+.018,depth+.032], top-.012, top+.079);
    }

    // The terminal balconies have a quarter-turn. Intermediate bays bow
    // gently between the projecting white window stacks instead.
    function balcony(bay: number) {
      const a = -span/2 + bay*pitch + (bay === 0 ? .044 : 3.03);
      const b = -span/2 + (bay+1)*pitch - (bay === 5 ? .044 : 3.03);
      const w = b-a;
      const arc: Plan = [[a,1.048],[a+w*.333,1.493],[b-w*.333,1.493],[b,1.048]];
      if (!bay) arc.splice(0, 1, [a,.143],[a+.237,.861],[a+.871,1.311]);
      if (bay === 5) arc.splice(3, 1, [b-.871,1.311],[b-.237,.861],[b,.143]);
      const slab = [[a,-.082] as Point, ...arc, [b,-.082] as Point].map(([x,z]) => planPoint(south,x,z));
      const rail = arc.map(([x,z]): Point => [x+.127*(.5-(x-a)/w),z-.079]);
      const sweep: Plan = [[a+.068,-.041], ...rail, [b-.068,-.041]];
      const lip = sweep.map(([x,z]): Point => [x+.04*((x-a)/w-.5), z+.026]);
      const u = bay*16;
      for (let i = 0; i < 17; i++) {
        const y = level(i), top = level(i+1);
        const enclosed = (i*13 + bay*7 + i*bay)%17 < 9;
        g.extrude({points:slab}, y-.119, .246, trim);
        if (!enclosed)
          strip(doors, south, [a+.186,.035], [b-.186,.035], y+.082, top-.018, u, u+8, i);
        for (let j = 1; j < sweep.length; j++) {
          const p = sweep[j-1], q = sweep[j];
          strip(enclosed ? doors : guard, south, p, q, y+.094, enclosed ? top-.021 : y+1.14,
            u+2*j, u+2*j+2, i);
          strip(bars, south, lip[j-1], lip[j], y+1.077, y+1.177);
        }
        // Vertical rail stiles meet both the top rail and the slab.
        for (const [x,d] of lip.slice(1,-1))
          strip(bars, south, [x-.029,d-.017], [x+.029,d+.017], y+.07, y+1.139);
      }
      g.extrude({points:slab}, terrace-.149, .267, trim);
      // The top storey sits behind a walkable outdoor strip.
      for (let j = 1; j < sweep.length; j++)
        strip(guard, south, sweep[j-1], sweep[j], terrace+.076, terrace+1.133);
      for (let j = 1; j < lip.length; j++)
        strip(bars, south, lip[j-1], lip[j], terrace+1.072, terrace+1.164);
      for (const [x,d] of lip.slice(1,-1))
        strip(bars, south, [x-.03,d-.015], [x+.03,d+.015], terrace+.041, terrace+1.112);
    }

    for (let bay = 0; bay < 6; bay++) balcony(bay);

    // Side-by-side oriels flank the shared wall between adjacent homes.
    // The condensers occupy the deep reveals, outside the sliding panes.
    for (let bay = 1; bay < 6; bay++) {
      const axis = (bay-3)*pitch;
      panel(g, south, [1.038, terrace-.02, .252], [axis, terrace/2, .082], shell);
      for (const side of sides) {
        const x = axis + side*1.354;
        for (let i = 0; i < 17; i++) {
          const y = level(i);
          window(south, x, 1.647, y+.69, level(i+1)-.456, .523, bay*16-3+side*2, i, 2);
          if (i === 0 || (i*7 + bay + side*3)%5 === 0) continue;
          const unit = axis + side*2.602;
          panel(g, south, [.77,.57,.419], [unit,y+.736,.196], zinc);
          // Slightly convex grille with its perimeter set into the casing.
          const rim = (angle: number) => south(unit+.232*Math.cos(angle), y+.736+.232*Math.sin(angle), .403);
          for (let j = 0; j < 8; j++)
            bars.triangle(rim(j*Math.PI/4), rim((j+1)*Math.PI/4), south(unit,y+.736,.436));
        }
      }
      panel(g, south, [6.062,.226,.976], [axis,terrace+.252,.231], trim);
    }

    // Narrow bathroom slots and grouped casements on the two end walls.
    for (const f of [front(left,nw), front(ne,right)]) {
      for (let i = 0; i < 17; i++) {
        const y = level(i);
        for (const [x,w] of [[-2.94,.643],[-.424,1.33],[1.896,.822]])
          window(f, x, w, y+.86, y+2.416, .057, 177+Math.round(4*x), i, w>1 ? 2 : 1);
      }
      for (const x of [-6.77, 6.74])
        panel(g, f, [.101, terrace-.04, .117], [x,terrace/2,.043], zinc);
    }

    function porch(x: number) {
      // Thin glazed hood on corbelled jambs. Clear approach between them.
      panel(g,north,[4.41,.134,1.788],[x,3.23,1.156],metal);
      panel(g,north,[4.162,.083,1.647],[x,3.159,1.132],trim);
      panel(g,north,[2.983,3.018,.132],[x,1.664,.643],metal);
      panel(g,north,[3.983,.26,1.719],[x,.051,.836],roof);
      for (const y of [.276,2.662,3.12])
        panel(g,north,[2.932,.123,.081],[x,y,.708],zinc);
      for (const s of sides) {
        const jamb = x+s*1.663;
        panel(g,north,[.313,3.251,.743],[jamb,1.581,.75],clay);
        panel(g,north,[.427,.477,.81],[jamb,.386,.765],zinc);
        panel(g,north,[.351,.118,.813],[jamb,2.958,.767],trim);
        panel(g,north,[.296,.053,.285],[x+s*.871,3.106,1.549],warm);
        panel(g,north,[.062,.663,.109],[x+s*.088,1.358,.753],zinc);
        const d = x+.74*s;
        strip(doors,north,[d-.663,.715],[d+.663,.715],.264,2.631,37,39,0);
      }
      strip(doors,north,[x-1.41,.714],[x+1.41,.714],2.716,3.124,41,45,0);
    }

    // Five cores on the long street side. Recess the duplex penthouses
    // to leave the continuous roof walk that shows above the bow fronts.
    for (let bay = 0; bay < 6; bay++) {
      const x = (bay-2.5)*back;
      for (let i = 0; i < 17; i++) {
        for (const s of sides)
          window(north,x+2.98*s,3.36,level(i)+.972,level(i+1)-.49,.064,220+bay*12+s*3,i,3);
      }
      if (!bay) continue;
      const shaft = x-back/2;
      panel(g,north,[4.302,terrace+.22,1.232],[shaft,terrace/2,-.002],shell);
      for (const s of sides)
        panel(g,north,[.17,terrace-.198,.277],[shaft+s*1.297,terrace/2,.611],trim);
      for (let i = 1; i < 17; i++) {
        const y = level(i);
        strip(doors,north,[shaft-.831,.628],[shaft+.831,.628],y+.483,y+2.89,341+bay*4,343+bay*4,i);
        panel(g,north,[1.926,.114,.229],[shaft,y+.468,.673],trim);
      }
      porch(shaft);
    }
    const top = scaled(plan, .911);
    g.extrude({points:top}, terrace+.06, 3.163, shell);
    const [topNE,topSE,topSW,topNW] = top;
    for (const f of [front(topSE,topSW),front(topNW,topNE)]) {
      for (let i = -5; i <= 5; i++) {
        const x = i*6.93;
        window(f,x,4.59,terrace+.367,terrace+2.815,.072,388+i*5,17,4);
      }
    }
    deck(top, terrace+3.131, .182, 1.011);
    const coping = scaled(top,.991);
    wall(g, coping, terrace+3.281, terrace+3.847, trim);
    for (let i = -2; i <= 2; i++) {
      const x = i*pitch;
      panel(g,south,[4.91,3.883,5.177],[x,terrace+5.132,-10.18],shell);
      panel(g,south,[5.288,.215,5.56],[x,terrace+7.103,-10.18],trim);
      for (const s of sides)
        panel(g,south,[1.576,1.206,.137],[x+s*1.076,terrace+5.496,-7.564],metal);
      panel(g,south,[2.65,1.459,1.842],[x-.56,terrace+7.929,-10.06],zinc);
      panel(g,south,[2.817,.155,1.993],[x-.56,terrace+8.72,-10.06],roof);
      panel(g,south,[.137,2.32,.14],[x+1.589,terrace+8.31,-10.461],zinc);
    }
    for (const batch of [doors, guard, white, bars]) batch.flush();
    return group();
  },
};
