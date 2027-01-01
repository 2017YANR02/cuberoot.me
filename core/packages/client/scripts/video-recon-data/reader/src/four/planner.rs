//! Compare camera motion, a hold and the 81 possible layer turns. Every
//! surviving candidate carries a real, complete 96-sticker permutation.
use super::{
    order_by, partial_sort, require, Adjust, Advice, Beam, Context, Planner, Prior, Settings,
    Sight, Track,
};
use crate::projection::{
    dot, optimize, sq, Anchor, Field, Frame, Movie, Pattern, Pose, Profile, Read,
};
use std::collections::HashSet;

#[derive(Clone, Copy, Default)]
struct Proposal {
    parent: usize,
    action: usize,
    score: f32,
    value: f32,
    fit: f32,
    mass: f32,
    pose: Pose,
}

impl Context {
    // Halfway through a fast regrip the nearest orientation may swap faces.
    // Compare all physically plausible neighbours against the same image.
    #[inline]
    fn rotations_near(
        &self,
        p: Pose,
        reference: Pose,
        broaden: bool,
        mut apply: impl FnMut(usize),
    ) {
        if !broaden {
            apply(self.g.nearest_rot(&p, &reference));
        } else {
            for (i, r) in self.g.variants.iter().enumerate() {
                if r.mul(p).angle(&reference) < self.opening.orientation {
                    apply(i);
                }
            }
        }
    }

    fn guide(&self, hint: &mut Advice, t: &Track, i: i32) {
        let plan = &self.plan;
        let guided = if self.reverse {
            plan.locked() || plan.pace > 0.
        } else {
            plan.guided
        };
        if guided {
            let mut primary_axis = None;
            if plan.locked() && (self.reverse || !plan.any_axis) {
                for f in 0..6 {
                    if i32::from(t.s[16 * f + 5]) == plan.primary {
                        for a in 0..3 {
                            if self.g.norm[16 * f][a] != 0. {
                                primary_axis = Some(a as i32);
                            }
                        }
                    }
                }
            }
            for turn in &self.g.moves[1..] {
                let cost = &mut hint.penalty[turn.id];
                if primary_axis.is_some_and(|axis| turn.axis != axis)
                    && ((turn.width == 2 && !turn.inner)
                        || (turn.width == 1 && turn.inner)
                        || (!self.reverse && plan.level != 0. && (turn.width == 3 || turn.inner)))
                {
                    *cost = 1000.;
                    continue;
                }
                if (t.age as f32) < plan.pace && t.count > 0 {
                    *cost += self.pace_factor * (plan.pace - t.age as f32);
                }
                if turn.width == 3 {
                    *cost += plan.triple;
                }
                if !self.reverse && t.age < plan.speed {
                    *cost = 1000.;
                }
            }
        }
        if self.opening.conservative {
            for turn in &self.g.moves[1..] {
                if turn.width == 3 {
                    hint.penalty[turn.id] += 0.70;
                }
                if turn.inner {
                    hint.penalty[turn.id] += 14.;
                }
            }
        }
        if self.opening.active && i < self.opening.rest {
            for cost in &mut hint.penalty[1..] {
                *cost += 24.;
            }
        }
    }
}

struct Observations<'a> {
    ctx: &'a Context,
    field: &'a Field,
    contour: &'a super::shape::Cover,
    side: f32,
}

impl Observations<'_> {
    fn insert(&self, views: &mut Vec<Sight>, p: Pose) {
        if p.s < self.side * 0.18 || p.s > self.side * 0.68 {
            return;
        }
        if views.iter().any(|v| {
            sq((v.pose.x - p.x) / p.s) + sq((v.pose.y - p.y) / p.s) < 0.004
                && p.change(&v.pose) < 0.0015
                && p.angle(&v.pose) < 0.003
        }) {
            return;
        }
        let mut read = Read::default();
        read.sample(&self.ctx.g, self.ctx.profile, self.field, &p, 0.365);
        if read.mass > 2. {
            views.push(Sight {
                pose: p,
                read,
                outside: self.contour.penalty(p),
            });
        }
    }
}

fn strongest(scores: &[f32; 82], hint: &Advice, weight: f32) -> f32 {
    let mut best = scores[0];
    for (&score, &cost) in scores[1..].iter().zip(&hint.penalty[1..]) {
        best = best.max(score - weight * cost);
    }
    best
}

