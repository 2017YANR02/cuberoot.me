//! Motion and camera costs for the sparse 4x4 beam. The reverse reader has
//! its own timing model, independent of which way a given pass traverses frames.
use super::{Beam, Context, Settings, Track};
use crate::projection::{dot, sq, Move, Movie, Pose, Profile};

#[derive(Clone, Copy, Debug)]
pub(super) struct Opening {
    pub active: bool,
    pub dynamic_scale: f32,
    pub wide: f32,
    pub inner: f32,
    pub orientation: f32,
    pub width: f32,
    pub conservative: bool,
    pub rest: i32,
}

impl Default for Opening {
    fn default() -> Self {
        Self {
            active: false,
            dynamic_scale: 0.0,
            wide: 0.8,
            inner: 1.6,
            orientation: 1.58,
            width: 1.0,
            conservative: false,
            rest: 0,
        }
    }
}

impl Opening {
    // A pickup can shift a stationary puzzle sideways before the first turn.
    pub fn estimate_rest(movie: &Movie) -> i32 {
        let Some(first) = movie.frames.first() else {
            return 0;
        };
        let mut n = 0;
        for frame in &movie.frames {
            if first.dy - frame.dy > 0.20 * first.dz
                || (first.dx - frame.dx).abs() > 0.53 * first.dz
            {
                break;
            }
            n += 1;
        }
        if n < 6 {
            0
        } else {
            n - 1
        }
    }

    pub fn begins(beam: &Beam, ctx: &Context) -> bool {
        let mut pass = 0;
        let mut count = 0;
        for t in beam.nodes.iter().take(10) {
            let h = ctx.progress.assess(&t.s);
            if h.axis >= 0 && h.pairs <= 3 && h.lanes <= 1 {
                pass += 1;
            }
            count += 1;
        }
        count >= 6 && 4 * pass > 3 * count
    }
}

const BLOCKED: f32 = 1000.0;

#[derive(Clone, Copy, Debug)]
pub(super) struct Advice {
    pub penalty: [f32; 82],
}

impl Default for Advice {
    fn default() -> Self {
        Self { penalty: [0.0; 82] }
    }
}

fn same_layers(a: &Move, b: &Move) -> bool {
    a.axis == b.axis && a.lo == b.lo && a.hi == b.hi
}

fn slice_half(a: &Move) -> bool {
    a.half && (a.inner || a.width == 2)
}

fn lattice_wait(waiting: f32) -> f32 {
    if waiting >= 7.0 {
        5.0
    } else if waiting >= 5.0 {
        2.7
    } else if waiting >= 3.0 {
        1.2
    } else if waiting >= 2.0 {
        0.38
    } else {
        0.0
    }
}

fn hold_cost(profile: Profile, t: &Track, set: &Settings) -> f32 {
    if t.count == 0 {
        return 0.0;
    }
    if profile.motion() && set.rev && set.only < 3 {
        return match t.age {
            5.. => 1.8,
            3.. => 0.88,
            2 => 0.21,
            _ => 0.0,
        };
    }
    if !profile.cadence() {
        return 0.0;
    }
    set.tempo
        * match t.age {
            5.. => 1.7,
            3.. => 0.84,
            2 => 0.28,
            _ => 0.0,
        }
}

// Compute colour structure once per parent, before scoring its 81 turns.
struct Motion {
    paired: bool,
    reduced: bool,
    safe_axis: Option<i32>,
}

impl Motion {
    fn assess(ctx: &Context, t: &Track, set: &Settings) -> Self {
        let mut paired = true;
        let mut reduced = true;
        for face in t.s.chunks_exact(16) {
            paired &= face[1] == face[2]
                && face[4] == face[8]
                && face[7] == face[11]
                && face[13] == face[14];
            reduced &= face[5] == face[6] && face[5] == face[9] && face[5] == face[10];
        }
        let mut safe_axis = None;
        if ctx.reverse && set.rev && ctx.lattice.up >= 0 {
            safe_axis = ctx.progress.assess(&t.s).safe_axis();
        }
        Self {
            paired,
            reduced,
            safe_axis,
        }
    }

