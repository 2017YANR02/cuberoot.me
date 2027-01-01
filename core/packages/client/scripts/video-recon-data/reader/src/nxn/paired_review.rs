//! Incorrect widths may cancel on all but a few stickers. Two unseen,
//! opposite back turns can also surround a visible move. Check the joint
//! hypothesis against disjoint samples and preserve every old parent.
use super::*;

#[derive(Clone, Copy)]
struct Spot {
    slot: u16,
    color: u8,
    weight: f32,
}

struct Mark {
    t: i32,
    id: Perm,
}

struct Change {
    from: i32,
    to: i32,
    a: i32,
    b: i32,
    seed: i32,
}

struct Gap {
    t: i32,
    axis: i32,
    mask: i32,
}

type Folds = [Votes; 2];

#[derive(Default)]
struct Delta {
    gain: [f32; 2],
    support: i32,
    harm: i32,
}

impl Delta {
    fn low(&self) -> f32 {
        self.gain[0].min(self.gain[1])
    }
}

struct PairedReview {
    stride: i32,
    samples: Vec<Vec<Spot>>,
    marks: Vec<Mark>,
}

impl PairedReview {
    // Keep each measurement bound to a projected location. Changing the
    // proposed path changes which sticker occupies that location.
    fn measure(r: &mut RotationSearch<'_, '_>) -> R<Self> {
        let g = r.s.g;
        let stride = ((0.08 * r.fps).round() as i32).max(1);
        let mut samples = vec![Vec::new(); r.size as usize];
        for t in (0..r.size).step_by(stride as usize) {
            let v = r.at(t);
            if v.observed.ratio() < 0.6 {
                continue;
            }
            let surface = Surface {
                p: v.p,
                cut: v.cut,
                op: v.action,
                frame: r.first + t,
                angle: v.angle,
                ..Surface::default()
            };
            r.s.im.load(r.pixels, surface.frame, g)?;
            let votes = read_surface(g, &surface, &r.s.im);
            for (j, ink) in votes[..g.count].iter().enumerate() {
                let best = first_peak(ink);
                if ink[best] > 0.70 {
                    samples[t as usize].push(Spot {
                        slot: j as u16,
                        color: best as u8,
                        weight: ink[best].min(1.0),
                    });
                }
            }
        }
        Ok(Self {
            stride,
            samples,
            marks: Vec::new(),
        })
    }

    fn track(&mut self, r: &RotationSearch<'_, '_>) {
        let g = r.s.g;
        self.marks.clear();
        let mut id: Perm = std::array::from_fn(|i| i as u16);
        for t in 0..r.size {
            let a = r.at(t).action;
            if a < 0 && t > 0 {
                continue;
            }
            if a >= 0 {
                let mut next = [0; MAX];
                for (j, &sticker) in id[..g.count].iter().enumerate() {
                    next[g.op[a as usize].to[j] as usize] = sticker;
                }
                id = next;
            }
            self.marks.push(Mark { t, id });
        }
    }

    fn collect(&self, begin: usize, end: usize, floor: f32) -> Folds {
        let mut both = [[[0.0; 6]; MAX]; 2];
        let stride = self.stride;
        for k in begin..end {
            let m = &self.marks[k];
            let stop = self
                .marks
                .get(k + 1)
                .map_or(self.samples.len() as i32, |next| next.t);
            let begin = (m.t + stride - 1) / stride * stride;
            for t in (begin..stop).step_by(stride as usize) {
                let votes = &mut both[(t / stride % 2) as usize];
                for spot in &self.samples[t as usize] {
                    votes[m.id[spot.slot as usize] as usize][spot.color as usize] += spot.weight;
                }
            }
        }
        // Repeated views of the same sticker supply one witness.
        for fold in &mut both {
            for ink in fold {
                let mass = floor.max(ink.iter().fold(0.0, |sum, &v| sum + v));
                for v in ink {
                    *v /= mass;
                }
            }
        }
        both
    }

