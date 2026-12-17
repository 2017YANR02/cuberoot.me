import type CubeGroup from './group';

/** One contiguous set of layers moving together. sign points from the
 * stationary plastic into this band, so its two inner seams are opposite. */
interface Seam {
  sign: number;
  border: number;
}

export function turnBand(group: CubeGroup, layers?: readonly number[]) {
  const { order, instancedRenderer: r } = group.cube;
  const lo = layers?.[0] ?? group.layer;
  const hi = layers?.[layers.length - 1] ?? group.layer;
  const inner = lo > 0 && hi < order - 1;
  // A wide turn has only one exposed shoulder. Its working seam can
  // still run on an inner track, even though the whole face is moving.
  const edge = lo === 0 ? hi + 1 : lo;
  const deep = inner || (edge > 1 && edge < order - 1);
  const response = (deep && r.innerTurnResponse) || r.turnResponse!;
  const seams: Seam[] = [];
  const add = (index: number, sign: number) => {
    const shape = r.turnOutline;
    const border = r.sliceModel ? r.sliceModel.boundary(index) * order
      : shape && order === 3 ? Math.sign(index - 1.5) * shape.cut * order / (2 * shape.half)
      : index - order / 2;
    seams.push({ sign, border: sign * border });
  };
  if (lo > 0) add(lo, 1);
  if (hi < order - 1) add(hi + 1, -1);
  // Put the driving shoulder first. Slice notation is oriented from
  // the nearer face, with the centre M/E like L/D, and S like F.
  const side = Math.sign(lo + hi - (order - 1)) || (group.axis === 'z' ? 1 : -1);
  if (inner && side < 0) seams.reverse();
  return { lo, hi, inner, deep, seams, response };
}

export type TurnBand = ReturnType<typeof turnBand>;
export type Contact = { a: Seam; b: Seam; reverse: boolean; lift: number };

/** The driving junction sets the directional cutting limit. On an
 * inner strip the opposite shoulder yields as its neighbour lifts.
 * Treating it as another veto would make every turn a reverse cut.
 * All one, two or four junctions contribute to the visible clearance. */
export function crossing(a: TurnBand, b: TurnBand, offset: number, distance: number) {
  const contacts: Contact[] = [];
  const pair = a.deep !== b.deep ? 'mixed'
    : a.deep && !a.inner && !b.inner ? 'wide' : undefined;
  let limit = Infinity, sweep = 0, load = 0, allowed = true;
  for (const first of a.seams) {
    for (const second of b.seams) {
      const u = first.sign * offset, v = second.sign * distance;
      const p = a.response.cut(u, v, pair);
      const q = b.response === a.response ? p : b.response.cut(u, v, pair);
      if (!contacts.length) {
        allowed = p.allowed && q.allowed;
        limit = Math.min(p.limit, q.limit);
        sweep = (p.sweep + q.sweep) / 2;
        load = (p.load + q.load) / 2;
      }
      contacts.push({ a: first, b: second, reverse: p.reverse, lift: (p.lift + q.lift) / 2 });
    }
  }
  return { band: a, contacts, allowed, limit, sweep, load, offset, direction: Math.sign(distance) };
}

export type Crossing = ReturnType<typeof crossing> & { error: number };

/** Parallel layers may still be settling at different speeds. The common
 * incoming turn must clear all of them without adding their travel. */
export function contactPlan(paths: Crossing[], held: boolean) {
  return {
    paths,
    allowed: paths.every(c => c.allowed),
    load: Math.min(1.5, Math.max(...paths.map(c => c.load))),
    sweep: Math.max(...paths.map(c => c.sweep)),
    takeup: !held ? 0 : paths.some(c => c.contacts[0].reverse) ? .16 : .08,
  };
}
export type ContactPlan = ReturnType<typeof contactPlan>;
