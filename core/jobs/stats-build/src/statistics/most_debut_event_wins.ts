// NOTE: 首次参赛即夺冠项目数最多
import { Statistic } from '../core/statistic.js';

export class MostDebutEventWins extends Statistic {
  constructor() {
    super();
    this.title = 'Most event wins on debut';
    this.titleZh = '首次参赛即夺冠项目数最多';
    this.note = 'Counts distinct events where the competitor won on their very first official competition participating in that event. DNS does not count as participation.';
    this.noteZh = '统计首次正式参加某项目比赛即获得该项目冠军的不同项目数，DNS 不算参赛。';
    this.tableHeader = {
      'Wins': 'right',
      'Person': 'left',
    };
  }

  query(): string {
    return `
      WITH event_comps AS (
        SELECT
          r.person_id,
          r.event_id,
          r.competition_id,
          c.start_date,
          c.end_date,
          MAX(CASE WHEN r.round_type_id IN ('c', 'f') AND r.best > 0 AND r.pos = 1 THEN 1 ELSE 0 END) won
        FROM results r
        JOIN competitions c ON c.id = r.competition_id
        WHERE r.best > 0 OR r.best = -1
        GROUP BY r.person_id, r.event_id, r.competition_id, c.start_date, c.end_date
      ),
      ordered AS (
        SELECT
          person_id,
          event_id,
          won,
          ROW_NUMBER() OVER (PARTITION BY person_id, event_id ORDER BY start_date, end_date, competition_id) comp_num
        FROM event_comps
      ),
      debut_wins AS (
        SELECT
          person_id,
          COUNT(*) wins_count
        FROM ordered
        WHERE comp_num = 1 AND won = 1
        GROUP BY person_id
        ORDER BY wins_count DESC
        LIMIT 100
      )
      SELECT
        d.wins_count,
        CONCAT('[', p.name, '](https://www.worldcubeassociation.org/persons/', p.wca_id, ')') person_link
      FROM debut_wins d
      JOIN persons p ON p.wca_id = d.person_id AND p.sub_id = 1
      ORDER BY d.wins_count DESC, p.name
    `;
  }
}