    fn diff(
        &self,
        r: &RotationSearch<'_, '_>,
        mark: usize,
        votes: &Folds,
        replacement: &Board,
        threshold: f32,
    ) -> Delta {
        let mut result = Delta::default();
        let m = &self.marks[mark];
        let base = &r.at(m.t).board;
        for j in 0..r.s.g.count {
            if base[j] == replacement[j] {
                continue;
            }
            let mut d = [0.0; 2];
            for k in 0..2 {
                let ink = &votes[k][m.id[j] as usize];
                d[k] = ink[replacement[j] as usize] - ink[base[j] as usize];
                result.gain[k] += d[k];
            }
            result.support += i32::from(d[0].min(d[1]) > threshold);
            result.harm += i32::from(d[0].max(d[1]) < -threshold);
        }
        result
    }

    fn gap(r: &RotationSearch<'_, '_>, a: i32, b: i32) -> Option<Gap> {
        if b - a < r.frames(0.055) || (b - a) as f32 > 0.85 * r.fps {
            return None;
        }
        let mut rest = Vec::new();
        let mut camera: [Vec<f32>; 3] = Default::default();
        for t in a + 1..b {
            let v = r.at(t);
            if v.cut < 0 {
                rest.push(t);
            }
            for (axis, component) in camera.iter_mut().zip(v.p.t) {
                axis.push(component);
            }
        }
        if (rest.len() as f32) < 0.02 * r.fps {
            return None;
        }
        for (k, c) in camera.iter_mut().enumerate() {
            rank_all(c, |a, b| a < b);
            let q = 0.5 * (c[c.len() / 2] + c[(c.len() - 1) / 2]);
            if q.abs() >= 0.85 {
                return Some(Gap {
                    t: rest[rest.len() / 2],
                    axis: k as i32,
                    mask: if q > 0.0 { 1 } else { 1 << (r.s.g.n - 1) },
                });
            }
        }
        None
    }

    // Verify a far-side turn on held-out samples with no partial turn.
    // Reject a regression or an ambiguous face orientation.
    fn confirm(
        &self,
        r: &mut RotationSearch<'_, '_>,
        j: usize,
        mut board: Board,
        after: i32,
    ) -> R<i32> {
        let g = r.s.g;
        let mut good = 0;
        let block = g.n * g.n;
        let mut seed = -1;
        let mut high = 0.0;
        let stop = r.size.min(self.marks[j + 1].t + r.frames(2.3));
        for t in after + 1..stop {
            let v = *r.at(t);
            if v.action >= 0 {
                board = apply_op(g, &board, v.action);
            }
            if v.cut >= 0 {
                continue;
            }
            let mut base = 0;
            while base < g.count && dot(v.p.t, g.slots[base].normal) < 0.80 {
                base += block;
            }
            if base == g.count {
                continue;
            }
            r.s.im.load(r.pixels, r.first + t, g)?;
            let votes = read_surface(
                g,
                &Surface {
                    p: v.p,
                    ..Surface::default()
                },
                &r.s.im,
            );
            let (mut seen, mut old, mut now) = (0_i32, 0_i32, 0_i32);
            let mut other = vec![(0_i32, 0_i32); g.rot.len()];
            let mut quality = 0.0;
            for p in base..base + block {
                let c = &votes[p];
                let hit = first_peak(c);
                if c[hit] < 0.75 {
                    continue;
                }
                quality += c[hit];
                seen += 1;
                let color = hit as u8;
                old += i32::from(color != v.board[p]);
                now += i32::from(color != board[p]);
                for (rotation, errors) in g.rot.iter().zip(&mut other) {
                    let x = rotation.to[p] as usize;
                    errors.0 += i32::from(color != v.board[x]);
                    errors.1 += i32::from(color != board[x]);
                }
            }
            if (seen as f32) < 0.50 * block as f32 || old.min(now) as f32 > 0.12 * seen as f32 {
                continue;
            }
            let clear = g.rot.iter().zip(other).all(|(rotation, (a, b))| {
                rotation.to[base] as usize == base
                    || (a - old).min(b - now) as f32 >= 0.12 * seen as f32
            });
            if !clear {
                continue;
            }
            // All frames can refine the restart pose. Only unseen frames
            // can support or contradict the independent check.
            if t % self.stride != 0 {
                if old < now {
                    return Ok(-1);
                }
                if old - now >= 2 {
                    good += 1;
                }
            }
            if old - now >= 2 {
                let fit = Projection::new(g, &r.s.im, &board).fit(v.p, -1, 0.0, 0.36);
                let prior = if v.observed.mass > 0.0 {
                    v.observed
                } else {
                    Projection::new(g, &r.s.im, &v.board).fit(v.p, -1, 0.0, 0.36)
                };
                quality *= fit.ratio() - prior.ratio();
                if quality > high {
                    high = quality;
                    seed = t;
                }
            }
        }
        Ok(if good >= 3 { seed } else { -1 })
    }

