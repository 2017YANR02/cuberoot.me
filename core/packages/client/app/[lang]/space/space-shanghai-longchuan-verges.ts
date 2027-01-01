import { juxinShells } from './space-shanghai-huabin-juxin-plan';
import { yuannanLongchuanShells } from './space-shanghai-huabin-yuannan-one-plan';
import { BufferAttribute, type BufferGeometry } from 'three';
import { baiseWestKey, baiseWestRoad } from './space-shanghai-huabin-longchuan-roads';
import { cornerWings } from './space-shanghai-baise-corner-plan';
import { baiseArcades } from './space-shanghai-baise-arcade-plan';
import { longchuanLots } from './space-shanghai-huabin-longchuan-shells-plan';
import { HORIZON, skylineShell, skylineStrip } from './space-shanghai-horizon';
import type { Vec3 } from './space-state';

// The distant survey has a separate, simplified surface here, including
// an arched carriageway 58 cm above the new span. Reconstruct only the
// replaced strips from skyline-261218 (© OpenStreetMap contributors).
type Path = [number, number][];
const oldRoads: [way: number, width: number, points: Path, levels?: number[]][] = [
  [232038583,9,[[-6251.4,11543.9],[-6254.7,11532.1],[-6257.9,11520.2]],[-0.64,-0.06,-0.64]],
  [232038584,9,[[-6265,11520.8],[-6261.8,11532.6],[-6258.5,11544.4]],[-0.64,-0.07,-0.64]],
  [232038585,9,[[-6257.9,11520.2],[-6277.1,11452],[-6293,11404.1],[-6300.7,11377.2],[-6310.6,11337.7],[-6313.1,11319.3]]],
  [232038587,9,[[-6258.5,11544.4],[-6248.6,11584.1],[-6246.4,11597.1],[-6243.6,11625.7],[-6249.2,11931.3],[-6248,11975.9],[-6246.1,11994.3],[-6240,12027.1],[-6231.1,12064.5],[-6207.2,12147.9]]],
  [232038588,9,[[-6200.1,12147],[-6226.8,12052.5],[-6236.6,12009.7],[-6241.1,11975.4],[-6242.2,11931.3],[-6236.6,11625.4],[-6239.4,11596],[-6241.7,11582.8],[-6251.4,11543.9]]],
  [1202851733,9,[[-6165.7,12249.5],[-6139.3,12312.2]]],
  [1202851735,9,[[-6207.2,12147.9],[-6172.7,12234.4],[-6165.7,12249.5]]],
  [1210496347,9,[[-6320.3,11318.6],[-6317.5,11339.1],[-6303.1,11395.6],[-6283.7,11454.1],[-6265,11520.8]]],
  [1211521651,9,[[-6313.1,11319.3],[-6314.3,11312.2]]],
  [1270822643,8,[[-6207.2,12147.9],[-6200.1,12147]]],
];
const oldRows: [way: number, width: number, height: number, points: Path][] = [
  [232038587,5.7,7.9,[[-6254.2,11757.7],[-6257,11947.2]]],
  [667543958,4.7,9.1,[[-6189.3,12138.5],[-6100.1,12127.3]]],
  [1210496347,4.8,9.7,[[-6327.2,11325.6],[-6325.1,11340.6],[-6310.5,11397.8],[-6291.1,11456.4],[-6274.1,11517.1]]],
  [232038585,6,9.9,[[-6251.5,11512.2],[-6269.2,11449.6],[-6285.1,11401.6],[-6292.7,11375],[-6302.4,11336.1],[-6304.1,11324.1]]],
  [667543957,4.5,10.3,[[-6142.3,12324.7],[-6130,12353.9],[-6100.1,12419.2]]],
  [232038587,5.7,7.9,[[-6264.7,11553.5],[-6256.6,11585.8],[-6251.8,11626],[-6254,11745.4]]],
  [232038587,5.7,7.9,[[-6256.7,11956.2],[-6256.2,11976.4],[-6254.2,11995.5],[-6248,12028.8],[-6239,12066.6],[-6218.5,12138.2]]],
  [232038588,4.7,8.4,[[-6231,11743.5],[-6228.9,11625.1],[-6231.7,11595],[-6240.9,11553.9]]],
  [232038588,4.7,8.4,[[-6194.4,12138.9],[-6219.3,12050.6],[-6229,12008.3],[-6233.4,11974.8],[-6233.9,11952.7]]],
  [232038588,4.7,8.4,[[-6234.3,11940.1],[-6231.2,11752.5]]],
  [1270822642,6.2,7.8,[[-6136.4,12279.7],[-6188.4,12154.5]]],
  [1202851735,4.9,8,[[-6212.3,12156.4],[-6175.3,12247.4]]],
  [1202851733,4.7,7.5,[[-6170.5,12258],[-6148.7,12309.7]]],
];

const vertex = (x: number, y: number, z: number) =>
  Math.fround(x) + '/' + Math.round(y * 1000) + '/' + Math.fround(z);
const face = (a: string, b: string, c: string) => [a, b, c].sort().join('|');

