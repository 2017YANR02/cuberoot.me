# Affected CI and web release checks

Five Vitest shards run in parallel. The first also runs the isolated Cross tests. Formula geometry runs in Chromium for relevant inputs and during full checks. The shard count and retry names come from `affected-jobs.cjs`.

On a main push, the page-only shortcut requires the immediately preceding commit to have passed Web checks and all shard baselines to agree. Only edits to existing page entries, local component views and styles in the listed routes qualify. The selector supplies a fixed list of six unrelated geometry, hook and cross training tests to omit. The job summary names these files and the baseline. Shared code, configuration, structural changes, unrecognized inputs, PRs, weekly and manual full runs keep the complete fast suite when scheduled. The weekly run also checks live data.

Vitest filters before assigning shards. If an incremental run fails, the next push repeats all five without exclusions. A partial retry of a regular full run keeps the original denominator. Keep the step name `Select page-only checks` synchronized with the history reader.

Broader business-group selection remains in shadow mode. Collect evidence across groups and structural changes before allowing it to skip tests.

## Local push checks

Run `pnpm check:push --dry-run` from `core/` to inspect the plan. With the existing `core.hooksPath=.githooks`, a main commit starts background verification after a three-second pause. The main push hook takes both revisions from Git, waits for an in-flight check, or runs it in the foreground. A failed background run creates no success receipt and a foreground retry prints the errors. These hooks never commit, push or modify a remote.

A successful clean check can be reused for 15 minutes for the same two commits, Node version, OS, architecture and dependency installation timestamp. Changed inputs or partial CLI flags cannot create a reusable receipt. Uncommitted changes overlapping outgoing files block verification. Unrelated edits remain in place and disable reuse. Normal type checks and tests read the current checkout, so CI still has to verify a clean checkout. Temporary receipts live in `.tmp/cache/check-push/`.

The planner shares Web, API and mini program patterns with CI. It adds file-reading contracts to import tracing, checks top-level Next directives, rebuilds changed workspace dependencies before consumers and runs Knip on script moves. A changed test file is itself a target. Filename matches intentionally over-select in ambiguous cases. Dynamically constructed paths and runtime-only dependencies can still escape detection. Keep the CI checks independent of local receipts, including the slow and browser jobs.

After cheap checks pass, changes to build configuration, dependency pins, top-level layouts or shared source structure also run the production build from a Git archive of the commit. The archive has its own offline frozen install in `.tmp/scratch/` and is discarded after the check. The running dev server and its build outputs are untouched. A missing offline dependency requires restoring the pinned dependencies in the normal checkout.

Only the isolated build can reuse a success for 15 minutes despite unrelated edits. It uses the full outgoing commit, pnpm version, Node environment, dependency timestamp and build settings. The archive contains no loose files. The hook still reruns checkout-based checks, and neither local receipt affects CI.

Vercel runs `next build --webpack` with one compiler worker at a time on the 8 GiB builder. Keep compilation and page generation in the same invocation so Next finalizes the proxy output once. The build omits server maps, server minification, Webpack caching and module concatenation to reduce peak memory. Browser bundles remain minified. The homepage prerender check, native TypeScript check and assistant index still run after Next. Development and the standalone deployment use Turbopack. Read the cumulative container peak in the deployment log after Next and each type check. This includes the filesystem cache and other processes.

On Vercel, run the application and test TypeScript programs sequentially so each releases its heap before the next stage. Both extend the normal client config. The application keeps Next's generated route types, and the tests also check the application modules they import. Keep their combined root files identical to the normal config. The Go memory limit applies to tsgo and is a soft target. Local development and standalone builds keep the single full check.

## Single sources

- Workspace dependencies come from existing package manifests and `resolve-workspace-path.mjs`.
- `client-test-plan.ts` owns business grouping and conservative fallbacks. Vitest `list --filesOnly --json` supplies the actual test inventory; there is no second test discovery engine. A literal relative or `@/` reference to a changed file adds the referencing test group, even for direct source reads. This cannot detect every indirect dependency or constructed path. Unknown tests stay in the common group. Shared, unknown, new, removed and renamed inputs or unreadable test sources select everything.
- Main pushes compare each core domain, client shard, analyzer, mobile, desktop UI and desktop compiler with its own verified revision. Conditional integration steps carry their domain in parentheses in their Actions step names. A failed mobile run can reuse the Web result from the same push. Missing history enables all automatic checks for the affected platform. PRs compare against their base. Input paths live in `affected-paths.json`.
- Pushes and PRs keep the shared tests, web bundles, affected Capacitor sync and desktop `cargo check --tests --locked`. Weekly checks skip the desktop compiler. Only a manual Test run with `scope=all` runs the full Android signing checks and Tauri release compilation.
- In CubeRoot Dev, choose a target in 设备 for daily previews. The launcher checks the installed build and rebuilds only when needed. The stop control cancels that launch. 设备 → 导出测试包 is optional and creates standalone files without installing them. Local exports and previews use the same resource locks. Android and Windows exports use `manual_app_build.yml` on GitHub main and retain artifacts for seven days. CI/CD shows checks and links to App Store Connect and the website release admin. Opening the links does not submit a release.
- `build:ci` in `core/turbo.json` reuses the five existing library build scripts and caches `dist` plus TypeScript build info. `build:deps` selects the client's dependency closure. No native WASM build is added. Root TypeScript settings, Node version and generated stack-kernel inputs participate in hashing. GitHub caches the local Turbo cache; a remote cache service is not required.
- Client tests run through Turbo with caching disabled: fixtures read outside package boundaries, live-data checks and environment dependencies are not yet modeled as deterministic cache inputs.

