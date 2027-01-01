use super::*;
use std::io::{self, BufWriter};

// The reverse anchor starts solved. Forward search needs a stable interval
// with six uniform centres and all 24 edge strips paired.
pub(crate) fn grouped_seed(g: &Geometry, h: &[Vec<PathNode>], fps: f32, winner: i32) -> (i32, i32) {
    let path = path_indices(h, winner);
    let (mut begin, mut best) = (-1, -1);
    let mut high = 0.0;
    for (time, row) in h.iter().enumerate() {
        let v = &row[path[time] as usize];
        let i = time as i32;
        if i == 0 || v.action >= 0 {
            if g.paired(&v.board) != 24 {
                begin = -1;
                best = -1;
                high = 0.0;
                continue;
            }
            if begin < 0 {
                begin = i;
            }
        }
        if begin < 0 {
            continue;
        }
        if v.action < 0 && v.cut < 0 {
            let area = v.observed.mass / (0.5 * g.n as f32 * g.n as f32);
            let score = v.observed.ratio() * area.min(1.0);
            if score > high {
                high = score;
                best = i;
            }
        }
        if best >= 0 && i - begin >= (0.12 * fps).round() as i32 {
            return (best, path[best as usize]);
        }
    }
    (-1, -1)
}

// Refit a bounded grouped or free branch, then graft its parent links onto
// the original graph. Same-frame contact and replay still decide acceptance.
pub(crate) fn add_grouped_branch(
    s: &mut Search<'_>,
    h: &mut [Vec<PathNode>],
    pixels: &mut File,
    first: i32,
    dir: i32,
    fps: f32,
    barrier: f32,
    out: &str,
    origin_node: (i32, i32),
    phase: Phase,
) -> R<(i32, i32)> {
    let grouped = phase == Phase::Grouped;
    let (seed, rank) = origin_node;
    if seed < 0 || seed + 1 >= h.len() as i32 {
        return Ok((-1, -1));
    }
    let origin = first + dir * seed;
    let prior = &h[seed as usize][rank as usize];
    let start = PathNode {
        board: prior.board,
        p: prior.p,
        prev: prior.p,
        observed: prior.observed,
        steps: prior.steps,
        ..PathNode::default()
    };
    let mut branch = Search::new(s.g, s.flow, s.width, s.dt, 0.0);
    branch.phase = phase;
    let mut delay = Delay::new(s.g, origin, dir, fps);
    let mut log: Box<dyn Write> = if grouped {
        Box::new(BufWriter::new(
            File::create(format!("{out}.grouped")).map_err(err)?,
        ))
    } else {
        Box::new(io::sink())
    };
    let mut trial = vec![vec![start]];
    let span = (fps * if grouped { 20.0 } else { 8.0 }).round() as i32;
    let end = (h.len() as i32 - 1).min(seed + span);
    for i in seed + 1..=end {
        let frame = first + dir * i;
        branch.im.load(pixels, frame, s.g)?;
        branch.flow.load(frame, dir < 0)?;
        trial.push(branch.tick(trial.last().unwrap(), None)?);
        if barrier > 0.0 {
            delay.revise(
                &mut trial, barrier, false, grouped, false, pixels, &mut *log,
            )?;
        }
    }
    s.im = branch.im;
    let mut checkpoint = (-1, -1);
    if !grouped {
        let (t, k) = grouped_seed(s.g, &trial, fps, 0);
        if t < 0 {
            return Ok(checkpoint);
        }
        checkpoint = if t == 0 {
            origin_node
        } else {
            (seed + t, h[(seed + t) as usize].len() as i32 + k)
        };
    }

    // Refuse the entire graft if any row would exceed the graph reader's limit.
    let rows = &mut h[seed as usize + 1..=end as usize];
    if rows
        .iter()
        .zip(&trial[1..])
        .any(|(row, extra)| row.len() + extra.len() > 1024)
    {
        return Ok((-1, -1));
    }
    let mut offset = rank;
    for (row, extra) in rows.iter_mut().zip(&mut trial[1..]) {
        for node in extra.iter_mut() {
            node.parent += offset;
        }
        offset = row.len() as i32;
        row.append(extra);
    }
    let label = if grouped { "grouped" } else { "relocked" };
    eprintln!("{label} {origin} to {}", first + dir * end);
    Ok(checkpoint)
}
