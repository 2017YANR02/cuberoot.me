import { renderCharts } from './charts.js';
export function initInsights({ byId, t, request, labels }) {
  for (const link of document.querySelectorAll('a[href^="https://cuberoot.me/zh/"]')) {
    if (document.documentElement.lang === 'en') link.pathname = link.pathname.replace(/^\/zh\//, '/');
  }
  const seconds = ms => (ms / 1000).toLocaleString(document.documentElement.lang, { maximumFractionDigits: 1 }) + ' s';
  async function refresh() {
    const note = byId('insights-note');
    byId('sync').disabled = true;
    try {
      const { activity: a, git } = await request('/activity');
      byId('metrics').replaceChildren(...[
        [t('启动次数', 'Launches'), a.total], [t('失败次数', 'Failures'), a.failed],
        [t('完成任务成功率', 'Completed success rate'), a.successRate === null ? '—' : Math.round(a.successRate * 100) + '%'],
        [t('成功耗时中位数', 'Median time to open'), a.medianMs === null ? '—' : seconds(a.medianMs)],
      ].map(([label,value]) => {
        const group = document.createElement('div'), title = document.createElement('dt'), count = document.createElement('dd');
        title.textContent = label; count.textContent = value; group.append(title, count); return group;
      }));
      const gitBox = byId('git');
      gitBox.replaceChildren();
      if (git.error) gitBox.textContent = git.error;
      else {
        for (const text of [git.branch, git.head?.slice(0,8), t('已暂存', 'Staged') + ' ' + git.staged,
          t('已修改', 'Modified') + ' ' + git.modified, t('未跟踪', 'Untracked') + ' ' + git.untracked,
          t('冲突', 'Conflicts') + ' ' + git.conflicts,
          git.upstream && [git.upstream, '↑' + git.ahead, '↓' + git.behind].join(' ')].filter(Boolean)) {
          const item = document.createElement('span'); item.textContent = text; gitBox.append(item);
        }
      }
      byId('diagnose').hidden = !a.lastFailure;
      renderCharts(a, { byId, t });
      const renderHistory = () => {
        const onlyProblems = byId('failures').checked;
        const jobs = onlyProblems ? a.problems : a.recent;
        const history = byId('history');
        history.replaceChildren(...jobs.map(job => {
          const row = document.createElement('details'), heading = document.createElement('summary');
          const name = document.createElement('b'), outcome = document.createElement('span'), time = document.createElement('small');
          name.textContent = job.name; outcome.textContent = labels[job.state] || labels[job.stage] || labels.prepare;
          outcome.dataset.state = job.state;
          time.textContent = new Date(job.started).toLocaleString(document.documentElement.lang) + (job.finished ? ' · ' + seconds(job.finished - job.started) : '');
          heading.append(outcome, name, time); row.append(heading);
          if (job.stages?.length) {
            const steps = document.createElement('ol'); steps.className = 'stages';
            const names = { prepare: t('环境检查','Environment'), boot: t('连接设备','Device boot'), build: t('构建与安装','Build & install'),
              launch: t('打开应用','Open app'), download: t('下载镜像','Download'), create: t('创建设备','Create device') };
            const spans = job.stages.map((stage,i) => ({
              name: names[stage.name] || labels[stage.name] || stage.name,
              duration: Math.max(0, (job.stages[i+1]?.at || job.finished || Date.now()) - stage.at),
            }));
            const longest = Math.max(...spans.map(stage => stage.duration), 1);
            for (const stage of spans) {
              const step = document.createElement('li'), name = document.createElement('span'), bar = document.createElement('progress');
              const elapsed = document.createElement('span');
              name.textContent = stage.name; elapsed.textContent = seconds(stage.duration);
              bar.max = longest; bar.value = stage.duration; bar.setAttribute('aria-label', stage.name);
              step.append(name,bar,elapsed); steps.append(step);
            }
            row.append(steps);
          }
          if (job.detail || !job.stages?.length) {
            const detail = document.createElement('pre');
            detail.textContent = job.detail || time.textContent;
            row.append(detail);
          }
          return row;
        }));
        if (!jobs.length) history.textContent = onlyProblems ? t('这段时间没有异常启动。','No recorded launch problems in this period.')
          : t('首次从工作台或桌宠启动设备后，这里会显示记录。','Open a device from the workspace or desktop pet to see its history.');
      };
      byId('failures').onchange = renderHistory;
      renderHistory();
      note.textContent = '';
    } catch(error) {note.textContent = error.message;}
    finally {byId('sync').disabled = false;}
  }
  byId('sync').onclick = refresh;
  const modal = byId('export'), payload = byId('payload');
  async function showExport(mode) {
    const config = mode === 'config';
    byId('export-title').textContent = config ? t('连接 AI 工具','Connect an AI tool') : t('诊断上下文','Diagnostic context');
    byId('export-info').textContent = config
      ? t('将下面的本机配置添加到支持 stdio MCP 的客户端，即可查询工作台状态和启动记录。','Add this local configuration to a stdio MCP client to query workspace status and launch history.')
      : t('可复制给 AI 排查问题。内容包含本机设备名、代码状态和最近的错误输出。','Copy this snapshot to troubleshoot with an AI. It includes local device names, working copy status and recent error output.');
    if (mode === 'failure') {
      byId('export-title').textContent = t('诊断最近一次失败','Diagnose latest failure');
      byId('export-info').textContent = t('下方区分了实际错误输出和后续检查建议。','The report separates recorded errors from suggested checks.');
    }
    payload.value = ''; byId('copy').disabled = true; byId('copy').textContent = t('复制','Copy');
    modal.showModal();
    try { payload.value = JSON.stringify(await request(config ? '/ai-config' : mode === 'failure' ? '/failure' : '/context'), null, 2); byId('copy').disabled = false; }
    catch(error) {payload.value = error.message;}
  }
  byId('context').onclick = () => showExport('context');
  byId('config').onclick = () => showExport('config');
  byId('diagnose').onclick = () => showExport('failure');
  byId('close-export').onclick = () => modal.close();
  byId('copy').onclick = async () => {
    payload.select();
    try { await navigator.clipboard.writeText(payload.value); } catch {
      if (!document.execCommand('copy')) {byId('copy').textContent = t('请使用系统复制','Use system copy'); return;}
    }
    byId('copy').textContent = t('已复制','Copied');
  };
  return refresh;
}
