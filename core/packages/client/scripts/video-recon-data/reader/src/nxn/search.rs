use super::*;

// A layer stays continuous across ±45°. When its nearest lattice state
// changes, permute the board and subtract the corresponding turn angle.
#[derive(Clone, Copy)]
pub(crate) struct PathNode {
    pub(crate) board: Board,
    pub(crate) p: Pose,
    pub(crate) prev: Pose,
    pub(crate) speed: f32,
    pub(crate) angle: f32,
    pub(crate) total: f32,
    pub(crate) weight: f32,
    pub(crate) observed: Match,
    pub(crate) cut: i32,
    pub(crate) action: i32,
    pub(crate) parent: i32,
    pub(crate) last: i32,
    pub(crate) age: i32,
    pub(crate) steps: i32,
    pub(crate) rest_age: i32,
    pub(crate) rest_evidence: f32,
}

impl Default for PathNode {
    fn default() -> Self {
        Self {
            board: [0; MAX],
            p: Pose::default(),
            prev: Pose::default(),
            speed: 0.0,
            angle: 0.0,
            total: 0.0,
            weight: 0.0,
            observed: Match::default(),
            cut: -1,
            action: -1,
            parent: -1,
            last: -1,
            age: 20,
            steps: 0,
            rest_age: 0,
            rest_evidence: 0.0,
        }
    }
}

#[derive(Clone, Copy)]
pub(crate) struct Choice {
    pub(crate) e: Estimate,
    pub(crate) from: i32,
    pub(crate) prior: f32,
    pub(crate) score: f32,
}

pub(crate) fn clip(x: f32, d: f32) -> f32 {
    x.clamp(-d, d)
}

fn predict(p: &Pose, prev: &Pose, momentum: f32, camera: PoseMath) -> Pose {
    let mut r = *p;
    r.x = camera.add(momentum, clip(p.x - prev.x, 0.37 * p.s), p.x);
    r.y = camera.add(momentum, clip(p.y - prev.y, 0.37 * p.s), p.y);
    r.s = camera.add(momentum * 0.5, clip(p.s - prev.s, 0.07 * p.s), p.s);
    let now = [p.r, p.u, p.t];
    let old = [prev.r, prev.u, prev.t];
    for j in 0..3 {
        let a = camera.predicted_axis(now[(j + 1) % 3], old[(j + 2) % 3]);
        // The first three parameters control centre and scale.
        r = r.step(3 + j, clip(a, 0.28) * momentum, camera);
    }
    r
}

#[derive(Default)]
pub(crate) struct DeferredLayer {
    pub(crate) nodes: Vec<PathNode>,
    pub(crate) base: f32,
}

// An outer face, its complement or the whole middle block preserves all
// uniform centres and paired edge strips.
pub(crate) fn preserves_groups(mask: i32, n: usize) -> bool {
    let high = 1 << (n - 1);
    let all = (1 << n) - 1;
    mask == 1 || mask == high || mask == all - 1 || mask == all - high || mask == all - high - 1
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub(crate) enum Phase {
    Free,
    Pairing,
    Reduced,
    Grouped,
}

pub(crate) struct Search<'a> {
    pub(crate) g: &'a Geometry,
    pub(crate) im: FieldMap,
    pub(crate) flow: &'a mut FlowMap,
    pub(crate) width: i32,
    pub(crate) dt: f32, // Steps per frame relative to a 100 Hz shutter.
    pub(crate) boundary_weight: f32,
    outline: PoseBoundary,
    pub(crate) phase: Phase,
    last_width: [i32; 6],
    pub(crate) use_contour: bool,
    colors: Vec<Appearance>,
}

impl<'a> Search<'a> {
    pub(crate) const BAND: f32 = 16.0;

