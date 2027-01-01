use super::*;

pub(crate) fn path_indices(h: &[Vec<PathNode>], winner: i32) -> Vec<i32> {
    let mut path = vec![0; h.len()];
    let mut rank = winner;
    for (time, row) in h.iter().enumerate().rev() {
        path[time] = rank;
        rank = row[rank as usize].parent;
    }
    path
}

// Refit every transition after the selected fork. Each new row points into
// the appended portion of the previous row, preserving all original indices.
pub(crate) fn continue_from(
    search: &mut Search<'_>,
    h: &mut [Vec<PathNode>],
    pixels: &mut File,
    first: i32,
    dir: i32,
    peak_time: i32,
    peak_rank: i32,
    out: &str,
) -> R<i32> {
    let mut active = vec![h[peak_time as usize][peak_rank as usize]];
    let mut offset = peak_rank;
    let size = h.len();
    for (i, row) in h.iter_mut().enumerate().skip(peak_time as usize + 1) {
        let frame = first + dir * i as i32;
        search.im.load(pixels, frame, search.g)?;
        search.flow.load(frame, dir < 0)?;
        let mut next = search.tick(&active, None)?;
        for node in &mut next {
            node.parent += offset;
        }
        offset = row.len() as i32;
        row.extend_from_slice(&next);
        active = next;
        if i % 24 == 1 || i + 1 == size {
            preview(search.g, &active[0], out, frame, dir < 0);
        }
    }
    Ok(offset)
}

// Promote alternatives excluded from the first beam, including a better
// route to a known board, partial turn and camera pose.
pub(crate) struct DeferredSearch<'a> {
    g: &'a Geometry,
    layers: &'a mut [DeferredLayer],
    promoted: i32,
    reopened: i32,
    recent: i32,
}

impl<'a> DeferredSearch<'a> {
    pub(crate) fn new(g: &'a Geometry, layers: &'a mut [DeferredLayer]) -> Self {
        Self {
            g,
            layers,
            promoted: 0,
            reopened: 0,
            recent: -1,
        }
    }

    // A face-on quarter turn can look like camera roll. Undo that roll and
    // try all legal widths, only over a span with no committed layer turn.
    fn roll(
        &mut self,
        h: &[Vec<PathNode>],
        image: &FieldMap,
        log: &mut dyn Write,
        fps: f32,
        t: i32,
        winner: i32,
    ) -> R<()> {
        let range = 3.max((0.16 * fps).round() as i32);
        if t <= range || t - self.recent < range {
            return Ok(());
        }
        let now = &h[t as usize][winner as usize];
        if now.observed.mass <= 0.0 {
            return Ok(());
        }
        let mut axis = 0;
        for j in 1..3 {
            if now.p.t[j].abs() > now.p.t[axis].abs() {
                axis = j;
            }
        }
        if now.p.t[axis].abs() < 0.92 || now.angle.abs() > 0.36 {
            return Ok(());
        }
        let mut link = winner;
        let mut dist = 10.0;
        let (mut sign, mut a) = (0, -1);
        let mut pose = Pose::default();
        for k in (t - range + 1..=t).rev() {
            let old = &h[k as usize][link as usize];
            if old.action >= 0 {
                break;
            }
            link = old.parent;
            let base = &h[(k - 1) as usize][link as usize];
            if base.p.t[axis] * now.p.t[axis] < 0.83 {
                break;
            }
            for s in [1, -1] {
                let p = spin(now.p, axis as i32, -(s as f32) * Q);
                let d = p.angle(&base.p);
                if d < dist {
                    dist = d;
                    a = k;
                    sign = s;
                    pose = p;
                }
            }
        }
        if a < 0 || dist > 0.19 {
            return Ok(());
        }
        let g = self.g;
        let edge = if now.p.t[axis] > 0.0 { g.n - 1 } else { 0 };
        for (i, turn) in g.op.iter().enumerate() {
            if turn.axis != axis as i32 || turn.turn != sign || turn.mask & (1 << edge) == 0 {
                continue;
            }
            let mut alt = PathNode {
                board: turn.apply(&now.board, g.count),
                action: i as i32,
                last: i as i32,
                age: 0,
                steps: now.steps + 1,
                cut: -1,
                angle: 0.0,
                speed: 0.0,
                ..*now
            };
            let mut est = Estimate {
                p: pose,
                ..Estimate::default()
            };
            let reg = Penalty {
                prior: pose,
                position: 1.0,
                rotation: 1.0,
                scale: 6.0,
                ..Penalty::default()
            };
            refine(
                &Projection::new(g, image, &alt.board),
                &mut est,
                &reg,
                3,
                1.0,
                0.37,
            );
            if est.quality.ratio() + 0.05 < now.observed.ratio() {
                continue;
            }
            alt.observed = est.quality;
            alt.p = est.p;
            alt.prev = est.p;
            let gain = 25.0 * (alt.observed.score() - now.observed.score()) / (g.n * g.n) as f32;
            alt.total = gain.clamp(-2.0, 1.0) - 0.35;
            alt.weight += alt.total - now.total;
            self.layers[t as usize - 1].nodes.push(alt);
            self.recent = t;
            writeln!(
                log,
                "{} roll {} {} {}",
                image.id,
                turn.label,
                t - a,
                fmt_float(alt.total)
            )
            .map_err(err)?;
        }
        Ok(())
    }

