//! Suppress a stationary texture only when a broad patch agrees in camera
//! coordinates. A cropped timer may be larger than the visible puzzle.
use super::*;
use std::fs::File;
use std::io::Read;

struct Extent {
    x: f32,
    y: f32,
    s: f32,
}

#[derive(Default)]
pub(crate) struct Backdrop {
    w: usize,
    bounds: Vec<Extent>,
    field: Vec<u8>,
}

impl Backdrop {
    pub(crate) fn active(&self) -> bool {
        !self.bounds.is_empty()
    }

    pub(crate) fn load(&mut self, folder: &str, frames: i32) -> R<()> {
        const SHORT: &str = "Truncated stationary texture";
        let mut file = File::open(format!("{folder}/backdrop.bin")).map_err(|_| SHORT)?;
        let mut head = [0u8; 16];
        file.read_exact(&mut head).map_err(|_| SHORT)?;
        let [marker, n, w, h] =
            [0, 4, 8, 12].map(|i| i32::from_le_bytes(head[i..i + 4].try_into().unwrap()));
        if marker != 18011
            || n != frames
            || !(2..=24000).contains(&n)
            || !(1..=484).contains(&w)
            || !(1..=484).contains(&h)
        {
            return Err("Invalid stationary texture".into());
        }
        let mut bytes = vec![0u8; n as usize * 12];
        let mut field = vec![0u8; (w * h * 4) as usize];
        file.read_exact(&mut bytes).map_err(|_| SHORT)?;
        file.read_exact(&mut field).map_err(|_| SHORT)?;
        let mut bounds = Vec::with_capacity(n as usize);
        for b in bytes.chunks_exact(12) {
            let [x, y, s] = [0, 4, 8].map(|i| f32::from_le_bytes(b[i..i + 4].try_into().unwrap()));
            if !(x >= 0.0 && y >= 0.0 && s > 0.0 && x + s < w as f32 && y + s < h as f32) {
                return Err("Invalid background bounds".into());
            }
            bounds.push(Extent { x, y, s });
        }
        *self = Self {
            w: w as usize,
            bounds,
            field,
        };
        Ok(())
    }

    pub(crate) fn patch(&self, pixels: &[u8], index: i32) -> R<Vec<i32>> {
        if !self.active() {
            return Ok(Vec::new());
        }
        let b = self
            .bounds
            .get(index as usize)
            .ok_or("Invalid background bounds")?;
        let mut cells = vec![0i32; W * W];
        let mut acc = vec![0i32; (W + 1) * (W + 1)];
        for y in 0..W {
            let mut last = 0;
            let j = (b.y + (y as f32 + 0.5) * b.s / W as f32) as usize;
            for x in 0..W {
                let i = (b.x + (x as f32 + 0.5) * b.s / W as f32) as usize;
                let sample = &self.field[(j * self.w + i) * 4..];
                if sample[3] != 0 {
                    let p = &pixels[(2 * y * SIDE + 2 * x) * 3..];
                    let mut d = 0;
                    for k in 0..3 {
                        // The original backdrop model uses the lower-right
                        // pixel's first channel for all three comparisons.
                        let channel = (p[k] as i32
                            + p[k + 3] as i32
                            + p[SIDE * 3 + k] as i32
                            + p[SIDE * 3 + 3] as i32
                            + 2)
                            / 4;
                        d = d.max((channel - sample[k] as i32).abs());
                    }
                    let v = sample[3] as i32 * (36 - d).clamp(0, 18) / 18;
                    cells[y * W + x] = v;
                    last += v;
                }
                acc[(y + 1) * (W + 1) + x + 1] = last + acc[y * (W + 1) + x + 1];
            }
        }
        let range = ((W as f32 * 0.06).round() as usize).max(5);
        for y in 0..W {
            let lo = y.saturating_sub(range);
            let hi = W.min(y + range + 1);
            for x in 0..W {
                let v = &mut cells[y * W + x];
                if *v == 0 {
                    continue;
                }
                let l = x.saturating_sub(range);
                let r = W.min(x + range + 1);
                let avg = (acc[hi * (W + 1) + r] - acc[hi * (W + 1) + l] - acc[lo * (W + 1) + r]
                    + acc[lo * (W + 1) + l])
                    / ((hi - lo) * (r - l)) as i32;
                *v = *v * ((avg - 82) * 3).clamp(0, 255) / 255;
            }
        }
        Ok(cells)
    }
}
