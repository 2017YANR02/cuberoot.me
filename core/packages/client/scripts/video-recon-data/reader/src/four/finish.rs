//! Locate a solved anchor supported by multiple faces in neighbouring frames.
//! The reverse reader can also constrain the search to a tracked crop.

use super::{next, num, order_by};
use crate::projection::{
    optimize, sq, state_text, Field, Frame, Geometry, Movie, Pose, Profile, Read,
};
use std::{env, fmt::Write, fs};

pub(super) fn read_guide(path: &str, n: usize, error: &str) -> Result<Vec<[f32; 3]>, String> {
    let text = fs::read_to_string(path).map_err(|_| error.to_owned())?;
    let mut tokens = text.split_whitespace();
    (0..n)
        .map(|_| {
            Ok([
                next(&mut tokens, error)?,
                next(&mut tokens, error)?,
                next(&mut tokens, error)?,
            ])
        })
        .collect()
}

#[derive(Clone, Copy)]
struct Pick {
    i: usize,
    time: f32,
    value: f32,
    fit: f32,
    mass: f32,
    faces: i32,
    pose: Pose,
}

impl Pick {
    fn measure(i: usize, time: f32, pose: Pose, read: &Read, side: f32) -> Self {
        let mut counts = [0.0; 6];
        let mut hit = [0.0; 6];
        let mut sum = 0.0;
        for obs in &read.obs[..read.len] {
            let col = obs.slot >> 4;
            counts[col] += obs.mass;
            let contribution = obs.gain[col] + 0.48 * obs.mass;
            hit[col] += contribution;
            sum += contribution;
        }
        let faces = (0..6)
            .filter(|&k| hit[k] > 1.22 && hit[k] >= counts[k] * 0.75)
            .count() as i32;
        let scale = sq((3.0 * pose.s / side).ln());
        let value = sum - 0.71 * read.mass - 6.0 * scale - 1.55 * (2 - faces).max(0) as f32;
        Self {
            i,
            time,
            value,
            fit: sum / read.mass.max(0.05),
            mass: read.mass,
            faces,
            pose,
        }
    }

    fn read(line: &str) -> Result<Self, String> {
        let mut fields = line.split_whitespace();
        let error = "Invalid finish candidate";
        Ok(Self {
            i: next(&mut fields, error)?,
            time: next(&mut fields, error)?,
            value: next(&mut fields, error)?,
            fit: next(&mut fields, error)?,
            mass: next(&mut fields, error)?,
            faces: next(&mut fields, error)?,
            pose: Pose::read(&mut fields)?,
        })
    }

    fn good(&self) -> bool {
        self.faces >= 2 && self.mass > 12.0 && self.fit > 0.865
    }

    fn nearby(&self, other: &Self) -> bool {
        (1..=2).contains(&self.i.abs_diff(other.i))
            && self.pose.travel(&other.pose) < 18.0
            && self.pose.angle(&other.pose) < 1.2
    }
}

fn frame_pick(
    g: &Geometry,
    field: &mut Field,
    frame: &Frame,
    i: usize,
    side: f32,
    guide: Option<[f32; 3]>,
) -> Option<Pick> {
    let distance = |p: Pose| match guide {
        Some([x, y, span]) => (p.x - x).hypot(p.y - y) / span.max(side),
        None => 0.0,
    };
    let misplaced = |p| (38.0 * sq((distance(p) - 0.05).max(0.0))).min(30.0);
    field.build(frame);
    let mut read = Read::default();
    let mut test_pose = |p: Pose| {
        read.sample(g, Profile::Finish, field, &p, 0.31);
        Pick::measure(i, frame.time, p, &read, side)
    };
    let mut guesses = Vec::new();
    for &p in &frame.views {
        for rot in &g.variants {
            for factor in [1.0, 1.11, 0.91] {
                let mut q = rot.mul(p);
                q.s *= factor;
                if distance(q) > 0.41 {
                    continue;
                }
                let mut v = test_pose(q);
                v.value -= misplaced(q);
                if v.fit > 0.64 && v.mass >= 4.1 {
                    guesses.push(v);
                }
            }
        }
    }
    order_by(&mut guesses, |t| t.value);
    let mut best = Vec::<Pick>::with_capacity(6);
    for x in guesses {
        if best.iter().any(|y| y.pose.distance(&x.pose) < 0.045) {
            continue;
        }
        let mut q = x.pose;
        optimize(
            &mut q,
            |u| test_pose(u).value - 0.48 * u.distance(&x.pose) - misplaced(u),
            &[0.19, 0.10, 0.062, 0.036, 0.017],
        );
        if distance(q) > 0.39 {
            continue;
        }
        let mut v = test_pose(q);
        v.value -= misplaced(q);
        best.push(v);
        if best.len() >= 6 {
            break;
        }
    }
    order_by(&mut best, |t| t.value);
    best.first().copied()
}

