//! The simulator supplies the facelet permutations. The four-layer reader
//! supplies the camera convention and numerical helpers.
use super::*;
use crate::projection::number;
use std::io::{Seek, SeekFrom};
use std::str::SplitWhitespace;

pub(crate) const MAX: usize = 6 * 7 * 7;
pub(crate) const Q: f32 = std::f32::consts::FRAC_PI_2;
pub(crate) const SIDE: usize = 320;
pub(crate) const W: usize = SIDE / 2;
pub(crate) type Board = [u8; MAX];
pub(crate) type Perm = [u16; MAX];

const BAD_GEOMETRY: &str = "Invalid simulator geometry";

pub(crate) struct Mapping {
    pub(crate) label: String,
    pub(crate) to: Perm,
    pub(crate) axis: i32,
    pub(crate) mask: i32,
    pub(crate) turn: i32,
    column: [V; 3],
}

impl Mapping {
    fn load(input: &mut SplitWhitespace<'_>, length: usize, rigid: bool) -> R<Self> {
        let mut mapping = Self {
            label: input.next().ok_or(BAD_GEOMETRY)?.to_owned(),
            to: [0; MAX],
            axis: 0,
            mask: 0,
            turn: 0,
            column: [[0.0; 3]; 3],
        };
        if rigid {
            for v in &mut mapping.column {
                for x in v {
                    *x = number(input, BAD_GEOMETRY)?;
                }
            }
        } else {
            mapping.axis = number(input, BAD_GEOMETRY)?;
            mapping.mask = number(input, BAD_GEOMETRY)?;
            mapping.turn = number(input, BAD_GEOMETRY)?;
            if !(0..3).contains(&mapping.axis) {
                return Err(BAD_GEOMETRY.into());
            }
        }
        let mut seen = [false; MAX];
        for target in &mut mapping.to[..length] {
            let k: usize = number(input, BAD_GEOMETRY)?;
            if k >= length || seen[k] {
                return Err(BAD_GEOMETRY.into());
            }
            *target = k as u16;
            seen[k] = true;
        }
        Ok(mapping)
    }

    pub(crate) fn apply(&self, board: &Board, length: usize) -> Board {
        let mut result = [0; MAX];
        for j in 0..length {
            result[self.to[j] as usize] = board[j];
        }
        result
    }

    pub(crate) fn rotated(&self, mut p: Pose) -> Pose {
        for v in [&mut p.r, &mut p.u, &mut p.t] {
            *v = self.column.map(|u| dot(*v, u));
        }
        p
    }
}

#[derive(Clone, Copy, Default)]
pub(crate) struct Site {
    pub(crate) pos: V,
    pub(crate) normal: V,
    pub(crate) layer: [i32; 3],
    pub(crate) face: i32,
    pub(crate) sign: f32,
}

#[derive(Clone, Copy)]
pub(crate) struct Cut {
    pub(crate) axis: i32,
    pub(crate) mask: i32,
    pub(crate) pos: i32,
    pub(crate) neg: i32,
    pub(crate) half: i32,
    pub(crate) width: i32,
    pub(crate) outside: bool,
}

impl Cut {
    pub(crate) fn index(&self, q: i32) -> i32 {
        match q {
            1 => self.pos,
            -1 => self.neg,
            _ => self.half,
        }
    }
}

pub(crate) struct Geometry {
    pub(crate) bg: Backdrop,
    // Irregularly repeated pictures were collapsed to distinct exposures.
    pub(crate) pickup: bool,
    pub(crate) camera_colors: bool,
    pub(crate) n: usize,
    pub(crate) count: usize,
    pub(crate) slots: [Site; MAX],
    pub(crate) start: Board,
    pub(crate) finish: Board,
    pub(crate) rot: Vec<Mapping>,
    pub(crate) op: Vec<Mapping>,
    pub(crate) cuts: Vec<Cut>,
    lut: Vec<u16>,
    pub(crate) proposals: Vec<(i32, Vec<Pose>)>,
    pub(crate) ratio: f32,
}

