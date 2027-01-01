//! Revisit only paths measured in this invocation. Earlier branches remain
//! available for a same-frame meeting with the independent reverse search.
use super::*;
use std::io::sink;

pub(crate) struct RotationSearch<'a, 's> {
    pub(crate) s: &'a mut Search<'s>,
    pub(crate) h: &'a mut [Vec<PathNode>],
    pub(crate) pixels: &'a mut File,
    pub(crate) first: i32,
    pub(crate) fps: f32,
    pub(crate) log: &'a mut dyn Write,
    pub(crate) out: &'a str,
    pub(crate) path: Vec<i32>,
    pub(crate) size: i32,
}

struct Peak {
    t: i32,
    axis: i32,
    sign: i32,
    loss: f32,
}

struct Stall {
    t: i32,
    axis: i32,
    sign: i32,
    onset: i32,
}

struct Start {
    gain: f32,
    t: i32,
    node: PathNode,
}

// Ties retain the first sample, as for std::max_element.
pub(crate) fn first_peak(values: &[f32]) -> usize {
    let mut best = 0;
    for i in 1..values.len() {
        if values[i] > values[best] {
            best = i;
        }
    }
    best
}

fn prior(pose: Pose, angle: f32) -> Penalty {
    Penalty {
        prior: pose,
        origin: angle,
        position: 1.0,
        rotation: 1.0,
        scale: 6.0,
        ..Penalty::default()
    }
}

impl<'a, 's> RotationSearch<'a, 's> {
    pub(crate) fn new(
        s: &'a mut Search<'s>,
        h: &'a mut [Vec<PathNode>],
        pixels: &'a mut File,
        first: i32,
        fps: f32,
        log: &'a mut dyn Write,
        out: &'a str,
    ) -> Self {
        let size = h.len() as i32;
        Self {
            s,
            h,
            pixels,
            first,
            fps,
            log,
            out,
            path: Vec::new(),
            size,
        }
    }

    pub(crate) fn frames(&self, seconds: f32) -> i32 {
        3.max((self.fps * seconds).round() as i32)
    }

    pub(crate) fn at(&self, t: i32) -> &PathNode {
        &self.h[t as usize][self.path[t as usize] as usize]
    }

    pub(crate) fn select(&mut self, winner: i32) {
        self.path = path_indices(self.h, winner);
    }

    fn load(&mut self, t: i32) -> R<()> {
        self.s.im.load(self.pixels, self.first + t, self.s.g)?;
        self.s.flow.load(self.first + t, false)
    }

    fn resume(&mut self, t: i32, n: PathNode) -> R<()> {
        writeln!(
            self.log,
            "{} resume {} {}",
            self.first + t,
            n.steps,
            self.s.g.op[n.action as usize].label
        )
        .map_err(err)?;
        let rank = self.h[t as usize].len() as i32;
        self.h[t as usize].push(n);
        let winner = continue_from(
            self.s,
            self.h,
            self.pixels,
            self.first,
            1,
            t,
            rank,
            self.out,
        )?;
        self.select(winner);
        Ok(())
    }

    // Each width has a separate queue until new faces supply evidence.
    fn look_ahead(&mut self, t: i32, seeds: &[PathNode], width: i32, seconds: f32) -> R<Vec<f32>> {
        let end = (t + self.frames(seconds)).min(self.size);
        let mut trials: Vec<_> = seeds.iter().map(|&seed| vec![seed]).collect();
        let mut gain: Vec<_> = seeds
            .iter()
            .map(|seed| seed.observed.ratio() - self.at(t).observed.ratio())
            .collect();
        self.s.with_probe(width, |probe| -> R<()> {
            if !seeds.is_empty() {
                for k in t + 1..end {
                    probe.im.load(self.pixels, self.first + k, probe.g)?;
                    probe.flow.load(self.first + k, false)?;
                    let baseline = self.h[k as usize][self.path[k as usize] as usize]
                        .observed
                        .ratio();
                    for (trial, delta) in trials.iter_mut().zip(&mut gain) {
                        *trial = probe.tick(trial, None)?;
                        *delta += trial[0].observed.ratio() - baseline;
                    }
                }
            }
            Ok(())
        })?;
        for (seed, delta) in seeds.iter().zip(&mut gain) {
            *delta /= (end - t) as f32;
            write!(
                self.log,
                " {} {}",
                self.s.g.op[seed.action as usize].label,
                fmt_float(*delta)
            )
            .map_err(err)?;
        }
        writeln!(self.log).map_err(err)?;
        Ok(gain)
    }

