import { planPoint, type Plan, type Point } from './space-shanghai-block';
import { hotelSite } from './space-shanghai-river-wing';

// Both the transfer slab and the upper balustrade follow these stations.
// U runs along the podium toward the Grand Tower. V runs along the drop-off.
const [c, , s] = hotelSite(1, 0);
export const riverHeading = Math.atan2(s, c);
export const salonAxis = 40.6;
export const riverDoors = { u: 22.45, v: 46.9, half: .85, transom: 3.25 } as const;
export const hallFloor = .307;
export const teaFloor = .757;
export const loungePane = (i: number) => i >= 2 && i < 8;

export function riverLobbyPlan(px: Plan) {
  const project = ([x, z]: Point): Point => [c * x + s * z, c * z - s * x];
  const arc = px.slice(2, 9).map(project);
  if (px.length !== 22 || Math.abs(arc[3][0] + 19.008) > .02 ||
      Math.abs(project(px[14])[1] - 28.137) > .02) {
    throw new Error('Check River Wing arrival and lounge against podium way/964446762');
  }
  // Keep the ring beam inside the stone mullions. Each bow in the gallery
  // projects over the first-floor passage, clear of the chandelier bodies.
  const reveal = arc.map(([x,z]): Point => [x * .974, salonAxis + .974 * (z - salonAxis)]);
  const bow = (sign: number): Plan => {
    const v = salonAxis + sign * 10.25;
    return Array.from({length: 13}, (_, i) => {
      const u = i / 6 - 1;
      return [5.56 - sign * 4.25 * u, v - sign * 1.61 * (1 - u * u)];
    });
  };
  const north = bow(-1), south = bow(1);
  const edge: Plan = [
    [-1.55, reveal[6][1]], [-1.55, south[0][1]], ...south.slice().reverse(),
    [14.27, south[0][1]], [14.27, north[0][1]], ...north.slice().reverse(),
    [-1.55, north[0][1]], [-1.55, reveal[0][1]],
  ];
  const hole = [...reveal, ...edge].map(([x, z]) => planPoint(hotelSite, x, z));
  return { arc, edge, reveal, hole };
}
