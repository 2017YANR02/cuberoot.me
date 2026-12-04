import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync, statfsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const GiB = 1024 ** 3;

// Scope the walk to the system filesystem. A file can have names in both
// release bundles and historical directories, all referring to the same blocks.
export function inventoryEggTables(root: string) {
  const paths = execFileSync('find', [
    resolve(root), '-xdev', ...(process.platform === 'linux' ? ['-ignore_readdir_race'] : []),
    '-name', 'egg-h8.dat', '-type', 'f', '-print0',
  ], { encoding: 'utf8', timeout: 30_000 });
  const tables = new Map<string, { bytes: bigint; links: bigint; paths: string[] }>();
  for (const path of paths.split('\0').filter(Boolean).sort()) {
    const file = lstatSync(path, { bigint: true, throwIfNoEntry: false });
    if (!file?.isFile()) continue;
    const key = `${file.dev}/${file.ino}`;
    const table = tables.get(key) ?? { bytes: file.blocks * 512n, links: file.nlink, paths: [] };
    table.paths.push(path);
    tables.set(key, table);
  }
  return [...tables.values()];
}

export function reportEggTables(store: string, root = '/') {
  const tables = inventoryEggTables(root);
  if (!tables.length) return;
  let currentPath: string | undefined;
  try {
    const { bundle } = JSON.parse(readFileSync(join(store, 'current.json'), 'utf8'));
    currentPath = resolve(store, 'bundles', bundle, 'egg-h8.dat');
  } catch (error) {
    console.warn('CubeOpt current bundle unavailable:', error instanceof Error ? error.message : error);
  }
  const total = tables.reduce((sum, table) => sum + table.bytes, 0n);
  console.log(`CubeOpt · 三阶云端最优解 · egg-h8.dat 文件明细：${tables.length} 份，合计 ${(Number(total) / GiB).toFixed(2)} GiB（勿与目录小计相加）`);
  for (const table of tables) {
    console.log(`  文件占用 ${(Number(table.bytes) / GiB).toFixed(2)} GiB；硬链接数 ${table.links}，找到的同名路径 ${table.paths.length} 个`);
    for (const path of table.paths) console.log(`    ${path}${path === currentPath ? '（当前版本）' : ''}`);
  }
}

export function capacityReport(available: number, historyHeap: number) {
  if (![available, historyHeap].every((value) => Number.isSafeInteger(value) && value >= 0)) throw new Error('Invalid disk capacity measurement');
  // Early admission only: 8 GiB floor covers the observed 5.08 GiB staging
  // requirement plus uploads/concurrent growth. Scale with the existing history
  // heap, reserving 1 GiB safety and 2 GiB for uploads/growth. The importer still
  // performs exact source-size and changed-row/WAL checks immediately before use.
  const required = Math.max(8 * GiB, Math.ceil(historyHeap * 1.75) + 3 * GiB);
  return { available, required, historyHeap, admitted: available >= required };
}

export function checkServerCapacity() {
  const command = (file: string, args: string[]) => execFileSync(file, args, { encoding: 'utf8', timeout: 30_000, maxBuffer: 2 * 1024 ** 2 }).trim();
  const result = command('sudo', ['-u', 'postgres', 'psql', '-XAt', '-v', 'ON_ERROR_STOP=1', '-d', 'cuberoot_db', '-c',
    "SELECT json_build_object('dataDirectory', current_setting('data_directory'), 'historyHeap', GREATEST(pg_table_size(COALESCE(to_regclass('historical_ranks_year_storage'), 'historical_ranks_snapshot'::regclass)), pg_table_size('historical_ranks_monthly_snapshot')));"]);
  const { dataDirectory, historyHeap } = JSON.parse(result);
  if (typeof dataDirectory !== 'string' || !dataDirectory.startsWith('/')) throw new Error('Invalid PostgreSQL data directory');
  // The exact importer currently measures /tmp. Refuse to claim protection when
  // PG data, WAL or tablespaces live on a different filesystem.
  const device = statSync('/tmp').dev;
  for (const path of [dataDirectory, `${dataDirectory}/pg_wal`]) {
    if (statSync(path).dev !== device) throw new Error('PostgreSQL and import directory must share a filesystem; update both capacity checks before migrating storage');
  }
  const tablespaces = command('sudo', ['-u', 'postgres', 'psql', '-XAt', '-v', 'ON_ERROR_STOP=1', '-d', 'cuberoot_db', '-c',
    "SELECT pg_tablespace_location(oid) FROM pg_tablespace WHERE pg_tablespace_location(oid) <> '';"]);
  for (const path of tablespaces.split('\n').filter(Boolean)) if (statSync(path).dev !== device) throw new Error('Unaccounted PostgreSQL tablespace filesystem');
  const disk = statfsSync('/tmp');
  const report = capacityReport(disk.bavail * disk.bsize, historyHeap);
  console.log(JSON.stringify(report));
  console.log(command('df', ['-h', '/tmp']));
  // One du process shares its inode set across every directory in this subtotal.
  console.log('主要目录去重小计（共享文件计入先列出的目录）');
  console.log(command('du', ['-xshc', '/root/core-api/releases', '/root/core-api/artifacts', '/root/core-api/.drive-storage', '/root/core-api/.platform-media', '/www/wwwroot/toolkit', '/var/lib/pgsql', '/var/log', '/tmp']));
  try {
    reportEggTables(process.env.CUBEOPT_ARTIFACT_DIR || '/root/core-api/artifacts/cubeopt');
  } catch (error) {
    console.warn('CubeOpt table inventory unavailable:', error instanceof Error ? error.message : error);
  }
  if (!report.admitted) throw new Error(`Insufficient server disk space before WCA computation: available=${report.available}, required=${report.required}; review disk usage within the fixed 80 GiB system disk. Import-time checks remain mandatory.`);
  return report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) checkServerCapacity();
