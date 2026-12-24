// NOTE: 间隔最久回归参赛
import { Statistic } from '../core/statistic.js';
import { formatDate } from '../core/format_date.js';
import type { RowDataPacket } from 'mysql2';

export class LongestComebackGap extends Statistic {
  constructor() {
    super();
    this.title = 'Longest gap before returning to compete';
    this.titleZh = '间隔最久回归参赛';
    this.note = 'Days between the end of the previous competition and the start of a return competition with at least one valid solve. DNF counts as prior participation; DNS-only competitions are excluded.';
    this.noteZh = '上一场参赛结束日期到回归场次（至少一次有效成绩）开始日期之间的天数。DNF 计入此前参赛，仅 DNS 的比赛不计。';
    this.tableHeader = {
      'Days': 'right',
      'Person': 'left',
      'Started at': 'left',
      'Ended at': 'left',
    };
  }

  query(): string {
    return `
      WITH visits AS (
        SELECT
          r.person_id,
          r.competition_id,
          c.cell_name,
          c.start_date,
          c.end_date,
          MAX(CASE WHEN r.best > 0 THEN 1 ELSE 0 END) has_success
        FROM results r
        JOIN competitions c ON c.id = r.competition_id
        WHERE r.best > 0 OR r.best = -1
        GROUP BY r.person_id, r.competition_id, c.cell_name, c.start_date, c.end_date
      ),
      gaps AS (
        SELECT
          person_id,
          competition_id,
          cell_name,
          start_date,
          has_success,
          MAX(end_date) OVER (
            PARTITION BY person_id
            ORDER BY start_date, end_date, competition_id
            ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
          ) prev_end_date
        FROM visits
      )
      SELECT
        DATEDIFF(g.start_date, g.prev_end_date) gap_days,
        CONCAT('[', p.name, '](https://www.worldcubeassociation.org/persons/', p.wca_id, ')') person_link,
        g.prev_end_date,
        CONCAT('[', g.cell_name, '](https://www.worldcubeassociation.org/competitions/', g.competition_id, ')') comp_link
      FROM gaps g
      JOIN persons p ON p.wca_id = g.person_id AND p.sub_id = 1
      WHERE g.has_success = 1
        AND g.prev_end_date IS NOT NULL
        AND DATEDIFF(g.start_date, g.prev_end_date) > 0
      ORDER BY gap_days DESC, p.name
      LIMIT 100
    `;
  }

  transform(rows: RowDataPacket[]): unknown[][] {
    return rows.map(r => [
      Number(r['gap_days']),
      r['person_link'],
      formatDate(r['prev_end_date']),
      r['comp_link'],
    ]);
  }
}
