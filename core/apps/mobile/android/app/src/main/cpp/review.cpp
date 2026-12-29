// Android owns decoding and inference. The notation runtime is a standalone
// interpreter and the pose/search session is shared with the iOS implementation.
#include <jni.h>
#include <android/asset_manager_jni.h>
#include <android/log.h>
#include <net.h>
#include <gpu.h>
#include <opencv2/core.hpp>
#include <opencv2/imgproc.hpp>
#include "quickjs.h"
#include "ReviewKernels.h"
#include <algorithm>
#include <array>
#include <atomic>
#include <chrono>
#include <fstream>
#include <memory>
#include <string>
#include <vector>
#include <unistd.h>

namespace {
using Clock = std::chrono::steady_clock;
static double elapsedMs(Clock::time_point start) {
    return std::chrono::duration<double, std::milli>(Clock::now() - start).count();
}
using Asset = std::unique_ptr<AAsset, decltype(&AAsset_close)>;
constexpr char bootstrap[] = R"JS(
globalThis.performance={now:Date.now};
globalThis.console={log(){},warn(){},debug(){},info(){},error(){}};
globalThis.setTimeout=f=>(Promise.resolve().then(f),0);
globalThis.clearTimeout=()=>{};
globalThis.atob=s=>{const abc='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 let out='',n=0,bits=0;for(const c of s){if(c==='=')break;const v=abc.indexOf(c);if(v<0)continue;
 n=(n<<6)|v;bits+=6;if(bits>=8){bits-=8;out+=String.fromCharCode((n>>bits)&255);}}return out;};
globalThis.reviewPresentation=v=>{globalThis.reviewFields=v;};
globalThis.reviewComplete=(text,error)=>{globalThis.reviewResult=JSON.stringify({...globalThis.reviewFields,text,error});};
)JS";

struct JsValue {
    JSContext *ctx;
    JSValue value;
    JsValue(JSContext *ctx, JSValue value) : ctx(ctx), value(value) {}
    ~JsValue() { JS_FreeValue(ctx, value); }
    JsValue(const JsValue &) = delete;
};

std::string stringValue(JSContext *ctx, JSValueConst value) {
    size_t length = 0;
    const char *bytes = JS_ToCStringLen(ctx, &length, value);
    if (!bytes)
        throw std::runtime_error("Review string conversion failed");
    std::string text(bytes, length);
    JS_FreeCString(ctx, bytes);
    return text;
}

void checkJS(JSContext *ctx, JSValue value) {
    if (JS_IsException(value)) {
        JsValue error(ctx, JS_GetException(ctx));
        throw std::runtime_error(stringValue(ctx, error.value));
    }
}

std::string fromJava(JNIEnv *env, jstring value) {
    const char *chars = env->GetStringUTFChars(value, nullptr);
    if (!chars)
        throw std::runtime_error("Review string unavailable");
    std::string result(chars);
    env->ReleaseStringUTFChars(value, chars);
    return result;
}

struct Model {
    int size;
    std::vector<float> input;
    ncnn::Net net;
    AAssetManager *assets;
    std::string name, directory;

    Model(AAssetManager *assets, const std::string &name, int size, bool gpu, const std::string &directory)
        : size(size), input(3 * size * size), assets(assets), name(name), directory(directory) {
        load(gpu);
    }

    void load(bool gpu) {
        net.opt.use_vulkan_compute = gpu;
        net.opt.use_fp16_arithmetic = false;
        net.opt.use_fp16_storage = false;
        net.opt.use_fp16_packed = false;
        net.opt.num_threads = 4;
        const auto path = "review/" + name;
        if (net.load_param(assets, (path + ".param").c_str()) != 0 ||
            (directory.empty() ? net.load_model(assets, (path + ".bin").c_str())
                               : net.load_model((directory + "/" + name + ".bin").c_str())) != 0)
            throw std::runtime_error("Could not load " + name + " model");
    }

    bool extract(ncnn::Mat &result) {
        ncnn::Mat pixels(size, size, 3, input.data());
        auto extractor = net.create_extractor();
        return extractor.input("in0", pixels) == 0 && extractor.extract("out0", result) == 0 && !result.empty() &&
               result.elembits() == 32 && result.elempack == 1;
    }

