//! Input and photometric preparation for the sparse 4x4 reader.
use super::{number, read_state, sq, Pose, State};
use std::fs::File;
use std::io::{BufRead, BufReader, Read};
use std::path::Path;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Profile {
    Finish,
    Fluid,
    #[default]
    Standard,
    Cadence,
    FinalLayers,
    Motion,
    Restart,
}

impl Profile {
    pub fn fluid(self) -> bool {
        self == Self::Fluid
    }

    pub fn finish(self) -> bool {
        self == Self::Finish
    }

    pub fn motion(self) -> bool {
        self == Self::Motion
    }

    pub fn cadence(self) -> bool {
        matches!(self, Self::Cadence | Self::FinalLayers | Self::Restart)
    }
}

#[derive(Clone, Copy, Debug)]
pub struct Anchor {
    pub pose: Pose,
    pub state: State,
    pub i: i32,
}

impl Default for Anchor {
    fn default() -> Self {
        Self {
            pose: Pose::default(),
            state: [0; 96],
            i: -1,
        }
    }
}

impl Anchor {
    pub fn read(path: impl AsRef<Path>) -> Result<Self, String> {
        let data = std::fs::read_to_string(path).map_err(|e| e.to_string())?;
        let mut tokens = data.split_whitespace();
        let i = number(&mut tokens, "Missing or invalid anchor")?;
        let pose = Pose::read(&mut tokens)?;
        let state = read_state(tokens.next().ok_or("Missing or invalid anchor")?)?;
        Ok(Self { i, pose, state })
    }
}

#[derive(Clone, Debug, Default)]
pub struct Frame {
    pub time: f32,
    pub sx: f32,
    pub sy: f32,
    pub sz: f32,
    pub dx: f32,
    pub dy: f32,
    pub dz: f32,
    pub w: usize,
    pub h: usize,
    pub views: Vec<Pose>,
    pub ink: Vec<u8>,
    pub light: Vec<u8>,
}

#[derive(Clone, Debug, Default)]
pub struct Movie {
    pub side: f32,
    pub frames: Vec<Frame>,
}

const MISSING: &str = "Missing or incomplete frame data";

fn scalar(input: &mut impl Read) -> Result<f32, String> {
    let mut bytes = [0; 4];
    input.read_exact(&mut bytes).map_err(|_| MISSING)?;
    let v = f32::from_le_bytes(bytes);
    if !v.is_finite() || v.abs() >= 1e8 {
        return Err("Invalid frame value".into());
    }
    Ok(v)
}

impl Movie {
    /// Read the little-endian float32 stream produced by encodeViews. Each
    /// frame ends with a byte per pixel for colour and one for luminance.
    pub fn read(path: impl AsRef<Path>) -> Result<Self, String> {
        let mut input = BufReader::new(File::open(path).map_err(|_| MISSING)?);
        let count = scalar(&mut input)? as i32;
        let w = scalar(&mut input)? as usize;
        let h = scalar(&mut input)? as usize;
        let side = scalar(&mut input)?;
        if !(38..=2400).contains(&count)
            || !(16..=384).contains(&w)
            || !(16..=384).contains(&h)
            || side <= 15.0
            || side > 768.0
        {
            return Err("Invalid clip geometry".into());
        }
        let mut frames = Vec::with_capacity(count as usize);
        for _ in 0..count {
            let time = scalar(&mut input)?;
            let sx = scalar(&mut input)?;
            let sy = scalar(&mut input)?;
            let sz = scalar(&mut input)?;
            let dx = scalar(&mut input)?;
            let dy = scalar(&mut input)?;
            let dz = scalar(&mut input)?;
            let n = scalar(&mut input)? as i32;
            if !(0..200).contains(&n) {
                return Err("Too many poses".into());
            }
            let mut views = Vec::with_capacity(n as usize);
            for _ in 0..n {
                let mut values = [0.0; 13];
                for value in &mut values {
                    *value = scalar(&mut input)?;
                }
                views.push(Pose::from_array(values));
            }
            let mut ink = vec![0; w * h];
            let mut light = vec![0; w * h];
            input.read_exact(&mut ink).map_err(|_| MISSING)?;
            input.read_exact(&mut light).map_err(|_| MISSING)?;
            frames.push(Frame {
                time,
                sx,
                sy,
                sz,
                dx,
                dy,
                dz,
                w,
                h,
                views,
                ink,
                light,
            });
        }
        if !input.fill_buf().map_err(|_| MISSING)?.is_empty() {
            return Err("Unexpected trailing frame data".into());
        }
        Ok(Self { frames, side })
    }
}

/// Warm lighting can push a bright, low-confidence white into the yellow bin.
pub fn warm_highlights(f: &mut Frame) {
    for (ink, &light) in f.ink.iter_mut().zip(&f.light) {
        let color = *ink & 15;
        let weight = *ink >> 4;
        if color == 3 && weight < 12 && light >= 224 {
            *ink = 12 << 4;
        } else if color == 0 && light >= 212 {
            *ink = weight.max(11) << 4;
        }
    }
}

/// Downweight large connected patches, low-light votes and, for the motion
/// profile, components that extend beyond the edge of the crop.
pub fn suppress_background(f: &mut Frame, side: f32, profile: Profile) {
    let (w, size) = (f.w, f.ink.len());
    let mut queue = Vec::with_capacity(size);
    let mut done = vec![false; size];
    let border = f.dx.min(f.dy).min(w as f32 - f.dx).min(f.h as f32 - f.dy);
    for j in 0..size {
        let color = f.ink[j] & 15;
        if done[j] || color >= 6 {
            continue;
        }
        queue.clear();
        queue.push(j);
        done[j] = true;
        let mut off = false;
        let mut head = 0;
        while head < queue.len() {
            let k = queue[head];
            head += 1;
            off |= k < w || k >= size - w || k % w == 0 || k % w == w - 1;
            // The reader uses linear neighbour offsets, including at row edges.
            for z in [k.wrapping_sub(w), k + w, k + 1, k.wrapping_sub(1)] {
                if z < size && !done[z] && (f.ink[z] & 15) == color {
                    done[z] = true;
                    queue.push(z);
                }
            }
        }
        let weight = (2.5 - queue.len() as f32 / sq(side)).clamp(0.0, 1.0);
        for &y in &queue {
            let light = f.light[y] as f32;
            let mut t = weight;
            if profile.fluid() {
                if color == 5 && light < 54.0 {
                    t *= ((light - 16.0) / 38.0).clamp(0.04, 1.0);
                }
            } else if color == 5 && light < 69.0 {
                t *= ((light - 22.0) / 46.0).clamp(0.03, 1.0);
            }
            if (color == 0 && light < 165.0) || (color == 3 && light < 85.0) {
                t *= 0.45;
            }
            if profile.motion() {
                let d = (sq((y % w) as f32 - f.dx) + sq((y / w) as f32 - f.dy)) / sq(side);
                t *= (1.54 - d * 1.45).clamp(0.10, 1.0);
                if off {
                    t *= if border < side * 0.75 { 0.30 } else { 0.025 };
                }
                if color == 1 && light < 65.0 {
                    t *= ((light - 20.0) / 45.0).clamp(0.08, 1.0);
                }
            }
            f.ink[y] = if t < 0.06 {
                15
            } else {
                color + (((t * (f.ink[y] >> 4) as f32 + 0.5) as u8) << 4)
            };
        }
    }
}