    pub(crate) fn new(
        g: &'a Geometry,
        flow: &'a mut FlowMap,
        width: i32,
        dt: f32,
        boundary_weight: f32,
    ) -> Self {
        Self {
            g,
            im: FieldMap::default(),
            flow,
            width,
            dt,
            boundary_weight,
            outline: PoseBoundary::default(),
            phase: Phase::Free,
            last_width: [0; 6],
            use_contour: false,
            colors: Vec::new(),
        }
    }

    // The lookahead beam shares the current frame and flow with its parent.
    // Keep its width and everything updated by tick local to the probe.
    pub(crate) fn with_probe<T>(&mut self, width: i32, f: impl FnOnce(&mut Self) -> T) -> T {
        let saved = (
            self.width,
            self.outline.clone(),
            self.last_width,
            self.colors.clone(),
        );
        self.width = width.min(self.width);
        let result = f(self);
        (self.width, self.outline, self.last_width, self.colors) = saved;
        result
    }

    // Votes follow the sticker permutation of each candidate. A new search
    // begins empty so a rescued branch cannot inherit stale colours.
    fn update_colors(&mut self, out: &[PathNode]) {
        let g = self.g;
        let mut latest = vec![Appearance::default(); out.len()];
        let fade = (-self.dt * 0.016).exp();
        for (cur, a) in out.iter().zip(&mut latest) {
            let sample = Surface {
                p: cur.p,
                cut: cur.cut,
                op: cur.action,
                frame: self.im.id,
                angle: cur.angle,
                fit: cur.observed.ratio(),
            };
            let votes = read_surface(g, &sample, &self.im);
            if let Some(before) = self.colors.get(cur.parent as usize) {
                for i in 0..g.count {
                    let j = if cur.action >= 0 {
                        g.op[cur.action as usize].to[i] as usize
                    } else {
                        i
                    };
                    a.data[j] = before.data[i];
                }
            }
            for (i, obs) in votes.iter().enumerate().take(g.count) {
                let entry = &mut a.data[i];
                let (mut hit, mut sum) = (0.0, 0.0);
                for &c in obs {
                    hit = c.max(hit);
                    sum += c;
                }
                let certainty = if hit > 0.15 {
                    ((2.0 * hit - sum) / hit).clamp(0.0, 1.0)
                } else {
                    0.0
                };
                let (mut best, mut runner, mut ix) = (0.0_f32, 0.0_f32, 0);
                for k in 0..6 {
                    let value = (entry[k] * fade + self.dt * certainty * obs[k]).min(10.0);
                    entry[k] = value;
                    if value > best {
                        runner = best;
                        ix = k as u8;
                        best = value;
                    } else {
                        runner = runner.max(value);
                    }
                }
                a.observed[i] = ix;
                a.weight[i] = 0.28 * ((best - runner - 0.85) * 0.30).clamp(0.0, 1.0);
            }
        }
        self.colors = latest;
    }

    pub(crate) fn rate(&self) -> f32 {
        25.0 / (self.g.n * self.g.n) as f32
    }

    fn track(&self, p: &PathNode, target: Pose, cut: i32, reduced: bool) -> Penalty {
        let base = if cut == p.cut {
            p.angle + p.speed * if self.g.pickup { 0.52 } else { 0.78 }
        } else {
            0.0
        };
        let f = 1.0 / (self.dt * self.rate());
        let side = SIDE as f32;
        let center = |v| side * 0.5 + clip(v - side * 0.5, side * 0.18) * 0.45;
        Penalty {
            prior: target,
            origin: base,
            position: 3.7 * f,
            rotation: (if reduced { 10.0 } else { 5.7 }) * f,
            scale: 31.0 * f,
            speed: (if reduced { 1.04 } else { 1.55 }) * f,
            x: center(self.im.cx),
            y: center(self.im.cy),
            size: side * 0.168,
            center_cost: 0.00125 / self.rate(),
            size_cost: 0.019 / self.rate(),
        }
    }

