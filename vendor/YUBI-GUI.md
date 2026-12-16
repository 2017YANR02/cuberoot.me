# YUBI GUI in CubeRoot

[Masato Fujiwara (ms3bf)](https://github.com/ms3bf) created [YUBI GUI](https://github.com/ms3bf/yubi-gui).
CubeRoot imported the full tree at
[fa88b5cea35965212f2115658e3fb3b9014fbe90](https://github.com/ms3bf/yubi-gui/commit/fa88b5cea35965212f2115658e3fb3b9014fbe90).
The local merge `28c1d354b4` keeps that commit as its second parent, with all ten original commits.
Use `git show 28c1d354b4:vendor/yubi-gui/app.js` to inspect the original JavaScript.
Keep the [MIT license](./yubi-gui/LICENSE) and [third-party notices](./yubi-gui/THIRD_PARTY_NOTICES.md).

## TypeScript source and build

Edit [yubi-gui](./yubi-gui) and the [sync script](./sync-yubi.mts). Use the repository's
Node version and the TypeScript and Three.js types already installed for `core/packages/client`.
Run these commands from the repository root.

```sh
node vendor/sync-yubi.mts
node vendor/sync-yubi.mts --check
```

The first command checks types, compiles the browser modules in memory, then updates changed
files under `core/packages/client/public/yubi-gui`. The second checks the same outputs without
writing. Both report stale files for review. The build checks the exports expected by the
CubeRoot workspace. The original engine and model integrity checks still run in the browser.

[Runtime](./yubi-gui/runtime.ts) and [workbench](./yubi-gui/workbench.ts) share the original
player, timing, notation, reconstruction, storage, sharing, case and atlas logic with the
standalone UI. The site loads the compiled JS modules by URL. It does not load the original
HTML or its document-level listeners. To inspect that UI separately, run
`node vendor/sync-yubi.mts --standalone` and serve `.tmp/scratch/yubi-gui-standalone/`
as the document root. Add `--check` to verify an existing standalone build.

All 31 authored scripts, including the original tests, and the inline startup script are now
TypeScript. The three bundled Three.js files and the wasm-bindgen loader remain JavaScript.
Regenerate the loader together with its Rust/WASM binary. Keep the browser-facing filenames,
model weights, clips and media intact when updating the sources.

## Integration

The [React workspace](../core/packages/client/app/%5Blang%5D/sim/fingertricks/Workspace.tsx)
has one header, file and settings dialogs, a case library, an atlas and
saved items. The default simulator still reads CubeRoot links. The YUBI modes
use the original Rust/WASM search, hand clips and scheduler. CubeRoot pins,
costs and hand rig stay independent. The source attribution, WCA player
link, MIT license and third-party notices are accessible from the workspace.

| Parameter | Meaning |
| --- | --- |
| `engine=cfop` or `engine=bld` | Choose the YUBI model. Omitting it keeps CubeRoot. |
| `ftLang=zh`, `en` or `ja` | Override the workspace language only. |
| `atlas=true` | Open the action atlas. Demonstrations specify start holds and exact paths, including preparation when needed. |
| `yp`, `yc`, `yl` | Original rank, recorded case and legacy YUBI locks. |
| `yEdit` | Search prefix, constraints and optional candidate order. |
| `yPath`, `yRecon` | Exact encoded actions or a segmented reconstruction with scramble, timing and optional fixed paths. The old `#y=` fragment is also accepted. |
| `cubeCompare=1` | Enable the upstream cube contact comparison view. |

Copying a path captures the selected actions, even after a different search
would have produced a new ranking. Multi-candidate JSON import also keeps a
tab-local copy for reload. The file dialog can resume the previous YUBI
practice. A matching session restores its current step. A bare CubeRoot URL
keeps the original simulator as the default. Saved items use browser storage. The new origin
cannot read an old site's browser storage. Export JSON there and import it
from the folder or saved items here. Keep the local backup until verified.

## Verification

From `core/packages/client`, run
`pnpm exec vitest run tests/fingertrick_yubi.test.ts tests/fingertrick_yubi_workbench.test.ts`.
From the repository root run
`node --test --test-concurrency=1 vendor/yubi-gui/test/*.test.ts`.
These cover the original engines, exact paths for all 963 recordings, 286
placements, legal colors, edits and reconstruction. Use the
[acceptance tracker](../docs/product/cubing/fingertricks-yubi-tracker.md)
for the UI walkthrough and limits of the playback checks.
