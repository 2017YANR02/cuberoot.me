// SPDX-License-Identifier: LGPL-2.1-or-later
// Small replaceable FFmpeg 9.0.2 bridge. No codec, filter graph or file I/O.
#include <emscripten.h>
#include <libavutil/frame.h>
#include <libavutil/imgutils.h>
#include <libavutil/mem.h>
#include <libswscale/swscale.h>

static SwsContext *ctx, *convert;
static uint8_t *input, *output, *intermediate, *uv;
static unsigned in_capacity, out_capacity, temp_capacity, uv_capacity;

EMSCRIPTEN_KEEPALIVE uint8_t *reserve_source(unsigned n) {
    if (n > (1u << 28)) return NULL;
    av_fast_malloc(&input, &in_capacity, n + 64);
    return input;
}

// src format: 0 NV12, 1 I420, 2 I420 with the native NV12 conversion.
// Both formats use tightly packed 8-bit rows.
// matrix uses FFmpeg's AVColorSpace numbers, range 0/1 means limited/full.
EMSCRIPTEN_KEEPALIVE uint8_t *to_rgba(int planar, int matrix, int full, int w, int h,
                                     int dw, int dh, int fast, int dx, int dy) {
    if (!ctx) {
        ctx = sws_alloc_context();
        if (!ctx) return NULL;
        ctx->threads = 1;
    }
    ctx->flags = fast ? SWS_FAST_BILINEAR : 0;
    AVFrame in = {
        .format = planar ? AV_PIX_FMT_YUV420P : AV_PIX_FMT_NV12,
        .width = w, .height = h, .colorspace = matrix,
        .color_range = full ? AVCOL_RANGE_JPEG : AVCOL_RANGE_MPEG,
        .color_primaries = AVCOL_PRI_BT709, .color_trc = AVCOL_TRC_BT709,
        .chroma_location = AVCHROMA_LOC_UNSPECIFIED,
    };
    AVFrame out = {
        .format = AV_PIX_FMT_RGBA,
        .width = dw, .height = dh, .colorspace = AVCOL_SPC_RGB, .color_range = AVCOL_RANGE_JPEG,
        .color_primaries = in.color_primaries, .color_trc = in.color_trc,
    };
    if (!input || av_image_check_size(w, h, 0, NULL) < 0 ||
        av_image_check_size(dw, dh, 0, NULL) < 0) return NULL;
    int n = av_image_fill_arrays(in.data, in.linesize, input, in.format, w, h, 1);
    if (n < 0 || (unsigned)n > in_capacity - 64) return NULL;
    // VideoToolbox emits NV12. A browser software decoder may expose the same
    // samples as I420, for which swscale uses a different chroma filter.
    if (planar == 2) {
        int count = ((w + 1) / 2) * ((h + 1) / 2);
        av_fast_malloc(&uv, &uv_capacity, 2 * count + 64);
        if (!uv) return NULL;
        for (int i = 0; i < count; i++) {
            uv[2 * i] = in.data[1][i];
            uv[2 * i + 1] = in.data[2][i];
        }
        in.format = AV_PIX_FMT_NV12;
        in.data[1] = uv;
        in.linesize[1] *= 2;
        in.data[2] = NULL;
        in.linesize[2] = 0;
    }
    av_fast_malloc(&output, &out_capacity, (size_t)dw * dh * 4 + 64);
    if (!output || av_image_fill_arrays(out.data, out.linesize, output, out.format, dw, dh, 1) < 0) return NULL;

    // Match track.py source_crop: for a user crop that cuts a UV pair
    // convert to BGR first, remove its aligned margin, then scale.
    if (dx || dy) {
        if ((unsigned)dx > 1 || (unsigned)dy > 1 || w <= dx || h <= dy) return NULL;
        if (!convert) {
            convert = sws_alloc_context();
            if (!convert) return NULL;
            convert->threads = 1;
        }
        AVFrame bgr = out;
        bgr.format = AV_PIX_FMT_BGR24;
        bgr.width = w;
        bgr.height = h;
        av_fast_malloc(&intermediate, &temp_capacity, (size_t)w * h * 3 + 64);
        if (!intermediate || av_image_fill_arrays(bgr.data, bgr.linesize, intermediate,
            bgr.format, w, h, 1) < 0 || sws_scale_frame(convert, &bgr, &in) < 0) return NULL;
        bgr.data[0] += dy * bgr.linesize[0] + 3 * dx;
        bgr.width -= dx;
        bgr.height -= dy;
        return sws_scale_frame(ctx, &out, &bgr) < 0 ? NULL : output;
    }
    return sws_scale_frame(ctx, &out, &in) < 0 ? NULL : output;
}
EMSCRIPTEN_KEEPALIVE void drop_scaler(void) {
    sws_free_context(&ctx);
    sws_free_context(&convert);
    av_freep(&input);
    av_freep(&output);
    av_freep(&intermediate);
    av_freep(&uv);
    in_capacity = out_capacity = temp_capacity = uv_capacity = 0;
}