// Match complete quads only. Neither a material name nor a bounding box
// identifies a road where the old and new surveys cross.
function oldStrips(role: string, keys: ReadonlySet<string>) {
  const pairs = new Map<string, string>();
  // Collect float32 bounds from the actual replacement triangles.
  // New streets and riverside parcels can be outside the Longchuan survey.
  let minX=Infinity, minZ=Infinity, maxX=-Infinity, maxZ=-Infinity;
  function key([x,y,z]:Vec3) {
    x=Math.fround(x);
    z=Math.fround(z);
    minX=Math.min(x,minX);
    minZ=Math.min(z,minZ);
    maxX=Math.max(x,maxX);
    maxZ=Math.max(z,maxZ);
    return vertex(x,y,z);
  }
  const sink = { quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
    const one = face(key(a), key(b), key(c));
    const two = face(key(a), key(c), key(d));
    pairs.set(one, two);
    pairs.set(two, one);
  }};
  if (role === HORIZON + 'wall' || role === HORIZON + 'roof') {
    const roof = { triangle(a: Vec3, b: Vec3, c: Vec3) {
      if (role !== HORIZON + 'roof') return;
      const code = face(key(a), key(b), key(c));
      pairs.set(code, code);
    }};
    for (const p of [...longchuanLots,...baiseArcades,...cornerWings,...yuannanLongchuanShells,...juxinShells]) if (keys.has(p.key)) {
      skylineShell({ ...p, minHeight: 0 }, role === HORIZON + 'wall' ? sink : {quad(){}}, roof);
    }
  } else if (role === HORIZON + 'canopy') {
    // Retain the long northern run of way 1255276113. Both adjoining
    // segments are needed to reproduce the bend of the old planting.
    if (keys.has('huabinLongchuanLuochengCorner')) {
      const points:Path=[[-6372.2,11201.1],[-6332.6,11302.8],[-6330.8,11310]];
      skylineStrip({quad(a,b,c,d) {
        if (Math.min(a[2],b[2],c[2],d[2])>11300) sink.quad(a,b,c,d);
      }}, {points,width:5.4,height:8.2}, -.65+8.2*.23, undefined, 8.2*.77);
    }
    if (keys.has(baiseWestKey)) {
      const points: Path=[[-6367.3,12143.5],[-6325.9,12154.8],[-6285.7,12159.5],[-6263.7,12159.9],[-6216.5,12156.1]];
      skylineStrip(sink, {points,width:4.7,height:8.9}, -.65+8.9*.23, undefined, 8.9*.77);
    }
    for (const [, width, height, points] of oldRows) {
      skylineStrip(sink, { points, width, height }, -.65 + height * .23, undefined, height * .77);
    }
  } else if (role === HORIZON + 'street' || role === HORIZON + 'viaduct') {
    if (keys.has(baiseWestKey) && role===HORIZON+'street') {
      const {points,width}=baiseWestRoad;
      skylineStrip(sink, {points,width,height:0}, -.64);
    }
    for (const [, width, points, levels] of oldRoads) {
      if (!!levels === (role === HORIZON + 'viaduct')) {
        skylineStrip(sink, { points, width, height: 0 }, -.64, levels);
      }
    }
  }
  return {pairs, minX, minZ, maxX, maxZ};
}

// Build these once per active city. Each primitive belongs to only one
// material and building colour, so reuse the lookup across colour batches.
export function longchuanReplacements(keys: ReadonlySet<string>) {
  const faces = new Map(['canopy', 'street', 'viaduct', 'wall', 'roof'].map(layer => {
    const role = HORIZON + layer;
    return [role, oldStrips(role, keys)] as const;
  }));
  return (geometry: BufferGeometry, role: string) => {
    const expected = faces.get(role);
    return expected?.pairs.size ? replaceFaces(geometry, expected) : 0;
  };
}

function replaceFaces(geometry: BufferGeometry, lookup: ReturnType<typeof oldStrips>) {
  const {pairs:expected, minX, minZ, maxX, maxZ}=lookup;
  const p = geometry.getAttribute('position'), index = geometry.index;
  if (!p || geometry.groups.length || geometry.drawRange.start || geometry.drawRange.count !== Infinity) return 0;
  const matched = new Map<string, number>();
  const count = index?.count ?? p.count;
  const at = (i: number) => index ? index.getX(i) : i;
  const code = (i: number) => vertex(p.getX(i), p.getY(i), p.getZ(i));
  for (let i = 0; i < count; i += 3) {
    const a = at(i), x = p.getX(a), z = p.getZ(a);
    if (x < minX || x > maxX || z < minZ || z > maxZ) continue;
    const triangle = face(code(a), code(at(i + 1)), code(at(i + 2)));
    if (expected.has(triangle)) matched.set(triangle, i);
  }
  const cuts = new Set<number>();
  for (const [key, i] of matched) if (matched.has(expected.get(key)!)) cuts.add(i);
  if (!cuts.size) return 0;
  const output = new (p.count > 65535 ? Uint32Array : Uint16Array)(count - cuts.size * 3);
  let cursor = 0;
  for (let i = 0; i < count; i += 3) {
    if (cuts.has(i)) continue;
    output[cursor++] = at(i);
    output[cursor++] = at(i + 1);
    output[cursor++] = at(i + 2);
  }
  geometry.setIndex(new BufferAttribute(output, 1));
  return cuts.size;
}
