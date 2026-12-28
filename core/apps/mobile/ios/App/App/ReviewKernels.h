#pragma once
#include <stddef.h>
#include <stdbool.h>
#include <stdint.h>
#ifdef __APPLE__
#include <TargetConditionals.h>
#endif
#ifdef __cplusplus
extern "C" {
#endif
#if defined(TARGET_OS_SIMULATOR) && TARGET_OS_SIMULATOR
size_t review_simulator_footprint(void);
#endif
bool review_pixels(const uint8_t *bgra, int width, int height, int stride, int a, int b, int c, int d,
                   int x, int y, int w, int h, int resized_width, int resized_height, int pad_x, int pad_y,
                   int size, bool area, float *chw);
void *review_begin(const char *config);
void review_replay_begin(void *session, const char *path, const char *metadata);
bool review_replay_finish(void *session, const char *report);
bool review_frame(void *session, const char *frame);
void review_destroy(void *session);
void review_cancel(void *session);
char *review_take_preview(void *session);
char *review_finish(void *session);
void *review_capture_seal(void *session);
void review_capture_free(void *capture);
bool review_capture_has_fit(const void *capture, size_t tick);
const char *review_capture_observation(const void *capture, size_t tick);
void review_capture_preview(void *session, const void *capture, const uint64_t *ticks, size_t n, int width, int height);
char *review_capture_search(void *repair, const void *capture, const uint64_t *ticks, size_t n, bool repaired);
void review_free(char *output);
#ifdef __cplusplus
}
#endif
