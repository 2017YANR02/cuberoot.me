/** Compact terminal view of a statistics run. The full output is saved by the launcher. */
import { clearLine, createInterface, cursorTo } from 'node:readline';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { explainFailure, stoppedMessage } from './terminal-failure.js';

type TerminalOutput = NodeJS.WriteStream;

const labels: Record<string, string> = { stages: '三阶分阶段统计', '333opt': '三阶最优解统计', puzzles: '其他项目统计',
  'build-analyzers': '编译统计程序', 'prepare-config': '准备统计配置', 'publish:baseline-sync': '同步上次发布的数据',
  publish: '发布统计', 'publish:release': '发布统计文件', 'publish:steps': '发布分阶段统计',
  'publish:optimal-333': '发布三阶最优解', 'publish:optimal-puzzle': '发布其他项目最优解' };

function cellWidth(char: string): number {
  return /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe10-\ufe6f\uff01-\uff60\uffe0-\uffe6]/u.test(char) ? 2 : 1;
}

function fit(line: string, columns: number): string {
  const limit = Math.max(20, columns - 2);
  let width = 0;
  let result = '';
  for (const char of line) {
    const next = cellWidth(char);
    if (width + next > limit) return `${result}…`;
    result += char;
    width += next;
  }
  return result;
}

function compact(line: string): string {
  return line
    .replace(/^\[进度\]\s*/u, '')
    .replace(/ \| [\d.]+ MB\/s.*$/u, '')
    .replace(/ \| (?:已运行|用时) \d\d:\d\d:\d\d$/u, '');
}

export function createTerminalProgressFilter(output: TerminalOutput): { push: (line: string) => void; finish: (code?: number) => void } {
  let active = false;
  const seen = new Set<string>();
  let stage = '';
  let lineNumber = 0;
  let errorLine = 0;
  let failure: string | undefined;
  let protectedStop = false;
  let reported = false;
  let exitCode: number | undefined;
  const endLine = () => {
    if (active) output.write('\n');
    active = false;
  };
  const finish = (code = exitCode) => {
    endLine();
    if (reported || code === 0 || (!code && !failure && !protectedStop)) return;
    const where = stage ? `（${stage}）` : '';
    const location = errorLine ? `第 ${errorLine} 行附近的错误信息` : '末尾的命令输出';
    const fallback = code === 130 || code === 143 ? '统计被中断，请检查是否仍有计算进程。'
      : `统计异常退出${code ? `（退出码 ${code}）` : ''}，未能确定原因。请在完整日志中查看${location}。`;
    output.write(`统计未完成${where}\n${stoppedMessage(failure ?? fallback, protectedStop)}\n`);
    reported = true;
  };
  const push = (line: string) => {
    lineNumber++;
    const exit = /^\[统计退出码\] (\d+)$/.exec(line);
    if (exit) { exitCode = +exit[1]; return; }
    const download = /^下载中断 (\d+)\/(\d+): (.*)/.exec(line);
    if (download) {
      const detail = explainFailure(download[3]) ?? '请检查网络和下载目录的可用空间。';
      if (download[1] === download[2]) failure = `WCA 数据下载已连续失败 ${download[2]} 次。${detail}`;
      else {
        endLine();
        output.write(`WCA 数据下载中断（第 ${download[1]}/${download[2]} 次），已保留下载进度，将自动重试。\n`);
      }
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
    if (/^\[取数\] 查询 WCA 最新数据.*\| 中断/u.test(line) || line.startsWith('Run summary:')) return;
    const notice = /^\[(?:统计(警告|失败)|内存检查)\] (.+)$/u.exec(line);
    if (notice) {
      endLine();
      if (notice[1] === '失败') reported = true;
      output.write(notice[2] + '\n');
      return;
    }
    const progress = /^\[(?:进度|取数)\]/u.test(line);
    const other = /^=== |^统计完成：|^\[publish\]|^\[git\]/u.test(line);
    if (!progress && !other) return;
    if (line.startsWith('[publish]')) stage = '发布统计';
    if (line.startsWith('[git]')) stage = '同步 Git 仓库';
    if (line.startsWith('=== ')) stage = line.slice(4).replace(/ ===$/, '').replace(/^stages: /, '');
    if (progress) {
      const batch = /^\[进度\] (\S+) (第 \d+\/\d+ 批)/.exec(line);
      if (batch) stage = `${batch[1].toUpperCase()} ${batch[2]}`;
      else if (line.startsWith('[取数]')) stage = '获取 WCA 比赛数据';
      else if (line.startsWith('[进度]')) {
        const key = compact(line).split(' ')[0];
        stage = Object.hasOwn(labels, key) ? labels[key] : key;
      }
      const status = compact(line);
      if (seen.has(status)) return;
      seen.add(status);
      if (output.isTTY) {
        clearLine(output, 0);
        cursorTo(output, 0);
        output.write(fit(status, output.columns || 80));
        active = true;
      } else output.write(`${status}\n`);
      return;
    }
    endLine();
    output.write(`${line}\n`);
  };
  return { push, finish };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const filter = createTerminalProgressFilter(process.stdout);
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of input) filter.push(line);
  filter.finish();
}
