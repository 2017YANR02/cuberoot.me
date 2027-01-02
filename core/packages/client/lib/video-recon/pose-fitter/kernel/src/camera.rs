//! Synchronous worker ABI. Each worker owns one instance. JS copies its
//! inputs after reserve and copies the result before the next invocation.
use std::cell::RefCell;
thread_local! {
    static INPUT: RefCell<Vec<u64>> = const { RefCell::new(Vec::new()) };
    static OUTPUT: RefCell<Vec<u64>> = const { RefCell::new(Vec::new()) };
}
#[no_mangle]
pub extern "C" fn reserve(bytes: usize) -> *mut u64 {
    INPUT.with_borrow_mut(|v| {
        assert!(bytes <= 128 << 20);
        v.resize(bytes.div_ceil(8), 0);
        v.as_mut_ptr()
    })
}
// Only primitive numeric types (alignment <= 8, all bit patterns valid).
fn view<T>(v: &mut [u64], n: usize) -> &mut [T] {
    assert!(n <= std::mem::size_of_val(v) / std::mem::size_of::<T>());
    unsafe { std::slice::from_raw_parts_mut(v.as_mut_ptr().cast(), n) }
}
pub(super) fn run<I, O>(n: usize, m: usize, f: impl FnOnce(&[I], &mut [O])) -> *const u64 {
    INPUT.with_borrow_mut(|a| {
        OUTPUT.with_borrow_mut(|b| {
            assert!(m <= (128 << 20) / std::mem::size_of::<O>());
            b.resize((m * std::mem::size_of::<O>()).div_ceil(8), 0);
            f(view(a, n), view(b, m));
            b.as_ptr()
        })
    })
}
#[no_mangle]
pub extern "C" fn replay(n: usize, count: usize) -> *const u64 {
    assert!((1..=65536).contains(&n) && count <= 65536);
    run(n * (count + 1), n, |data: &[u16], out: &mut [u8]| {
        let mut current: Vec<u8> = data[..n].iter().map(|&v| v as u8).collect();
        let mut seen = vec![0; n];
        for (i, to) in data[n..].chunks_exact(n).enumerate() {
            for &dst in to {
                assert_ne!(seen[dst as usize], i + 1);
                seen[dst as usize] = i + 1;
            }
            super::scatter(&current, to, out);
            current.copy_from_slice(out);
        }
        out.copy_from_slice(&current);
    })
}

#[no_mangle]
pub extern "C" fn mask(w: usize, h: usize, unit: f64) -> *const u64 {
    let stride = w + 1;
    run(w * h * 3, w * h, |pixels: &[u8], out: &mut [f32]| {
        let mut integral = vec![[0i32; 6]; stride * (h + 1)];
        for (i, p) in pixels.chunks_exact(3).enumerate() {
            let (b, g, r) = (p[0] as f64, p[1] as f64, p[2] as f64);
            let colors = [
                r > 160. && b > 137. && g > 155. && (r - g).abs() < 24. && (b - r).abs() < 42.,
                r > 110. && r > 1.65 * g && r > 1.65 * b && g < 0.46 * r,
                g > 73. && g - r > 26. && g - b > 24.,
                r > 105. && g > 0.78 * r && r > 0.68 * g && b < 0.66 * g.min(r),
                r > 138. && g > 0.33 * r && g < 0.79 * r && b < 0.26 * r,
                b > 85. && r < 0.70 * b && g < 0.71 * b && b - r > 40.,
            ];
            let k = i + i / w + stride + 1;
            for (j, &hit) in colors.iter().enumerate() {
                integral[k][j] = integral[k - 1][j] + integral[k - stride][j]
                    - integral[k - stride - 1][j]
                    + hit as i32;
            }
        }
        out.fill(0.);
        for scale in [0.94, 0.68] {
            let k = (scale * unit / 4.).round_ties_even().max(1.) as usize;
            for (i, v) in out.iter_mut().enumerate() {
                let (x, y) = (i % w, i / w);
                let (l, r) = (x.saturating_sub(k / 2), (x + k - k / 2).min(w));
                let (t, b) = (
                    y.saturating_sub(k / 2) * stride,
                    (y + k - k / 2).min(h) * stride,
                );
                let (mut mix, mut sum) = (0f32, 0f32);
                for (j, weight) in [0.20, 0.83, 1., 1., 0.84, 0.18].iter().enumerate() {
                    let hits = integral[b + r][j] - integral[t + r][j] - integral[b + l][j]
                        + integral[t + l][j];
                    let a = hits as f32 / (k * k) as f32;
                    mix += a.min(0.19) * weight;
                    sum += a * weight;
                }
                *v += 0.5 * (mix + 0.12 * sum);
            }
        }
    })
}

