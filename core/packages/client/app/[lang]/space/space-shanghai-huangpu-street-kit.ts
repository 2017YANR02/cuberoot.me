import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, between, front, length, offsetPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import { plantMaterial } from './space-shanghai-planting';
import { sheetMetal } from './space-shanghai-masonry';
import { Members } from './space-shanghai-tower-members';

export const foot = .21, mezzanine = 3.53, attic = 18.14, eave = 21.68;
export const pair = [-1, 1] as const;
export const run = (n: number) => Array.from({length:n}, (_, i) => i);

export type Street = 'west' | 'curve' | 'daming' | 'tip' | 'jinshan';
export type Edge = { f: Face, w: number, joints: number[] };
export type StreetEdge = Edge & { side: Street, count: number, upper: Edge };

export function shifted(f: Face, x: number, z = 0): Face {
  return (u, y, d = 0) => f(x + u, y, d + z);
}

// A unit UV rectangle preserves the Bund masonry's analytic brick courses,
// the sash shader's pane bounds and the measured size of a wall washer.
export function pane(m: Members, f: Face, l: number, r: number, b: number, t: number, d = 0) {
  m.quad(f(r,b,d), f(r,t,d), f(l,t,d), f(l,b,d));
}

export function box(m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, depth: number) {
  const l = x - w/2, r = x + w/2, b = y - h/2, t = y + h/2;
  const a = z + depth/2, c = z - depth/2;
  const p = f(l,b,a), q = f(r,b,a), s = f(r,t,a), v = f(l,t,a);
  const P = f(l,b,c), Q = f(r,b,c), S = f(r,t,c), V = f(l,t,c);
  m.quad(q,s,v,p); m.quad(P,V,S,Q);
  m.quad(p,v,V,P); m.quad(Q,S,s,q);
  m.quad(S,V,v,s); m.quad(q,p,P,Q);
}

// Split long runs only at the survey bend. All stone and metal profiles
// follow exactly the same vertices, including the inset sixth storey.
export function course(m: Members, edge: Edge, l: number, r: number, b: number, t: number,
  d = 0, upper = d) {
  const {f, joints} = edge;
  let a = l;
  const to = (x: number) => {
    m.quad(f(x,b,d), f(x,t,upper), f(a,t,upper), f(a,b,d));
    a = x;
  };
  for (const j of joints) if (j > l + 1e-5 && j < r - 1e-5) to(j);
  to(r);
}

export function moulding(m: Members, edge: Edge, low: number, high: number, depth: number, base = 0) {
  course(m,edge,0,edge.w,low,low,base,depth);
  course(m,edge,0,edge.w,low,high,depth);
  course(m,edge,0,edge.w,high,high,depth,base);
}

export function reveal(m: Members, f: Face, l: number, r: number, b: number, t: number,
  depth: number, base = 0, threshold = true) {
  m.quad(f(l,b,depth),f(l,t,depth),f(l,t,base),f(l,b,base));
  m.quad(f(r,b,base),f(r,t,base),f(r,t,depth),f(r,b,depth));
  m.quad(f(l,t,depth),f(r,t,depth),f(r,t,base),f(l,t,base));
  if (threshold) m.quad(f(l,b,base),f(r,b,base),f(r,b,depth),f(l,b,depth));
}