fn cluster(samples: &[Pick], coherent: bool) -> Result<(usize, usize, Pick), String> {
    let connected: Vec<_> = samples
        .iter()
        .filter(|u| u.good() && samples.iter().any(|v| v.good() && u.nearby(v)))
        .collect();
    let mut last = connected
        .iter()
        .map(|p| p.i)
        .max()
        .ok_or("No stable solved anchor")?;

    // Compare an apparent late match (including a cube in flight) with
    // earlier coherent pairs, retaining a preference for recent frames.
    let coherence = |u: &Pick| {
        let mut score = 0.0_f32;
        if coherent {
            for v in &connected {
                if u.nearby(v) {
                    let d = u.pose.angle(&v.pose)
                        + 0.22 * u.pose.travel(&v.pose)
                        + u.pose.change(&v.pose);
                    let support =
                        u.value.min(v.value) - 3.2 * d - 0.45 * (u.i.abs_diff(v.i) - 1) as f32;
                    score = score.max(support);
                }
            }
        }
        score
    };
    if coherent {
        let mut best_pair = -1.0e6;
        let mut partner = last;
        for u in &connected {
            let score = 0.25 * u.value + coherence(u) - 0.10 * (last - u.i) as f32;
            if score > best_pair {
                best_pair = score;
                partner = u.i;
            }
        }
        last = partner;
    }
    // Restrict the choice to the final uninterrupted cluster. Two clean
    // faces can appear earlier during the last algorithm.
    let mut start = last;
    for i in (last.saturating_sub(12)..last).rev() {
        if connected.iter().any(|p| p.i == i) {
            start = i;
        }
        if start - i >= 3 {
            break;
        }
    }
    let mut max_score = -1.0e5;
    let mut top = None;
    for v in &connected {
        if (start..=last).contains(&v.i) {
            let score = v.value + coherence(v) + 0.05 * (last - v.i) as f32;
            if score > max_score {
                max_score = score;
                top = Some(**v);
            }
        }
    }
    Ok((start, last, top.ok_or("No stable solved anchor")?))
}

pub(super) fn scan(
    g: &Geometry,
    m: &Movie,
    output: &str,
    coherent: bool,
    reverse: bool,
) -> Result<(), String> {
    let mut end = m.frames.len();
    let guide = if reverse {
        env::var("GUIDE")
            .ok()
            .map(|path| read_guide(&path, end, "bad box file"))
            .transpose()?
    } else {
        None
    };
    if let Some(boxes) = &guide {
        for i in (end.saturating_sub(84).max(4) + 1..=end.saturating_sub(3)).rev() {
            let (a, b) = (boxes[i - 2], boxes[i + 1]);
            if f64::from((b[0] - a[0]).hypot(b[1] - a[1])) > 1.7 * f64::from(a[2]) {
                end = i;
                break;
            }
        }
        eprintln!("effective last frame {}", end - 1);
    }
    let mut field = Field::default();
    field.loss = 0.48;
    let mut picks = Vec::new();
    for i in (end.saturating_sub(if reverse { 50 } else { 38 })..end).rev() {
        let center = guide.as_ref().map(|boxes| boxes[i]);
        if let Some(pick) = frame_pick(g, &mut field, &m.frames[i], i, m.side, center) {
            picks.push(pick);
        }
    }
    order_by(&mut picks, |t| t.value);
    // The stage boundary deliberately quantizes every candidate, including
    // the pose, to six significant digits before testing neighbour support.
    let mut candidates = String::new();
    for t in picks {
        writeln!(
            &mut candidates,
            "{} {} {} {} {} {} {}",
            t.i,
            num(t.time, 6),
            num(t.value, 6),
            num(t.fit, 6),
            num(t.mass, 6),
            t.faces,
            t.pose
        )
        .unwrap();
    }
    if reverse {
        fs::write(format!("{output}.candidates"), &candidates).map_err(|e| e.to_string())?;
    }
    let samples = candidates
        .lines()
        .map(Pick::read)
        .collect::<Result<Vec<_>, _>>()?;
    let (start, last, top) = cluster(&samples, coherent)?;
    let anchor = format!("{} {:.8} {}\n", top.i, top.pose, state_text(&g.solved));
    fs::write(output, anchor).map_err(|_| "Cannot write solved anchor")?;
    println!(
        "finish {output} cluster {start}-{last} best {} time {} fit {} mass {} scale {}",
        top.i,
        num(top.time, 6),
        num(top.fit, 6),
        num(top.mass, 6),
        num(top.pose.s, 6)
    );
    Ok(())
}
