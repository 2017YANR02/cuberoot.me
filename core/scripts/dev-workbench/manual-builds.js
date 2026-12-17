export function initBuilds({ byId, t, request }) {
  const panel = byId('build-panel');
  const states = {
    queued: t('排队中', 'Queued'), dispatch: t('正在提交', 'Submitting'),
    running: t('构建中', 'Building'), deps: t('准备依赖', 'Preparing'),
    sync: t('同步资源', 'Syncing'), web: t('构建网页资源', 'Bundling'),
    cancelled: t('已停止', 'Stopped'), stopping: t('正在停止', 'Stopping'),
    success: t('已完成', 'Built'), failed: t('构建失败', 'Failed'),
    unknown: t('状态未知', 'Unknown'),
  };
  const cloudMessages = {
    loading: t('检查云端…', 'Checking…'),
    unavailable: t('云端未就绪', 'Unavailable'),
    disabled: t('云端已停用', 'Cloud disabled'),
    missing: t('缺少 GitHub CLI', 'Missing GitHub CLI'),
    auth: t('请登录 GitHub', 'Sign into GitHub'),
    network: t('云端离线', 'Cloud offline'),
  };
  const cards = [...byId('build-cards').querySelectorAll('button')].map(button => {
    const name = button.querySelector('strong').textContent;
    const label = button.querySelector('small');
    const time = document.createElement('time');
    const tile = element('div', '', 'build-tile');
    const stop = element('button', t('停止', 'Stop'), 'build-stop');
    stop.hidden = true;
    stop.setAttribute('aria-label', t('停止构建 ', 'Stop build for ') + name);
    button.replaceWith(tile);
    button.append(time);
    tile.append(button, stop);
    const platform = button.value;
    button.onclick = () => submit(platform);
    stop.onclick = () => submit(platform, stop.dataset.id);
    return { button, tile, stop, name, label, time, platform, cloud: button.hasAttribute('data-cloud'), idle: label.textContent };
  });
  let snapshot, timer, generation = 0, cloudState = 'loading', checking = false;
  const pending = new Map();

  function message(value) {
    byId('build-error').hidden = !value;
    byId('build-error').textContent = value;
  }
  function element(tag, value, cls) {
    const node = document.createElement(tag);
    node.textContent = value;
    if (cls) node.className = cls;
    return node;
  }
  function showActions(name, job) {
    const item = element('div', '');
    const line = element('div', '', 'ci-controls');
    if (!job.log) line.append(element('strong', name));
    if (job.sha) line.append(element('code', job.sha));
    for (const [url, label] of [[job.download, t('下载测试包', 'Download package')], [job.url, t('GitHub 日志', 'GitHub logs')]]) {
      if (!url) continue;
      const link = element('a', label);
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener';
      line.append(link);
    }
    if (job.state === 'success' && !job.url) {
      const reveal = element('button', t('在访达中显示', 'Show in Finder'));
      reveal.onclick = async () => {
        try { await request('/builds/reveal/' + job.platform, 'POST'); }
        catch { message(t('无法找到构建产物。', 'Could not locate the build output.')); }
      };
      line.append(reveal);
    }
    if (job.log) {
      const log = element('details', '');
      log.append(element('summary', name + t(' 失败详情', ' failure details')), element('pre', job.log));
      item.append(log);
    }
    if (line.childElementCount) item.append(line);
    return item;
  }

  function timing(job) {
    if (!job) return '';
    if (job.end) {
      const elapsed = Math.max(0, Math.floor((job.end - job.start) / 1000));
      return Math.floor(elapsed / 60) + ':' + String(elapsed % 60).padStart(2, '0');
    }
    if (!job.estimatedEnd) return '';
    const seconds = Math.ceil((job.estimatedEnd - Date.now()) / 1000);
    if (seconds <= 0) return t('已超出预估', 'Over estimate');
    const remaining = seconds < 60 ? seconds + t(' 秒', 's') : Math.ceil(seconds / 60) + t(' 分钟', 'm');
    return t('约剩 ', '~') + remaining + t('', ' left');
  }

  function paint() {
    const running = snapshot?.jobs.filter(job => !job.end).length || 0;
    byId('export-status').textContent = running ? t('正在导出 ', 'Exporting ') + running : '';
    for (const { button, tile, stop, name, platform, label, time, idle, cloud } of cards) {
      const job = snapshot?.jobs.find(j => j.platform === platform);
      const starting = pending.get(platform) === 'start';
      const stopping = pending.get(platform) === 'cancel' || job?.stopping;
      stop.hidden = starting || !job?.id || Boolean(job.end);
      stop.disabled = Boolean(stopping);
      stop.dataset.id = job?.id || '';
      const busy = starting || (job && !job.end);
      const blocked = cloud && cloudState !== 'ready';
      tile.hidden = !cloud && snapshot?.mac === false;
      button.disabled = !snapshot || blocked || Boolean(busy);
      button.dataset.state = busy ? 'active' : blocked ? 'offline' : job?.state || 'idle';
      label.textContent = starting ? t('启动中', 'Starting') : stopping ? states.stopping : busy ? states[job.state]
        : blocked ? cloudMessages[cloudState] : job ? states[job.state] : idle;
      time.textContent = starting || stopping ? '' : timing(job);
      if (job?.cancelFailed) time.textContent = t('停止失败，可重试', 'Stop failed, retry');
      const source = cloud ? t('GitHub 的 main 分支', 'GitHub main')
        : t('本机当前代码，含未提交改动', 'This Mac, including uncommitted changes');
      const action = t('导出 ', 'Export ') + name;
      const basis = job?.samples ? t('参考最近 ', 'Based on ') + job.samples + t(' 次成功构建', ' recent successful builds')
        : t('暂无历史记录，按平台粗估', 'Rough estimate without build history');
      button.title = busy ? [job?.step || label.textContent, job?.estimatedEnd && basis].filter(Boolean).join('\n') : blocked
        ? (cloudState === 'unavailable' ? t('请确认 main 已包含手动构建工作流，且账号可访问。', 'Check workflow access and availability on main.') : label.textContent)
        : action + ' (' + source + ')';
      button.setAttribute('aria-label', [button.disabled ? name : action, label.textContent, time.textContent].join(' ').trim());

      const old = byId('build-' + platform);
      if (!job || starting || (!job.url && (!job.end || job.state === 'cancelled'))) { old?.remove(); continue; }
      // Preserve keyboard focus and expanded logs while other builds are polling.
      const key = job.start + '/' + (job.end || '');
      if (old?.dataset.key === key) continue;
      const node = showActions(name, job);
      node.id = 'build-' + platform;
      node.dataset.key = key;
      if (old) old.replaceWith(node);
      else byId('build-results').append(node);
    }
  }

  async function refresh() {
    clearTimeout(timer);
    if (byId('overview').hidden || pending.size) return;
    const current = ++generation;
    try {
      const data = await request('/builds');
      if (current !== generation) return;
      snapshot = data;
      paint();
      if (data.jobs.some(job => !job.end)) timer = setTimeout(refresh, 1000);
    } catch (error) {
      if (current !== generation) return;
      message(error.message);
      timer = setTimeout(refresh, 5000);
    }
  }
  async function submit(platform, cancelId) {
    if (pending.has(platform)) return;
    pending.set(platform, cancelId ? 'cancel' : 'start');
    generation++;
    message('');
    paint();
    try {
      const path = cancelId ? '/builds/cancel/' + cancelId : '/builds/start/' + platform;
      const data = await request(path, 'POST');
      // Merge only this card. Other requests may have completed out of order.
      const job = data.jobs.find(j => j.platform === platform);
      if (job) snapshot.jobs = [...snapshot.jobs.filter(j => j.platform !== platform), job];
    } catch (error) {
      message(cancelId ? t('未能确认停止，请检查构建状态。', 'Could not confirm cancellation. Check build status.') : error.message);
    }
    finally {
      pending.delete(platform);
      paint();
      if (!pending.size) await refresh();
    }
  }
  async function open() {
    void refresh();
    if (checking || !panel.open) return;
    checking = true;
    const { state } = await request('/builds/cloud').catch(() => ({ state: 'network' }));
    cloudState = state;
    checking = false;
    paint();
  }
  panel.ontoggle = () => { if (panel.open) void open(); };
  byId('refresh').addEventListener('click', open);
  return open;
}
