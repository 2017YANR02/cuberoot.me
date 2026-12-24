// NOTE: 连续参赛自然年数最多
import { Statistic } from '../core/statistic.js';
import type { RowDataPacket } from 'mysql2';

export class LongestStreakOfYearsCompeted extends Statistic {
  constructor() {
    super();
    this.title = 'Longest streak of consecutive years competed';
    this.titleZh = '连续参赛年数最多';
    this.note = 'DNF counts as participation; DNS-only competitions are excluded.';
    this.noteZh = 'DNF 计入参赛，只有 DNS 的比赛不计。';
    this.tableHeader = {
      'Years': 'right',
      'Person': 'left',
      'Started at': 'center',
      'Ended at': 'center',
    };
  }

  query(): string {
    return `
      SELECT
        person_id,
        CONCAT('[', person.name, '](https://www.worldcubeassociation.org/persons/', person.wca_id, ')') person_link,
        YEAR(competition.start_date) comp_year
      FROM results result
      JOIN competitions competition ON competition.id = result.competition_id
      JOIN persons person ON person.wca_id = result.person_id AND person.sub_id = 1
      WHERE result.best > 0 OR result.best = -1
      GROUP BY person_id, person.name, person.wca_id, comp_year
      ORDER BY person_id, comp_year
    `;
  }

  transform(rows: RowDataPacket[]): unknown[][] {
    const best: { years: number; person: string; start: number; end: number }[] = [];
    let currentId = '';
    let currentPerson = '';
    let prevYear = -1;
    let runStart = -1;
    let runLen = 0;

    const flush = () => {
      if (currentId && runLen > 0) {
        best.push({ years: runLen, person: currentPerson, start: runStart, end: prevYear });
      }
    };

    for (const row of rows) {
      const id = String(row['person_id']);
      const person = String(row['person_link']);
      const yr = Number(row['comp_year']);
      if (id !== currentId) {
        flush();
        currentId = id;
        currentPerson = person;
        runStart = yr;
        prevYear = yr;
        runLen = 1;
      } else if (yr === prevYear + 1) {
        prevYear = yr;
        runLen++;
      } else if (yr > prevYear) {
        flush();
        runStart = yr;
        prevYear = yr;
        runLen = 1;
      }
    }
    flush();

    return best
      .sort((a, b) => b.years - a.years || b.end - a.end || a.person.localeCompare(b.person))
      .slice(0, 100)
      .map(r => [r.years, r.person, r.start, r.end]);
  }
}
