import type { Mesh } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, localFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';

// Survey coordinates are those in huangpu.json. Positive u runs along the
// moving bridge (OSM 1122156604), positive v runs down the lock towards the river.
// Bake that angle once into the meshes. The Blender parent only translates.
const origin: Point = [524.27, 201.39];
const angle = Math.atan2(-3.8, 40.7);
const c = Math.cos(angle), s = Math.sin(angle);
function fromMap([x, z]: Point): Point {
  return [(x-origin[0])*c + (z-origin[1])*s, (z-origin[1])*c - (x-origin[0])*s];
}

// OSM contributors, ODbL. West Basin 442978948 shares ONLY segment 6-7 with
// Huangpu 71118583. Do not close the quay across it or duplicate the city water.
const survey: Plan = [
  [450.9,141.9],[457,178.1],[469.8,174.5],[472.4,182.6],[497.8,175],
  [513.1,183.7],[515.2,194.8],[532,193.6],[546.8,192.5],[552.9,186.5],
  [673.4,177.1],[675,166.4],[666.9,164.7],[669.4,95.4],[646.9,94.9],
  [648,126.4],[645.4,141.9],[633.1,155.1],[615.3,158.7],[579.6,160.6],
  [574.5,142.3],[559.1,139.3],[555.5,130.1],[523.4,134.2],[520.9,117.3],
  [493.7,122.5],[492.8,117.8],[471.8,124.5],[464.1,136.2],
];
export const edge = survey.map(fromMap);
export const outlet = ([[519.1,243.3],[537.7,241.9]] as Plan).map(fromMap);

// All heights are metres above the block datum (-0.65 in the city). Both
// waterways use the single runtime water plane. Represent the lock at rest.
export const water = .15, quay = 1.24, pontoon = .72;
export const xy = localFace(0, 0, 0);
export const at = ([x,z]: Point, y: number): Vec3 => [x, y, z];

export function westBasin(lots: Lot, material: MaterialFactory, font: Font) {
  return marinaKit(lots, material, font, 'North Bund West Basin', origin, angle);
}

// Both basins share the same deck details, finishes and mooring fittings.
// Their local frames and water openings belong to separate surveys.
export function marinaKit(lots: Lot, material: MaterialFactory, font: Font,
  label: string, centre: Point, bearing = 0) {
  const site = block(label, centre, lots, material);
  const { g, finish } = site;
  const m = {
    stone: new Members(g, exteriorFinish(finish('granite quay',0xb9b5a9,.041,.78,.094),'promenade')),
    kerb: new Members(g, exteriorFinish(finish('coping',0x85817b,.053,.79,.096),'cladding')),
    paving: new Members(g, exteriorFinish(finish('weathered boardwalk',0x9a8271,.031,.72,.121),'timber')),
    track: new Members(g, exteriorFinish(finish('jogging surface',0xb4483e,.022,.89,.076),'tarmac')),
    lane: new Members(g, exteriorFinish(finish('cycle surface',0x535257,.042,.92,.062),'tarmac')),
    teak: new Members(g, exteriorFinish(finish('teak landing',0xbd8154,.061,.63,.13),'timber')),
    glass: new Members(g, architecturalGlass(finish('clear guard',0xc5e3e1,.18,.19,.001))),
    frame: new Members(g, finish('blackened posts',0x383e42,.48,.42,.086)),
    steel: new Members(g, finish('brushed steel',0xb5bebf,.61,.31,.155)),
    zinc: new Members(g, finish('grey fender panels',0x64717b,.44,.41,.12)),
    porcelain: new Members(g, finish('white gel coat',0xf9f8ef,.158,.27,.165)),
    navy: new Members(g, finish('navy blue hull',0x1a3446,.34,.245,.095)),
    visor: new Members(g, finish('smoked glazing',0x16323e,.47,.122,.093)),
    hide: new Members(g, finish('canvas and upholstery',0xe3c797,.04,.68,.139)),
    cable: new Members(g, finish('mooring braid',0x8a7763,.05,.74,.11)),
    rubber: new Members(g, finish('rubber fenders',0x232529,.055,.811,.033)),
    red: new Members(g, finish('bridge vermilion',0xb53221,.282,.34,.326)),
    orange: new Members(g, finish('life rings',0xff702b,.104,.381,.432)),
    yellow: new Members(g, finish('lock machinery',0xf4b922,.234,.46,.259)),
    light: new Members(g, finish('warm deck lights',0xffd698,.091,.32,2.21)),
    signal: new Members(g, finish('fairway signal',0x56f0c6,.12,.233,1.673)),
    bark: new Members(g, finish('bark',0x5a4738,.046,.84,.081)),
    leaves: new Members(g, plantMaterial(finish('canopy',0xd9e7ab,.012,.79,.068))),
    grass: new Members(g, bedding(finish('grass',0x769845,.011,.84,.091))),
    hedge: new Members(g, bedding(finish('privet',0x396129,.025,.834,.079))),
    bloom: new Members(g, bedding(finish('red tips',0x973f43,.022,.848,.124))),
  };
  function complete() {
    for (const batch of Object.values(m)) batch.flush();
    const group = site.group();
    if (bearing) for (const part of group.children as Mesh[]) part.geometry.rotateY(-bearing);
    return group;
  }
  return {g, m, font, complete};
}

