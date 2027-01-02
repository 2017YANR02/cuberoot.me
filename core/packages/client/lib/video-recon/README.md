# Video reconstruction engine

Use the [offline data tools](../../scripts/video-recon-data/README.md) for
time-aligned synthetic solves. Video reconstruction uses Rust, TypeScript
and pinned native modules. Do not run Python, including through a build
tool, a training environment or an upstream binding generator.

## Multi-event video review

The checked-in `multi/` engine accepts `222`, `333`, `444`, `555`, `666`, `777`,
`minx`, `pyram`, `skewb`, `sq1` and `fto`. Clock is intentionally excluded from
this video-review path. It supports a supplied scramble and video-only recovery
as separate modes. The latter must keep uncertain intervals and partial suffixes
visible instead of inventing moves. Square-1 has a dedicated slice state and
FTO has its own pose, silhouette and motion stages.

For 4x4 through 7x7, both the video tool and the submission dialog start
[one browser worker per review](multi/client.ts), including retries in development.
The worker uses the full frame for localization and reads turns from crops that
follow the cube. The [shared reader](../../scripts/video-recon-data/four/README.md)
uses Rust/WASM. The [local review CLI](../../scripts/video-recon-data/review-local.mts)
loads the same worker in an isolated browser. It checks the approved camera,
input and time interval before scheduling and before opening the recording.
The shared [Rust kernel](pose-fitter/kernel/src/lib.rs) implements state
permutations and the camera ABI. Its [generic search](pose-fitter/kernel/src/beam.rs)
scores forward and reverse moves, keeps stable tie ordering, and deduplicates
the next states. Puzzle geometry supplies legal moves, including the Square-1
slice constraint. The browser and frozen benchmark use the same kernel bytes.
The 3x3 pose fitter, high-order readers and event-specific trackers retain
their own search strategies.

The grid search projects every legal outer, wide and inner
layer candidate onto the reduced boundary model. The selected sequence is then
replayed on the full NxN sticker state before it can be reported as a completed
review. This keeps wide-layer notation available during search while rejecting a
boundary-only path that cannot restore the complete puzzle.

The reviewed exports are pinned by
`packages/client/scripts/video-recon-data/freeze-models.mts`. Run it with
`--check` before changing a model. The multi worker is rebuilt with
`core/scripts/build-video-recon-workers.mjs`. Offline evidence and conservative
per-event results are kept under the repository-root
`.local-data/recon-multievent/20261228/` directory.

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
| CPU pipeline WASM | `ce2ccf506724912d65d3743b45ae6c2838437528ee17f5636a16359776dd2859` |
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

The iOS and Android local review bridges return the summary in `diagnostic`
on success and in the rejected call's `data` field on failure. Export it
from the result actions or from Diagnostics on a failed review. All times
refer to the original video, including when a clip starts after zero.

For `opening_support`, the first candidate's `at_ms` marks its first inferred
turn. An opening mismatch alone cannot identify when filming started or
which turn caused the divergence. The initial dense search records up to
1,800 frame checks for one candidate, with sticker counts and clock times.
A retry may propose a solution by resampling a single uncertain turn between
conflicts and stable matches. The full timeline must independently verify
the same turns. The log retains the initial evidence in `initialOpening`
on recovery or `opening` on failure, with pass summaries in `attempts`.

Failed reviews remain editable. The player can seek through a provisional
suffix (`partial_review` in the search result, `partial` in local bridge data).
The suffix ends at the solved anchor and requires consistent cube states
across the retained candidates and nearby visual matches. It is excluded
from diagnostic summaries, completed solutions and timer history.

### Replaying a mobile report

Select **Export replay log** before closing or retrying. The app keeps a
private temporary file for the current clip. Only the user's export action
opens the system file picker or share sheet. The full JSON includes the
scramble, candidate moves, numeric detector observations, the fitted frame
banks used for search, resolved settings, native result and UI report.
The file excludes video, audio, account identifiers and original filenames.
The smaller **Export summary** action omits the replay inputs and moves.

Keep replay files out of Git. From `pose-fitter/`, run the following command
with local paths to the exported JSON and a separate output file.

```sh
cargo run --locked --release --bin move-search-benchmark -- "$INPUT" "$OUTPUT" batch 128
```

Check that `frameCount` matches the number of `frames`. Compare the
output's `result` to the log's `native.search` before evaluating a fix.
Look at `search_attempts`, the failed checks, timestamps and the selected
turns. The full input timeline uses milliseconds. On camera-cache runs,
`observations` may mix repairs and cached predictions, so use the final
ordered `frames` for search. A missing native result or interrupted search
does not establish a move error. A different machine cannot reproduce
device resource pressure or image detection from these inputs. A video
may still be required to investigate decoding, pixels or a missed detection.

In an iOS Debug build, place a local copy at `tmp/review-probe.mov` in the
app data container and launch with `CUBEROOT_REVIEW_PROBE=1` to run a
file review without saving a solve. For Simulator, use the
`SIMCTL_CHILD_` prefix on the launch variable. The sandbox files
`tmp/review-probe.mov.review.json` (replay) and `tmp/review-probe.json`
(including notation) are private debugging data. Keep them local and
remove these temporary copies after inspection.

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

The standalone file review option `skip_failed_spans` is off by default.
Timer, submission and installed local review enable it for missing scrambles.
Only the inferred search discounts orange read as yellow and blue/green
confusion. Known scrambles and independent full replay keep the original costs.
If a strict majority of rejected candidates report overlapping support gaps,
retry without the longest shared interior (at least two frames), retaining
both boundary frames. Repeat for further supported gaps within the original
search budget. The retry retains up to 500 ms between the boundary frames,
with at most 270 degrees of travel across that gap. The ordinary video-only
limit remains 180 degrees. Only this inference pass shortens the clock. A successful retry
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

## Offline video checks

From `core/`, run `pnpm --filter @cuberoot/client test:video-recon` after
installing the workspace and caching the pinned Cargo dependencies. This
runs the browser-side unit tests, Rust search tests and CPU parity fixtures
without uploading media or downloading weights.

`video-known-orientation` reports hits for the opening grip, whole-cube
rotation, wide turn and single-frame slice, each with the same denominator
of 24 rigid orientations. Each track contains one expected action of each
type. The `video-gap-recovery` cases use 24 synthetic observations and
require a second search over all original frames. The half turn and two-
and three-turn sequences isolate motion limits with one candidate branch.
A separate two-turn sequence exercises the three-branch setting. Recovery
requires majority support for a common interval. Camera retries, equal-frame caption
boundaries and edited MP4 timestamps are separate regression checks.
These controlled inputs measure the individual stages. Use the real clips
below to assess end-to-end reconstruction.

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

Build the numerical pipeline from `pose-fitter/` with the Rust
`wasm32-unknown-unknown` target installed.

```sh
cargo build --release --locked --features cpu-pipeline --target wasm32-unknown-unknown --lib
```

Keep the matching geometry and prebuilt OpenCV 5.0.0 camera module under
`public/vendor/video-recon/pose/`. Update the content-hash filenames and
`pipeline.json` together. The worker build verifies the pinned OpenCV files.
Keep the numerical and OpenCV notices with the distributed assets.
