//! Offline SIMD convolution for locator-network.ts. Build with
//! locator-simd-build.mts using rustc 1.98.1 (48a229cea 2026-09-01)
//! for wasm32-unknown-unknown. No allocator, host imports or network access.
//!
//! Preserve the TypeScript arithmetic. Promote float32 inputs and packed
//! weights to float64, add each product in input order, round to float32
//! only once per output. Adjacent pixels share a weight load.

#![no_std]
use core::arch::wasm32::*;

#[panic_handler]
fn stop(_: &core::panic::PanicInfo<'_>) -> ! {
    unreachable()
}

#[inline(always)]
fn activate(x: v128, head: bool) -> v128 {
    if head {
        x
    } else {
        let negative = f64x2_lt(x, f64x2_splat(0.));
        v128_bitselect(f64x2_mul(x, f64x2_splat(0.08)), x, negative)
    }
}

// Four output channels per weight group. N horizontal output pixels
// share weights. The scalar-pixel path also handles the final 1x1 map.
#[inline(always)]
unsafe fn group<const N: usize>(
    src: *const f32,
    dst: *mut f32,
    weights: *const f32,
    biases: *const f64,
    pitch: usize,
    row: usize,
    kernel: usize,
    spacing: usize,
    out: usize,
) {
    let mut k = 0;
    for c in (0..out).step_by(4) {
        let mut lo = [v128_load(biases.add(c).cast()); N];
        let mut hi = [v128_load(biases.add(c + 2).cast()); N];
        for y in 0..kernel {
            for x in 0..row {
                let a = f64x2_promote_low_f32x4(v128_load64_zero(weights.add(k).cast()));
                let b = f64x2_promote_low_f32x4(v128_load64_zero(weights.add(k + 2).cast()));
                for j in 0..N {
                    let z = f64x2_splat(*src.add(y * pitch + x + j * spacing) as f64);
                    lo[j] = f64x2_add(lo[j], f64x2_mul(z, a));
                    hi[j] = f64x2_add(hi[j], f64x2_mul(z, b));
                }
                k += 4;
            }
        }
        for j in 0..N {
            let a = f32x4_demote_f64x2_zero(activate(lo[j], kernel == 1));
            let b = f32x4_demote_f64x2_zero(activate(hi[j], kernel == 1));
            v128_store(dst.add(c + j * out).cast(), i64x2_shuffle::<0, 2>(a, b));
        }
    }
}

/// # Safety
/// The host owns disjoint, aligned buffers in this instance. Input and
/// output are NHWC with one zero-padded pixel on every edge. The checked
/// shapes require width = stride * size, kernel <= stride + 2, out % 4 = 0.
/// Weights hold kernel * kernel * channels * out entries and biases hold out.
#[no_mangle]
pub unsafe extern "C" fn conv(
    input: *const f32,
    output: *mut f32,
    weights: *const f32,
    biases: *const f64,
    width: usize,
    channels: usize,
    kernel: usize,
    stride: usize,
    size: usize,
    out: usize,
) {
    let pitch = (width + 2) * channels;
    let row = kernel * channels;
    let spacing = stride * channels;
    let offset = if kernel <= 2 { pitch + channels } else { 0 };
    const TILE: usize = 4;
    for y in 0..size {
        let mut x = 0;
        while x < size {
            let src = input.add(offset + y * pitch * stride + x * spacing);
            let dst = output.add(((y + 1) * (size + 2) + x + 1) * out);
            if x + TILE <= size {
                group::<TILE>(src, dst, weights, biases, pitch, row, kernel, spacing, out);
                x += TILE;
            } else {
                group::<1>(src, dst, weights, biases, pitch, row, kernel, spacing, out);
                x += 1;
            }
        }
    }
}
