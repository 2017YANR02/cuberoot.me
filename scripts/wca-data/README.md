# WCA data Release

`wca-data-latest` holds the current search/Nemesizer archive and the published statistics snapshot. It is a mutable data channel, not a website software version. Other asset families sharing this transport are not managed by WCA cleanup.

Both the search index and the five snapshot probes use `fetchPublicStat` in `common.ts`. It identifies the publisher as `CubeRoot/1.0 (wca-stats)` when reading files back from the public static host. A bare Node request can receive 403 from the crawler filter. Keep the byte checks and rollback behavior intact. Run `node --test scripts/wca-data/release.test.ts` from the repository root to check all six requests offline. The statistics workflow runs this check before the full calculation. See the [first-party request rules](../../docs/operations/observability/traffic-defense.md#自有程序访问本站).

For a read-only public check, run `node scripts/wca-data/check-public.ts` from the repository root with the web client's Playwright and Chromium installed. Append the expected Update Stats run number to detect stale data. The check reads the public manifest, compares the bytes fetched by the personal record interval page with its published digest, and waits for visible table rows. It samples one page and does not publish or recalculate data.

Use this command for manual and AI checks. It shares the publisher's task label in a fresh browser context. Plain curl or default headless Chromium can trigger `403 crawl=bulk` even after successful publication. Check the request log before diagnosing a release failure. Keep real visitors' browser identities unchanged.

The Release body starts with a short Chinese introduction. A marked JSON code block inside a collapsed details section remains the publication manifest. `readReleaseBody` accepts both the original JSON body and this format; both publishers preserve the introduction. Old checkouts that parse the body directly as JSON must pull current scripts before hydration or publication.

`Maintain WCA data Release` runs daily at 09:17 UTC and after the WCA publication workflow completes. Manual dispatch defaults to a dry run. It shares the `deploy-core-production` queue, defers while any data publication is running or waiting, and rechecks the manifest before each deletion. Lookup or validation errors stop cleanup.

- Always retain the archives referenced by the current manifest.
- A successful publication removes its own merged patch/candidate and superseded snapshot/archive.
- Maintenance removes remaining known WCA archives, snapshots, candidates and patches after seven days. Fresh candidates protect their matching archives even when the archive was uploaded earlier. Pending publications defer expiry.
- Unknown names, independent exact-puzzle assets, Git tags and source history are untouched.
- GitHub's automatic source zip/tar links are not uploaded release assets and cannot be individually deleted through the release asset API.

Read-only preview: `node scripts/wca-data/maintenance-cli.ts`. Apply through the workflow (`dry_run=false`); this command does not connect to the production server or deploy an application. Verify with `node --test scripts/wca-data/*.test.ts`.

Owner patches publish a complete archive to GitHub, but deploy to the server with checksum-based rsync into a separate staging directory. Unchanged files reuse the active snapshot via `--link-dest`; never use `--inplace`. The inventory is bound to the CI-built snapshot by a SHA-256 digest sent over SSH. The server rejects missing, extra, corrupt or symlinked files before switching the existing transactional pointer, and checks available space before transfer. Successful activation still verifies public URLs before committing the Release descriptor and deleting superseded snapshots. Bootstrap retains its existing archive path.

Finalization writes a small `publication.json` beside the active `_inventory.json`, outside managed `data/`. It binds the archive SHA-256, source commit and the SHA-256 of the path-sorted file-record array to a `publishedAt` timestamp with basis `publication-finalized`. Recovery may confirm this time later than the original activation. Repeated finalization preserves the receipt; rollback restores the previous snapshot and its receipt. Old snapshots without receipts keep publication time unknown. Consumers must match the receipt's inventory version and commit to the currently served inventory before reporting the timestamp. Shared snapshot changes may come from another owner and never establish a WCA-specific update or PG version.
