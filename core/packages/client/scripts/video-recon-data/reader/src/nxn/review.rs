use super::*;

// Each visible sticker votes for one of six colours. The fitted surface
// determines the measurements independently of the hypothesised board.
pub(crate) type Votes = [[f32; 6]; MAX];

#[derive(Clone, Copy)]
pub(crate) struct Surface {
    pub(crate) p: Pose,
    pub(crate) cut: i32,
    pub(crate) op: i32,
    pub(crate) frame: i32,
    pub(crate) angle: f32,
    // Preserve the measured fit in a path record. Sticker votes use only
    // the fitted pose, independent of this path's colour agreement.
    #[allow(dead_code)]
    pub(crate) fit: f32,
}

impl Default for Surface {
    fn default() -> Self {
        Self {
            p: Pose::default(),
            cut: -1,
            op: -1,
            frame: 0,
            angle: 0.,
            fit: 0.,
        }
    }
}

impl Surface {
    // The probe resolves the move token. Photometry only needs the geometry.
    pub(crate) fn read_path<'a>(
        words: &mut std::str::SplitWhitespace<'a>,
    ) -> Option<(Self, &'a str)> {
        let frame = words.next()?.parse().ok()?;
        let token = words.next()?;
        let fit = words.next()?.parse().ok()?;
        let _mass: f32 = words.next()?.parse().ok()?;
        let _weight: f32 = words.next()?.parse().ok()?;
        let cut = words.next()?.parse().ok()?;
        let angle = words.next()?.parse().ok()?;
        let p = Pose::read(words).ok()?;
        let _colors = words.next()?;
        Some((
            Self {
                p,
                cut,
                op: -1,
                frame,
                angle,
                fit,
            },
            token,
        ))
    }
}

pub(crate) fn read_surface(g: &Geometry, s: &Surface, image: &FieldMap) -> Votes {
    let c = &g.cuts[s.cut.max(0) as usize];
    let cast = if s.cut < 0 {
        s.p
    } else {
        spin(s.p, c.axis, s.angle)
    };
    let before = ReadPose::new(g, s.p, 0.335);
    let after = ReadPose::new(g, cast, 0.335);
    let mut votes = [[0.; 6]; MAX];
    for (j, row) in votes[..g.count].iter_mut().enumerate() {
        let cell = &g.slots[j];
        let face = j / (g.n * g.n);
        let turned = s.cut >= 0 && c.mask & (1 << cell.layer[c.axis as usize]) != 0;
        let rp = if turned { &after } else { &before };
        if rp.facing[face] < 0.17 {
            continue;
        }
        let p = if turned { &cast } else { &s.p };
        let f = p.s / (1. - p.f * dot(p.t, cell.pos));
        let x = p.x + f * dot(p.r, cell.pos);
        let y = p.y - f * dot(p.u, cell.pos);
        for (k, vote) in row.iter_mut().enumerate() {
            *vote = image.tap(x, y, rp.radius[face], k, rp.weight[face]).gain;
        }
    }
    votes
}

pub(crate) fn score(values: &Votes, b: &Board, count: usize) -> f32 {
    let mut result = 0.;
    for i in 0..count {
        result += values[i][b[i] as usize];
    }
    result
}

pub(crate) fn apply_op(g: &Geometry, src: &Board, op: i32) -> Board {
    if op < 0 {
        *src
    } else {
        g.op[op as usize].apply(src, g.count)
    }
}

#[derive(Clone)]
pub(crate) struct Observation {
    pub(crate) op: i32,
    pub(crate) frame: i32,
    pub(crate) end: i32,
    pub(crate) v: Votes,
    pub(crate) count: i32,
    pub(crate) board: Board,
}

impl Default for Observation {
    fn default() -> Self {
        Self {
            op: -1,
            frame: 0,
            end: 0,
            v: [[0.; 6]; MAX],
            count: 0,
            board: [0; MAX],
        }
    }
}

// Transport later observations back through a sticker permutation. Each
// earlier turn then needs just one pass over the accumulated evidence.
pub(crate) fn accumulate(target: &mut Votes, source: &Votes, g: &Geometry, op: i32, weight: f32) {
    for (j, row) in target[..g.count].iter_mut().enumerate() {
        let previous = &source[if op < 0 {
            j
        } else {
            g.op[op as usize].to[j] as usize
        }];
        for c in 0..6 {
            row[c] += weight * previous[c];
        }
    }
}

