// 从任意工作目录运行。默认只预览，明确 --apply 后才写入。
import { spawnSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    apply: { type: 'boolean' },
    move: { type: 'boolean' },
    orient: { type: 'boolean' },
    ocr: { type: 'boolean' },
    'skip-classify': { type: 'boolean' },
    exact: { type: 'boolean' },
    'no-cache': { type: 'boolean' },
    output: { type: 'string' },
    workers: { type: 'string' },
    threshold: { type: 'string' },
    samples: { type: 'string' },
    'min-matches': { type: 'string' },
    'ref-dir': { type: 'string' },
    help: { type: 'boolean', short: 'h' },
  },
});
if (values.help || positionals.length !== 1) {
  console.log('node process-videos.mts <视频目录> [--apply] [--output 目录] [--workers N] [--samples N] [--min-matches N] [--threshold 0.40] [--ref-dir 目录] [--exact] [--no-cache] [--orient] [--ocr] [--skip-classify]');
  console.log('默认只预览。--apply --move 直接移动原片，单用 --apply 保留旧版复制模式。--apply 配合 --orient 或 --ocr 将先在原目录校正方向或重命名。');
  process.exit(values.help ? 0 : 2);
}

const source = resolve(positionals[0]);
if (!statSync(source).isDirectory()) throw new Error('请选择视频目录');
const output = values.output ? resolve(values.output) : source + ' 按选手分类';
const classify = !values['skip-classify'];
if (values.move && (!values.apply || !classify)) throw new Error('--move 需要同时指定 --apply 并启用分类');
if (!classify && !values.orient && !values.ocr) throw new Error('没有选择处理步骤');
if (classify && values.apply && existsSync(output)) throw new Error('输出目录已存在，请用 --output 指定新目录');
const preview = values.apply ? [] : ['--dry-run'];

function run(script: string, ...args: string[]) {
  const result = spawnSync('uv', ['run', '--locked', 'python', '-X', 'utf8', script, source, ...args, ...preview], {
    cwd: import.meta.dirname, stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (values.orient) run('orient_videos.py');
if (values.ocr) run('ocr_timer.py', '--rename');
if (classify) {
  const args = [values.move ? '--move' : '--copy', '--output-dir', output, '--samples', values.samples ?? '5',
    '--min-matches', values['min-matches'] ?? '2', '--threshold', values.threshold ?? '0.40'];
  if (values.workers) args.push('--workers', values.workers);
  if (values.exact) args.push('--exact');
  if (values['no-cache']) args.push('--no-cache');
  if (values['ref-dir']) args.push('--ref-dir', resolve(values['ref-dir']));
  run('classify.py', ...args);
}
