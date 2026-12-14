import { regripMs, type Plan, type Step, type Pose } from './search';
import { duration } from './sequence';

export type Event = {
  index: number;
  step: Step;
  from: Pose;
  to: Pose;
  side?: 'R' | 'L';
  start: number;
  end: number;
  ms: number;
};

// Split preparation, never the actual turns. The player, pins and URL all
// keep their original move indices, even for two changes before one move.
export function events(plan: Plan): Event[] {
  return plan.steps.flatMap((step, index) => {
    const columns: Event[] = [];
    const total = duration(step);
    let elapsed = 0;
    let from = step.before;
    for (const side of step.changes) {
      const ms = regripMs(step, side);
      const to = { ...from, [side]: step.entry[side] };
      columns.push({ step, side, from, to, index, ms, start: elapsed / total, end: (elapsed + ms) / total });
      elapsed += ms;
      from = to;
    }
    columns.push({ step, index, from, to: step.after, start: elapsed / total, end: 1, ms: total - elapsed });
    return columns;
  });
}

export function eventPosition(event: Event) {
  const { index, start, end, step, side } = event;
  return index + ((side ? start : step.prep / duration(step)) + end) / 2;
}