// Jinshan's actual west corner bends between OSM vertices 2 and 4. Fit the
// two tangent lines through vertex 3, with the central survey point retained.
function survey(p: Plan) {
  const arc = (t: number): Point => {
    const curve = (a: Point, b: Point, c: Point, d: Point): Point =>
      between(between(between(a,b,t),between(b,c,t),t),between(between(b,c,t),between(c,d,t),t),t);
    const k = p[3].map((q,i) => (8*q - 4*p[2][i] - 4*p[4][i])/3);
    const a = between(p[1],p[2],1 + 2.27/length(p[1],p[2]));
    const b = between(p[5],p[4],1 + 2.27/length(p[4],p[5]));
    const err: Point = [0,1].map(i => k[i] - (a[i]-p[2][i]) - (b[i]-p[4][i])) as Point;
    return curve(p[2], [a[0]+err[0]/2,a[1]+err[1]/2], [b[0]+err[0]/2,b[1]+err[1]/2], p[4]);
  };
  const samples = 10;
  const plan = [...p.slice(0,2), ...run(samples+1).map(i=>arc(i/samples)), ...p.slice(5)];
  const index = (i: number) => i <= 2 ? i : i === 3 ? 2+samples/2 : i+samples-2;
  const surround = [plan[plan.length-1], ...plan, plan[0]];
  const inset = (d: number) => plan.map((_,i) => offsetPoint(surround,i+1,-d));
  const crown = inset(-.42);
  const section = (a: number, b: number, ring: Plan): Edge => {
    const chain = b === 0 ? [ring[0],ring[index(a)]] : ring.slice(index(a), index(b)+1).reverse();
    const stations = [0];
    for (let i=1;i<chain.length;i++) stations.push(stations[i-1]+length(chain[i-1],chain[i]));
    const w = stations[stations.length-1];
    const x = index(a), y = index(b);
    const loop = [ring[ring.length-1], ...ring, ring[0]];
    const at = (i: number, d: number) => offsetPoint(loop, i+1, -d);
    const centre = front(chain[chain.length-1],chain[0]);
    const f: Face = (u,h,d=0) => {
      if (d && (u===0 || u===w)) {
        const [px,pz] = at(u===0 ? y : x,d);
        return [px,h,pz];
      }
      if (chain.length===2) return centre(u-w/2,h,d);
      let i=0;
      while(i<chain.length-2 && stations[i+1]<u) i++;
      const q = d ? at(y-i,d) : chain[i], r = d ? at(y-i-1,d) : chain[i+1];
      const [px,pz] = between(q,r,(u-stations[i])/(stations[i+1]-stations[i]));
      return [px,h,pz];
    };
    return { f,w,joints:stations.slice(1,-1) };
  };
  const edge = (i: number, upper = false) => section(i,(i+1)%p.length,upper?crown:plan);
  const street = (side: Street, a: number, b: number, count: number): StreetEdge =>
    ({side,count,...section(a,b,plan),upper:section(a,b,crown)});
  const facades = [
    street('west',1,2,2), street('curve',2,4,2), street('daming',4,5,14),
    street('tip',5,6,2), street('jinshan',6,7,12),
  ];
  return { plan,p,facades,edge,crown,index,inset };
}

export function jinshanKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Jinshan Building',[-1190,714],lots,material);
  const {g, finish} = site;
  const map = survey(site.outline(292818817));
  const paint = (name: string, color: number, role: Parameters<typeof heritageFinish>[1],
    metal=.035, rough=.8, light=.043) => new Members(g, heritageFinish(finish(name,color,metal,rough,light),role));
  const m = {
    brick: paint('Grey field brick',0x999490,'brick',.018,.902,.012),
    fired: paint('Red headers',0xb87255,'brick',.024,.843,.04),
    dark: paint('Shop piers',0x5b544f,'brick',.018,.831,.056),
    sill: paint('Limestone courses',0xcabda7,'trim',.036,.716,.065),
    stone: paint('Dressed sills',0xaaa091,'granite'),
    lime: paint('Limewashed court',0xd4caba,'trim',.029,.879,.101),
    iron: new Members(g,finish('Painted cast iron',0x302c29,.344,.531,.043)),
    shade: new Members(g,finish('Sash recess',0x1a2025,.044,.83,.019)),
    zinc: new Members(g,finish('Folded zinc',0x64717e,.317,.541,.082)),
    silver: new Members(g,finish('Galvanised covers',0x92989b,.294,.481,.077)),
    roof: new Members(g,sheetMetal(finish('Hipped metal roof',0x667684,.321,.555,.064))),
    charcoal: new Members(g,finish('Cornice flashings',0x404954,.261,.489,.072)),
    cool: paint('Curtained panes',0x566877,'window',.228,.264,.042),
    warm: paint('Occupied panes',0x7f6a58,'window',.162,.317,.52),
    blue: paint('Sky panes',0x647f92,'window',.216,.253,.073),
    clear: new Members(g,regentGlass(finish('Shop and stair glazing',0xb3d2e2,.082,.141,.018))),
    display: paint('Deep displays',0x46443e,'display',.142,.264,.33),
    lamp: new Members(g,finish('Warm edge lamps',0xffe1b1,.041,.42,1.923)),
    brass: paint('Aged brass',0xc8a366,'bronze',.492,.35,.248),
    wood: paint('Chestnut staircase',0x724436,'wood',.083,.398,.26),
    oak: paint('Tread nosings',0x95664c,'wood',.067,.482,.271),
    tile: paint('Entry mosaic',0xc0b39d,'paving',.035,.755,.134),
    pave: paint('Grey flagstones',0xaeaaa0,'paving',.025,.831,.073),
    enamel: new Members(g,finish('Enamel address plate',0x275a88,.146,.463,.187)),
    leaf: new Members(g,plantMaterial(finish('Plane trees',0x566f41,.017,.871,.006))),
  };
  const east = map.edge(6), daming = map.edge(4);
  function group() {
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  }
  return { ...map, g, font, m, east, daming, group };
}
export type House = ReturnType<typeof jinshanKit>;