    ncnn::Mat predict() {
        ncnn::Mat result;
        if (extract(result))
            return result;
        if (net.opt.use_vulkan_compute) {
            // Some drivers accept the model but reject its first dispatch.
            __android_log_print(ANDROID_LOG_WARN, "CubeReview", "%s GPU inference failed; retrying on CPU",
                                name.c_str());
            net.clear();
            load(false);
            if (extract(result))
                return result;
        }
        throw std::runtime_error("Detector inference failed");
    }
};

struct Plane {
    const uint8_t *data;
    int row, pixel;
};
Plane plane(JNIEnv *env, jobject buffer, int row, int pixel, int w, int h) {
    auto p = static_cast<const uint8_t *>(env->GetDirectBufferAddress(buffer));
    auto len = env->GetDirectBufferCapacity(buffer);
    if (!p || row <= 0 || pixel <= 0 || w <= 0 || h <= 0 || int64_t(h - 1) * row + int64_t(w - 1) * pixel >= len)
        throw std::runtime_error("Invalid video plane");
    return {p, row, pixel};
}
struct YuvImage {
    Plane Y, U, V;
    int width, height, left, top, rotation, userRotation;
    bool flipH, flipV;
    int colorStandard, colorRange;
    cv::Rect selection;
    std::pair<int, int> mapPixel(int x, int yy) const {
        const bool trackSwap = rotation == 90 || rotation == 270;
        const int upW = trackSwap ? height : width;
        const int upH = trackSwap ? width : height;
        int ux1 = x, uy1 = yy;
        if (userRotation == 90) {
            ux1 = yy;
            uy1 = upH - 1 - x;
        } else if (userRotation == 180) {
            ux1 = upW - 1 - x;
            uy1 = upH - 1 - yy;
        } else if (userRotation == 270) {
            ux1 = upW - 1 - yy;
            uy1 = x;
        }
        const int ux = flipH ? (upW - 1 - ux1) : ux1;
        const int uy = flipV ? (upH - 1 - uy1) : uy1;
        int sx = ux, sy0 = uy;
        if (rotation == 90) {
            sx = uy;
            sy0 = height - 1 - ux;
        } else if (rotation == 180) {
            sx = width - 1 - ux;
            sy0 = height - 1 - uy;
        } else if (rotation == 270) {
            sx = width - 1 - uy;
            sy0 = ux;
        }
        return {sx, sy0};
    }
    cv::Mat pixels(cv::Rect region) const {
        if (region.empty() || (region & cv::Rect(0, 0, selection.width, selection.height)) != region)
            throw std::runtime_error("Invalid model input region");
        region.x += selection.x;
        region.y += selection.y;
        cv::Mat rgb(region.height, region.width, CV_8UC3);
        bool full = colorRange == 1;
        const double kr = colorStandard == 1 ? .2126 : colorStandard == 6 ? .2627 : .299;
        const double kb = colorStandard == 1 ? .0722 : colorStandard == 6 ? .0593 : .114;
        const double sy = full ? 1. : 255. / 219., sc = full ? 1. : 255. / 224.;
        const auto [tx, ty] = mapPixel(0, 0);
        const auto [px, py] = mapPixel(1, 0);
        const auto [qx, qy] = mapPixel(0, 1);
        const int a00 = px - tx, a10 = py - ty;
        const int a01 = qx - tx, a11 = qy - ty;
        for (int j = 0; j < region.height; j++) {
            auto *dest = rgb.ptr<cv::Vec3b>(j);
            const int yy = region.y + j;
            for (int i = 0; i < region.width; i++) {
                const int x = region.x + i;
                const int sx = tx + a00 * x + a01 * yy + left;
                const int sy0 = ty + a10 * x + a11 * yy + top;
                double l = (Y.data[sy0 * Y.row + sx * Y.pixel] - (full ? 0 : 16)) * sy;
                double cb = (U.data[(sy0 / 2) * U.row + (sx / 2) * U.pixel] - 128) * sc;
                double cr = (V.data[(sy0 / 2) * V.row + (sx / 2) * V.pixel] - 128) * sc;
                double r = l + 2 * (1 - kr) * cr, b = l + 2 * (1 - kb) * cb;
                dest[i] = {cv::saturate_cast<uint8_t>(r),
                           cv::saturate_cast<uint8_t>((l - kr * r - kb * b) / (1 - kr - kb)),
                           cv::saturate_cast<uint8_t>(b)};
            }
        }
        return rgb;
    }
};
struct Detectors {
    std::unique_ptr<Model> bbox, pose;
    Detectors(AAssetManager *assets, const std::string &directory) {
        const bool gpu = ncnn::get_gpu_count() > 0;
        try {
            bbox = std::make_unique<Model>(assets, "bbox", 640, gpu, directory);
            pose = std::make_unique<Model>(assets, "pose", 256, gpu, directory);
        } catch (const std::exception &) {
            if (!gpu)
                throw;
            bbox.reset();
            pose.reset();
            bbox = std::make_unique<Model>(assets, "bbox", 640, false, directory);
            pose = std::make_unique<Model>(assets, "pose", 256, false, directory);
        }
        __android_log_print(ANDROID_LOG_INFO, "CubeReview", "Native detector: %s",
                            pose->net.opt.use_vulkan_compute ? ncnn::get_gpu_info().device_name() : "CPU");
    }
};

