(() => {
  'use strict';
  let groups, stages, scope, tasks, places, indexed;
  const sites = globalThis.atlasSites;
  const byId = id => document.getElementById(id);
  const file = location.protocol === 'file:';
  const server = file ? 'http://localhost:3000' : location.origin;
  const archive = '../../../.local-data/space/mac-20261229/';
  const counts = items => Object.fromEntries(Object.keys(stages).map(k => [k,items.filter(t => t.state === k).length]));
  const badge = state => '<span class="tag" data-state="' + state + '"><i aria-hidden="true" class="symbol"></i>' + stages[state][0] + '</span>';
  const link = (href, name) => '<a href="' + href + '" target="_blank" rel="noreferrer">' + name + ' ↗</a>';
  const arrow = '<i class="arrow" aria-hidden="true"></i>';
  const tab = byId('sections');
  const query = byId('query');
  const panel = byId('panel');
  const rows = byId('rows');
  const filter = byId('filter');
  const chart = byId('chart');
  const map = byId('map');
  const mapFullscreen = byId('map-fullscreen');
  const idFor = (mode, id = '', stage = '', text = '') => {
    const params = new URLSearchParams();
    if (stage) params.set('state', stage);
    if (text) params.set('q', text);
    return '#' + mode + (id ? '/' + id : '') + (params.size ? '?' + params : '');
  };
  const state = {};
  function readLocation() {
    const [path, params] = location.hash.slice(1).split('?');
    const [section, key] = path.split('/');
    const parsed = new URLSearchParams(params);
    state.type = section === 'places' ? 'places' : 'work';
    state.sites = state.type === 'places';
    const item = indexed.get(key);
    state.selected = item && Boolean(item.sceneId) === state.sites ? key : '';
    state.group = !state.sites ? item?.group?.id || groups.find(g => g.id === key)?.id || '' : '';
    state.stage = Object.hasOwn(stages, parsed.get('state')) ? parsed.get('state') : '';
    query.value = parsed.get('q') || '';
    render();
  }
  const href = id => idFor(state.type, id, state.stage, query.value);
  const siteHref = site => idFor('places', site.id);
  function select(id, replace = false) {
    const hash = href(id);
    if (hash === location.hash) return;
    if (replace) {
      history.replaceState(null, '', hash);
      readLocation();
    } else location.hash = hash;
  }
  function renderItem(t, sameSection) {
    const url = sameSection ? href(t.id) : idFor('work', t.id);
    return '<a class="task" href="' + url + '"' + (state.selected === t.id ? ' aria-current="true"' : '') +
      '><span class="title">' + t.title + '</span>' + badge(t.state) + arrow + '</a>';
  }
  function groupRow(group, shown) {
    const visible = shown.filter(t => t.group.id === group.id);
    if (!visible.length) return '';
    const active = group.id === state.group || !!query.value.trim() || !!state.stage;
    const filtered = Boolean(state.stage || query.value.trim());
    const all = filtered ? visible : group.tasks;
    const c = counts(all);
    const summary = Object.keys(stages).filter(k => c[k]).map(k => stages[k][0] + ' ' + c[k] + ' 项').join('，');
    const cells = Object.keys(stages).map(k =>
      ('<i data-state="' + k + '"></i>').repeat(c[k])).join('');
    const open = active && !filtered;
    const score = filtered ? '<b>' + all.length + '</b> 项' : '<b>' + c.pass + '</b> / ' + all.length;
    const label = '<span class="label"><strong>' + group.title + '</strong><small class="rank">' + group.priority + '</small></span>';
    const prefix = filtered ? '<div class="overview">' : '<a href="' + href(open ? '' : group.id) +
      '" aria-expanded="' + open + '" class="overview" aria-controls="tasks-' + group.id + '">';
    return '<div class="row">' + prefix + label + '<span class="cells" role="img" aria-label="' + summary + '" title="' + summary +
      '">' + cells + '</span><span class="score">' + score + '</span>' +
      (filtered ? '</div>' : arrow + '</a>') +
      '<div class="tasks" id="tasks-' + group.id + '"' + (active ? '' : ' hidden') + '><p>' + group.goal + '</p>' +
      visible.map(t => renderItem(t, true)).join('') + '</div></div>';
  }
  function siteRow(s) {
    return '<div class="row"><a class="site" data-site="' + s.id + '" href="' + href(s.id) + '"' +
      (state.selected === s.id ? ' aria-current="true"' : '') + '><strong>' + s.title + '</strong>' + badge(s.state) + arrow + '</a></div>';
  }
  function detail(t) {
    if (!t) {
      panel.hidden = true;
      panel.replaceChildren();
      byId('map').hidden = false;
      return;
    }
    const site = !!t.sceneId;
    const links = [];
    const caption = site ? t.caption || '历史网页实拍，仅供辨认地点' :
      t.image === 'curb02' ? '7b 和 7c 同机位对比' : ['sig7b','t5turn7'].includes(t.image) ? '旧版复核画面' :
      ['northBund','lujiazui','bund'].includes(t.image) ? '历史沿岸机位，仅供参考' : '7c 网页实测';
    const mediaName = site ? 'area-' + t.id : 'check-' + t.image;
    const imageURL = key => (file ? '../../../.local-data/space/progress/images/' : './') + key + '.jpg';
    const photo = imageURL(mediaName);
    const comparisons = (t.comparisons || []).map(row =>
      '<h3 class="sample-link">' + link(server + '/zh/space?shanghai=' + row.scene + '&travel=' + row.mode, row.title) + '</h3>' +
      '<div class="comparison">' + row.shots.map(shot => {
        const src = imageURL('check-' + t.id + '-' + shot.key);
        return '<figure><a href="' + src + '" target="_blank" rel="noreferrer"><img src="' + src +
          '" alt="' + row.title + '，' + shot.label + '"></a><figcaption class="small">' + shot.label + '</figcaption></figure>';
      }).join('') + '</div>').join('');
    if (site) {
      links.push(link(server + '/zh/space?shanghai=' + t.sceneId, '进入场景'));
      links.push(link(server + '/zh/space/atlas?region=' + t.id, '地图定位'));
    }
    if (file && t.gallery) links.push(link(archive + 'reports/status/index.html#' + t.gallery, '查看实拍组图'));
    if (file && t.evidence) links.push(link(archive + t.evidence, '原始记录'));
    if (!site) {
      const nearby = places.filter(p => p.tasks.includes(t.id));
      nearby.forEach(p => links.push('<a href="' + siteHref(p) + '">' + p.name + '</a>'));
    }
    panel.scrollTop = 0;
    const origin = Object.keys(scope).find(description => scope[description].includes(t.id));
    panel.hidden = false;
    byId('map').hidden = true;
    panel.innerHTML = '<div class="detail-head"><a class="back" href="' + href(state.group) + '">‹ 返回分区图</a>' +
      (origin ? '<span class="source">' + origin + '</span>' : '') + badge(t.state) + '</div><h2 id="detail-title" tabindex="-1">' + t.title + '</h2><p>' + t.detail +
      '</p><h3>' + (t.state === 'pass' ? '验收范围' : '下一步') + '</h3><p>' + t.next + '</p>' +
      ((site && t.tasks.length) || t.image ? '<figure><a href="' + photo + '" target="_blank" rel="noreferrer"><img src="' + photo +
        '" alt="' + t.title + '，' + caption + '"></a><figcaption class="small">' + caption + '，点击放大</figcaption></figure>' : '') +
      comparisons + (links.length ? '<div class="detail-links">' + links.join('') + '</div>' : '') +
      (site && t.tasks.length ? '<h3>关联功能的全项目进度</h3>' + t.tasks.map(id => renderItem(indexed.get(id), false)).join('') : '');
    for (const img of panel.querySelectorAll('img')) {
      const fig = img.closest('figure');
      img.onerror = () => { fig.className = 'small'; fig.textContent = '本机暂无这张配图，文字进度仍可查看。'; };
    }
  }

  // The game map owns the district boundaries, projection and camera.
  // Keep the frame alive while reading a detail so Back restores the same view.
  let frame, lastFilter = [];
  const hint = byId('map-hint');
  const guide = hint.textContent;
  function setMapFullscreen(active) {
    map.classList.toggle('is-fullscreen', active);
    mapFullscreen?.setAttribute('aria-expanded', String(active));
    if (mapFullscreen) mapFullscreen.textContent = active ? '退出全屏' : '全屏地图';
  }
  async function toggleMapFullscreen() {
    if (closeMapFullscreen()) return;
    if (document.fullscreenElement) await document.exitFullscreen?.();
    if (map.requestFullscreen) {
      await map.requestFullscreen();
    } else {
      setMapFullscreen(true);
    }
  }
  function closeMapFullscreen() {
    if (document.fullscreenElement === map) document.exitFullscreen().catch(() => setMapFullscreen(false));
    else if (map.classList.contains('is-fullscreen')) setMapFullscreen(false);
    else return false;
    return true;
  }
  mapFullscreen?.addEventListener('click', () => { toggleMapFullscreen().catch(() => setMapFullscreen(true)); });
  document.addEventListener('fullscreenchange', () => setMapFullscreen(document.fullscreenElement === map));
  function markDistrict(id) {
    rows.querySelector('[data-highlight]')?.removeAttribute('data-highlight');
    const site = lastFilter.find(s => s.id === id);
    if (site) rows.querySelector('[data-site="' + site.id + '"]')?.setAttribute('data-highlight', '');
    hint.textContent = site ? indexed.get(id).name + '　' + stages[site.state][0] : guide;
  }
  const send = message => frame?.contentWindow?.postMessage(message, location.origin);
  function updateMap(visible) {
    if (file) {
      chart.innerHTML = link(server + '/api/local/space-progress/index.html' + (location.hash || '#places'), '打开本机交互地图');
      byId('map-hint').textContent = '本地文件可查看列表和实拍，交互地图使用本机开发服务。';
      return;
    }
    if (byId('map').hidden) return;
    const shown = state.sites ? visible : places;
    if (frame && shown.length === lastFilter.length && shown.every((site, i) => site.id === lastFilter[i].id && site.state === lastFilter[i].state)) return;
    lastFilter = shown.map(({ id, state }) => ({ id, state }));
    markDistrict('');
    if (!frame) {
      frame = document.createElement('iframe');
      frame.name = 'cuberoot-dev-dashboard';
      frame.title = '黄浦江两岸分区进度地图';
      frame.src = '/zh/space/atlas?region=shanghai&embed=progress';
      chart.append(frame);
    } else send({ type: 'progress:filter', sites: lastFilter });
  }
  addEventListener('message', event => {
    if (!frame || event.source !== frame.contentWindow || event.origin !== location.origin) return;
    const { type, id } = event.data ?? {};
    if (type === 'atlas:highlight') markDistrict(id);
    if (type === 'atlas:ready') send({ type: 'progress:filter', sites: lastFilter });
    if (type === 'atlas:escape') closeMapFullscreen();
    if (type === 'atlas:select' && !byId('map').hidden && lastFilter.some(site => site.id === id)) {
      closeMapFullscreen();
      location.hash = state.sites ? href(id) : siteHref(indexed.get(id));
    }
  });

  function render() {
    const list = state.sites ? places : tasks;
    const search = query.value.trim().toLocaleLowerCase();
    const hits = list.filter(t => !search || [t.title, t.group?.title, t.group?.priority, t.detail, t.next,
      t.sceneId ? t.tasks.map(id => indexed.get(id).title).join(' ') : places.filter(p => p.tasks.includes(t.id)).map(p => p.name).join(' ')]
      .join(' ').toLocaleLowerCase().includes(search));
    const visible = hits.filter(t => !state.stage || t.state === state.stage);
    const c = counts(hits);
    for (const a of tab.children) {
      if (a.hash === '#' + state.type) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    const buttons = (key, label, size, hint) => '<button type="button" data-state="' + key +
      '" aria-pressed="' + (state.stage === key) + '" title="' + hint + '">' +
      (key ? '<i class="symbol" aria-hidden="true"></i>' : '') + label + '<b>' + size + '</b></button>';
    filter.innerHTML = buttons('', '全部', hits.length, '取消状态筛选') +
      Object.entries(stages).map(([k, [name, hint]]) => buttons(k, name, c[k], hint)).join('');
    byId('list-title').textContent = state.sites ? '验收区域' : '本轮交付';
    const restricted = search || state.stage;
    byId('scope').textContent = restricted ? '找到 ' + visible.length + (state.sites ? ' 个区域' : ' 项任务') :
      state.sites ? '共 ' + places.length + ' 区，绿色限已实测的路线和机位' : groups.length + ' 个板块，已验收 / 总项';
    rows.innerHTML = !visible.length ? '<div class="empty">没有符合条件的项目。<button type="button" id="reset">清除筛选</button></div>' :
      state.sites ? visible.map(siteRow).join('') : groups.map(g => groupRow(g, visible)).join('');
    detail(visible.find(t => t.id === state.selected));
    updateMap(visible);
  }

  function bind(data) {
    ({ groups, stages, scope } = data);
    const { districts, goal, updated, edition, deferred, application } = data;
    tasks = groups.flatMap(g => g.tasks.map(t => ({ ...t, group: g })));
    places = sites.map(site => {
      // A new destination appears immediately, without implying sign-off.
      const d = districts.find(entry => entry.id === site.id) || {
        state: 'ready', detail: '已接入游戏地图，尚无分区验收记录。', next: '补充分区检查和实测记录。', tasks: [],
      };
      return { ...d, ...site, title: site.name };
    });
    indexed = new Map([...places,...tasks].map(x => [x.id,x]));
    byId('batch').textContent = 'MacBook Pro ' + edition + ' 测试版';
    byId('rollout').textContent = application;
    byId('updated').dateTime = updated.replace(' ', 'T') + ':00+08:00';
    byId('updated').textContent = updated.slice(5) + ' 更新';
    byId('mission').textContent = goal;
    byId('game').href = server + '/zh/space?shanghai=lujiazui';
    byId('atlas').href = server + '/zh/space/atlas?region=shanghai';
    byId('deferred').textContent = '本轮暂缓　' + deferred.join('、');
    byId('key').innerHTML = Object.entries(stages).map(([k, [,hint]]) => '<dt>' + badge(k) + '</dt><dd>' + hint + '</dd>').join('');
  }
  bind(globalThis.huangpuProgress);
  if (file) {
    byId('links').innerHTML = link('../../../docs/design/space/shanghai-3a-game-tracker.md', '跟踪文档') +
      link(archive + 'reports/status/index.html', '实拍图库') +
      link('../../../.local-data/video/space-mac-report-1229/v1/delivery/上海漫游进度.mp4', '7b 进度短片');
  }
  query.oninput = () => select('', true);
  filter.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    const stage = button.dataset.state;
    state.stage = state.stage === stage ? '' : stage;
    select('');
  });
  rows.addEventListener('click', e => {
    if (e.target.id === 'reset') { query.value = ''; state.stage = ''; select(''); }
  });
  for (const name of ['pointerover','pointerout','focusin','focusout']) {
    rows.addEventListener(name, e => {
      const site = e.target.closest('[data-site]');
      if (site) send({ type: 'progress:highlight', id: name.endsWith('over') || name.endsWith('in') ? site.dataset.site : '' });
    });
  }
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && closeMapFullscreen()) return;
    if (e.key === 'Escape' && e.target !== query) {
      if (state.selected || state.group) select(state.selected ? state.group : '');
      else { state.stage = ''; query.value = ''; select(''); }
    }
    if (e.key === '/' && e.target !== query && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      query.focus();
    }
  });
  addEventListener('hashchange', () => {
    const from = state.selected;
    const prior = state.group;
    const focus = document.activeElement;
    const applied = focus.closest?.('#filter') ? focus.dataset.state : undefined;
    const wasQuery = focus === query;
    readLocation();
    if (wasQuery) return;
    if (applied !== undefined) filter.querySelector('[data-state="' + applied + '"]')?.focus({preventScroll:true});
    else if (state.selected && !panel.hidden) {
      byId('detail-title').focus({ preventScroll:true });
      panel.scrollIntoView({block:'nearest'});
    } else {
      const owner = from ? rows.querySelector('a[href="' + href(from) + '"]') : rows.querySelector('[aria-controls="tasks-' + (state.group || prior) + '"]');
      owner?.focus({preventScroll:true});
      owner?.scrollIntoView({block:'nearest'});
    }
  });
  readLocation();

  // The local route serves the same no-store ledger as the initial page.
  // Keep the user's tab, filters and Atlas instance alive across sign-offs.
  if (!file) {
    let snapshot = JSON.stringify(globalThis.huangpuProgress);
    let pending = false;
    function refresh() {
      if (document.hidden || pending) return;
      const script = document.createElement('script');
      pending = true;
      script.src = './ledger.js';
      script.onload = script.onerror = () => {
        pending = false;
        script.remove();
        const next = JSON.stringify(globalThis.huangpuProgress);
        if (next === snapshot) return;
        const scroll = panel.scrollTop;
        const focus = document.activeElement;
        snapshot = next;
        bind(globalThis.huangpuProgress);
        render();
        panel.scrollTop = scroll;
        if (!focus.isConnected) {
          const target = focus.tagName === 'A'
            ? Array.from(document.links).find(a => a.href === focus.href)
            : Array.from(filter.children).find(b => b.dataset.state === focus.dataset.state);
          target?.focus({ preventScroll: true });
        }
      };
      document.head.append(script);
    }
    document.addEventListener('visibilitychange', refresh);
    setInterval(refresh, 30000);
  }
})();
