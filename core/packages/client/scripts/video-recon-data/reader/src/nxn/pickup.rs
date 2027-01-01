use super::*;

#[derive(Clone, Copy)]
struct Sample {
    j: usize,
    best: f32,
    v: [f32; 6],
}

struct Grid {
    p: Pose,
    obs: Vec<Sample>,
    mass: f32,
    ideal: f32,
}

#[derive(Clone, Copy)]
struct Trial {
    score: f32,
    start: usize,
    root: usize,
    path: [i32; 3],
    board: Board,
    pose: Pose,
    fit: Match,
}

struct GapSearch<'a> {
    g: &'a Geometry,
    ops: &'a [i32],
    look: Vec<(&'a Grid, f32)>,
    depth: usize,
    start: usize,
    root: usize,
    previous: f32,
}

impl GapSearch<'_> {
    fn visit(&self, i: usize, board: &Board, mut path: [i32; 3], found: &mut Vec<Trial>) {
        if i < self.depth {
            for &op in self.ops {
                let b = &self.g.op[op as usize];
                if i > 0 {
                    let a = &self.g.op[path[i - 1] as usize];
                    if a.axis == b.axis && a.mask == b.mask {
                        continue;
                    }
                }
                path[i] = op;
                self.visit(i + 1, &b.apply(board, self.g.count), path, found);
            }
            return;
        }
        for &(q, cost) in &self.look {
            let mut budget = q.ideal - 0.865 * q.mass;
            if budget < 0.0 {
                continue;
            }
            for o in &q.obs {
                budget -= o.best - o.v[board[o.j] as usize];
                if budget < 0.0 {
                    break;
                }
            }
            if budget < 0.0 {
                continue;
            }
            let score = (0.435 * q.mass + budget) * 1.56 - cost - 0.67 * self.depth as f32
                + self.previous.clamp(-3.0, 2.0);
            if found.len() >= 128 && score < found.last().unwrap().score {
                continue;
            }
            found.push(Trial {
                score,
                start: self.start,
                root: self.root,
                path,
                board: *board,
                pose: q.p,
                fit: Match::default(),
            });
            if found.len() >= 256 {
                rank_all(found, |a, b| a.score > b.score);
                found.truncate(128);
            }
        }
    }
}

