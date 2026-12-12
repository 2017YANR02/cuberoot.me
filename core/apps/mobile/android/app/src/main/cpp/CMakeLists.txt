cmake_minimum_required(VERSION 3.22)
project(cube_review LANGUAGES C CXX)
set(CMAKE_CXX_STANDARD 17)
get_filename_component(MOBILE "${CMAKE_CURRENT_SOURCE_DIR}/../../../../.." ABSOLUTE)
set(FITTER "${MOBILE}/../../packages/client/lib/video-recon/pose-fitter")
set(QUICKJS "${MOBILE}/ios/App/WatchJS/Sources/WatchJS/vendor")
# Keep the OpenCV 5 geometry kernels, without the AAR's eager ARM SVE probe.
set(cv_src "${REVIEW_SDK}/opencv-5.0.0")
set(cv_build "${REVIEW_SDK}/../../reviewCv/5.0.0-${ANDROID_ABI}-${ANDROID_PLATFORM}")
execute_process(COMMAND "${CMAKE_COMMAND}" -S "${cv_src}" -B "${cv_build}" -G Ninja
  "-DCMAKE_MAKE_PROGRAM=${CMAKE_MAKE_PROGRAM}" "-DCMAKE_TOOLCHAIN_FILE=${CMAKE_TOOLCHAIN_FILE}"
  "-DANDROID_ABI=${ANDROID_ABI}" "-DANDROID_PLATFORM=${ANDROID_PLATFORM}" -DANDROID_STL=c++_shared
  -DCMAKE_BUILD_TYPE=Release -DBUILD_LIST=core,geometry,imgproc -DBUILD_SHARED_LIBS=OFF
  -DBUILD_TESTS=OFF -DBUILD_PERF_TESTS=OFF -DBUILD_EXAMPLES=OFF -DBUILD_opencv_apps=OFF
  -DBUILD_ANDROID_PROJECTS=OFF -DBUILD_ANDROID_EXAMPLES=OFF -DBUILD_JAVA=OFF
  -DWITH_UNIFONT=OFF -DWITH_KLEIDICV=OFF -DWITH_CAROTENE=OFF -DWITH_IPP=OFF -DWITH_OPENCL=OFF
  -DWITH_ITT=OFF -DWITH_LAPACK=OFF -DWITH_EIGEN=OFF -DWITH_PTHREADS_PF=OFF
  COMMAND_ERROR_IS_FATAL ANY)
# Override any cached Prefab path from an earlier AAR build.
set(OpenCV_DIR "${cv_build}")
find_package(OpenCV REQUIRED CONFIG COMPONENTS geometry imgproc NO_CMAKE_FIND_ROOT_PATH)
add_custom_target(review_cv
  COMMAND "${CMAKE_COMMAND}" --build "${cv_build}" --target opencv_geometry opencv_imgproc --parallel 4
  BYPRODUCTS "${cv_build}/3rdparty/lib/${ANDROID_ABI}/libcpufeatures.a"
    "${cv_build}/lib/${ANDROID_ABI}/libopencv_flann.a"
    "${cv_build}/lib/${ANDROID_ABI}/libopencv_geometry.a"
    "${cv_build}/lib/${ANDROID_ABI}/libopencv_imgproc.a" "${cv_build}/lib/${ANDROID_ABI}/libopencv_core.a")
set(ncnn_DIR "${REVIEW_SDK}/ncnn-shared/${ANDROID_ABI}/lib/cmake/ncnn")
find_package(ncnn REQUIRED CONFIG)
set(rust_arm64-v8a aarch64-linux-android)
set(rust_armeabi-v7a armv7-linux-androideabi)
set(rust_x86 i686-linux-android)
set(rust_x86_64 x86_64-linux-android)
set(triple "${rust_${ANDROID_ABI}}")
set(archive "${CMAKE_CURRENT_BINARY_DIR}/rust/${triple}/release/libcube_pose_fitter.a")
find_program(RUSTUP rustup HINTS "$ENV{HOME}/.cargo/bin" REQUIRED)
find_program(CARGO cargo HINTS "$ENV{HOME}/.cargo/bin" REQUIRED)
file(GLOB_RECURSE rust_sources CONFIGURE_DEPENDS "${FITTER}/src/*.rs" "${FITTER}/tables/*.json" "${FITTER}/vendor/*" "${FITTER}/../../../public/vendor/video-recon/pose/geometry.*.json")
add_custom_command(OUTPUT "${archive}" DEPENDS ${rust_sources} "${FITTER}/Cargo.toml" "${FITTER}/Cargo.lock"
  COMMAND "${RUSTUP}" target add "${triple}"
  COMMAND "${CARGO}" rustc --manifest-path "${FITTER}/Cargo.toml" --target-dir "${CMAKE_CURRENT_BINARY_DIR}/rust"
    --locked --release --lib --target "${triple}" --features native-review --crate-type staticlib VERBATIM)
add_custom_target(fit_rust DEPENDS "${archive}")
add_library(cube_review SHARED review.cpp "${FITTER}/tools/opencv-pnp.cpp"
  "${QUICKJS}/quickjs.c" "${QUICKJS}/cutils.c" "${QUICKJS}/dtoa.c" "${QUICKJS}/libregexp.c" "${QUICKJS}/libunicode.c")
add_dependencies(cube_review fit_rust review_cv)
# ncnn is built without exceptions. The JNI boundary translates C++ failures into Java errors.
set_source_files_properties(review.cpp "${FITTER}/tools/opencv-pnp.cpp" PROPERTIES COMPILE_OPTIONS "-fexceptions;-frtti")
target_compile_options(cube_review PRIVATE -O3 -ffp-contract=off)
target_compile_definitions(cube_review PRIVATE _GNU_SOURCE CONFIG_VERSION="2026-06-04")
target_include_directories(cube_review PRIVATE "${QUICKJS}" "${MOBILE}/ios/App/App")
target_link_libraries(cube_review PRIVATE "${archive}" opencv_geometry opencv_imgproc ncnn android log dl m)
