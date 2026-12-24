// NOTE: 夺冠项目数最多
import { Statistic } from '../core/statistic.js';

export class WinsInMostEvents extends Statistic {
  constructor() {
    super();
    this.title = 'Wins in most events';
    this.titleZh = '夺冠项目数最多';
    this.note = 'Counts distinct current official events where the competitor won a final with a valid result.';
    this.noteZh = '按现役 WCA 项目统计在决赛取得有效成绩并获得冠军的不同项目数。';
    this.tableHeader = {
      'Events': 'right',
      'Person': 'left',
    };
  }

  query(): string {
    return `
      SELECT
        events_count,
        CONCAT('[', person.name, '](https://www.worldcubeassociation.org/persons/', person.wca_id, ')') person_link
      FROM (
        SELECT
          person_id,
          COUNT(DISTINCT event_id) events_count
        FROM results
        WHERE round_type_id IN ('c', 'f')
          AND best > 0
          AND pos = 1
          AND event_id NOT IN ('333ft', 'magic', 'mmagic', '333mbo')
        GROUP BY person_id
        ORDER BY events_count DESC
        LIMIT 100
      ) AS win_events
      JOIN persons person ON person.wca_id = person_id AND person.sub_id = 1
      ORDER BY events_count DESC, person.name
    `;
  }
}
