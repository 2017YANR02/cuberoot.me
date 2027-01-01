//! One rigid state must explain all readable inspection images. Each image
//! can have an independent viewpoint. The candidates come from reverse tracks.
use super::{num, require};
use crate::projection::{
    optimize, read_state, state_text, suppress_background, warm_highlights, Field, Frame, Geometry,
    Measure, Movie, Pose, Profile, Read, State,
};
use std::fs::{self, File};
use std::io::{self, BufWriter, Write};

#[derive(Clone, Copy)]
struct Estimate {
    value: f32,
    pose: Pose,
    mass: f32,
    fit: f32,
}

impl Default for Estimate {
    fn default() -> Self {
        Self {
            value: -1e5,
            pose: Pose::default(),
            mass: 0.0,
            fit: 0.0,
        }
    }
}

fn agreement(read: &Read, state: &State) -> f32 {
    let mut sum = 0.0;
    for o in &read.obs[..read.len] {
        sum += o.gain[state[o.slot] as usize];
    }
    sum
}

fn strongest(o: &Measure) -> usize {
    // Keep the first maximum on ties, including ties after colour correction.
    let mut best = 0;
    for i in 1..6 {
        if o.gain[i] > o.gain[best] {
            best = i;
        }
    }
    best
}

#[derive(Clone)]
struct Evidence {
    total: f32,
    count: usize,
    votes: [[f32; 6]; 96],
}

impl Evidence {
    fn add(&mut self, read: &Read, weight: f32) {
        self.count += 1;
        for o in &read.obs[..read.len] {
            let colour = strongest(o);
            if o.mass > 0.2 && o.gain[colour] > 0.35 * o.mass {
                self.votes[o.slot][colour] += o.mass * weight;
            }
        }
    }

    // Repeated disagreement at one sticker can expose a missing track
    // despite a high frame score. Red and orange are easy to confuse.
    fn conflicts(&self, state: &State) -> usize {
        let mut bad = 0;
        let limit = (0.02 * self.count as f32).max(1.0);
        for (votes, &expected) in self.votes.iter().zip(state) {
            let mut other = 0.0_f32;
            for (colour, &vote) in votes.iter().enumerate() {
                if colour != expected as usize {
                    let similar = matches!((colour, expected), (1, 4) | (4, 1));
                    other = other.max(vote * if similar { 0.35 } else { 1.0 });
                }
            }
            if other - votes[expected as usize] > limit {
                bad += 1;
            }
        }
        bad
    }
}

struct Judge {
    field: Field,
    states: Vec<State>,
    best: Vec<Estimate>,
    evidence: Vec<Evidence>,
    order: Vec<usize>,
}

impl Judge {
    fn prepare(input: &str, side: f32) -> Result<Self, String> {
        let src = fs::read_to_string(input).map_err(|_| "No inspection candidates")?;
        let mut states = Vec::new();
        for text in src.split_ascii_whitespace() {
            states.push(read_state(text).map_err(|_| "Invalid inspection state")?);
            require(states.len() <= 4096, "Too many inspection states")?;
        }
        let n = states.len();
        require(n > 0, "No inspection candidates")?;
        Ok(Self {
            field: Field {
                loss: 0.36,
                expo: 0.08,
                side,
                ..Field::default()
            },
            states,
            best: vec![Estimate::default(); n],
            evidence: vec![
                Evidence {
                    total: 0.0,
                    count: 0,
                    votes: [[0.0; 6]; 96]
                };
                n
            ],
            order: (0..n).collect(),
        })
    }

    fn visit(&mut self, g: &Geometry, p: Pose, radius: f32) {
        let mut read = Read::default();
        read.sample(g, Profile::Motion, &self.field, &p, radius);
        if read.mass < 5.0 || read.peak < 1.5 {
            return;
        }
        // A logo, shirt or timer may score well on a single-colour band.
        let mut mass = [0.0; 6];
        for o in &read.obs[..read.len] {
            let colour = strongest(o);
            if o.gain[colour] > 0.18 * o.mass {
                mass[colour] += o.mass;
            }
        }
        if mass.iter().filter(|&&x| x >= 0.45).count() < 4 {
            return;
        }

        let mut view = read;
        for (rotation, variant) in g.rotations.iter().zip(&g.variants) {
            for i in 0..read.len {
                view.obs[i].slot = rotation.to[read.obs[i].slot] as usize;
            }
            for (state, best) in self.states.iter().zip(&mut self.best) {
                let score = agreement(&view, state);
                if score > best.value {
                    *best = Estimate {
                        value: score,
                        pose: variant.mul(p),
                        mass: read.mass,
                        fit: self.field.loss + score / read.mass,
                    };
                }
            }
        }
    }

