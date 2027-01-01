//! Camera convention shared by both readers. The sparse reader's 4x4
//! permutations, frames and colour measurements are kept per job.
use std::fmt;
use std::ops::Mul;
use std::str::FromStr;

mod frame;
mod geometry;
mod sample;
pub use frame::{suppress_background, warm_highlights, Anchor, Frame, Movie, Profile};
pub use geometry::{hstate, read_state, state_text, Geometry, Move, Op, Rot, State};
pub use sample::{Field, Ink, Measure, Pattern, Read};

pub type V = [f32; 3];

#[inline]
pub fn sq<T: Copy + Mul<Output = T>>(v: T) -> T {
    v * v
}

#[inline]
pub fn dot(a: V, b: V) -> f32 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct PoseMath {
    pub fused: bool,
}

impl PoseMath {
    #[inline]
    pub fn add(self, a: f32, b: f32, c: f32) -> f32 {
        if !self.fused {
            a * b + c
        } else if cfg!(target_arch = "wasm32") {
            // Keep the f32 product exact through the add on scalar Wasm.
            (f64::from(a) * f64::from(b) + f64::from(c)) as f32
        } else {
            a.mul_add(b, c)
        }
    }

    #[inline]
    pub fn blend(self, a: V, b: V, c: f32, d: f32, second: bool) -> V {
        std::array::from_fn(|i| {
            // Match the ARM vector pair's order of rounding on the second axis.
            if self.fused && second && i < 2 {
                self.add(d, b[i], c * a[i])
            } else {
                self.add(c, a[i], d * b[i])
            }
        })
    }

    #[inline]
    pub fn predicted_axis(self, a: V, b: V) -> f32 {
        if self.fused {
            // ARM rounds the third product before the final sum. An explicit
            // multiply-add with zero prevents a second contraction into it.
            let last = if cfg!(target_arch = "wasm32") {
                a[2] * b[2]
            } else {
                a[2].mul_add(b[2], 0.0)
            };
            self.add(a[0], b[0], a[1] * b[1]) + last
        } else {
            dot(a, b)
        }
    }
}

#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Pose {
    pub x: f32,
    pub y: f32,
    pub s: f32,
    pub f: f32,
    pub r: V,
    pub u: V,
    pub t: V,
}

impl Pose {
    #[inline]
    pub fn step(mut self, param: usize, increment: f32, math: PoseMath) -> Self {
        match param {
            0 => self.x = math.add(increment, self.s, self.x),
            1 => self.y = math.add(increment, self.s, self.y),
            2 => self.s *= 1.0 + increment,
            _ => {
                let (first, second) = match param {
                    3 => (&mut self.u, &mut self.t),
                    4 => (&mut self.t, &mut self.r),
                    5 => (&mut self.r, &mut self.u),
                    _ => unreachable!("Invalid camera axis"),
                };
                let c = increment.cos();
                let d = increment.sin();
                let start = *first;
                *first = math.blend(start, *second, c, d, false);
                *second = math.blend(*second, start, c, -d, true);
            }
        }
        self
    }

    #[inline]
    fn angle_by(&self, q: &Self, dot: impl Fn(V, V) -> f32) -> f32 {
        (3.0 - dot(self.r, q.r) - dot(self.u, q.u) - dot(self.t, q.t)).max(0.0)
    }

    #[inline]
    pub fn angle(&self, q: &Self) -> f32 {
        self.angle_by(q, dot)
    }

    /// The ARM camera fitting penalty contracts both additions in each
    /// dot product. Keep that rounding local to the fit, separate from prediction.
    #[inline]
    pub fn fit_angle(&self, q: &Self) -> f32 {
        if cfg!(target_arch = "aarch64") {
            self.angle_by(q, |a, b| {
                a[2].mul_add(b[2], a[0].mul_add(b[0], a[1] * b[1]))
            })
        } else {
            self.angle(q)
        }
    }

    #[inline]
    pub fn travel(&self, q: &Self) -> f32 {
        (sq(q.x - self.x) + sq(q.y - self.y)) / sq(self.s)
    }

