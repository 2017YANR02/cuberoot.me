// NOTE: 零失误多盲最佳成绩（每人最佳）
import { Statistic } from '../core/statistic.js';
import { SolveTime } from '../core/solve_time.js';
import type { RowDataPacket } from 'mysql2';

export class BestPerfectMbld extends Statistic {
  constructor() {
    super();
    this.title = 'Best perfect multi-blind results';
    this.titleZh = '零失误多盲最佳成绩';
    this.note = 'Best official current multi-blind attempt per competitor with zero missed cubes and a valid time within 60 minutes.';
    this.noteZh = '每人单次现行多盲正式尝试中零失误（60 分钟内）的最佳成绩。';
    this.tableHeader = {
      'Result': 'right',
      'Person': 'left',
      'Competition': 'left',
    };
  }

  query(): string {
    return `
      WITH perfect_attempts AS (
        SELECT
          r.person_id,
          r.competition_id,
          c.cell_name,
          c.start_date,
          ra.value val,
          99 - FLOOR(ra.value / 10000000) solved_count,
          FLOOR(ra.value / 100) % 100000 elapsed_seconds
        FROM result_attempts ra
        JOIN results r ON r.id = ra.result_id
        JOIN competitions c ON c.id = r.competition_id
        WHERE r.event_id = '333mbf'
          AND ra.value > 0
          AND ra.value < 1000000000
          AND ra.value % 100 = 0
          AND (FLOOR(ra.value / 100) % 100000) BETWEEN 1 AND 3600
      ),
      ranked AS (
        SELECT
          *,
          ROW_NUMBER() OVER (
            PARTITION BY person_id
            ORDER BY solved_count DESC, elapsed_seconds ASC, start_date ASC, competition_id ASC
          ) rn
        FROM perfect_attempts
      )
      SELECT
        rk.val,
        CONCAT('[', p.name, '](https://www.worldcubeassociation.org/persons/', p.wca_id, ')') person_link,
        CONCAT('[', rk.cell_name, '](https://www.worldcubeassociation.org/competitions/', rk.competition_id, ')') comp_link
      FROM ranked rk
      JOIN persons p ON p.wca_id = rk.person_id AND p.sub_id = 1
      WHERE rk.rn = 1
      ORDER BY rk.solved_count DESC, rk.elapsed_seconds ASC, rk.start_date ASC, p.name
      LIMIT 100
    `;
  }

  transform(rows: RowDataPacket[]): unknown[][] {
    return rows.map(r => [
      new SolveTime('333mbf', 'single', Number(r['val'])).clockFormat(),
      r['person_link'],
      r['comp_link'],
    ]);
  }
}
