// Daily columns are also keyboard-operable data points. The figures underneath
// carry the exact values, including zero days and non-completed launches.
export function renderCharts(activity, { byId, t }) {
  const total = d => d.opened + d.failed + d.other;
  const peak = Math.max(1, ...activity.daily.map(total));
  const trend = byId('trend'), locale = document.documentElement.lang;
  const format = new Intl.DateTimeFormat(locale, { month: 'numeric', day: 'numeric' });
  const buttons = activity.daily.map(day => {
    const column = document.createElement('button'), plot = document.createElement('span');
    const date = format.format(day.start);
    const readout = !day.observed ? date + ' · ' + t('尚未开始记录', 'Before recording began') : [date, t('成功', 'Opened') + ' ' + day.opened, t('失败', 'Failed') + ' ' + day.failed,
      t('进行中或中断', 'Active or interrupted') + ' ' + day.other].join(' · ');
    column.className = 'column'; column.title = readout; column.setAttribute('aria-label', readout);
    const count = document.createElement('b'); count.textContent = day.observed ? total(day) : '—'; plot.append(count);
    for (const state of ['other','failed','opened']) {
      if (!day[state]) continue;
      const bar = document.createElement('i'); bar.className = 'bar-' + state;
      bar.style.height = (day[state] / peak * 58) + 'px'; plot.append(bar);
    }
    const caption = document.createElement('span'); caption.textContent = date;
    const select = () => {
      for (const sibling of trend.children) sibling.setAttribute('aria-pressed', String(sibling === column));
      byId('day-readout').textContent = readout;
    };
    column.onfocus = select; column.onclick = select;
    column.append(plot, caption); return column;
  });
  trend.replaceChildren(...buttons);
  const latestLaunchDay = activity.daily.findLastIndex(day => total(day) > 0);
  buttons.at(latestLaunchDay)?.onclick();
  const platforms = byId('platforms');
  platforms.replaceChildren(...Object.entries(activity.platforms).sort((a,b) => b[1]-a[1]).map(([platform,count]) => {
    const row = document.createElement('div'), name = document.createElement('span'), amount = document.createElement('strong');
    const meter = document.createElement('progress'); meter.max = activity.total; meter.value = count;
    meter.setAttribute('aria-label', platform); name.textContent = platform; amount.textContent = count;
    row.append(name, amount, meter); return row;
  }));
  if (!activity.total) platforms.textContent = t('暂无启动数据','No launch data yet');
}
