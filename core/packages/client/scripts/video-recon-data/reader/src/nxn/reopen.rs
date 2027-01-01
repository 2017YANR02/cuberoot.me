use super::*;

// Along a turning axis, several layer widths can look identical. Reopen
// the motion when another turn reveals the previously hidden face.
pub(crate) struct Reopen<'a> {
    g: &'a Geometry,
    fps: f32,
    previous: i32,
}

struct Pair {
    value: f32,
    a: i32,
    b: i32,
    pose: Pose,
    board: Board,
}

impl<'a> Reopen<'a> {
    pub(crate) fn new(g: &'a Geometry, fps: f32) -> Self {
        Self {
            g,
            fps,
            previous: -1,
        }
    }

    pub(crate) fn revisit(
        &mut self,
        h: &mut [Vec<PathNode>],
        image: &FieldMap,
        log: &mut dyn Write,
    ) -> R<()> {
        let g = self.g;
        let t = h.len() - 1;
        let spacing = 2.max((0.05 * self.fps).round() as usize);
        let span = (0.42 * self.fps).round() as usize;
        let base = t.saturating_sub(span);
        if t < spacing + 2 || t % spacing != 0 || t as i32 - self.previous < spacing as i32 {
            return Ok(());
        }
        let path = RevisionPath::trace(h, base);
        let now = path.at(h, t);
        // A cut held near 45 degrees may be a jam. Only contradict it if
        // a later measurement fits a level grid better.
        if now.observed.ratio() > 0.81 || now.angle.abs() < 0.36 {
            return Ok(());
        }
        let mut axis = 0;
        for j in 1..3 {
            if now.p.t[j].abs() > now.p.t[axis].abs() {
                axis = j;
            }
        }
        if now.p.t[axis].abs() < 0.84 {
            return Ok(());
        }
        let (mut a, mut z) = (0, t - spacing);
        for k in (base + 1..t).rev() {
            let n = path.at(h, k);
            if n.action < 0 {
                continue;
            }
            if n.p.t[axis].abs() > 0.95 && g.op[n.action as usize].axis == axis as i32 {
                a = k;
                break;
            }
            z = k;
        }
        if a <= base || z <= a || t - z < 2 {
            return Ok(());
        }
        let before = path.at(h, a - 1);
        let block = g.n * g.n;
        // Read the new face without assuming its colours. Four rolls cover
        // the unknown rotation about the line of sight.
        let mut pairs = Vec::new();
        for r in 0..4 {
            let pose = spin(now.p, axis as i32, r as f32 * Q);
            let surface = Surface {
                p: pose,
                ..Surface::default()
            };
            let v = read_surface(g, &surface, image);
            let Some(face) = (0..6).find(|&face| dot(pose.t, g.slots[face * block].normal) > 0.8)
            else {
                continue;
            };
            let lo = face * block;
            let hi = lo + block;
            let mut top = 0.0;
            for row in &v[lo..hi] {
                top += row.iter().copied().fold(f32::NEG_INFINITY, f32::max);
            }
            if top < 0.48 * block as f32 {
                continue;
            }
            let mut high = top * 0.80;
            let mut group = Vec::new();
            for (i, one) in g.op.iter().enumerate() {
                if one.axis != axis as i32 || one.mask & (1 << g.slots[lo].layer[axis]) == 0 {
                    continue;
                }
                let mid = one.apply(&before.board, g.count);
                for (j, two) in g.op.iter().enumerate() {
                    if two.axis == axis as i32 {
                        continue;
                    }
                    let b = two.apply(&mid, g.count);
                    let mut sum = 0.0;
                    for k in lo..hi {
                        sum += v[k][b[k] as usize];
                    }
                    if sum < high {
                        continue;
                    }
                    if sum > high + 0.0001 {
                        group.clear();
                        high = sum;
                    }
                    group.push(Pair {
                        value: sum,
                        a: i as i32,
                        b: j as i32,
                        pose,
                        board: b,
                    });
                }
            }
            for mut pair in group {
                let mut est = Estimate {
                    p: pose,
                    ..Estimate::default()
                };
                let pen = Penalty {
                    prior: pose,
                    position: 1.0,
                    rotation: 1.0,
                    scale: 6.0,
                    ..Penalty::default()
                };
                refine(
                    &Projection::new(g, image, &pair.board),
                    &mut est,
                    &pen,
                    3,
                    0.8,
                    0.37,
                );
                if est.quality.ratio() < now.observed.ratio() + 0.07
                    || est.quality.mass < 0.55 * block as f32
                {
                    continue;
                }
                let gain = 25.0 * (est.quality.score() - now.observed.score()) / block as f32;
                if gain < 1.5 {
                    continue;
                }
                pair.pose = est.p;
                pair.value = gain - 0.45 * est.p.angle(&before.p);
                pairs.push(pair);
            }
        }
        // This ordering is stable, unlike the proposal sorts in pickup.
        pairs.sort_by(|l, r| {
            r.value
                .partial_cmp(&l.value)
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        let mut added = 0;
        for pair in &pairs {
            if added >= 3 || pair.value < pairs[0].value - 1.0 {
                break;
            }
            if h[t].iter().any(|n| n.board == pair.board) {
                continue;
            }
            let tip = path.append(g, h, a, |k, node| {
                node.action = if k == a {
                    pair.a
                } else if k == z {
                    pair.b
                } else {
                    -1
                };
                // The old fit, cut and angle belonged to another board.
                node.cut = -1;
                node.angle = 0.0;
                node.speed = 0.0;
                node.weight = 0.0;
                node.observed = Match::default();
            });
            tip.p = pair.pose;
            tip.prev = pair.pose;
            tip.total = 0.0;
            tip.observed = Projection::new(g, image, &tip.board).fit(tip.p, -1, 0.0, 0.36);
            if tip.board != pair.board {
                return Err("Pair replay differs".into());
            }
            writeln!(
                log,
                "{} reopen {} {} lag {} {} gain {}",
                image.id,
                g.op[pair.a as usize].label,
                g.op[pair.b as usize].label,
                t - a,
                t - z,
                fmt_float(pair.value)
            )
            .map_err(err)?;
            self.previous = t as i32;
            added += 1;
        }
        Ok(())
    }
}
