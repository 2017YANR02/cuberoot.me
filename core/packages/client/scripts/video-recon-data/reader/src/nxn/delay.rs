use super::*;

// Retain the original ancestry while appending corrected branches. Every
// replacement replays its steps, board and last-turn age from the new parent.
pub(crate) struct RevisionPath {
    base: usize,
    indices: Vec<i32>,
}

impl RevisionPath {
    pub(crate) fn trace(h: &[Vec<PathNode>], base: usize) -> Self {
        Self {
            base,
            indices: path_indices(&h[base..], 0),
        }
    }

    pub(crate) fn at<'a>(&self, h: &'a [Vec<PathNode>], i: usize) -> &'a PathNode {
        &h[i][self.indices[i - self.base] as usize]
    }

    pub(crate) fn append<'a>(
        &self,
        g: &Geometry,
        h: &'a mut [Vec<PathNode>],
        start: usize,
        edit: impl Fn(usize, &mut PathNode),
    ) -> &'a mut PathNode {
        let mut prev = self.indices[start - 1 - self.base] as usize;
        for i in start..h.len() {
            let mut n = *self.at(h, i);
            let prior = &h[i - 1][prev];
            n.parent = prev as i32;
            edit(i, &mut n);
            n.steps = prior.steps + i32::from(n.action >= 0);
            n.last = if n.action >= 0 { n.action } else { prior.last };
            n.age = if n.action >= 0 { 0 } else { prior.age + 1 };
            n.board = apply_op(g, &prior.board, n.action);
            prev = h[i].len();
            h[i].push(n);
        }
        &mut h.last_mut().unwrap()[prev]
    }
}

struct Entry {
    time: usize,
    s: Surface,
    votes: Votes,
}

// Revisit a short history once the next face is visible. A new branch
// competes with the unmodified path until later frames settle the layer.
pub(crate) struct Delay<'a> {
    g: &'a Geometry,
    first: i32,
    dir: i32,
    fps: f32,
    frame: FieldMap,
    memo: Vec<Entry>,
}

impl<'a> Delay<'a> {
    pub(crate) fn new(g: &'a Geometry, first: i32, dir: i32, fps: f32) -> Self {
        Self {
            g,
            first,
            dir,
            fps,
            frame: FieldMap::default(),
            memo: Vec::new(),
        }
    }

