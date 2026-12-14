import type { AssistantArtifact, AssistantChart } from '@cuberoot/shared/site-assistant';

/** Saved PR charts carry a standalone title. Shorten it only in the same result group. */
export function progressChartHeading(chart: AssistantChart, previous?: AssistantArtifact): string {
  const person = chart.points[0]?.person;
  if (!person || !chart.points.every(point => point.person === person)) return chart.title;
  const prefix = person + ' ';
  if (!chart.title.startsWith(prefix)) return chart.title;
  const metric = chart.title.slice(prefix.length).replace(/^· /, '');
  const sameTable = previous?.kind === 'table' && previous.title === person;
  const sameSeries = previous?.kind === 'progress' && previous.event === chart.event
    && previous.title.startsWith(prefix) && previous.points.length > 0
    && previous.points.every(point => point.person === person);
  return sameTable || sameSeries ? metric : person + ' ' + metric;
}