// Each candidate has centre, scale and score. Select a continuous track
// through all frames. Stable tie-breaking keeps the earliest candidate.
#[no_mangle]
pub extern "C" fn trajectory(n: usize, length: usize, unit: f64) -> *const u64 {
    run(length, n, |a: &[f64], out: &mut [u32]| {
        let mut links = Vec::with_capacity(n);
        let mut previous = Vec::<(f64, &[f64])>::new();
        let mut start = 0;
        for _ in 0..n {
            let count = a[start] as usize;
            assert!(count > 0 && count <= 256);
            start += 1;
            let end = start + count * 4;
            let mut next = Vec::with_capacity(count);
            let mut preds = Vec::with_capacity(count);
            for q in a[start..end].chunks_exact(4) {
                let mut best = if previous.is_empty() {
                    0.
                } else {
                    f64::NEG_INFINITY
                };
                let mut pred = 0;
                for (i, (dp, p)) in previous.iter().enumerate() {
                    let d = (p[0] - q[0]).hypot(p[1] - q[1]) / unit;
                    let s = (p[2] / q[2]).ln().abs();
                    let score = dp - ((1.2 * d + 6.8 * d * d).min(150.) + 0.42 * s + 1.4 * s * s);
                    if score > best {
                        pred = i;
                        best = score;
                    }
                }
                next.push((q[3] + best, q));
                preds.push(pred);
            }
            previous = next;
            links.push(preds);
            start = end;
        }
        let mut k = 0;
        for i in 1..previous.len() {
            if previous[i].0 > previous[k].0 {
                k = i;
            }
        }
        for i in (0..n).rev() {
            out[i] = k as u32;
            k = links[i][k];
        }
    })
}
#[no_mangle]
pub extern "C" fn interpolate(n: usize, stride: usize) -> *const u64 {
    let m = n.div_ceil(stride);
    run(n + m * 3, n * 3, |a: &[f64], out: &mut [i32]| {
        let (times, loc) = a.split_at(n);
        for (i, row) in out.chunks_exact_mut(3).enumerate() {
            let j = i / stride;
            for (k, v) in row.iter_mut().enumerate() {
                let index = j * 3 + k;
                let start = loc[index];
                let value = if j + 1 < m && i != j * stride {
                    let delta = times[(j + 1) * stride] - times[j * stride];
                    ((loc[index + 3] - start) / delta).mul_add(times[i] - times[j * stride], start)
                } else {
                    start
                };
                *v = value.round_ties_even() as i32;
            }
        }
    })
}
fn ramp(v: f64, lo: f64, hi: f64) -> f64 {
    ((v - lo) / (hi - lo)).clamp(0., 1.)
}

// HSV samples followed by a 5-bit per channel colour table in the same space.
#[no_mangle]
pub extern "C" fn calibrate(n: usize) -> *const u64 {
    run((n + 32768) * 3, 32768, |a: &[u8], out: &mut [u16]| {
        let prior = [0., 15., 30., 60., 110.];
        let mut centers = prior;
        let mut hist = [0usize; 180];
        for p in a[..n * 3].chunks_exact(3) {
            if p[1] >= 165 && p[2] >= 100 {
                hist[p[0] as usize] += 1;
            }
        }
        for _ in 0..7 {
            let mut buckets: [Vec<(f64, usize)>; 5] = Default::default();
            for x in -39..=140i32 {
                let count = hist[x.rem_euclid(180) as usize];
                if count == 0 {
                    continue;
                }
                let h = x as f64;
                let j = (0..5)
                    .min_by(|&j, &k| (h - centers[j]).abs().total_cmp(&(h - centers[k]).abs()))
                    .unwrap();
                if (h - prior[j]).abs() < if j >= 3 { 18. } else { 10. } {
                    buckets[j].push((h, count));
                }
            }
            for (j, items) in buckets.iter().enumerate() {
                let len: usize = items.iter().map(|x| x.1).sum();
                if len > 20 {
                    let value = |mut rank: usize| {
                        for &(h, count) in items {
                            if rank < count {
                                return h;
                            }
                            rank -= count;
                        }
                        unreachable!()
                    };
                    centers[j] =
                        0.2 * prior[j] + 0.8 * ((value(len / 2) + value((len - 1) / 2)) * 0.5);
                }
            }
        }
        for (word, p) in a[n * 3..].chunks_exact(3).enumerate() {
            let (h, s, v) = (p[0] as f64, p[1] as f64, p[2] as f64);
            let (mut d, mut second, mut index) = (181., 181., 0);
            for (i, c) in centers.iter().enumerate() {
                let diff = (h - c).abs();
                let distance = diff.min(180. - diff);
                if distance < d {
                    second = d;
                    d = distance;
                    index = i;
                } else if distance < second {
                    second = distance;
                }
            }
            let hue = ramp(second - d, 0., 5.)
                * (1.
                    - ramp(
                        d,
                        [6., 7., 6., 12., 13.][index],
                        [14., 11., 13., 25., 27.][index],
                    ));
            let sat = ramp(
                s,
                [105., 116., 62., 56., 68.][index],
                [171., 181., 107., 108., 120.][index],
            );
            let raw = hue * sat * ramp(v, 50., 125.);
            let mut neutral = ramp(v, 150., 240.) * (1. - ramp(s, 26., 64.));
            if v < 235. && (word & 31) * 8 > (word >> 10) * 8 + 10 {
                neutral *= 0.35;
            }
            neutral *= 0.78;
            let code = if neutral > raw {
                0
            } else {
                [1, 4, 3, 2, 5][index]
            };
            let weight = (255. * neutral.max(raw)).round_ties_even() as u16;
            out[word] = if weight >= 16 {
                (weight << 8) | code
            } else {
                15
            };
        }
    })
}