    pub(crate) fn revise(
        &mut self,
        h: &mut [Vec<PathNode>],
        barrier: f32,
        recovery: bool,
        grouped: bool,
        paired_widths: bool,
        pixels: &mut File,
        log: &mut dyn Write,
    ) -> R<()> {
        let (g, first, dir, fps) = (self.g, self.first, self.dir, self.fps);
        let t = h.len() - 1;
        let step = 1.max((fps * 0.025).round() as usize);
        let window = (fps * 2.6).round() as usize;
        let base = t.saturating_sub(window);
        if t <= step || t % 3.max((fps * 0.075).round() as usize) != 0 {
            return Ok(());
        }
        if self.memo.is_empty() {
            self.memo.resize_with(window + 1, || Entry {
                time: usize::MAX,
                s: Surface::default(),
                votes: [[0.0; 6]; MAX],
            });
        }
        let ring = self.memo.len();
        let frame = |i: usize| first + i as i32 * dir;
        let offset = |f: i32| ((f - first) * dir) as usize;
        let label = |op: i32| {
            if op < 0 {
                "-"
            } else {
                g.op[op as usize].label.as_str()
            }
        };
        let path = RevisionPath::trace(h, base);
        let mut check = Recheck::new(
            g,
            path.at(h, base).board,
            frame(base),
            dir,
            fps / step as f32,
        );
        for i in base..=t {
            let n = path.at(h, i);
            let s = Surface {
                p: n.p,
                cut: n.cut,
                op: if i > base { n.action } else { -1 },
                frame: frame(i),
                angle: n.angle,
                fit: n.observed.ratio(),
            };
            if s.op >= 0 || i == base {
                check.states.push(Observation {
                    op: s.op,
                    frame: s.frame,
                    end: s.frame,
                    board: n.board,
                    ..Observation::default()
                });
            }
            let state = check.states.last_mut().unwrap();
            state.end = s.frame;
            if (i % step != 0 && i < t) || (recovery && n.observed.mass <= 0.0) {
                continue;
            }
            let x = &mut self.memo[i % ring];
            if x.time != i
                || x.s.cut != n.cut
                || x.s.angle != n.angle
                || x.s.p.distance(&n.p) > 0.0001
            {
                self.frame.load(pixels, s.frame, g)?;
                *x = Entry {
                    time: i,
                    s,
                    votes: read_surface(g, &s, &self.frame),
                };
            }
            state.count += 1;
            let weight = 1.0 - 0.75 * sq(s.angle / 0.73).min(1.0);
            accumulate(&mut state.v, &x.votes, g, -1, weight);
        }
        let states = &check.states;
        let last = states.len() - 1;
        if last < 1 {
            return Ok(());
        }
        let corrections = check.options(last as i32, window as i32, false, paired_widths);
        let strips = if g.pickup && dir == 1 {
            g.paired(&states[last].board)
        } else {
            -1
        };
        if (17..24).contains(&strips) && last >= 2 {
            let options = pickup_pairs(g, states, last)?;
            let mut accepted = Vec::new();
            for opt in &options {
                if accepted.len() >= 6 || opt.gain < 0.55 || opt.gain < options[0].gain - 3.0 {
                    break;
                }
                if accepted.contains(&opt.result) {
                    continue;
                }
                let a = offset(states[opt.a.i].frame) + usize::from(opt.a.append);
                let b = offset(states[opt.b.i].frame) + usize::from(opt.b.append);
                if a <= base || b > t || a >= b {
                    continue;
                }
                accepted.push(opt.result);
                let tip = path.append(g, h, a, |i, n| {
                    if i == a {
                        n.action = opt.a.op;
                    }
                    if i == b {
                        n.action = opt.b.op;
                    }
                });
                tip.total = (0.95 + opt.gain).clamp(-1.0, 5.0);
                if tip.board != opt.result {
                    return Err("paired layer rewrite mismatch".into());
                }
                writeln!(
                    log,
                    "{} paired correction {} {} {} {} gain {}",
                    frame(t),
                    frame(a),
                    label(opt.a.op),
                    frame(b),
                    label(opt.b.op),
                    fmt_float(opt.gain)
                )
                .map_err(err)?;
            }
        }
        let mut added = 0;
        for fix in corrections {
            if grouped && fix.op >= 0 && !preserves_groups(g.op[fix.op as usize].mask, g.n) {
                continue;
            }
            let start = &states[fix.start as usize];
            let end = &states[fix.end as usize];
            let value = fix.gain * 25.0 / (g.n * g.n) as f32;
            if value < barrier || added >= 2 {
                break;
            }
            if dir * (frame(t) - end.frame) < step as i32 {
                continue;
            }
            let distant = fix.insert
                || (fix.op >= 0 && g.op[fix.op as usize].axis != g.op[start.op as usize].axis);
            if distant && value < 1.4 * barrier {
                continue;
            }
            let exchange = fix.op2 >= 0 && fix.start < fix.end;
            let mut state = if exchange {
                check.paired_board(fix.start, fix.end, fix.op, fix.op2)
            } else {
                let before = if fix.insert {
                    &start.board
                } else {
                    &states[fix.start as usize - 1].board
                };
                apply_op(g, before, fix.op)
            };
            for later in &states[fix.end as usize + 1..] {
                state = apply_op(g, &state, later.op);
            }
            if h[t].iter().any(|p| p.board == state) {
                continue;
            }
            let (mut a, mut z) = (offset(start.frame), offset(end.frame));
            if fix.insert {
                // Choose the strongest change inside the gap without touching
                // the first or last recorded frame.
                let to = offset(start.end);
                let mut best = to;
                let (mut gain, mut high) = (0.0, -1e9);
                let changed = apply_op(g, &start.board, fix.op);
                for u in (a + 1..=to).rev() {
                    let sample = &self.memo[u % ring];
                    if sample.time != u {
                        continue;
                    }
                    gain += score(&sample.votes, &changed, g.count)
                        - score(&sample.votes, &start.board, g.count);
                    if gain > high {
                        high = gain;
                        best = u;
                    }
                }
                a = best;
                z = best;
            }
            let change = if z == a { a } else { (a + z) / 2 };
            let tip = path.append(g, h, a, |i, n| {
                if exchange {
                    if i == a {
                        n.action = fix.op;
                    }
                    if i == z {
                        n.action = fix.op2;
                    }
                } else if i <= z {
                    n.action = if i == change { fix.op } else { -1 };
                }
            });
            tip.total = ((value - barrier) * 0.55 - 0.7).clamp(-1.0, 2.3);
            if tip.board != state {
                return Err("Delayed propagation mismatch".into());
            }
            write!(
                log,
                "{} gain {} at {}",
                frame(t),
                fmt_float(value),
                frame(a)
            )
            .map_err(err)?;
            if exchange {
                writeln!(
                    log,
                    " {} -> {} and {} {} -> {}",
                    label(start.op),
                    label(fix.op),
                    end.frame,
                    label(end.op),
                    label(fix.op2)
                )
                .map_err(err)?;
            } else {
                if fix.insert {
                    write!(log, " +").map_err(err)?;
                } else {
                    for s in &states[fix.start as usize..=fix.end as usize] {
                        write!(log, " {}", label(s.op)).map_err(err)?;
                    }
                }
                writeln!(log, " -> {}", label(fix.op)).map_err(err)?;
            }
            added += 1;
        }
        Ok(())
    }
}
