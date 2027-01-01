//! Viterbi alignment shared by parity reranking and pickup fitting. Each
//! column fixes the full puzzle state, leaving the pose and timing free.
use super::{advice::Prior, num, partial_sort, require, Adjust, Context, Sight, Track};
use crate::projection::{optimize, sq, Field, Frame, Geometry, Movie, Pose, PoseMath, Read, State};

const UNREACHABLE: f32 = -1e12;
const CUTOFF: f32 = -1e9;

#[derive(Clone, Copy)]
pub(super) struct Point {
    pub pose: Pose,
    prev: usize,
    age: usize,
    pub action: usize,
    pub score: f32,
    pub value: f32,
    pub fit: f32,
    pub mass: f32,
}

impl Default for Point {
    fn default() -> Self {
        Self {
            pose: Pose::default(),
            prev: 0,
            age: 1,
            action: 0,
            score: UNREACHABLE,
            value: 0.0,
            fit: 0.0,
            mass: 0.0,
        }
    }
}

pub(super) struct Alignment {
    pub track: Vec<Point>,
    pub score: f32,
}

#[derive(Clone, Copy)]
pub(super) enum Mode {
    LastLayer,
    Pickup { hold: usize },
}

impl Mode {
    fn cost(self, g: &Geometry, seq: &[usize], k: usize, age: usize, advance: bool) -> f32 {
        if !advance && k > 0 && k < seq.len() {
            return match self {
                Self::Pickup { .. } if age > 14 => 1.35,
                Self::LastLayer if age >= 5 => 1.35,
                Self::LastLayer if age >= 3 => 0.54,
                _ => 0.0,
            };
        }
        if advance && k > 1 {
            let turn = &g.moves[seq[k - 1]];
            let slow = turn.half && turn.axis != g.moves[seq[k - 2]].axis;
            return match self {
                Self::Pickup { .. } => {
                    let duration = if slow { 5.0 } else { 4.0 };
                    12.0_f32.min(1.25 * sq((duration - age as f32).max(0.0)))
                }
                Self::LastLayer => {
                    let duration = if slow { 2.5 } else { 1.8 };
                    3.0_f32.min(0.58 * sq(age as f32 - duration))
                }
            };
        }
        0.0
    }
}

fn evidence(read: &Read, state: &State, orientation: Option<&State>) -> f32 {
    let mut sum = 0.0;
    for obs in &read.obs[..read.len] {
        let index = orientation.map_or(obs.slot, |to| to[obs.slot] as usize);
        sum += obs.gain[state[index] as usize];
    }
    sum
}

pub(super) struct Refinement<'a> {
    ctx: &'a Context,
    movie: &'a Movie,
    winner: &'a [Track],
    anchor: usize,
    length: usize,
    mode: Mode,
    field: Field,
}

impl<'a> Refinement<'a> {
    pub(super) fn new(
        ctx: &'a Context,
        movie: &'a Movie,
        winner: &'a [Track],
        anchor: usize,
        length: usize,
        mode: Mode,
    ) -> Result<Self, String> {
        require(
            length < winner.len() && length <= anchor && anchor < movie.frames.len(),
            "Invalid refinement interval",
        )?;
        let expo = match mode {
            Mode::Pickup { .. } => 0.48,
            Mode::LastLayer => 1.25,
        };
        let field = Field {
            loss: 0.24,
            expo,
            side: movie.side * 0.98,
            ..Field::default()
        };
        Ok(Self {
            ctx,
            movie,
            winner,
            anchor,
            length,
            mode,
            field,
        })
    }

    fn sample(&self, pose: &Pose, read: &mut Read) {
        read.sample(&self.ctx.g, self.ctx.profile, &self.field, pose, 0.365);
    }

    fn views(
        &self,
        views: &mut Vec<Sight>,
        start: Pose,
        frame: &Frame,
        last: &Frame,
        prev: &[Point],
    ) {
        views.clear();
        let side = self.field.side;
        let mut add = |pose: Pose| {
            if pose.s < side * 0.23
                || pose.s > side * 0.46
                || views.iter().any(|v| v.pose.distance(&pose) < 0.003)
            {
                return;
            }
            let mut read = Read::default();
            self.sample(&pose, &mut read);
            views.push(Sight {
                pose,
                read,
                outside: 0.0,
            });
        };
        add(start);
        if matches!(self.mode, Mode::Pickup { .. }) {
            // A cube resting on the mat may have no usable moving-camera pose.
            let math = PoseMath::default();
            for y in [0.0, 0.11] {
                let neutral = Pose {
                    x: frame.dx,
                    y: frame.dy + y * side,
                    s: side * 0.32,
                    f: 0.028,
                    r: [1.0, 0.0, 0.0],
                    u: [0.0, 1.0, 0.0],
                    t: [0.0, 0.0, 1.0],
                };
                for h in [-0.62, -0.25, 0.15, 0.51] {
                    for t in [-0.65, -0.32, -0.12, 0.19, 0.51] {
                        let tilted = neutral.step(4, h, math).step(3, t, math);
                        for b in [-0.3, 0.0, 0.3] {
                            add(tilted.step(5, b, math));
                        }
                    }
                }
            }
        }
        for &pose in &frame.views {
            add(pose);
        }
        for base in prev.iter().filter(|base| base.score > CUTOFF) {
            add(base.pose);
            let mut moved = base.pose;
            moved.x += frame.dx - last.dx;
            moved.y += frame.dy - last.dy;
            add(moved);
        }
    }

