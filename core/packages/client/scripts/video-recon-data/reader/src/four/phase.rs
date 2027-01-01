//! Fit intermediate turns. A turn may stall between two rigid states and
//! return, so the moving layers and stationary stickers share one camera pose.
use super::{next, num, require};
use crate::projection::{
    optimize, read_state, warm_highlights, Field, Geometry, Move, Movie, Pose, Profile, Read, State,
};
use std::fs::{self, File};
use std::io::{BufWriter, Write};

fn rotated(mut pose: Pose, axis: usize, angle: f32) -> Pose {
    let (y, z) = ((axis + 1) % 3, (axis + 2) % 3);
    let (co, si) = (angle.cos(), angle.sin());
    for v in [&mut pose.r, &mut pose.u, &mut pose.t] {
        let (a, b) = (v[y], v[z]);
        v[y] = co * a - si * b;
        v[z] = si * a + co * b;
    }
    pose
}

pub(super) fn motion_field(side: f32) -> Field {
    Field {
        side,
        loss: 0.33,
        expo: 0.08,
        ..Field::default()
    }
}

pub(super) struct Probe<'a> {
    pub g: &'a Geometry,
    pub field: &'a Field,
    pub state: &'a State,
    pub reference: Pose,
    pub turn: &'a Move,
    /// Which of the trial angles to use for each lane, in cube coordinates.
    pub parts: [usize; 4],
}

impl Probe<'_> {
    pub fn fit(&self, angles: &[i32]) -> (f32, f32, f32) {
        const STEP: f32 = (std::f64::consts::PI / 12.0) as f32;
        let mut read = Read::default();
        let mut trial = self.reference;
        let axis = self.turn.axis as usize;
        let mut objective = |pose: Pose| {
            let mut mass = 0.0_f32;
            let mut sum = 0.0;
            for (part, &angle) in angles.iter().enumerate() {
                let q = if angle == 0 {
                    pose
                } else {
                    rotated(pose, axis, (angle * self.turn.q) as f32 * STEP)
                };
                read.sample(self.g, Profile::Motion, self.field, &q, 0.32);
                for o in &read.obs[..read.len] {
                    // The rigid baseline has no axis (the identity move).
                    if angles.len() > 1 && self.parts[self.g.layer[o.slot][axis]] != part {
                        continue;
                    }
                    mass += o.mass;
                    sum += o.gain[self.state[o.slot] as usize];
                }
            }
            let value = sum - 1.5 * pose.distance(&self.reference);
            (value, mass, self.field.loss + sum / mass.max(1.0))
        };
        optimize(
            &mut trial,
            |p| objective(p).0,
            &[0.15, 0.09, 0.055, 0.027, 0.016],
        );
        objective(trial)
    }
}

pub(super) fn run(g: &Geometry, movie: &mut Movie, input: &str, dest: &str) -> Result<(), String> {
    const OPEN: &str = "Cannot open angular probes";
    const MALFORMED: &str = "Malformed angular probe";
    const INCOMPLETE: &str = "Incomplete angular scan";
    let mut field = motion_field(movie.side);
    let src = fs::read_to_string(input).map_err(|_| OPEN)?;
    let mut tokens = src.split_ascii_whitespace();
    let mut out = BufWriter::new(File::create(dest).map_err(|_| OPEN)?);
    for frame in &mut movie.frames {
        warm_highlights(frame);
    }
    while let Some(tag) = tokens.next() {
        let group = tag.parse::<i32>().map_err(|_| INCOMPLETE)?;
        let frame: i32 = next(&mut tokens, MALFORMED)?;
        let text = tokens.next().ok_or(MALFORMED)?;
        let reference = Pose::read(&mut tokens).map_err(|_| MALFORMED)?;
        let state = read_state(text).map_err(|_| "Invalid angular probe state")?;
        require(
            group >= 0 && (frame as usize) < movie.frames.len() && reference.s > 0.0,
            "Invalid angular probe frame",
        )?;
        field.build(&movie.frames[frame as usize]);
        write!(out, "{group} {frame}").map_err(|_| INCOMPLETE)?;
        for turn in &g.moves {
            if turn.id != 0 && (turn.width > 1 || turn.inner || turn.name.len() != 1) {
                continue;
            }
            let mut parts = [0; 4];
            parts[turn.lo] = 1;
            let probe = Probe {
                g,
                field: &field,
                state: &state,
                reference,
                turn,
                parts,
            };
            // Include a 15-degree overshoot on each side of an outer turn.
            let limit = if turn.id == 0 { 0 } else { 7 };
            for k in -limit..=limit {
                if k == 0 && turn.id != 0 {
                    continue;
                }
                let (value, mass, fit) = if k == 0 {
                    probe.fit(&[0])
                } else {
                    probe.fit(&[0, k])
                };
                write!(
                    out,
                    " {}:{}:{}:{}:{}",
                    turn.name,
                    k * 15,
                    num(value, 6),
                    num(mass, 6),
                    num(fit, 6)
                )
                .map_err(|_| INCOMPLETE)?;
            }
        }
        writeln!(out).map_err(|_| INCOMPLETE)?;
    }
    out.flush().map_err(|_| INCOMPLETE.to_owned())
}
