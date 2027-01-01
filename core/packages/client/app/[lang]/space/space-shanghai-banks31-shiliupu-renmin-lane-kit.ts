import { front, length, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { neighbourhood, type Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { renminCorners } from './space-shanghai-banks31-shiliupu-renmin-lane-plan';

export function renminSite(key: string, name: string, ways: number[], anchor: Point,
  draw: (k: Lane, p: Plan, way: number, index: number) => void): ShanghaiSite {
  return {
    key, ways,
    build(lots, material, font) {
      const k = neighbourhood(name, [0, 0, 0], anchor, lots, material, font);
      ways.forEach((way, i) => {
        const roof = lots.get('way/' + way)!.points.slice(0, -1);
        const plan = renminCorners(way, roof).map(([x, z]) => planPoint(k.f, x, z));
        draw(k, plan, way, i);
      });
      return k.complete();
    },
  };
}

// All fourteen rings run in positive map order. Keep edge numbers
// stable, including recesses that separate two projecting wings.
export function edge(p: Plan, i: number) {
  const a = p[i], b = p[(i + 1) % p.length];
  return { f: front(a, b), w: length(a, b) };
}
