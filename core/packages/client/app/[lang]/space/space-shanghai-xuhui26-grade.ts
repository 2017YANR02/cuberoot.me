import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { curbTop } from './space-xuhui-avenue';

// The authored 112 x 106 m podium has a top at +0.15 m in both city
// sources. Terrain outside it defaults to -0.73 m. Continue the pavement
// to the small round forecourt seen in the east aerial. The fall across
// the outer strip is fitted to those two game surfaces, not surveyed.
export const aliDeck = {
  x: -3955, z: 9730, halfWidth: 56, halfDepth: 53,
  west: 20, east: 45, south: 68, shoulder: 4, top: .15, grade: -.73,
};

type Stop = [position: number, level: number];
// Heights where the existing lanes meet the foot of the slope.
// Way 792384116 crosses the SW corner and 1117845247 skirts the NE.
// Keep the south garden's joins as explicit stations on this same edge.
export const aliToe: Record<'west'|'east'|'north'|'south', Stop[]> = {
  west: [[-53,-.73],[20,-.73],[21,-.64],[42,-.64],[44,-.73],[53,-.73]],
  east: [
    [-53,-.603],[-52,-.599],[-49,-.485],[-40.15,-.485],[-36.5,curbTop],
    [-22.05,curbTop],[-21.4,-.73],[53,-.73],
  ],
  north: [
    [-56,-.73],[49.7,-.73],[50.4,curbTop],[51.5,curbTop],[51.8,-.319],
    [53,-.319],[53.4,curbTop],[55.5,curbTop],[55.8,-.485],[56,-.485],
  ],
  south: [[-56,-.73],[-54,-.73],[-52,-.64],[-42,-.64],[-40,-.73],[16,-.73],[49,-.73],[56,-.73]],
};

// Turn across the Longteng cycle lane before joining the east carriageway.
// Keep the measured crown as a station shared by the mesh and the floor.
export const aliNorthTurn: Stop[] = [
  aliToe.north[aliToe.north.length-1], [58.32,-.477],
  [aliDeck.halfWidth+aliDeck.shoulder,aliToe.east[0][1]],
];

// Local XZ in metres, returning a world elevation.
export function aliGrade(x: number, z: number) {
  const p = aliDeck;
  const dx = Math.abs(x)-p.halfWidth, dz = Math.abs(z)-p.halfDepth;
  const podium = Math.max(dx,dz);
  const forecourt = Math.max(p.west-x, x-p.east, z-p.south, p.halfDepth-z);
  const fall = Math.min(podium,forecourt);
  if (fall<=0) return p.top;
  if (fall>p.shoulder) return p.grade;
  const v = fall/p.shoulder;
  const turn = x>p.halfWidth && z<0 && dx<=dz;
  const row = turn ? aliNorthTurn
    : dx>dz ? x>0 ? aliToe.east : aliToe.west : z>0 ? aliToe.south : aliToe.north;
  const q = turn ? p.halfWidth+dx/v : dx>dz ? z : x;
  let i = 1;
  while (i<row.length-1 && q>row[i][0]) i++;
  const [a,l] = row[i-1], [b,r] = row[i];
  // The inner-to-outer diagonal is shared with both triangles in the
  // visible mesh. Clamp past the last station for the corner returns.
  const u = Math.max(0,Math.min(v,(q-a)/(b-a)*(turn ? v : 1)));
  return Math.max(p.grade,p.top+(l-p.top)*v+(r-l)*u);
}

type Point = ShanghaiPolygon['points'][number];
type Pave = (points: ShanghaiPolygon['points'], surface: (x:number, z:number)=>number) => void;
type Inside = (lot: ShanghaiPolygon, x:number, z:number) => boolean;
type Edge = (a: Point, b: Point, from: number, to: number) => void;

export function paveXuhui26(polygons: readonly ShanghaiPolygon[], pave: Pave, inside: Inside, edge?: Edge) {
  const lot = polygons.find(p => p.kind==='building' && p.id==='way/863990764');
  if (!lot) return;
  const { x, z, halfWidth, halfDepth, shoulder, south, grade } = aliDeck;
  const w = halfWidth+shoulder;
  pave([[x-w,z-halfDepth-shoulder], [x+w,z+south+shoulder]], (u,v) => {
    const y = aliGrade(u-x, v-z);
    // Paved decks have priority over ordinary land. Leave the seven
    // surveyed wings to the normal building and wall checks.
    return y>grade && !inside(lot,u,v) ? y : -Infinity;
  });
  // The cycle lane and pavement sit up to .411 m above the map. Feather
  // down from their edges without lowering any existing road surface.
  if (!edge) return;
  const north = z-halfDepth-shoulder;
  const register = (row: Stop[], at: (t: number) => Point) => {
    for (let i=1; i<row.length; i++) {
      const [a,l] = row[i-1], [b,r] = row[i];
      if (l>grade || r>grade) edge(at(a),at(b),l,r);
    }
  };
  register(aliToe.north, t=>[x+t,north]);
  register(aliNorthTurn, t=>[x+t,north]);
  register(aliToe.east, t=>[x+w,z+t]);
  const corner = aliToe.east[0][1];
  edge([x+w,north],[x+w,z-halfDepth],corner,corner);
}