// Enumerate alternate splits of a returning pair. Shared by the short
// online lookahead and the longer held-out sticker review.
pub(crate) fn closing_widths(
    g: &Geometry,
    left: &Mapping,
    right: &Mapping,
    mut offer: impl FnMut(i32, i32),
) {
    if left.axis != right.axis || left.turn.abs() != 1 || right.turn.abs() != 1 {
        return;
    }
    let full = (1 << g.n) - 1;
    let inverse = left.mask == right.mask && left.turn == -right.turn;
    let complement = left.mask ^ right.mask == full && left.turn == right.turn;
    if !inverse && !complement {
        return;
    }
    for cut in &g.cuts {
        if cut.axis != left.axis
            || !cut.outside
            || cut.mask == left.mask
            || (cut.mask ^ left.mask) & 1 != 0
        {
            continue;
        }
        let z = if inverse {
            cut.index(right.turn)
        } else {
            g.cuts
                .iter()
                .find(|other| other.axis == right.axis && other.mask ^ cut.mask == full)
                .map_or(-1, |other| other.index(right.turn))
        };
        if z >= 0 {
            offer(cut.index(left.turn), z);
        }
    }
}

#[derive(Clone, Copy)]
pub(crate) struct Fix {
    pub(crate) gain: f32,
    pub(crate) start: i32,
    pub(crate) end: i32,
    pub(crate) op: i32,
    pub(crate) op2: i32,
    #[allow(dead_code)] // Distinguishes an offered correction from an empty Fix.
    pub(crate) changed: bool,
    pub(crate) insert: bool,
}

impl Default for Fix {
    fn default() -> Self {
        Self {
            gain: 0.,
            start: -1,
            end: -1,
            op: -1,
            op2: -1,
            changed: false,
            insert: false,
        }
    }
}

impl Fix {
    fn offer(
        out: &mut Vec<Self>,
        gain: f32,
        start: i32,
        end: i32,
        op: i32,
        op2: i32,
        insert: bool,
    ) {
        if gain > 0. {
            out.push(Self {
                gain,
                start,
                end,
                op,
                op2,
                changed: true,
                insert,
            });
        }
    }
}

pub(crate) struct Recheck<'g> {
    pub(crate) g: &'g Geometry,
    pub(crate) initial: Board,
    pub(crate) states: Vec<Observation>,
    pub(crate) dir: i32,
    #[allow(dead_code)] // Original start frame, also retained in a partial recheck.
    pub(crate) first: i32,
    pub(crate) fps: f32,
}

impl<'g> Recheck<'g> {
    pub(crate) fn new(g: &'g Geometry, start: Board, first: i32, dir: i32, fps: f32) -> Self {
        Self {
            g,
            initial: start,
            states: Vec::new(),
            dir,
            first,
            fps,
        }
    }

    pub(crate) fn add(&mut self, s: &Surface, image: &FieldMap) {
        if self.states.is_empty() || s.op >= 0 {
            let before = self
                .states
                .last()
                .map_or(&self.initial, |state| &state.board);
            let board = apply_op(self.g, before, s.op);
            self.states.push(Observation {
                op: s.op,
                frame: s.frame,
                end: s.frame,
                board,
                ..Observation::default()
            });
        }
        let d = self.states.last_mut().unwrap();
        d.count += 1;
        d.end = s.frame;
        let v = read_surface(self.g, s, image);
        let frame_weight = 1. - 0.75 * 1f32.min(sq(s.angle / 0.73));
        accumulate(&mut d.v, &v, self.g, -1, frame_weight);
    }

    pub(crate) fn paired_board(&self, first_turn: i32, last_turn: i32, a: i32, z: i32) -> Board {
        let mut b = apply_op(self.g, &self.states[(first_turn - 1) as usize].board, a);
        for k in first_turn + 1..last_turn {
            b = apply_op(self.g, &b, self.states[k as usize].op);
        }
        apply_op(self.g, &b, z)
    }

