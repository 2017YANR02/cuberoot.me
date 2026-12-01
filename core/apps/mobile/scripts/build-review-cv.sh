#!/bin/sh
# Build the same OpenCV camera kernels for the selected Apple SDK/architecture.
set -eu
cache=$1
sdk=$2
arch=$3
out=$4
source="$cache/opencv-5.0.0"
if [ ! -f "$source/CMakeLists.txt" ]; then
  mkdir -p "$cache"
  staging=$(mktemp -d "$cache/source.XXXXXXXX")
  trap 'rm -rf "$staging"' EXIT
  curl -fLsS --retry 3 https://codeload.github.com/opencv/opencv/tar.gz/refs/tags/5.0.0 -o "$staging/source.tgz"
  echo "b0528f5a1d379d59d4701cb28c36e22214cc51cf64594e5b56f2d3e6c0233095  $staging/source.tgz" | shasum -a 256 -c -
  tar xzf "$staging/source.tgz" -C "$staging"
  mv "$staging/opencv-5.0.0" "$cache/"
fi
cmake -S "$source" -B "$out" -DCMAKE_SYSTEM_NAME=iOS \
  -DCMAKE_OSX_SYSROOT="$(xcrun --sdk "$sdk" --show-sdk-path)" -DCMAKE_OSX_ARCHITECTURES="$arch" \
  -DCMAKE_OSX_DEPLOYMENT_TARGET=15.0 -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_TRY_COMPILE_TARGET_TYPE=STATIC_LIBRARY -DCMAKE_POLICY_VERSION_MINIMUM=3.5 \
  -DBUILD_LIST=core,geometry,imgproc -DBUILD_SHARED_LIBS=OFF -DBUILD_TESTS=OFF \
  -DBUILD_PERF_TESTS=OFF -DBUILD_EXAMPLES=OFF -DBUILD_opencv_apps=OFF -DBUILD_OBJC=OFF \
  -DWITH_IPP=OFF -DWITH_LAPACK=OFF -DWITH_EIGEN=OFF -DWITH_OPENCL=OFF -DWITH_ITT=OFF \
  -DWITH_PTHREADS_PF=OFF -DCV_ENABLE_INTRINSICS=OFF -DCMAKE_CXX_FLAGS=-ffp-contract=off
cmake --build "$out" --target opencv_geometry opencv_imgproc --parallel 6