    fn facing(p: Pose) -> i32 {
        let mut axis = 0;
        for j in 1..3 {
            if p.t[j].abs() > p.t[axis].abs() {
                axis = j;
            }
        }
        axis as i32
    }

    fn edge(&self, p: Pose, axis: i32) -> usize {
        if p.t[axis as usize] > 0.0 {
            self.s.g.n - 1
        } else {
            0
        }
    }

    fn rolls(&self) -> Vec<Peak> {
        let mut peaks: Vec<Peak> = Vec::new();
        let span = self.frames(0.15);
        for t in 2..self.size - 3 {
            let now = self.at(t);
            if now.action >= 0 || now.observed.mass <= 0.0 {
                continue;
            }
            let axis = Self::facing(now.p);
            let j = axis as usize;
            if now.p.t[j].abs() < 0.70 {
                continue;
            }
            let mut peak = Peak {
                t,
                axis,
                sign: 0,
                loss: 0.17,
            };
            for k in ((t - span).max(0)..t).rev() {
                let base = self.at(k);
                if self.at(k + 1).action >= 0 || base.p.t[j] * now.p.t[j] < 0.55 {
                    break;
                }
                if base.angle.abs() > 0.30 {
                    continue;
                }
                for sign in [1, -1] {
                    let loss = spin(now.p, axis, -sign as f32 * Q).angle(&base.p);
                    if loss < peak.loss {
                        peak = Peak {
                            t,
                            axis,
                            sign,
                            loss,
                        };
                    }
                }
            }
            if peak.sign == 0 {
                continue;
            }
            if let Some(last) = peaks.last_mut().filter(|last| t - last.t < span) {
                if peak.loss < last.loss {
                    *last = peak;
                }
            } else {
                peaks.push(peak);
            }
        }
        peaks
    }

    fn roll_seed(&self, t: i32, action: i32, pose: Pose) -> PathNode {
        let g = self.s.g;
        let before = self.at(t - 1);
        let mut n = *self.at(t);
        n.action = action;
        n.last = action;
        n.age = 0;
        n.steps = before.steps + 1;
        n.board = g.op[action as usize].apply(&before.board, g.count);
        n.cut = -1;
        n.angle = 0.0;
        n.speed = 0.0;
        let mut est = Estimate {
            p: pose,
            ..Estimate::default()
        };
        refine(
            &Projection::new(g, &self.s.im, &n.board),
            &mut est,
            &prior(pose, 0.0),
            4,
            1.0,
            0.37,
        );
        n.observed = est.quality;
        n.p = est.p;
        n.prev = est.p;
        n.weight = est.quality.score() * self.s.rate();
        n.total = 0.0;
        n
    }

    // Compare nearby viewpoints of the same state before committing to
    // a full, independent trajectory.
    fn relock_starts(&mut self, i: i32, initial: PathNode) -> R<Vec<Start>> {
        let g = self.s.g;
        let cur = *self.at(i);
        let mut starts = Vec::new();
        let stride = 1.max((self.fps * 0.02).round() as usize);
        for t in ((i - self.frames(0.06)).max(1)..=i + self.frames(0.05)).step_by(stride) {
            let sample = *self.at(t);
            if sample.age < 3
                || sample.board != cur.board
                || sample.p.angle(&cur.p) > 0.13
                || sample.angle.abs() > 0.34
            {
                continue;
            }
            self.load(t)?;
            let mut seed = initial;
            let mut variants = Vec::new();
            let pr = Projection::new(g, &self.s.im, &seed.board);
            let outline = PoseBoundary::new(&self.s.im);
            let pen = prior(sample.p, 0.0);
            for scale in [1.0, 1.13] {
                for tilt in [-0.20, 0.20] {
                    let mut high = -1e7;
                    for x in [-1, 0, 1] {
                        for y in [-1, 0, 1] {
                            for k in [3, 4] {
                                let mut p = sample.p.step(k, tilt, g.camera());
                                p.s *= scale;
                                p.x += 0.22 * sample.p.s * x as f32;
                                p.y += 0.22 * sample.p.s * y as f32;
                                let mut alt = Estimate {
                                    p,
                                    ..Estimate::default()
                                };
                                refine(&pr, &mut alt, &pen, 4, 0.7, 0.29);
                                let grade = alt.value - 0.4 * outline.cost(g, alt.p, -1, 0.0);
                                if grade > high {
                                    high = grade;
                                    seed.p = alt.p;
                                    seed.prev = alt.p;
                                }
                            }
                        }
                    }
                    seed.observed = pr.fit(seed.p, -1, 0.0, 0.36);
                    seed.weight = seed.observed.score() * self.s.rate();
                    seed.parent = self.path[t as usize - 1];
                    if seed.observed.ratio() + 0.12 >= cur.observed.ratio() {
                        variants.push(seed);
                    }
                }
            }
            if variants.is_empty() {
                continue;
            }
            write!(self.log, "{} relock", self.first + t).map_err(err)?;
            let grades = self.look_ahead(t, &variants, 12, 0.7)?;
            for (gain, node) in grades.into_iter().zip(variants) {
                if gain > 0.07 {
                    starts.push(Start { gain, t, node });
                }
            }
        }
        rank_all(&mut starts, |a, b| a.gain > b.gain);
        Ok(starts)
    }