    pub(super) fn align(&mut self, seq: &[usize]) -> Alignment {
        let n = seq.len();
        if n > self.length {
            return Alignment {
                score: UNREACHABLE,
                track: Vec::new(),
            };
        }
        let g = &self.ctx.g;
        let (angle, top, limit, hold): (f32, usize, usize, usize) = match self.mode {
            Mode::Pickup { hold } => (2.0, 28, 7, hold),
            Mode::LastLayer => (2.5, 16, 4, 0),
        };
        let mut states = Vec::with_capacity(n + 1);
        let mut state = self.winner[0].s;
        states.push(state);
        for &id in seq {
            state = g.moves[id].apply(&state);
            states.push(state);
        }
        let mut history = vec![vec![Point::default(); n + 1]; self.length + 1];
        history[0][0] = Point {
            score: 0.0,
            pose: self.winner[0].p,
            fit: 1.0,
            age: 6,
            ..Point::default()
        };
        let mut views = Vec::new();
        let mut seeds = Vec::new();
        let mut accepted = Vec::<Pose>::with_capacity(limit);
        let mut read = Read::default();
        for i in 1..=self.length {
            let (past, next) = history.split_at_mut(i);
            let prev = &past[i - 1];
            let frame_index = self.anchor - i;
            let frame = &self.movie.frames[frame_index];
            let last = &self.movie.frames[frame_index + 1];
            self.field.build(frame);
            self.views(&mut views, self.winner[i].p, frame, last, prev);
            for k in (n + i).saturating_sub(self.length)..=n.min(i) {
                if frame_index < hold && k < n {
                    continue;
                }
                let dst = &mut next[0][k];
                let state = &states[k];
                let mut prior = [Prior::default(); 2];
                let mut transition = [UNREACHABLE; 2];
                // Either hold the previous state or advance by exactly one turn.
                for a in 0..=k.min(1) {
                    let base = &prev[k - a];
                    if base.score <= CUTOFF {
                        continue;
                    }
                    let before = if i > 1 {
                        past[i - 2][base.prev].pose
                    } else {
                        base.pose
                    };
                    prior[a] = Prior {
                        old: base.pose,
                        prev: before,
                        side: self.field.side,
                        location_x: frame.dx,
                        location_y: frame.dy,
                        angle,
                        position: 18.0,
                    };
                    transition[a] = base.score - self.mode.cost(g, seq, k, base.age, a != 0);
                }
                if transition[0].max(transition[1]) < CUTOFF {
                    continue;
                }
                let prior_value = |p: &Pose| {
                    let mut best = (UNREACHABLE, 0);
                    for a in 0..2 {
                        if transition[a] > CUTOFF {
                            let score = transition[a] - prior[a].penalty(self.ctx, p);
                            if score > best.0 {
                                best = (score, a);
                            }
                        }
                    }
                    best
                };
                seeds.clear();
                for view in &views {
                    for (r, variant) in g.variants.iter().enumerate() {
                        let pose = variant.mul(view.pose);
                        let score = evidence(&view.read, state, Some(&g.rotations[r].to))
                            + prior_value(&pose).0;
                        seeds.push(Adjust {
                            parent: k,
                            score,
                            pose,
                        });
                    }
                }
                let keep = top.min(seeds.len());
                partial_sort(&mut seeds, keep, |seed| seed.score);
                accepted.clear();
                for seed in &seeds[..keep] {
                    let mut pose = seed.pose;
                    if accepted.iter().any(|p| pose.distance(p) < 0.036) {
                        continue;
                    }
                    accepted.push(pose);
                    let objective = |p: Pose| {
                        self.sample(&p, &mut read);
                        evidence(&read, state, None) + prior_value(&p).0
                    };
                    let score = optimize(&mut pose, objective, &[0.21, 0.13, 0.07, 0.04, 0.024]);
                    if score > dst.score {
                        let a = prior_value(&pose).1;
                        self.sample(&pose, &mut read);
                        let value = evidence(&read, state, None);
                        *dst = Point {
                            pose,
                            prev: k - a,
                            age: if a != 0 { 1 } else { prev[k].age + 1 },
                            action: if a != 0 { seq[k - 1] } else { 0 },
                            score,
                            value,
                            fit: self.field.loss + value / read.mass.max(0.001),
                            mass: read.mass,
                        };
                    }
                    if accepted.len() >= limit {
                        break;
                    }
                }
            }
        }
        let score = history[self.length][n].score;
        let mut track = Vec::new();
        if score >= CUTOFF {
            let mut k = n;
            for row in history.iter().rev() {
                track.push(row[k]);
                k = row[k].prev;
            }
            track.reverse();
        }
        Alignment { score, track }
    }
}

pub(super) fn best(
    ctx: &Context,
    movie: &Movie,
    path: &[Track],
    start: i32,
    count: usize,
) -> Result<Vec<Point>, String> {
    let mut search = Refinement::new(ctx, movie, path, start as usize, count, Mode::LastLayer)?;
    let moves = &ctx.g.moves;
    let goals: Vec<_> = moves
        .iter()
        .filter(|m| m.id == 0 || (!m.inner && m.width == 1))
        .map(|m| (m.undo(&path[count].s), m.id))
        .collect();
    let mut best = Alignment {
        score: UNREACHABLE,
        track: Vec::new(),
    };
    for word in &ctx.lattice.words {
        if word.len() > count {
            continue;
        }
        let state = word.iter().fold(path[0].s, |s, &k| moves[k].apply(&s));
        let Some(&(_, extra)) = goals.iter().find(|(goal, _)| *goal == state) else {
            continue;
        };
        let mut seq = word.clone();
        if extra != 0 {
            seq.push(extra);
        }
        let candidate = search.align(&seq);
        let mut message = format!("fit {} ", num(candidate.score, 6));
        for id in seq {
            message.push_str(&moves[id].name);
            message.push(' ');
        }
        eprintln!("{message}");
        if candidate.score > best.score {
            best = candidate;
        }
    }
    Ok(best.track)
}