    fn layer_cost(&self, ctx: &Context, t: &Track, set: &Settings, a: &Move) -> f32 {
        let mut cost = if a.inner {
            set.inner_cost + if a.width == 2 { 0.15 } else { 0.6 }
        } else if a.width == 2 {
            set.wide_cost
        } else if a.width == 3 {
            if set.pickup {
                0.28
            } else {
                0.58
            }
        } else {
            0.0
        };
        if ctx.reverse && ctx.opening.active && !self.reduced {
            if a.inner {
                cost += ctx.opening.inner - 1.6;
            } else if a.width == 2 {
                cost += ctx.opening.wide - 0.8;
            }
        }
        if set.rev && self.reduced && (a.inner || a.width == 2) {
            cost += 0.6;
        }
        if set.rev && set.only >= 3 {
            if a.inner && a.width == 1 {
                cost += 1.15;
            }
            // Breaking paired wings with monochrome centres is expensive.
            let crosses = if a.inner { a.width == 1 } else { a.width == 2 };
            if crosses && self.reduced && self.paired {
                if set.only == 3 {
                    cost += if ctx.reverse { ctx.disrupt } else { 4.8 };
                }
                if set.only == 4 && t.count < 55 {
                    cost += 90.0;
                }
            }
            if let Some(axis) = self.safe_axis {
                if a.axis == axis && a.width == 2 && !a.inner {
                    cost -= ctx.progress.sides;
                }
                if a.axis != axis && crosses {
                    cost += ctx.progress.disrupt;
                }
            }
            if a.inner && a.width == 2 && t.count > 12 {
                cost += 1.55;
            }
        }
        cost
    }
}

// At pickup, opposite layers and consecutive quarter turns on one axis
// often build the first bars. Either direction may run a pickup pass.
fn multi_cost(ctx: &Context, t: &Track, pickup: bool, a: &Move, last: &Move) -> f32 {
    if a.axis != last.axis {
        return 0.0;
    }
    if !same_layers(a, last) {
        return if pickup { 0.05 } else { 0.96 };
    }
    if a.half || last.half || a.id == last.inv {
        if ctx.reverse {
            return if t.age as f32 <= 4.0 * ctx.rate {
                7.0
            } else {
                4.0
            };
        }
        return if t.age <= 3 { 6.0 } else { 3.0 };
    }
    match (pickup, t.age <= 3) {
        (true, true) => 0.15,
        (true, false) => 0.4,
        (false, true) => 0.45,
        (false, false) => 1.8,
    }
}