fn motion_views(p: Pose, previous: Pose, frame: &Frame, old: &Frame) -> [Pose; 5] {
    [
        p,
        Pose {
            x: p.x + 0.78 * (p.x - previous.x),
            y: p.y + 0.78 * (p.y - previous.y),
            ..p
        },
        Pose {
            x: frame.dx,
            y: frame.dy,
            ..p
        },
        Pose {
            x: p.x + (frame.dx - old.dx),
            y: p.y + (frame.dy - old.dy),
            ..p
        },
        Pose {
            x: p.x + (frame.sx - old.sx),
            y: p.y + (frame.sy - old.sy),
            ..p
        },
    ]
}

impl<'a> Planner<'a> {
    pub(super) fn new(
        m: &'a Movie,
        ctx: Context,
        settings: Settings,
        field: Field,
        strength: f32,
    ) -> Self {
        let goal = ctx.g.canon(&ctx.g.solved);
        Self {
            m,
            ctx,
            settings,
            field,
            history: vec![],
            views: vec![],
            hints: vec![],
            patterns: vec![],
            priors: vec![],
            contour: super::shape::Cover::new(strength),
            goal,
        }
    }

    pub(super) fn start(&mut self, a: Anchor) {
        self.history.clear();
        let plan = &mut self.ctx.plan;
        if plan.level != 0. {
            for j in (0..96).step_by(16) {
                if i32::from(a.state[j + 5]) == plan.primary {
                    plan.floor = self.ctx.g.norm[j];
                }
            }
            if dot(a.pose.u, plan.floor) > -0.40 {
                plan.level = 0.;
            }
        }
        let first = Track {
            node: if self.ctx.lattice.nodes.is_empty() {
                -1
            } else {
                0
            },
            p: a.pose,
            s: a.state,
            fit: 1.,
            ..Track::default()
        };
        self.history.push(Beam {
            i: a.i,
            nodes: vec![first],
        });
    }

    fn prepare_field(&mut self, i: i32) {
        let frame = &self.m.frames[i as usize];
        self.field.build(frame);
        if self.ctx.reverse {
            self.contour.fit(frame, self.m.side);
        }
        let age = (i - self.history[0].i).abs() as f32;
        let scale = self.history[0].nodes[0].p.s;
        let rate = self.ctx.rate;
        let duration = if self.settings.rev {
            8. * rate
        } else {
            17. * rate
        };
        let blend = (1. - (age - 3. * rate).max(0.) / duration).clamp(0., 1.);
        let weight = match self.ctx.profile {
            Profile::Motion => 0.97,
            Profile::Fluid => 1.056,
            _ => 1.024,
        };
        self.field.side = self.m.side * weight * (1. - blend) + 3. * scale * blend;
        if self.ctx.opening.active {
            self.field.side *= self.ctx.opening.width;
            let mut sum = 0.;
            let mut n = 0.;
            for f in
                &self.m.frames[(i - 4).max(0) as usize..self.m.frames.len().min(i as usize + 5)]
            {
                let dx = f.dz * 0.65;
                if dx > self.field.side * 0.71 && dx < self.field.side * 1.36 {
                    sum += dx;
                    n += 1.;
                }
            }
            if n > 0. {
                self.field.side += self.ctx.opening.dynamic_scale * (sum / n - self.field.side);
            }
        }
    }