    pub(crate) fn resume(
        &mut self,
        search: &mut Search<'_>,
        h: &mut [Vec<PathNode>],
        pixels: &mut File,
        first: i32,
        dir: i32,
        fps: f32,
        log: &mut dyn Write,
        out: &str,
    ) -> R<i32> {
        if self.layers.len() + 1 != h.len() {
            return Err("Incomplete deferred search".into());
        }
        let mut prior = Vec::<i32>::new();
        let width = search.width;
        let (mut peak_time, mut peak_rank) = (0, 0);
        let mut peak = 0.0;
        let mut gain = vec![0.0];
        let path = path_indices(h, 0);
        for t in 1..h.len() {
            let frame = first + dir * t as i32;
            search.im.load(pixels, frame, search.g)?;
            self.roll(h, &search.im, log, fps, t as i32, path[t])?;
            let layer = &mut self.layers[t - 1];
            let mut choices = std::mem::take(&mut layer.nodes);
            search.flow.load(frame, dir < 0)?;
            let (past, tail) = h.split_at_mut(t);
            let before = &past[t - 1];
            let seen = &mut tail[0];
            let mut more = Vec::new();
            for &j in &prior {
                search.expand(&before[j as usize], j, &mut more);
            }
            for q in more {
                let mut next = search.commit(&q, &before[q.from as usize]);
                next.total -= layer.base;
                choices.push(next);
            }
            // The original beam's deferred nodes have priority on ties.
            choices.sort_by(|a, b| {
                b.total
                    .partial_cmp(&a.total)
                    .unwrap_or(std::cmp::Ordering::Equal)
            });
            prior.clear();
            let initial = seen.len();
            let mut top = 0.0_f32;
            for n in choices {
                if prior.len() >= width as usize || n.total < top - Search::BAND {
                    break;
                }
                let mut count = 0;
                let (mut dominated, mut better) = (false, false);
                for (j, v) in seen.iter().enumerate() {
                    if n.board != v.board {
                        continue;
                    }
                    if j >= initial {
                        count += 1;
                    }
                    if n.cut != v.cut
                        || (n.angle - v.angle).abs() > 0.21
                        || n.p.distance(&v.p) > 0.025
                    {
                        continue;
                    }
                    if n.total <= v.total {
                        dominated = true;
                        break;
                    }
                    better = true;
                }
                if dominated || count >= 2.max(width / 6) {
                    continue;
                }
                if better {
                    self.reopened += 1;
                }
                if n.parent < 0 || n.parent as usize >= before.len() {
                    return Err("Invalid deferred parent".into());
                }
                top = top.max(n.total);
                prior.push(seen.len() as i32);
                seen.push(n);
            }

            // Expand by motion and colour. Select the restart by measured
            // pixels only, skipping synthetic nodes inserted by corrections.
            let mut updated = vec![0.0; seen.len()];
            let main = seen[path[t] as usize].observed;
            for &rank in &prior {
                let j = rank as usize;
                let v = &mut seen[j];
                v.total -= (top - Search::BAND * 0.5).max(0.0);
                let delta = if v.observed.mass > 0.0 && main.mass > 0.0 {
                    v.observed.ratio() - main.ratio()
                } else {
                    0.0
                };
                updated[j] = gain[v.parent as usize] + delta;
                if updated[j] > peak {
                    peak = updated[j];
                    peak_rank = rank;
                    peak_time = t as i32;
                }
            }
            gain = updated;
            self.promoted += prior.len() as i32;
            if t % 24 == 1 {
                let rank = prior.first().copied().unwrap_or(path[t]);
                preview(self.g, &seen[rank as usize], out, frame, dir < 0);
            }
        }
        writeln!(log, "deferred {} improved {}", self.promoted, self.reopened).map_err(err)?;
        if peak <= 0.0 {
            return Ok(0);
        }
        writeln!(
            log,
            "resume {} gain {} rank {}",
            first + dir * peak_time,
            fmt_float(peak),
            peak_rank
        )
        .map_err(err)?;
        continue_from(search, h, pixels, first, dir, peak_time, peak_rank, out)
    }
}
