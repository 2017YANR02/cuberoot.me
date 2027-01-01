//! A slice and its return can both omit the same outer layer and leave
//! all later stickers unchanged. Check the two seams against optical flow
//! from both ends of the pair, independently of sticker colours.
use super::*;

#[derive(Clone, Copy)]
pub(crate) struct WidthEvidence {
    pub(crate) frame: i32,
    pub(crate) together: i32,
    pub(crate) apart: i32,
}

impl Default for WidthEvidence {
    fn default() -> Self {
        Self {
            frame: -1,
            together: 0,
            apart: 0,
        }
    }
}

#[derive(Clone, Copy)]
pub(crate) struct WidthPair {
    // Surface indices in playback order.
    pub(crate) first: i32,
    pub(crate) second: i32,
    pub(crate) first_op: i32,
    pub(crate) second_op: i32,
    pub(crate) entry: WidthEvidence,
    pub(crate) exit: WidthEvidence,
}

#[derive(Default)]
struct Seam {
    together: [i32; 2],
    apart: [i32; 2],
}

// Relative displacement cancels camera translation. A seam inside a
// rigid slab should stay closed while its other edge turns.
fn measure(g: &Geometry, s: &Surface, prior: &MotionPrior, support: f32, begin: usize) -> Seam {
    let mut out = Seam::default();
    let c = &g.cuts[s.cut as usize];
    let base = &s.p;
    let corner = &g.slots[begin];
    if corner.face == c.axis || corner.sign * base.t[corner.face as usize] < 0.55 {
        return out;
    }
    let twist = spin(*base, c.axis, s.angle);
    let pitch = 3. * base.s / (g.n as f32 + 2. * (g.ratio - 1.));
    let axis = c.axis as usize;
    let end = begin + g.n * g.n;
    let mut stride = if corner.layer[axis] == g.slots[begin + 1].layer[axis] {
        g.n as i32
    } else {
        1
    };
    if corner.layer[axis] != 0 {
        stride = -stride;
    }
    let project = |p: &Pose, v: V| {
        let k = p.s / (1. - p.f * dot(p.t, v));
        (p.x + k * dot(p.r, v), p.y - k * dot(p.u, v))
    };
    for j in begin..end {
        let cell = &g.slots[j];
        if c.mask & (1 << cell.layer[axis]) == 0 {
            continue;
        }
        let obs = &prior.cells[j];
        if obs.w < 0.32 * support {
            continue;
        }
        let (x, y) = project(base, cell.pos);
        let (u, v) = project(&twist, cell.pos);
        let distance = sq(u - x) + sq(v - y);
        if distance < sq(0.5 * pitch) {
            continue;
        }
        for (edge, offset) in [-stride, stride].into_iter().enumerate() {
            let k = j as i32 + offset;
            if k < begin as i32 || k >= end as i32 {
                continue;
            }
            let k = k as usize;
            if c.mask & (1 << g.slots[k].layer[axis]) != 0 {
                continue;
            }
            let other = &prior.cells[k];
            if other.w < 0.32 * support {
                continue;
            }
            let (r, t) = project(base, g.slots[k].pos);
            let dx = obs.x - other.x - (x - r);
            let dy = obs.y - other.y - (y - t);
            let ratio = (dx * (u - x) + dy * (v - y)) / distance;
            out.together[edge] +=
                i32::from(sq(dx) + sq(dy) < (0.06 * distance).min(sq(0.27 * pitch)));
            out.apart[edge] += i32::from(ratio > 0.30);
        }
    }
    out
}

fn extend(g: &Geometry, op: &Mapping, edge: usize) -> i32 {
    let mask = op.mask | (1 << if edge == 1 { g.n - 1 } else { 0 });
    if op.mask & (1 << if edge == 1 { g.n - 2 } else { 1 }) == 0 {
        return -1;
    }
    g.cuts
        .iter()
        .find(|c| c.axis == op.axis && c.mask == mask)
        .map_or(-1, |c| c.index(op.turn))
}

