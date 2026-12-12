// Linux only. Load once after both models are warm, before accepting requests.
#define _GNU_SOURCE
#include <errno.h>
#include <node_api.h>
#include <string.h>
#include <sys/mman.h>

NAPI_MODULE_INIT() {
    // V8 reserves large address ranges. Lock populated pages without
    // forcing untouched virtual reservations into RAM. Do not use MCL_FUTURE.
    if (mlockall(MCL_CURRENT | MCL_ONFAULT) != 0) {
        napi_throw_error(env, "ERR_PHOTO_LOCK", strerror(errno));
        return NULL;
    }
    return exports;
}
