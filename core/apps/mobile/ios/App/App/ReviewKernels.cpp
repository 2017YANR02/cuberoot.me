#include "ReviewKernels.h"
#ifdef __APPLE__
#include <TargetConditionals.h>
#endif
#if defined(TARGET_OS_SIMULATOR) && TARGET_OS_SIMULATOR
#include <mach/mach.h>
extern "C" size_t review_simulator_footprint() {
    task_vm_info_data_t info{};
    mach_msg_type_number_t count = TASK_VM_INFO_COUNT;
    if (task_info(mach_task_self(), TASK_VM_INFO, reinterpret_cast<task_info_t>(&info), &count) != KERN_SUCCESS)
        return SIZE_MAX;
    return info.phys_footprint;
}
#endif
#include <opencv2/core.hpp>
#include <opencv2/imgproc.hpp>

bool review_pixels(const uint8_t *bgra, int width, int height, int stride, int a, int b, int c, int d,
                   int x, int y, int w, int h, int resized_width, int resized_height, int pad_x, int pad_y,
                   int size, bool area, float *chw) {
    try {
        cv::Mat raw(height, width, CV_8UC4, const_cast<uint8_t *>(bgra), stride), oriented;
        if (a == 0) cv::transpose(raw, oriented);
        else oriented = raw;
        const bool flip_x = (a == 0 ? c : a) < 0;
        const bool flip_y = (a == 0 ? b : d) < 0;
        cv::Mat flipped;
        if (flip_x || flip_y) {
            cv::flip(oriented, flipped, flip_x && flip_y ? -1 : flip_x ? 1 : 0);
            oriented = flipped;
        }
        cv::Mat resized;
        cv::resize(oriented(cv::Rect(x, y, w, h)), resized, cv::Size(resized_width, resized_height),
                   0, 0, area ? cv::INTER_AREA : cv::INTER_LINEAR_EXACT);
        const int plane = size * size;
        if (resized_width != size || resized_height != size)
            std::fill(chw, chw + 3 * plane, 114.0f / 255);
        for (int i = 0; i < resized_height; ++i) {
            auto row = resized.ptr<cv::Vec4b>(i);
            for (int j = 0; j < resized_width; ++j) {
                auto offset = (pad_y + i) * size + pad_x + j;
                for (int channel = 0; channel < 3; ++channel)
                    chw[channel * plane + offset] = row[j][2 - channel] / 255.0f;
            }
        }
        return true;
    } catch (const cv::Exception&) { return false; }
}
