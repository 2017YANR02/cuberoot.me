/** From core/: pnpm --filter @cuberoot/client check:fto [--sources] [--report] */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { catalog } from './fto-sources/catalog';
import { strict, toEif } from './fto-sources/common';
import { legacyCases, reachesLegacy, verifyLegacy } from './fto-sources/legacy';
import { verifyInstalled } from './fto-sources/installed';
import { markdown } from './fto-sources/report';
import { htmlReport } from './fto-sources/report-html';
import { geometryCheck } from './fto-sources/geometry';
import { l2cFile } from './fto-sources/l2c-data';
import { verifyL2cPdf } from './fto-sources/l2c-pdf.mts';
import { verifyL3tPdfs } from './fto-sources/l3t';
import { verifyLbtPdfs } from './fto-sources/lbt';
import { migration } from './fto-sources/migration';
import { verifyLessons } from './fto-sources/lesson';
import { verifyPosters } from './fto-sources/posters';
import { reaches, thumb, verifyDiagram, verifyRecognition, verifyRows } from './fto-sources/verify';
import { verifyVisibility } from './fto-sources/visibility';

const { values } = parseArgs({ options: {
  installed: { type: 'string' }, sources: { type: 'boolean' }, archive: { type: 'string' }, write: { type: 'boolean' },
  report: { type: 'boolean' }, case: { type: 'string' }, alg: { type: 'string' }, cif: { type: 'boolean' },
} });
const client = fileURLToPath(new URL('../', import.meta.url));
const migrations = resolve(client, '../../apps/api/migrations');
const folder = resolve(client, '../../../.local-data/fto/2026-12-19');
const sql = join(migrations, '0424_verified_fto_stages.sql');
const baseline = readFileSync(join(migrations, '0121_lowcubes_fto_megaminx.sql'), 'utf8');
const t0 = performance.now();
const library = catalog(baseline);
const { data, excluded, reference } = library;
const legacy = legacyCases(baseline, migrations);

if (values.case || values.alg !== undefined || values.cif) {
  assert(!values.write && !values.report && !values.sources && !values.archive && !values.installed, 'Use --case separately from the full audit.');
  const row = [...data, ...legacy].find(({ set, evidence }) => set + '/' + evidence.id === values.case);
  assert(row, 'Expected --case SET/CODE, e.g. --case tcp/Ts0');
  const { item, evidence: c } = row;
  const alg = values.alg === undefined ? item.algs[0][0].alg : values.cif ? toEif(values.alg) : strict(values.alg);
  verifyDiagram(c, thumb(row.set, item));
  await verifyVisibility([row]);
  const model = geometryCheck();
  try {
    model.verify(item.setup, c.id);
    model.verify(item.setup + ' ' + alg, c.id);
  } finally { model.dispose(); }
  const pass = legacy.includes(row) ? reachesLegacy(row, alg, legacy) : reaches(c, item.setup, alg);
  console.log({ case: values.case, setup: item.setup, eif: alg, diagram: 'OK', engine3d: 'OK', goal: pass ? 'PASS' : 'FAIL' });
  if (!pass) process.exitCode = 1;
} else {
  const checks = verifyRows(data);
  const legacyChecks = verifyLegacy(legacy);
  console.log('Unchanged PF, TL, LT cases:', legacyChecks);
  const recognition = verifyRecognition(data, reference);
  console.log('Recognition guide:', recognition);
  const lessons = verifyLessons(data);
  console.log('Tutorial scenes verified:', lessons.length);
  const pixels = await verifyVisibility(data);
  console.log('Visible recognition stickers:', pixels);
  console.log('SVG + goals + 3D', checks.checks);
  console.log('Rejected reversed moves:', checks.mutations, 'swapped images:', checks.mismaps);
  const sets = [...new Set(data.map(r => r.set))].map(set => {
    const rows = data.filter(r => r.set === set);
    return { set, cases: rows.length, algorithms: rows.flatMap(r => r.item.algs.flat()).length };
  });
  const totals = { diagrams: data.length, algorithms: checks.mutations,
    distinctDiagrams: data.filter(r => r.set !== 'tcp').length,
    distinctMethods: checks.mutations - checks.checks.tcp };
  const counts: Record<string, number> = {};
  for (const e of excluded) {
    const reason = e.alignment ? 'needsInitialAdjustment' : e.reason;
    counts[reason] = (counts[reason] ?? 0) + 1;
  }
  console.log('Unique, combining TCP with the T group:', totals.distinctDiagrams, 'cases,', totals.distinctMethods, 'methods');
  console.log('Filtered or merged:', counts);
  const installed = values.installed ? await verifyInstalled(values.installed, [...data, ...legacy]) : undefined;
  if (installed) console.log('Stored cases and catalog checked:', installed);
  let books;
  if (values.sources || values.archive) {
    const archive = values.archive ? resolve(values.archive) : folder;
    const sums = readFileSync(join(client, 'scripts/fto-sources/SHA256SUMS'), 'utf8').trim().split('\n');
    assert.equal(sums.length, 20);
    for (const line of sums) {
      const [digest, path] = line.split('  ');
      assert.equal(createHash('sha256').update(readFileSync(join(archive, path))).digest('hex'), digest, path);
    }
    console.log('20 original hashes OK');
    await verifyL2cPdf(join(archive, l2cFile));
    verifyLbtPdfs(archive);
    await verifyPosters(archive);
    console.log('L2C, LBT, COLBT, TCP and posters OK (known exception: Hakuken Tb+ shows Ts+)');
    books = verifyL3tPdfs(archive);
    console.table(books.map(b => ({ source: b.name, printed: b.rows, unmatched: b.failed.length })));
  }
  const expected = migration(data);
  if (values.write) {
    writeFileSync(sql, expected);
    console.log('Generated', sql);
  }
  assert(readFileSync(sql, 'utf8') === expected, 'Migration differs from the verified catalog. Review edits and regenerate with --write.');
  if (values.report) {
    mkdirSync(folder, { recursive: true });
    const file = join(folder, 'audit.json');
    const audit = {
      sets, totals, counts, installed, sha256: createHash('sha256').update(expected).digest('hex'),
      tests: checks, legacyChecks, recognition, lessons, pixels, reReadOriginals: Boolean(books), books, excluded,
      cases: data.map(({ set, evidence: c, item }) =>
        ({ set, code: c.id, name: item.name, setup: item.setup, methods: item.algs[0] })),
    };
    const review = htmlReport(audit, library);
    writeFileSync(file, JSON.stringify(audit, null, 2) + '\n');
    writeFileSync(join(folder, 'audit.html'), review);
    writeFileSync(join(folder, 'audit.md'), markdown(audit));
    console.log('Local audit:', file, 'and audit.md, audit.html');
  }
  console.log('FTO passed in', ((performance.now() - t0) / 1000).toFixed(2), 's');
}
