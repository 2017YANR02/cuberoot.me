import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EVENTS_ENTRIES } from './events.js';
import type { StatJson } from './statistic.js';

/** Each file contains one event's ranking and history, plus the complete selector from the same snapshot. */
export function writeRollingAverageWindows(outputDir: string, stat: StatJson): void {
  const metrics = stat.metricPanels;
  if (!metrics?.length) throw new Error('Rolling average has no metric panels');
  const summaries = metrics.map(metric => {
    const titles = new Set(metric.panels?.flatMap(panel => panel.sections.map(section => section.title)));
    const eventIds = EVENTS_ENTRIES.filter(([, name]) => titles.has(name)).map(([id]) => id);
    if (eventIds.length !== titles.size) throw new Error('Unrecognized rolling-average event in ' + metric.id);
    return { id: metric.id, labelEn: metric.labelEn, labelZh: metric.labelZh, eventIds };
  });
  for (const [index, metric] of metrics.entries()) {
    const directory = join(outputDir, 'average_of', metric.id);
    mkdirSync(directory, { recursive: true });
    for (const [event, name] of EVENTS_ENTRIES) {
      // Even an unavailable combination supplies the selector needed to resolve an old deep link.
      const panels = metric.panels?.map(panel => ({
        ...panel, sections: panel.sections.filter(section => section.title === name),
      }));
      const metricPanels = summaries.map((summary, i) => i === index ? { ...summary, panels } : summary);
      const file = join(directory, event + '.json');
      const temporary = file + '.' + process.pid + '.tmp';
      writeFileSync(temporary, JSON.stringify({ ...stat, metricPanels }));
      renameSync(temporary, file);
    }
  }
}

export function writeStatistic(outputDir: string, statId: string, stat: StatJson): string {
  if (statId === 'average_of') writeRollingAverageWindows(outputDir, stat);
  const path = join(outputDir, statId + '.json');
  writeFileSync(path, JSON.stringify(stat, null, 2), 'utf8');
  return path;
}
