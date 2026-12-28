import type { Material } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, front, length, offsetPoint, panel, planPoint,
  type Face, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Xinhongyuan middle tower, OSM way 611987579 (18 floors, 56 m).
// The 1:500 drawing shows the north court, the two opposing slots and
// the off-centre south stem. Scale from the unbroken north wall datum.
// https://www.shhk.gov.cn/shhk/dc2512e0-3bbe-45f8-a221-20aac6356c0f/8461e5bc-8718-4dba-913d-a03fa0206c4c/虹口区北外滩街道77街坊租赁住房项目方案公示公告附图.pdf
// https://sh.jiwu.com/loupan/155749.html site photographs 1463033/34,
// 1463036, 1463039 and 1463043. Balcony depths, tilted crown, west lettering,
// entrance and distribution of occupied flats are estimated from the views.
const way = 611987579;
const hands = [-1, 1];
const storeys = 18;
const rise = 2.915;
const floorAt = (n: number) => .22 + rise*n;
const roof = floorAt(storeys);

function footprint(half: number): Plan {
  return [
    [-half,0],[-3.83,0],[-3.83,4.95],[1.15,4.95],[1.15,0],[half,0],
    [half,5.34],[14.12,5.34],[14.12,7.81],[5.97,7.81],[5.97,9.97],
    [12.02,9.97],[12.02,17.53],[9.63,17.53],[9.63,19.27],[4.66,19.27],
    [4.66,26.8],[.66,26.8],[.66,25.66],[-3.5,25.66],[-3.5,26.8],
    [-7.47,26.8],[-7.47,19.73],[-12.15,19.73],[-12.15,17.53],[-14.81,17.53],
    [-14.81,9.97],[-10.77,9.97],[-10.77,7.81],[-14.18,7.81],[-14.18,5.34],[-half,5.34],
  ];
}

// Hand-drawn centre lines of the three separate bronze characters on the
// west end, on a ten-unit writing square. Stroke ends turn back to the tile.
const signature: Plan[][] = [
  [ // 馨
    [[.85,1.12],[4.89,.81]], [[2.92,.24],[2.86,2.02]], [[1.26,2.11],[4.36,1.89]],
    [[1.43,2.47],[1.3,3.51],[.48,4.54]], [[1.53,2.54],[4.35,2.32],[4.12,3.32],[1.42,3.52]],
    [[2.82,2.51],[2.78,3.41]], [[5.08,2.22],[5.66,1.57],[5.79,.61],[7.75,.4],[7.62,1.48],[8.25,1.75],[9.21,1.61]],
    [[5.26,2.54],[8.42,2.22],[7.44,3.32],[5.07,4.52]],
    [[5.85,2.66],[7.68,3.71],[9.66,4.02]], [[6.63,4.21],[4.37,4.75],[2.23,5.04]],
    [[.65,5.91],[5.52,5.46],[9.11,5.38]], [[4.79,4.67],[4.82,7.22]],
    [[4.26,5.57],[2.7,6.85],[.28,7.94]], [[5.37,5.57],[7.49,6.63],[9.63,7.05]],
    [[3.07,7.32],[3.15,9.86]], [[3.15,7.42],[6.86,7.1],[6.64,9.67]],
    [[3.16,8.51],[6.51,8.23]], [[3.18,9.66],[6.64,9.41]],
  ],
  [ // 虹
    [[1.03,3.25],[1.28,6.17]], [[1.09,3.63],[4.19,2.87],[4.02,5.51],[1.29,6.02]],
    [[2.66,.86],[2.62,8.01]], [[.55,8.68],[4.08,7.26]], [[3.67,6.33],[4.64,8.29]],
    [[5.25,3.33],[8.84,2.51]], [[7.04,2.94],[6.81,7.88]],
    [[4.23,8.76],[7.62,8.02],[9.56,8.04]],
  ],
  [ // 苑
    [[.48,2.84],[4.62,1.98],[9.31,1.61]], [[2.84,.55],[3.45,3.54]],
    [[7.11,.31],[6.03,3.12]], [[3.51,3.56],[2.49,5.08],[.75,6.4]],
    [[2.6,4.91],[4.56,4.36],[3.73,6.42],[2.2,8.3],[.62,9.31]],
    [[1.93,5.93],[3.12,6.84]], [[5.39,4.38],[8.32,3.81],[8.07,6.05],[7.5,6.62],[6.44,6.02]],
    [[5.34,3.86],[5.15,7.61],[5.53,8.9],[7.29,9.15],[9.46,8.85],[9.17,7.21]],
  ],
];

