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

# Keep the graph compiled for the target SDK. The signed app pins the exact
# weights and graph together. Debug builds remain self-contained.
models="$DERIVED_FILE_DIR/ReviewModels"
mkdir -p "$models"
for name in ReviewPose ReviewBBox; do
  package="$SRCROOT/App/$name.mlpackage"
  xcrun coremlcompiler compile "$package" "$models"
  graph="$models/$name.mlmodelc"
  weights="$graph/weights/weight.bin"
  cmp "$weights" "$package/Data/com.apple.CoreML/weights/weight.bin"
  shasum -a 256 "$weights" | cut -d' ' -f1 > "$models/$name.sha256"
  if [ "$CONFIGURATION" = Release ]; then
    # Publish and verify /tools/video-review/ios/review-<sha256>.bin on static.cuberoot.me
    # before updating these pins. Keep earlier files available for installed versions.
    case "$name" in
      ReviewBBox) hash=329d14708c844bc99545f013cde3040960b23938a0b5c380997977a3f6b61029 ;;
      ReviewPose) hash=08168cbb875955b76c32212c22f112034c6d168f6976f81c7f63ba5e372fc120 ;;
    esac
    if [ "$(cat "$models/$name.sha256")" != "$hash" ]; then
      echo "error: $name weights differ from the pinned download"
      exit 1
    fi
    rm "$weights"
  fi
done