    fn check(
        &self,
        r: &mut RotationSearch<'_, '_>,
        i: usize,
        j: usize,
        stop: usize,
        from: i32,
        to: i32,
        hidden: bool,
        ops: &[(i32, i32)],
    ) -> R<Option<Change>> {
        if ops.is_empty() || stop - j < if hidden { 5 } else { 4 } {
            return Ok(None);
        }
        let g = r.s.g;
        let floor = if hidden { 1.5 } else { 1.2 };
        let middle = self.collect(i, j, floor);
        let later = self.collect(j, stop, floor);
        let (mut high, mut runner) = (0.0_f32, 0.0_f32);
        let mut best = None;
        for &(a, b) in ops {
            let begin = apply_op(g, &r.at(from - 1).board, a);
            let mut end = begin;
            for k in i + 1..j + usize::from(hidden) {
                end = apply_op(g, &end, r.at(self.marks[k].t).action);
            }
            end = apply_op(g, &end, b);
            let mid = self.diff(r, i, &middle, &begin, 0.45);
            let gain = self.diff(r, j, &later, &end, if hidden { 0.40 } else { 0.45 });
            let value = gain.gain[0] + if hidden { 0.0 } else { 0.15 * mid.gain[0] };
            if value > high {
                runner = high;
                high = value;
                best = Some((
                    Change {
                        from,
                        to,
                        a,
                        b,
                        seed: -1,
                    },
                    gain,
                    mid,
                    end,
                ));
            } else {
                runner = runner.max(value);
            }
        }
        let Some((mut change, post, inside, changed)) = best else {
            return Ok(None);
        };
        if hidden {
            if post.low() <= 3.0
                || post.support < 3
                || post.harm as f32 > 0.3 * post.support as f32
                || high - runner <= 2.0
                || inside.low() <= -1.0
            {
                return Ok(None);
            }
            change.seed = self.confirm(r, j, changed, to)?;
            if change.seed < 0 {
                return Ok(None);
            }
        } else if post.low() <= 1.25
            || inside.low() <= -1.4
            || post.support < 2
            || post.harm != 0
            || high - runner <= 0.4
        {
            return Ok(None);
        }
        writeln!(
            r.log,
            "{} paired {} {} {} folds {} {} margin {}",
            r.first + from,
            g.op[change.a as usize].label,
            r.first + to,
            g.op[change.b as usize].label,
            fmt_float(post.gain[0]),
            fmt_float(post.gain[1]),
            fmt_float(high - runner)
        )
        .map_err(err)?;
        Ok(Some(change))
    }

