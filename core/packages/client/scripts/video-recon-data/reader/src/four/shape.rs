//! Reverse tracking scores the visible sticker mass outside a proposed cube.

use crate::projection::{sq, Frame, Pose};

const DIRECTIONS: usize = 8;
const RADIUS: usize = 80;
const BINS: usize = 2 * RADIUS + 2;

pub(super) struct Cover {
    pub(super) strength: f32,
    axes: [[f32; 2]; DIRECTIONS],
    span: [[f32; BINS]; DIRECTIONS],
    x: f32,
    y: f32,
    unit: f32,
}

impl Cover {
    pub(super) fn new(strength: f32) -> Self {
        Self {
            strength,
            axes: std::array::from_fn(|j| {
                let angle = (j as f64 * std::f64::consts::PI / DIRECTIONS as f64) as f32;
                [angle.cos(), angle.sin()]
            }),
            span: [[0.0; BINS]; DIRECTIONS],
            x: 0.0,
            y: 0.0,
            unit: 1.0,
        }
    }

    pub(super) fn fit(&mut self, frame: &Frame, side: f32) {
        self.x = frame.dx;
        self.y = frame.dy;
        self.unit = side / 64.0;
        let norm = 4.0 / sq(side / 4.0);
        self.span.fill([0.0; BINS]);
        // Each upper bound is a strict comparison with a fractional coordinate.
        let bounds = |center: f32, limit: usize| {
            let start = (center - 1.15 * side) as usize;
            let end = ((center + 1.15 * side).ceil() as usize).min(limit);
            (start..end).step_by(2)
        };
        let columns = bounds(self.x, frame.w);
        for j in bounds(self.y, frame.h) {
            for i in columns.clone() {
                let idx = j * frame.w + i;
                let color = frame.ink[idx] & 15;
                let weight = frame.ink[idx] >> 4;
                if !(1..=5).contains(&color) || weight < 7 || (color == 5 && frame.light[idx] < 65)
                {
                    continue;
                }
                let u = (i as f32 - self.x) / self.unit;
                let v = (j as f32 - self.y) / self.unit;
                if sq(u) + sq(v) > sq(68.0_f32) {
                    continue;
                }
                let mass = (weight - 5) as f32 * 0.1 * norm;
                for (bins, &[dx, dy]) in self.span.iter_mut().zip(&self.axes) {
                    let offset = (dx * u + dy * v).round() as i32;
                    bins[(RADIUS as i32 + offset) as usize] += mass;
                }
            }
        }
        // Integrate once per frame to query either tail in constant time per axis.
        for bins in &mut self.span {
            for i in 1..BINS {
                bins[i] += bins[i - 1];
            }
        }
    }

    #[inline]
    pub(super) fn penalty(&self, p: Pose) -> f32 {
        if self.strength <= 0.0 {
            return 0.0;
        }
        let ox = (p.x - self.x) / self.unit;
        let oy = (p.y - self.y) / self.unit;
        let r = 1.475 * p.s / self.unit;
        let mut error = 0.0;
        for (bins, &[u, v]) in self.span.iter().zip(&self.axes) {
            let radius = r
                * ((u * p.r[0] - v * p.u[0]).abs()
                    + (u * p.r[1] - v * p.u[1]).abs()
                    + (u * p.r[2] - v * p.u[2]).abs());
            let center = RADIUS as f32 + u * ox + v * oy;
            let read = |t: f32| {
                let k = (t as usize).min(2 * RADIUS);
                bins[k] + (t - k as f32).clamp(0.0, 1.0) * (bins[k + 1] - bins[k])
            };
            let outside = read(center - radius) + bins[BINS - 1] - read(center + radius);
            error += 3.0_f32.min(outside);
        }
        self.strength * error
    }
}
