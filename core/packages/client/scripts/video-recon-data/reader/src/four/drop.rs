//! In a fixed crop, find the onset of the drop and search for the last
//! well-observed held pose. The top layer may still need an adjustment.

use super::{finish::read_guide, num, order_by, require};
use crate::projection::{
    dot, optimize, sq, state_text, Field, Frame, Geometry, Movie, Pose, PoseMath, Profile, Read,
};
use std::{env, fmt::Write, fs};

fn downhill(guide: &[[f32; 3]]) -> (usize, f32) {
    let n = guide.len();
    let mut best = (0, 0.0);
    for i in (n * 86 / 100).max(6)..n.saturating_sub(9) {
        let span = guide[i][2];
        let (mut x, mut y) = (0.0, 0.0);
        for j in 1..=6 {
            y += (guide[i + j][1] - guide[i - j][1]) / span;
            x += (guide[i + j][0] - guide[i - j][0]).abs() / span;
        }
        let score = (y - 0.20 * x) / 6.0;
        if score > best.1 {
            best = (i, score);
        }
    }
    best
}

/// Both reverse tracking and the release scan use this observed top colour.
pub(super) fn upper(g: &Geometry, p: &Pose) -> (usize, f32) {
    let mut best = -10.0;
    let mut face = 0;
    for i in 0..6 {
        let normal = g.norm[i * 16];
        let value = dot(p.u, normal) + 0.52 * dot(p.t, normal);
        if value > best {
            face = i;
            best = value;
        }
    }
    (face, best)
}

#[derive(Clone, Copy)]
struct Sample {
    score: f32,
    confidence: f32,
    mass: f32,
    id: usize,
    i: usize,
    p: Pose,
}

fn frame_samples(
    g: &Geometry,
    field: &mut Field,
    frame: &Frame,
    i: usize,
    [x, y, span]: [f32; 3],
) -> Vec<Sample> {
    field.build(frame);
    let mut read = Read::default();
    let mut assess = |p: Pose, fixed: Option<usize>| {
        read.sample(g, Profile::Finish, field, &p, 0.33);
        let value = |id: usize| {
            let change = &g.moves[id];
            let mut total = 0.0;
            let mut hits = [0.0; 6];
            for t in &read.obs[..read.len] {
                let good = t.gain[change.src[t.slot] as usize / 16] + t.mass * field.loss;
                total += good;
                hits[t.slot / 16] += good;
            }
            let used = hits.iter().filter(|&&h| h >= 1.65).count() as i32;
            let ratio = 3.0 * p.s / span;
            let score = total - 0.58 * read.mass - 3.0 * (2 - used).max(0) as f32
                + 0.34 * used.min(3) as f32
                - 60.0 * sq(ratio - 0.655)
                - 37.0 * (sq((p.x - x) / span) + sq((p.y - y) / span))
                - if id != 0 { 0.12 } else { 0.0 };
            Sample {
                score,
                confidence: total / read.mass.max(0.1),
                mass: read.mass,
                id,
                i,
                p,
            }
        };
        if let Some(id) = fixed {
            return value(id);
        }
        let (face, _) = upper(g, &p);
        let mut best = value(0);
        for j in 0..3 {
            let q = value(1 + 3 * face + j);
            if q.score > best.score {
                best = q;
            }
        }
        best
    };

    let mut list = Vec::new();
    let mut propose = |p: Pose| {
        if (p.x - x).hypot(p.y - y) > 0.24 * span
            || p.s * 3.0 < 0.42 * span
            || p.s * 3.0 > 0.90 * span
        {
            return;
        }
        for rot in &g.variants {
            let v = assess(rot.mul(p), None);
            if v.confidence > 0.57 && v.mass > 7.0 {
                list.push(v);
            }
        }
    };
    for &p in &frame.views {
        propose(p);
    }
    let identity = Pose {
        x,
        y,
        s: 0.655 * span / 3.0,
        f: 0.015,
        r: [1.0, 0.0, 0.0],
        u: [0.0, 1.0, 0.0],
        t: [0.0, 0.0, 1.0],
    };
    let math = PoseMath::default();
    for yaw in [-0.75, -0.45, -0.18, 0.1, 0.38, 0.67] {
        let turned = identity.step(4, yaw, math);
        for pitch in [-0.7, -0.42, -0.14, 0.14, 0.42, 0.7] {
            let tilted = turned.step(3, pitch, math);
            for roll in [-0.45, -0.22, 0.0, 0.22, 0.45] {
                propose(tilted.step(5, roll, math));
            }
        }
    }
    order_by(&mut list, |v| v.score);
    let mut best = Vec::<Sample>::with_capacity(29);
    for v in list {
        if best.len() > 28 {
            break;
        }
        if best
            .iter()
            .any(|q| q.id == v.id && v.p.distance(&q.p) < 0.04)
        {
            continue;
        }
        let mut p = v.p;
        optimize(
            &mut p,
            |q| assess(q, Some(v.id)).score - 0.24 * q.distance(&v.p),
            &[0.16, 0.11, 0.073, 0.045, 0.02],
        );
        if upper(g, &p).0 == upper(g, &v.p).0 {
            best.push(assess(p, Some(v.id)));
        }
    }
    // Only the strongest observation per frame and adjustment can support
    // another frame. The 19 possibilities include the solved identity.
    order_by(&mut best, |v| v.score);
    let mut used = [false; 19];
    best.retain(|q| !std::mem::replace(&mut used[q.id], true));
    best
}

