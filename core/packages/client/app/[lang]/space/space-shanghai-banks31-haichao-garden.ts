import { between, counterclockwise, front, length, type Plan, type Point } from './space-shanghai-block';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { clears } from './space-shanghai-banks31-planting';
import { eastSlabs, haichaoOutline } from './space-shanghai-banks31-haichao-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, post } from './space-shanghai-raffles-one-kit';

// The inside curve of the western approach to Nanpu Bridge. Keep the
// mapped Lujiabang and Zhongshan carriageways above the paving, including
// the narrow lane against the first slab (900603894).
const estate: Plan = [
  [-344,4482],[-318,4491],[-294,4508],[-273,4537],[-262,4559],[-253,4584],
  [-246,4594],[-238,4598],[-229,4608],[-219,4630],[-217,4665],[-301,4736],
  [-360,4795],[-372,4806],[-390,4816],[-450,4849],[-505,4794],[-484,4747],
  [-466,4714],[-442,4695],[-439,4673],[-449,4661],[-436,4640],[-401,4584],
];
const towerStrip = 1515071109;
const paths: [number, Plan][] = [
  [5.2,[[-411,4639],[-388,4646],[-366,4646],[-348,4649],[-326,4654],[-317,4662],[-307,4668]]],
  [4,[[-364,4646],[-377,4658],[-383,4672]]],
  [4,[[-346,4650],[-340,4635],[-321,4614]]],
  [3.7,[[-327,4529],[-314,4513],[-301,4520],[-290,4534],[-279,4553]]],
  [3.1,[[-285,4542],[-279,4567],[-275,4589],[-265,4616],[-262,4636],[-271,4652],[-305,4669]]],
  [3.16,[[-321,4659],[-339,4679],[-329,4704],[-346,4724]]],
  [3.7,[[-412,4640],[-425,4651],[-430,4669],[-423,4686],[-411,4698],[-389,4714],[-365,4737]]],
  [4.26,[[-438,4725],[-428,4710],[-411,4697]]],
  [2.56,[[-392,4768],[-410,4781],[-432,4784],[-466,4784],[-474,4797]]],
];
const canopy: [Point, Point, number, number][] = [
  // Continuous plane tree walk inside the road curve.
  [[-335,4501],[-305,4513],5,9.17], [[-300,4516],[-279,4546],5,10.39],
  [[-279,4546],[-265,4588],7,9.8], [[-264,4591],[-237,4620],7,8.83],
  [[-237,4620],[-230,4660],5,8.37], [[-231,4663],[-305,4724],12,9.68],
  [[-306,4725],[-361,4781],11,9.78], [[-361,4782],[-408,4813],9,8.61],
  [[-412,4814],[-448,4834],6,8.74],
  // Lower planting around the steps, with breaks for the entrances.
  [[-474,4807],[-452,4828],5,7.26], [[-447,4822],[-384,4785],11,7.46],
  [[-384,4785],[-338,4737],8,8.31], [[-475,4791],[-443,4765],6,7.58],
  [[-442,4764],[-429,4781],4,6.73], [[-404,4721],[-388,4748],6,7.29],
  [[-366,4724],[-339,4703],5,6.27], [[-371,4697],[-395,4712],5,7.15],
  [[-337,4703],[-334,4667],7,6.26], [[-326,4682],[-310,4657],5,8.11],
  [[-359,4653],[-341,4671],4,6.8], [[-352,4627],[-383,4630],5,6.77],
  [[-321,4638],[-305,4648],4,6.48], [[-297,4656],[-265,4641],5,7.14],
  [[-289,4590],[-284,4603],3,7.39], [[-319,4572],[-298,4555],5,7.45],
  [[-282,4583],[-318,4571],6,7.45], [[-322,4576],[-302,4594],5,7.28],
  [[-319,4543],[-298,4529],4,6.14], [[-359,4522],[-342,4496],5,6.74],
  [[-381,4550],[-358,4528],4,5.42], [[-361,4547],[-366,4571],4,5.61],
];