    fn propose(&mut self, i: i32) {
        self.prepare_field(i);
        let ctx = &self.ctx;
        let prior = self.history.last().unwrap();
        let frame = &self.m.frames[i as usize];
        let old = &self.m.frames[prior.i as usize];
        let count = prior.nodes.len();
        self.hints.resize(count, Advice::default());
        self.patterns.resize(count, Pattern::default());
        self.priors.resize(count, Prior::default());
        self.views.clear();
        let obs = Observations {
            ctx,
            field: &self.field,
            contour: &self.contour,
            side: self.m.side,
        };
        for &p in &frame.views {
            obs.insert(&mut self.views, p);
        }
        for (j, t) in prior.nodes.iter().enumerate() {
            let p = t.p;
            let previous = if t.from >= 0 {
                self.history[self.history.len() - 2].nodes[t.from as usize].p
            } else {
                p
            };
            self.hints[j].build(ctx, t, &self.settings);
            ctx.guide(&mut self.hints[j], t, i);
            self.patterns[j].set(&ctx.g, &t.s);
            self.priors[j] = Prior {
                old: p,
                prev: previous,
                side: self.field.side,
                location_x: frame.dx,
                location_y: frame.dy,
                angle: self.settings.angle,
                position: self.settings.fixed,
            };
            if j <= self.settings.camera * 2 {
                for q in motion_views(p, previous, frame, old) {
                    obs.insert(&mut self.views, q);
                }
            }
        }
        if self.views.is_empty() {
            let pose = prior.nodes[0].p;
            let mut read = Read::default();
            read.sample(&ctx.g, ctx.profile, &self.field, &pose, 0.365);
            self.views.push(Sight {
                pose,
                read,
                outside: 0.,
            });
        }
        // Optimise a diverse subset of camera poses. A refined pose can then
        // support any parent, even one with a different puzzle orientation.
        let mut initial = Vec::new();
        let mut scores = [0.; 82];
        for (j, t) in prior
            .nodes
            .iter()
            .take(self.settings.camera * 2)
            .enumerate()
        {
            for sight in &self.views {
                ctx.rotations_near(sight.pose, t.p, self.settings.reorient, |rot| {
                    let pose = ctx.g.variants[rot].mul(sight.pose);
                    self.patterns[j].score(&ctx.g, &sight.read, &mut scores, rot as i32);
                    let best = strongest(&scores, &self.hints[j], 0.64);
                    let score = best - self.priors[j].penalty(ctx, &pose) - sight.outside
                        + 0.26 * (t.score - prior.nodes[0].score);
                    initial.push(Adjust {
                        parent: j,
                        score,
                        pose,
                    });
                });
            }
        }
        order_by(&mut initial, |a| a.score);
        let mut chosen: Vec<Pose> = Vec::with_capacity(self.settings.camera);
        for guess in initial {
            if chosen.len() >= self.settings.camera {
                break;
            }
            if chosen
                .iter()
                .any(|old| old.distance(&ctx.g.nearest(&guess.pose, old)) < 0.014)
            {
                continue;
            }
            chosen.push(guess.pose);
            let j = guess.parent;
            let mut pose = guess.pose;
            let objective = |now: Pose| {
                let mut read = Read::default();
                read.sample(&ctx.g, ctx.profile, &self.field, &now, 0.37);
                self.patterns[j].score(&ctx.g, &read, &mut scores, -1);
                strongest(&scores, &self.hints[j], 0.65)
                    - self.priors[j].penalty(ctx, &now)
                    - self.contour.penalty(now)
            };
            optimize(&mut pose, objective, &[0.20, 0.12, 0.067, 0.036, 0.019]);
            obs.insert(&mut self.views, pose);
        }
    }

    fn candidates(&self, j: usize, t: &Track, candidates: &mut Vec<Proposal>) {
        let ctx = &self.ctx;
        let plan = &ctx.plan;
        let cost = &self.hints[j].penalty;
        let mut best = [Proposal {
            score: -1e15,
            ..Proposal::default()
        }; 82];
        let mut scores = [0.; 82];
        for v in &self.views {
            ctx.rotations_near(v.pose, t.p, self.settings.reorient && j < 48, |rot| {
                let aligned = ctx.g.variants[rot].mul(v.pose);
                let b = self.priors[j].penalty(ctx, &aligned) + v.outside;
                // Guided passes tolerate detector jumps unless gated.
                if b > 12.
                    && !ctx.profile.motion()
                    && (!plan.guided || (!ctx.reverse && plan.gated))
                {
                    return;
                }
                self.patterns[j].score(&ctx.g, &v.read, &mut scores, rot as i32);
                for k in 0..82 {
                    let mut score = scores[k] - cost[k] - b;
                    if k != 0 && plan.hidden > 0. && scores[k] < scores[0] + 0.55 {
                        score -= plan.hidden;
                    }
                    if k != 0 && ctx.opening.conservative && scores[k] < scores[0] + 1.1 {
                        score -= 1.8;
                    }
                    if score > best[k].score {
                        best[k] = Proposal {
                            parent: j,
                            action: k,
                            score,
                            value: scores[k],
                            mass: v.read.mass,
                            pose: aligned,
                            fit: if v.read.mass > 0. {
                                self.field.loss + scores[k] / v.read.mass
                            } else {
                                0.
                            },
                        };
                    }
                }
            });
        }
        let status = (ctx.reverse && ctx.lattice.up >= 0 && !ctx.lattice.active(t.node))
            .then(|| ctx.progress.assess(&t.s));
        let before = if plan.enabled {
            plan.assess(&t.s).0
        } else {
            0.
        };
        let peak = best.iter().fold(-1e15_f32, |peak, p| peak.max(p.score));
        let cutoff = peak - if plan.enabled { 6. } else { 7.5 };
        for mut p in best {
            if p.score <= cutoff || p.score <= -500. {
                continue;
            }
            if let Some(status) = status {
                let after = if p.action != 0 {
                    ctx.progress.assess(&ctx.g.moves[p.action].apply(&t.s))
                } else {
                    status
                };
                p.score += t.score + ctx.progress.transition(&status, &after, p.action);
            } else if plan.enabled {
                let (now, penalty) = plan.assess(&ctx.g.moves[p.action].apply(&t.s));
                if penalty > 500. {
                    continue;
                }
                p.score += t.score + plan.gain * (now - before) + plan.persistence * now - penalty;
            } else {
                p.score += t.score;
            }
            candidates.push(p);
        }
    }

