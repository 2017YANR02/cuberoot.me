export function initInsights({ byId, t, request, labels, setLoading }) {
  for (const link of document.querySelectorAll('a[href^="https://cuberoot.me/zh/"]')) {
    if (document.documentElement.lang === 'en') link.pathname = link.pathname.replace(/^\/zh\//, '/');
  }
  const seconds = ms => (ms / 1000).toLocaleString(document.documentElement.lang, { maximumFractionDigits: 1 }) + ' s';
  const stageNames = { prepare: t('环境检查','Environment'), boot: t('连接设备','Device boot'),
    build: t('构建与安装','Build & install'), launch: t('打开应用','Open app'),
    download: t('下载镜像','Download'), create: t('创建设备','Create device') };
  async function refresh() {
    const note = byId('insights-note');
    if (byId('sync').disabled) return;
    byId('sync').disabled = true;
    setLoading('insights-loading', t('正在读取诊断记录', 'Reading diagnostic history'));
    try {
      const { activity: a } = await request('/activity');
      byId('week-summary').textContent = t('最近 7 天 · '+a.total+' 次启动', 'Last 7 days · '+a.total+' launches');
      const renderHistory = () => {
        const onlyProblems = byId('failures').checked;
        const jobs = onlyProblems ? a.problems : a.recent;
        const history = byId('history');
        history.replaceChildren(...jobs.map(job => {
          const row = document.createElement('li');
          const name = document.createElement('strong'), outcome = document.createElement('span');
          name.textContent = job.name;
          outcome.textContent = labels[job.state] || labels[job.stage] || labels.prepare;
          outcome.dataset.state = job.state;
          const meta = document.createElement('small');
          const parts = [new Date(job.started).toLocaleString(document.documentElement.lang)];
          if (job.finished) {
            parts.push(t('总耗时 ', 'Total ') + seconds(job.finished - job.started));
            let longest = 0, stageName = '';
            for (const [i, stage] of (job.stages ?? []).entries()) {
              const elapsed = (job.stages[i + 1]?.at ?? job.finished) - stage.at;
              if (elapsed > longest) { longest = elapsed; stageName = stage.name; }
            }
            if (stageName) parts.push((stageNames[stageName] || labels[stageName] || stageName) + ' ' + seconds(longest));
          }
          meta.textContent = parts.join(' · ');
          row.append(name, outcome, meta);
          if (job.detail && ['failed', 'interrupted'].includes(job.state)) {
            const error = document.createElement('small');
            error.textContent = job.detail.trim().split(/\r?\n/).filter(Boolean).at(-1);
            row.append(error);
          }
          return row;
        }));
        const empty = byId('history-empty');
        empty.hidden = jobs.length > 0;
        empty.textContent = onlyProblems ? t('这段时间没有异常启动。','No recorded launch problems in this period.')
          : t('首次从工作台或桌宠启动设备后，这里会显示记录。','Open a device from the workspace or desktop pet to see its history.');
      };
      byId('failures').onchange = renderHistory;
      renderHistory();
      note.textContent = '';
    } catch(error) {note.textContent = error.message;}
    finally {byId('sync').disabled = false; setLoading('insights-loading');}
  }
  byId('sync').onclick = refresh;
  const modal = byId('export'), payload = byId('payload');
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
