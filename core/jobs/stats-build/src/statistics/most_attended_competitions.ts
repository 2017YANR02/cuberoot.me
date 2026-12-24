// NOTE: 参加比赛次数最多
import { Statistic } from '../core/statistic.js';

export class MostAttendedCompetitions extends Statistic {
  constructor() {
    super();
    this.title = 'Most attended competitions';
    this.titleZh = '参加比赛次数最多';
    this.note = 'DNF counts as participation; DNS-only competitions are excluded.';
    this.noteZh = 'DNF 计入参赛，只有 DNS 的比赛不计。';
    this.tableHeader = {
      'Competitions': 'right',
      'Person': 'left',
    };
  }

  query(): string {
    return `
      SELECT
        competitions_count,
        CONCAT('[', person.name, '](https://www.worldcubeassociation.org/persons/', person.wca_id, ')') person_link
      FROM (
        SELECT
          person_id,
          COUNT(DISTINCT competition_id) competitions_count
        FROM results
        WHERE best > 0 OR best = -1
        GROUP BY person_id
        ORDER BY competitions_count DESC
        LIMIT 100
      ) AS attended
      JOIN persons person ON person.wca_id = person_id AND person.sub_id = 1
      ORDER BY competitions_count DESC, person.name
    `;
  }
}
