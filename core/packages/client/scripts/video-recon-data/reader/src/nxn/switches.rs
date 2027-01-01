use super::*;
use std::io::{BufRead, BufReader};

fn read_values<const N: usize>(graph: &mut impl Read) -> R<[f32; N]> {
    let mut bytes = [[0_u8; 4]; N];
    graph
        .read_exact(bytes.as_flattened_mut())
        .map_err(|_| "Invalid frame graph")?;
    let values = bytes.map(f32::from_ne_bytes);
    if values.iter().any(|x| !x.is_finite()) {
        return Err("Invalid frame graph".into());
    }
    Ok(values)
}

fn index(x: f32, lo: i32, end: usize) -> R<i32> {
    if x >= lo as f32 && x < end as f32 && x.floor() == x {
        Ok(x as i32)
    } else {
        Err("Invalid frame graph index".into())
    }
}

// Rebuild boards from the selected scramble (or the solved reverse anchor).
// The graph supplies only transitions, camera poses and measured evidence.
pub(crate) fn read_failed_search(
    s: &Search<'_>,
    h: &mut Vec<Vec<PathNode>>,
    first: i32,
    last: i32,
    dir: i32,
    base: &str,
) -> R<i32> {
    let mut graph =
        BufReader::new(File::open(format!("{base}.frontier")).map_err(|_| "Invalid frame graph")?);
    let header = read_values::<5>(&mut graph)?;
    let count = (last - first) * dir + 1;
    if count <= 0
        || header
            != [
                GRAPH_MAGIC,
                s.g.n as f32,
                first as f32,
                dir as f32,
                count as f32,
            ]
    {
        return Err("Search range changed".into());
    }
    for i in 0..count {
        let [length] = read_values(&mut graph)?;
        let width = index(length, 1, if i == 0 { 2 } else { 1025 })?;
        if i == 0 {
            let origin = read_values::<NODE_FIELDS>(&mut graph)?;
            if origin[0] != -1.0 || origin[1] != -1.0 || h.len() != 1 || h[0].len() != 1 {
                return Err("Invalid search origin".into());
            }
            continue;
        }
        let before = &h[i as usize - 1];
        let mut row = Vec::with_capacity(width as usize);
        for _ in 0..width {
            let a = read_values::<NODE_FIELDS>(&mut graph)?;
            let mut n = PathNode {
                parent: index(a[0], 0, before.len())?,
                action: index(a[1], -1, s.g.op.len())?,
                observed: Match {
                    mass: a[3],
                    gain: a[2] * a[3],
                    ..Match::default()
                },
                weight: a[4],
                cut: index(a[5], -1, s.g.cuts.len())?,
                angle: a[6],
                p: Pose::from_array(a[7..].try_into().unwrap()),
                ..PathNode::default()
            };
            let parent = &before[n.parent as usize];
            n.prev = parent.p;
            n.steps = parent.steps + i32::from(n.action >= 0);
            n.age = if n.action < 0 { parent.age + 1 } else { 0 };
            n.last = if n.action < 0 { parent.last } else { n.action };
            n.board = apply_op(s.g, &parent.board, n.action);
            let advance = n.angle
                + if n.action < 0 {
                    0.0
                } else {
                    s.g.op[n.action as usize].turn as f32 * Q
                };
            if n.cut >= 0 {
                n.speed = clip(
                    advance
                        - if n.cut == parent.cut {
                            parent.angle
                        } else {
                            0.0
                        },
                    0.65 * s.dt,
                );
            }
            row.push(n);
        }
        h.push(row);
    }

    let tip = std::fs::read_to_string(format!("{base}.tip")).map_err(|_| "Missing search tip")?;
    let winner = tip
        .split_ascii_whitespace()
        .next()
        .and_then(|value| value.parse::<i32>().ok())
        .ok_or("Missing search tip")?;
    if !graph.fill_buf().map_err(err)?.is_empty()
        || winner < 0
        || winner as usize >= h.last().unwrap().len()
    {
        return Err("Missing search tip".into());
    }
    Ok(winner)
}

