const number = n => n.toLocaleString(document.documentElement.lang);
function element(tag, text, cls) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}

export function initDashboard({ byId, t, request, refreshInsights }) {
  let days = 30, generation = 0, selected = 0, repository, ci, loadingCI = false;
  byId('commit-chart').setAttribute('aria-label',t('每日提交','Daily commits'));
  document.querySelector('.range').setAttribute('aria-label',t('日期范围','Date range'));
  const names = { feature: t('功能','Features'), fix: t('修复','Fixes'), docs: t('文档','Docs'), other: t('其他','Other') };
  const title = { dashboard:t('仪表盘','Dashboard'), overview:t('设备预览','Device preview'), insights:t('统计与诊断','Activity & diagnostics'), ci:t('持续集成','Continuous integration') };
  const date = (at, options) => new Date(at).toLocaleDateString(document.documentElement.lang, options || { month:'short', day:'numeric' });
  const time = at => new Date(at).toLocaleTimeString(document.documentElement.lang, { hour:'2-digit', minute:'2-digit' });
  function open(page) {
    for (const key of Object.keys(title)) {
      byId(key).hidden = key !== page;
      byId(key+'-tab').setAttribute('aria-pressed', String(key === page));
    }
    byId('page-title').textContent = title[page];
    document.querySelector('main').scrollTop = 0;
    if (page === 'dashboard') { loadRepository(); loadCI(); }
    if (page === 'ci') loadCI();
    if (page === 'insights') refreshInsights();
  }
  for (const key of Object.keys(title)) byId(key+'-tab').onclick = () => open(key);
  byId('pulse-more').onclick = () => open('ci');
  byId('dash-devices').onclick = () => open('overview');
  byId('dash-result').onclick = () => open('insights');
  byId('dash-server').onclick = () => { open('overview'); byId('open-site').focus(); };
  for (const button of document.querySelectorAll('[data-days]')) {
    button.onclick = () => {
      days = Number(button.dataset.days);
      for (const item of button.parentNode.children) item.setAttribute('aria-pressed', String(item === button));
      loadRepository();
    };
  }
  function showCommits(target, commits) {
    target.replaceChildren(...commits.map(commit => {
      const row = element('div', null, 'commit-row');
      const marker = element('i', null, 'swatch '+commit.type);
      const subject = element('div');
      subject.append(element('strong', commit.title), element('small', commit.author+' · '+date(commit.at)));
      row.append(marker, subject, element('code', commit.hash.slice(0,8)));
      return row;
    }));
    if (!commits.length) target.textContent = t('这段时间没有提交。','No commits in this period.');
  }
  function selectDay(index, focus = false) {
    selected = index;
    const day = repository.daily[index], chart = byId('commit-chart');
    for (const [i, button] of Array.from(chart.children).entries()) {
      button.setAttribute('aria-pressed', String(i === index));
      button.tabIndex = i === index ? 0 : -1;
    }
    if (focus) chart.children[index].focus();
    const detail = byId('selected-day');
    detail.textContent = date(day.start)+' · '+number(day.count)+t(' 次提交',' commits')+'  '+(byId('day-commits').hidden ? '▸' : '▾');
    showCommits(byId('day-commits'), repository.highlights[day.start] || []);
  }
  byId('selected-day').onclick = () => {
    byId('day-commits').hidden = !byId('day-commits').hidden;
    byId('selected-day').setAttribute('aria-expanded', String(!byId('day-commits').hidden));
    selectDay(selected);
  };
  function renderRepository(data) {
    repository = data;
    byId('branch-label').textContent = '⑂  '+(data.status.branch || 'HEAD')+'  ·  '+(data.status.head || '').slice(0,8);
    byId('commit-total').textContent = number(data.total);
    byId('authors').textContent = number(data.authors)+t(' 个提交作者',' commit authors');
    byId('brief').disabled = false;
    byId('brief').textContent = t('复制开发简报','Copy dev brief');
    byId('updated-at').textContent = t('更新于 ','Updated ')+time(data.asOf);
    const peak = Math.max(...data.daily.map(d => d.count));
    byId('period-caption').textContent = t('每日提交 · 当前分支','Daily commits · current branch');
    byId('max-tick').textContent = number(peak);
    byId('first-day').textContent = date(data.daily[0].start);
    byId('last-day').textContent = date(data.daily.at(-1).start);
    byId('commit-chart').replaceChildren(...data.daily.map((day,i) => {
      const point = element('button'), bar = element('i');
      point.title = date(day.start)+' · '+number(day.count);
      point.setAttribute('aria-label', point.title);
      bar.style.height = day.count / (peak || 1) * 100+'%';
      point.append(bar);
      point.onclick = () => selectDay(i);
      point.onkeydown = event => {
        if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? data.daily.length-1 : i+(event.key === 'ArrowLeft' ? -1 : 1);
        selectDay(Math.max(0, Math.min(next,data.daily.length-1)),true);
      };
      return point;
    }));
    byId('selected-day').disabled = false;
    selectDay(data.daily.length-1);
    let pct = 0;
    const segments = [], rows = [];
    for (const [key,name] of Object.entries(names)) {
      const count = data.types[key] || 0, end = pct + count/(data.total || 1)*100;
      segments.push('var(--'+key+') '+pct+'% '+end+'%'); pct = end;
      const row = element('div');
      row.append(element('i',null,'swatch '+key),element('span',name),element('b',number(count)));
      rows.push(row);
    }
    byId('mix-chart').style.backgroundImage = data.total ? 'conic-gradient('+segments.join(',')+')' : 'none';
    byId('mix-number').textContent = number(data.total);
    byId('mix-legend').replaceChildren(...rows);
    const attention = byId('attention-list'), s = data.status;
    const notes = [
      s.conflicts && t('有 '+s.conflicts+' 个冲突文件待处理','Resolve '+s.conflicts+' conflicting files'),
      s.behind && t('当前分支落后本地记录的 '+s.upstream+' '+s.behind+' 次提交','Local branch is '+s.behind+' commits behind its tracking ref '+s.upstream),
      s.ahead && t('当前分支有 '+s.ahead+' 次提交领先跟踪分支','Local branch is '+s.ahead+' commits ahead of its tracking ref'),
      (s.staged || s.modified || s.untracked) && t('工作区变更','Working copy changes')+' · '+t('已暂存 ','Staged ')+s.staged+' / '+t('已修改 ','Modified ')+s.modified+' / '+t('未跟踪 ','Untracked ')+s.untracked,
    ].filter(Boolean);
    attention.replaceChildren(...(notes.length ? notes : [t('工作区干净，未发现待处理的分支差异。','Clean working copy with no observed branch divergence.')]).map(note => element('p',note)));
    showCommits(byId('commit-feed'), data.recent);
  }
  async function loadRepository() {
    const sequence = ++generation;
    byId('dashboard').setAttribute('aria-busy','true');
    byId('dash-error').textContent = '';
    byId('dash-refresh').disabled = true; byId('brief').disabled = true;
    try {
      const data = await request('/repository?days='+days);
      if (sequence === generation) renderRepository(data);
    } catch (error) {
      if (sequence === generation) byId('dash-error').textContent = t('仓库数据未更新。','Repository data was not updated. ')+error.message;
    } finally {
      if (sequence === generation) {
        byId('dash-refresh').disabled = false;
        byId('dashboard').setAttribute('aria-busy','false');
      }
    }
  }
  byId('dash-refresh').onclick = () => { loadRepository(); loadCI(); byId('refresh').click(); };
  function group(run) {
    if (run.status !== 'completed') return 'active';
    if (['failure','timed_out','action_required','startup_failure','stale'].includes(run.conclusion)) return 'failed';
    return run.conclusion === 'success' ? 'success' : 'other';
  }
  const groups = {success:t('成功','Passed'),failed:t('异常','Problems'),active:t('进行中','Active'),other:t('其他','Other')};
  function runURL(run) { return 'https://github.com/2017YANR02/cuberoot.me/actions/runs/'+Number(run.databaseId); }
  function paintCI() {
    const container = byId('ci-rows'); container.replaceChildren(); byId('ci-totals').replaceChildren();
    const pulse = byId('ci-pulse'), caption = byId('pulse-caption');
    pulse.replaceChildren();
    byId('ci-install').hidden = ci?.unavailable !== 'missing';
    byId('ci-install-guide').hidden = true;
    if (!ci || ci.unavailable) {
      caption.textContent = byId('ci-info').textContent;
      return;
    }
    for (const run of [...ci.runs].reverse()) {
      const mark = element('a', null, group(run));
      mark.href = runURL(run); mark.target = '_blank'; mark.rel = 'noopener';
      mark.title = run.workflowName+' · '+groups[group(run)]+' · '+date(run.createdAt)+' '+time(run.createdAt);
      mark.setAttribute('aria-label', mark.title); pulse.append(mark);
    }
    const failureCount = ci.runs.filter(run => group(run) === 'failed').length;
    caption.textContent = t('最近 '+ci.runs.length+' 次运行，'+failureCount+' 次异常','Last '+ci.runs.length+' runs, '+failureCount+' problems');
    for (const [key,label] of Object.entries(groups)) {
      const button = element('button',label+'  '+ci.runs.filter(run => group(run) === key).length,key);
      button.onclick = () => { byId('ci-filter').value = key; paintCI(); };
      byId('ci-totals').append(button);
    }
    const filter = byId('ci-filter').value;
    const runs = ci.runs.filter(run => filter === 'all' || group(run) === filter);
    for (const run of runs) {
      const row = element('div',null,'run-row'), link = element('a',run.displayTitle || run.workflowName);
      link.href = runURL(run); link.target = '_blank'; link.rel = 'noopener';
      const detail = element('div');
      detail.append(link,element('small',run.workflowName+' · '+run.headBranch+' · '+date(run.createdAt)+' '+time(run.createdAt)));
      row.append(element('span',groups[group(run)],'ci-state '+group(run)),detail);
      container.append(row);
    }
    if (!runs.length) container.textContent = t('没有匹配的运行记录。','No matching runs.');
  }
  let installing = false, awaitingManualInstall = false;
  async function loadCI() {
    if (loadingCI || installing) return;
    loadingCI = true; byId('ci-refresh').disabled = true; byId('ci-install').disabled = true;
    const info = byId('ci-info');
    try {
      byId('pulse-caption').textContent = t('正在读取 GitHub…','Reading GitHub…');
      info.textContent = t('正在读取 GitHub Actions…','Reading GitHub Actions…');
      ci = await request('/ci');
      if (ci.unavailable !== 'missing') awaitingManualInstall = false;
      const errors = { missing:t('需要 GitHub CLI 才能在这里显示运行记录。','Install GitHub CLI to see workflow runs here.'),
        auth:t('已找到 GitHub CLI。请在终端运行 gh auth login 登录，再刷新运行记录。','GitHub CLI is installed. Run gh auth login in a terminal, then refresh the runs.'),
        network:t('暂时无法连接 GitHub 或读取该仓库。','GitHub or the repository is unavailable.') };
      info.textContent = ci.unavailable ? errors[ci.unavailable] : t('最近 ','Latest ')+ci.runs.length+t(' 次运行 · 更新于 ',' runs · Updated ')+time(ci.at);
      paintCI();
    } catch (error) { info.textContent = error.message; byId('pulse-caption').textContent = info.textContent; }
    finally { loadingCI = false; byId('ci-refresh').disabled = false; byId('ci-install').disabled = false; }
  }
  byId('ci-install').onclick = async () => {
    if (installing || loadingCI) return;
    installing = true;
    byId('ci-refresh').disabled = true;
    byId('ci-install').disabled = true;
    byId('ci-install-guide').hidden = true;
    const info = byId('ci-info');
    info.textContent = t('正在安装 GitHub CLI…','Installing GitHub CLI…');
    try {
      const { state } = await request('/ci/install', 'POST');
      if (state === 'manual') {
        awaitingManualInstall = true;
        info.textContent = t('已打开官方安装页。安装后返回这里即可重新检测。','The official installation page is open. Return here after installation to check again.');
        return;
      }
      if (state !== 'ready') throw Error();
    } catch {
      info.textContent = t('自动安装未完成。可以重试，或打开官方安装页。','Automatic installation did not finish. Retry or open the official installation page.');
      byId('ci-install-guide').hidden = false;
      return;
    } finally {
      installing = false;
      byId('ci-install').disabled = false;
      byId('ci-refresh').disabled = false;
    }
    await loadCI();
  };
  byId('ci-install-guide').onclick = async () => {
    try {
      await request('/ci/install-guide', 'POST');
      awaitingManualInstall = true;
    } catch (error) { byId('ci-info').textContent = error.message; }
  };
  window.addEventListener('focus', () => { if (awaitingManualInstall) void loadCI(); });
  byId('ci-filter').append(new Option(groups.other,'other'));
  byId('ci-filter').onchange = paintCI; byId('ci-refresh').onclick = loadCI;
  byId('selected-day').disabled = true;
  byId('brief').onclick = async () => {
    if (!repository) return;
    const r = repository, text = [
      '# CubeRoot Dev · '+date(r.asOf)+' '+time(r.asOf),
      byId('branch-label').textContent, r.daily.length+t(' 天 · ',' days · ')+number(r.total)+t(' 次提交',' commits'),
      t('本地服务器','Local server')+' · '+byId('dash-server').textContent,
      t('设备目标','Device targets')+' · '+byId('dash-devices').textContent+' · '+byId('device-summary').textContent,
      t('最近设备启动','Last launch')+' · '+byId('dash-result').textContent+' '+byId('dash-last').textContent,
      ...Array.from(byId('attention-list').children, line => line.textContent),
      '', 'GitHub Actions · '+byId('pulse-caption').textContent,
      ...(ci?.runs || []).filter(run => group(run) === 'failed').slice(0,3).map(run => '- '+run.workflowName+' · '+run.displayTitle+' '+runURL(run)),
      '', t('最近改动','Recent changes'), ...r.recent.slice(0,5).map(c => '- '+c.hash.slice(0,8)+' '+c.title),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      byId('brief').textContent = t('已复制','Copied');
    } catch {
      byId('export-title').textContent = t('开发简报','Development brief');
      byId('export-info').textContent = t('复制这份简报以交接当前工作。','Copy this brief to hand off the current work.');
      byId('payload').value = text;
      byId('copy').disabled = false; byId('copy').textContent = t('复制','Copy');
      byId('export').showModal();
    }
  };
  return {open};
}
