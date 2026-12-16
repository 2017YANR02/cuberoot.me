# YUBI GUI in CubeRoot

[Masato Fujiwara (ms3bf)](https://github.com/ms3bf) created [YUBI GUI](https://github.com/ms3bf/yubi-gui).
The source snapshot in [yubi-gui](./yubi-gui) is the complete tree at
[fa88b5cea35965212f2115658e3fb3b9014fbe90](https://github.com/ms3bf/yubi-gui/commit/fa88b5cea35965212f2115658e3fb3b9014fbe90).
Keep its [MIT license](./yubi-gui/LICENSE) and [third-party notices](./yubi-gui/THIRD_PARTY_NOTICES.md).

The original ten commits are preserved under the local Git ref
`refs/remotes/yubi-gui/main`. A directory copy alone does not attach them
to the site's branch. When recording the integration, keep the pinned
commit as a second parent of the import merge. Keep the CubeRoot tree,
including the scoped vendor directory, as the merge result. Preserve the
author, dates and IDs of the upstream commits. Do not squash that merge.

## Runtime

Run `node vendor/sync-yubi.mjs` from the repository root after changing the
source snapshot. The script copies runtime dependencies to
`core/packages/client/public/yubi-gui`, scopes the original asset paths and
resolves the viewer's Three.js imports. Check for obsolete generated files
when updating releases. The client serves only the runtime, media and notices.
Model inference runs locally. Clip and model integrity checks remain enabled.

The generator also extracts the non-UI functions for scheduling, notation,
reconstruction, sharing, saved data, cases and the action atlas from the
pinned scripts. It checks the boundaries of each extracted section. When
upgrading, review these sections against the new UI and exercise the real
WASM tests. Keep feature changes in the CubeRoot adapter. The original HTML
and its document-level listeners are never mounted by the site.

## Integration

New UI components, state, playback and model adapters are written in TypeScript
and TSX. The source snapshot keeps the author’s JavaScript and Rust. The
Node.js sync script generates browser modules from this pinned version.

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
`node --test --test-concurrency=1 vendor/yubi-gui/test/*.test.mjs`.
These cover the original engines, exact paths for all 963 recordings, 286
placements, legal colors, edits and reconstruction. Use the
[acceptance tracker](../docs/product/cubing/fingertricks-yubi-tracker.md)
for the UI walkthrough and limits of the playback checks.
