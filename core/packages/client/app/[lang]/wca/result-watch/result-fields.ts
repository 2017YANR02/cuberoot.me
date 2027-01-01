import type { ResultChangeField } from '@/lib/result-watch-api';

// The insertion order is also the display order. Unknown future fields come last.
const fields = new Map<string, [string, string]>([
  ['best', ['单次', 'Single']],
  ['average', ['平均', 'Average']],
  ['attempts', ['各次', 'Solves']],
  ['attempt_penalties', ['尝试罚时', 'Attempt penalties']],
  ['attempt_video_additions', ['单次视频', 'Single videos']],
  ['average_video', ['平均视频', 'Average video']],
  ['attempt_videos', ['尝试视频', 'Attempt videos']],
  ['pos', ['名次', 'Place']],
  ['regional_single_record', ['单次纪录', 'Single record']],
  ['regional_average_record', ['平均纪录', 'Average record']],
]);
const order = new Map(Array.from(fields.keys(), (key, index) => [key, index]));

export function orderedFields(changes: ResultChangeField[] | null) {
  const rank = (change: ResultChangeField) => order.get(change.field) ?? order.size;
  return [...(changes ?? [])].sort((a, b) => rank(a) - rank(b));
}

export function fieldLabel(field: string, t: (zh: string, en: string) => string) {
  const label = fields.get(field);
  return label ? t(...label) : field;
}
