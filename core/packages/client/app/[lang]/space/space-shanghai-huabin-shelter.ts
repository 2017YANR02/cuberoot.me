import { huabinEntries } from './space-shanghai-huabin-gate-plan';
import { huabinCanopy as canopy } from './space-shanghai-huabin-homes-plan';

// The structural canopy ends 2.69 m from the north wall. Clip the part
// embedded in the wall and keep a 2 mm inner margin so Float32 rounding
// at Z = 12500 m never shelters the open path outside the drip line.
const margin = .002;
const depth = canopy.front / 2;
const roof = canopy.top - .65;
const porches = huabinEntries.map(({ point, angle, half }) => {
  const [x, z] = point(0, depth);
  const width = half + canopy.overhang - margin;
  return { x, z, c: Math.cos(angle), s: Math.sin(angle), width };
});

type Porch = typeof porches[number];
type Axis = 'x' | 'z';
type Node = Porch | { axis: Axis; pivot: number; left: Node; right: Node };
const radius = Math.max(...porches.map(p => Math.hypot(p.width, depth)));

// Split only in empty space between porches. Prefer the most even cut
// available, then the wider gap. Both the CPU lookup and the particle
// shader select one candidate before rotating the point into its frame.
function divide(items: Porch[]): Node {
  if (items.length === 1) return items[0];
  let best: { axis: Axis; sorted: Porch[]; i: number; pivot: number; score: number; gap: number } | undefined;
  for (const axis of ['x', 'z'] as const) {
    const sorted = items.slice().sort((a, b) => a[axis] - b[axis]);
    for (let i = 1; i < sorted.length; i++) {
      const gap = sorted[i][axis] - sorted[i - 1][axis];
      if (gap <= radius * 2) continue;
      const score = Math.min(i, sorted.length - i);
      if (!best || score > best.score || (score === best.score && gap > best.gap))
        best = { axis, sorted, i, pivot: sorted[i][axis] - gap / 2, score, gap };
    }
  }
  if (!best) throw new Error('Review overlapping Huabin porch canopies');
  const { axis, pivot, sorted, i } = best;
  return { axis, pivot, left: divide(sorted.slice(0, i)), right: divide(sorted.slice(i)) };
}

const root = divide(porches);
const west = Math.floor(Math.min(...porches.map(p => p.x)) - radius);
const east = Math.ceil(Math.max(...porches.map(p => p.x)) + radius);
const north = Math.floor(Math.min(...porches.map(p => p.z)) - radius);
const south = Math.ceil(Math.max(...porches.map(p => p.z)) + radius);

export function huabinLobbyRoof(x: number, z: number) {
  if (z < north || z > south || x < west || x > east) return -120;
  let item = root;
  while ('axis' in item)
    item = (item.axis === 'x' ? x : z) < item.pivot ? item.left : item.right;
  const dx = x - item.x, dz = z - item.z;
  return Math.abs(dx * item.c + dz * item.s) <= item.width &&
    Math.abs(dz * item.c - dx * item.s) <= depth - margin ? roof : -120;
}

// No new sampler or uniform. The selected vector contains the centre
// and the local X axis scaled by the inverse canopy half-width.
function select(item: Node): string {
  if ('axis' in item)
    return `(p.${item.axis === 'x' ? 'x' : 'y'}<${item.pivot.toFixed(3)}?${select(item.left)}:${select(item.right)})`;
  return `vec4(${item.x.toFixed(4)},${item.z.toFixed(4)},${(item.c / item.width).toFixed(8)},${(item.s / item.width).toFixed(8)})`;
}

// A statement inside roofAt(vec2 p), where p is world XZ.
export const huabinLobbyRoofShader = /* glsl */ `
  if (p.y > ${north}. && p.y < ${south}. && p.x > ${west}. && p.x < ${east}.) {
    vec4 porch = ${select(root)};
    vec2 q = p - porch.xy;
    if (abs(dot(q,porch.zw)) <= 1. &&
        abs(dot(q,vec2(-porch.w,porch.z))) <= ${(depth - margin).toFixed(4)} * length(porch.zw))
      return ${roof.toFixed(4)};
  }
`;
