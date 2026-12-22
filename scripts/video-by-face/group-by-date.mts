import { existsSync, mkdirSync, readdirSync, renameSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    apply: { type: 'boolean' },
    'gap-minutes': { type: 'string', default: '10' },
    ext: { type: 'string', default: 'MP4,MOV,AVI,MKV' },
    'no-recurse': { type: 'boolean' },
  },
});
const gap = Number(values['gap-minutes']) * 60_000;
if (positionals.length !== 1 || !Number.isFinite(gap) || gap <= 0) {
  throw new Error('node group-by-date.mts <目录> [--gap-minutes 10] [--ext MP4,MOV] [--no-recurse] [--apply]');
}
const extensions = new Set(values.ext.split(',').map(ext => '.' + ext.trim().toLowerCase()));

function group(dir: string) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = entries.filter(e => e.isFile() && extensions.has(extname(e.name).toLowerCase()))
    .map(({ name }) => ({ name, time: statSync(join(dir, name)).mtimeMs }))
    .sort((a, b) => a.time - b.time || a.name.localeCompare(b.name));
  let round = 0;
  for (let start = 0, end; start < files.length; start = end) {
    end = start + 1;
    while (end < files.length && files[end].time - files[end - 1].time < gap) end++;
    if (end - start < 2) continue;
    const folder = join(dir, 'R' + (++round) + ' avg');
    if (existsSync(folder)) {
      console.warn('已有分组，跳过', folder);
      continue;
    }
    if (values.apply) mkdirSync(folder);
    for (let i = start; i < end; i++) {
      const source = join(dir, files[i].name);
      const target = join(folder, (i - start + 1) + ' ' + files[i].name);
      console.log(values.apply ? '移动' : '预览', source, '→', target);
      if (values.apply) renameSync(source, target);
    }
  }
  if (!values['no-recurse']) {
    for (const e of entries) {
      if (e.isDirectory() && !/^(R\d+|Fi)\b|\bavg\s*$/i.test(e.name)) group(join(dir, e.name));
    }
  }
}
group(resolve(positionals[0]));