// One profile per reconstruction, even when the networks are reused for a retry.
struct InferenceProfile {
    unsigned calls = 0;
    double totalMs = 0, maxMs = 0;
#ifndef NDEBUG
    uint64_t fingerprint = 14695981039346656037ull;
    void recordOutput(const float *values, size_t count) {
        // Include tensor boundaries so a different candidate count cannot shift frames silently.
        fingerprint = (fingerprint ^ count) * 1099511628211ull;
        const auto *bytes = reinterpret_cast<const unsigned char *>(values);
        for (size_t i = 0; i < count * sizeof(float); ++i)
            fingerprint = (fingerprint ^ bytes[i]) * 1099511628211ull;
    }
#endif
    void record(double ms) {
        ++calls;
        totalMs += ms;
        maxMs = std::max(maxMs, ms);
    }
    void report(const char *name) const {
        __android_log_print(ANDROID_LOG_INFO, "CubeReview", "Inference model=%s calls=%u totalMs=%.1f maxMs=%.1f",
                            name, calls, totalMs, maxMs);
#ifndef NDEBUG
        __android_log_print(ANDROID_LOG_INFO, "CubeReview", "Candidate fingerprint model=%s hash=%016llx",
                            name, static_cast<unsigned long long>(fingerprint));
#endif
    }
};

struct Engine {
    AAssetManager *assets;
    std::unique_ptr<Detectors> detectors;
    std::unique_ptr<JSRuntime, decltype(&JS_FreeRuntime)> runtime{JS_NewRuntime(), JS_FreeRuntime};
    std::unique_ptr<JSContext, decltype(&JS_FreeContext)> context{nullptr, JS_FreeContext};
    JSValue api = JS_UNDEFINED;
    void *pipeline = nullptr;
    const void *recorded = nullptr;  // Owned by the selected clip throughout reconstruction.
    bool closed = false;
    std::atomic<bool> cancelled{false};
    YuvImage *image = nullptr;
    std::string scramble, language, modelDirectory;
    double fps, start, end;
    InferenceProfile bboxProfile, poseProfile;
    double modelLoadMs = 0, preprocessMs = 0, observeMs = 0, submitMs = 0;
    Engine(AAssetManager *assets, std::string scramble, std::string language, double fps, double start, double end)
        : assets(assets), scramble(std::move(scramble)), language(std::move(language)), fps(fps), start(start),
          end(end) {
        if (!runtime)
            throw std::bad_alloc();
        JS_SetMemoryLimit(runtime.get(), 192ul << 20);
        JS_SetMaxStackSize(runtime.get(), 640ul << 10);
        context.reset(JS_NewContext(runtime.get()));
        if (!context)
            throw std::bad_alloc();
        JS_SetContextOpaque(context.get(), this);
        JS_SetInterruptHandler(
            runtime.get(), [](JSRuntime *, void *p) { return static_cast<Engine *>(p)->cancelled.load() ? 1 : 0; },
            this);
    }
    ~Engine() {
        if (pipeline) {
            if (!closed) {
                review_cancel(pipeline);
                review_free(review_finish(pipeline));
            }
            review_destroy(pipeline);
        }
        JS_FreeValue(context.get(), api);
    }
    Asset asset(const std::string &name) {
        Asset result(AAssetManager_open(assets, ("review/" + name).c_str(), AASSET_MODE_BUFFER), AAsset_close);
        if (!result || !AAsset_getBuffer(result.get()))
            throw std::runtime_error("Missing review asset: " + name);
        return result;
    }
    void evaluate(const char *text, size_t length, const char *name) {
        JsValue v(context.get(), JS_Eval(context.get(), text, length, name, JS_EVAL_TYPE_GLOBAL));
        checkJS(context.get(), v.value);
    }
    JSValue invoke(const char *name, std::vector<JSValue> args) {
        auto ctx = context.get();
        JsValue method(ctx, JS_GetPropertyStr(ctx, api, name));
        JSValue result = JS_Call(ctx, method.value, api, static_cast<int>(args.size()), args.data());
        for (auto arg : args)
            JS_FreeValue(ctx, arg);
        checkJS(ctx, result);
        return result;
    }
    void initialize(bool preview);
    std::string finish(void *capture, const std::vector<uint64_t>& ticks, int width, int height, bool repaired);
};