fn consistent_sample(all: &[Sample], peak: usize) -> Result<(Sample, f32), String> {
    let mut result = None;
    let mut best = -100.0;
    for q in all {
        let mut total = q.score;
        let mut count = 0;
        for v in all {
            if v.id == q.id
                && (1..5).contains(&q.i.abs_diff(v.i))
                && q.p.angle(&v.p) < 0.22
                && v.confidence > 0.85
            {
                total += 0.35 * v.score;
                count += 1;
            }
        }
        total -= 0.25 * (peak - q.i).saturating_sub(5) as f32;
        if count >= 2 && total > best && q.confidence > 0.87 {
            result = Some(*q);
            best = total;
        }
    }
    result
        .filter(|_| best > 0.0)
        .map(|q| (q, best))
        .ok_or_else(|| "Need consistent release observation".into())
}

pub(super) fn release(g: &Geometry, m: &Movie, out: &str) -> Result<(), String> {
    let path = env::var("GUIDE").map_err(|_| "Guide required")?;
    let guide = read_guide(&path, m.frames.len(), "Invalid drop guide")?;
    let (peak, strength) = downhill(&guide);
    require(peak >= 12 && strength > 0.38, "No release in final region")?;
    eprintln!("release peak {peak} score {}", num(strength, 6));

    let mut field = Field::default();
    field.loss = 0.41;
    let mut all = Vec::new();
    let mut evidence = String::new();
    for i in (peak - 12..=peak - 2).rev() {
        for q in frame_samples(g, &mut field, &m.frames[i], i, guide[i]) {
            writeln!(
                &mut evidence,
                "{} {} {} {} {} {}",
                q.i,
                g.moves[q.id].name,
                num(q.score, 6),
                num(q.confidence, 6),
                num(q.mass, 6),
                q.p
            )
            .unwrap();
            all.push(q);
        }
    }
    fs::write(format!("{out}.candidates"), evidence).map_err(|e| e.to_string())?;
    let (q, best) = consistent_sample(&all, peak)?;
    let change = &g.moves[q.id];
    println!(
        "held anchor {} AUF {} score {} confidence {} upper {}",
        q.i,
        change.name,
        num(q.score, 6),
        num(q.confidence, 6),
        upper(g, &q.p).0
    );
    let anchor = format!("{} {} {}\n", q.i, q.p, state_text(&change.apply(&g.solved)));
    fs::write(out, anchor).map_err(|e| e.to_string())?;
    let release = format!("{peak} {} {} {}\n", q.i, change.name, num(best, 6));
    fs::write(format!("{out}.release"), release).map_err(|e| e.to_string())
}