    #[inline]
    pub fn change(&self, q: &Self) -> f32 {
        (sq(q.s - self.s) / (q.s * self.s)).max(0.0)
    }

    #[inline]
    pub fn distance(&self, q: &Self) -> f32 {
        self.angle(q) + self.travel(q) + self.change(q) * 3.0
    }

    pub fn from_array(data: [f32; 13]) -> Self {
        let [x, y, s, f, rx, ry, rz, ux, uy, uz, tx, ty, tz] = data;
        Self {
            x,
            y,
            s,
            f,
            r: [rx, ry, rz],
            u: [ux, uy, uz],
            t: [tx, ty, tz],
        }
    }

    pub fn to_array(self) -> [f32; 13] {
        let [rx, ry, rz] = self.r;
        let [ux, uy, uz] = self.u;
        let [tx, ty, tz] = self.t;
        [
            self.x, self.y, self.s, self.f, rx, ry, rz, ux, uy, uz, tx, ty, tz,
        ]
    }

    pub fn read<'a>(tokens: &mut impl Iterator<Item = &'a str>) -> Result<Self, String> {
        let mut data = [0.0; 13];
        for x in &mut data {
            *x = number(tokens, "Invalid pose")?;
        }
        if !data.iter().all(|x: &f32| x.is_finite()) {
            return Err("Invalid pose".into());
        }
        Ok(Self::from_array(data))
    }
}

/// The text reader reuses the stream's rounded poses as search inputs.
/// Match defaultfloat's significant digits and its switch to scientific
/// notation, which depends on the exponent *after* rounding.
pub fn fmt_precision(value: f32, digits: usize) -> String {
    if value == 0.0 || !value.is_finite() {
        return value.to_string().to_ascii_lowercase();
    }
    let digits = digits.max(1);
    let scientific = format!("{:.*e}", digits - 1, value);
    let (mantissa, exponent) = scientific.split_once('e').unwrap();
    let exponent = exponent.parse::<i32>().unwrap();
    if exponent < -4 || exponent >= digits as i32 {
        let mantissa = mantissa.trim_end_matches('0').trim_end_matches('.');
        return format!("{mantissa}e{exponent:+03}");
    }
    let places = (digits as i32 - 1 - exponent) as usize;
    let mut text = format!("{value:.places$}");
    if places > 0 {
        text.truncate(text.trim_end_matches('0').trim_end_matches('.').len());
    }
    text
}

pub fn fmt_float(value: f32) -> String {
    fmt_precision(value, 6)
}

impl fmt::Display for Pose {
    fn fmt(&self, out: &mut fmt::Formatter<'_>) -> fmt::Result {
        let digits = out.precision().unwrap_or(6);
        for (i, value) in self.to_array().into_iter().enumerate() {
            if i > 0 {
                out.write_str(" ")?;
            }
            out.write_str(&fmt_precision(value, digits))?;
        }
        Ok(())
    }
}

impl FromStr for Pose {
    type Err = String;

    fn from_str(text: &str) -> Result<Self, Self::Err> {
        let mut tokens = text.split_whitespace();
        let pose = Self::read(&mut tokens)?;
        if tokens.next().is_some() {
            return Err("Invalid pose".into());
        }
        Ok(pose)
    }
}

pub(crate) fn number<'a, T: FromStr>(
    tokens: &mut impl Iterator<Item = &'a str>,
    error: &str,
) -> Result<T, String> {
    tokens
        .next()
        .and_then(|s| s.parse().ok())
        .ok_or_else(|| error.into())
}

pub fn optimize(p: &mut Pose, mut value: impl FnMut(Pose) -> f32, sizes: &[f32]) -> f32 {
    let mut best = value(*p);
    for &size in sizes {
        for k in 0..6 {
            let base = *p;
            let step = size
                * match k {
                    0 | 1 => 1.0,
                    2 => 0.60,
                    _ => 0.83,
                };
            for d in [step, -step] {
                let q = base.step(k, d, PoseMath::default());
                let score = value(q);
                if score > best {
                    *p = q;
                    best = score;
                }
            }
        }
    }
    best
}