static JSValue algorithm(JSContext *ctx, JSValueConst, int argc, JSValueConst *argv) {
    try {
        if (argc != 1)
            throw std::runtime_error("Missing algorithm name");
        auto name = stringValue(ctx, argv[0]);
        if (name.empty() || name.find_first_not_of("abcdefghijklmnopqrstuvwxyz0123456789-") != std::string::npos)
            throw std::runtime_error("Invalid algorithm name");
        auto file = static_cast<Engine *>(JS_GetContextOpaque(ctx))
                        ->asset(name == "lookup" ? "lookup.json" : "algorithms/" + name + ".json");
        return JS_NewStringLen(ctx, static_cast<const char *>(AAsset_getBuffer(file.get())),
                               AAsset_getLength64(file.get()));
    } catch (const std::exception &ex) {
        return JS_ThrowInternalError(ctx, "%s", ex.what());
    }
}
static JSValue predict(JSContext *ctx, JSValueConst, int argc, JSValueConst *argv) {
    try {
        auto &e = *static_cast<Engine *>(JS_GetContextOpaque(ctx));
        if ((argc != 2 && argc != 3) || !e.image)
            throw std::runtime_error("No decoder output");
        auto &m = JS_ToBool(ctx, argv[0]) ? *e.detectors->pose : *e.detectors->bbox;
        auto field = [&](const char *key) {
            JsValue v(ctx, JS_GetPropertyStr(ctx, argv[1], key));
            int32_t n;
            if (JS_ToInt32(ctx, &n, v.value) < 0)
                throw std::runtime_error("Invalid input crop");
            return n;
        };
        auto prepStart = Clock::now();
        cv::Mat resized;
        int w = field("resizedWidth"), h = field("resizedHeight"), x = field("padX"), y = field("padY");
        cv::resize(
            e.image->pixels(cv::Rect(field("cropX"), field("cropY"), field("cropWidth"), field("cropHeight"))),
            resized, cv::Size(w, h), 0, 0, m.size == 256 ? cv::INTER_AREA : cv::INTER_LINEAR_EXACT);
        if (x < 0 || y < 0 || x + w > m.size || y + h > m.size)
            throw std::runtime_error("Invalid padding");
        if (w != m.size || h != m.size)
            std::fill(m.input.begin(), m.input.end(), 114.f / 255);
        const int stride = m.size * m.size;
        for (int row = 0; row < h; row++) {
            const auto *pixels = resized.ptr<cv::Vec3b>(row);
            for (int col = 0; col < w; col++) {
                int i = (y + row) * m.size + x + col;
                for (int c = 0; c < 3; c++)
                    m.input[c * stride + i] = pixels[col][c] / 255.f;
            }
        }
        auto before = Clock::now();
        e.preprocessMs += std::chrono::duration<double, std::milli>(before - prepStart).count();
        auto output = m.predict();
        auto &profile = m.size == 256 ? e.poseProfile : e.bboxProfile;
        profile.record(elapsedMs(before));
        if (output.dims != 2 || output.w != (m.size == 256 ? 1344 : 8400) || output.h != (m.size == 256 ? 16 : 5))
            throw std::runtime_error("Unexpected detector tensor dimensions");
        // Reject exactly the columns the shared decoder discards by score. Keep source order
        // and float32 values for tie-breaking, NMS, geometry and ROI tracking in QuickJS.
        const float* values = static_cast<const float*>(output.data);
        size_t count = size_t(output.w) * output.h;
        std::vector<float> candidates;
        if (argc == 3) {
            double threshold;
            if (JS_ToFloat64(ctx, &threshold, argv[2]) < 0) throw std::runtime_error("Invalid detector threshold");
            const int lastScore = m.size == 256 ? output.h - 3 : output.h;
            std::vector<int> columns;
            for (int i = 0; i < output.w; ++i) {
                for (int c = 4; c < lastScore; ++c) {
                    if (values[c * output.w + i] > threshold) { columns.push_back(i); break; }
                }
            }
            candidates.reserve(columns.size() * output.h);
            for (int c = 0; c < output.h; ++c)
                for (int i : columns) candidates.push_back(values[c * output.w + i]);
            count = candidates.size();
            if (count) values = candidates.data();
        }
#ifndef NDEBUG
        profile.recordOutput(values, count);
#endif
        JsValue buffer(ctx, JS_NewArrayBufferCopy(ctx, reinterpret_cast<const uint8_t*>(values), count * sizeof(float)));
        checkJS(ctx, buffer.value);
        JSValue args[] = {buffer.value, JS_NewInt32(ctx, 0), JS_UNDEFINED};
        return JS_NewTypedArray(ctx, 3, args, JS_TYPED_ARRAY_FLOAT32);
    } catch (const std::exception &ex) {
        return JS_ThrowInternalError(ctx, "%s", ex.what());
    }
}

