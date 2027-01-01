//! WebCodecs 4:2:0 to the four-layer reader's OpenCV camera pixels.
//! The native detector uses a full BGR frame. The moving view crops that
//! frame first, then performs a separate 256 x 256 linear resize.
#![no_std]

#[panic_handler]
fn stop(_: &core::panic::PanicInfo<'_>) -> ! {
    core::arch::wasm32::unreachable()
}

struct Frame<'a> {
    data: &'a [u8],
    width: usize,
    area: usize,
    nv12: bool,
    coeff: [i32; 4],
}

impl Frame<'_> {
    #[inline(always)]
    fn chroma(&self, i: usize) -> [i32; 3] {
        let base = self.area;
        let (u, v) = if self.nv12 {
            (base + 2 * i, base + 2 * i + 1)
        } else {
            (base + i, base + self.area / 4 + i)
        };
        let u = self.data[u] as i32 - 128;
        let v = self.data[v] as i32 - 128;
        let [rv, bu, gu, gv] = self.coeff;
        // The ARM conversion truncates each term to half-intensity units
        // before adding them. A single final matrix rounding differs here.
        [
            (v * rv) >> 12,
            ((u * gu) >> 12) + ((v * gv) >> 12),
            (u * bu) >> 12,
        ]
    }

    #[inline(always)]
    fn colour(&self, i: usize, chroma: [i32; 3]) -> [u8; 4] {
        let y = (((self.data[i] as i32 - 16) * 9539) >> 12) + 1;
        let rgb = chroma.map(|c| ((y + c) >> 1).clamp(0, 255) as u8);
        [rgb[0], rgb[1], rgb[2], 255]
    }

    #[inline(always)]
    fn pixel(&self, x: usize, y: usize) -> [u8; 4] {
        self.colour(
            y * self.width + x,
            self.chroma((y / 2) * (self.width / 2) + x / 2),
        )
    }

    // Sixteen columns share eight chroma samples between two rows.
    // Keep each product in 32 bits until after the Q13 shift.
    fn whole_blocks(&self, out: &mut [u8]) {
        use core::arch::wasm32::*;
        #[inline(always)]
        fn scaled(a: v128, c: i32) -> v128 {
            let k = i16x8_splat(c as i16);
            i16x8_narrow_i32x4(
                i32x4_shr(i32x4_extmul_low_i16x8(a, k), 12),
                i32x4_shr(i32x4_extmul_high_i16x8(a, k), 12),
            )
        }
        #[inline(always)]
        fn channel(lo: v128, hi: v128, tint: v128) -> v128 {
            let a = i16x8_shuffle::<0, 0, 1, 1, 2, 2, 3, 3>(tint, tint);
            let b = i16x8_shuffle::<4, 4, 5, 5, 6, 6, 7, 7>(tint, tint);
            u8x16_narrow_i16x8(
                i16x8_shr(i16x8_add(lo, a), 1),
                i16x8_shr(i16x8_add(hi, b), 1),
            )
        }
        let [rv, bu, gu, gv] = self.coeff;
        let w = self.width;
        let half = i16x8_splat(128);
        let luma = |y| i16x8_add(scaled(i16x8_sub(y, i16x8_splat(16)), 9539), i16x8_splat(1));
        let src = self.data.as_ptr();
        let dst = out.as_mut_ptr();
        // Safety: the caller checks an even frame height and a full multiple
        // of 16 columns, with one Y and one RGBA value at every position.
        unsafe {
            let uv = src.add(self.area);
            for row in (0..self.area).step_by(2 * w) {
                for x in (0..w).step_by(16) {
                    let i = row / 4 + x / 2;
                    let (a, b) = if self.nv12 {
                        let packed = v128_load(uv.add(2 * i).cast());
                        (v128_and(packed, u16x8_splat(255)), u16x8_shr(packed, 8))
                    } else {
                        (
                            u16x8_extend_low_u8x16(v128_load64_zero(uv.add(i).cast())),
                            u16x8_extend_low_u8x16(v128_load64_zero(
                                uv.add(self.area / 4 + i).cast(),
                            )),
                        )
                    };
                    let u = i16x8_sub(a, half);
                    let v = i16x8_sub(b, half);
                    let red = scaled(v, rv);
                    let green = i16x8_add(scaled(u, gu), scaled(v, gv));
                    let blue = scaled(u, bu);
                    for offset in [row + x, row + x + w] {
                        let y = v128_load(src.add(offset).cast());
                        let lo = luma(u16x8_extend_low_u8x16(y));
                        let hi = luma(u16x8_extend_high_u8x16(y));
                        let r = channel(lo, hi, red);
                        let g = channel(lo, hi, green);
                        let b = channel(lo, hi, blue);
                        let alpha = u8x16_splat(255);
                        let rg0 = i8x16_shuffle::<
                            0,
                            16,
                            1,
                            17,
                            2,
                            18,
                            3,
                            19,
                            4,
                            20,
                            5,
                            21,
                            6,
                            22,
                            7,
                            23,
                        >(r, g);
                        let ba0 = i8x16_shuffle::<
                            0,
                            16,
                            1,
                            17,
                            2,
                            18,
                            3,
                            19,
                            4,
                            20,
                            5,
                            21,
                            6,
                            22,
                            7,
                            23,
                        >(b, alpha);
                        let rg1 = i8x16_shuffle::<
                            8,
                            24,
                            9,
                            25,
                            10,
                            26,
                            11,
                            27,
                            12,
                            28,
                            13,
                            29,
                            14,
                            30,
                            15,
                            31,
                        >(r, g);
                        let ba1 = i8x16_shuffle::<
                            8,
                            24,
                            9,
                            25,
                            10,
                            26,
                            11,
                            27,
                            12,
                            28,
                            13,
                            29,
                            14,
                            30,
                            15,
                            31,
                        >(b, alpha);
                        let p = dst.add(4 * offset);
                        v128_store(
                            p.cast(),
                            i16x8_shuffle::<0, 8, 1, 9, 2, 10, 3, 11>(rg0, ba0),
                        );
                        v128_store(
                            p.add(16).cast(),
                            i16x8_shuffle::<4, 12, 5, 13, 6, 14, 7, 15>(rg0, ba0),
                        );
                        v128_store(
                            p.add(32).cast(),
                            i16x8_shuffle::<0, 8, 1, 9, 2, 10, 3, 11>(rg1, ba1),
                        );
                        v128_store(
                            p.add(48).cast(),
                            i16x8_shuffle::<4, 12, 5, 13, 6, 14, 7, 15>(rg1, ba1),
                        );
                    }
                }
            }
        }
    }

    fn whole(&self, out: &mut [u8]) {
        if self.width % 16 == 0 {
            return self.whole_blocks(out);
        }
        for (row, pair) in out.chunks_exact_mut(8 * self.width).enumerate() {
            let (top, bottom) = pair.split_at_mut(4 * self.width);
            for (x, (a, b)) in top
                .chunks_exact_mut(8)
                .zip(bottom.chunks_exact_mut(8))
                .enumerate()
            {
                let uv = self.chroma(row * (self.width / 2) + x);
                let i = 2 * (row * self.width + x);
                a[..4].copy_from_slice(&self.colour(i, uv));
                a[4..].copy_from_slice(&self.colour(i + 1, uv));
                b[..4].copy_from_slice(&self.colour(i + self.width, uv));
                b[4..].copy_from_slice(&self.colour(i + self.width + 1, uv));
            }
        }
    }

    fn crop(&self, out: &mut [u8], dx: usize, dy: usize, side: usize) {
        // At width 256 every centre is an exact multiple of 1/512.
        // This is the same centre and weight as native/resize.ts linearBgr.
        let taps: [_; 256] = core::array::from_fn(|j| {
            let q = ((2 * j + 1) * side)
                .saturating_sub(256)
                .min((side - 1) << 9);
            let i = q >> 9;
            (i, (i + 1).min(side - 1), (q & 511) as i32)
        });
        for (row, &(y, y1, fy)) in out.chunks_exact_mut(1024).zip(&taps) {
            for (dest, &(x, x1, fx)) in row.chunks_exact_mut(4).zip(&taps) {
                let a = self.pixel(dx + x, dy + y);
                let b = self.pixel(dx + x1, dy + y);
                let c = self.pixel(dx + x, dy + y1);
                let d = self.pixel(dx + x1, dy + y1);
                let horizontal = |l: u8, r: u8| (l as i32) * (512 - fx) + (r as i32) * fx;
                for k in 0..3 {
                    let first = horizontal(a[k], b[k]);
                    let last = horizontal(c[k], d[k]);
                    dest[k] = if side > 768 || side == 512 {
                        // OpenCV's ordinary 11-bit kernel. At exactly 2x this
                        // reduces to the rounded mean of four source pixels.
                        let lo = ((first >> 2) * (512 - fy)) >> 14;
                        let hi = ((last >> 2) * fy) >> 14;
                        ((lo + hi + 2) >> 2) as u8
                    } else {
                        let lo = (first + 256) >> 9;
                        let hi = (last + 256) >> 9;
                        ((lo * (512 - fy) + hi * fy + 256) >> 9) as u8
                    };
                }
                dest[3] = 255;
            }
        }
    }
}

/// # Safety
/// The host provides disjoint, tightly packed source and destination
/// regions. A zero side requests the whole frame, otherwise a square crop.
#[no_mangle]
pub unsafe extern "C" fn render(
    src: *const u8,
    dst: *mut u8,
    w: usize,
    h: usize,
    nv12: bool,
    bt709: bool,
    dx: usize,
    dy: usize,
    side: usize,
) {
    assert!(w > 0 && h > 0 && (w | h) & 1 == 0 && w <= 8192 && h <= 8192);
    let area = w * h;
    let frame = Frame {
        data: core::slice::from_raw_parts(src, area * 3 / 2),
        width: w,
        area,
        nv12,
        // Limited-range BT.709 and BT.601 in Q13.
        coeff: if bt709 {
            [14686, 17305, -1747, -4366]
        } else {
            [13075, 16525, -3209, -6660]
        },
    };
    if side == 0 {
        frame.whole(core::slice::from_raw_parts_mut(dst, area * 4));
    } else {
        assert!(dx <= 1 && dy <= 1 && side <= (w - dx).min(h - dy));
        frame.crop(
            core::slice::from_raw_parts_mut(dst, 256 * 256 * 4),
            dx,
            dy,
            side,
        );
    }
}
