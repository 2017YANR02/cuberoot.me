//! Sparse 4x4 facelet observations and per-layer move scores.
use super::{dot, sq, Frame, Geometry, Pose, Profile, State};

#[derive(Clone, Copy, Debug, Default)]
pub struct Ink {
    pub v: [i32; 6],
}

#[derive(Clone, Debug)]
pub struct Field {
    pub w: usize,
    pub h: usize,
    pub side: f32,
    pub loss: f32,
    pub expo: f32,
    pub prefix: Vec<Ink>,
}

impl Default for Field {
    fn default() -> Self {
        Self {
            w: 0,
            h: 0,
            side: 0.0,
            loss: 0.1,
            expo: 1.0,
            prefix: Vec::new(),
        }
    }
}

impl Field {
    /// One integral image per colour. The low nibble stores the colour, the
    /// high nibble its confidence. A zero-padded row and column frame the sums.
    pub fn build(&mut self, frame: &Frame) {
        self.w = frame.w;
        self.h = frame.h;
        let stride = self.w + 1;
        self.prefix.resize(stride * (self.h + 1), Ink::default());
        self.prefix[..stride].fill(Ink::default());
        for y in 0..self.h {
            let mut sum = [0; 6];
            let (prev, next) = self.prefix.split_at_mut((y + 1) * stride);
            let above = &prev[y * stride..];
            next[0] = Ink::default();
            for x in 0..self.w {
                let b = frame.ink[y * self.w + x];
                let color = (b & 15) as usize;
                if color < 6 {
                    sum[color] += (b >> 4) as i32 + 1;
                }
                next[x + 1].v = std::array::from_fn(|i| above[x + 1].v[i] + sum[i]);
            }
        }
    }

    #[inline]
    pub fn at(&self, x: usize, y: usize) -> &Ink {
        &self.prefix[(self.w + 1) * y + x]
    }
}

#[derive(Clone, Copy, Debug, Default)]
pub struct Measure {
    pub slot: usize,
    pub gain: [f32; 6],
    pub mass: f32,
}

#[derive(Clone, Copy, Debug)]
pub struct Read {
    pub obs: [Measure; 48],
    pub len: usize,
    pub mass: f32,
    pub peak: f32,
}

impl Default for Read {
    fn default() -> Self {
        Self {
            obs: [Measure::default(); 48],
            len: 0,
            mass: 0.0,
            peak: 0.0,
        }
    }
}

impl Read {
    pub fn sample(&mut self, g: &Geometry, profile: Profile, a: &Field, p: &Pose, radius: f32) {
        self.len = 0;
        self.mass = 0.0;
        self.peak = 0.0;
        for k in (0..96).step_by(16) {
            let face = dot(p.t, g.norm[k]) - 1.5 * p.f;
            if face < 0.075 {
                continue;
            }
            let wt = match profile {
                Profile::Finish => (1.45 * face + 0.11).min(1.0),
                Profile::Fluid => (1.64 * face + 0.045).min(1.25),
                _ => (0.15 + 1.36 * face) * (3.0 * p.s / a.side).clamp(0.77, 1.34).powf(a.expo),
            };
            let half = radius * 0.75 * p.s * face.sqrt().max(0.55);
            for i in k..k + 16 {
                let center = g.c[i];
                let s = p.s / (1.0 - p.f * dot(p.t, center));
                let px = p.x + s * dot(p.r, center);
                let py = p.y - s * dot(p.u, center);
                let x0 = (px - half + 0.5) as i32;
                let x1 = (px + half + 0.5) as i32;
                let y0 = (py - half + 0.5) as i32;
                let y1 = (py + half + 0.5) as i32;
                if x0 < 0 || y0 < 0 || x1 > a.w as i32 || y1 > a.h as i32 || x1 <= x0 || y1 <= y0 {
                    continue;
                }
                let z = a.at(x0 as usize, y0 as usize);
                let q = a.at(x1 as usize, y1 as usize);
                let b = a.at(x0 as usize, y1 as usize);
                let m = a.at(x1 as usize, y0 as usize);
                let scale = match profile {
                    Profile::Finish => 1.0,
                    Profile::Fluid => (s / p.s).clamp(0.94, 1.07),
                    _ => sq(s / p.s),
                };
                let rate = wt * scale / (16.0 * (x1 - x0) as f32 * (y1 - y0) as f32);
                let mut sum = 0.0;
                let mut best = 0.0_f32;
                let mut gain = [0.0; 6];
                for (j, v) in gain.iter_mut().enumerate() {
                    *v = (z.v[j] + q.v[j] - b.v[j] - m.v[j]) as f32 * rate;
                    sum += *v;
                    best = best.max(*v);
                }
                if sum < 0.033 {
                    continue;
                }
                let (red, orange) = (gain[1], gain[4]);
                gain[1] += 0.19 * orange;
                gain[4] += 0.19 * red;
                let loss = sum * a.loss;
                for v in &mut gain {
                    *v -= loss;
                }
                assert!(self.len < self.obs.len(), "Invalid visible face count");
                self.obs[self.len] = Measure {
                    slot: i,
                    gain,
                    mass: sum,
                };
                self.mass += sum;
                self.peak += best - loss;
                self.len += 1;
            }
        }
    }
}

#[derive(Clone, Copy, Debug)]
pub struct Pattern {
    pub colors: [[u8; 10]; 96],
}

impl Default for Pattern {
    fn default() -> Self {
        Self {
            colors: [[0; 10]; 96],
        }
    }
}

impl Pattern {
    pub fn set(&mut self, g: &Geometry, s: &State) {
        let from: [&State; 9] =
            std::array::from_fn(|k| &g.rotations[g.rotation_id(k / 3, 1 + (k % 3) as i32)].src);
        for (i, row) in self.colors.iter_mut().enumerate() {
            row[0] = s[i];
            for (k, perm) in from.iter().enumerate() {
                row[k + 1] = s[perm[i] as usize];
            }
        }
    }

    /// Accumulate the change for each axis, turn and layer once. All 81
    /// legal turns can then be scored without projecting the stickers again.
    pub fn score(&self, g: &Geometry, read: &Read, output: &mut [f32], orientation: i32) {
        let mut deltas = [[[0.0; 4]; 3]; 3];
        let mut sum = 0.0;
        let from = (orientation >= 0).then(|| &g.rotations[orientation as usize].to);
        for o in &read.obs[..read.len] {
            let i = from.map_or(o.slot, |r| r[o.slot] as usize);
            let col = &self.colors[i];
            let origin = o.gain[col[0] as usize];
            sum += origin;
            for (k, axis) in deltas.iter_mut().enumerate() {
                let pos = g.layer[i][k];
                for (turn, lane) in axis.iter_mut().enumerate() {
                    lane[pos] += o.gain[col[k * 3 + turn + 1] as usize] - origin;
                }
            }
        }
        output[0] = sum;
        for m in &g.moves[1..] {
            let d = m.q.rem_euclid(4) as usize - 1;
            let lane = &deltas[m.axis as usize][d];
            let mut gain = 0.0;
            for &v in &lane[m.lo..=m.hi] {
                gain += v;
            }
            output[m.id] = sum + gain;
        }
    }
}