## Evidence and validation

From `core/`:

```sh
node --test scripts/ci/*.test.ts
pnpm --filter @cuberoot/client exec vitest run tests/workflow-path-contract.test.ts
```

CI saves each inventory, candidate plan and actual JSON result in `.local-data/ci/`, uploaded as `client-selection-<shard>`. Each shard compares with `--partial`; the audit job merges all shard results and checks coverage of the scheduled inventory. Vitest 4's `list` does not narrow its inventory with `--shard`, so a partial comparison alone must never count as full coverage. Aggregation rejects mismatched plans/SHAs, unknown result files, missing results and failures the candidate selection would have missed. The candidate selection does not suppress existing test failures.

Reconstruction regressions still block on a failed test. If publishing their history fails, CI keeps a retry copy for up to 90 days. A separate daily job resends pending reports and removes each retry copy after acknowledgement. The API deduplicates reports by ID. The full Knip scan runs weekly.

Before enforcing business-group selection, review representative CI artifacts for each group, exercise shared/config/new/deleted paths and compare the union of full shards. Keep weekly full execution, conservative fallbacks and explicit run/skip reasons after enforcement. A successful small local fixture is not evidence that the entire library is safe to narrow.

## Production release boundary

Each main push gets an independent Test run. A later push may only affect an Apple script and have no replacement Web deployment. PR checks on the same ref still supersede each other. Deploy Next keeps its serial queue and never interrupts a running server swap. GitHub API timeouts and transient HTTP failures get up to two retries within the existing deadline. Failed checks are final for that attempt. The deploy log links to the failed prerequisite and client shard summaries include focused Vitest commands.

`Web checks` aggregates core integration, the selected client shards and the affected analyzer. The shadow comparison is advisory and runs when all shards are scheduled. Mobile and desktop jobs are outside this gate. Only a push to `main` publishes this check name. PR, scheduled and manual runs use `Web audit`: Vercel keys GitHub checks by name, so a later live-data audit must neither block nor approve the same commit's release. The audit still reports its real result; a manual `scope: core` run still skips this incomplete web verification.

`deploy_next.yml` builds in parallel, then invokes `wait-web-checks.ts` before SSH/upload. It accepts only the current attempt of the latest `test.yml` push/main run for the exact deployment SHA. Missing, failed, cancelled or ambiguous checks and API errors fail closed. A rerun of the failed check may require rerunning the deployment; manual deployment does not bypass verification.

Vercel's ignored-build command uses the same frontend input paths. Before skipping an unchanged frontend, it also verifies the previous deployment SHA against the latest exact main/push Test attempt using the shared Web-check selector. Failed, pending, missing or ambiguous checks, incomplete inventories and GitHub API errors cause a build. This prevents an API-only repair from hiding frontend changes whose previous deployment was blocked by Web checks. The command remains Node-only and works before dependency installation.

Vercel's Git deployment is independent of this workflow. On 2026-11-16, project `cube-root/cuberoot-me` was configured and read back with exactly one **Deployment Check**: GitHub's `Web checks`, **Blocking** in Production, with automatic production domain assignment enabled. Configuration lives in Vercel, not `vercel.json`; repository changes alone do not enable it. Vercel holds a new production deployment until this check passes, then assigns its production domains. Keep the check name stable and do not add the separate `Web audit` or duplicate Vercel lint/typecheck jobs. After changing this contract or the project setting, verify both a passing deployment and a failing check that leaves the current production domains in place; never use Force Promote to validate the gate.

- [Vercel project setting](https://vercel.com/cube-root/cuberoot-me/settings/build-and-deployment#deployment-checks)
- [Official Deployment Checks documentation](https://vercel.com/docs/deployment-checks)
