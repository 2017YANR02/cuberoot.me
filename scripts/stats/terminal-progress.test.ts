import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { createTerminalProgressFilter } from './terminal-progress.js';

function output(tty: boolean, columns = 80): { stream: NodeJS.WriteStream; read: () => string } {
  const stream = new PassThrough() as unknown as NodeJS.WriteStream;
  stream.isTTY = tty;
  stream.columns = columns;
  let text = '';
  stream.on('data', chunk => { text += chunk.toString(); });
  return { stream, read: () => text };
}

test('TTY percentage updates reuse one terminal line', () => {
  const { stream, read } = output(true);
  const filter = createTerminalProgressFilter(stream);
  filter.push('=== stages: 补缺 ===');
  filter.push('[进度] stages 25% (4/16)');
  filter.push('[进度] stages 37% (6/16)');
  filter.push('[进度] stages 50% (8/16)');
  filter.push('[进度] stages 50% (8/16)');
  filter.push('=== Set: wca ===');
  filter.finish();
  const text = read();
  assert.equal((text.match(/\n/gu) ?? []).length, 3);
  assert.equal((text.match(/50%/gu) ?? []).length, 1);
  assert.match(text, /\u001b\[2K/);
  assert.match(text, /stages 25%.*stages 37%.*stages 50%/su);
  assert.doesNotMatch(text, /\[进度\]/u);
});

test('long download status fits the terminal and keeps its percentage', () => {
  const { stream, read } = output(true, 64);
  const filter = createTerminalProgressFilter(stream);
  filter.push('[取数] 下载 WCA export 1/6 | 50.0/378.0 MB (13.2%) | 2.5 MB/s | 剩余 约 00:02:11 | 已运行 00:00:30');
  filter.finish();
  assert.match(read(), /13\.2%/u);
  assert.doesNotMatch(read(), /MB\/s/u);
});

test('redirected output keeps meaningful milestones as separate lines', () => {
  const { stream, read } = output(false);
  const filter = createTerminalProgressFilter(stream);
  filter.push('[进度] stages 25% (4/16)');
  filter.push('[进度] stages 25% (4/16)');
  filter.push('[进度] stages 50% (8/16)');
  filter.finish();
  assert.equal(read(), 'stages 25% (4/16)\nstages 50% (8/16)\n');
});

test('a protected stop shows the batch and memory gap once without exposing raw errors', () => {
  const { stream, read } = output(true, 36);
  const filter = createTerminalProgressFilter(stream);
  const reason = 'Error: Insufficient startup memory for eo_cross_analyzer: requires 40787233156 bytes, available 39768391680 bytes';
  filter.push('[进度] eo 第 1/3 批 开始');
  filter.push(reason);
  filter.push('[统计保护停止] ' + reason);
  filter.push('[统计退出码] 137');
  filter.finish();
  assert.match(read(), /EO 第 1\/3 批/);
  assert.match(read(), /37\.99 GiB.*37\.04 GiB.*972 MiB/);
  assert.equal(read().split('内存不足').length, 2);
  assert.doesNotMatch(read(), /Error:|bytes|eo_cross_analyzer/);
});

test('successful retries, explicit failures and unknown exits have distinct terminal output', () => {
  const render = (lines: string[], code: number) => {
    const { stream, read } = output(false);
    const filter = createTerminalProgressFilter(stream);
    lines.forEach(filter.push);
    filter.finish(code);
    return read();
  };
  assert.equal(render(['Error: fetch failed'], 0), '');
  assert.equal(render(['[统计失败] 查询失败，请稍后再试。', 'Error: fetch failed'], 1), '查询失败，请稍后再试。\n');
  assert.match(render(['Error: ENOSPC'], 1), /磁盘空间不足/);
  assert.match(render(['[进度] publish:release 0%', 'Error: unknown'], 42), /发布统计文件[\s\S]*退出码 42.*第 2 行/);
});

test('startup memory check is visible before progress, with no duplicate error', () => {
  const { stream, read } = output(true);
  const filter = createTerminalProgressFilter(stream);
  filter.push('[内存检查] 本轮至少需要 35 GiB，当前可回收 28 GiB。');
  filter.push('[统计失败] 内存不足，统计未启动。');
  filter.push('Error: 内存不足，统计未启动。');
  filter.finish(1);
  assert.equal(read(), '本轮至少需要 35 GiB，当前可回收 28 GiB。\n内存不足，统计未启动。\n');
});

test('a publication identity mismatch distinguishes an unconfirmed run from a failed release', () => {
  const { stream, read } = output(false);
  const filter = createTerminalProgressFilter(stream);
  filter.push('[进度] publish:release 0%');
  filter.push('Error: Statistics publication title mismatch: stats-1797737160420-34512 run 50575572432');
  filter.finish(1);
  assert.match(read(), /50575572432.*stats-1797737160420-34512.*无法确认发布结果.*不要重复提交/);
  assert.doesNotMatch(read(), /发布失败|Error:/);
});