    // Delayed corrections in these speculative rows must not enter the
    // selected path's revision log.
    fn advance(
        &mut self,
        branch: &mut Vec<Vec<PathNode>>,
        delay: &mut Delay<'_>,
        k: i32,
        barrier: f32,
    ) -> R<()> {
        self.load(k)?;
        let next = self.s.tick(branch.last().unwrap(), None)?;
        branch.push(next);
        delay.revise(
            branch,
            barrier,
            false,
            false,
            true,
            self.pixels,
            &mut sink(),
        )
    }

    // A frontal roll and a turn of the complementary slab look alike.
    // Require support on faces exposed later in the recording.
    pub(crate) fn recover_rolls(&mut self, mut winner: i32, barrier: f32) -> R<i32> {
        let g = self.s.g;
        if g.n != 7 || !g.bg.active() || self.size < self.frames(2.2) || barrier <= 0.0 {
            return Ok(winner);
        }
        const ROUNDS: i32 = 4;
        // Reserve the ordinary grouped continuation and one parent chain
        // per accepted roll.
        if self
            .h
            .iter()
            .any(|row| row.len() as i32 + 2 * self.s.width + ROUNDS >= 1024)
        {
            return Ok(winner);
        }
        self.select(winner);
        let (mut after, mut probes, mut retries) = (0, 0, 0);
        let mut budget = (self.size * 2 / 3)
            .min(self.frames(65.0))
            .min(200_000 / self.s.width.max(1));
        for _ in 0..ROUNDS {
            let mut advanced = false;
            for peak in self.rolls() {
                let i = peak.t;
                if i <= after || i + self.frames(2.2) >= self.size || self.size - i > budget {
                    continue;
                }
                let cur = *self.at(i);
                if cur.age < self.frames(0.07)
                    || cur.p.t[peak.axis as usize].abs() < 0.86
                    || cur.observed.ratio() < 0.60
                {
                    continue;
                }
                let near_bit = 1 << self.edge(cur.p, peak.axis);
                let outer = (1 << (g.n - 1)) | 1;
                let nearby = ((i - self.frames(0.12)).max(1)..=i + self.frames(0.12)).any(|t| {
                    let action = self.at(t).action;
                    if action < 0 {
                        return false;
                    }
                    let op = &g.op[action as usize];
                    op.axis == peak.axis
                        && op.mask & (outer ^ near_bit) != 0
                        && op.turn == -peak.sign
                });
                if nearby {
                    continue;
                }
                let mut fit = 0.0;
                for k in 1..=self.frames(0.5) {
                    fit += self.at(i + k).observed.ratio();
                }
                if fit > 0.74 * self.frames(0.5) as f32 {
                    continue;
                }
                probes += 1;
                if probes > 8 {
                    return Ok(winner);
                }
                self.load(i)?;
                let mut seeds = Vec::new();
                for (k, op) in g.op.iter().enumerate() {
                    if op.axis != peak.axis
                        || op.turn != -peak.sign
                        || op.mask & near_bit != 0
                        || op.mask & outer == 0
                    {
                        continue;
                    }
                    let n = self.roll_seed(i, k as i32, cur.p);
                    if n.observed.ratio() + 0.1 >= cur.observed.ratio() {
                        seeds.push(n);
                    }
                }
                if seeds.is_empty() {
                    continue;
                }
                write!(self.log, "{} complementary", self.first + i).map_err(err)?;
                let score = self.look_ahead(i, &seeds, 10, 0.55)?;
                let best = first_peak(&score);
                if score[best] < 0.06 {
                    continue;
                }
                let starts = self.relock_starts(i, seeds[best])?;
                let mut branch = Vec::new();
                let mut best_fit = 0.75;
                let mut start = -1;
                for candidate in starts {
                    let t = candidate.t;
                    let end = self.size.min(t + self.frames(2.2));
                    if retries >= 5 || self.size - t > budget {
                        break;
                    }
                    retries += 1;
                    budget -= end - t;
                    let mut trial = vec![vec![candidate.node]];
                    let mut check = Delay::new(g, self.first + t, 1, self.fps);
                    let (mut mean, mut late) = (0.0, 0.0);
                    for k in t + 1..end {
                        self.advance(&mut trial, &mut check, k, barrier)?;
                        let q = trial.last().unwrap()[0].observed.ratio();
                        mean += q;
                        if k - t > self.frames(0.7) {
                            late += q - self.at(k).observed.ratio();
                        }
                    }
                    mean /= (end - t - 1) as f32;
                    if late > 0.0 && mean > best_fit {
                        start = t;
                        branch = trial;
                        best_fit = mean;
                    }
                }
                if start < 0 || self.size - start - branch.len() as i32 > budget {
                    continue;
                }
                writeln!(
                    self.log,
                    "{} relocked {} {}",
                    self.first + start,
                    g.op[branch[0][0].action as usize].label,
                    fmt_float(best_fit)
                )
                .map_err(err)?;
                let mut delay = Delay::new(g, self.first + start, 1, self.fps);
                for k in start + branch.len() as i32..self.size {
                    self.advance(&mut branch, &mut delay, k, barrier)?;
                    budget -= 1;
                }
                let mut rank = 0;
                for t in (start..self.size).rev() {
                    let mut n = branch[(t - start) as usize][rank as usize];
                    rank = n.parent;
                    n.parent = if t == start {
                        self.path[t as usize - 1]
                    } else {
                        self.h[t as usize - 1].len() as i32
                    };
                    self.h[t as usize].push(n);
                }
                winner = self.h.last().unwrap().len() as i32 - 1;
                self.select(winner);
                after = start + self.frames(0.12);
                advanced = true;
                break;
            }
            if !advanced || retries >= 5 {
                break;
            }
        }
        Ok(winner)
    }

