const filters = document.querySelector('.filters');
if (filters) {
  const rows = [...document.querySelectorAll('.race')];
  const archive = document.querySelector('.archive');
  const count = document.querySelector('#match-count');
  const empty = document.querySelector('.empty');
  const reset = document.querySelector('.filter-reset');

  function updateResults() {
    const data = new FormData(filters);
    const query = data.get('q').trim().toLowerCase();
    const status = data.get('status');
    const fields = ['mode', 'event', 'device'];
    const isFiltered = Boolean(query || status || fields.some(field => data.get(field)));
    let matches = 0;
    let hasPast = false;
    for (const row of rows) {
      const past = row.dataset.stage === 'past';
      const statusMatches = !status || (status === 'past') === past;
      const filtersMatch = fields.every(field => !data.get(field) || data.get(field) === row.dataset[field]);
      const queryMatches = !query || row.dataset.search.toLowerCase().includes(query) || '1'.includes(query);
      row.hidden = !(statusMatches && filtersMatch && queryMatches);
      if (!row.hidden) {
        matches += 1;
        hasPast ||= past;
      }
    }
    archive.hidden = !hasPast;
    if (hasPast && isFiltered) archive.open = true;
    empty.hidden = matches !== 0;
    reset.hidden = !isFiltered;
    count.textContent = (isFiltered ? '找到 ' : '共 ') + matches + ' 场比赛';
  }

  filters.addEventListener('input', updateResults);
  filters.addEventListener('reset', () => requestAnimationFrame(updateResults));
  filters.addEventListener('submit', event => event.preventDefault());
}

const signup = document.querySelector('[data-signup]');
if (signup) {
  const dialog = document.querySelector('.preview-dialog');
  signup.addEventListener('click', () => dialog.showModal());

  document.querySelector('[data-rules]').addEventListener('click', () => {
    document.querySelector('#rules').open = true;
  });

  const copy = document.querySelector('[data-copy]');
  const status = document.querySelector('.copy-status');
  let feedbackTimer;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.copy);
      status.textContent = '已复制';
    } catch {
      status.textContent = '复制失败';
    }
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => { status.textContent = ''; }, 2200);
  });
}
