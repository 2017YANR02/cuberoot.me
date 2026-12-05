#!/bin/sh
set -eu
export PATH="$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
mobile="$SRCROOT/../.."
client="$mobile/../../packages/client"
fitter="$client/lib/video-recon/pose-fitter"
cache="$SRCROOT/../../../../../.local-data/native-video-review"
output="$DERIVED_FILE_DIR/review-native"
if ! command -v rustup >/dev/null 2>&1; then
  echo "error: 请先安装 rustup，再重新打开 CubeRoot Dev。" >&2
  exit 1
fi
mkdir -p "$output"
node "$client/scripts/build-native-review.mjs" "$DERIVED_FILE_DIR/Review.js"
features=native-review
if [ "${CONFIGURATION:-}" = Debug ]; then features=review-profile; fi
for arch in $ARCHS; do
  case "$PLATFORM_NAME:$arch" in
    iphoneos:arm64) triple=aarch64-apple-ios ;;
    iphonesimulator:arm64) triple=aarch64-apple-ios-sim ;;
    iphonesimulator:x86_64) triple=x86_64-apple-ios ;;
    *) echo "Unsupported native review target $PLATFORM_NAME/$arch" >&2; exit 1 ;;
  esac
  # rustup reuses the installed standard library when the target is already present.
  if ! rustup target add "$triple"; then
    echo "error: Rust 目标组件未就绪。请运行 rustup target add $triple 查看原因后重试。" >&2
    exit 1
  fi
  cv="$cache/$PLATFORM_NAME-$arch"
  sh "$mobile/scripts/build-review-cv.sh" "$cache" "$PLATFORM_NAME" "$arch" "$cv"
  cargo rustc --lib --manifest-path "$fitter/Cargo.toml" --release --locked --target "$triple" --features "$features" --crate-type staticlib
  src="$cache/opencv-5.0.0/modules"
  for file in "$fitter/tools/opencv-pnp.cpp" "$SRCROOT/App/ReviewKernels.cpp"; do
    xcrun --sdk "$PLATFORM_NAME" clang++ -isysroot "$SDKROOT" -arch "$arch" -std=c++17 -O3 -ffp-contract=off \
      -I"$cv" -I"$src/core/include" -I"$src/geometry/include" -I"$src/imgproc/include" -I"$src/flann/include" \
      -c "$file" -o "$output/$(basename "$file").o"
  done
  xcrun libtool -static -o "$output/$arch.a" "$output/opencv-pnp.cpp.o" "$output/ReviewKernels.cpp.o" \
    "$fitter/target/$triple/release/libcube_pose_fitter.a" "$cv"/lib/libopencv_*.a
done
set --
for arch in $ARCHS; do set -- "$@" "$output/$arch.a"; done
xcrun lipo -create "$@" -output "$output/libReview.a"
