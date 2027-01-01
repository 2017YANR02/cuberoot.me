//! Backtracking and the observation formats consumed by the two-view merger.
use super::{num, require, rerank, Beam, Planner, Track};
use crate::projection::{fmt_float, state_text};
use std::{
    fs::File,
    io::{self, BufWriter, Write},
};

impl Planner<'_> {
    // All track rows share the same first 23 fields, including the 13 pose
    // coordinates. They are read back as seeds for later passes.
    fn row(&self, out: &mut impl Write, beam: &Beam, t: &Track, rank: usize) -> io::Result<()> {
        write!(
            out,
            "{} {} {} {} {} {} {} {} {} {:.8} {}",
            beam.i,
            num(self.m.frames[beam.i as usize].time, 8),
            self.ctx.g.moves[t.action].name,
            num(t.fit, 8),
            num(t.mass, 8),
            num(t.value, 8),
            num(t.score, 8),
            t.count,
            rank,
            t.p,
            state_text(&t.s)
        )
    }

    // First 50 states of the first 64 video frames plus every parent on the
    // way to the anchor. The last fields are parent rank and relative score.
    fn export_pickup(&self, dest: &str) -> Result<(), String> {
        let mut out = BufWriter::new(
            File::create(format!("{dest}.beam")).map_err(|_| "Cannot write pickup candidates")?,
        );
        let mut keep = vec![false; self.settings.beam];
        let mut parent = keep.clone();
        for beam in self.history.iter().rev() {
            parent.fill(false);
            for (k, t) in beam.nodes.iter().enumerate() {
                if !(beam.i < 64 && k < 50) && !keep[k] {
                    continue;
                }
                self.row(&mut out, beam, t, k)
                    .and_then(|_| {
                        writeln!(out, " {} {}", t.from, num(t.score - beam.nodes[0].score, 8))
                    })
                    .map_err(|_| "Incomplete pickup candidates")?;
                if t.from >= 0 {
                    parent[t.from as usize] = true;
                }
            }
            std::mem::swap(&mut keep, &mut parent);
        }
        out.flush()
            .map_err(|_| "Incomplete pickup candidates".into())
    }

    fn refine(&self, path: &mut [Track]) -> Result<(), String> {
        let mut end = 0;
        let mut wide = false;
        let moves = &self.ctx.g.moves;
        for (i, t) in path.iter().enumerate() {
            if t.node >= 0 && t.action != 0 {
                let turn = &moves[t.action];
                wide |= !turn.inner && turn.width == 2;
                if self.ctx.lattice.nodes[t.node as usize].terminal {
                    end = i;
                }
            }
        }
        if !wide || end == 0 || end >= 62 || path[end].count > 12 {
            return Ok(());
        }
        // Different short parity algorithms can interchange the same edge
        // pair. Allow an AUF on either side of this boundary.
        let mut after = end + 1;
        while after < path.len() && path[after].action == 0 {
            after += 1;
        }
        if after < path.len() && after <= end + 8 {
            let a = &moves[path[after].action];
            if !a.inner && a.width == 1 {
                end = after;
            }
        }
        if end + 1 < path.len() && path[end + 1].action == 0 {
            end += 1;
        }
        let best = rerank::best(&self.ctx, self.m, path, self.history[0].i, end)?;
        if best.is_empty() {
            return Ok(());
        }
        let boundary = path[end].s;
        let mut state = path[0].s;
        let mut count = 0;
        for (row, p) in path[1..=end].iter_mut().zip(&best[1..]) {
            row.action = p.action;
            row.p = p.pose;
            row.score = p.score;
            row.fit = p.fit;
            row.value = p.value;
            row.mass = p.mass;
            state = moves[p.action].apply(&state);
            row.s = state;
            count += i32::from(p.action != 0);
            row.count = count;
            row.node = -1;
        }
        require(state == boundary, "Refinement changed the boundary state")?;
        for row in &mut path[end + 1..] {
            count += i32::from(row.action != 0);
            row.count = count;
        }
        Ok(())
    }

    pub(super) fn write(&self, dest: &str, mut rank: usize) -> Result<(), String> {
        if self.settings.pickup {
            self.export_pickup(dest)?;
        }
        let mut out =
            BufWriter::new(File::create(format!("{dest}.dat")).map_err(|_| "Cannot write track")?);
        let mut back = vec![0; self.history.len()];
        let mut path = Vec::with_capacity(self.history.len());
        for (beam, k) in self.history.iter().zip(&mut back).rev() {
            *k = rank;
            let t = beam.nodes[rank];
            path.push(t);
            rank = t.from as usize;
        }
        path.reverse();
        if !self.ctx.reverse && !self.ctx.pll {
            self.refine(&mut path)?;
        }
        for ((beam, t), k) in self.history.iter().zip(&path).zip(back) {
            if t.node >= 0 && t.action != 0 {
                let node = &self.ctx.lattice.nodes[t.node as usize];
                eprintln!(
                    "{} {} {} {} {} {}",
                    beam.i,
                    self.ctx.g.moves[t.action].name,
                    fmt_float(t.fit),
                    t.node,
                    node.depth,
                    u8::from(node.terminal)
                );
            }
            self.row(&mut out, beam, t, k)
                .and_then(|_| writeln!(out))
                .map_err(|_| "Incomplete track")?;
        }
        out.flush().map_err(|_| "Incomplete track")?;
        println!(
            "{dest} {} frames {} moves score {}",
            self.history.len(),
            path.last().unwrap().count,
            fmt_float(self.history.last().unwrap().nodes[0].score)
        );
        Ok(())
    }
}
