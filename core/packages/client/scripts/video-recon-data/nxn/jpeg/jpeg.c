// OpenCV's overview JPEG settings, using its native libjpeg-turbo API.
#include <stdio.h>
#include <stdlib.h>
#include <setjmp.h>
#include <jpeglib.h>
#include <emscripten.h>

static struct jpeg_error_mgr error;
static jmp_buf trap;
static unsigned char *input, *output;
static size_t input_capacity, output_size;

static void fail(j_common_ptr info) {
    longjmp(trap, 1);
}

EMSCRIPTEN_KEEPALIVE unsigned char *reserve_input(size_t n) {
    if (!n || n > (1u << 26)) return NULL;
    if (n > input_capacity) {
        void *p = realloc(input, n);
        if (!p) return NULL;
        input = p;
        input_capacity = n;
    }
    return input;
}

EMSCRIPTEN_KEEPALIVE size_t result_size(void) {
    return output_size;
}

EMSCRIPTEN_KEEPALIVE unsigned char *encode_bgr(unsigned w, unsigned h) {
    if (!w || !h || w > 4096 || h > 4096 || w * h * 3 > input_capacity) return NULL;
    struct jpeg_compress_struct jpeg = {0};
    jpeg.err = jpeg_std_error(&error);
    error.error_exit = fail;
    if (setjmp(trap)) {
        jpeg_destroy_compress(&jpeg);
        return NULL;
    }
    jpeg_create_compress(&jpeg);
    free(output);
    output = NULL;
    unsigned long size = 0;
    jpeg_mem_dest(&jpeg, &output, &size);
    jpeg.image_width = w;
    jpeg.image_height = h;
    jpeg.input_components = 3;
    jpeg.in_color_space = JCS_EXT_BGR;
    jpeg_set_defaults(&jpeg);
    jpeg_set_quality(&jpeg, 90, TRUE);
    jpeg_start_compress(&jpeg, TRUE);
    while (jpeg.next_scanline < h) {
        JSAMPROW row = input + 3 * w * jpeg.next_scanline;
        jpeg_write_scanlines(&jpeg, &row, 1);
    }
    jpeg_finish_compress(&jpeg);
    jpeg_destroy_compress(&jpeg);
    output_size = size;
    return output;
}

EMSCRIPTEN_KEEPALIVE unsigned char *decode_bgr(unsigned n, int reduced) {
    if (!n || n > input_capacity) return NULL;
    struct jpeg_decompress_struct jpeg = {0};
    jpeg.err = jpeg_std_error(&error);
    error.error_exit = fail;
    if (setjmp(trap)) {
        jpeg_destroy_decompress(&jpeg);
        return NULL;
    }
    jpeg_create_decompress(&jpeg);
    jpeg_mem_src(&jpeg, input, n);
    if (jpeg_read_header(&jpeg, TRUE) != JPEG_HEADER_OK ||
        jpeg.image_width > 4096 || jpeg.image_height > 4096) fail((j_common_ptr)&jpeg);
    jpeg.out_color_space = JCS_EXT_BGR;
    jpeg.scale_denom = reduced ? 4 : 1;
    jpeg_start_decompress(&jpeg);
    unsigned stride = 3 * jpeg.output_width;
    output_size = stride * jpeg.output_height;
    void *p = realloc(output, output_size);
    if (!p) fail((j_common_ptr)&jpeg);
    output = p;
    while (jpeg.output_scanline < jpeg.output_height) {
        JSAMPROW row = output + stride * jpeg.output_scanline;
        jpeg_read_scanlines(&jpeg, &row, 1);
    }
    jpeg_finish_decompress(&jpeg);
    jpeg_destroy_decompress(&jpeg);
    return output;
}

EMSCRIPTEN_KEEPALIVE void release_buffers(void) {
    free(input);
    free(output);
    input = output = NULL;
    input_capacity = output_size = 0;
}
