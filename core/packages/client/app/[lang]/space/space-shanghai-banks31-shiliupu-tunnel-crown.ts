import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { annex, crown, type MetalBlock } from './space-shanghai-banks31-shiliupu-tunnel-kit';

// A long pale curved strip is visible on the aerial just inside the road
// edge. The crown is a shallow barrel made from individually split panels.
function lantern(k: MetalBlock, f: Face, length: number, half: number, floor: number, rise: number) {
  const { frame, silver, dark, glass } = k;
  const sections = 16, spans = Math.ceil(length / 2.151);
  const vertex = (i: number, j: number, dy = 0) => {
    const a = Math.PI * j / sections;
    return f((i / spans - .5) * length, floor + .656 + dy + rise * Math.sin(a), half * Math.cos(a));
  };
  box(f, k.oxide, 0, floor + .287, 0, length + .163, .744, half * 2 + .231);
  for (let i = 0; i <= spans; i++) {
    for (let j = 0; j < sections; j++) {
      if (i < spans) {
        const m = j === 5 || j === 10 ? glass : silver;
        m.quad(vertex(i, j), vertex(i + 1, j), vertex(i + 1, j + 1), vertex(i, j + 1), 0, 0, length / spans, 1);
      }
      frame.strut(vertex(i, j, .028), vertex(i, j + 1, .028), .092);
    }
  }
  for (const j of [1, 4, 8, 12, 15]) dark.strut(vertex(0, j, .029), vertex(spans, j, .029), .091);
  for (const i of [0, spans]) {
    const centre = f(length * (i / spans - .5), floor + .622);
    for (let j = 0; j < sections; j++) {
      const p = vertex(i, j), q = vertex(i, j + 1);
      if (!i) glass.triangle(centre, p, q);
      else glass.triangle(centre, q, p);
      if (j % 2 && j > 0) silver.strut(centre, p, .084);
    }
  }
}

export function roof(k: MetalBlock, f: Face) {
  const { dark, silver, oxide, plant, frame } = k;
  lantern(k, shift(f, 16.426, -5.305), 32.113, 3.529, crown + .114, 2.215);
  box(f, oxide, 7.101, crown + .91, -14.391, 24.785, 1.721, 7.975);
  box(f, dark, 7.133, crown + 1.785, -14.369, 25.09, .22, 8.243);
  box(f, plant, 10.717, crown + 1.033, -10.338, 14.669, .836, .24);
  for (let i = 0; i < 13; i++)
    box(f, silver, 3.655 + i * 1.176, crown + 1.013, -10.109, .073, 1.116, .222);
  k.cooling(f, 26.296, -16.348, crown + .086, 3, 2.92);
  box(f, silver, 36.755, crown + 1.661, -16.025, 6.515, 3.253, 12.544);
  box(f, oxide, 36.762, crown + 3.337, -16.112, 6.824, .21, 12.833);
  box(f, plant, 36.836, crown + 1.855, -9.643, 5.026, 1.783, .213);
  for (const x of [23.316, 24.075]) {
    frame.strut(f(x, crown + .077, -17.865), f(x, crown + .778, -20.875), .167, 8);
    frame.strut(f(x, crown + .778, -20.875), f(37.448, crown + .778, -20.875), .167, 8);
  }
  const p = shift(f, 1.5, -41.403);
  for (let i = -2; i <= 2; i++)
    box(p, silver, i * 3.726, annex + .47, 0, 3.494, .747, 7.721);
  box(f, k.roof, 1.549, annex + .47, -32.779, 7.829, .729, 5.571);
  for (const d of [-30.19, -35.225])
    box(f, dark, 1.611, annex + .859, d, 7.932, .139, .373);
}