impl Geometry {
    #[inline]
    pub(crate) fn camera(&self) -> PoseMath {
        // Keep the ARM reader's per-axis rounding even when LLVM inlines
        // the rotation loop. The browser opts into that order on 7x7.
        PoseMath {
            fused: cfg!(target_arch = "aarch64") || (cfg!(target_arch = "wasm32") && self.n == 7),
        }
    }

    // A branch preference, never a substitute for the solved check. Only
    // count edge strips when every centre block is uniform.
    pub(crate) fn paired(&self, b: &Board) -> i32 {
        let k = self.n;
        let mut total = 0;
        for base in (0..self.count).step_by(k * k) {
            for i in 1..k - 1 {
                for j in 1..k - 1 {
                    if b[base + i * k + j] != b[base + k + 1] {
                        return -1;
                    }
                }
            }
            for (a, stride) in [
                (base + 1, 1),
                (base + k, k),
                (base + k * k - k + 1, 1),
                (base + 2 * k - 1, k),
            ] {
                let same = (1..k - 2).all(|i| b[a + i * stride] == b[a]);
                total += i32::from(same);
            }
        }
        total
    }

    pub(crate) fn pitch(&mut self, outer: f32) {
        self.ratio = outer;
        let pitch = 3.0 / (self.n as f32 + 2.0 * (outer - 1.0));
        for s in &mut self.slots[..self.count] {
            for a in 0..3 {
                let mut x = (s.layer[a] as f32 + 0.5 - 0.5 * self.n as f32) * pitch;
                if s.layer[a] == 0 || s.layer[a] == self.n as i32 - 1 {
                    let sign = if s.layer[a] == 0 { -1.0 } else { 1.0 };
                    x += sign * pitch * (outer - 1.0) * 0.5;
                }
                s.pos[a] = if a == s.face as usize {
                    s.sign * 1.5
                } else {
                    x
                };
            }
        }
    }

    pub(crate) fn new(folder: &str, camera_colors: bool) -> R<Self> {
        let shape =
            std::fs::read_to_string(format!("{folder}/shape.txt")).map_err(|_| "Invalid order")?;
        let mut input = shape.split_whitespace();
        let n: usize = number(&mut input, "Invalid order")?;
        let count: usize = number(&mut input, "Invalid order")?;
        let r: usize = number(&mut input, "Invalid order")?;
        let m: usize = number(&mut input, "Invalid order")?;
        if !(4..=7).contains(&n) || count != 6 * n * n || r != 24 || !(1..400).contains(&m) {
            return Err("Invalid order".into());
        }

        let mut g = Self {
            bg: Backdrop::default(),
            pickup: false,
            camera_colors,
            n,
            count,
            slots: [Site::default(); MAX],
            start: [0; MAX],
            finish: [0; MAX],
            rot: Vec::with_capacity(r),
            op: Vec::with_capacity(m),
            cuts: Vec::new(),
            lut: Vec::new(),
            proposals: Vec::new(),
            ratio: 1.0,
        };
        for b in [&mut g.start, &mut g.finish] {
            for x in &mut b[..count] {
                *x = number(&mut input, "Invalid colour")?;
                if *x >= 6 {
                    return Err("Invalid colour".into());
                }
            }
        }
        for s in &mut g.slots[..count] {
            for v in s.pos.iter_mut().chain(&mut s.normal) {
                *v = number(&mut input, BAD_GEOMETRY)?;
            }
            for a in 0..3 {
                s.layer[a] = ((n as f32 * (0.5 + s.pos[a] / 3.0)) as i32).clamp(0, n as i32 - 1);
                if s.normal[a] != 0.0 {
                    s.face = a as i32;
                    s.sign = s.normal[a];
                }
            }
        }
        g.pitch(1.0);
        for _ in 0..r {
            g.rot.push(Mapping::load(&mut input, count, true)?);
        }
        for k in 0..m as i32 {
            let t = Mapping::load(&mut input, count, false)?;
            let index = g
                .cuts
                .iter()
                .position(|a| a.axis == t.axis && a.mask == t.mask)
                .unwrap_or_else(|| {
                    g.cuts.push(Cut {
                        axis: t.axis,
                        mask: t.mask,
                        pos: -1,
                        neg: -1,
                        half: -1,
                        width: t.mask.count_ones() as i32,
                        outside: t.mask & (1 | (1 << (n - 1))) != 0,
                    });
                    g.cuts.len() - 1
                });
            let cut = &mut g.cuts[index];
            match t.turn {
                2 | -2 => cut.half = k,
                q if q > 0 => cut.pos = k,
                _ => cut.neg = k,
            }
            g.op.push(t);
        }
        if g.cuts.iter().any(|c| c.pos < 0 || c.neg < 0 || c.half < 0) {
            return Err("Missing inverse".into());
        }

        let mut colors = vec![0u8; 32768 * 2];
        File::open(format!("{folder}/ink.bin"))
            .and_then(|mut f| f.read_exact(&mut colors))
            .map_err(|_| "Missing colour palette")?;
        g.lut = colors
            .chunks_exact(2)
            .map(|v| u16::from_le_bytes([v[0], v[1]]))
            .collect();

        let seeds = std::fs::read_to_string(format!("{folder}/seeds.txt"))
            .map_err(|_| "Missing grid proposals")?;
        let mut tokens = seeds.split_whitespace();
        while let Some(frame) = tokens.next() {
            let i = frame.parse().map_err(|_| "Invalid grid file")?;
            let num: usize = number(&mut tokens, "Invalid grid file")?;
            let mut poses = Vec::new();
            for _ in 0..num {
                let p = Pose::read(&mut tokens).map_err(|_| "Invalid grid file")?;
                let _: f32 = number(&mut tokens, "Invalid grid file")?;
                poses.push(p);
            }
            g.proposals.push((i, poses));
        }
        if g.proposals.is_empty() {
            return Err("Missing grid proposals".into());
        }
        Ok(g)
    }
}