void Engine::initialize(bool preview) {
    auto ctx = context.get();
    JsValue global(ctx, JS_GetGlobalObject(ctx));
    JS_SetPropertyStr(ctx, global.value, "reviewPredict", JS_NewCFunction(ctx, predict, "reviewPredict", 2));
    JS_SetPropertyStr(ctx, global.value, "reviewCandidates", JS_NewCFunction(ctx, predict, "reviewCandidates", 3));
    JS_SetPropertyStr(ctx, global.value, "reviewAlgorithm", JS_NewCFunction(ctx, algorithm, "reviewAlgorithm", 1));
    evaluate(bootstrap, sizeof(bootstrap) - 1, "review-host");
    auto script = asset("Review.js");
    // JS_Eval requires a trailing zero byte even when a length is supplied.
    std::string source(static_cast<const char *>(AAsset_getBuffer(script.get())),
                       AAsset_getLength64(script.get()));
    evaluate(source.c_str(), source.size(), "Review.js");
    api = JS_GetPropertyStr(ctx, global.value, "Review");
    // A preview session can repair a sealed recording. Use its cached neighbors
    // as fit boundaries when installed, just like the iOS review pipeline.
    JsValue config(ctx, invoke("configuration", {JS_NewString(ctx, scramble.c_str()), JS_NewFloat64(ctx, fps),
                                                 JS_NewFloat64(ctx, start), JS_NewFloat64(ctx, end), JS_NewBool(ctx, preview),
                                                 JS_NewBool(ctx, preview)}));
    pipeline = review_begin(stringValue(ctx, config.value).c_str());
    if (!pipeline)
        throw std::runtime_error("Invalid reconstruction configuration");
}