    // A stalled far layer allows more ambiguity than a crisp quarter turn.
    // Undo the apparent whole-cube roll and refit the visible side.
    fn reconsider(&mut self, peaks: Vec<Peak>, stalled: bool) -> R<i32> {
        let mut best_time = 0;
        let mut best_gain = if stalled { -0.05 } else { 0.015 };
        let mut best = PathNode::default();
        let g = self.s.g;
        for Peak {
            t,
            axis,
            sign,
            loss,
        } in peaks.into_iter().take(24)
        {
            let now = *self.at(t);
            if now.action >= 0 || now.observed.mass <= 0.0 {
                continue;
            }
            let pose = spin(now.p, axis, -sign as f32 * Q);
            self.s.im.load(self.pixels, self.first + t, g)?;
            let mut seeds = Vec::new();
            write!(
                self.log,
                "{} roll {} {} {} {}",
                self.first + t,
                axis,
                sign,
                fmt_float(loss),
                fmt_float(now.observed.ratio())
            )
            .map_err(err)?;
            for (i, op) in g.op.iter().enumerate() {
                if op.axis != axis
                    || op.turn.abs() != 1
                    || op.mask & (1 << self.edge(now.p, axis)) == 0
                {
                    continue;
                }
                let n = self.roll_seed(t, i as i32, pose);
                if n.observed.ratio() + 0.10 >= now.observed.ratio() {
                    seeds.push(n);
                }
            }
            let (width, seconds) = if stalled { (16, 0.5) } else { (8, 0.28) };
            let gain = self.look_ahead(t, &seeds, width, seconds)?;
            for (i, n) in seeds.iter().enumerate() {
                let mut margin = 0.0_f32;
                if !stalled && seeds.len() > 1 {
                    margin = 1.0;
                    for other in &seeds {
                        if other.action != n.action {
                            margin = margin.min(n.observed.ratio() - other.observed.ratio());
                        }
                    }
                }
                let value = gain[i] + margin;
                if value > best_gain {
                    best_time = t;
                    best_gain = value;
                    best = *n;
                }
            }
        }
        if best_time != 0 {
            self.resume(best_time, best)?;
        }
        Ok(best_time)
    }

