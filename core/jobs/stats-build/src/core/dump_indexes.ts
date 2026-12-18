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
    writeSync(fd, '\n' + indexes.join('\n') + '\n', size);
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