// Preserve alternatives across discontinuities in the measured sticker
// grid. Try simple turns only from a well supported board before the break.
pub(crate) fn pickup_gap(
    g: &Geometry,
    im: &FieldMap,
    h: &mut [Vec<PathNode>],
    dt: f32,
    log: &mut dyn Write,
) -> R<()> {
    let t = h.len() - 1;
    if t < 4 || g.n != 4 || dt < 2.4 || h[t][0].observed.ratio() > 0.73 {
        return Ok(());
    }
    let pos = g.proposals.partition_point(|(id, _)| *id < im.id);
    let Some((id, poses)) = g.proposals.get(pos) else {
        return Ok(());
    };
    if *id != im.id || poses.is_empty() {
        return Ok(());
    }
    let mut tests = Vec::new();
    for &base in poses.iter().take(8) {
        for r in &g.rot {
            let p = r.rotated(base);
            let s = Surface {
                p,
                frame: im.id,
                fit: 1.0,
                ..Surface::default()
            };
            let v = read_surface(g, &s, im);
            let mut q = Grid {
                p,
                obs: Vec::new(),
                mass: 0.0,
                ideal: 0.0,
            };
            for (j, &a) in v[..g.count].iter().enumerate() {
                let hi = a.iter().copied().fold(f32::NEG_INFINITY, f32::max);
                if hi < 0.075 {
                    continue;
                }
                q.ideal += hi;
                q.mass += a[0] + a[2] + a[3] + a[5] + (a[1] + a[4]) / 1.13;
                q.obs.push(Sample { j, best: hi, v: a });
            }
            if q.ideal < 10.0 || q.ideal < 0.82 * q.mass || q.obs.len() < 12 {
                continue;
            }
            rank_all(&mut q.obs, |a, b| a.best > b.best);
            tests.push(q);
        }
    }
    if tests.is_empty() {
        return Ok(());
    }
    let mut ops = Vec::new();
    for (j, op) in g.op.iter().enumerate() {
        if matches!(op.mask, 1 | 8 | 12) {
            ops.push(j as i32);
        }
    }
    let mut found = Vec::new();
    for depth in 2..=3 {
        let start = t - depth;
        let mut roots: Vec<usize> = Vec::new();
        // Trace surviving hypotheses back across the break. This includes
        // delayed corrections and excludes prefixes already discarded.
        let anchor = t - 1;
        for (a, node) in h[anchor].iter().enumerate() {
            if node.total < -1.25 {
                continue;
            }
            let mut at = a;
            for k in (start + 1..=anchor).rev() {
                at = h[k][at].parent as usize;
            }
            let candidate = &h[start][at];
            if candidate.observed.ratio() < 0.6
                || candidate.observed.mass < 7.0
                || roots.iter().any(|&r| h[start][r].board == candidate.board)
            {
                continue;
            }
            roots.push(at);
            if roots.len() >= 3 {
                break;
            }
        }
        for root in roots {
            let prev = &h[start][root];
            let mut look = Vec::new();
            for q in &tests {
                let a = q.p.angle(&prev.p);
                if q.p.change(&prev.p) > 0.24 || q.p.travel(&prev.p) > 5.0 {
                    continue;
                }
                look.push((q, 0.62 * a + 0.25 * q.p.travel(&prev.p)));
            }
            if look.is_empty() {
                continue;
            }
            let search = GapSearch {
                g,
                ops: &ops,
                look,
                depth,
                start,
                root,
                previous: prev.total,
            };
            search.visit(0, &prev.board, [-1; 3], &mut found);
        }
    }
    if found.is_empty() {
        return Ok(());
    }
    for a in &mut found {
        let pr = Projection::new(g, im, &a.board);
        let mut e = Estimate {
            p: a.pose,
            ..Estimate::default()
        };
        let pen = Penalty {
            prior: a.pose,
            position: 3.0,
            rotation: 2.0,
            scale: 25.0,
            ..Penalty::default()
        };
        refine(&pr, &mut e, &pen, 3, 0.75, 0.37);
        a.pose = e.p;
        a.fit = e.quality;
        a.score += e.quality.score();
    }
    rank_all(&mut found, |a, b| a.score > b.score);
    let mut added = 0;
    let lead = h[t][0].observed.ratio();
    for q in &found {
        if added >= 20 || q.score < found[0].score - 5.0 {
            break;
        }
        if q.fit.ratio() < 0.88 || q.fit.mass < 10.0 {
            continue;
        }
        if h[t]
            .iter()
            .any(|v| v.board == q.board && v.p.distance(&q.pose) < 0.12)
        {
            continue;
        }
        let mut prev = q.root;
        write!(
            log,
            "{} gap {} root {} fit {} -> {} rank {}",
            im.id,
            t - q.start,
            q.root,
            fmt_float(lead),
            fmt_float(q.fit.ratio()),
            fmt_float(q.score)
        )
        .map_err(err)?;
        for j in q.start + 1..=t {
            let mut n = h[j - 1][prev];
            n.parent = prev as i32;
            n.action = q.path[j - q.start - 1];
            n.last = n.action;
            let op = &g.op[n.action as usize];
            n.board = op.apply(&n.board, g.count);
            n.steps += 1;
            n.age = 0;
            write!(log, " {}", op.label).map_err(err)?;
            n.angle = 0.0;
            n.speed = 0.0;
            n.cut = -1;
            n.prev = n.p;
            n.observed = Match::default();
            n.p = h[j][0].p;
            if j == t {
                n.p = q.pose;
                n.prev = q.pose;
                n.observed = q.fit;
                n.total = (6.0 * (q.fit.ratio() - lead) - 0.55 + 0.72 * (q.score - found[0].score))
                    .clamp(-5.0, 3.0);
            }
            prev = h[j].len();
            h[j].push(n);
        }
        writeln!(log).map_err(err)?;
        added += 1;
    }
    Ok(())
}

#[derive(Clone, Copy)]
pub(crate) struct PickupChange {
    pub(crate) i: usize,
    pub(crate) op: i32,
    pub(crate) append: bool,
}

