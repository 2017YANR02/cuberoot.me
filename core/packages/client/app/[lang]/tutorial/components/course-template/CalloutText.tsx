import type { CalloutMark } from './lesson';

export function CalloutText({ value, marks = [] }: { value: string; marks?: CalloutMark[] }) {
  if (!marks.length) return value;
  const breaks = [...new Set([0, value.length, ...marks.flatMap(m => [m.start, m.end])])]
    .filter(n => n <= value.length).sort((a, b) => a - b);
  return <>{breaks.slice(1).map((end, i) => {
    const start = breaks[i];
    const classes = marks.filter(m => m.start <= start && end <= m.end).map(m => 'tutorial-copy-' + m.kind);
    return <span key={start} className={classes.join(' ')}>{value.slice(start, end)}</span>;
  })}</>;
}

// Keep plain text as the interchange format. Marks refer to textarea offsets.
export function adjustMarks(marks: CalloutMark[] | undefined, before: string, after: string) {
  if (!marks?.length || before === after) return marks;
  let prefix = 0, suffix = 0;
  while (prefix < before.length && before[prefix] === after[prefix]) prefix++;
  while (suffix < Math.min(before.length, after.length) - prefix
    && before.at(-1 - suffix) === after.at(-1 - suffix)) suffix++;
  const delta = after.length - before.length;
  const shift = (offset: number, first: boolean) => {
    if (offset < prefix || (!first && offset === prefix)) return offset;
    if (offset >= before.length - suffix) return offset + delta;
    return first ? prefix : after.length - suffix;
  };
  return marks.map(mark => ({ ...mark, start: shift(mark.start, true), end: shift(mark.end, false) }))
    .filter(m => m.start < m.end);
}

export function toggleMark(marks: CalloutMark[], next: CalloutMark) {
  const color = (kind: CalloutMark['kind']) => kind !== 'bold' && kind !== 'formula';
  const result: CalloutMark[] = [];
  let remove = false;
  for (const mark of marks) {
    if (mark.end <= next.start || mark.start >= next.end
      || (mark.kind !== next.kind && !(color(mark.kind) && color(next.kind)))) {
      result.push(mark);
      continue;
    }
    if (mark.kind === next.kind && mark.start <= next.start && mark.end >= next.end) remove = true;
    if (mark.start < next.start) result.push({ ...mark, end: next.start });
    if (mark.end > next.end) result.push({ ...mark, start: next.end });
  }
  if (!remove) result.push(next);
  return result;
}