#[inline]
pub(crate) fn spin(mut p: Pose, axis: i32, angle: f32) -> Pose {
    let a = (axis as usize + 1) % 3;
    let b = (axis as usize + 2) % 3;
    let co = angle.cos();
    let si = angle.sin();
    for v in [&mut p.r, &mut p.u, &mut p.t] {
        let u = v[a];
        v[a] = co * u - si * v[b];
        v[b] = si * u + co * v[b];
    }
    p
}

#[derive(Clone, Copy, Default)]
struct Pixel {
    color: [i32; 6],
    total: i32,
}

#[derive(Clone, Copy, Debug, Default)]
pub(crate) struct Match {
    pub(crate) gain: f32,
    pub(crate) mass: f32,
    pub(crate) coverage: f32,
    pub(crate) motion: f32,
}

impl Match {
    #[inline]
    pub(crate) fn ratio(&self) -> f32 {
        if self.mass > 1e-4 {
            self.gain / self.mass
        } else {
            0.0
        }
    }

    #[inline]
    pub(crate) fn score(&self) -> f32 {
        self.gain - 0.43 * self.mass + self.motion
    }
}

impl std::ops::AddAssign for Match {
    #[inline]
    fn add_assign(&mut self, q: Self) {
        self.gain += q.gain;
        self.mass += q.mass;
        self.coverage += q.coverage;
        self.motion += q.motion;
    }
}

pub(crate) struct FieldMap {
    integral: Box<[[Pixel; W + 1]; W + 1]>,
    bytes: Vec<u8>,
    pub(crate) id: i32,
    pub(crate) width: f32,
    pub(crate) cx: f32,
    pub(crate) cy: f32,
}

impl Default for FieldMap {
    fn default() -> Self {
        Self {
            integral: vec![[Pixel::default(); W + 1]; W + 1]
                .into_boxed_slice()
                .try_into()
                .unwrap_or_else(|_| unreachable!()),
            bytes: vec![0; SIDE * SIDE * 3],
            id: -1,
            width: 0.0,
            cx: 0.0,
            cy: 0.0,
        }
    }
}