#[derive(Clone, Copy)]
pub(crate) struct PickupSuggestion {
    pub(crate) a: PickupChange,
    pub(crate) b: PickupChange,
    pub(crate) gain: f32,
    pub(crate) result: Board,
}

// Two bounded edits at measured turns. Completing the reduction gives a
// physical checkpoint independent of the solving method or previous attempts.
pub(crate) fn pickup_pairs(
    g: &Geometry,
    seq: &[Observation],
    n: usize,
) -> R<Vec<PickupSuggestion>> {
    // Pickup is a four-layer mode. The quick centre and paired-edge check
    // below uses the 96 facelet indices of that geometry.
    if g.n != 4 {
        return Err("Pickup requires a four-layer scramble".into());
    }
    let mut inverse = vec![[0usize; 96]; g.op.len()];
    for (k, op) in g.op.iter().enumerate() {
        for l in 0..96 {
            inverse[k][op.to[l] as usize] = l;
        }
    }
    let mut out = Vec::new();
    let first = n.saturating_sub(22).max(1);
    let mut index = vec![[0usize; 96]; n - first + 1];
    let mut changes = vec![Vec::new(); n - first + 1];
    let result = |before: &Board, c: PickupChange| {
        if c.append {
            apply_op(g, &apply_op(g, before, seq[c.i].op), c.op)
        } else {
            apply_op(g, before, c.op)
        }
    };
    for j in (first..=n).rev() {
        // Trace each final facelet to its index immediately after turn j.
        index[j - first] = if j == n {
            std::array::from_fn(|i| i)
        } else {
            let inv = &inverse[seq[j + 1].op as usize];
            index[j + 1 - first].map(|k| inv[k])
        };
        let x = seq[j].op as usize;
        let c = &mut changes[j - first];
        c.push(PickupChange {
            i: j,
            op: -1,
            append: false,
        });
        for (l, op) in g.op.iter().enumerate() {
            if op.axis != g.op[x].axis {
                continue;
            }
            if l != x {
                c.push(PickupChange {
                    i: j,
                    op: l as i32,
                    append: false,
                });
            }
            if seq[j].end > seq[j].frame && g.op[x].mask != op.mask {
                c.push(PickupChange {
                    i: j,
                    op: l as i32,
                    append: true,
                });
            }
        }
    }
    let error = |b: &Board, j: usize| {
        let z = &seq[j];
        (score(&z.v, b, g.count) - score(&z.v, &z.board, g.count)) / z.count.max(1) as f32
    };
    for i in first..n {
        for &a in &changes[i - first] {
            let mut b = result(&seq[i - 1].board, a);
            let mut cost = error(&b, i);
            for j in i + 1..=n {
                if cost < -12.0 {
                    break;
                }
                let m = &index[j - first];
                let v = apply_op(g, &b, seq[j].op);
                for &z in &changes[j - first] {
                    let choice = if z.append { &v } else { &b };
                    let check = |k: usize| {
                        if z.op < 0 {
                            choice[m[k]]
                        } else {
                            choice[inverse[z.op as usize][m[k]]]
                        }
                    };
                    let good = (0..96).step_by(16).all(|f| {
                        check(f + 5) == check(f + 6)
                            && check(f + 5) == check(f + 9)
                            && check(f + 5) == check(f + 10)
                            && check(f + 1) == check(f + 2)
                            && check(f + 4) == check(f + 8)
                            && check(f + 7) == check(f + 11)
                            && check(f + 13) == check(f + 14)
                    });
                    if !good {
                        continue;
                    }
                    let mut q = result(&b, z);
                    let appends = i32::from(a.append) + i32::from(z.append);
                    let mut gain = cost + error(&q, j) - 0.45 * appends as f32;
                    for k in j + 1..=n {
                        q = apply_op(g, &q, seq[k].op);
                        gain += error(&q, k);
                    }
                    if g.paired(&q) != 24 {
                        return Err("invalid reduction".into());
                    }
                    out.push(PickupSuggestion {
                        a,
                        b: z,
                        gain,
                        result: q,
                    });
                }
                b = v;
                cost += error(&b, j);
            }
        }
    }
    rank_all(&mut out, |a, b| a.gain > b.gain);
    Ok(out)
}