    // A cut stuck part-way through a turn can indicate a wrong width.
    // Compare all widths on that side, including the current one.
    fn stalls(&self, after: i32) -> Vec<Stall> {
        let (mut last, mut held) = (0, 0);
        let mut result = Vec::new();
        for i in after + 1..self.size {
            let v = self.at(i);
            if v.action >= 0 {
                last = i;
            }
            held = if v.action < 0 && v.angle.abs() > 0.4 && self.at(i - 1).cut == v.cut {
                held + 1
            } else {
                0
            };
            if held != self.frames(0.083)
                || last == 0
                || (i - last) as f32 > self.fps * 0.35
                || v.cut < 0
                || self.at(last).cut != v.cut
            {
                continue;
            }
            let cut = &self.s.g.cuts[v.cut as usize];
            if cut.outside {
                result.push(Stall {
                    t: last,
                    axis: cut.axis,
                    sign: if v.angle > 0.0 { -1 } else { 1 },
                    onset: i - held,
                });
            }
        }
        result
    }

    fn width_review(&mut self, after: i32) -> R<i32> {
        let g = self.s.g;
        for mark in self.stalls(after).into_iter().take(8) {
            let t = mark.t;
            if t + self.frames(0.6) >= self.size {
                break;
            }
            let prev = *self.at(t);
            let cut = &g.cuts[prev.cut as usize];
            let op = &g.op[prev.action as usize];
            self.s.im.load(self.pixels, self.first + t, g)?;
            let mut seeds = Vec::new();
            write!(self.log, "{} width {}", self.first + t, op.label).map_err(err)?;
            for (c, alt) in g.cuts.iter().enumerate() {
                if !alt.outside || alt.axis != cut.axis || (alt.mask ^ cut.mask) & 1 != 0 {
                    continue;
                }
                let mut n = prev;
                n.action = alt.index(op.turn);
                n.last = n.action;
                n.cut = c as i32;
                n.board = g.op[n.action as usize].apply(&self.at(t - 1).board, g.count);
                let mut est = Estimate {
                    p: prev.p,
                    cut: n.cut,
                    angle: prev.angle,
                    ..Estimate::default()
                };
                refine(
                    &Projection::new(g, &self.s.im, &n.board),
                    &mut est,
                    &prior(prev.p, prev.angle),
                    3,
                    1.0,
                    0.37,
                );
                n.observed = est.quality;
                n.p = est.p;
                n.angle = est.angle;
                n.weight = est.quality.score() * self.s.rate();
                n.total = 0.0;
                seeds.push(n);
            }
            if seeds.is_empty() {
                continue;
            }
            let gain = self.look_ahead(t, &seeds, 12, 0.6)?;
            let best = first_peak(&gain);
            if gain[best] > 0.0 && seeds[best].action != prev.action {
                self.resume(t, seeds[best])?;
                return Ok(t);
            }
        }
        Ok(0)
    }

    fn phase_search(&mut self, t: i32, phase: Phase) -> R<()> {
        self.s.phase = phase;
        let paired = self.s.g.paired(&self.at(t).board);
        writeln!(
            self.log,
            "{} phase {} paired {}",
            self.first + t,
            phase as i32,
            paired
        )
        .map_err(err)?;
        let winner = continue_from(
            self.s,
            self.h,
            self.pixels,
            self.first,
            1,
            t,
            self.path[t as usize],
            self.out,
        )?;
        self.select(winner);
        Ok(())
    }