    pub(super) fn extend(&mut self, i: i32) -> Result<(), String> {
        self.settings.clock = (i - self.history[0].i).abs();
        self.propose(i);
        let ctx = &self.ctx;
        let prev = self.history.last().unwrap();
        let mut candidates = Vec::new();
        for (j, t) in prev.nodes.iter().enumerate() {
            self.candidates(j, t, &mut candidates);
        }
        if ctx.reverse && candidates.is_empty() {
            eprintln!("lost frame {i}");
        }
        require(!candidates.is_empty(), "Lost the puzzle during tracking")?;
        let sorted = candidates.len().min(self.settings.beam * 5);
        partial_sort(&mut candidates, sorted, |p| p.score);
        let mut seen = HashSet::with_capacity(self.settings.beam);
        let mut nodes = Vec::with_capacity(self.settings.beam);
        let lattice = &ctx.lattice;
        for z in &candidates[..sorted] {
            let t = &prev.nodes[z.parent];
            let a = &ctx.g.moves[z.action];
            let s = a.apply(&t.s);
            let mut key = ctx.g.canon(&s);
            let mut node = -1;
            if ctx.pll && t.node >= 0 && lattice.nodes[t.node as usize].terminal {
                node = t.node;
            }
            if lattice.active(t.node) {
                node = if z.action != 0 {
                    lattice.nodes[t.node as usize].child(z.action)
                } else {
                    t.node
                };
                require(node >= 0, "No transition")?;
            }
            if ctx.reverse {
                node = lattice.advance(node);
            }
            if (ctx.profile == Profile::FinalLayers || ctx.profile.motion())
                && self.settings.rev
                && key == self.goal
                && (z.action != 0 || t.count != 0)
            {
                continue;
            }
            // A repeated state can still represent a distinct lattice branch.
            if node >= 0 {
                key ^= ((node + 1) as u64).wrapping_mul(0x9E3779B97F4A7C15);
            }
            if !seen.insert(key) {
                continue;
            }
            let mut b = Track {
                node,
                from: z.parent as i32,
                p: z.pose,
                fit: z.fit,
                mass: z.mass,
                action: z.action,
                score: z.score,
                value: z.value,
                s,
                last: t.last,
                age: t.age + 1,
                count: t.count,
                faces: t.faces,
                run: t.run,
            };
            if z.action != 0 {
                b.last = z.action;
                b.age = 1;
                b.count += 1;
                b.run = if a.axis == ctx.g.moves[t.last].axis {
                    t.run + 1
                } else {
                    1
                };
                if a.width == 1 && !a.inner {
                    b.faces |= 1 << (2 * a.axis + i32::from(a.lo != 0));
                }
            }
            nodes.push(b);
            if nodes.len() >= self.settings.beam {
                break;
            }
        }
        require(!nodes.is_empty(), "No admissible frame transition")?;
        self.history.push(Beam { nodes, i });
        Ok(())
    }

    pub(super) fn run(&mut self, a: Anchor) -> Result<(), String> {
        self.start(a);
        for i in self.settings.frames(a.i, self.m.frames.len()).skip(1) {
            self.extend(i)?;
            let lead = &self.history.last().unwrap().nodes[0];
            // The worker overlays this provisional pose on the exact frame.
            #[cfg(target_arch = "wasm32")]
            if !self.ctx.reverse && lead.mass > 0. {
                println!(
                    "preview {i} {} {}",
                    lead.p,
                    crate::projection::state_text(&lead.s)
                );
            }
            if self.ctx.is_oll
                && lead.node >= 0
                && self.ctx.lattice.nodes[lead.node as usize].terminal
                && lead.age >= 9
                && lead.fit > 0.75
                && lead.mass > 8.
            {
                break;
            }
        }
        Ok(())
    }

    // A release can resemble another turn. Backtrack from a verified solution
    // near the finish even when it has fallen behind the leading projection.
    pub(super) fn completed(&mut self) -> usize {
        let g = &self.ctx.g;
        let count = self.history.len();
        for j in (count.saturating_sub(29)..count).rev() {
            for (k, t) in self.history[j].nodes.iter().enumerate() {
                if t.fit <= 0.75 || t.mass <= 8. || g.canon(&t.s) != self.goal {
                    continue;
                }
                if !g.rotations.iter().any(|r| r.apply(&g.solved) == t.s) {
                    continue;
                }
                self.history.truncate(j + 1);
                return k;
            }
        }
        0
    }
}
