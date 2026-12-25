# Contests maintenance

## CubeRoot public UI

The bilingual public interface lives in `core/packages/client/app/[lang]/contests/`.
Its query URLs keep contest/person IDs and filters shareable without generating
thousands of Next pages. WCA person profiles link by WCA ID; numeric RecordRanks
IDs remain authoritative for competitors without a WCA ID. Official WCA results
remain separate.

The Hono `/v1/contests` GET gateway forwards only validated public queries to
`https://contests.cuberoot.me/api/default/cuberoot`. The CubeRoot RecordRanks fork
owns that adapter and reuses its existing ranking, record and result-formatting
implementations (including the distinct RecordRanks multi-blind encoding).
The adapter is enabled only with `PROJECT_ID=cuberoot-contests`, and rejects a
private default organization. It never returns user accounts or moderation data.

The profile reads `/v1/contests?view=person-bests&id=32&source=all` for per-event single and standard-average world ranks. The adapter ranks all approved results in the selected source, including tied competitors beyond the first 100. The ranks reflect the imported dataset at query time.

The independent public views offer Chinese and English links into the matching
main-site page, preserving event, contest, region and result-category filters.
Existing routes are retained without redirects. Administration, authentication,
exports and source rules remain available on the independent application.
The importer sets the instance name, description and website separately
from imported event/result data. Missing contact email is omitted in the fork;
no address is fabricated.

## Publishing a compatible release

1. Validate and publish the changes in the `2017YANR02/RecordRanks` fork, whose
   default Mac checkout is `/Users/eula/Developer/RecordRanks`. Pin that published
   commit in `recordranks-ref.txt`. An unpublished local commit cannot be deployed.
2. Deploy Contests with the new pin and verify the public adapter.
3. Publish the main repository changes and confirm the API and Next deployments.

With `core.hooksPath=.githooks`, [pre-push](../../.githooks/pre-push) checks the outgoing
commit when the pin changes. It reads the public fork on GitHub. If the check fails,
verify the fork was published and the network is available. Run
`node ops/contests/check-release.mts pin "$(cat ops/contests/recordranks-ref.txt)"`
from the repository root to check a proposed pin. [Deploy Contests](../../.github/workflows/deploy_contests.yml)
also checks the exact checkout and runs the adapter tests before deployment.

After each release and daily import, [Contests monitor](../../.github/workflows/contests_monitor.yml)
checks that the committed database marker matches the prepared archive and the public
contest count. It verifies the main site's two contest pages, personal rankings and
four leaderboards. The same workflow runs independently every six hours and can be
run manually without importing data. The 36-hour limit uses the live collection time
stored in the import transaction. The upstream export date can be much older.
Failures go to the CubeRoot admin inbox and Bark with the failing run link.
After a failure check the run, fix its cause, and verify the next successful import.
Post-release monitoring does not revert an already committed data import.

For local validation, use the fork's PGlite-backed tests; do not connect a dev
RecordRanks process to the production DB (its instrumentation can seed data).
Browser fixtures verify the host UI separately from live deployment acceptance.

- Upstream code: run `pnpm --dir core upstream:sync --only recordranks`, review the pinned SHA change, then commit and push this repository.
- Public data: the workflow prepares the latest v1 export plus the live public contest index. It revisits contests ending on/after 2026-09-25, contests missing from the export, and older contests with pending results in the snapshot. Standalone submissions without a contest remain at the export date. Upstream approval flags are preserved.
- The JSON contest endpoint returns all events but only one event's rounds and results. The preparer reads the other events from their public results pages, checks contest/event/round/person references and collects the public contest metadata. Changes to the public page format that prevent a complete read fail preparation.
- The daily 03:17 UTC scheduled job only prepares and imports data. It reuses complete contest responses for up to twenty hours for nearby contests and seven days for older or distant ones. A changed listing or a new snapshot forces a refresh. The cache is disposable. A push deployment uses the same prepared archive.
- If the upstream base export is unavailable (exit 75), the workflow reads the last imported public bundle from the same Aliyun host over SSH using the pinned alert host key. It validates the snapshot and contest count, discards the old freshness marker, and still requires current events, the competition index, refreshed details and verified withdrawals. Failed live collection stops the import. A successful daily transaction atomically replaces the recovery file. Standalone submissions remain at the base snapshot date.
- For a local replay, run `ops/contests/prepare-public-bundle.sh <cache-directory> <absolute-output-zip>`. To replay recovery, supply a trusted, previously imported public ZIP as the third argument. Point `CONTESTS_UPSTREAM_EXPORT_FILE` at the new output and run `sync-public-data.sh` against an isolated test database. Plain official exports do not qualify for import. The importer checks the snapshot date and live run timestamp under a PostgreSQL transaction lock, and commits the freshness marker with the data.
- The pinned app does not implement higher-is-better rankings yet, so imports accept that CSV column only while every value is false.
