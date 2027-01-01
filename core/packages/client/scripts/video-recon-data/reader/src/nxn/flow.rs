//! Forward and backward optical flow are independent measurements. A finger
//! uncovering stickers does not produce the inverse of a covering motion.
use super::*;
use std::io::{Seek, SeekFrom};

const PITCH: usize = 40;
const FIELD_BYTES: usize = PITCH * PITCH * 3 * 2;

#[derive(Default)]
pub(crate) struct FlowMap {
    data: Vec<[i16; 3]>,
    pub(crate) first: i32,
    pub(crate) last: i32,
    stream: Option<File>,
    pub(crate) support: f32,
}

#[derive(Clone, Copy, Default)]
pub(crate) struct Prediction {
    pub(crate) x: f32,
    pub(crate) y: f32,
    pub(crate) w: f32,
}

impl FlowMap {
    pub(crate) fn open(&mut self, dir: &str, strength: f32) -> R<()> {
        if strength == 0.0 {
            return Ok(());
        }
        const MISSING: &str = "Motion file not available for this clip";
        let mut stream = File::open(format!("{dir}/motion.bin")).map_err(|_| MISSING)?;
        let mut head = [0u8; 16];
        stream.read_exact(&mut head).map_err(|_| MISSING)?;
        let [first, last, pitch, stride] =
            [0, 4, 8, 12].map(|i| i32::from_le_bytes(head[i..i + 4].try_into().unwrap()));
        if first < 0 || last <= first || pitch != PITCH as i32 || stride != 4 {
            return Err(MISSING.into());
        }
        self.first = first;
        self.last = last;
        self.stream = Some(stream);
        self.data = vec![[0; 3]; PITCH * PITCH];
        self.support = strength;
        Ok(())
    }

    pub(crate) fn load(&mut self, destination: i32, reverse: bool) -> R<()> {
        if self.support == 0.0 {
            return Ok(());
        }
        let index = if reverse {
            destination
        } else {
            destination.saturating_sub(1)
        };
        if index < self.first || index >= self.last {
            return Err("Motion field does not cover frame".into());
        }
        let field = 2 * (index - self.first) as u64 + u64::from(reverse);
        let stream = self.stream.as_mut().ok_or("Missing motion field")?;
        let mut raw = [0u8; FIELD_BYTES];
        stream
            .seek(SeekFrom::Start(16 + field * FIELD_BYTES as u64))
            .and_then(|_| stream.read_exact(&mut raw))
            .map_err(|_| "Missing motion field")?;
        for (point, b) in self.data.iter_mut().zip(raw.chunks_exact(6)) {
            *point = [0, 2, 4].map(|i| i16::from_le_bytes([b[i], b[i + 1]]));
        }
        Ok(())
    }

    #[inline]
    pub(crate) fn project(&self, x: f32, y: f32, mass: f32) -> Prediction {
        let mut fx = (x - 2.5) / 8.0;
        let mut fy = (y - 2.5) / 8.0;
        let (i, j) = (fx as usize, fy as usize);
        if fx < 0.0 || fy < 0.0 || i >= PITCH - 1 || j >= PITCH - 1 {
            return Prediction::default();
        }
        fx -= i as f32;
        fy -= j as f32;
        let base = j * PITCH + i;
        let (mut dx, mut dy, mut wt) = (0.0, 0.0, 0.0);
        let mut add = |offset: usize, v: f32| {
            let [u, w, confidence] = self.data[base + offset];
            let weight = v * confidence as f32;
            dx += weight * u as f32;
            dy += weight * w as f32;
            wt += weight;
        };
        add(0, (1.0 - fx) * (1.0 - fy));
        add(1, fx * (1.0 - fy));
        add(PITCH, (1.0 - fx) * fy);
        add(PITCH + 1, fx * fy);
        if wt < 25.0 {
            return Prediction::default();
        }
        Prediction {
            x: x + dx / (8.0 * wt),
            y: y + dy / (8.0 * wt),
            w: mass * self.support * wt * (1.0 / 255.0),
        }
    }
}

pub(crate) struct MotionPrior {
    pub(crate) cells: [Prediction; MAX],
    inv: f32,
}

impl Default for MotionPrior {
    fn default() -> Self {
        Self {
            cells: [Prediction::default(); MAX],
            inv: 0.0,
        }
    }
}

impl MotionPrior {
    pub(crate) fn predict(&mut self, g: &Geometry, flow: &FlowMap, p: Pose, cut: i32, angle: f32) {
        if flow.support == 0.0 {
            return;
        }
        let c = &g.cuts[cut.max(0) as usize];
        let r = if cut < 0 { p } else { spin(p, c.axis, angle) };
        let a = ReadPose::new(g, p, 0.35);
        let b = ReadPose::new(g, r, 0.35);
        self.inv = 1.0 / (sq(p.s * 3.0 / g.n as f32 * 0.20) + 5.0);
        for (i, s) in g.slots.iter().take(g.count).enumerate() {
            let turn = cut >= 0 && c.mask & (1 << s.layer[c.axis as usize]) != 0;
            let (rp, cam) = if turn { (&b, &r) } else { (&a, &p) };
            let w = rp.weight[i / (g.n * g.n)];
            if w == 0.0 {
                continue;
            }
            let factor = cam.s / (1.0 - cam.f * dot(cam.t, s.pos));
            self.cells[i] = flow.project(
                cam.x + factor * dot(cam.r, s.pos),
                cam.y - factor * dot(cam.u, s.pos),
                w,
            );
        }
    }

    #[inline]
    pub(crate) fn evidence(&self, i: usize, x: f32, y: f32) -> f32 {
        let p = self.cells[i];
        if p.w == 0.0 {
            return 0.0;
        }
        p.w / (1.0 + self.inv * (sq(x - p.x) + sq(y - p.y)))
    }
}