impl FieldMap {
    pub(crate) fn load(&mut self, pixels: &mut File, frame: i32, g: &Geometry) -> R<()> {
        let index = u64::try_from(frame).map_err(|_| "Missing frame")?;
        pixels
            .seek(SeekFrom::Start(index * self.bytes.len() as u64))
            .and_then(|_| pixels.read_exact(&mut self.bytes))
            .map_err(|_| "Missing frame")?;
        self.id = frame;
        let stationary = g.bg.patch(&self.bytes, frame)?;

        // This pyramid level still provides 15–21 samples per cell on most
        // crops. Skin and background can remain neutral in all six colours.
        let (mut sx, mut sy, mut area) = (0.0f32, 0.0f32, 0.0f32);
        for y in 0..W {
            let mut run = Pixel::default();
            let (rows, next) = self.integral.split_at_mut(y + 1);
            let (above, dest) = (&rows[y], &mut next[0]);
            for x in 0..W {
                let v = &self.bytes[(y * 2 * SIDE + x * 2) * 3..];
                let [b, m, r] = [0, 1, 2].map(|k| {
                    (v[k] as i32
                        + v[k + 3] as i32
                        + v[SIDE * 3 + k] as i32
                        + v[SIDE * 3 + k + 3] as i32
                        + 2)
                        / 4
                });
                let t = g.lut[((r >> 3) | ((m >> 3) << 5) | ((b >> 3) << 10)) as usize];
                let mut color = (t & 15) as usize;
                let mut weight = (t >> 8) as i32;
                // The camera-wide hue model already estimates uncertainty.
                if !g.camera_colors {
                    let (dr, dg) = (r - m, m - b);
                    if r > 128
                        && dr > 25
                        && (b as f32) < r as f32 * 0.57
                        && dg > 26.max((0.48 * dr as f32) as i32)
                    {
                        color = 4;
                        weight = ((r - b - 80) * 3).clamp(35, 255);
                    }
                    if color == 0 {
                        weight = (265 - 6 * (r.max(b).max(m) - r.min(b).min(m))).clamp(10, 210);
                        if r < 135 {
                            weight /= 3;
                        }
                    }
                }
                if !stationary.is_empty() {
                    weight = weight * (255 - stationary[y * W + x]) / 255;
                }
                if color < 6 && weight != 0 {
                    run.color[color] += weight;
                    run.total += weight;
                    if color > 0 {
                        sx += (weight * x as i32) as f32;
                        sy += (weight * y as i32) as f32;
                        area += weight as f32;
                    }
                }
                for j in 0..6 {
                    dest[x + 1].color[j] = above[x + 1].color[j] + run.color[j];
                }
                dest[x + 1].total = above[x + 1].total + run.total;
            }
        }
        self.width = (area / 255.0).sqrt() * 2.0;
        self.cx = if area > 0.0 {
            2.0 * sx / area
        } else {
            W as f32
        };
        self.cy = if area > 0.0 {
            2.0 * sy / area
        } else {
            W as f32
        };
        Ok(())
    }

    #[inline(always)]
    pub(crate) fn tap(&self, x: f32, y: f32, half: f32, color: usize, weight: f32) -> Match {
        let x0 = (0.5 * (x - half) + 0.5) as i32 as usize;
        let x1 = (0.5 * (x + half) + 0.5) as i32 as usize;
        let y0 = (0.5 * (y - half) + 0.5) as i32 as usize;
        let y1 = (0.5 * (y + half) + 0.5) as i32 as usize;
        if x0 >= x1 || x1 > W || y0 >= y1 || y1 > W {
            return Match::default();
        }
        let u = &self.integral[y0];
        let v = &self.integral[y1];
        let (l, r) = (x0, x1);
        let diff = |k: usize| v[r].color[k] - v[l].color[k] + u[l].color[k] - u[r].color[k];
        let all = v[r].total - v[l].total + u[l].total - u[r].total;
        let mut hit = diff(color) as f32;
        if color == 1 || color == 4 {
            hit += 0.13 * diff(5 - color) as f32;
        }
        let scale = weight / (255 * (x1 - x0) * (y1 - y0)) as f32;
        Match {
            gain: hit * scale,
            mass: all as f32 * scale,
            coverage: weight,
            motion: 0.0,
        }
    }
}

#[derive(Default)]
pub(crate) struct ReadPose {
    pub(crate) facing: [f32; 6],
    pub(crate) weight: [f32; 6],
    pub(crate) radius: [f32; 6],
}

