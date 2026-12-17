// Physical iOS live previews only. Cargo has already checked the Rust inputs.
// Keep release builds and standalone Xcode builds on the normal build phase.
import { execFileSync } from 'node:child_process';
import { copyFileSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { previewDigest } from '../../../scripts/mobile-ios-preview-cache.mjs';

const { SRCROOT, DERIVED_FILE_DIR, SDKROOT, SDK_PRODUCT_BUILD_VERSION, XCODE_PRODUCT_BUILD_VERSION,
  CUBEROOT_PREVIEW_WEIGHTS } = process.env;
const mobile = resolve(SRCROOT, '../..');
const fitter = resolve(mobile, '../../packages/client/lib/video-recon/pose-fitter');
const native = join(DERIVED_FILE_DIR, 'review-native');
const models = join(DERIVED_FILE_DIR, 'ReviewModels');
const stamp = join(native, 'live.sha256');
const script = join(mobile, 'scripts/build-ios-review.sh');
const names = ['ReviewBBox', 'ReviewPose'];
const modelPackage = name => join(SRCROOT, 'App', name + '.mlpackage');

// OpenCV is a pinned archive verified by build-review-cv.sh. Check the
// outputs too, since Xcode can prune or replace individual artifacts.
const inputs = () => previewDigest([script, import.meta.filename, join(mobile, 'scripts/build-review-cv.sh'),
  join(SRCROOT, 'App/ReviewKernels.cpp'), join(SRCROOT, 'App/ReviewKernels.h'),
  join(fitter, 'tools/opencv-pnp.cpp'), join(fitter, 'target/aarch64-apple-ios/release/libcube_pose_fitter.a'),
  ...names.map(modelPackage)], [SDKROOT, SDK_PRODUCT_BUILD_VERSION, XCODE_PRODUCT_BUILD_VERSION]);
const outputs = () => previewDigest([join(native, 'libReview.a'), models]);
const before = inputs();
const current = statSync(stamp, { throwIfNoEntry: false }) && readFileSync(stamp, 'utf8') === before + outputs();
if (current) console.log('Reusing verified iOS preview kernels and models.');
else execFileSync('/bin/sh', [script, '--native'], { stdio: 'inherit' });

// Changing phones only changes which weights need packaging. The compiler
// already compared the originals with the compiled model byte for byte.
const cached = new Set(CUBEROOT_PREVIEW_WEIGHTS.split(','));
let changed = false;
for (const name of names) {
  const digest = readFileSync(join(models, name + '.sha256'), 'utf8').trim();
  const source = join(modelPackage(name), 'Data/com.apple.CoreML/weights/weight.bin');
  const path = join(models, name + '.mlmodelc/weights/weight.bin');
  const omit = cached.has(`Preview-${name}-${digest}.bin:${statSync(source).size}`);
  const present = !!statSync(path, { throwIfNoEntry: false });
  if (omit && present) unlinkSync(path);
  else if (!omit && !present) copyFileSync(source, path);
  else continue;
  changed = true;
}
if ((!current || changed) && before === inputs()) writeFileSync(stamp, before + outputs());