    fn penalty(&self, p: &PathNode, cut: i32, angle: f32) -> f32 {
        if cut < 0 {
            return if p.cut < 0 { 0.0 } else { 0.08 };
        }
        let g = self.g;
        let c = &g.cuts[cut as usize];
        let mut cost = if c.outside {
            0.01
        } else if g.pickup {
            0.15
        } else {
            0.055
        };
        if g.pickup && cut != p.cut {
            if !c.outside {
                cost += 1.25;
            }
            if p.cut >= 0 {
                cost += (7.0 * p.angle * p.angle).min(3.0);
            }
        }
        if cut != p.cut {
            cost += if c.outside { 0.25 } else { 0.63 };
            // After reduction the whole middle block acts like one slice.
            let extra = if self.phase == Phase::Grouped {
                i32::from(c.width > 1)
            } else {
                c.width - 1
            };
            cost += 0.065 * extra as f32;
            if p.cut >= 0 {
                cost += (3.6 * p.angle * p.angle).min(4.0);
            }
        }
        if angle.abs() > Q * 0.5 {
            cost += 0.33;
            // An apparent camera roll can swap the two opposite faces of
            // a fast double turn. Keep both possibilities in the beam.
            if self.phase == Phase::Reduced && p.last >= 0 && p.age <= (11.0 / self.dt) as i32 {
                let last = &g.op[p.last as usize];
                if last.axis == c.axis && last.mask != c.mask {
                    cost += 10.0;
                }
            }
            if self.phase == Phase::Pairing {
                let width = self.last_width[(2 * c.axis + (c.mask & 1)) as usize];
                if width != 0 && width != c.width {
                    cost += 11.0;
                }
                if c.width > 1 {
                    cost += 1.8;
                }
            }
            if p.last >= 0 && p.age <= 6 {
                let prev = &g.op[p.last as usize];
                if prev.axis == c.axis && prev.mask == c.mask && prev.turn as f32 * angle < 0.0 {
                    cost += 1.3;
                }
            }
        }
        cost
    }

    // At low frame rates a whole-cube turn in the image plane can happen
    // between exposures. Compare it with making a layer move.
    fn pickup_rotation(
        &self,
        pr: &Projection,
        prediction: Pose,
        rigid: &Estimate,
        reg: &Penalty,
    ) -> Option<Estimate> {
        let camera = self.g.camera();
        let mut best = rigid.p;
        let mut high = rigid.value;
        let mut test = |target: Pose| {
            let m = pr.fit(target, -1, 0.0, 0.34);
            let s = m.score() - reg.cost(target, 0.0);
            if s > high {
                best = target;
                high = s;
            }
        };
        for k in [5, 3, 4] {
            for i in -4..=4 {
                if i == 0 {
                    continue;
                }
                let o = prediction.step(k, Q * i as f32 / 4.0, camera);
                test(o);
                if k == 5 {
                    for d in [-0.43, 0.43] {
                        test(o.step(0, d, camera));
                        test(o.step(1, d, camera));
                    }
                }
            }
        }
        if high > rigid.value + 0.05 {
            let mut estimate = Estimate {
                p: best,
                ..Estimate::default()
            };
            refine(pr, &mut estimate, reg, 3, 1.0, 0.37);
            Some(estimate)
        } else {
            None
        }
    }