    // Looking down a turning axis can hide the same inner layer twice.
    // Keep all intervening moves and score both new widths together.
    fn width_options(
        &self,
        out: &mut Vec<Fix>,
        i: i32,
        lookback: i32,
        marginal: &Votes,
        baseline: f32,
    ) {
        let g = self.g;
        let here = &self.states[i as usize];
        let u = &g.op[here.op as usize];
        if u.turn.abs() != 1 {
            return;
        }
        let mut offer = |j, a, z| {
            if a < 0 || z < 0 {
                return;
            }
            let b = self.paired_board(j, i, a, z);
            if b == here.board {
                return;
            }
            let delta = score(marginal, &b, g.count) - baseline - 0.65;
            Fix::offer(out, delta, j, i, a, z, false);
        };
        let mut neighbour = -1;
        for j in (1..i).rev() {
            let state = &self.states[j as usize];
            let v = &g.op[state.op as usize];
            if v.axis != u.axis {
                continue;
            }
            if v.turn.abs() != 1
                || (self.dir * (here.frame - state.frame)) as f32 > lookback as f32 / 3.
            {
                break;
            }
            neighbour = j;
            for layer in 1..g.n - 1 {
                // Moving a boundary by one layer must preserve its net turn.
                let bit = 1 << layer;
                let signed = |m: &Mapping| if m.mask & bit != 0 { m.turn } else { -m.turn };
                if signed(u) + signed(v) != 0 {
                    continue;
                }
                let (mut a, mut z) = (-1, -1);
                for cut in &g.cuts {
                    if cut.axis != u.axis {
                        continue;
                    }
                    if cut.mask == u.mask ^ bit {
                        z = cut.index(u.turn);
                    }
                    if cut.mask == v.mask ^ bit {
                        a = cut.index(v.turn);
                    }
                }
                offer(j, a, z);
            }
            break;
        }
        // A seven-layer return can hide several inner layers, even with
        // another turn on the same axis in between.
        if g.n != 7 || u.mask & (1 | (1 << (g.n - 1))) == 0 {
            return;
        }
        for j in ((i - 15).max(1)..=i - 2).rev() {
            let state = &self.states[j as usize];
            if (self.dir * (here.frame - state.frame)) as f32 > 0.65 * lookback as f32 {
                break;
            }
            let v = &g.op[state.op as usize];
            closing_widths(g, v, u, |a, z| {
                if j != neighbour || (g.op[a as usize].mask ^ v.mask).count_ones() != 1 {
                    offer(j, a, z);
                }
            });
        }
    }

    pub(crate) fn options(
        &self,
        stop: i32,
        lookback: i32,
        pairs: bool,
        paired_widths: bool,
    ) -> Vec<Fix> {
        let g = self.g;
        let mut out = Vec::new();
        let mut marginal = [[0.; 6]; MAX];
        for i in (0..=stop).rev() {
            let here = &self.states[i as usize];
            if self.dir * (self.states[stop as usize].end - here.frame) > lookback {
                break;
            }
            // Count a long pause once. Inserting a hidden move carries a
            // larger penalty than correcting a detected turn.
            if i < stop && self.dir * (here.end - here.frame) >= 3 {
                let baseline = score(&marginal, &here.board, g.count);
                for (k, op) in g.op.iter().enumerate() {
                    let b = apply_op(g, &here.board, k as i32);
                    let gain = score(&marginal, &b, g.count)
                        - baseline
                        - if op.turn.abs() == 2 { 2.1 } else { 1.55 };
                    Fix::offer(&mut out, gain, i, i, k as i32, -1, true);
                }
            }
            let scale = 1. / (0.048 * self.fps).max(here.count as f32 * 0.76);
            accumulate(&mut marginal, &here.v, g, -1, scale);
            if i == 0 {
                continue;
            }
            let before = &self.states[i as usize - 1].board;
            let baseline = score(&marginal, &here.board, g.count);
            for op in -1..g.op.len() as i32 {
                if op == here.op {
                    continue;
                }
                let b = apply_op(g, before, op);
                let delta = score(&marginal, &b, g.count) - baseline;
                Fix::offer(&mut out, delta, i, i, op, -1, false);
            }
            if paired_widths {
                self.width_options(&mut out, i, lookback, &marginal, baseline);
            }
            // A single visible face may hide the boundary between two turns.
            if pairs {
                let u = &g.op[here.op as usize];
                for (k, v) in g.op.iter().enumerate() {
                    if u.axis != v.axis || v.turn.abs() == 2 {
                        continue;
                    }
                    let mid = apply_op(g, before, k as i32);
                    for (l, w) in g.op.iter().enumerate() {
                        if w.axis == v.axis {
                            continue;
                        }
                        let b = apply_op(g, &mid, l as i32);
                        let delta = score(&marginal, &b, g.count) - baseline - 1.4;
                        Fix::offer(&mut out, delta, i, i, k as i32, l as i32, false);
                    }
                }
            }
            for j in (i - 2).max(1)..i {
                let state = &self.states[j as usize];
                if (self.dir * (here.frame - state.frame)) as f32 > self.fps * 0.16 {
                    continue;
                }
                let src = &self.states[j as usize - 1].board;
                for k in -1..g.op.len() as i32 {
                    let b = apply_op(g, src, k);
                    let delta = score(&marginal, &b, g.count) - baseline - 0.55 * (i - j) as f32;
                    Fix::offer(&mut out, delta, j, i, k, -1, false);
                }
            }
            let mut previous = [[0.; 6]; MAX];
            accumulate(&mut previous, &marginal, g, here.op, 1.);
            marginal = previous;
        }
        rank_all(&mut out, |a, b| a.gain > b.gain);
        out
    }
}
