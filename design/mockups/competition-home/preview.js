const theme = new URLSearchParams(location.search).get('theme');
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;

function withPreviewState(href, hash = '') {
  const url = new URL(href, location.href);
  if (theme === 'light' || theme === 'dark') url.searchParams.set('theme', theme);
  url.hash = hash;
  return url.href;
}

const parseFilters = () => new URLSearchParams(location.hash.startsWith('#?') ? location.hash.slice(2) : '');

const form = document.querySelector('.filters');
if (form) {
  const filterNames = ['status', 'mode', 'event', 'device'];
  const raceRows = [...document.querySelectorAll('.race')];
  const timeZone = document.querySelector('.time-zone');
  const archive = document.querySelector('.archive');
  const empty = document.querySelector('.empty');
  const reset = document.querySelector('.reset');
  const count = document.querySelector('.result-count');
  const filterCount = document.querySelector('.filter-count');
  const toggle = document.querySelector('.filter-toggle');
  const panel = document.querySelector('.filter-options');
  const detailLinks = [...document.querySelectorAll('[data-detail]')];

  function fillFromLocation() {
    const stored = parseFilters();
    for (const name of ['q', ...filterNames]) {
      form.elements.namedItem(name).value = stored.get(name) ?? '';
    }
    if (filterNames.some(name => form.elements.namedItem(name).value)) {
      panel.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
    }
    update();
  }

  function update() {
    const data = new FormData(form);
    const query = data.get('q').trim().toLowerCase();
    const status = data.get('status');
    const selected = filterNames.filter(name => data.get(name));
    const filtering = query !== '' || selected.length > 0;
    let matches = 0;
    let hasArchive = false;
    for (const row of raceRows) {
      const past = row.dataset.stage === 'past';
      const matchesStatus = !status || (status === 'past') === past;
      const matchesQuery = row.dataset.query.toLowerCase().includes(query);
      const matchesFields = filterNames.slice(1).every(name => !data.get(name) || data.get(name) === row.dataset[name]);
      row.hidden = !(matchesStatus && matchesQuery && matchesFields);
      if (!row.hidden) {
        matches += 1;
        hasArchive ||= past;
      }
    }
    if (hasArchive && filtering) archive.open = true;
    archive.hidden = !hasArchive;
    empty.hidden = matches !== 0;
    timeZone.hidden = matches === 0;
    reset.hidden = !filtering;
    const countLabel = matches === 1 ? form.dataset.matchOne : form.dataset.matchMany;
    count.textContent = filtering && matches ? countLabel.replace('{count}', matches) : '';
    filterCount.hidden = selected.length === 0;
    filterCount.textContent = String(selected.length);

    const params = new URLSearchParams([...data].filter(([, value]) => value));
    const hash = params.size ? '#?' + params.toString() : '';
    for (const link of detailLinks) link.href = withPreviewState(link.href, hash);
    if (location.hash !== hash && (location.hash !== '#main' || filtering)) {
      history.replaceState(null, '', withPreviewState(location.href, hash));
    }
  }

  toggle.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute('aria-expanded', String(!panel.hidden));
  });
  form.addEventListener('input', update);
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('reset', () => requestAnimationFrame(() => {
    update();
    form.elements.namedItem('q').focus();
  }));
  window.addEventListener('popstate', fillFromLocation);
  fillFromLocation();
}

const back = document.querySelector('[data-back]');
if (back) back.href = withPreviewState(back.href, parseFilters().size ? location.hash : '');

const copy = document.querySelector('.copy-link');
if (copy) {
  const notice = document.querySelector('.copy-status');
  let field;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.url);
      notice.textContent = notice.dataset.copied;
      if (field) field.hidden = true;
    } catch {
      notice.textContent = notice.dataset.failed;
      if (!field) {
        field = document.createElement('input');
        field.className = 'copy-fallback';
        field.readOnly = true;
        field.value = copy.dataset.url;
        field.setAttribute('aria-label', document.documentElement.lang === 'en' ? 'Competition link' : '比赛链接');
        document.querySelector('.title-line').after(field);
      }
      field.hidden = false;
      field.focus();
      field.select();
    }
  });
}

const header = document.querySelector('.home-bar');
const menus = [...header.querySelectorAll('details')];
document.addEventListener('click', event => {
  for (const menu of menus) if (!menu.contains(event.target)) menu.open = false;
});
header.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const menu = event.target.closest('details[open]') ?? menus.find(item => item.open);
  if (menu) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