    // Evaluate each layer once per trial angle. A candidate cut replaces
    // just its moved layers in the rigid measurement.
    fn propose_layers(
        &self,
        pr: &Projection,
        target: Pose,
        step: f32,
        current: i32,
        push: &mut impl FnMut(Pose, i32, f32, Match),
    ) {
        let g = self.g;
        for axis in 0..3 {
            let mut base = [Match::default(); 7];
            let before = pr.parts(target, axis, 0, 0.0, 0.38, Some(&mut base));
            for a in [-Q, -2.0 * step, -step, step, 2.0 * step, Q] {
                if !g.pickup && a.abs() == Q {
                    continue;
                }
                let mut twisted = [Match::default(); 7];
                pr.parts(target, axis, (1 << g.n) - 1, a, 0.38, Some(&mut twisted));
                for (c, cut) in g.cuts.iter().enumerate() {
                    if cut.axis != axis || current == c as i32 {
                        continue;
                    }
                    if self.phase == Phase::Pairing && (!cut.outside || cut.width > g.n as i32 / 2)
                    {
                        continue;
                    }
                    if self.phase == Phase::Reduced
                        && (!cut.outside || (cut.width != 1 && cut.width != g.n as i32 - 1))
                    {
                        continue;
                    }
                    if self.phase == Phase::Grouped {
                        if !preserves_groups(cut.mask, g.n) {
                            continue;
                        }
                    } else if !cut.outside && cut.width > 2 {
                        continue;
                    }
                    let mut v = before;
                    for j in 0..g.n {
                        if cut.mask & (1 << j) != 0 {
                            v.motion += twisted[j].motion - base[j].motion;
                            v.gain += twisted[j].gain - base[j].gain;
                            v.mass += twisted[j].mass - base[j].mass;
                            v.coverage += twisted[j].coverage - base[j].coverage;
                        }
                    }
                    push(target, c as i32, a, v);
                }
            }
        }
    }

    // Both sides of the same cut can move before the next distinct frame.
    // Share the per-layer measurements across all pairs of trial rotations.
    fn propose_opposing_turns(
        &self,
        pr: &Projection,
        prediction: Pose,
        push: &mut impl FnMut(Pose, i32, f32, Match),
    ) {
        const K: usize = 3;
        let h = Q / K as f32;
        for axis in 0..3 {
            let mut layers = [[Match::default(); 7]; 2 * K + 1];
            let mut pose = [Pose::default(); 2 * K + 1];
            for i in 0..=2 * K {
                pose[i] = spin(prediction, axis, (i as i32 - K as i32) as f32 * h);
                pr.parts(pose[i], axis, 0, 0.0, 0.37, Some(&mut layers[i]));
            }
            for (c, cut) in self.g.cuts.iter().enumerate() {
                if !cut.outside || cut.axis != axis {
                    continue;
                }
                for i in 0..=2 * K {
                    if i == K {
                        continue;
                    }
                    for j in 0..=2 * K {
                        if i == j || i.abs_diff(j) > K + 1 {
                            continue;
                        }
                        let mut m = Match::default();
                        for k in 0..self.g.n {
                            m += layers[if cut.mask & (1 << k) != 0 { j } else { i }][k];
                        }
                        push(pose[i], c as i32, (j as i32 - i as i32) as f32 * h, m);
                    }
                }
            }
        }
    }

