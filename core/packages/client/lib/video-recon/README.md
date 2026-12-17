# Video reconstruction engine

For local Blender training images and time-aligned synthetic solves, see the
[offline dataset generator](../../scripts/video-recon-data/README.md).
It uses a separately pinned Magic Stew training pipeline and leaves the browser
model and search tables unchanged.

The engine is imported from Magic Stew at
[04cf401](https://github.com/joongpa/magic-stew/tree/04cf40174a9f8c7f5dc26e5785b48cb883ab9f1d).
The trim strip also uses the ordered timestamp decoding approach from
[2db987e](https://github.com/joongpa/magic-stew/blob/2db987e97769464327a7f714dc49737f99e686ae/web/src/lib/trim-preview.worker.ts).
It requests ten midpoint thumbnails in one pass. Frame stepping and cropping
still use full-resolution source frames. The detector and search pins are unchanged.
`engine/` contains the browser workers, media pipeline, pose and search adapters,
and replay math from upstream `web/src/lib/`. `pose-fitter/` contains the matching
Rust crate, WASM host, OpenCV wrapper and notices. The CubeRoot credits live at
[/credits](https://cuberoot.me/credits).

The pinned source revision does not declare a repository-wide license. The
[author's weights repository](https://huggingface.co/joongpa/you-only-cube-once)
labels its two PyTorch checkpoints MIT. The browser runs the separately
published ONNX exports from Magic Stew's `docs/models/`. The hashes below
identify the assets used by this integration. The CPU pipeline includes CubeRoot’s replay cleanup changes.

| Asset | SHA-256 |
| --- | --- |
| Cube bounding-box ONNX | `eb8735b0c9b90b6eb2c8612681ad005bbdcc003b0f8c2a2f35d632e7eef17382` |
| Cube pose ONNX | `1a86b6967d44313662a8d4dc784fd638634f0949c724dc9fdc4830cff06d91aa` |
| CPU pipeline WASM | `89a1a74fbf5dff34993b99e98178f0b79b29b327cd3bcd6bd99782eb44bacaf8` |
| OpenCV PnP WASM | `83e9da3fbae4564ded4fb316d4853892e407979ac18881bb09f1c4edc9f8d96b` |

The maintainer confirmed on 2026-12-12 that permission for the source and
ONNX exports covers website use and server-side inference. Retain the
upstream [numerical algorithm notices](pose-fitter/THIRD_PARTY.md)
and [OpenCV notices](pose-fitter/vendor/opencv/README.md).

The Next development and production build commands compile the five worker
entries using `core/scripts/build-video-recon-workers.mjs`. Worker bundles are
generated into `public/vendor/video-recon/workers/`. The same build step copies
the pinned ONNX Runtime distribution into `public/vendor/video-recon/runtime/`.
The model weights use the upstream manifest. The pose manifest selects the current CPU pipeline build.
The original CubeRoot opening-grip fix now lives in `engine/cube-orientation.ts`.

Open `/frame-count?mode=detector` for file reconstruction or `/frame-count?mode=record`
to record from a camera. Use the camera icon in `/timer` to capture a timed solve.
The retired `/video-recon` route returns HTTP 404.
Next serves COOP/COEP on `/frame-count` and COEP/CORP on the worker assets. The existing
nginx proxy passes those Next headers through on the self-hosted line.
The production video tool installs a route-scoped offline service worker. It
warms the anonymous page shell and runtime, then caches each model on first use.
Uploaded frames and camera video are processed in the browser.

Each completed file review logs one `[video-recon]` JSON record and dispatches
`cuberoot:video-recon-result` on `window`. The event detail and the diagnostic
download share the summary in `engine/review-diagnostic.ts`. The download also
includes individual issue timestamps, reasons and zero-based sample indices.
These records stay local. They exclude media, filenames, raw exceptions, scrambles
and move sequences.

The iOS and Android local review bridges pass this same summary in the
rejected call's `data` field. Diagnostic times refer to the original video,
including when a clip starts after zero. Failed reviews remain editable.
When the native search stops at its memory limit, the summary also records
the search budget in MiB, the prepared frame count and whether the search
was verifying inferred moves. Both directions release inactive transition
caches during verification without discarding search nodes.

For `support_gap`, each entry in `opening.rejections` describes the first check
that failed for one candidate. `from_ms` and `at_ms` bound the gap on the source
timeline. The `skipped` counts describe intervening observations for that candidate.
Do not sum them across candidates. An `unconfirmed_view` has a pose but lacks
independent sticker confirmation. It does not establish a dropped video frame.

When the dense search reports a support gap, a retry can combine partial
views during a turn. It requires at least three consecutive clear samples
within 120 ms, eight unambiguous matches per sample and twelve distinct
physical stickers in total. The 500 ms limit applies between confirmed
intervals. Each interval begins at the first sample of the shortest qualifying
sequence and ends at its last sample. The opening and finish checks stay unchanged.
The inferred moves must also match an independent bidirectional search
over the complete original timeline.

The file review option `skip_failed_spans` is experimental and off by default.
It applies to video-only scramble inference. If all rejected candidates identify
the same support gap, retry without its interior frames (at least two), retaining
both boundary frames. Repeat for further unanimous gaps within the original
search budget. Only this inference pass shortens the clock. A successful retry
must also match a bidirectional search on the full original timeline. The UI
uses those full-frame steps and logs `skippedSpans` with original boundary times
and counts. Other failures retain the existing sampling fallback.

The details dialog is available independently of the retry setting. `problemSpans`
includes unconfirmed intervals from the original pass, including later gaps
after the first rejection. `issueCount` counts distinct flagged samples, including
missing and uncertain poses. A flag alone does not imply that a frame was skipped.
Boundary observations stay in the analysis. Use timestamps to locate samples
in the original file because sampling is capped at 30 fps. The cap selects
source timestamps only. During file analysis the decoder, detector and bounded
fitting queue set the processing rate. Review playback uses the media clock.

## File review benchmark

Use the five MP4s in `~/Sync/test/video-recon/L连允之/` in numerical order
(1 4.11, 2 3.61, 3 4.55, 4 4.63, 5 4.00). Keep the videos outside Git.
Use only these five attempts. Match them by attempt number to round 2 on
[the Deqing Winter 2026 reconstruction page](/zh/recon/3078-yunzhi-lian-3-3-deqing-winter-2026-2)
(3078, 3081, 3080, 3082, 3083). Use the published scrambles and solutions
only for scoring after inference.
Use one ready detector page, full clips, blank scramble, hand skeleton on
and Skip problem frames on. Start immediately after selection. Replace each
file only after the previous result appears. Record the device, browser,
build, pipeline hash and number of passes with the local results in
`.local-data/recon-benchmarks/lian-yunzhi/` at the repository root.

Compare `elapsed.totalMs` from local file selection through the rendered
analysis, including time spent selecting the range. `elapsed.processingMs`
starts at the Start button. Report incomplete runs separately. Check the
sample counts, inferred scramble, ordered moves with source timestamps and
orientation, and flagged samples alongside speed. A solved status or matching
move count alone cannot establish parity. Compare repeated runs on the same
machine and report concurrent workloads if timings vary. `analysisProfile`
sums newly processed observations only. Detector round trips include model
calls and can overlap pose fitting. Do not add these counters to wall time.

To rebuild the numerical pipeline, install the Rust
`wasm32-unknown-unknown` target, CMake, Ninja and Emscripten 4.0.20. From the
`pose-fitter/` directory:

```sh
node tools/build-opencv-wasm.mjs --source "$OPENCV_SOURCE"
cargo build --release --locked --features cpu-pipeline --target wasm32-unknown-unknown --lib
```

Use OpenCV 5.0.0 for `OPENCV_SOURCE`. Copy the release WASM, the OpenCV module
and WASM, and their matching geometry into `public/vendor/video-recon/pose/`.
Update the content-hash filenames and `pipeline.json` together. Keep the
numerical and OpenCV notices with the distributed assets.
