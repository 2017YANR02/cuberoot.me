export function initInsights({ byId, t, request, labels, setLoading }) {
  for (const link of document.querySelectorAll('a[href^="https://cuberoot.me/zh/"]')) {
    if (document.documentElement.lang === 'en') link.pathname = link.pathname.replace(/^\/zh\//, '/');
  }
  const seconds = ms => (ms / 1000).toLocaleString(document.documentElement.lang, { maximumFractionDigits: 1 }) + ' s';
  const stageNames = { prepare: t('环境检查','Environment'), boot: t('连接设备','Device boot'),
    sync: t('同步资源','Sync assets'), compile: t('编译应用','Compile app'),
    waitForSimulator: t('等待模拟器就绪','Wait for simulator'),
    install: t('安装应用','Install app'), connect: t('连接预览服务','Connect preview'),
    check: t('核对开发版','Check installed app'), resume: t('切回应用','Resume app'),
    build: t('构建与安装','Build & install'), launch: t('打开应用','Open app'),
    download: t('下载镜像','Download'), create: t('创建设备','Create device') };
  let queued = false;
  async function refresh() {
    const note = byId('insights-note');
    if (byId('sync').disabled) { queued = true; return; }
    byId('sync').disabled = true;
    setLoading('insights-loading', t('正在读取诊断记录', 'Reading diagnostic history'));
    try {
      const { activity: a } = await request('/activity', 'GET', AbortSignal.timeout(10000));
      byId('week-summary').textContent = t('最近 7 天共 '+a.total+' 次启动', a.total+' launches in the last 7 days');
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
          meta.textContent = parts.join('    ');
          row.append(name, outcome, meta);
          if (job.state === 'opening') {
            outcome.remove();
            showLaunchProgress(row, job, labels, t);
          }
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
    finally {
      byId('sync').disabled = false;
      setLoading('insights-loading');
      if (queued) { queued = false; void refresh(); }
    }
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

// Show milestones, never a time-based percentage. Cached installs skip build steps.
export function showLaunchProgress(parent, job, labels, t) {
  let box = parent.querySelector('.launch-progress');
  if (!job) { box?.remove(); return; }
  if (!box) {
    box = document.createElement('div');
    box.className = 'launch-progress';
    box.append(document.createElement('span'), document.createElement('time'), document.createElement('progress'));
    parent.append(box);
  }
  const [label, elapsed, bar] = box.children;
  const stage = job.stage || 'prepare';
  label.textContent = job.stopping ? labels.stopping : labels[stage] || labels.prepare;
  bar.setAttribute('aria-label', label.textContent);
  // Preparation, device, build, installation, connection, launch.
  const step = { prepare: 0, boot: 1, check: 1, build: 2, sync: 2, compile: 3, waitForSimulator: 3, install: 4, connect: 5, launch: 6, resume: 6 }[stage];
  bar.max = 7;
  if (step) bar.value = step;
  else bar.removeAttribute('value');
  elapsed.dataset.started = job.started;
  elapsed.dataset.estimatedEnd = job.stopping ? '' : job.estimatedEnd || '';
  elapsed.dataset.prefix = t('已用 ', 'Elapsed ');
  elapsed.dataset.remaining = t('约剩 ', 'Left ~');
  elapsed.dataset.over = t('已超出预估', 'Over estimate');
  updateElapsed(elapsed);
}

function updateElapsed(elapsed) {
  const duration = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  const now = Date.now();
  const used = elapsed.dataset.prefix + duration(Math.max(0, Math.floor((now - Number(elapsed.dataset.started)) / 1000)));
  const left = Math.ceil((Number(elapsed.dataset.estimatedEnd) - now) / 1000);
  elapsed.textContent = elapsed.dataset.estimatedEnd ? (left > 0 ? elapsed.dataset.remaining + duration(left) : elapsed.dataset.over) : used;
  elapsed.title = used;
}

setInterval(() => {
  if (!document.hidden || window.cubeRootPanelVisible) document.querySelectorAll('.launch-progress time').forEach(updateElapsed);
}, 1000);