impl Advice {
    pub fn build(&mut self, ctx: &Context, t: &Track, set: &Settings) {
        if !ctx.reverse && ctx.pll && t.node >= 0 && ctx.lattice.nodes[t.node as usize].terminal {
            self.penalty.fill(BLOCKED);
            self.penalty[0] = 0.0;
            return;
        }
        if ctx.lattice.active(t.node) {
            self.lattice_costs(ctx, t, set);
            return;
        }

        let profile = ctx.profile;
        let last = &ctx.g.moves[t.last];
        let speed = if ctx.reverse {
            let age = t.age as f32;
            if age < ctx.rate {
                set.rapid
            } else if age < 2.0 * ctx.rate {
                0.32
            } else {
                0.0
            }
        } else {
            match t.age {
                1 => set.rapid,
                2 => 0.32,
                _ => 0.0,
            }
        };
        let motion = profile.motion().then(|| Motion::assess(ctx, t, set));
        let run_limit = if set.pickup { 4 } else { 2 };
        self.penalty[0] = hold_cost(profile, t, set);
        for a in &ctx.g.moves[1..] {
            let bit = 1u32 << (2 * a.axis + i32::from(a.lo != 0));
            let known_axis = t.faces & (3 << (2 * a.axis)) != 0;
            let same = last.axis == a.axis;
            let repeat = same_layers(a, last);
            let inverse = a.id == last.inv;
            let half = a.half || last.half;
            let force_outer = set.force_outer > set.clock && (a.inner || a.width == 2);
            let narrow = set.rev
                && t.count < set.narrow
                && (a.inner
                    || a.width != 1
                    || (t.faces | bit).count_ones() > 2
                    || (t.faces & bit == 0 && known_axis));
            let final_layers = profile == Profile::FinalLayers
                && set.rev
                && t.count < set.narrow.min(12)
                && same
                && ((a.q + last.q) % 4 == 0 || half);
            if force_outer
                || narrow
                || final_layers
                || (set.only == 1 && a.width == 2)
                || (matches!(set.only, 1 | 2 | 6) && a.inner)
            {
                self.penalty[a.id] = BLOCKED;
                continue;
            }

            let mut cost = if let Some(motion) = &motion {
                let layer = motion.layer_cost(ctx, t, set, a);
                let multi = multi_cost(ctx, t, set.pickup, a, last);
                let mut value = set.base + speed + multi + layer + if a.half { 0.40 } else { 0.0 };
                if same && t.run >= run_limit {
                    value += if set.pickup { 1.4 } else { 3.4 };
                }
                if set.rev && t.count < 19 && set.only < 3 {
                    if t.faces != 0 && t.faces & bit == 0 {
                        if t.faces.count_ones() >= 2 {
                            value += 1.6;
                        }
                        if known_axis {
                            value += 1.5;
                        }
                    }
                    if t.count < 12 && same && (half || inverse) {
                        value += 3.2;
                    }
                    if a.inner || a.width == 2 {
                        value += 1.2;
                    }
                }
                value
            } else {
                let bad = if !same {
                    0.0
                } else if !repeat {
                    0.44
                } else if inverse && t.age <= 4 {
                    4.0
                } else if t.age <= 1 {
                    4.5
                } else {
                    1.0
                };
                let mut complexity = match (a.inner, a.width) {
                    (true, 2) => 4.0,
                    (true, _) => set.inner_cost,
                    (false, 2) => 0.21,
                    _ => 0.06,
                };
                if set.rev && a.width == 2 && !a.inner {
                    complexity += set.wide_cost;
                }
                let half_cost = match (a.half, profile.cadence()) {
                    (true, true) => 0.37,
                    (true, false) => 0.48,
                    _ => 0.0,
                };
                set.base + speed + bad + complexity + half_cost
            };

            let reduction = &ctx.reduction;
            if a.width == 3 {
                cost += reduction.triple;
            }
            if same && reduction.repeat > 0.0 {
                let paired_layers = repeat || a.lo == last.hi + 1 || a.hi + 1 == last.lo;
                if paired_layers && last.half && a.half {
                    cost += reduction.repeat * 2.0;
                } else if paired_layers && inverse {
                    cost += reduction.repeat;
                } else if t.run >= 2 {
                    cost += reduction.repeat * 0.5;
                }
            }
            if profile.cadence() && set.rev {
                if t.count < 19 {
                    let fixed = if !a.inner && a.width == 1 {
                        if t.faces & bit == 0 && t.faces.count_ones() >= 2 {
                            1.0
                        } else {
                            0.0
                        }
                    } else {
                        0.56
                    };
                    cost += set.fixed * fixed;
                }
                if t.count < 4 && a.inner {
                    cost += 1.5;
                }
                if t.run >= 2 && repeat {
                    cost += 1.9;
                }
                if profile == Profile::FinalLayers {
                    if t.count < 10 && same && inverse {
                        cost += 7.0;
                    }
                    if t.count < 10 && same && (half || t.run >= 2) {
                        cost += 4.0;
                    }
                    if t.count > 5 && t.count < 35 && a.inner {
                        cost += 3.0;
                    }
                }
            }
            self.penalty[a.id] = cost;
        }
    }