function avenue(k: Landscape, walls: Plan[]) {
  const walks: [number, Plan][] = paths.map(([w, line]) => [w, line.map(k.project)]);
  for (const [i, [width, line]] of walks.entries()) {
    k.strip(k.granite, line, width + .44, -.091 + .003 * i);
    k.strip(k.paving, line, width, -.042 + .003 * i);
  }
  // Test the actual setbacks of every court. Keep the whole path open
  // below 2.5 metres even under an overhanging canopy.
  function open(point: Point, r: number, trunk: number) {
    if (!walls.every(w => clears(point, w, r))) return false;
    for (const [width, path] of walks) {
      for (let j = 1; j < path.length; j++)
        if (!clears(point, [path[j-1], path[j]], width/2 + trunk)) return false;
    }
    return true;
  }
  for (const [u,v,count,h] of canopy) {
    const a = k.project(u), b = k.project(v);
    for (let i = 0; i < count; i++) {
      const p = between(a,b,(i+.5)/count);
      const t = .85 * Math.sin(3.74*i + p[1] * .32);
      p[0] += t;
      p[1] += .81 * Math.cos(p[0] + i);
      if (open(p, h*.492 + 1.13, 1.1)) k.tree(p, h+.38*t, -.157);
      if (i % 3 === 0 || !open(p, 2.3, 2.28) || !k.clear(p, 2.3)) continue;
      k.crown(k.hedge, p[0], .296, p[1], 1.94+.24*t, .569+.09*t);
    }
  }
}

// Mark entrances with small stone forecourts. On the narrow northern
// strip the paving ends before the kerb, so no plinth spans a car lane.
function apron(k: Landscape, wall: Plan, entry: number) {
  const a = wall[entry], b = wall[(entry + 1) % wall.length], f = front(a,b);
  const reach = Math.min(length(a,b)/2-1.07,16.1);
  const p = (x:number, z:number): Point => {
    const [u,,v] = f(x,0,z);
    return [u,v];
  };
  k.pad(k.granite,[p(reach,-.036),p(-reach,-.036),p(-reach,3.6),p(-4.9,3.6),
    p(-4.9,5.43),p(4.9,5.43),p(4.9,3.6),p(reach,3.6)],-.012);
  for(const d of [-1,1]) {
    const x=d*3.92;
    box(k.paving,x,.007,2.776,.32,.033,5.225,f);
    for(const z of [1.47,4.336]) {
      const [u,v]=p(x,z);
      post(k.steel,u,.32,v,.129,.779,8);
      post(k.light,u,.72,v,.133,.095,8);
      post(k.steel,u,.783,v,.14,.043,8);
    }
    if(reach < 9.6) continue;
    const w = reach-6.14;
    const u = d*(6.15 + w/2);
    box(k.granite,u,.218,2.39,w,.494,1.629,f);
    box(k.paving,u,.485,2.39,w+.062,.111,1.7,f);
    for(let j=0;j<Math.floor(w/1.36);j++) {
      const [x,z]=p(u + (j+.5-Math.floor(w/1.36)/2)*1.36,2.39);
      k.crown(k.hedge,x,.788,z,.848,.624);
    }
    k.bench(p(7.725*d,4.228),p(5.657*d,4.228));
  }
}
export const haichaoLandscape: ShanghaiSite = {
  key:'dongjiaduHaichaoGarden', ways:[], requires:[...eastSlabs.map(h=>h.way),towerStrip],
  build(lots, material, _font, roads) {
    const k=landscape('Haichao east gardens', [-365,4647], 0, lots, material, roads);
    const walls=eastSlabs.map(h=>counterclockwise(haichaoOutline(k.outline(h.way),h)));
    k.pad(k.lawn, estate.map(k.project), -.136);
    avenue(k,[...walls,k.outline(towerStrip)]);
    walls.forEach((wall,i) => apron(k,wall,eastSlabs[i].entry));
    for (const p of [[-397,4647],[-377,4650],[-354,4643],[-337,4655],[-315,4659],
      [-420,4651],[-426,4672],[-412,4692],[-393,4707],[-371,4729],[-274,4585]] as Plan) {
      const q=k.project(p);
      if(k.clear(q,1.7)) k.lamp(q,3.73);
    }
    return k.build();
  },
};