    fn find_pair(
        &self,
        r: &mut RotationSearch<'_, '_>,
        after: i32,
        hidden: bool,
    ) -> R<Option<Change>> {
        let g = r.s.g;
        let n = self.marks.len();
        for i in usize::from(!hidden)..n.saturating_sub(2) {
            let a = self.marks[i].t;
            if a < after {
                continue;
            }
            let mut ops = Vec::new();
            if hidden {
                let b = self.marks[i + 1].t;
                let c = self.marks[i + 2].t;
                let (Some(left), Some(right)) = (Self::gap(r, a, b), Self::gap(r, b, c)) else {
                    continue;
                };
                if left.axis != right.axis
                    || left.mask != right.mask
                    || g.op[r.at(b).action as usize].axis == left.axis
                {
                    continue;
                }
                for cut in &g.cuts {
                    if cut.axis == left.axis && cut.mask == left.mask {
                        ops.push((cut.pos, cut.neg));
                        ops.push((cut.neg, cut.pos));
                    }
                }
                let mut stop = i + 2;
                while stop < n && (self.marks[stop].t as f32) < c as f32 + 3.5 * r.fps {
                    stop += 1;
                }
                if let Some(fix) = self.check(r, i, i + 1, stop, left.t, right.t, true, &ops)? {
                    return Ok(Some(fix));
                }
            } else {
                let u = &g.op[r.at(a).action as usize];
                if u.mask & (1 | (1 << (g.n - 1))) == 0 {
                    continue;
                }
                let mut crossed = false;
                for j in i + 2..n.min(i + 16) {
                    let b = self.marks[j].t;
                    if (b - a) as f32 > 1.8 * r.fps {
                        break;
                    }
                    crossed |= g.op[r.at(self.marks[j - 1].t).action as usize].axis != u.axis;
                    if !crossed {
                        continue;
                    }
                    ops.clear();
                    closing_widths(g, u, &g.op[r.at(b).action as usize], |x, y| {
                        ops.push((x, y))
                    });
                    if ops.is_empty() {
                        continue;
                    }
                    let mut stop = j;
                    while stop < n && (self.marks[stop].t as f32) < b as f32 + 15.0 * r.fps {
                        stop += 1;
                    }
                    if let Some(fix) = self.check(r, i, j, stop, a, b, false, &ops)? {
                        return Ok(Some(fix));
                    }
                }
            }
        }
        Ok(None)
    }

    // Append a fresh replay while retaining the uncorrected path.
    fn append(&self, r: &mut RotationSearch<'_, '_>, change: &Change) -> R<i32> {
        let g = r.s.g;
        let mut rank = r.path[change.from as usize - 1];
        for t in change.from..r.size {
            let mut v = *r.at(t);
            let prior = &r.h[t as usize - 1][rank as usize];
            if t == change.from {
                v.action = change.a;
            }
            if t == change.to {
                v.action = change.b;
            }
            v.parent = rank;
            v.steps = prior.steps + i32::from(v.action >= 0);
            v.age = if v.action >= 0 { 0 } else { prior.age + 1 };
            v.last = if v.action >= 0 { v.action } else { prior.last };
            v.board = apply_op(g, &prior.board, v.action);
            // The old fit described another board. Only grant evidence to
            // poses that were actually measured for this candidate.
            v.observed = Match::default();
            v.weight = 0.0;
            if t == change.seed || !self.samples[t as usize].is_empty() {
                r.s.im.load(r.pixels, r.first + t, g)?;
                v.observed = Projection::new(g, &r.s.im, &v.board).fit(v.p, v.cut, v.angle, 0.36);
            }
            rank = r.h[t as usize].len() as i32;
            r.h[t as usize].push(v);
        }
        r.select(rank);
        Ok(rank)
    }
}

impl RotationSearch<'_, '_> {
    pub(crate) fn paired_review(&mut self, mut winner: i32, barrier: f32) -> R<(i32, i32)> {
        let g = self.s.g;
        if g.n != 7 || self.size < self.frames(2.3) {
            return Ok((-1, -1));
        }
        if self
            .h
            .iter()
            .any(|row| row.len() as i32 + 2 * self.s.width + 6 >= 1024)
        {
            return Ok((-1, -1));
        }
        self.select(winner);
        let mut review = PairedReview::measure(self)?;
        let mut seed = -1;
        for hidden in [false, true] {
            let mut after = 0;
            for _ in 0..3 {
                review.track(self);
                let Some(change) = review.find_pair(self, after, hidden)? else {
                    break;
                };
                winner = review.append(self, &change)?;
                after = change.to + 1;
                let checkpoint = grouped_seed(g, self.h, self.fps, winner);
                if checkpoint.0 >= 0 {
                    return Ok(checkpoint);
                }
                if change.seed >= 0 {
                    seed = change.seed;
                }
            }
        }
        if seed < 0 {
            return Ok((-1, -1));
        }
        writeln!(self.log, "paired seed {}", self.first + seed).map_err(err)?;
        self.log.flush().map_err(err)?;
        add_grouped_branch(
            self.s,
            self.h,
            self.pixels,
            self.first,
            1,
            self.fps,
            barrier,
            self.out,
            (seed, self.path[seed as usize]),
            Phase::Free,
        )
    }
}
