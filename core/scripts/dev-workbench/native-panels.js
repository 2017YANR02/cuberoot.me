// The loopback workbench owns discovery, status, permission checks and actions.
// Send display data only. Native commands are bound to the last rendered action,
// including its job ID, so a late stop can never become a new launch.
export function connectPanels(bridge, byId) {
  window.cubeRootPanelVisible = true;
  const text = el => el?.textContent.trim() || '';
  const all = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
  const selected = el => el.getAttribute('aria-pressed') === 'true';
  const link = el => ({ title: text(el), url: el.href });
  const pages = ['dashboard', 'overview', 'ci', 'links'];
  const actions = new Map();
  let last = '', queued = false;
  const bind = (key, el) => {
    actions.set(key, () => { if (el.isConnected && !el.disabled) el.click(); });
    return key;
  };
  function devices() {
    const rows = all('#devices li').map(row => {
      const button = row.querySelector('button'), state = row.querySelector('.device-runtime');
      const job = row.querySelector('.launch-progress');
      const { key, action, job: id } = button.dataset;
      return {
        id: bind([key, action, id].join('/'), button), title: text(row.querySelector('strong')),
        detail: text(row.querySelector('small')), hint: button.getAttribute('aria-label'),
        kind: row.dataset.type, physical: !!row.closest('#device-physical + ul'),
        state: state.dataset.runtime, action, disabled: button.disabled,
        stage: text(job?.querySelector('span')), time: text(job?.querySelector('time')),
        progress: job?.querySelector('progress')?.position,
      };
    });
    const builds = all('#build-cards .build-tile').filter(tile => !tile.hidden).map(tile => {
      const start = tile.querySelector('button[value]'), stop = tile.querySelector('.build-stop');
      const active = !stop.hidden, button = active ? stop : start;
      const result = byId('build-' + start.value), reveal = result?.querySelector('button');
      return {
        id: bind('build/' + start.value + '/' + (active ? stop.dataset.id : 'start'), button),
        title: text(start.querySelector('strong')), detail: text(start.querySelector('small')),
        time: text(start.querySelector('time')), hint: start.title, active, kind: start.value,
        disabled: button.disabled, links: result ? all('a', result).map(link) : [],
        log: text(result?.querySelector('pre')), sha: text(result?.querySelector('code')),
        reveal: reveal && bind('reveal/' + start.value, reveal),
      };
    });
    return {
      devices: rows, builds,
      platforms: all('#device-platforms button').map(button => ({
        id: bind(button.value, button), title: text(button) + '  ' + button.dataset.count, active: selected(button),
      })),
      families: all('#device-families button').map(button => ({
        id: bind(button.value, button), title: text(button.querySelector('strong')),
        detail: text(button.querySelector('small')), active: selected(button),
      })),
      history: all('#history li').map(row => ({
        title: text(row.querySelector('strong')), detail: all('small', row).map(text).join('\n'),
        state: text(row.querySelector('span')), time: text(row.querySelector('time')),
      })),
    };
  }
  function dashboard() {
    return {
      hours: all('#work-hours li').map(row => ({
        title: text(row.querySelector('span')), detail: text(row.querySelector('strong')),
        progress: row.querySelector('progress').position, active: row.hasAttribute('aria-current'),
      })),
      days: all('[data-days]').map(b => ({ id: bind(b.dataset.days, b), title: text(b), active: selected(b) })),
      daily: all('#commit-chart button').map((b, i) => ({
        id: bind('day/' + i, b), title: b.title.replace(/\s+\u00b7\s+/, '  '), active: selected(b), value: Number(b.dataset.count),
      })),
      commits: all('#day-commits .commit-row').map(row => ({
        title: text(row.querySelector('strong')), detail: text(row.querySelector('small')), state: text(row.querySelector('code')),
      })),
      mix: all('#mix-legend > div').map(row => ({
        title: text(row.querySelector('span')), value: Number(text(row.querySelector('b')).replace(/\D/g, '')),
      })),
      help: all('.code-method p').map(el => ({ title: text(el) })),
      links: [link(byId('work-hours-link'))],
    };
  }
  function readPage(page) {
    if (page === 'overview') return devices();
    if (page === 'dashboard') return dashboard();
    if (page === 'links') return { links: window.cubeRootLinks().map((row, i) => ({
      id: String(row.id), url: row.url, title: row.name, detail: row.status,
      logo: byId('link-list').children[i]?.querySelector('img')?.src.replace(/\.svg$/, '.svg.png'),
    })) };
    return {
      releases: all('.release-links a').map(a => ({
        url: a.href, title: text(a.querySelector('strong')), detail: text(a.querySelector('small')),
      })),
      runs: all('.run-row').map(row => ({
        ...link(row.querySelector('a')), detail: all('.run-meta > *', row).map(text).join('  '),
        state: row.dataset.status, time: text(row.querySelector('time')), hint: row.querySelector('.ci-state').title,
      })),
      links: [link(byId('ci-github'))],
    };
  }
  const textFields = {
    dashboard: 'branch-label git-identity-name git-identity-status dash-error commit-total authors dash-devices device-summary site-label site-memory site-address dash-result dash-last code-status work-hours-status first-day last-day selected-day stats-state stats-output',
    overview: 'device-count notice no-match export-status build-error insights-note week-summary history-empty',
    ci: 'ci-info', links: 'link-message',
  };
  const buttons = {
    dashboard: 'dash-refresh brief dash-devices dash-server site-address dash-result stats-log stats-start work-hours-login',
    overview: 'refresh sync', ci: 'ci-refresh ci-install ci-install-guide', links: 'link-add',
  };
  function publish() {
    queued = false;
    const page = pages.find(id => !byId(id).hidden);
    if (!page) return;
    actions.clear();
    const fields = {}, disabled = [], options = {}, values = {};
    for (const id of textFields[page].split(' ')) {
      const el = byId(id);
      if (!el.hidden) fields[id] = text(el);
    }
    for (const id of buttons[page].split(' ')) {
      const el = byId(id);
      if (el.closest('[hidden]')) continue;
      fields[id] = text(el);
      if (el.disabled) disabled.push(id);
      else bind(id, el);
    }
    for (const select of all('select', byId(page))) {
      if (select.hidden) continue;
      options[select.id] = Array.from(select.options, o => ({ id: o.value, title: o.text, disabled: o.disabled }));
      values[select.id] = select.value;
      if (select.disabled) disabled.push(select.id);
    }
    if (page === 'overview') {
      values.query = byId('search').value;
      for (const id of ['build-panel','launch-history']) values[id] = String(byId(id).open);
      values.failures = String(byId('failures').checked);
    }
    if (page === 'dashboard') {
      values.server = byId('dash-server').dataset.state || '';
      values['selected-day'] = String(!byId('day-commits').hidden);
      bind('selected-day', byId('selected-day'));
    }
    const development = page === 'dashboard' ? byId('team-code').development : undefined;
    const json = JSON.stringify({ page, fields, disabled, values, development, sections: { ...options, ...readPage(page) } });
    if (json !== last) { last = json; bridge.postMessage(json); }
  }
  function schedule() {
    if (queued) return;
    queued = true;
    queueMicrotask(publish);
  }
  // Read-only observation, scoped to local panels. Coalesce all mutations in one render.
  const observer = new MutationObserver(schedule);
  for (const id of pages) observer.observe(byId(id), {
    subtree: true, childList: true, attributes: true, characterData: true,
    attributeFilter: ['hidden','disabled','aria-pressed','open','data-action','data-runtime'],
  });
  window.cubeRootPanelAction = (page, id, value) => {
    if (!pages.includes(page) || byId(page).hidden) return;
    if (['ci-filter', 'git-identity-switch','kind'].includes(id)) {
      const select = byId(id);
      if (select.disabled || select.hidden || !byId(page).contains(select)
        || !Array.from(select.options).some(o => o.value === value && !o.disabled)) return;
      select.value = value;
      select.dispatchEvent(new Event('change'));
    } else if (id === 'query') {
      byId('search').value = value;
      byId('search').dispatchEvent(new Event('input'));
    } else if (id === 'failures') {
      byId(id).checked = value === 'true';
      byId(id).dispatchEvent(new Event('change'));
    } else if (id === 'build-panel' || id === 'launch-history') {
      byId(id).open = value === 'true';
    } else actions.get(id)?.();
    schedule();
  };
  publish();
}