impl ReadPose {
    #[inline]
    pub(crate) fn new(g: &Geometry, p: Pose, patch: f32) -> Self {
        let mut result = Self::default();
        for i in 0..6 {
            let slot = &g.slots[i * g.n * g.n];
            let w = p.t[slot.face as usize] * slot.sign - 1.5 * p.f;
            result.facing[i] = w;
            result.weight[i] = if w > 0.06 {
                0.12 + 0.75 * w + 0.47 * w * w
            } else {
                0.0
            };
            result.radius[i] = patch * 3.0 * p.s / g.n as f32 * w.max(0.27).sqrt();
        }
        result
    }
}

#[derive(Clone)]
pub(crate) struct Appearance {
    pub(crate) data: [[f32; 6]; MAX],
    pub(crate) weight: [f32; MAX],
    pub(crate) observed: Board,
}

impl Default for Appearance {
    fn default() -> Self {
        Self {
            data: [[0.0; 6]; MAX],
            weight: [0.0; MAX],
            observed: [0; MAX],
        }
    }
}

pub(crate) struct Projection<'a> {
    pub(crate) g: &'a Geometry,
    pub(crate) im: &'a FieldMap,
    pub(crate) board: &'a Board,
    pub(crate) prior: Option<&'a MotionPrior>,
    pub(crate) recent: Option<&'a Appearance>,
}

impl<'a> Projection<'a> {
    pub(crate) fn new(g: &'a Geometry, im: &'a FieldMap, board: &'a Board) -> Self {
        Self {
            g,
            im,
            board,
            prior: None,
            recent: None,
        }
    }

    #[inline(always)]
    fn one(&self, p: &Pose, rp: &ReadPose, i: usize, face: usize) -> Match {
        let s = &self.g.slots[i];
        let scale = p.s / (1.0 - p.f * dot(p.t, s.pos));
        let x = p.x + scale * dot(p.r, s.pos);
        let y = p.y - scale * dot(p.u, s.pos);
        let mut v = self.im.tap(
            x,
            y,
            rp.radius[face],
            self.board[i] as usize,
            rp.weight[face],
        );
        if let Some(recent) = self.recent {
            if recent.weight[i] > 0.0 && recent.observed[i] != self.board[i] {
                let y0 = self
                    .im
                    .tap(
                        x,
                        y,
                        rp.radius[face],
                        recent.observed[i] as usize,
                        rp.weight[face],
                    )
                    .gain;
                v.motion = recent.weight[i] * (y0 - v.gain);
            }
        }
        if let Some(prior) = self.prior {
            v.motion += prior.evidence(i, x, y);
        }
        v
    }

    #[inline]
    pub(crate) fn parts(
        &self,
        p: Pose,
        axis: i32,
        mask: i32,
        angle: f32,
        patch: f32,
        mut out: Option<&mut [Match; 7]>,
    ) -> Match {
        let r = if mask != 0 { spin(p, axis, angle) } else { p };
        let base = ReadPose::new(self.g, p, patch);
        let rolled = ReadPose::new(self.g, r, patch);
        let mut total = Match::default();
        let block = self.g.n * self.g.n;
        for face in 0..6 {
            if base.weight[face] == 0.0 && rolled.weight[face] == 0.0 {
                continue;
            }
            for i in face * block..(face + 1) * block {
                let layer = self.g.slots[i].layer[axis as usize];
                let turn = mask & (1 << layer) != 0;
                let (cam, rp) = if turn { (&r, &rolled) } else { (&p, &base) };
                if rp.weight[face] == 0.0 {
                    continue;
                }
                let m = self.one(cam, rp, i, face);
                total += m;
                if let Some(per_layer) = out.as_mut() {
                    per_layer[layer as usize] += m;
                }
            }
        }
        total
    }

    #[inline]
    pub(crate) fn fit(&self, p: Pose, cut: i32, angle: f32, patch: f32) -> Match {
        if cut < 0 {
            return self.parts(p, 0, 0, 0.0, patch, None);
        }
        let c = &self.g.cuts[cut as usize];
        self.parts(p, c.axis, c.mask, angle, patch, None)
    }
}

