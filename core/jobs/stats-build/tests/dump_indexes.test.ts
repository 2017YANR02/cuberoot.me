import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it, vi } from 'vitest';
import { importDumpTable, missingIndexes, planDumpIndexes } from '../src/core/dump_indexes.js';

const start = ['CREATE TABLE `scrambles` (', '  `scramble` text,', '  `external_scramble_id` bigint,'];
const prefix = '  KEY `index_scrambles_on_scramble` (`scramble`(64))';
const foreign = '  CONSTRAINT `fk_rails_ec66de8ac5` FOREIGN KEY (`external_scramble_id`) REFERENCES `external_scrambles` (`id`)';
const end = ') ENGINE=InnoDB;';
const lines = [...start, prefix + ',', foreign, end];

it('keeps the foreign key intact after the WCA scramble prefix index', () => {
  expect(planDumpIndexes('scrambles', lines)).toEqual({
    sql: [...start, foreign, end].join('\n'),
    indexes: ['CREATE INDEX `index_scrambles_on_scramble` ON `scrambles` (`scramble`(64));'],
  });
});

it('defers consecutive simple and compound keys including the last definition', () => {
  const plan = planDumpIndexes('scrambles', [...start,
    '  KEY `plain` (`external_scramble_id`),',
    '  KEY `mixed` (`scramble`(64), `external_scramble_id`)', end]);
  expect(plan.sql).toBe(start.join('\n').slice(0, -1) + '\n' + end);
  expect(plan.indexes).toHaveLength(2);
  expect(plan.indexes[1]).toContain('(`scramble`(64), `external_scramble_id`)');
});

it('keeps unique, expression, multiline and unknown key options unchanged', () => {
  const original = [...start, '  UNIQUE KEY `u` (`external_scramble_id`),',
    '  KEY `fn` ((lower(`scramble`))),', '  KEY `multi` (', '    `external_scramble_id`),',
    prefix + ' INVISIBLE,', prefix, '    USING BTREE', end];
  expect(planDumpIndexes('scrambles', original)).toEqual({ sql: original.join('\n'), indexes: [] });
});

const header = '-- 转储\nSET FOREIGN_KEY_CHECKS=0;\n';
const insert = "\nINSERT INTO `scrambles` VALUES ('R U', NULL);\n";
const original = header + lines.join('\n') + insert;
const create = { lines, offset: Buffer.byteLength(header), lineNumber: 3 };

function fixture() {
  const root = fileURLToPath(new URL('../../../../.tmp/scratch/', import.meta.url));
  mkdirSync(root, { recursive: true });
  const dir = mkdtempSync(join(root, 'dump-index-'));
  const file = join(dir, 'scrambles.sql');
  writeFileSync(file, original);
  return { file, cleanup: () => rmSync(dir, { recursive: true }) };
}

it('retries the unmodified file once when optimized CREATE fails', ({ onTestFinished }) => {
  const { file, cleanup } = fixture();
  onTestFinished(cleanup);
  const attempts: string[] = [];
  importDumpTable(file, 'scrambles', create, () => {
    attempts.push(readFileSync(file, 'utf8'));
    if (attempts.length === 1) throw { stderr: Buffer.from('ERROR 1064 (42000) at line 3: syntax error') };
  });
  expect(attempts).toHaveLength(2);
  expect(attempts[0]).toContain(header + [...start, foreign, end].join('\n'));
  expect(attempts[0]).toContain(insert + '\nCREATE INDEX');
  expect(attempts[1]).toBe(original);
});

it.each([3, 8])('propagates persistent errors at line %i without replaying inserts', (line) => {
  const { file, cleanup } = fixture();
  try {
    const run = vi.fn(() => {
      throw Object.assign(new Error('mysql failed'), { stderr: Buffer.from(`ERROR 1234 at line ${line}: failed`) });
    });
    expect(() => importDumpTable(file, 'scrambles', create, run)).toThrow('mysql failed');
    expect(run).toHaveBeenCalledTimes(line === 3 ? 2 : 1);
  } finally {
    cleanup();
  }
});

it('batches ordinary indexes without changing prefix lengths, order or the original inserts', ({ onTestFinished }) => {
  const { file, cleanup } = fixture();
  onTestFinished(cleanup);
  const lines = [...start, prefix + ',', '  KEY `mixed` (`external_scramble_id`, `scramble`(20))', end];
  writeFileSync(file, header + lines.join('\n') + insert);
  importDumpTable(file, 'scrambles', { ...create, lines }, () => {
    const actual = readFileSync(file, 'utf8');
    expect(actual).toContain(insert + '\nALTER TABLE `scrambles` ADD INDEX `index_scrambles_on_scramble` (`scramble`(64)), ADD INDEX `mixed` (`external_scramble_id`, `scramble`(20));');
  });
});

it('skips duplicate covering keys only when the correct lookup column comes first', () => {
  expect(missingIndexes(new Set(['result_attempts:result_id,value,attempt_number', 'results:competition_id,person_id']))).toEqual([]);
  expect(missingIndexes(new Set(['result_attempts:result_id,attempt_number', 'results:person_id,competition_id']))).toHaveLength(2);
});
