const beijingDateTime = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function competitionDateTime(value: string) {
  return Number.isFinite(Date.parse(value)) ? beijingDateTime.format(new Date(value)) : '—';
}

export function competitionDateInput(value: string) {
  return value ? competitionDateTime(value).replace(' ', 'T') : '';
}

// datetime-local can include seconds and fractional seconds. The form clock is Beijing time.
export function competitionDateMs(input: string) {
  if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?$/.test(input)) return NaN;
  const ms = Date.parse(input + '+08:00');
  if (!Number.isFinite(ms)) return NaN;
  // Date.parse may silently normalize February 30 into the next month.
  return new Date(ms + 8 * 3_600_000).toISOString().startsWith(input.slice(0, 10)) ? ms : NaN;
}

export function competitionDateIso(input: string) {
  return new Date(competitionDateMs(input)).toISOString();
}
