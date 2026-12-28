import { CatmullRomCurve3, Vector3 } from 'three';
import { between, localFace, planPoint, type Plan, type Point } from './space-shanghai-block';

// Site plans in Huangpu metres. Preserve each surveyed or photo-matched
// control point, including the two ends of the W hotel link on the NW arc.
export function trace(knots: Plan, subdivisions: number, closed = true): Plan {
  const spline = new CatmullRomCurve3(knots.map(([x, z]) => new Vector3(x, 0, z)), closed);
  const count = (knots.length - (closed ? 0 : 1)) * subdivisions;
  return Array.from({ length: count + (closed ? 0 : 1) }, (_, i): Point => {
    const p = spline.getPoint(i / count);
    return [p.x, p.z];
  });
}

// One shared seam. The W group builds the level between the pool deck
// (+17.56) and this garden's slab soffit (+23.00). The bend facing the pool
// is estimated from the SOM aerial and the south view in Hongkou's yearbook.
export const magnoliaWestGarden: Plan = trace([
  [-647, 362.67], [-663.9, 323.9], [-665.7, 311.1],
  [-662.9, 302.2], [-660.2, 293.1], [-655.8, 285.7], [-651.8, 281.7], [-647.4, 279],
  [-644.2, 277.1], [-631.8, 272.2], [-623.3, 271.7], [-614.7, 274.3],
  [-604, 279.4], [-591.4, 289.6], [-595, 297], [-598, 306], [-595, 317],
  [-599, 325], [-605, 332], [-608, 340], [-609, 354], [-612, 362],
  [-619, 368], [-629, 371], [-638, 369],
], 3);

export const anchor: Point = [-530, 260];
export const local = ([x, z]: Point): Point => [x - anchor[0], z - anchor[1]];
export const world = ([x, z]: Point): Point => [x + anchor[0], z + anchor[1]];
export const L1 = .21, L2 = 6.21, L3 = 12.21, roof = 18.21;
export const LG1 = -4.89, LG2 = -9.99;

// The southern threshold lies exactly on the first edge of way 1318376929.
// In the gallery, u increases to the right and t runs back from the door.
export const lobby = localFace(...local([-490, 261.1 + 14.7 * 4.8 / 22.3]), Math.atan2(4.8, 22.3));
export const hall = (u: number, t: number): Point => planPoint(lobby, u, -t);

// Straight tangents either side of the escalators give four pairs of
// landings the same bearing. The ends of this void stay open to the roof.
export const innerNorth = trace([
  [33.6, 28], [32.7, 34.1], [28.2, 41], [21.4, 48], [14, 54.1], [6, 62.7],
  [.2, 66.3], [-5.6, 65.4], [-7.4, 61.8], [-4.8, 56.3], [2, 49.5],
  [11.7, 41], [18.6, 33.2], [20.4, 28],
], 3, false).map(([u, t]) => hall(u, t));
export const innerSouth = trace([
  [20.4, 21], [21.3, 16], [25.4, 12.2], [30.7, 13.4], [33.2, 17.5], [33.6, 21],
], 3, false).map(([u, t]) => hall(u, t));
export const innerVoid = [...innerNorth, ...innerSouth];

// Estimate the reverse curve at the south stairs from the overhead view.
// Close the ring along the top riser. No balustrade across that edge.
export const westVoid = trace([
  [-536, 314.6], [-541, 317], [-550, 317.3], [-560, 314], [-571, 308.8],
  [-581, 301.3], [-585.4, 295], [-585.1, 291], [-582.5, 289.1], [-579.5, 289.9],
  [-576.1, 294.3], [-570.5, 297.2], [-565.5, 298.1], [-558.5, 295.7],
  [-554.5, 292], [-551.2, 294], [-554.2, 300.8], [-553, 304.2],
  [-549, 305.4], [-542, 302.4], [-538, 302.5], [-536, 304.3],
], 3, false).map(local);

// Imported by the city ground cutter. The two independent rings are also
// the floor boundaries, preventing a cap below either shopping gallery.
export const magnoliaMallOpenings: Plan[] = [westVoid.map(world), innerVoid.map(world)];

// Keep the deck wall, timber surface and glass balustrade on the same
// alignment. Input and output use the same coordinate frame.
export function magnoliaWetEdge(w: Plan): Plan {
  return [
    ...trace(w.slice(11, 17), 3, false),
    ...trace([w[16], w[17], w[18], w[19], between(w[19], w[20], .14)], 3, false).slice(1),
    ...trace([between(w[19], w[20], .84), ...w.slice(20, 26)], 3, false),
  ];
}