    // A short pause between inverse moves can hide a far-side turn.
    // Preserve the original path and both directions for the independent
    // reverse search to check on the same frame.
    fn check_pause(&mut self, after: i32) -> R<()> {
        let g = self.s.g;
        for j in after + 1..self.size {
            let back = self.at(j);
            let previous = self.at(j - 1);
            let age = previous.age;
            if back.action < 0
                || previous.last < 0
                || (age as f32) < self.fps * 0.08
                || age as f32 > self.fps * 0.3
            {
                continue;
            }
            let (a, b) = (&g.op[previous.last as usize], &g.op[back.action as usize]);
            if a.axis != b.axis || a.mask != b.mask || a.turn != -b.turn {
                continue;
            }
            let t = j - 1 - age / 2;
            let v = *self.at(t);
            let axis = Self::facing(v.p);
            if v.action >= 0
                || v.angle.abs() > 0.35
                || v.p.t[axis as usize].abs() < 0.8
                || axis == a.axis
            {
                continue;
            }
            writeln!(
                self.log,
                "{} inverse {} {} {} {}",
                self.first + t,
                a.label,
                b.label,
                age,
                fmt_float(v.observed.ratio())
            )
            .map_err(err)?;
            let mut best = *self.path.last().unwrap();
            let mut gain = 0.0;
            for cut in &g.cuts {
                if cut.axis != axis
                    || cut.width != 1
                    || !cut.outside
                    || cut.mask & (1 << self.edge(v.p, axis)) != 0
                {
                    continue;
                }
                for sign in [-1, 1] {
                    self.s.im.load(self.pixels, self.first + t, g)?;
                    let mut n = v;
                    n.action = cut.index(sign);
                    n.last = n.action;
                    n.board = g.op[n.action as usize].apply(&v.board, g.count);
                    n.age = 0;
                    n.steps += 1;
                    n.angle = 0.0;
                    n.speed = 0.0;
                    n.cut = -1;
                    n.total = 0.0;
                    let mut est = Estimate {
                        p: n.p,
                        ..Estimate::default()
                    };
                    refine(
                        &Projection::new(g, &self.s.im, &n.board),
                        &mut est,
                        &prior(n.p, 0.0),
                        3,
                        1.0,
                        0.37,
                    );
                    n.observed = est.quality;
                    n.p = est.p;
                    n.weight = n.observed.score() * self.s.rate();
                    if n.observed.ratio() <= 0.60 {
                        continue;
                    }
                    let rank = self.h[t as usize].len() as i32;
                    self.h[t as usize].push(n);
                    let top = continue_from(
                        self.s,
                        self.h,
                        self.pixels,
                        self.first,
                        1,
                        t,
                        rank,
                        self.out,
                    )?;
                    let mut k = top;
                    let mut value = 0.0;
                    for d in (t..self.size).rev() {
                        let node = &self.h[d as usize][k as usize];
                        if d < t + self.frames(1.5) {
                            value += node.observed.ratio() - self.at(d).observed.ratio();
                        }
                        k = node.parent;
                    }
                    writeln!(
                        self.log,
                        "{} far {} {} {}",
                        self.first + t,
                        g.op[n.action as usize].label,
                        top,
                        fmt_float(value)
                    )
                    .map_err(err)?;
                    if value > gain {
                        gain = value;
                        best = top;
                    }
                }
            }
            self.select(best);
            break;
        }
        Ok(())
    }

    pub(crate) fn run(&mut self, winner: i32) -> R<i32> {
        // Reserve every branch in the 1024-node frame format.
        if self
            .h
            .iter()
            .any(|row| row.len() as i32 + 7 * self.s.width > 1024)
        {
            return Ok(winner);
        }
        self.select(winner);
        let roll = self.reconsider(self.rolls(), false)?;
        let width = self.width_review(roll)?;
        self.s.boundary_weight = 0.65;
        self.s.use_contour = true;
        let mut held = Vec::new();
        for mark in self.stalls(roll) {
            let t = mark.onset;
            if t <= mark.t {
                continue;
            }
            let p = self.at(t + self.frames(0.083)).p;
            if p.t[mark.axis as usize].abs() < 0.75 {
                continue;
            }
            let cut = &self.s.g.cuts[self.at(mark.t).cut as usize];
            if cut.mask & (1 << self.edge(p, mark.axis)) != 0 {
                continue;
            }
            held.push(Peak {
                t,
                axis: mark.axis,
                sign: mark.sign,
                loss: 0.0,
            });
        }
        let resume_at = roll.max(width).max(self.reconsider(held, true)?);
        for t in resume_at.max(1)..self.size {
            if self.at(t).action < 0 {
                continue;
            }
            let strips = self.s.g.paired(&self.at(t).board);
            if strips == 24 {
                self.phase_search(t, Phase::Reduced)?;
                self.check_pause(t)?;
                break;
            }
            let before = self.at(t - 1);
            if strips >= 16
                && before.age as f32 >= self.fps
                && before.steps > 0
                && self.s.phase == Phase::Free
            {
                self.phase_search(t - 1, Phase::Pairing)?;
            }
        }
        Ok(*self.path.last().unwrap())
    }
}