std::string Engine::finish(void *capture, const std::vector<uint64_t>& ticks, int width, int height, bool repaired) {
    bboxProfile.report("bbox");
    poseProfile.report("pose");
    const double inferenceMs = bboxProfile.totalMs + poseProfile.totalMs;
    __android_log_print(ANDROID_LOG_INFO, "CubeReview",
                        "Frame detection: lazyModelMs=%.0f preprocessMs=%.0f inferenceMs=%.0f postprocessMs=%.0f fitSubmitMs=%.0f",
                        modelLoadMs, preprocessMs, inferenceMs, observeMs - preprocessMs - inferenceMs, submitMs);
    auto finishStart = Clock::now();
    detectors.reset();
    closed = true;
    std::unique_ptr<char, decltype(&review_free)> result(
        capture ? review_capture_search(pipeline, capture, ticks.data(), ticks.size(), repaired) : review_finish(pipeline), review_free);
    if (!result || cancelled)
        throw std::runtime_error("Cancelled");
    auto searched = Clock::now();
    auto ctx = context.get();
    JsValue size(ctx, invoke("setSourceSize", {JS_NewInt32(ctx, width), JS_NewInt32(ctx, height)}));
    JsValue completion(ctx,
                       invoke("notation", {JS_NewString(ctx, result.get()), JS_NewString(ctx, scramble.c_str()),
                                           JS_NewFloat64(ctx, fps), JS_NewFloat64(ctx, start),
                                           JS_NewFloat64(ctx, end), JS_NewString(ctx, language.c_str())}));
    JSContext *pending;
    while (JS_IsJobPending(runtime.get())) {
        if (cancelled)
            throw std::runtime_error("Cancelled");
        if (JS_ExecutePendingJob(runtime.get(), &pending) < 0)
            checkJS(pending, JS_EXCEPTION);
    }
    JsValue global(ctx, JS_GetGlobalObject(ctx));
    JsValue fields(ctx, JS_GetPropertyStr(ctx, global.value, "reviewResult"));
    if (!JS_IsString(fields.value))
        throw std::runtime_error("Missing reconstruction result");
    __android_log_print(ANDROID_LOG_INFO, "CubeReview",
                        "Detector inference %.0f ms, finish search %.0f ms, notation %.0f ms", inferenceMs,
                        std::chrono::duration<double, std::milli>(searched - finishStart).count(),
                        std::chrono::duration<double, std::milli>(Clock::now() - searched).count());
    return stringValue(ctx, fields.value);
}

void throwJava(JNIEnv *env, const std::exception &e) {
    env->ThrowNew(env->FindClass("java/lang/IllegalStateException"), e.what());
}

} // namespace

extern "C" size_t review_android_headroom() {
    // Limit growth of this review as well as the system's currently available RAM.
    uint64_t totalPages = 0, residentPages = 0;
    std::ifstream stat("/proc/self/statm");
    stat >> totalPages >> residentPages;
    const uint64_t rss = residentPages * sysconf(_SC_PAGESIZE);
    uint64_t total = 0, available = 0, kib;
    std::string key, unit;
    std::ifstream mem("/proc/meminfo");
    while (mem >> key >> kib >> unit) {
        if (key == "MemTotal:")
            total = kib * 1024;
        if (key == "MemAvailable:") {
            available = kib * 1024;
            break;
        }
    }
    const uint64_t cap = std::clamp<uint64_t>(total / 6, 768ull << 20, 1536ull << 20);
    const uint64_t headroom = rss < cap ? cap - rss : 0;
    return static_cast<size_t>(available ? std::min(headroom, available) : headroom);
}

#define JNI_REVIEW(name) Java_me_cuberoot_app_ReviewEngine_##name
extern "C" JNIEXPORT jlong JNICALL JNI_REVIEW(prepare)(JNIEnv *env, jclass, jobject assets, jstring directory) {
    try {
        return reinterpret_cast<jlong>(new Detectors(AAssetManager_fromJava(env, assets), fromJava(env, directory)));
    } catch (const std::exception &ex) {
        throwJava(env, ex);
        return 0;
    }
}
extern "C" JNIEXPORT jlong JNICALL JNI_REVIEW(detachModelsForRetry)(JNIEnv *, jclass, jlong handle) {
    auto &engine = *reinterpret_cast<Engine *>(handle);
    // Leave the fitter's full 512 MiB search allowance plus its 192 MiB floor.
    // With less headroom, finish() releases the networks before starting the search.
    if (!engine.detectors || review_android_headroom() <= (512u + 192u) * 1024u * 1024u) return 0;
    return reinterpret_cast<jlong>(engine.detectors.release());
}
extern "C" JNIEXPORT void JNICALL JNI_REVIEW(discard)(JNIEnv *, jclass, jlong prepared) {
    delete reinterpret_cast<Detectors *>(prepared);
}
extern "C" JNIEXPORT jlong JNICALL JNI_REVIEW(create)(JNIEnv *env, jclass, jobject assets, jlong prepared,
                                                      jstring scramble, jstring language, jdouble fps,
                                                      jdouble start, jdouble end, jboolean preview, jstring directory) {
    try {
        std::unique_ptr<Detectors> models(reinterpret_cast<Detectors *>(prepared));
        auto engine = std::make_unique<Engine>(AAssetManager_fromJava(env, assets), fromJava(env, scramble),
                                               fromJava(env, language), fps, start, end);
        engine->detectors = std::move(models);
        engine->modelDirectory = fromJava(env, directory);
        engine->initialize(preview);
        return reinterpret_cast<jlong>(engine.release());
    } catch (const std::exception &ex) {
        throwJava(env, ex);
        return 0;
    }
}
extern "C" JNIEXPORT jboolean JNICALL JNI_REVIEW(hasFit)(JNIEnv *, jclass, jlong capture, jint tick) {
    return review_capture_has_fit(reinterpret_cast<void *>(capture), tick);
}