function westName(f: Face, gold: Members) {
  signature.forEach((letter, row) => letter.forEach((path, stroke) => {
    const pen = (i: number, side: number, depth: number) => {
      const end = i === 0 || i === path.length-1;
      const r = row ? .316 : .204;
      const [x,y] = offsetPoint(path,i,r*side*(end ? .82 : 1.08));
      return f((x-5)*.367, 38.1-row*5.13+(5-y)*.374, depth);
    };
    const lift = .145+.0028*stroke;
    for (let j=1; j<path.length; j++) {
      const a = pen(j-1,-1,lift), b = pen(j-1,1,lift);
      const c = pen(j,1,lift), d = pen(j,-1,lift);
      const p = pen(j-1,-1,-.026), q = pen(j-1,1,-.026);
      const r = pen(j,1,-.026), s = pen(j,-1,-.026);
      gold.quad(a,b,c,d);
      gold.quad(a,d,s,p);
      gold.quad(c,b,q,r);
      if (j===1) gold.quad(b,a,p,q);
      if (j===path.length-1) gold.quad(d,c,r,s);
    }
  }));
}

export const bankL01: ShanghaiSite = {
  key: 'bankL01',
  ways: [way],
  build(lots, material) {
    const lot = lots.get('way/'+way)!;
    const anchor = between(lot.points[0],lot.points[1],.5);
    const { g, outline, finish, group } = block('Xinhongyuan middle tower', anchor, lots, material);
    const p = outline(way), datum = front(p[1],p[0]), half = length(p[0],p[1])/2;
    const plan = footprint(half);
    const side = (s: number, x: number, z: number): Face =>
      (u,y,d=0) => datum(x+s*d, y, z-s*u);
    const south = (x: number, z: number): Face => (u,y,d=0) => datum(x+u,y,z+d);
    const north = (x: number, z: number): Face => (u,y,d=0) => datum(x-u,y,z-d);
    const tile = heritageFinish(finish('honey porcelain',0xd5bfb2,.028,.729,.037),'slate');
    const stone = heritageFinish(finish('granite and roof paving',0x807368,.064,.677,.024),'granite');
    const ivory = finish('ceramic bands',0xe4ded2,.067,.58,.049);
    const zinc = finish('zinc rainwater goods',0x9a9e9c,.437,.371,.037);
    const frames = new Members(g, finish('dark aluminium',0x283939,.413,.346,.014));
    const shade = new Members(g, heritageFinish(finish('deep green glazing',0x406865,.207,.259,.019),'window'));
    const cool = new Members(g, heritageFinish(finish('sheer curtains',0x739796,.194,.335,.067),'window'));
    const occupied = new Members(g, heritageFinish(finish('warm windows',0x8d826a,.153,.346,.78),'window'));
    const clear = new Members(g, architecturalGlass(finish('sea green rail glass',0x659798,.22,.229)));
    const gold = new Members(g, finish('gold west letters',0xe7b455,.59,.31,.585));
    const ledge = new Members(g, ivory), seams = new Members(g,zinc);
    const box = (m: Material, f: Face, x: number, y: number, z: number,
      w: number, h: number, d: number) => panel(g,f,[w,h,d],[x,y,z],m);
    function slab(path: Plan, y: number, h: number, m: Material) {
      g.extrude({points:path.map(([x,z]) => planPoint(datum,x,z))}, y, h, m);
    }
    const offset = (d: number) => plan.map((v,i) =>
      offsetPoint([plan[(i+plan.length-1)%plan.length],v,plan[(i+1)%plan.length]],1,-d));
    slab(offset(.069),-.38,3.412,stone);
    slab(plan,2.973,roof-2.959,tile);
    slab(offset(.157),2.962,.156,ivory);
    slab(offset(.189),roof-.127,.249,ivory);
    slab(offset(-.134),roof+.101,.104,stone);

    function screen(m: Members, f: Face, left: number, right: number, lo: number, hi: number, d: number) {
      m.quad(f(right,lo,d),f(right,hi,d),f(left,hi,d),f(left,lo,d));
    }
    // Reveal strips join each pane back to masonry. The room state is shared
    // across a corner, but secondary panes can have a curtain pulled across.
    function window(f: Face, x: number, y: number, w: number, h: number, panes: number,
      room: number, depth = .098) {
      const lo = y-h/2, hi = y+h/2, l = x-w/2, r = x+w/2;
      const frame = (s: number, d: number) =>
        [f(l-s,lo-s,d), f(r+s,lo-s,d), f(r+s,hi+s,d), f(l-s,hi+s,d)];
      const back = frame(.049,-.015), rim = frame(0,depth);
      for (let i=0;i<4;i++) {
        const j = (i+1)%4;
        frames.quad(back[i],back[j],rim[j],rim[i]);
      }
      const lit = (13*room*room+83*room+23)%277 < 76;
      for (let j=0; j<panes; j++) {
        const a = l+j*w/panes, b = l+(j+1)*w/panes;
        const m = lit ? occupied : (room*17+j)%8 < 3 ? cool : shade;
        screen(m,f,a+(j ? .039 : 0),b,lo,hi,depth);
        if (j) screen(frames,f,a,a+.039,lo,hi,depth);
      }
    }

    function unit(f: Face, x: number, y: number) {
      box(ivory,f,x,y,.159,.794,.551,.384);
      const hub = f(x-.079,y,.384);
      const vent = (j: number) => f(x-.079+.213*Math.cos(j*Math.PI/4),y+.213*Math.sin(j*Math.PI/4),.348);
      for(let j=0;j<8;j++) frames.triangle(hub,vent(j),vent(j+1));
    }
    function stripe(f: Face, x: number, w: number, y: number) {
      seams.quad(f(x-w/2,y-.059,-.031), f(x+w/2,y-.059,-.031),
        f(x+w/2,y+.078,.043), f(x-w/2,y+.078,.043));
    }
    function oriel(f: Face, y: number, code: number) {
      const lo = y-.998, hi = y+.951;
      const frontPane = (13*code*code+83*code+23)%277 < 76 ? occupied : cool;
      const bottom = y-.938, top = y+.938;
      for (const hand of hands) {
        const a = hand > 0 ? .928 : -.962, b = hand > 0 ? .962 : -.928;
        const u = hand > 0 ? .615 : -.01, v = hand > 0 ? -.01 : .615;
        frontPane.quad(f(b,bottom,v),f(b,top,v),f(a,top,u),f(a,bottom,u));
        screen(frontPane,f,hand*.464-.464,hand*.464+.464,bottom,top,.615);
        screen(frames,f,hand*.92-.029,hand*.92+.029,lo,hi,.627);
      }
      screen(frames,f,-.032,.032,lo,hi,.628);
      screen(ledge,f,-1.021,1.021,lo-.076,lo+.081,.634);
      ledge.quad(f(-1.03,lo,-.041),f(1.03,lo,-.041),f(1.03,lo,.65),f(-1.03,lo,.65));
      ledge.quad(f(-1.03,hi,-.041),f(-1.03,hi,.65),f(1.03,hi,.65),f(1.03,hi,-.041));
    }

    // Six separate south-facing window lines fold around the stair-stepped
    // plan. The centre stack has its own rail in front of a recessed slider.
    const middle = south(-1.42,25.66);
    for (let i=0; i<storeys; i++) {
      const y = floorAt(i), key = 100+47*i;
      box(ivory,middle,0,y+.042,.512,4.26,.206,1.127);
      window(middle,0,y+1.475,3.928,2.504,4,key,.137);
      screen(clear,middle,-2.106,2.106,y+.096,y+1.186,1.004);
      screen(frames,middle,-2.11,2.11,y+1.119,y+1.207,1.033);
      for (const x of [-1.883,0,1.883]) box(zinc,middle,x,y+.65,1.015,.039,1.115,.065);
    }

    function loggia(s: number, shoulder: number) {
      // Exposed returns of the two north corner balconies. The outer
      // chamfer changes the silhouette of the roof terrace as well.
      const edge: Plan = [[14.025,7.686],[16.982,7.686],[half-.121,6.893],[half-.121,5.19]];
      const shape: Plan = [[14.03,5.241], ...edge];
      const deck = shape.map(([u,v]): Point => [s*u,v]);
      const path = edge.map(([u,v]): Point => [s*(u-.059),v-.049]);
      if (s<0) path.reverse();
      const guard = (m: Members, a: Point, b: Point, y: number, h: number) =>
        m.quad(datum(b[0],y,b[1]),datum(b[0],y+h,b[1]),datum(a[0],y+h,a[1]),datum(a[0],y,a[1]));
      for (let i=0; i<=storeys; i++) {
        const y = floorAt(i);
        slab(deck,y-.107,.222,ivory);
        const enclosed = (i*13+s+3)%11 < 4 && i<storeys;
        for(let j=1; j<path.length; j++) {
          const a = path[j-1], b = path[j];
          const pane = (i*7+s+2)%5 === 0 ? occupied : cool;
          guard(enclosed ? pane : clear, a, b, y+.073, enclosed ? rise-.102 : 1.116);
          const cap = ([x,z]: Point): Point => [x+s*.026,z+.023];
          guard(frames, cap(a), cap(b), y+1.144, .073);
        }
        for (const [x,z] of path.slice(1,-1))
          box(ivory,datum,x+s*.02,y+.618,z+.015,.112,1.217,.107);
        if (i < storeys) {
          window(south(s*(shoulder+half)/2,5.34),0,y+1.411,2.744,2.433,3,64+31*i+s);
        }
      }
    }

    for (const s of hands) {
      const east = s>0;
      const wing = east ? 12.02 : -14.81, inner = east ? 4.66 : -7.47;
      const bay = east ? 9.63 : -12.15, depth = east ? 19.27 : 19.73;
      const shoulder = east ? 14.12 : 14.18;
      const tip = side(s,s*half,2.67);
      const outer = side(s,wing,13.75), returnWall = side(s,inner,23.24);
      const centreWindow = south(inner-s*1.96,26.8), returnWindow = south((inner+bay)/2,depth);
      const kitchen = south((bay+wing)/2,17.53);
      const pipe = side(s,wing,14.06);
      const narrow = side(s,inner,21.023);
      const bayFace = side(s,wing,11.436);
      const inset = south(east ? 10.16 : -12.495,7.81);
      const stair = north(east ? 7.37 : -7.68,0);
      const northEnd = north(s*15.67,0);
      const back = north(east ? 3.343 : -5.39,0);
      const transom = side(s,s*shoulder,6.593);
      loggia(s,shoulder);

      for (let i=0; i<storeys; i++) {
        const y = floorAt(i), seed = 400+57*i+s*17;
        window(centreWindow,0,y+1.667,3.721,1.477,4,seed,.142);
        window(returnWindow,0,y+1.687,4.248,1.551,4,seed+1,.153);
        window(kitchen,0,y+1.643,1.785,1.519,2,seed+2);
        window(returnWall,-s*1.696,y+1.669,3.215,1.471,3,seed,.129);
        if (i || east) window(narrow,0,y+1.661,1.687,1.526,2,seed+3);
        oriel(bayFace,y+1.514,seed+4);
        window(outer,-s*2.299,y+1.663,1.571,1.477,2,seed+5);
        window(inset,0,y+1.654,east?2.658:1.745,1.566,2,seed+6);
        window(transom,0,y+1.671,1.548,1.73,2,seed+7);
        window(northEnd,0,y+1.657,3.649,1.536,3,seed+8);
        window(stair,0,y+1.682,1.366,1.604,2,seed+9);
        window(back,0,y+1.691,1.952,1.467,2,seed+10);
        if (i>0) {
          if ((seed+4)%7!==0) unit(pipe,-s*.94,y+.659);
          if ((seed+9)%6!==0) unit(narrow,s*.665,y+.556);
          if ((seed+22)%5!==0) unit(inset,-s*.601,y+.537);
          if ((seed+8)%4!==0) unit(northEnd,s*1.023,y+.559);
        }
        if (i>0 && i%3===0) {
          stripe(outer,0,7.554,y);
          stripe(tip,0,5.332,y+.012);
          stripe(returnWall,0,6.992,y);
        }
      }
      box(ivory,pipe,0,roof/2,.055,.118,roof-.618,.167);
      box(zinc,northEnd,-s*2.326,roof/2,.045,.095,roof-.354,.148);
      box(ivory,narrow,-s*1.101,roof/2,.054,.117,roof-.34,.164);
      // The two upper projecting brows wrap the large blank end panels.
      for (const i of [16,17]) box(ivory,tip,0,floorAt(i)+.163,.133,5.371,.221,.477);
      box(ivory,tip,0,roof+.012,.147,5.443,.378,.56);
    }
    westName(side(-1,-half,2.67), gold);

    const well = north(-1.34,4.95);
    for (let i=0; i<storeys; i++) {
      const y = floorAt(i);
      window(well,0,y+1.47,3.146,2.016,3,908+i*11);
      for (const s of hands)
        window(north(s*11.41,0),0,y+1.604,2.512,1.566,2,657+i*17+s);
    }

    // A short stone canopy at the west entrance, facing into the garden.
    const door = side(-1,-7.47,21.724);
    box(stone,door,0,.044,.963,4.344,.296,2.231);
    box(ivory,door,0,3.106,.911,4.129,.254,2.09);
    box(frames.material,door,0,1.569,.128,3.127,2.846,.172);
    for (const s of hands) {
      box(stone,door,s*1.689,1.588,.321,.341,3.054,.551);
      window(door,s*.747,1.386,1.273,2.177,1,0,.264);
      box(zinc,door,s*.155,1.332,.329,.061,.718,.185);
      box(occupied.material,door,s*1.049,2.964,1.331,.485,.066,.24);
    }
    window(door,0,2.731,2.884,.292,4,23,.271);
    box(zinc,door,-1.976,1.982,.116,.089,3.841,.129);

    // Low lift housings support paired sloping fins. There is daylight
    // between the bars of the larger screen above the projecting south bay.
    const crown = south(-1.395,23.401);
    for (const s of hands) {
      const house = south(-1.386+s*5.441,12.98);
      box(tile,house,0,roof+1.292,0,6.503,2.449,5.548);
      box(ivory,house,0,roof+2.533,0,6.85,.202,5.895);
      box(stone,house,0,roof+2.657,0,6.242,.11,5.322);
      box(frames.material,house,-s*.924,roof+1.527,2.796,2.68,1.013,.151);
      for (let j=0; j<5; j++)
        box(zinc,house,-s*.924,roof+1.126+j*.193,2.89,2.483,.066,.143);
      const canopy = side(s,s*half,2.67);
      box(tile,canopy,.216*s,roof+1.575,-.211,4.414,3.018,.286);
      box(ivory,canopy,-s*.843,55.788,-1.843,7.644,.367,4.497);
      box(stone,canopy,-s*.843,55.98,-1.843,7.119,.04,4.156);
      for(const u of [-4.196,2.259]) {
        box(tile,canopy,s*u,roof+1.55,-3.755,.33,3.054,.39);
      }
      for (const z of [6.217, 7.412]) {
        // Two open steel wings silhouetted against the sky.
        g.beam(datum(s*14.8,54.996,z),datum(s*6.274,55.83,z),.314,ivory,.16);
        box(zinc,datum,s*6.313,54.286,z,.152,3.217,.172);
        box(tile,datum,s*14.689,53.868,z,.443,2.29,.308);
      }
      for (let i=0;i<8;i++)
        box(zinc,datum,s*(7.026+i*.973),55.75-i*.095,6.814,.127,.091,1.243);
      box(tile,crown,s*4.583,54.189,0,.381,3.153,5.571);
      box(ivory,crown,s*4.584,55.806,0,.661,.376,6.579);
      box(ivory,crown,0,55.763,s*3.01,9.147,.361,.304);
    }
    for (let j=-4; j<=4; j++)
      box(ivory,crown,j*.94,55.728,0,.157,.28,5.86);

    for(const batch of [frames,shade,cool,occupied,clear,gold,ledge,seams]) batch.flush();
    return group();
  },
};