    pub(crate) fn expand(&self, p: &PathNode, from: i32, result: &mut Vec<Choice>) {
        let g = self.g;
        let mut prior = MotionPrior::default();
        let mut pr = Projection::new(g, &self.im, &p.board);
        if self.flow.support != 0.0 {
            prior.predict(g, self.flow, p.p, p.cut, p.angle);
            pr.prior = Some(&prior);
        }
        pr.recent = self.colors.get(from as usize);
        let prediction = predict(&p.p, &p.prev, 0.72, g.camera());
        let reduced = g.pickup && g.paired(&p.board) == 24;
        let mut choices = Vec::with_capacity(512);
        let mut push = |pose: Pose, cut: i32, a: f32, m: Match| {
            let penalty = self.penalty(p, cut, a);
            let reg = self.track(p, prediction, cut, reduced);
            let score = (m.score() - reg.cost(pose, a)) * self.rate() - penalty;
            choices.push(Choice {
                e: Estimate {
                    p: pose,
                    cut,
                    angle: a,
                    quality: m,
                    value: m.score(),
                },
                from,
                prior: penalty,
                score,
            });
        };

        let current = if p.angle.abs() < 0.05 && p.speed.abs() < 0.07 {
            -1
        } else {
            p.cut
        };
        let step = (self.dt * 0.27).clamp(0.2, 0.5);
        // An active cut has a momentum prior. Always evaluate a pause too.
        if current >= 0 {
            let target = p.angle + 0.82 * p.speed;
            for a in [
                target,
                p.angle,
                p.angle + step,
                p.angle - step,
                target - step * 0.65,
                target + step * 0.65,
            ] {
                if !g.pickup || a.abs() <= 2.0 * Q {
                    push(prediction, current, a, pr.fit(prediction, current, a, 0.36));
                }
            }
            if g.pickup {
                for a in [Q, -Q] {
                    push(prediction, current, a, pr.fit(prediction, current, a, 0.36));
                }
            }
        }
        let mut rigid = Estimate {
            p: prediction,
            ..Estimate::default()
        };
        let reg = self.track(p, prediction, -1, reduced);
        refine(&pr, &mut rigid, &reg, 2, 0.8, 0.37);
        push(rigid.p, -1, 0.0, rigid.quality);
        push(prediction, -1, 0.0, pr.fit(prediction, -1, 0.0, 0.36));
        let mut poses = [prediction, rigid.p, Pose::default()];
        let mut count = 2;
        if g.pickup && from < 10 && self.dt > 2.5 {
            if let Some(p2) = self.pickup_rotation(&pr, prediction, &rigid, &reg) {
                push(p2.p, -1, 0.0, p2.quality);
                poses[count] = p2.p;
                count += 1;
            }
        }
        if g.pickup || current < 0 || p.angle.abs() < 0.53 || p.speed.abs() < 0.075 {
            for (mode, &target) in poses[..count].iter().enumerate() {
                if mode != 0 && target.distance(&prediction) < 0.002 {
                    continue;
                }
                self.propose_layers(&pr, target, step, current, &mut push);
            }
        }
        if g.pickup && self.dt >= 2.5 && from < 12 {
            self.propose_opposing_turns(&pr, prediction, &mut push);
        }
        rank_all(&mut choices, |a, b| a.score > b.score);
        let strongest = choices[0].score;
        // Retain independent layer widths until the fingers lift. Deduplicate
        // the proposals using their poses before the more expensive refit.
        let limit = if g.pickup { 12 } else { 7 };
        let separation = if g.pickup { 0.47 } else { 0.4 };
        let mut selected: Vec<Estimate> = Vec::with_capacity(limit);
        for mut q in choices {
            if selected.len() >= limit || q.score < strongest - 5.2 {
                break;
            }
            if selected.iter().any(|a| {
                a.cut == q.e.cut
                    && (a.angle - q.e.angle).abs() < separation
                    && (!g.pickup || a.p.distance(&q.e.p) < 0.15)
            }) {
                continue;
            }
            selected.push(q.e);
            let motion = self.track(p, prediction, q.e.cut, reduced);
            refine(&pr, &mut q.e, &motion, 3, 1.15 * self.dt.min(1.5), 0.37);
            if self.boundary_weight > 0.0 {
                self.outline.adjust(
                    &pr,
                    &mut q.e,
                    &motion,
                    self.boundary_weight,
                    self.use_contour,
                );
            }
            q.prior = self.penalty(p, q.e.cut, q.e.angle);
            q.score = p.total + self.rate() * q.e.value - q.prior;
            if reduced {
                // Head-on, a far face turn cannot move the near stickers.
                // Prefer less whole-cube motion in the image plane.
                let spin = dot(q.e.p.r, p.p.u);
                q.score -= 2.15 * spin * spin;
                if q.e.cut >= 0 && q.e.angle.abs() > Q * 0.5 {
                    let c = &g.cuts[q.e.cut as usize];
                    if c.width == 2 || !c.outside {
                        q.score -= 2.4;
                    }
                    if c.outside && (c.width == 1 || c.width == 3) {
                        let side = (if c.mask & 8 != 0 { 1.0 } else { -1.0 })
                            * (if c.width == 3 { -1.0 } else { 1.0 });
                        let near = side * p.p.t[c.axis as usize];
                        if near < -0.75 {
                            q.score -= 2.75 * -near;
                        }
                    }
                }
            }
            result.push(q);
        }
    }