// Replay cached detector context to the tracker only. The fitter already owns these poses.
extern "C" JNIEXPORT void JNICALL JNI_REVIEW(restoreTracking)(JNIEnv *env, jclass, jlong handle, jint tick) {
    try {
        auto &e = *reinterpret_cast<Engine *>(handle);
        if (e.cancelled) return;
        if (const char *input = review_capture_observation(e.recorded, tick)) {
            JsValue restored(e.context.get(), e.invoke("restoreTracking", {JS_NewString(e.context.get(), input)}));
        }
    } catch (const std::exception &ex) {
        throwJava(env, ex);
    }
}

extern "C" JNIEXPORT jboolean JNICALL JNI_REVIEW(frame)(JNIEnv *env, jclass, jlong handle, jobject y, int yr,
                                                        int yp, jobject u, int ur, int up, jobject v, int vr,
                                                        int vp, int width, int height, int left, int top,
                                                        int rotation, int userRotation, jboolean flipH, jboolean flipV,
                                                        int colorStandard, int colorRange, int cx,
                                                        int cy, int cw, int ch, int tick) {
    try {
        auto &e = *reinterpret_cast<Engine *>(handle);
        if (e.cancelled)
            return false;
        if (rotation != 0 && rotation != 90 && rotation != 180 && rotation != 270)
            throw std::runtime_error("Invalid video rotation");
        if (userRotation != 0 && userRotation != 90 && userRotation != 180 && userRotation != 270)
            throw std::runtime_error("Invalid video transform");
        bool swap = ((rotation + userRotation) % 180) != 0;
        if (cx < 0 || cy < 0 || cw <= 0 || ch <= 0 || left < 0 || top < 0 ||
            int64_t(cx) + cw > (swap ? height : width) || int64_t(cy) + ch > (swap ? width : height))
            throw std::runtime_error("Invalid video crop");
        auto Y = plane(env, y, yr, yp, left + width, top + height);
        auto U = plane(env, u, ur, up, (left + width + 1) / 2, (top + height + 1) / 2);
        auto V = plane(env, v, vr, vp, (left + width + 1) / 2, (top + height + 1) / 2);
        // Convert only the selected oriented region. MediaCodec's flexible 420
        // planes may be planar or interleaved and can have independent strides.
        YuvImage image{Y, U, V, width, height, left, top, rotation, userRotation, static_cast<bool>(flipH), static_cast<bool>(flipV), colorStandard, colorRange, {cx, cy, cw, ch}};
        if (!e.detectors) {
            auto started = Clock::now();
            e.detectors = std::make_unique<Detectors>(e.assets, e.modelDirectory);
            e.modelLoadMs += elapsedMs(started);
        }
        e.image = &image;
        struct ResetImage {
            Engine &engine;
            ~ResetImage() { engine.image = nullptr; }
        } reset{e};
        auto ctx = e.context.get();
        auto started = Clock::now();
        JsValue observed(ctx,
                         e.invoke("frame", {JS_NewInt32(ctx, cw), JS_NewInt32(ctx, ch), JS_NewInt32(ctx, tick)}));
        auto observation = stringValue(ctx, observed.value);
        e.observeMs += elapsedMs(started);
        started = Clock::now();
        bool accepted = review_frame(e.pipeline, observation.c_str());
        e.submitMs += elapsedMs(started);
        return accepted;
    } catch (const std::exception &ex) {
        throwJava(env, ex);
        return false;
    }
}
extern "C" JNIEXPORT jstring JNICALL JNI_REVIEW(takePreview)(JNIEnv *env, jclass, jlong handle) {
    auto engine = reinterpret_cast<Engine *>(handle);
    std::unique_ptr<char, decltype(&review_free)> batch(review_take_preview(engine->pipeline), review_free);
    // Rust serializes only ASCII keys, numbers and booleans.
    return batch ? env->NewStringUTF(batch.get()) : nullptr;
}
static std::vector<uint64_t> reviewTicks(JNIEnv *env, jintArray frameTicks) {
    if (!frameTicks) return {};
    std::vector<jint> values(env->GetArrayLength(frameTicks));
    env->GetIntArrayRegion(frameTicks, 0, values.size(), values.data());
    return {values.begin(), values.end()};
}
extern "C" JNIEXPORT void JNICALL JNI_REVIEW(capturePreview)(JNIEnv *env, jclass, jlong handle, jlong capture, jintArray frameTicks, jint width, jint height) {
    try {
        auto ticks = reviewTicks(env, frameTicks);
        auto &engine = *reinterpret_cast<Engine *>(handle);
        engine.recorded = reinterpret_cast<void *>(capture);
        review_capture_preview(engine.pipeline, engine.recorded,
                               ticks.data(), ticks.size(), width, height);
    } catch (const std::exception &ex) { throwJava(env, ex); }
}
extern "C" JNIEXPORT jbyteArray JNICALL JNI_REVIEW(finish)(JNIEnv *env, jclass, jlong handle, jlong capture, jintArray frameTicks, jint width, jint height, jboolean repaired) {
    try {
        auto ticks = reviewTicks(env, frameTicks);
        auto result = reinterpret_cast<Engine *>(handle)->finish(reinterpret_cast<void *>(capture), ticks, width, height, repaired);
        auto bytes = env->NewByteArray(result.size());
        if (bytes)
            env->SetByteArrayRegion(bytes, 0, result.size(), reinterpret_cast<const jbyte *>(result.data()));
        return bytes;
    } catch (const std::exception &ex) {
        throwJava(env, ex);
        return nullptr;
    }
}
extern "C" JNIEXPORT void JNICALL JNI_REVIEW(beginReplay)(JNIEnv *env, jclass, jlong handle, jstring file, jstring meta) {
    auto &engine = *reinterpret_cast<Engine *>(handle);
    review_replay_begin(engine.pipeline, fromJava(env, file).c_str(), fromJava(env, meta).c_str());
}
extern "C" JNIEXPORT jboolean JNICALL JNI_REVIEW(endReplay)(JNIEnv *env, jclass, jlong handle, jstring report) {
    auto &engine = *reinterpret_cast<Engine *>(handle);
    return review_replay_finish(engine.pipeline, fromJava(env, report).c_str());
}
extern "C" JNIEXPORT void JNICALL JNI_REVIEW(stop)(JNIEnv *, jclass, jlong handle) {
    auto e = reinterpret_cast<Engine *>(handle);
    e->cancelled = true;
    review_cancel(e->pipeline);
}
extern "C" JNIEXPORT void JNICALL JNI_REVIEW(destroy)(JNIEnv *, jclass, jlong handle) {
    delete reinterpret_cast<Engine *>(handle);
}

extern "C" JNIEXPORT jlong JNICALL JNI_REVIEW(seal)(JNIEnv *, jclass, jlong handle) {
    auto &engine = *reinterpret_cast<Engine *>(handle);
    engine.closed = true;
    return reinterpret_cast<jlong>(review_capture_seal(engine.pipeline));
}
extern "C" JNIEXPORT void JNICALL JNI_REVIEW(freeCapture)(JNIEnv *, jclass, jlong capture) {
    review_capture_free(reinterpret_cast<void *>(capture));
}
extern "C" JNIEXPORT jstring JNICALL JNI_REVIEW(centerKey)(JNIEnv *env, jclass, jlong handle, jstring scramble) {
    try {
        auto &engine = *reinterpret_cast<Engine *>(handle);
        auto ctx = engine.context.get();
        JsValue key(ctx, engine.invoke("centerKey", {JS_NewString(ctx, fromJava(env, scramble).c_str())}));
        return env->NewStringUTF(stringValue(ctx, key.value).c_str());
    } catch (const std::exception &ex) { throwJava(env, ex); return nullptr; }
}
