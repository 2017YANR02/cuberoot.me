/** Check published upcoming competitions for missing Chinese city translations.
 * Exit: 0 = all covered, 3 = missing cities found (report written), 1 = checker error.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findMissingCityTranslations, type MissingCityTranslation } from '../packages/shared/src/city_localize.ts';
import { sourceMarker } from './drift-issue.mts';

interface RawComp {
  id: string;
  city?: string;
  country?: string;
}

export function buildCityDriftReport(missing: ReadonlyArray<MissingCityTranslation>, runUrl?: string): string {
  const semantic = missing.map((item) => ({ country: item.country, key: item.key, raw: item.raw }));
  const lines = [
    sourceMarker(semantic),
    '# WCA 比赛城市缺中文译名',
    '',
    `本次赛历快照共有 **${missing.length}** 个城市在中文界面下缺少中文译名，请在 \`core/packages/shared/src/city_localize.ts\` 的 \`EXTRA_CITY_ZH\` 中按国家补充地名：`,
    '',
    '| 国家 | 原始城市名 | 建议 Key | 示例比赛 |',
    '| --- | --- | --- | --- |',
    ...missing.map((item) => `| \`${item.country}\` | \`${item.raw}\` | \`${item.key}\` | \`${item.id}\` |`),
    '',
    '### 建议补充模板（`EXTRA_CITY_ZH`）',
    '',
    '```ts',
    ...missing.map((item) => `  '${item.key}': '', // ${item.raw} (${item.id})`),
    '```',
    '',
    '### 本地复现与验证',
    '',
    '```bash',
    'cd core && CHECK_CITY_TRANSLATION_COVERAGE=1 pnpm --filter @cuberoot/client exec vitest run tests/city-localize-cn-coverage.test.ts',
    '```',
  ];
  if (runUrl) {
    lines.push('', `触发来源：[GitHub Actions 运行记录](${runUrl})`);
  }
  return lines.join('\n') + '\n';
}

export function checkCityTranslations(dataPath: string, reportPath?: string | null, runUrl?: string): {
  code: 0 | 3;
  missing: MissingCityTranslation[];
  report: string | null;
} {
  const comps = JSON.parse(readFileSync(dataPath, 'utf8')) as RawComp[];
  if (!Array.isArray(comps) || !comps.some((c) => c.city && c.country)) {
    throw new Error(`赛历快照中没有可检查的城市: ${dataPath}`);
  }
  const missing = findMissingCityTranslations(comps);
  if (missing.length === 0) {
    return { code: 0, missing, report: null };
  }
  const report = buildCityDriftReport(missing, runUrl);
  if (reportPath) {
    writeFileSync(reportPath, report, 'utf8');
  }
  return { code: 3, missing, report };
}

function main() {
  const args = process.argv.slice(2);
  const dataFlag = args.indexOf('--data');
  const reportFlag = args.indexOf('--report');
  const here = dirname(fileURLToPath(import.meta.url));
  const dataPath = dataFlag >= 0 && args[dataFlag + 1]
    ? resolve(args[dataFlag + 1])
    : resolve(here, '..', '..', 'stats', 'all_upcoming_comps.json');
  const reportPath = reportFlag >= 0 && args[reportFlag + 1] ? resolve(args[reportFlag + 1]) : null;
  const runUrl = process.env.GITHUB_SERVER_URL && process.env.GITHUB_REPOSITORY && process.env.GITHUB_RUN_ID
    ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
    : undefined;

  const result = checkCityTranslations(dataPath, reportPath, runUrl);
  if (result.code === 0) {
    console.log('[city-localize-check] All upcoming competition cities have Chinese translations.');
    return;
  }
  console.log(`[city-localize-check] Found ${result.missing.length} city(ies) missing Chinese translation:`);
  for (const item of result.missing) {
    console.log(`  [${item.country}] "${item.raw}" -> ${item.key} (e.g. ${item.id})`);
  }
  process.exitCode = 3;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
