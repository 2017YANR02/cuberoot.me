import { CatmullRomCurve3, Vector3 } from 'three';
import { offsetPoint, planPoint, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { Members } from './space-shanghai-tower-members';
import { street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';
import { jingmiAxis, jingmiParcel } from './space-shanghai-banks31-shiliupu-jingmi-plan';

export function path(points: Plan, interval: number, closed = false): Plan {
  const curve = new CatmullRomCurve3(points.map(([u, d]) => new Vector3(u, 0, d)), closed);
  const p = curve.getSpacedPoints(Math.ceil(curve.getLength() / interval));
  if (closed) p.pop();
  return p.map(v => [v.x, v.z]);
}

export function strip(points: Plan, from: number, to: number): Plan {
  const edge = (d: number) => points.map((_, i) => offsetPoint(points, i, d));
  return [...edge(from), ...edge(to).reverse()];
}

function landscape(k: Street) {
  const white = k.add(exteriorFinish(k.finish('Ivory trim', 0xe2dfcf, .138, .535, .113), 'ashlar'));
  const timber = k.add(k.finish('Oiled timber', 0xbb8553, .081, .563, .092));
  const grass = k.add(bedding(k.finish('Meadow', 0x637f49, .017, .924, .033)));
  function cap(plan: Plan, y: number, h: number, m: Members) {
    k.slab(plan.map(([u, d]) => planPoint(k.f, u, d)), y, h, m);
  }
  return { ...k, white, timber, grass, cap };
}

export type Jingmi = ReturnType<typeof landscape>;

// The lane along the garden's north side, way 870468704, is the local
// baseline. Local u runs towards Waima Road and d towards Maojiayuan Road.
export function jingmi(part: string, draw: (k: Jingmi) => void) {
  return street(jingmiParcel, 'shiliupuJingmi' + part, [505655123, 505655124],
    [156.5, 3451.2], k => draw(landscape(k)), jingmiAxis);
}
