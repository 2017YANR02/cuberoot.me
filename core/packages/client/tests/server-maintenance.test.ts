import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { processReferences, pruneReleases, pruneStaging, type DeploymentAttempt } from '../../../../ops/maintenance/prune-api-releases';
import { capacityReport, inventoryEggTables } from '../../../../ops/maintenance/stats-capacity';
import { compressLogs, logPolicies } from '../../../../ops/maintenance/compress-logs';

const temporary: string[] = [];
afterEach(() => { for (const path of temporary.splice(0)) rmSync(path, { recursive: true, force: true }); });

function fixture() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'release-retention-')));
  temporary.push(root);
  const releases = Array.from({ length: 7 }, (_, i) => join(root, 'releases', `${i + 1}-1-${'a'.repeat(40)}`));
  for (const [i, path] of releases.entries()) {
    mkdirSync(join(path, 'dist'), { recursive: true });
    writeFileSync(join(path, 'dist/server.bundle.js'), 'fixture');
    utimesSync(path, 100 + i, 100 + i);
  }
  symlinkSync(join(releases[6], 'dist'), join(root, 'dist'));
  return { root, releases };
}

describe('automatic log compression', () => {
  it('expires closed CubeRoot access archives after seven days, including retired hosts', () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'log-expiry-')));
    temporary.push(root);
    const now = Date.parse('2026-12-04T04:00:00Z');
    const cutoff = now - 7 * 86400_000;
    const old = 'retired.cuberoot.me.log-20261001.gz';
    const raw = 'timing.api.cuberoot.me.log-20261127';
    const kept = ['recent.cuberoot.me.log-20261127.gz', 'today.cuberoot.me.log-20261204.gz',
      'open.cuberoot.me.log-20261101.gz', 'linked.cuberoot.me.log-20261101.gz',
      'api.cuberoot.me.error.log-20261101.gz', 'mira.fans.log-20261101.gz', 'www.cuberoot.me.log'];
    for (const name of [old, raw, ...kept]) {
      writeFileSync(join(root, name), 'data');
      utimesSync(join(root, name), new Date(cutoff - 1000), new Date(cutoff - 1000));
    }
    utimesSync(join(root, kept[0]), new Date(cutoff + 1000), new Date(cutoff + 1000));
    linkSync(join(root, kept[3]), join(root, 'another-link'));
    const result = compressLogs([{ ...logPolicies[0], root }], [join(root, kept[2])], now);
    expect(result.expired).toEqual([join(root, old), join(root, raw)]);
    for (const name of kept) expect(readFileSync(join(root, name), 'utf8')).toBe('data');
    for (const name of [old, raw]) expect(existsSync(join(root, name))).toBe(false);
  });
  it('losslessly compresses a closed archive and preserves active, referenced, recent and linked files', () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'log-compression-')));
    temporary.push(root);
    const now = Date.now();
    const names = ['www.cuberoot.me.log-20261101', 'api.cuberoot.me.log-20261101',
      'next.cuberoot.me.log-20261101', 'static.cuberoot.me.log-20261101',
      'dev.cuberoot.me.log-20261101', 'blog.cuberoot.me.log-20261101', 'www.cuberoot.me.log', 'mira.fans.log-20261101'];
    for (const name of names) { writeFileSync(join(root, name), 'fixture log\n'); utimesSync(join(root, name), 1, 1); }
    utimesSync(join(root, names[2]), new Date(now), new Date(now));
    linkSync(join(root, names[3]), join(root, 'another-link'));
    symlinkSync(join(root, names[4]), join(root, 'symlink.cuberoot.me.log-20261101'));
    writeFileSync(join(root, names[5] + '.gz'), 'existing archive');
    const policy = [{ root, pattern: logPolicies[0].pattern }];
    const result = compressLogs(policy, [join(root, names[1]), join(root, names[4])], now);
    expect(result.compressed).toEqual([join(root, names[0])]);
    expect(gunzipSync(readFileSync(join(root, names[0] + '.gz'))).toString()).toBe('fixture log\n');
    expect(existsSync(join(root, names[0]))).toBe(false);
    for (const name of names.slice(1)) expect(readFileSync(join(root, name), 'utf8')).toBe('fixture log\n');
    expect(readFileSync(join(root, names[5] + '.gz'), 'utf8')).toBe('existing archive');
    expect(compressLogs(policy, [join(root, names[1]), join(root, names[4])], now).compressed).toEqual([]);
    symlinkSync(root, join(root, 'linked-root'));
    expect(() => compressLogs([{ root: join(root, 'linked-root'), pattern: logPolicies[0].pattern }], [], now)).toThrow('Unsafe log directory');
  });
});

