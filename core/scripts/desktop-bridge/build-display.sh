#!/bin/zsh
set -eu
out="${1:A}"
cd "${0:A:h}"
jpeg=$(brew --prefix jpeg-turbo)
z=$(brew --prefix libdeflate)
clang -fobjc-arc -O3 -Wall display.m -I"$jpeg/include" -I"$z/include" "$jpeg/lib/libturbojpeg.a" "$z/lib/libdeflate.a" -framework ApplicationServices -framework AppKit -framework ScreenCaptureKit -framework CoreMedia -framework CoreVideo -framework CoreGraphics -o "$out"
