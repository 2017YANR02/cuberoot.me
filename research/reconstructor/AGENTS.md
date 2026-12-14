# AGENTS.md

This file provides guidance to Codex when working with code in this repository.

## What this is

A prototype computer-vision pipeline that reconstructs the move sequence of a Rubik's cube solve from video frames (a speedcuber solving on camera). Exploratory/calibration-stage code: the vision stage still hardcodes per-video pixel coordinates while the detection approach is being tuned.

The validated core, the reconstructor logic, and the parsers are now **TypeScript** (Node ESM, run via `pnpm`/`tsx`) under `src/`. The heavier CV grid-detector (`detect_cube.py`) and the MediaPipe hand-mask utilities remain **Python** — not yet ported (mediapipe has no clean Node story).

## Running scripts

### TypeScript (core pipeline)

- Install once: `pnpm install`. `tsx` runs `.ts` directly — no build step.
- `pnpm test` — the `node:test` suite. **This is the regression gate.** Covers the 54-sticker state machine (solved / identity / superflip / forward+inverse round-trip), the HSV color classifier + move-scoring, the B-face analysis, and the splits parser. Run after touching anything in `src/`.
- `pnpm recon [img1 img2]` — runs `determineMove` over hardcoded `(img1, img2, expected)` frame pairs from `frames/` and prints PASS/FAIL; pass two image paths to infer a single pair. Add calibration pairs to `TEST_CASES` in `src/cli/recon.ts`.
- `pnpm analyze-moves` — dumps each move's effect on the B-face (camera view) for calibration reference.
- `pnpm parse-all [files...]` — parses `videos/*.splits.txt` ground-truth logs.
- `pnpm typecheck` — `tsc --noEmit`.

Dependency build approval lives in `pnpm-workspace.yaml` (`allowBuilds: esbuild: true`) so `tsx`'s esbuild binary gets set up; without it `pnpm run` aborts on the ignored-build check.

### Python (unported CV scripts)

- Use the isolated Python 3.12 environment in [README.md](README.md). The scripts require the legacy `mp.solutions.hands` API.
- Keep videos, extracted frames and local outputs out of Git. Use a separate input copy for experiments to avoid overwriting an archived render.

## Architecture

### `src/cube-state.ts` — the validated core

A pure-TypeScript 54-sticker cube state machine, ported from an external C++ solver's `functions.cpp` (not in this repo — the permutation tables, move-alias expansions, and rotation face-maps are direct transcriptions of that solver's move tables, kept in sync manually). No runtime dependencies.

- Facelet indices: `U`=0-8, `R`=9-17, `F`=18-26, `D`=27-35, `L`=36-44, `B`=45-53.
- Colors: `U`=0 White, `R`=1 Red, `F`=2 Green, `D`=3 Yellow, `L`=4 Orange, `B`=5 Blue.
- `CubeState.apply(moveStr)` accepts full WCA notation in one string: basic/double/prime, wide (`u`/`Uw`), slices (`M`/`E`/`S`), whole-cube rotations (`x`/`y`/`z`) — rotations are resolved by remapping the *face indices* of subsequent moves rather than by permuting stickers, matching the original `ConvertScramble`/`AlgConvertRotation` logic.
- Everything downstream that needs "what would this move do" calls in here (`reconstructor.ts` brute-forces the 13 candidate moves through `CubeState` and scores them against observed pixel colors; `analyze-moves.ts` dumps each move's B-face effect).

### Vision pipeline (experimental, per-video calibrated)

- `src/reconstructor.ts` — pure logic, no image dependency: `classifyColor(hsv)` bins an HSV sample into one of 6 cube colors; `determineMove(observations)` brute-forces candidate moves through `CubeState` and returns the best-matching **user-facing** move label.
- `src/vision/hsv-sampler.ts` — the CV adapter: decodes PNG (`pngjs`), converts each pixel BGR→HSV the OpenCV way (H∈[0,180]), and averages small patches. `sampleFramePair(img1, img2)` yields the observations `determineMove` consumes. No OpenCV needed for this path — it reproduces `cv2.cvtColor` numerically (verified identical on the calibration frames).
- `detect_cube.py` (Python) — standalone cube-region/grid localizer meant to eventually replace the fixed-coordinate sampling above: motion-diff + HSV masking + contour filtering, MediaPipe hand masking, Harris corners + density heatmap + region growing. Writes many `frames/debug_*.png`. Still under iteration, not wired into the reconstructor.
- `extract_hand_mask.py` / `extract_hand_mask_video.py` (Python) — standalone MediaPipe hand-masking utilities (single image / full video).

### Camera ↔ solver coordinate mapping (non-obvious, load-bearing)

The camera looks at the solver's cube from the front, so the visible "back" face in solver-state terms (`B`, facelets 45-53) is the near/center face from the camera's perspective, and left/right are mirrored: solver `L` corresponds to the user's `R` and vice versa. This is why:
- `reconstructor.ts`'s `MOVE_MAP` swaps `L`↔`R` (and variants) before returning a move label.
- `SAMPLE_POINTS` notes read like `检测 L/L' (User R/R')` — the solver-face label and the user-facing label are deliberately different. Always read the "User"/"Solver" qualifiers rather than assuming a face letter means the same thing everywhere.

All per-face relative-coordinate sampling tables (in `src/reconstructor.ts`) are hand-calibrated for one specific camera framing and will not generalize to a different shot — that's precisely the gap `detect_cube.py` is trying to close.

### `src/parse-all.ts` — ground-truth splits parser

`src/parse-all.ts` is unrelated to the CV pipeline: it parses hand-transcribed move-sequence logs (`videos/*.splits.txt`, Chinese speedcubing "复盘"/reconstruction notation with fingering marks) into per-segment face-letter breakdowns, used as ground truth. No `.splits.txt` files are currently present in the repo, so its CLI has nothing to run against until you add them.

### Data directories

- `frames/`, `frames_new/origin/` — extracted video frames plus debug-image dumps. Gitignored.
- `videos/` — source `.mp4` recordings and their `*.splits.txt` transcripts consumed by `src/parse-all.ts`.
- `verification*.txt`, `verify_*.txt`, `output.txt` — captured stdout from ad hoc runs, kept as reference logs, not code.