    pub(crate) fn commit(&self, q: &Choice, src: &PathNode) -> PathNode {
        let mut node = *src;
        node.p = q.e.p;
        node.prev = src.p;
        node.cut = q.e.cut;
        node.speed = if node.cut < 0 {
            0.0
        } else {
            clip(
                q.e.angle - if node.cut == src.cut { src.angle } else { 0.0 },
                0.65 * self.dt,
            )
        };
        node.angle = q.e.angle;
        if self.g.camera_colors {
            node.rest_age = 0;
            node.rest_evidence = 0.0;
        }
        node.parent = q.from;
        node.action = -1;
        node.observed = q.e.quality;
        node.total = q.score;
        node.weight = q.score - src.total;
        node.age += 1;
        if node.cut >= 0 && node.angle.abs() > Q * 0.5 {
            let sign = if node.angle > 0.0 { 1 } else { -1 };
            let cut = &self.g.cuts[node.cut as usize];
            let jumps = if self.g.pickup && node.angle.abs() > 1.5 * Q {
                2
            } else {
                1
            };
            let op = cut.index(sign * jumps);
            node.angle -= sign as f32 * Q * jumps as f32;
            node.action = op;
            node.last = op;
            node.age = 0;
            node.board = self.g.op[op as usize].apply(&src.board, self.g.count);
            node.steps += 1;
        }
        if node.angle.abs() < 0.075 && node.speed.abs() < 0.105 {
            node.angle = 0.0;
            node.cut = -1;
            node.speed = 0.0;
        }
        node
    }

    pub(crate) fn tick(
        &mut self,
        src: &[PathNode],
        defer: Option<&mut DeferredLayer>,
    ) -> R<Vec<PathNode>> {
        if self.boundary_weight > 0.0 {
            self.outline = PoseBoundary::new(&self.im);
        }
        if self.phase == Phase::Pairing && !src.is_empty() && src[0].action >= 0 {
            let op = &self.g.op[src[0].action as usize];
            self.last_width[(op.axis * 2 + (op.mask & 1)) as usize] = op.mask.count_ones() as i32;
        }
        let mut all = Vec::new();
        for (i, node) in src.iter().enumerate() {
            self.expand(node, i as i32, &mut all);
        }
        rank_all(&mut all, |a, b| a.score > b.score);
        let mut out: Vec<PathNode> = Vec::new();
        for q in &all {
            if out.len() >= self.width as usize || q.score < all[0].score - Self::BAND {
                break;
            }
            let n = self.commit(q, &src[q.from as usize]);
            let mut same = 0;
            for v in &out {
                if v.board != n.board {
                    continue;
                }
                same += 1;
                let alike = (n.cut == v.cut && (n.angle - v.angle).abs() < 0.21)
                    || n.angle.abs() + v.angle.abs() < 0.24;
                if alike && n.p.distance(&v.p) < 0.025 {
                    same = self.width;
                }
            }
            if same >= 3.max(self.width / 3) {
                continue;
            }
            out.push(n);
        }
        if out.is_empty() {
            return Err("No pose survived".into());
        }
        if self.g.bg.active() {
            self.update_colors(&out);
        }
        let first = out[0].total;
        if let Some(defer) = defer {
            // Keep the best excluded proposal for each distinct board.
            // The primary beam keeps its own per-board pose allowance.
            defer.base = first;
            let later = &mut defer.nodes;
            for q in &all {
                if q.score < first - Self::BAND || later.len() >= (self.width / 2) as usize {
                    break;
                }
                let mut n = self.commit(q, &src[q.from as usize]);
                if out.iter().chain(later.iter()).any(|v| v.board == n.board) {
                    continue;
                }
                n.total -= first;
                later.push(n);
            }
        }
        for p in &mut out {
            p.total -= first;
        }
        Ok(out)
    }
}