export type Basin = ReturnType<typeof westBasin>;

// Thin infrastructure is emitted into the same batches as the large panels.
// A box in a local frame has real ends, unlike an uncapped long rail member.
export function box(m: Members, size: Vec3, centre: Vec3, f: Face = xy) {
  const [x,y,z] = centre, [a,b,d] = size.map(v=>v*.5);
  const l = f(x-a,y-b,z-d), r = f(x+a,y-b,z-d), t = f(x+a,y-b,z+d), u = f(x-a,y-b,z+d);
  const L = f(x-a,y+b,z-d), R = f(x+a,y+b,z-d), T = f(x+a,y+b,z+d), U = f(x-a,y+b,z+d);
  m.quad(l,L,R,r); m.quad(r,R,T,t); m.quad(t,T,U,u); m.quad(u,U,L,l);
  m.quad(L,U,T,R); m.quad(l,r,t,u);
}

// Continuous deck and soffit. The first rail is the left one as viewed
// along the deck. End stations are shared at the abutment and ramp joints.
export function deck(m: Members, left: Vec3[], right: Vec3[], depth: number) {
  const lower = ([x,y,z]: Vec3): Vec3 => [x, Math.max(-.37,y-depth), z];
  for (let i=1;i<left.length;i++) {
    const a = left[i-1], b = right[i-1], c = right[i], d = left[i];
    m.quad(a,b,c,d);
    m.quad(lower(a),lower(d),lower(c),lower(b));
    m.quad(a,d,lower(d),lower(a));
    m.quad(b,lower(b),lower(c),c);
  }
  const end = left.length - 1;
  m.quad(left[0],lower(left[0]),lower(right[0]),right[0]);
  m.quad(left[end],right[end],lower(right[end]),lower(left[end]));
}

export function paneRail({m}: Basin, path: Plan, base: number, height=1.13, pitch=1.96) {
  const h = base + height;
  const post = (p: Point) => {
    m.frame.strut(at(p,base),at(p,h-.018),.058);
    m.steel.strut(at(p,base),at(p,base+.114),.093);
  };
  for (let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i], n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/pitch);
    m.steel.strut(at(a,h),at(b,h),.108,4,.054);
    m.steel.strut(at(a,base+.118),at(b,base+.118),.044);
    m.glass.quad(at(a,base+.133),at(a,h-.033),at(b,h-.033),at(b,base+.133));
    for(let j=0;j<n;j++) post([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);
  }
  const last=path[path.length-1];
  if (last[0]!==path[0][0] || last[1]!==path[0][1]) post(last);
}
