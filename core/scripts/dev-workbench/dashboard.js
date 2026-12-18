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

  const areaNames = {
    vision:t('复盘研究','Vision research'), shared:t('共享组件','Shared UI'),
    assistant:t('智能助手','AI assistant'), recon:t('复盘','Reconstruction'), sim:t('模拟器','Simulator'),
    timer:t('计时器','Timer'), tutorial:t('教程','Tutorials'), competitions:t('比赛与排名','Competitions'),
    solver:t('求解与打乱','Solvers'), alg:t('公式','Algorithms'), team:t('团队管理','Team tools'),
    account:t('账号','Accounts'), mini:t('小程序','Mini apps'), mobile:t('移动端','Mobile'),
    desktop:t('桌面端','Desktop'), dev:t('开发工具','Dev tools'), home:t('首页','Home'),
    platform:t('教学平台','Learning platform'), api:t('后端','API'), web:t('网页','Web'), other:t('其他','Other'),
  };
  const metrics = [...document.querySelectorAll('#team-code [data-metric]')];
  let sortBy = 'count', descending = true, codeTimer;
  for (const button of metrics) button.onclick = () => {
    descending = sortBy !== button.dataset.metric || !descending;
    sortBy = button.dataset.metric;
    renderTeamRanking();
  };

  function teamRows(data) {
    const stats = new Map(data.code?.rows?.map(row => [row.name, row]));
    return data.authorCounts.map(author => {
      const entry = stats.get(author.name);
      const areas = Object.entries(entry?.areas ?? {}).sort((a,b) => b[1]-a[1]).slice(0,2);
      const { added = 0, modified = 0, removed = 0 } = entry ?? {};
      return { ...author, added, modified, removed, lines:added+modified+removed, areas };
    });
  }

  function renderTeamRanking(animate = false) {
    if (!repository) return;
    const { code } = repository;
    const ready = code?.state === 'ready';
    const preview = t('Git 增删行数含注释和空行。','Git counts include comments and blanks. ');
    const progress = code?.total ? ' '+Math.floor(100*code.done/code.total)+'%' : '';
    const skipped = code?.skipped ? t(' 跳过 '+code.skipped+' 项文件变更。',' Skipped '+code.skipped+' file changes.') : '';
    byId('code-status').textContent = !repository.total ? t('此时段没有提交。','No commits in this period.')
      : !code ? t('请退出并重新打开 CubeRoot Dev 以加载代码统计。','Restart CubeRoot Dev to load line counts.')
      : ready ? t('cloc 统计，改动行数为新增、修改、删除之和。','cloc counts added, edited and deleted lines once each.')+skipped
      : (code?.rows ? preview : '') + (code?.state === 'missing' ? t('未找到 cloc，安装后刷新。','Install cloc and refresh.')
        : code?.state === 'failed' ? t('代码统计失败，请刷新重试。','Line count failed. Refresh to retry.')
        : t('正在统计有效代码行数','Counting code lines')+progress);
    // Pass numeric observations to SwiftUI, independent of localized table formatting.
    byId('team-code').development = {
      daily: repository.daily, authorCounts: repository.authorCounts,
      active: rankingAuthor, code, areaNames,
    };
    const rows = teamRows(repository);
    const key = JSON.stringify([rankingAuthor, rows, !!code?.rows, ready, sortBy, descending]);
    if (key === teamKey) return;
    teamKey = key;
    const team = byId('team-commits');
    teamAnimation?.cancel();
    const active = !code?.rows || (!ready && sortBy === 'modified') ? 'count' : sortBy;
    for (const button of metrics) {
      const metric = button.dataset.metric;
      button.disabled = metric !== 'count' && (!code?.rows || (metric === 'modified' && !ready));
      if (metric === active) button.parentElement.setAttribute('aria-sort', descending ? 'descending' : 'ascending');
      else button.parentElement.removeAttribute('aria-sort');
    }
    function line(entry) {
      const row = element('tr'), label = element('th',entry.name);
      label.scope = 'row';
      if (entry.areas && entry.name === rankingAuthor) row.setAttribute('aria-current','true');
      if (entry.automation) {
        label.append(element('small', t('自动化','Automation')));
      } else if (entry.areas?.length) {
        const areas = element('small');
        for (const [key, count] of entry.areas) {
          const item = element('span',areaNames[key] ?? key);
          item.title = number(count)+t(' 行',' lines');
          areas.append(item);
        }
        label.append(areas);
      }
      row.append(label);
      for (const button of metrics) row.append(element('td', button.disabled ? '—' : number(entry[button.dataset.metric])));
      return row;
    }
    rows.sort((a,b) => (descending ? b[active]-a[active] : a[active]-b[active]));
    team.replaceChildren(...rows.map(line));
    const total = { name:t('合计','Total') };
    for (const {dataset:{metric}} of metrics) total[metric] = rows.reduce((sum,r) => sum+r[metric],0);
    byId('team-total').replaceChildren(...(rows.length ? [line(total)] : []));
    if (rows.length && animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      teamAnimation = team.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    }
  }

  function pollCode(data, sequence) {
    if (data.code?.state !== 'running') return;
    codeTimer = setTimeout(async () => {
      if (sequence !== generation) return;
      const code = await request('/code-activity?days='+data.daily.length).catch(() => ({...data.code,state:'failed'}));
      if (sequence !== generation) return;
      data.code = code;
      renderTeamRanking();
      if (code.state === 'ready') remember('repository', repositories);
      pollCode(data, sequence);
    }, data.code.rows ? 2000 : 650);
  }

  function showIdentity({ author, profiles, globalAuthor, canonicalAuthor = author }) {
    const nextKey = JSON.stringify([author, profiles, globalAuthor, canonicalAuthor]);
    if (nextKey === identityKey) return;
    const changed = !!identityKey;
    identityKey = nextKey;
    if (changed && repository && 'activeAuthor' in repository) void loadRepository();
    // The selected Git name and its resolved dashboard label may differ.
    if (repository && !('activeAuthor' in repository)) {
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
    const labels = visibleRows.map(row => ({
      ...row,
      name: row.name.match(/[（(]\s*([\p{Script=Han}]+)\s*[）)]\s*$/u)?.[1] ?? row.name,
    }));
    renderRanking(hours, labels, row => row.hours, row => row.isCurrent);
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
    byId('launch-history').open = true;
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
    rankingAuthor = data.activeAuthor ?? snapshot.identity?.canonicalAuthor ?? '';
    const key = JSON.stringify([
      data.status.branch, data.status.head, data.total, data.authors,
      Object.keys(names).map(type => data.types[type] || 0),
      data.authorCounts.map(({ name, count, automation }) => [name, count, automation]),
      data.daily.map(({ start, count }) => [start, count, data.highlights[start]?.map(commit => [commit.hash, commit.author])]),
    ]);
    renderTeamRanking(animate);
    if (key === repositoryKey) return;
    repositoryKey = key;
    byId('branch-label').textContent = '⑂  '+(data.status.branch || 'HEAD')+'  ·  '+(data.status.head || '').slice(0,8);
    byId('commit-total').textContent = data.total.toLocaleString(document.documentElement.lang, { useGrouping: false });
    const bots = data.authorCounts.filter(author => author.automation).length;
    const people = data.authors - bots;
    const authorSummary = [];
    if (people || !bots) authorSummary.push(number(people) + t(' 位作者', people === 1 ? ' author' : ' authors'));
    if (bots) authorSummary.push(number(bots) + t(' 个自动化账号', bots === 1 ? ' bot' : ' bots'));
    byId('authors').textContent = authorSummary.join(t('，', ', '));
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
      point.dataset.count = String(day.count);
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
    clearTimeout(codeTimer);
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
        pollCode(data, sequence);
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
  window.addEventListener('repository-pulled', () => {
    if (!byId('dashboard').hidden) void loadRepository();
  });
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
      row.dataset.status = group(run);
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
      info.textContent = ci.unavailable ? errors[ci.unavailable] : t('更新于 ', 'Updated ')+time(ci.at);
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
  byId('ci-refresh').title = t('刷新', 'Refresh');
  byId('ci-refresh').setAttribute('aria-label', byId('ci-refresh').title);
  byId('ci-github').title = t('在 GitHub 查看', 'View on GitHub');
  byId('ci-filter').onchange = paintCI; byId('ci-refresh').onclick = loadCI;
  byId('selected-day').disabled = true;
  function buildBrief() {
    if (!repository) return;
    const runs = ci?.runs;
    const failures = (runs || []).filter(run => group(run) === 'failed');
    const ciSummary = runs ? t('最近 '+runs.length+' 次运行，'+failures.length+' 次异常',
      'Last '+runs.length+' runs, '+failures.length+' problems') : byId('ci-info').textContent;
    const r = repository;
    const teamSummary = r.code?.rows ? [
      '', t('团队开发','Team development'), byId('code-status').textContent,
      ...teamRows(r).map(row => [
        row.name, number(row.count)+t(' 次提交',' commits'), number(row.lines)+t(' 行改动',' lines changed'),
        ...row.areas.map(([key]) => areaNames[key] ?? key),
      ].join('  ')),
    ] : [];
    const text = [
      '# CubeRoot Dev · '+date(r.asOf)+' '+time(r.asOf),
      byId('branch-label').textContent, r.daily.length+t(' 天 · ',' days · ')+number(r.total)+t(' 次提交',' commits'),
      t('本地服务器','Local server')+' · '+byId('dash-server').textContent,
      t('设备目标','Device targets')+' · '+byId('dash-devices').textContent+' · '+byId('device-summary').textContent,
      t('最近设备启动','Last launch')+' · '+byId('dash-result').textContent+' '+byId('dash-last').textContent,
      ...workingCopyNotes(r.status), ...teamSummary,
      '', 'GitHub Actions · '+ciSummary,
      ...failures.slice(0,3).map(run => '- '+run.workflowName+' · '+run.displayTitle+' '+runURL(run)),
      '', t('最近改动','Recent changes'), ...r.recent.slice(0,5).map(c => '- '+c.hash.slice(0,8)+' '+c.title),
    ].join('\n');
    return text;
  }
  byId('brief').onclick = async () => {
    const text = buildBrief();
    if (!text) return;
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
    buildBrief,
    updateServerState(server) {
      if (server === 'online' && hoursState === 'offline' && !byId('dashboard').hidden) void loadHours();
    },
  };
}
