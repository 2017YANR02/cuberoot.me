/** The launcher tees raw output to a file. A terminal only needs the current task. */
import { clearLine, createInterface, cursorTo } from 'node:readline';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { explainFailure, stoppedMessage } from './terminal-failure.js';
import { createStatsStatus } from './terminal-status.js';

export function createTerminalProgressFilter(output: NodeJS.WriteStream) {
  const status = createStatsStatus();
  let last = '';
  let errorLine = 0;
  let lineNumber = 0;
  let failure: string | undefined;
  let explicit: string | undefined;
  let protectedStop = false;
  let finished = false;
  let exitCode: number | undefined;
  const display = (text: string) => {
    if (text === last) return;
    last = text;
    if (output.isTTY) {
      clearLine(output, 0);
      cursorTo(output, 0);
      // Keep the percentage at the narrowest widths without wrapping into the next row.
      const width = (value: string) => value.replace(/[^\x00-\x7f]/g, 'xx').length;
      const columns = output.columns || 80;
      if (width(text) >= columns) text = text.replace(/^(\d+\/\d+) [^ ]+  /, '$1  ');
      if (width(text) >= columns) text = text.replace(/ 第 \d+\/\d+ 批/, '');
      output.write(text);
    } else output.write(text + '\n');
  };
  const finish = (code = exitCode) => {
    if (finished) return;
    finished = true;
    if (code === 0 && status.completed) display(status.completed);
    if (last && output.isTTY) output.write('\n');
    if (explicit) { output.write(explicit + '\n'); return; }
    if (code === 0 || (!code && !failure && !protectedStop)) return;
    const location = errorLine ? `第 ${errorLine} 行附近的错误信息` : '末尾的命令输出';
    const fallback = code === 130 || code === 143 ? '统计被中断，请检查是否仍有计算进程。'
      : `统计异常退出${code ? `（退出码 ${code}）` : ''}，未能确定原因。请在完整日志中查看${location}。`;
    output.write(`统计未完成\n${stoppedMessage(failure ?? fallback, protectedStop)}\n`);
  };
  const push = (line: string) => {
    lineNumber++;
    const exit = /^\[统计退出码\] (\d+)$/.exec(line);
    if (exit) { exitCode = +exit[1]; return; }
    const download = /^下载中断 (\d+)\/(\d+): (.*)/.exec(line);
    if (download) {
      if (download[1] === download[2]) failure = `WCA 数据下载已连续失败 ${download[2]} 次。` + (explainFailure(download[3]) ?? '请检查网络和下载目录的可用空间。');
      else display('2/7 三阶统计  重试下载');
      return;
    }
    if (line.startsWith('[统计保护停止]')) {
      protectedStop = true;
      failure = explainFailure(line) ?? failure;
      return;
    }
    if (/^(?:\[?\w*Error\b|error:|fatal:|\s*\[cause\]:)/.test(line)) {
      errorLine ||= lineNumber;
      failure ??= explainFailure(line);
      return;
    }
    if (line.startsWith('[统计失败] ')) { explicit = line.slice('[统计失败] '.length); return; }
    const previous = status.current;
    status.update(line);
    if (previous !== status.current || line.startsWith('[内存检查]')) display(status.current);
  };
  return { push, finish };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const filter = createTerminalProgressFilter(process.stdout);
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of input) filter.push(line);
  filter.finish();
}
