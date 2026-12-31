import { closeSync, fstatSync, ftruncateSync, openSync, writeSync } from 'node:fs';

// mysqldump 每行一个定义。仅延后普通列、前缀列和它们的组合，保留完整列清单。
const column = '`\\w+`(?:\\([1-9]\\d*\\))?';
const simpleKey = new RegExp(
  '^\\s*KEY (`\\w+`) (\\(' + column + '(?:,\\s*' + column + ')*\\)),?\\s*$',
);

export function planDumpIndexes(table: string, lines: string[]) {
  const kept: string[] = [];
  const indexes: string[] = [];
  for (const [i, line] of lines.entries()) {
    const match = simpleKey.exec(line);
    // 没有尾逗号且后面不是建表结束行时，下一行可能还有索引选项。
    const last = i === lines.length - 2 && lines[i + 1].startsWith(')');
    if (!match || !kept.at(-1)?.trimEnd().endsWith(',') || (!last && !line.trimEnd().endsWith(','))) {
      kept.push(line);
      continue;
    }
    indexes.push(`CREATE INDEX ${match[1]} ON \`${table}\` ${match[2]};`);
    // 最后一个定义没有尾逗号，需同时移除前一个定义的分隔符。
    if (!line.trimEnd().endsWith(',')) {
      kept[kept.length - 1] = kept[kept.length - 1].replace(/,(\s*)$/, '$1');
    }
  }
  return { sql: kept.join('\n'), indexes };
}

// Only the simple keys emitted by planDumpIndexes go through this path.
// Limit the number of concurrent index sorts on the shared runner.
function indexStatements(table: string, indexes: string[]) {
  const target = '`' + table + '`';
  const statements: string[] = [];
  for (let i = 0; i < indexes.length; i += 4) {
    const batch = indexes.slice(i, i + 4);
    if (batch.length === 1) statements.push(batch[0]);
    else {
      const clauses = batch.map(sql => sql.slice(0, -1).replace('CREATE INDEX ', 'ADD INDEX ').replace(' ON ' + target, ''));
      statements.push('ALTER TABLE ' + target + ' ' + clauses.join(', ') + ';');
    }
  }
  return statements.join('\n');
}

export const indexInventory = `
  SELECT CONCAT(TABLE_NAME, ':', GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX)) AS definition
  FROM information_schema.statistics
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('results', 'result_attempts')
    AND INDEX_TYPE = 'BTREE' AND IS_VISIBLE = 'YES'
  GROUP BY TABLE_NAME, INDEX_NAME
  HAVING COUNT(SUB_PART) = 0 AND COUNT(COLUMN_NAME) = COUNT(*)`;

// The export may already supply these under different names. Attempts are
// looked up by result_id and explicitly ordered within GROUP_CONCAT.
export function missingIndexes(existing: Set<string>) {
  const sql: string[] = [];
  if (!existing.has('result_attempts:result_id,attempt_number,value') &&
      !existing.has('result_attempts:result_id,value,attempt_number')) {
    sql.push('CREATE INDEX idx_ra_covering ON result_attempts (result_id, attempt_number, value)');
  }
  if (!existing.has('results:competition_id,person_id')) {
    sql.push('CREATE INDEX index_results_on_competition_id_person_id ON results (competition_id, person_id)');
  }
  return sql;
}

export interface DumpCreate {
  lines: string[];
  offset: number;
  lineNumber: number;
}

// 只改临时文件的建表段和末尾，千万行 INSERT 保持原位，无需复制整张表。
export function importDumpTable(file: string, table: string, create: DumpCreate | undefined, run: () => void) {
  if (!create) return run();
  const { sql, indexes } = planDumpIndexes(table, create.lines);
  if (!indexes.length) return run();

  const original = Buffer.from(create.lines.join('\n'));
  const optimized = Buffer.alloc(original.length, ' ');
  if (optimized.write(sql) !== Buffer.byteLength(sql)) return run();
  const fd = openSync(file, 'r+');
  try {
    const { size } = fstatSync(fd);
    writeSync(fd, optimized, 0, optimized.length, create.offset);
    writeSync(fd, '\n' + indexStatements(table, indexes) + '\n', size);
    try {
      run();
    } catch (error) {
      // mysql 批处理错误指向语句起始行。仅在 CREATE TABLE 失败时重试一次。
      const stderr = (error as { stderr?: Buffer })?.stderr?.toString() ?? '';
      const failedLine = /^ERROR \d+.*? at line (\d+):/m.exec(stderr);
      if (Number(failedLine?.[1]) !== create.lineNumber) throw error;
      console.warn(`  - ${table}: optimized CREATE TABLE failed, retrying original definition`);
      writeSync(fd, original, 0, original.length, create.offset);
      ftruncateSync(fd, size);
      run();
    }
  } finally {
    closeSync(fd);
  }
}
