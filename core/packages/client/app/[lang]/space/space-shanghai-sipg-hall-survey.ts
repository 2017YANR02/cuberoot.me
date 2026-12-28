import { between, front, length, offsetPoint, planPoint, type Plan, type Point } from './space-shanghai-block';
import { arc, courses, level } from './space-shanghai-bund-port-kit';

// Exclusive end, shared with the top row of the existing inner skin.
// The outer sheet, its diamond bracing and the lettering stay in bundPort.
export const sipgHallWindow = { start: 16, end: 28 } as const;
export const deck = level(courses) + .15;
export const head = 3.55;
export const jamb = -7.42;
export const back = -10.56;
export const axis = -3.68;

export function hallSurvey(body: Plan) {
  if (body.length !== 25) throw Error('SIPG Tower plan changed');
  // Equivariant under the rigid survey rotation used by portSite. Work
  // directly in the lot axes so the interior has no dependency on the canopy.
  const bow = arc([...body.slice(15), body[0], between(body[0], body[1], .65)], 64);
  const { start, end } = sipgHallWindow;
  const glass = bow.slice(start, end + 1).map((_, i) => offsetPoint(bow, i + start, 1.11));
  const a = glass[0], b = glass.at(-1)!;
  const transform = front(a, b), origin = planPoint(transform, 0);
  const yaw = Math.atan2(a[1] - b[1], a[0] - b[0]);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const half = length(a, b) / 2;
  const stations = glass.map(([x, z]): Point => {
    const u = x - origin[0], v = z - origin[1];
    return [u * c + v * s, v * c - u * s];
  });
  if (Math.abs(half - 7.79) > .02 || Math.abs(stations[6][1] - .28) > .021) {
    throw Error('Check SIPG Tower boardroom against the upper curtain wall');
  }
  return { origin, yaw, half, stations };
}
