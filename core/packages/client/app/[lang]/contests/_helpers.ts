/**
 * Safely format an ISO timestamp in a venue IANA timezone as `YYYY-MM-DD HH:mm`.
 * Falls back to UTC and then raw ISO string when the venue timezone or timestamp
 * is invalid, so malformed external data never throws RangeError.
 */
export function formatContestScheduleTime(value: string, zone: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const formatWithZone = (timeZone?: string) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      ...(timeZone ? { timeZone } : {}),
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
    const p = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
  };
  try {
    return formatWithZone(zone);
  } catch {
    try {
      return formatWithZone('UTC');
    } catch {
      return date.toISOString().slice(0, 16).replace('T', ' ');
    }
  }
}
