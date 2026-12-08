const number = n => n.toLocaleString(document.documentElement.lang);
function element(tag, text, cls) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}

function renderRanking(list, rows, valueOf, isCurrent) {
  const max = Math.max(1, ...rows.map(valueOf));
  list.replaceChildren(...rows.map(entry => {
    const value = valueOf(entry);
    const row = element('li');
    if (isCurrent(entry)) row.setAttribute('aria-current', 'true');
    const bar = element('progress');
    bar.max = max;
    bar.value = value;
    bar.setAttribute('aria-hidden', 'true');
    row.append(element('span', entry.name), bar, element('strong', number(value)));
    return row;
  }));
}

export function initDashboard({ byId, t, request, onOpen, setLoading, snapshot = {}, remember = () => {} }) {
  let days = 30, generation = 0, selected = 0, repository, ci, loadingCI = false;
  let repositoryKey = '', teamKey = '', teamAnimation;
  const repositories = snapshot.repository ?? {};
  byId('commit-chart').setAttribute('aria-label',t('每日提交','Daily commits'));
  document.querySelector('.range').setAttribute('aria-label',t('日期范围','Date range'));
  const identityName = byId('git-identity-name');
  const identitySwitch = byId('git-identity-switch');
  const identityStatus = byId('git-identity-status');
  const switchLabel = t('切换 Git 署名', 'Switch Git author');
  identitySwitch.setAttribute('aria-label', switchLabel);
  const identityLabels = { yuan: 'cuber_yuan', huizhi: 'huizhiLLL' };
  let identityRequest = 0, currentIdentity = '', rankingAuthor = '', identityKey = '';

  function renderTeamRanking(animate = false) {
    if (!repository) return;
    const rows = repository.authorCounts;
    const nextKey = JSON.stringify([rankingAuthor, rows.map(({ name, count }) => [name, count])]);
    if (nextKey === teamKey) return;
    teamKey = nextKey;
    const team = byId('team-commits');
    teamAnimation?.cancel();
    renderRanking(team, rows, row => row.count, row => row.name === rankingAuthor);
    if (!rows.length) team.append(element('li', t('此时段没有提交。','No commits in this period.')));
    else if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      teamAnimation = team.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    }
  }

  function showIdentity({ author, profiles, globalAuthor, canonicalAuthor = author }) {
    const nextKey = JSON.stringify([author, profiles, globalAuthor, canonicalAuthor]);
    if (nextKey === identityKey) return;
    identityKey = nextKey;
    if (rankingAuthor !== canonicalAuthor) {
      rankingAuthor = canonicalAuthor;
      renderTeamRanking();
    }
    identityLabels.ruimin = globalAuthor;
    currentIdentity = profiles.find(profile => identityLabels[profile] === author) || '';
    identityName.hidden = !author || !!profiles.length;
    identityName.textContent = author ? t('Git 署名 ', 'Git author ') + author : '';
    identitySwitch.hidden = !profiles.length;
    const options = profiles.map(profile => {
      const option = element('option', identityLabels[profile]);
      option.value = profile;
      return option;
    });
    if (!currentIdentity) {
      const current = element('option', author || switchLabel);
      current.value = '';
      current.disabled = true;
      options.unshift(current);
    }
    identitySwitch.replaceChildren(...options);
    identitySwitch.value = currentIdentity;
  }

  if (snapshot.identity) showIdentity(snapshot.identity);

  async function loadIdentity() {
    if (identitySwitch.disabled) return;
    const sequence = ++identityRequest;
    try {
      const identity = await request('/git-identity');
      if (sequence === identityRequest) {
        showIdentity(identity);
        remember('identity', identity);
      }
    } catch {
      if (sequence === identityRequest && !snapshot.identity) {
        identityStatus.textContent = t('无法读取 Git 署名。', 'Could not read the Git author.');
      }
    }
  }

  identitySwitch.onchange = async () => {
    const profile = identitySwitch.value;
    if (!profile) return;
    ++identityRequest;
    identitySwitch.disabled = true;
    try {
      const identity = await request('/git-identity/' + encodeURIComponent(profile), 'POST');
      showIdentity(identity);
      remember('identity', identity);
      identityStatus.textContent = t('已更新本仓库的 Git 署名。', 'Updated the Git author for this repository.');
    } catch {
      identityStatus.textContent = t('切换失败，请刷新后重试。', 'Could not switch the Git author. Refresh and try again.');
    } finally {
      identitySwitch.value = currentIdentity;
      identitySwitch.disabled = false;
    }
  };

  const hoursBridge = window.webkit?.messageHandlers.workbenchHoursRequest;
  let hoursRequest = '', hoursTimeout;
  let hoursState = '';
  let renderedHours = '', hoursAnimation;
  let previousHours = window.cubeRootCachedHours ?? {};
  delete window.cubeRootCachedHours;
  const hoursStatus = byId('work-hours-status'), hoursLogin = byId('work-hours-login');
  const hours = byId('work-hours');
  byId('work-hours-link').href = 'https://cuberoot.me' + t('/zh','') + '/admin/team?section=communication';

  async function loadHours({ signIn = false } = {}) {
    if (!hoursBridge) return;
    const requestId = crypto.randomUUID();
    hoursRequest = requestId;
    if (!signIn) {
      hoursState = 'loading';
      hoursLogin.hidden = true;
      const lastRows = previousHours[days];
      hoursStatus.textContent = lastRows && !lastRows.length ? t('此时段没有工时记录。','No work hours in this period.') : '';
      displayHours(lastRows ?? [], false);
    }
    clearTimeout(hoursTimeout);
    const unavailable = () => window.cubeRootWorkHours({ request: requestId, state: 'unavailable' });
    try {
      const { server } = await request('/status', 'GET', AbortSignal.timeout(5000));
      if (hoursRequest !== requestId) return;
      if (server !== 'online') {
        window.cubeRootWorkHours({ request: requestId, state: 'offline' });
        return;
      }
      if (!signIn) hoursTimeout = setTimeout(unavailable, 20000);
      hoursBridge.postMessage({ days, request: requestId, signIn });
    } catch {
      unavailable();
    }
  }

  window.cubeRootWorkHours = ({ request, state, rows, resetCache }) => {
    if (request !== hoursRequest) return;
    clearTimeout(hoursTimeout);
    hoursState = state;
    const visibleRows = (rows ?? []).filter(row => row.hours > 0);
    if (state === 'guest' || state === 'denied' || resetCache) previousHours = {};
    if (state === 'ready') previousHours[days] = visibleRows;
    const showingPrevious = (state === 'offline' || state === 'unavailable') && Object.hasOwn(previousHours, days);
    hoursLogin.hidden = state !== 'guest' && state !== 'unavailable';
    hoursLogin.textContent = state === 'guest' ? t('登录查看工时','Sign in to view work hours') : t('重试','Retry');
    const messages = {
      denied: t('此账号没有查看工时的权限。','This account cannot view team hours.'),
      offline: t('本地服务器就绪后会自动加载工时。','Work hours will load when the local server is ready.'),
      unavailable: t('暂时无法读取工时。','Could not load work hours.'),
      ready: visibleRows.length ? '' : t('此时段没有工时记录。','No work hours in this period.'),
    };
    hoursStatus.textContent = showingPrevious ? '' : messages[state] || '';
    if (showingPrevious) hoursLogin.hidden = true;
    if (state !== 'ready') {
      if (state === 'guest' || state === 'denied') displayHours([], false);
      return;
    }
    displayHours(visibleRows, true);
  };

  function displayHours(visibleRows, animate) {
    const nextHours = JSON.stringify(visibleRows.map(({ name, hours, isCurrent }) => [name, hours, Boolean(isCurrent)]));
    if (nextHours === renderedHours) return;
    renderedHours = nextHours;
    hoursAnimation?.cancel();
    renderRanking(hours, visibleRows, row => row.hours, row => row.isCurrent);
    if (animate && visibleRows.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      hoursAnimation = hours.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    }
  }
  hoursLogin.onclick = () => void loadHours({ signIn: hoursState === 'guest' });
  const names = { feature: t('功能','Features'), fix: t('修复','Fixes'), docs: t('文档','Docs'), other: t('其他','Other') };
  const pages = ['dashboard', 'overview', 'ci', 'links'];
  const date = (at, options) => new Date(at).toLocaleDateString(document.documentElement.lang, options || { month:'short', day:'numeric' });
  const time = at => new Date(at).toLocaleTimeString(document.documentElement.lang, { hour:'2-digit', minute:'2-digit' });
  function open(page) {
    if (!pages.includes(page)) return;
    for (const key of pages) {
      byId(key).hidden = key !== page;
      byId(key+'-tab').setAttribute('aria-pressed', String(key === page));
    }
    byId('page-title').textContent = byId(page + '-tab').textContent;
    document.querySelector('main').scrollTop = 0;
    if (page === 'dashboard') { loadRepository(); loadCI(); void loadHours(); void loadIdentity(); }
    if (page === 'ci') loadCI();
    onOpen(page);
  }
  for (const key of pages) byId(key+'-tab').onclick = () => open(key);
  byId('dash-devices').onclick = () => open('overview');
  byId('dash-result').onclick = () => {
    open('overview');
    byId('launch-history-heading').focus();
    byId('launch-history').scrollIntoView({ block: 'start' });
  };
  for (const button of document.querySelectorAll('[data-days]')) {
    button.onclick = () => {
      days = Number(button.dataset.days);
      for (const item of button.parentNode.children) item.setAttribute('aria-pressed', String(item === button));
      loadRepository();
      void loadHours();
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
  function workingCopyNotes(s) {
    const notes = [
      s.conflicts && t('有 '+s.conflicts+' 个冲突文件待处理','Resolve '+s.conflicts+' conflicting files'),
      s.behind && t('当前分支落后本地记录的 '+s.upstream+' '+s.behind+' 次提交','Local branch is '+s.behind+' commits behind its tracking ref '+s.upstream),
      s.ahead && t('当前分支有 '+s.ahead+' 次提交领先跟踪分支','Local branch is '+s.ahead+' commits ahead of its tracking ref'),
      (s.staged || s.modified || s.untracked) && t('工作区变更','Working copy changes')+' · '+t('已暂存 ','Staged ')+s.staged+' / '+t('已修改 ','Modified ')+s.modified+' / '+t('未跟踪 ','Untracked ')+s.untracked,
    ].filter(Boolean);
    return notes.length ? notes : [t('工作区干净，未发现待处理的分支差异。','Clean working copy with no observed branch divergence.')];
  }
  function renderRepository(data, animate = false) {
    const previous = repository;
    repository = data;
    const key = JSON.stringify([
      data.status.branch, data.status.head, data.total, data.authors,
      Object.keys(names).map(type => data.types[type] || 0),
      data.authorCounts.map(({ name, count }) => [name, count]),
      data.daily.map(({ start, count }) => [start, count, data.highlights[start]?.map(commit => [commit.hash, commit.author])]),
    ]);
    if (key === repositoryKey) return;
    repositoryKey = key;
    byId('branch-label').textContent = '⑂  '+(data.status.branch || 'HEAD')+'  ·  '+(data.status.head || '').slice(0,8);
    byId('commit-total').textContent = data.total.toLocaleString(document.documentElement.lang, { useGrouping: false });
    byId('authors').textContent = number(data.authors) + t(' 个作者', data.authors === 1 ? ' author' : ' authors');
    renderTeamRanking(animate);
    byId('brief').disabled = false;
    byId('brief').textContent = t('复制开发简报','Copy dev brief');
    const peak = Math.max(...data.daily.map(d => d.count));
    byId('max-tick').textContent = number(peak);
    byId('first-day').textContent = date(data.daily[0].start);
    byId('last-day').textContent = date(data.daily.at(-1).start);
    const chart = byId('commit-chart');
    const hadFocus = chart.contains(document.activeElement);
    chart.replaceChildren(...data.daily.map((day,i) => {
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
    const lastDay = data.daily.length - 1;
    const previousDay = previous?.daily.length === data.daily.length && selected < lastDay
      ? data.daily.findIndex(day => day.start === previous.daily[selected].start)
      : -1;
    selectDay(previousDay === -1 ? lastDay : previousDay, hadFocus);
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
  }
  async function loadRepository() {
    const sequence = ++generation;
    const range = days;
    const cached = repositories[range];
    if (cached && cached !== repository) renderRepository(cached);
    setLoading('repository-loading', cached ? '' : t('正在读取仓库', 'Reading repository'));
    byId('dashboard').setAttribute('aria-busy', String(!cached));
    byId('dash-error').textContent = '';
    byId('dash-refresh').disabled = !cached;
    byId('brief').disabled = !cached;
    try {
      const data = await request('/repository?days='+range);
      if (sequence === generation) {
        repositories[range] = data;
        remember('repository', repositories);
        renderRepository(data, Boolean(cached));
      }
    } catch (error) {
      if (sequence === generation && !cached) byId('dash-error').textContent = t('仓库数据未更新。','Repository data was not updated. ')+error.message;
    } finally {
      if (sequence === generation) {
        byId('dash-refresh').disabled = false;
        byId('dashboard').setAttribute('aria-busy','false');
        setLoading('repository-loading');
      }
    }
  }
  byId('dash-refresh').onclick = () => { loadRepository(); loadCI(); void loadHours(); void loadIdentity(); byId('refresh').click(); };
  function group(run) {
    if (run.status !== 'completed') return 'active';
    if (['failure','timed_out','action_required','startup_failure','stale'].includes(run.conclusion)) return 'failed';
    return run.conclusion === 'success' ? 'success' : 'other';
  }
  const groups = {success:t('成功','Passed'),failed:t('异常','Problems'),active:t('进行中','Active'),other:t('其他','Other')};
  function runURL(run) { return 'https://github.com/2017YANR02/cuberoot.me/actions/runs/'+Number(run.databaseId); }
  function paintCI() {
    const container = byId('ci-rows'); container.replaceChildren();
    byId('ci-install').hidden = ci?.unavailable !== 'missing';
    byId('ci-install-guide').hidden = true;
    if (!ci || ci.unavailable) return;
    const filter = byId('ci-filter').value;
    const runs = ci.runs.filter(run => filter === 'all' || group(run) === filter);
    for (const run of runs) {
      const title = run.displayTitle || run.workflowName;
      const row = element('div', null, 'run-row');
      const link = element('a', title, 'run-title');
      link.href = runURL(run); link.target = '_blank'; link.rel = 'noopener';

      const state = group(run);
      const indicator = element('span', null, 'ci-state ' + state);
      indicator.setAttribute('role', 'img');
      indicator.setAttribute('aria-label', groups[state]);
      indicator.title = groups[state];

      const detail = element('div', null, 'run-detail');
      const metadata = element('div', null, 'run-meta');
      if (run.workflowName && run.workflowName !== title) {
        metadata.append(element('span', run.workflowName, 'run-workflow'));
      }
      if (run.headBranch) metadata.append(element('code', run.headBranch, 'run-branch'));
      detail.append(link);
      if (metadata.childElementCount) detail.append(metadata);

      const timestamp = element('time', date(run.createdAt) + ' ' + time(run.createdAt), 'run-time');
      timestamp.dateTime = run.createdAt;
      row.append(indicator, detail, timestamp);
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
      const label = t('正在读取 GitHub Actions','Reading GitHub Actions');
      setLoading('ci-loading', label);
      ci = await request('/ci');
      if (ci.unavailable !== 'missing') awaitingManualInstall = false;
      const errors = { missing:t('需要 GitHub CLI 才能在这里显示运行记录。','Install GitHub CLI to see workflow runs here.'),
        auth:t('已找到 GitHub CLI。请在终端运行 gh auth login 登录，再刷新运行记录。','GitHub CLI is installed. Run gh auth login in a terminal, then refresh the runs.'),
        network:t('暂时无法连接 GitHub 或读取该仓库。','GitHub or the repository is unavailable.') };
      info.textContent = ci.unavailable ? errors[ci.unavailable] : t('最近 ','Latest ')+ci.runs.length+t(' 次运行 · 更新于 ',' runs · Updated ')+time(ci.at);
      paintCI();
    } catch (error) { info.textContent = error.message; }
    finally {
      loadingCI = false;
      byId('ci-refresh').disabled = false;
      byId('ci-install').disabled = false;
      setLoading('ci-loading');
    }
  }
  byId('ci-install').onclick = async () => {
    if (installing || loadingCI) return;
    installing = true;
    byId('ci-refresh').disabled = true;
    byId('ci-install').disabled = true;
    byId('ci-install-guide').hidden = true;
    const info = byId('ci-info');
    setLoading('ci-loading', t('正在安装 GitHub CLI','Installing GitHub CLI'));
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
      setLoading('ci-loading');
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
  window.addEventListener('focus', () => {
    if (awaitingManualInstall) void loadCI();
    if (!byId('dashboard').hidden) void loadIdentity();
  });
  byId('ci-filter').append(new Option(groups.other,'other'));
  byId('ci-filter').onchange = paintCI; byId('ci-refresh').onclick = loadCI;
  byId('selected-day').disabled = true;
  byId('brief').onclick = async () => {
    if (!repository) return;
    const runs = ci?.runs;
    const failures = (runs || []).filter(run => group(run) === 'failed');
    const ciSummary = runs ? t('最近 '+runs.length+' 次运行，'+failures.length+' 次异常',
      'Last '+runs.length+' runs, '+failures.length+' problems') : byId('ci-info').textContent;
    const r = repository, text = [
      '# CubeRoot Dev · '+date(r.asOf)+' '+time(r.asOf),
      byId('branch-label').textContent, r.daily.length+t(' 天 · ',' days · ')+number(r.total)+t(' 次提交',' commits'),
      t('本地服务器','Local server')+' · '+byId('dash-server').textContent,
      t('设备目标','Device targets')+' · '+byId('dash-devices').textContent+' · '+byId('device-summary').textContent,
      t('最近设备启动','Last launch')+' · '+byId('dash-result').textContent+' '+byId('dash-last').textContent,
      ...workingCopyNotes(r.status),
      '', 'GitHub Actions · '+ciSummary,
      ...failures.slice(0,3).map(run => '- '+run.workflowName+' · '+run.displayTitle+' '+runURL(run)),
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
  return {
    open,
    updateServerState(server) {
      if (server === 'online' && hoursState === 'offline' && !byId('dashboard').hidden) void loadHours();
    },
  };
}