describe('server capacity and release retention', () => {
  it('deletes only staging backed by the exact completed deployment attempt, including partial uploads', () => {
    const { root } = fixture();
    const sha = 'b'.repeat(40);
    const evidence: DeploymentAttempt = { id: 10, run_attempt: 1, head_sha: sha, status: 'completed', head_branch: 'main',
      path: '.github/workflows/deploy_core.yml', repository: { full_name: '2017YANR02/cuberoot.me' } };
    const staging = join(root, 'releases', `.10-1-${sha}.staging`);
    mkdirSync(staging);
    writeFileSync(join(staging, 'partial-upload'), 'incomplete bundle');
    for (const record of [undefined, { ...evidence, status: 'in_progress' }, { ...evidence, status: 'queued' },
      { ...evidence, run_attempt: 2 }, { ...evidence, head_sha: 'a'.repeat(40) }, { ...evidence, head_branch: 'feature' },
      { ...evidence, path: '.github/workflows/other.yml' }, { ...evidence, repository: { full_name: 'other/repo' } }]) {
      expect(pruneStaging(root, [], record ? [record] : [], true).removed).toEqual([]);
      expect(existsSync(staging)).toBe(true);
    }
    expect(pruneStaging(root, [], [evidence], false).removed).toEqual([staging]);
    expect(existsSync(staging)).toBe(true);
    expect(pruneStaging(root, [], [evidence], true).removed).toEqual([staging]);
    expect(existsSync(staging)).toBe(false);
    expect(pruneStaging(root, [], [evidence], true).removed).toEqual([]);
  });

  it('preserves process references, rollback links and symlinked staging targets', () => {
    const { root } = fixture();
    const sha = 'c'.repeat(40);
    const evidence: DeploymentAttempt = { id: 11, run_attempt: 1, head_sha: sha, status: 'completed', head_branch: 'main',
      path: '.github/workflows/deploy_core.yml', repository: { full_name: '2017YANR02/cuberoot.me' } };
    const staging = join(root, 'releases', `.11-1-${sha}.staging`);
    mkdirSync(join(staging, 'dist'), { recursive: true });
    expect(pruneStaging(root, [`rsync\n${staging}/dist`], [evidence], true).removed).toEqual([]);
    const rollback = join(root, '.dist.rollback.fixture');
    symlinkSync(join(staging, 'dist'), rollback);
    expect(pruneStaging(root, [], [evidence], true).removed).toEqual([]);
    rmSync(rollback);
    const outside = join(root, 'external');
    mkdirSync(outside);
    rmSync(staging, { recursive: true });
    symlinkSync(outside, staging);
    expect(pruneStaging(root, [], [evidence], true).removed).toEqual([]);
    expect(existsSync(outside)).toBe(true);
  });

  it('previews without mutation, then preserves current, two recent versions, explicit rollback and process references', () => {
    const { root, releases } = fixture();
    const refs = [`node\n${releases[1]}/dist/server.bundle.js`, `${releases[2]}/dist`];
    expect(pruneReleases(root, refs, false, join(releases[3], 'dist')).removed).toEqual([releases[0]]);
    expect(existsSync(releases[0])).toBe(true);
    expect(pruneReleases(root, refs, true, join(releases[3], 'dist')).removed).toEqual([releases[0]]);
    expect(existsSync(releases[0])).toBe(false);
    for (const path of releases.slice(1)) expect(existsSync(path)).toBe(true);
    expect(pruneReleases(root, refs, true, join(releases[3], 'dist')).removed).toEqual([]);
  });

  it('keeps an older active rollback, staging, unknown directories and symlink targets', () => {
    const { root, releases } = fixture();
    rmSync(join(root, 'dist'));
    symlinkSync(join(releases[0], 'dist'), join(root, 'dist'));
    const stage = join(root, 'releases/.123.staging');
    mkdirSync(stage);
    mkdirSync(join(root, 'releases/manual-backup'));
    const outside = join(root, 'outside');
    mkdirSync(outside);
    writeFileSync(join(outside, 'keep'), 'untouched');
    symlinkSync(outside, join(root, 'releases', `99-1-${'b'.repeat(40)}`));
    symlinkSync(outside, join(releases[1], 'external'));
    utimesSync(releases[1], 101, 101);
    const result = pruneReleases(root, [], true);
    expect(result.kept.sort()).toEqual([releases[0], releases[5], releases[6]].sort());
    expect(existsSync(stage)).toBe(true);
    expect(existsSync(join(root, 'releases/manual-backup'))).toBe(true);
    expect(readFileSync(join(outside, 'keep'), 'utf8')).toBe('untouched');
  });

  it('refuses unsafe roots and invalid rollback references before deleting anything', () => {
    const { root, releases } = fixture();
    const alias = `${root}-alias`;
    temporary.push(alias);
    symlinkSync(root, alias);
    expect(() => pruneReleases(alias, [], true)).toThrow('Unsafe release root');
    expect(() => pruneReleases(root, [], true, join(root, 'missing'))).toThrow();
    for (const path of releases) expect(existsSync(path)).toBe(true);
  });

  it('reads process command, mappings and open files; an unreadable inventory fails closed', () => {
    const { root } = fixture();
    const proc = join(root, 'proc');
    mkdirSync(join(proc, '123/fd'), { recursive: true });
    writeFileSync(join(proc, '123/cmdline'), 'node\0/old/dist/server.bundle.js');
    writeFileSync(join(proc, '123/maps'), '/older/library.so');
    symlinkSync('/working', join(proc, '123/cwd'));
    symlinkSync('/node', join(proc, '123/exe'));
    symlinkSync('/old/open-file', join(proc, '123/fd/1'));
    expect(processReferences(proc)).toEqual(['node\n/old/dist/server.bundle.js', '/older/library.so', '/working', '/node', '/old/open-file']);
    expect(() => processReferences(join(root, 'missing-proc'))).toThrow();
  });

  it('counts a table shared by bundles and archives once and counts an independent copy separately', () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'egg-table-inventory-')));
    temporary.push(root);
    const paths = ['bundles/current', 'archive/old', 'archive/skylake', 'independent', 'symlink'].map(dir => {
      mkdirSync(join(root, dir), { recursive: true });
      return join(root, dir, 'egg-h8.dat');
    });
    const [active, old, skylake, copy, alias] = paths;
    const data = Buffer.alloc(16 * 1024, 17);
    writeFileSync(active, data);
    linkSync(active, old);
    linkSync(active, skylake);
    writeFileSync(copy, data);
    symlinkSync(active, alias);
    const tables = inventoryEggTables(root);
    expect(tables).toHaveLength(2);
    expect(tables).toContainEqual({
      bytes: statSync(active, { bigint: true }).blocks * 512n, links: 3n, paths: [active, old, skylake].sort(),
    });
    expect(tables).toContainEqual({ bytes: statSync(copy, { bigint: true }).blocks * 512n, links: 1n, paths: [copy] });
  });

  it('rejects the observed failure and yesterday\'s marginal capacity, admits recovered capacity, and scales with data', () => {
    expect(capacityReport(5204275200, 1500000000).admitted).toBe(false);
    expect(capacityReport(5605191680, 1500000000).admitted).toBe(false);
    expect(capacityReport(9 * 1024 ** 3, 1500000000).admitted).toBe(true);
    expect(capacityReport(8 * 1024 ** 3, 1500000000).admitted).toBe(true);
    expect(capacityReport(9 * 1024 ** 3, 4 * 1024 ** 3)).toEqual({ available: 9 * 1024 ** 3, required: 10 * 1024 ** 3, historyHeap: 4 * 1024 ** 3, admitted: false });
    expect(() => capacityReport(NaN, 0)).toThrow();
    expect(() => capacityReport(100, -1)).toThrow();
  });

});