    fn rank(&mut self) {
        self.order.sort_unstable_by(|&a, &b| {
            self.best[b]
                .value
                .partial_cmp(&self.best[a].value)
                .unwrap_or(std::cmp::Ordering::Equal)
                .then(a.cmp(&b))
        });
    }

    fn observe(&mut self, g: &Geometry, f: &mut Frame, trace: &mut impl Write) -> io::Result<()> {
        warm_highlights(f);
        suppress_background(f, self.field.side, Profile::Motion);
        self.field.build(f);
        self.best.fill(Estimate::default());
        for &p in &f.views {
            self.visit(g, p, 0.39);
        }
        let local = f.dz * 0.68;
        if local > 18.0 && self.field.side > 1.42 * local {
            for mut p in f.views.iter().copied() {
                p.x = f.dx + (p.x - f.dx) * local / self.field.side;
                p.y = f.dy + (p.y - f.dy) * local / self.field.side;
                p.s = local / 3.0;
                self.visit(g, p, 0.39);
                p.x = f.dx;
                p.y = f.dy;
                self.visit(g, p, 0.37);
            }
        }

        self.rank();
        if self.best[self.order[0]].value < 1.0 {
            return Ok(());
        }
        let mut seeds = Vec::with_capacity(7);
        let mut read = Read::default();
        // Refining one pose also updates the remaining candidates, while the
        // iteration order stays fixed until the second ranking pass.
        for rank in 0..self.order.len() {
            let j = self.order[rank];
            let mut p = self.best[j].pose;
            if self.best[j].value < 0.5 || seeds.len() >= 7 {
                break;
            }
            if seeds.iter().any(|v| p.distance(v) < 0.001) {
                continue;
            }
            seeds.push(p);
            optimize(
                &mut p,
                |q| {
                    read.sample(g, Profile::Motion, &self.field, &q, 0.33);
                    agreement(&read, &self.states[j])
                },
                &[0.19, 0.105, 0.065, 0.032, 0.02],
            );
            self.visit(g, p, 0.33);
        }
        self.rank();
        let first = self.order[0];
        let leader = self.best[first];
        if leader.fit < 0.63 || leader.mass < 7.0 || leader.value < 2.9 {
            return Ok(());
        }
        let reliability = ((leader.fit - 0.58) * 3.0).clamp(0.0, 1.0);
        writeln!(
            trace,
            "{} {} {} {} {} {}",
            num(f.time, 6),
            first,
            num(leader.value, 6),
            num(leader.fit, 6),
            num(leader.mass, 6),
            leader.pose
        )?;
        for &j in &self.order {
            let e = self.best[j];
            self.evidence[j].total += reliability * (e.value - leader.value * 0.43).max(0.0);
            if e.fit >= 0.70 && e.mass > 8.0 && e.value >= leader.value - 0.8 {
                read.sample(g, Profile::Motion, &self.field, &e.pose, 0.28);
                self.evidence[j].add(&read, reliability);
            }
        }
        Ok(())
    }
}

pub(super) fn run(g: &Geometry, movie: &mut Movie, input: &str, dest: &str) -> Result<(), String> {
    const OPEN: &str = "Cannot write inspection output";
    const WRITE: &str = "Failed writing inspection output";
    let mut judge = Judge::prepare(input, movie.side)?;
    let mut trace = BufWriter::new(File::create(format!("{dest}.views")).map_err(|_| OPEN)?);
    let mut out = BufWriter::new(File::create(dest).map_err(|_| OPEN)?);
    for frame in &mut movie.frames {
        judge.observe(g, frame, &mut trace).map_err(|_| WRITE)?;
    }
    for (state, e) in judge.states.iter().zip(&judge.evidence) {
        let bad = e.conflicts(state);
        // Keep the ranking, but force abstention on a contradicted winner.
        let evidence = if bad >= 2 { 0 } else { e.count };
        writeln!(
            out,
            "{} {} {} {} {}",
            state_text(state),
            num(e.total, 6),
            evidence,
            e.count,
            bad
        )
        .map_err(|_| WRITE)?;
    }
    trace
        .flush()
        .and_then(|_| out.flush())
        .map_err(|_| WRITE.to_owned())
}
