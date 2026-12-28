import artwork from './space-shanghai-jinmao-suite-poem.json';
import * as THREE from 'three';
import type { Studio } from './space-bund-regent-interiors-kit';

// Li Bai, To Meng Haoran, on the SHAGH-P190 headwall. Original brush
// centre lines in a 16-unit square. Each hex pair is (x,y) from upper
// left, a space lifts the brush. Columns read top to bottom, right to left.
const strokes: Record<string, string> = artwork.strokes;
const poem = artwork.poem;

export function inscription(k: Studio) {
  const xyz: number[] = [], indices: number[] = [];
  let stroke = 0;
  for (const [i, character] of [...poem].entries()) {
    const col = Math.floor(i/4);
    const scale = .0097 + .0007 * Math.sin(1.5 * i);
    const centreX = (4.5 - col) * .224 + .012 * Math.cos(i * 3.9);
    const centreY = 2.202 - .183 * (i % 4) + .012 * Math.sin(i * 2.22);
    for (const line of strokes[character].split(' ')) {
      const pts = line.match(/../g)!.map(pair => {
        const x = parseInt(pair[0],16) - 7.5, y = 7.5 - parseInt(pair[1],16);
        return new THREE.Vector2(centreX + scale * (x + .107*y), centreY + scale * (y + .078*x));
      });
      const curve = new THREE.SplineCurve(pts);
      const steps = pts.length === 2 ? 3 : pts.length * 2;
      const width = .0056 + .0013 * Math.cos(7.41 * stroke);
      const offset = .003 + .000112 * (stroke++ % 17);
      for (let n = 0; n <= steps; ++n) {
        const t = n / steps;
        const pos = curve.getPoint(t), dir = curve.getTangent(t);
        const radius = width * (.68 + .52 * Math.sin(5.15*t) + .29 * Math.sin(2.7*t));
        const j = xyz.length / 3;
        xyz.push(pos.x + dir.y * radius, pos.y - dir.x * radius, offset,
          pos.x - dir.y * radius, pos.y + dir.x * radius, offset);
        if (n) {
          for (const [a,b,c] of [[j-2,j,j-1],[j-1,j,j+1]]) {
            const area = (xyz[3*b]-xyz[3*a])*(xyz[3*c+1]-xyz[3*a+1])
              - (xyz[3*c]-xyz[3*a])*(xyz[3*b+1]-xyz[3*a+1]);
            if (Math.abs(area) > .00000005) indices.push(a, area>0 ? b:c, area>0 ? c:b);
          }
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(xyz.map((_,i)=>i%3===2?1:0),3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(Array(xyz.length / 3 * 2).fill(0),2));
  geo.setIndex(indices);
  k.add(k.m.gold,geo);
}
