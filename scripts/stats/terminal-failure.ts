/** Only display known diagnostics. Raw commands and stack traces stay in the log. */
const GiB = 2 ** 30;
const review = '请勿删除结果或断点。再次启动前，请核对上次停止记录，确认系统没有新增内存换出。';
const busy = '请等其他计算结束后再启动。如果已没有任务运行，请检查上次停止记录，勿手动删除锁文件。';
const checkData = '请保留原文件，核对输入、结果和断点是否属于同一批打乱，再继续统计。';
const network = '请检查网络和代理设置，连接恢复后再试。';

function memory(required: number, available?: number) {
  const need = Math.ceil(required / GiB * 100) / 100;
  const current = available === undefined ? '' : `，当时可回收 ${(available / GiB).toFixed(2)} GiB`;
  const gap = available !== undefined && available < required
    ? `，还差约 ${Math.ceil((required - available) / 2 ** 20).toLocaleString('zh-CN')} MiB` : '';
  return `启动至少需要 ${need} GiB 可回收内存${current}${gap}。\n请关闭暂时不用的高内存应用，多留一些可用内存。`;
}

export function explainFailure(message: string): string | undefined {
  const startup = /Insufficient startup memory for ([\w.-]+): requires (\d+) bytes(?:, available (\d+) bytes)?/.exec(message);
  if (startup) {
    const name = startup[1] === 'eo_cross_analyzer' ? 'EO 十字统计' : startup[1].replace(/_analyzer$/, '').replaceAll('_', ' ').toUpperCase();
    return `内存不足，无法启动 ${name}。\n${memory(+startup[2], startup[3] ? +startup[3] : undefined)}`;
  }
  const initial = /Insufficient statistics startup headroom(?:: requires (\d+) bytes, available (\d+) bytes)?/.exec(message);
  if (initial) return '统计未启动，内存不足。' + memory(initial[1] ? +initial[1] : 10.5 * GiB, initial[2] ? +initial[2] : undefined);
  const egg = /Egg (\d+)G startup requires .* and (\d+) GiB available; current available=([\d.]+) GiB, pressure=(\d+), computeRunning=(\w+), lockExists=(\w+)/.exec(message);
  if (egg) {
    const reasons = [];
    if (egg[4] !== '1') reasons.push('系统内存压力异常，请等压力恢复正常。');
    if (egg[5] === 'true' || egg[6] === 'true') reasons.push('检测到其他计算或未释放的任务锁。' + busy);
    if (+egg[3] <= +egg[2]) reasons.push(`至少需要 ${egg[2]} GiB 可回收内存，当时约有 ${egg[3]} GiB。请释放更多内存。`);
    return `三阶最优解统计未启动（Egg ${egg[1]}G）。${reasons.join('')}`;
  }
  const rss = /Task tree RSS (\d+) exceeds metadata budget (\d+)/.exec(message);
  if (rss) return `统计进程合计占用 ${(+rss[1] / GiB).toFixed(2)} GiB，超过本次上限 ${(+rss[2] / GiB).toFixed(2)} GiB。请核对求解表和进程的内存预算。`;
  const room = /Conservative headroom (-?\d+) below 2 GiB/.exec(message);
  if (room) return `扣除任务占用后，估算内存余量为 ${(+room[1] / GiB).toFixed(2)} GiB，低于 2 GiB 安全下限。请先释放内存。`;
  if (/Statistics previously stopped|Explicit resource review|Invalid retained statistics stop/.test(message)) return '上次统计触发保护，尚未通过恢复检查，本次没有启动。' + review;
  if (/新增内存换出|系统已重启|内存压力异常/.test(message)) return message.match(/新增内存换出|系统已重启|内存压力异常/)![0] + '，统计已停止。' + review;
  if (/Another (solver|analyzer)|owns the retained lock|Concurrent .*analyzer/.test(message)) return '检测到其他计算或未释放的任务锁。' + busy;
  if (/statistics monitor|resource monitor|Statistics resource protection/i.test(message)) return '统计程序无法确认资源监控正常运行。请检查监控进程和保护停止记录，确认安全后再启动。';
  if (/ENOSPC|no space left/i.test(message)) return '磁盘空间不足，无法继续写入。请在数据所在磁盘腾出空间，保留统计目录和断点。';
  if (/EACCES|EPERM|Permission denied/.test(message)) return '访问被拒绝。请根据日志中的路径或远程地址，检查当前账号的文件或连接权限。';
  if (/spawn .* ENOENT/.test(message)) return '找不到统计所需的程序。请检查日志中 spawn 后的程序是否已安装，以及启动器的 PATH 设置。';
  const file = /(?:table missing\/incomplete|Invalid analyzer table metadata|Missing stage corpus): (.+)|ENOENT: .*? '([^']+)'/.exec(message);
  if (file) return `所需文件缺失或不完整，无法继续。请核对路径并恢复完整文件。\n${file[1] ?? file[2]}`;
  const missing = /Incomplete analyzer results: (.+); missing (\d+)/.exec(message);
  if (missing) return `本批还缺 ${missing[2]} 条结果。文件为 ${missing[1]}。\n${checkData}`;
  if (/Checkpoint|without a checkpoint/.test(message)) return '断点与当前打乱数据不匹配，无法安全续算。' + checkData;
  if (/CSV schema|analyzer header|final CSV/.test(message)) return '统计文件的表头不匹配或末行不完整。' + checkData;
  if (/analyzer (input ID|result)|Stage result IDs|Stage input|std returned/.test(message)) return '打乱与统计结果未能一一对应，请检查缺失、重复或无效的记录。' + checkData;
  if (/Concurrent PG publication|PG .*source changed|Cannot establish baseline/.test(message)) return '发布时数据版本发生冲突。请先比对本地和线上最新数据，确认差异后再发布，避免覆盖其他更新。';
  if (/publication baseline missing/.test(message)) return '缺少上次发布的统计数据。请先用 pnpm stats:hydrate 同步最新发布版本。';
  const mismatch = /Statistics publication title mismatch: (stats-\d+-\d+) run (\d+|unknown)/.exec(message);
  if (mismatch) return `GitHub 发布任务 ${mismatch[2] === 'unknown' ? '' : mismatch[2]} 的标题仍与请求 ${mismatch[1]} 不符，无法确认发布结果。请先核对原任务，不要重复提交。后续静态文件尚未同步。`;
  if (/GitHub has not confirmed statistics publication/.test(message)) return '等待 GitHub 确认发布已超过一小时。请先核对原任务的运行状态，不要重复提交。';
  if (/Statistics dispatch not confirmed/.test(message)) return '提交后 10 分钟仍未找到对应的 GitHub 发布任务。已保留统计结果，下次启动将先核对原请求。';
  const release = /Statistics publication failed; baseline retained: (https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/actions\/runs\/\d+)/.exec(message);
  if (release) return `线上统计发布失败，已保留上次发布记录。请打开以下任务，查看失败步骤后再补发。\n${release[1]}`;
  if (/Statistics publication failed|Remote verification failed/.test(message)) return '线上统计发布或校验失败。请检查发布任务和线上文件，确认已完成的步骤后再补发。';
  if (/git push|failed to push|gh run list|git-remote-https/.test(message)) return '与 GitHub 同步失败。请检查网络、登录权限和远端分支状态，确认是否已发布后再试。';
  if (/CommandExitError: ssh /.test(message)) return '服务器上的统计命令执行失败。请查看日志中的远程命令输出，确认连接状态及线上数据是否已更新。';
  if (/fetch failed|ECONN|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|TLS connection|socket hang up/.test(message)) return '网络请求失败，未能正常连接服务器。' + network;
  if (/下载文件不是合法 ZIP/.test(message)) return '下载的 WCA 压缩包未通过完整性检查。请检查网络后重新下载。';
  const exited = /([\w.-]+) exited with (\d+); see (.+)/.exec(message);
  if (exited) return `${exited[1]} 计算异常退出（退出码 ${exited[2]}）。请查看该任务的独立日志。\n${exited[3]}`;
}

export function stoppedMessage(reason: string, protectedStop: boolean) {
  return protectedStop ? `${reason}\n已触发保护，未自动重试。${reason.includes(review) ? '' : '\n' + review}` : reason;
}
