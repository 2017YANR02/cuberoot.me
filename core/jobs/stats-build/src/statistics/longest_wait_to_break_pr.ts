// NOTE: 破个人纪录间隔最久
import { Statistic } from '../core/statistic.js';
import { SolveTime } from '../core/solve_time.js';
import { formatDate } from '../core/format_date.js';
import type { RowDataPacket } from 'mysql2';

export class LongestWaitToBreakPr extends Statistic {
  constructor() {
    super();
    this.title = 'Longest wait to break a personal record';
    this.titleZh = '破个人纪录间隔最久';
    this.note = 'Days between the end of the competition setting a PR and the start of the competition strictly improving it (ties excluded).';
    this.noteZh = '原 PR 所在比赛结束日期到打破该 PR 比赛开始日期之间的天数，不含追平。';
    this.tableHeader = {
      'Days': 'right',
      'Person': 'left',
      'Event': 'left',
      'Type': 'center',
      'Previous': 'right',
      'New': 'right',
      'Competition': 'left',
    };
  }

  query(): string {
    return `
      WITH comp_bests AS (
        SELECT
          r.person_id,
          r.event_id,
          'single' res_type,
          r.competition_id,
          c.cell_name,
          c.start_date,
          c.end_date,
          MIN(r.best) val
        FROM results r
        JOIN competitions c ON c.id = r.competition_id
        WHERE r.best > 0
        GROUP BY r.person_id, r.event_id, r.competition_id, c.cell_name, c.start_date, c.end_date
        UNION ALL
        SELECT
          r.person_id,
          r.event_id,
          'average' res_type,
          r.competition_id,
          c.cell_name,
          c.start_date,
          c.end_date,
          MIN(r.average) val
        FROM results r
        JOIN competitions c ON c.id = r.competition_id
        WHERE r.average > 0
          AND r.event_id NOT IN ('333mbf', '333mbo')
        GROUP BY r.person_id, r.event_id, r.competition_id, c.cell_name, c.start_date, c.end_date
      ),
      with_running_min AS (
        SELECT
          person_id,
          event_id,
          res_type,
          competition_id,
          cell_name,
          start_date,
          end_date,
          val,
          MIN(val) OVER (
            PARTITION BY person_id, event_id, res_type
            ORDER BY start_date, end_date, competition_id
            ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
          ) prev_min
        FROM comp_bests
      ),
      prs_only AS (
        SELECT *
        FROM with_running_min
        WHERE prev_min IS NULL OR val < prev_min
      ),
      with_prev_pr AS (
        SELECT
          person_id,
          event_id,
          res_type,
          competition_id,
          cell_name,
          start_date,
          val,
          LAG(val) OVER (
            PARTITION BY person_id, event_id, res_type
            ORDER BY start_date, end_date, competition_id
          ) old_val,
          LAG(end_date) OVER (
            PARTITION BY person_id, event_id, res_type
            ORDER BY start_date, end_date, competition_id
          ) old_end_date
        FROM prs_only
      )
      SELECT
        DATEDIFF(w.start_date, w.old_end_date) gap_days,
        CONCAT('[', p.name, '](https://www.worldcubeassociation.org/persons/', p.wca_id, ')') person_link,
        e.name event_name,
        w.event_id,
        w.res_type,
        w.old_val,
        w.val new_val,
        w.old_end_date,
        CONCAT('[', w.cell_name, '](https://www.worldcubeassociation.org/competitions/', w.competition_id, ')') comp_link
      FROM with_prev_pr w
      JOIN persons p ON p.wca_id = w.person_id AND p.sub_id = 1
      JOIN events e ON e.id = w.event_id
      WHERE w.old_end_date IS NOT NULL
        AND DATEDIFF(w.start_date, w.old_end_date) > 0
      ORDER BY gap_days DESC, p.name
      LIMIT 100
    `;
  }

  transform(rows: RowDataPacket[]): unknown[][] {
    return rows.map(r => {
      const eventId = String(r['event_id']);
      const field = r['res_type'] === 'average' ? 'average' : 'single';
      const oldFmt = new SolveTime(eventId, field, Number(r['old_val'])).clockFormat();
      const newFmt = new SolveTime(eventId, field, Number(r['new_val'])).clockFormat();
      return [
        Number(r['gap_days']),
        r['person_link'],
        r['event_name'],
        field === 'average' ? 'Average' : 'Single',
        `${oldFmt} (${formatDate(r['old_end_date'])})`,
        newFmt,
        r['comp_link'],
      ];
    });
  }
}