// Minimum eigenvalue of the 5x5 gradient covariance, restricted to the
// moving centre. Only the 60 separated local maxima go to sparse LK.
#[no_mangle]
pub extern "C" fn corners(w: usize, h: usize, cx: i32, cy: i32, r: i32) -> *const u64 {
    run(w * h, 121, |a: &[u8], out: &mut [f32]| {
        let mut scores = vec![0f32; w * h];
        let pixel = |x: i32, y: i32| {
            let reflect = |p: i32, n: usize| {
                let v = p.unsigned_abs() as usize;
                if v >= n {
                    2 * n - 2 - v
                } else {
                    v
                }
            };
            a[reflect(y, h) * w + reflect(x, w)] as i64
        };
        let mut max = 0f32;
        for y in (cy - r - 1).max(1)..=(cy + r + 1).min(h as i32 - 2) {
            for x in (cx - r - 1).max(1)..=(cx + r + 1).min(w as i32 - 2) {
                let (mut xx, mut xy, mut yy) = (0i64, 0i64, 0i64);
                for j in y - 2..=y + 2 {
                    for i in x - 2..=x + 2 {
                        let u = pixel(i + 1, j + 1) - pixel(i - 1, j - 1);
                        let v = pixel(i + 1, j - 1) - pixel(i - 1, j + 1);
                        let dx = u + v + 2 * (pixel(i + 1, j) - pixel(i - 1, j));
                        let dy = u - v + 2 * (pixel(i, j + 1) - pixel(i, j - 1));
                        xx += dx * dx;
                        xy += dx * dy;
                        yy += dy * dy;
                    }
                }
                let val = (xx + yy) as f32 - ((xx - yy) as f32).hypot((2 * xy) as f32);
                scores[y as usize * w + x as usize] = val;
                if (x - cx).pow(2) + (y - cy).pow(2) <= r * r {
                    max = max.max(val);
                }
            }
        }
        let mut peaks = Vec::new();
        for (k, &s) in scores.iter().enumerate() {
            if s <= max * 0.002 {
                continue;
            }
            let (x, y) = ((k % w) as i32, (k / w) as i32);
            if (x - cx).pow(2) + (y - cy).pow(2) > r * r {
                continue;
            }
            if [k - w, k, k + w]
                .iter()
                .all(|&j| scores[j - 1..=j + 1].iter().all(|&t| s >= t))
            {
                peaks.push(k);
            }
        }
        peaks.sort_unstable_by(|&a, &b| scores[b].total_cmp(&scores[a]).then(b.cmp(&a)));
        let mut used = 0;
        for k in peaks {
            let (x, y) = ((k % w) as f32, (k / w) as f32);
            if (0..used).any(|j| (out[2 * j + 1] - x).powi(2) + (out[2 * j + 2] - y).powi(2) < 9.) {
                continue;
            }
            out[used * 2 + 1] = x;
            out[used * 2 + 2] = y;
            used += 1;
            if used == 60 {
                break;
            }
        }
        out[0] = used as f32;
    })
}
