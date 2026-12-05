#!/bin/sh
# Build an opt-in arm64 debug APK with pose operator timestamps.
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
mobile=$(cd "$here/../.." && pwd)
repo=$(git -C "$mobile" rev-parse --show-toplevel)
work="$repo/.tmp/scratch/android-pose-profile"
src="$work/ncnn"
tag=20261020
commit=7e36d25cb153092ba87a60530455c7376fedf452
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}
ndk="$sdk/ndk/28.2.13676358"
cmake="$sdk/cmake/3.22.1/bin/cmake"
buildtools="$sdk/build-tools/36.0.0"
key=${ANDROID_DEBUG_KEYSTORE:-$HOME/.android/debug.keystore}

mkdir -p "$work"
if [ ! -d "$src" ]; then
  git clone --depth 1 --branch "$tag" --recurse-submodules --shallow-submodules https://github.com/Tencent/ncnn.git "$src"
fi
if [ "$(git -C "$src" rev-parse HEAD)" != "$commit" ]; then
  echo "Unexpected ncnn checkout in $src" >&2
  exit 1
fi
patch="$here/ncnn-$tag.patch"
if ! git -C "$src" apply --reverse --check "$patch" 2>/dev/null; then
  git -C "$src" apply --check "$patch"
  git -C "$src" apply "$patch"
fi
"$cmake" -S "$src" -B "$work/build" -G Ninja \
  -DCMAKE_MAKE_PROGRAM="$sdk/cmake/3.22.1/bin/ninja" \
  -DCMAKE_TOOLCHAIN_FILE="$ndk/build/cmake/android.toolchain.cmake" \
  -DANDROID_ABI=arm64-v8a -DANDROID_PLATFORM=android-21 \
  -DANDROID_USE_LEGACY_TOOLCHAIN_FILE=OFF -DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON \
  -DCMAKE_BUILD_TYPE=Release -DNCNN_BENCHMARK=ON -DNCNN_BUILD_BENCHMARK=OFF \
  -DNCNN_BUILD_EXAMPLES=OFF -DNCNN_BUILD_TOOLS=OFF -DNCNN_VULKAN=ON -DNCNN_SHARED_LIB=ON
"$cmake" --build "$work/build" --target ncnn -j 6
(cd "$mobile/android" && ./gradlew :app:assembleDebug -PmobileDistribution=play -Pandroid.injected.build.abi=arm64-v8a --max-workers=2)
# Only the diagnostic copy gets the rebuilt inference runtime.
stage=$(mktemp -d "$work/package.XXXXXX")
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage/lib/arm64-v8a"
cp "$work/build/src/libncnn.so" "$stage/lib/arm64-v8a/"
cp "$mobile/android/app/build/intermediates/apk/debug/app-debug.apk" "$stage/raw.apk"
(cd "$stage" && zip -q -d raw.apk lib/arm64-v8a/libncnn.so && zip -q -0 raw.apk lib/arm64-v8a/libncnn.so)
"$buildtools/zipalign" -f -P 16 4 "$stage/raw.apk" "$stage/aligned.apk"
"$buildtools/apksigner" sign --v4-signing-enabled false --ks "$key" --ks-key-alias androiddebugkey \
  --ks-pass pass:android --out "$stage/pose-profile.apk" "$stage/aligned.apk"
mv "$stage/pose-profile.apk" "$work/pose-profile.apk"
echo "$work/pose-profile.apk"