#[derive(Clone, Copy, Default)]
struct State {
    start: i32,
    advantage: f32,
    measured: i32,
}

struct Candidate {
    node: PathNode,
    stats: State,
}

fn near(g: &Geometry, a: &Board, b: &Board) -> bool {
    a == b
        || g.rot
            .iter()
            .any(|r| (0..g.count).all(|j| b[r.to[j] as usize] == a[j]))
}

fn multiplicity(n: &PathNode, prev: &[i32], seen: &[PathNode], width: i32) -> i32 {
    let mut count = 0;
    for &j in prev {
        let other = &seen[j as usize];
        if other.board == n.board {
            count += 1;
            if other.cut == n.cut
                && (n.angle - other.angle).abs() < 0.21
                && n.p.distance(&other.p) < 0.025
            {
                return width;
            }
        }
    }
    count
}

// A quick turn and its inverse can be real. Revisit the pair only when a
// change of axis from the same position fits later observations better.
pub(crate) struct SwitchSearch<'a, 's> {
    pub(crate) s: &'a mut Search<'s>,
}

impl SwitchSearch<'_, '_> {
    pub(crate) fn run(
        &mut self,
        h: &mut [Vec<PathNode>],
        winner: i32,
        pixels: &mut File,
        first: i32,
        dir: i32,
        fps: f32,
        log: &mut dyn Write,
        out: &str,
    ) -> R<i32> {
        let s = &mut *self.s;
        let g = s.g;
        let span = 2.max((0.085 * fps).round() as i32);
        let width = 4.max(s.width / 2);
        let keep = (-1.0 / (fps * 0.042)).exp();
        let incumbent = path_indices(h, winner);
        let mut prev = Vec::<i32>::new();
        let mut stats = Vec::<State>::new();
        let horizon = 4.max((0.20 * fps).round() as i32);
        let mut reversed = vec![false; h.len()];
        for i in 1..h.len() {
            let prev = &h[i - 1][incumbent[i - 1] as usize];
            let now = &h[i][incumbent[i] as usize];
            if prev.last < 0 || now.action < 0 || prev.age as f32 > fps * 0.4 {
                continue;
            }
            let a = &g.op[prev.last as usize];
            let b = &g.op[now.action as usize];
            reversed[i] = a.axis == b.axis && a.mask == b.mask && a.turn == -b.turn;
        }

        let (mut best_frame, mut best_node, mut added) = (-1, 0, 0);
        let mut best = 0.01 * horizon as f32;
        for t in 1..h.len() as i32 {
            let (past, tail) = h.split_at_mut(t as usize);
            let before = &past[t as usize - 1];
            let seen = &mut tail[0];
            let frame = first + dir * t;
            let main = seen[incumbent[t as usize] as usize];
            if t % 24 == 1 {
                preview(g, &main, out, frame, dir < 0);
            }
            let base = main.observed.ratio();
            let mut options = Vec::new();
            // Recover independent boards produced by consecutive turns on different axes.
            for mut n in seen.iter().copied() {
                if n.action < 0 || n.observed.mass <= 0.0 || n.observed.ratio() + 0.10 < base {
                    continue;
                }
                let a = &before[n.parent as usize];
                if a.last < 0
                    || a.age >= span
                    || g.op[a.last as usize].axis == g.op[n.action as usize].axis
                {
                    continue;
                }
                let start = t - 2 - a.age;
                if start < 0 {
                    continue;
                }
                let mut k = n.parent;
                for i in (start + 1..t).rev() {
                    k = past[i as usize][k as usize].parent;
                }
                let row = &past[start as usize];
                if !near(
                    g,
                    &row[k as usize].board,
                    &row[incumbent[start as usize] as usize].board,
                ) || near(g, &n.board, &main.board)
                {
                    continue;
                }
                // Start with a fresh motion prior while retaining visible colour evidence.
                n.total = s.rate() * (n.observed.gain - 0.43 * n.observed.mass)
                    - s.rate() * (main.observed.gain - 0.43 * main.observed.mass);
                options.push(Candidate {
                    node: n,
                    stats: State {
                        start,
                        ..State::default()
                    },
                });
            }
            if !prev.is_empty() {
                s.im.load(pixels, frame, g)?;
                s.flow.load(frame, dir < 0)?;
                let mut pool = Vec::new();
                for &k in &prev {
                    s.expand(&before[k as usize], k, &mut pool);
                }
                for q in pool {
                    let old = &before[q.from as usize];
                    let mut n = s.commit(&q, old);
                    let change = n.action >= 0
                        && old.last >= 0
                        && old.age < span
                        && g.op[old.last as usize].axis != g.op[n.action as usize].axis;
                    n.total = keep * old.total + n.weight - main.weight;
                    if change {
                        n.total += 0.65
                            * (q.prior + s.rate() * (q.e.quality.score() - q.e.value).max(0.0));
                    }
                    options.push(Candidate {
                        node: n,
                        stats: stats[q.from as usize],
                    });
                }
            }
            prev.clear();
            stats.clear();
            stats.resize(seen.len(), State::default());
            if options.is_empty() {
                continue;
            }
            options.sort_by(|a, b| {
                b.node
                    .total
                    .partial_cmp(&a.node.total)
                    .unwrap_or(std::cmp::Ordering::Equal)
            });
            let mut take =
                |o: &Candidate, prev: &mut Vec<i32>, seen: &mut Vec<PathNode>| -> R<()> {
                    let n = o.node;
                    let mut st = o.stats;
                    if n.observed.mass > 0.0 && main.observed.mass > 0.0 {
                        st.advantage += n.observed.ratio() - base;
                        st.measured += 1;
                    }
                    let j = seen.len() as i32;
                    if t - st.start == horizon
                        && 2 * st.measured >= horizon
                        && st.advantage > best
                        && reversed
                            [(st.start + 1) as usize..(t + 1).min(st.start + span + 1) as usize]
                            .iter()
                            .any(|&v| v)
                    {
                        best = st.advantage;
                        best_node = j;
                        best_frame = t;
                        writeln!(
                            log,
                            "switch {} to {} gain {} rank {}",
                            first + dir * st.start,
                            frame,
                            fmt_float(best),
                            j
                        )
                        .map_err(err)?;
                    }
                    if t - st.start < horizon {
                        prev.push(j);
                    }
                    stats.push(st);
                    seen.push(n);
                    added += 1;
                    Ok(())
                };

            // Admit different boards first. Only spare slots may hold more
            // poses or partially completed turns for an admitted board.
            let mut extra = Vec::new();
            for option in &options {
                if prev.len() >= width as usize
                    || option.node.total < options[0].node.total - Search::BAND
                {
                    break;
                }
                let count = multiplicity(&option.node, &prev, seen, width);
                if count == 0 {
                    take(option, &mut prev, seen)?;
                } else if count < width {
                    extra.push(option);
                }
            }
            for option in extra {
                if prev.len() >= width as usize {
                    break;
                }
                if multiplicity(&option.node, &prev, seen, width) < 4 {
                    take(option, &mut prev, seen)?;
                }
            }
        }
        let (peak, frame) = if best_frame < 0 {
            (0.0, -1)
        } else {
            (best, first + best_frame * dir)
        };
        writeln!(
            log,
            "added {} peak {} frame {}",
            added,
            fmt_float(peak),
            frame
        )
        .map_err(err)?;
        if best_frame < 0 {
            return Ok(winner);
        }
        continue_from(s, h, pixels, first, dir, best_frame, best_node, out)
    }
}