// Approach the first stroke from the start and the second from the end.
// A previous pose which already assumes a seam would bias the velocity
// estimate, so the two neighbouring layers must start aligned.
fn onset(
    g: &Geometry,
    flow: &mut FlowMap,
    path: &[Surface],
    k: i32,
    dir: i32,
    side: usize,
) -> R<WidthEvidence> {
    let mut best = WidthEvidence::default();
    let op = &g.op[path[k as usize].op as usize];
    let step = if path[0].frame > path[path.len() - 1].frame {
        -dir
    } else {
        dir
    };
    // The crossing frame already lies on the new side of a quarter turn.
    // Only include it when reading backwards from the end of this stroke.
    let mut t = if dir > 0 { k - 1 } else { k };
    while t > 0 && t + 1 < path.len() as i32 {
        let s = &path[t as usize];
        if t != k && s.op >= 0 || s.cut < 0 {
            break;
        }
        t -= dir;
        let prev = &path[t as usize];
        let c = &g.cuts[s.cut as usize];
        if c.axis != op.axis || c.mask != op.mask || s.angle * op.turn as f32 * dir as f32 <= 0. {
            break;
        }
        if s.angle.abs() < 0.10 || s.frame - prev.frame != step {
            continue;
        }
        let range = flow.first..=flow.last;
        if !range.contains(&s.frame) || !range.contains(&prev.frame) {
            continue;
        }
        if prev.cut >= 0 {
            let old = &g.cuts[prev.cut as usize];
            let pair_mask = if side == 1 { 3 << (g.n - 2) } else { 3 };
            let overlap = old.mask & pair_mask;
            if old.axis != op.axis || (overlap != 0 && overlap != pair_mask) {
                continue;
            }
        }
        flow.load(s.frame, step < 0)?;
        let mut prior = MotionPrior::default();
        prior.predict(g, flow, prev.p, prev.cut, prev.angle);
        for f in 0..6 {
            let m = measure(g, s, &prior, flow.support, f * g.n * g.n);
            if m.apart[1 - side] < 3 {
                continue;
            }
            // A real inner cut has two moving seams.
            if m.apart[side] >= 3 {
                return Ok(WidthEvidence::default());
            }
            let n = m.together[side];
            if n * 2 > g.n as i32 && m.apart[side] == 0 && n > best.together {
                best = WidthEvidence {
                    frame: s.frame,
                    together: n,
                    apart: m.apart[1 - side],
                };
            }
        }
    }
    Ok(best)
}

// Optional post-pass on a single contiguous path. Leave the original beam,
// observations, scores and pass decision untouched.
pub(crate) fn paired_width_proposals(
    g: &Geometry,
    flow: &mut FlowMap,
    path: &[Surface],
) -> R<Vec<WidthPair>> {
    let mut edits = Vec::new();
    if flow.support <= 0. || path.len() < 3 {
        return Ok(edits);
    }
    let step = if path[0].frame > path[path.len() - 1].frame {
        -1
    } else {
        1
    };
    for (i, s) in path.iter().enumerate() {
        if s.op >= g.op.len() as i32
            || s.cut >= g.cuts.len() as i32
            || (i > 0 && s.frame - path[i - 1].frame != step)
        {
            return Ok(edits);
        }
    }
    let outside = 1 | (1 << (g.n - 1));
    let mut first = -1;
    for second in 1..path.len() as i32 {
        if path[second as usize].op < 0 {
            continue;
        }
        let a = first;
        first = second;
        if a < 1 {
            continue;
        }
        let u = &g.op[path[a as usize].op as usize];
        let v = &g.op[path[second as usize].op as usize];
        if u.axis != v.axis
            || u.turn != -v.turn
            || u.turn.abs() != 1
            || (u.mask | v.mask) & outside != 0
        {
            continue;
        }
        let mut options = Vec::new();
        for side in 0..=1 {
            let x = extend(g, u, side);
            let y = extend(g, v, side);
            if x < 0 || y < 0 {
                continue;
            }
            // Require exact equality for every numbered sticker, even for
            // centres of the same colour. No inferred move uses the finish.
            let same = (0..g.count).all(|j| {
                v.to[u.to[j] as usize] == g.op[y as usize].to[g.op[x as usize].to[j] as usize]
            });
            if !same {
                continue;
            }
            let entry = onset(g, flow, path, a, 1, side)?;
            if entry.frame < 0 {
                continue;
            }
            let exit = onset(g, flow, path, second, -1, side)?;
            if exit.frame >= 0 {
                options.push(WidthPair {
                    first: a,
                    second,
                    first_op: x,
                    second_op: y,
                    entry,
                    exit,
                });
            }
        }
        if options.len() == 1 {
            edits.push(options[0]);
            first = -1;
        }
    }
    Ok(edits)
}