#[derive(Clone, Copy, Debug)]
pub(crate) struct Estimate {
    pub(crate) p: Pose,
    pub(crate) cut: i32,
    pub(crate) angle: f32,
    pub(crate) quality: Match,
    pub(crate) value: f32,
}

impl Default for Estimate {
    fn default() -> Self {
        Self {
            p: Pose::default(),
            cut: -1,
            angle: 0.0,
            quality: Match::default(),
            value: 0.0,
        }
    }
}

#[derive(Clone, Copy, Default)]
pub(crate) struct Penalty {
    pub(crate) prior: Pose,
    pub(crate) origin: f32,
    pub(crate) position: f32,
    pub(crate) rotation: f32,
    pub(crate) scale: f32,
    pub(crate) speed: f32,
    pub(crate) x: f32,
    pub(crate) y: f32,
    pub(crate) size: f32,
    pub(crate) center_cost: f32,
    pub(crate) size_cost: f32,
}

impl Penalty {
    #[inline]
    pub(crate) fn cost(&self, p: Pose, a: f32) -> f32 {
        self.cost_with_angle(p, a, p.angle(&self.prior))
    }

    #[inline]
    fn cost_with_angle(&self, p: Pose, a: f32, rotation: f32) -> f32 {
        self.position * p.travel(&self.prior)
            + self.rotation * rotation
            + self.scale * p.change(&self.prior)
            + self.speed * sq(a - self.origin)
            + self.center_cost * (sq(p.x - self.x) + sq(p.y - self.y))
            + self.size_cost * sq(p.s - self.size)
    }
}

pub(crate) fn refine(
    pr: &Projection<'_>,
    est: &mut Estimate,
    pen: &Penalty,
    depth: i32,
    movement: f32,
    patch: f32,
) {
    let camera = pr.g.camera();
    enum Trial {
        Initial,
        Axis,
        Pivot,
    }
    let attempt = |est: &mut Estimate, p: Pose, angle: f32, trial: Trial| {
        let quality = pr.fit(p, est.cut, angle, patch);
        // The ARM reader contracts both sums inside the single-axis
        // refinement. The starting pose and coupled pivots use normal dots.
        let cost = match trial {
            Trial::Axis => pen.cost_with_angle(p, angle, p.fit_angle(&pen.prior)),
            Trial::Initial | Trial::Pivot => pen.cost(p, angle),
        };
        let value = quality.score() - cost;
        if matches!(trial, Trial::Initial) || value > est.value {
            est.p = p;
            est.angle = angle;
            est.quality = quality;
            est.value = value;
            return true;
        }
        false
    };
    attempt(est, est.p, est.angle, Trial::Initial);
    for level in 0..depth {
        let step = 0.119 * movement * 0.47f32.powf(level as f32);
        let count = if est.cut < 0 { 6 } else { 7 };
        for k in 0..count {
            let size = match k {
                2 => step * 0.73,
                0 | 1 => step * 1.36,
                _ => step,
            };
            for sign in [1.0, -1.0] {
                let mut p = est.p;
                let mut a = est.angle;
                if k == 6 {
                    // Keep the final product fused with the old angle on
                    // ARM, even when LLVM hoists the two signed steps.
                    a = if cfg!(target_arch = "aarch64") {
                        (size * sign).mul_add(1.7, a)
                    } else {
                        a + size * sign * 1.7
                    };
                } else {
                    p = p.step(k, size * sign, camera);
                }
                if p.s < SIDE as f32 * 0.076 || p.s > SIDE as f32 * 0.32 {
                    continue;
                }
                if attempt(est, p, a, Trial::Axis) {
                    break;
                }
            }
        }
        if pen.center_cost > 0.0 {
            // Pivot around an almost stationary front face by moving the
            // centre and viewpoint together to recover the far edge.
            for k in [3, 4] {
                for sign in [1.0, -1.0] {
                    let a = step * sign * 1.55;
                    let mut q = est.p.step(k, a, camera);
                    if k == 3 {
                        q.y += est.p.s * 1.35 * a;
                    } else {
                        q.x += est.p.s * 1.35 * a;
                    }
                    if attempt(est, q, est.angle, Trial::Pivot) {
                        break;
                    }
                }
            }
        }
    }
}