    // A generic last-layer sequence constrains the next turn. The forward
    // PLL pass holds the final position once the whole sequence is observed.
    fn lattice_costs(&mut self, ctx: &Context, t: &Track, set: &Settings) {
        let moves = &ctx.g.moves;
        let last = &moves[t.last];
        self.penalty.fill(BLOCKED);
        let waiting = if ctx.reverse {
            t.age as f32 / ctx.rate
        } else {
            t.age as f32
        };
        let pll = !ctx.reverse && ctx.pll;
        self.penalty[0] = if ctx.reverse {
            if ctx.lattice.interval(t.node) {
                0.075
            } else if t.count == 0 {
                (ctx.early_drop * (set.clock as f32 / ctx.rate - ctx.grace).max(0.0)).min(3.0)
            } else {
                ctx.lattice_slow * lattice_wait(waiting) / ctx.rate
            }
        } else if pll {
            0.0
        } else if t.count == 0 {
            match set.clock {
                7.. => 4.0,
                5.. => 1.5,
                _ => 0.0,
            }
        } else {
            lattice_wait(waiting)
        };
        let rapid = if ctx.reverse {
            waiting < 1.0
        } else {
            t.age == 1
        };
        let quick = if ctx.reverse {
            waiting < 2.0
        } else {
            t.age == 2
        };
        let speed = if rapid {
            set.rapid
        } else if quick {
            0.15
        } else {
            0.0
        };
        for &(k, _) in &ctx.lattice.nodes[t.node as usize].next {
            let a = &moves[k];
            if pll {
                if t.count != 0 && t.age < ctx.plan.min_slice && (slice_half(a) || slice_half(last))
                {
                    continue;
                }
                self.penalty[k] = set.base + speed + if a.half { 0.18 } else { 0.0 };
                continue;
            }
            let mut cost = set.base + speed + if a.half { 0.42 } else { 0.0 };
            if rapid && a.axis != last.axis {
                cost += match (a.half, last.half) {
                    (true, true) => 3.5,
                    (false, false) => 0.0,
                    _ => 0.72,
                };
            }
            if same_layers(a, last) {
                cost += 3.0;
            }
            self.penalty[k] = cost;
        }
    }
}

#[derive(Clone, Copy, Debug, Default)]
pub(super) struct Prior {
    pub old: Pose,
    pub prev: Pose,
    pub side: f32,
    pub location_x: f32,
    pub location_y: f32,
    pub angle: f32,
    pub position: f32,
}

impl Prior {
    #[inline]
    pub fn penalty(&self, ctx: &Context, p: &Pose) -> f32 {
        let old = &self.old;
        let dt = old.angle(p);
        let ds = old.change(p);
        let dx = (p.x - old.x) / old.s;
        let dy = (p.y - old.y) / old.s;
        let acc = sq(dx - 0.57 * (old.x - self.prev.x) / old.s)
            + sq(dy - 0.57 * (old.y - self.prev.y) / old.s);
        let shift = dx * dx + dy * dy;
        let dist = (sq(p.x - self.location_x) + sq(p.y - self.location_y)) / sq(self.side);
        let size = p.s * 3.0 / self.side;
        if ctx.profile.motion() {
            let (angle_limit, scale_limit, scale_weight, size_weight) = if ctx.reverse {
                (12.0, 6.0, 170.0, 135.0)
            } else {
                (6.0, 3.0, 67.0, 118.0)
            };
            return (dt * self.angle).min(angle_limit)
                + (ds * scale_weight).min(scale_limit)
                + (size_weight * sq(size - 1.0)).min(15.0)
                + (acc * 0.73).min(4.5)
                + (shift * 0.32).min(2.5)
                + (self.position * dist).min(8.0)
                + (150.0 * sq(old.f - p.f)).min(0.88);
        }
        // Keep the detector guide neutral inside its tracking tolerance.
        let plan = &ctx.plan;
        let mut guide = 0.0;
        if plan.guided {
            let d = (dist.sqrt() - plan.margin).max(0.0);
            guide = (plan.position_weight * d * d).min(plan.cap);
            if !ctx.reverse {
                guide += plan.body * (dt - plan.limit).max(0.0);
                if plan.level != 0.0 {
                    guide += plan.level
                        * (sq((0.6 + dot(p.u, plan.floor)).max(0.0))
                            + 0.65 * sq((dot(p.t, plan.floor) - 0.08).max(0.0)));
                }
            }
        }
        let position = ctx.reduction.position;
        let size_cost = if ctx.profile.fluid() {
            (100.0 * sq(size - 1.0)).min(14.0)
        } else {
            (148.0 * sq(size - 1.0)).min(20.0)
        };
        guide
            + (dt * self.angle).min(3.2 + position)
            + (ds * 70.0).min(6.5)
            + size_cost
            + (acc * 0.57).min(4.5)
            + (shift * 0.21).min(2.3)
            + ((2.8 + position * 2.5) * dist).min(2.15 + position)
    }
}
