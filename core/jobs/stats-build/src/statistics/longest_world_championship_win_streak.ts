// NOTE: 世锦赛同项目最长连冠
import { Statistic } from '../core/statistic.js';

export class LongestWorldChampionshipWinStreak extends Statistic {
  constructor() {
    super();
    this.title = 'Longest World Championship win streak';
    this.titleZh = '世锦赛同项目最长连冠';
    this.note = 'Consecutive held World Championship editions winning the same event. Missing an edition or not winning breaks the streak.';
    this.noteZh = '同项目连续多届实际举行的世锦赛夺冠，缺席或未夺冠会中断。';
    this.tableHeader = {
      'Streak': 'right',
      'Person': 'left',
      'Event': 'left',
      'Started at': 'center',
      'Ended at': 'center',
    };
  }

  query(): string {
    return `
      WITH world_comps AS (
        SELECT DISTINCT
          ch.competition_id,
          c.start_date,
          YEAR(c.start_date) comp_year
        FROM championships ch
        JOIN competitions c ON c.id = ch.competition_id
        WHERE ch.championship_type = 'world'
      ),
      editions AS (
        SELECT
          competition_id,
          comp_year,
          ROW_NUMBER() OVER (ORDER BY start_date, competition_id) edition_idx
        FROM world_comps
      ),
      wins AS (
        SELECT
          r.person_id,
          r.event_id,
          ed.edition_idx,
          ed.comp_year
        FROM results r
        JOIN editions ed ON ed.competition_id = r.competition_id
        WHERE r.round_type_id IN ('c', 'f')
          AND r.best > 0
          AND r.pos = 1
      ),
      islands AS (
        SELECT
          person_id,
          event_id,
          comp_year,
          edition_idx - ROW_NUMBER() OVER (PARTITION BY person_id, event_id ORDER BY edition_idx) grp
        FROM wins
      ),
      streaks AS (
        SELECT
          person_id,
          event_id,
          COUNT(*) streak_len,
          MIN(comp_year) start_year,
          MAX(comp_year) end_year
        FROM islands
        GROUP BY person_id, event_id, grp
        HAVING COUNT(*) >= 2
      )
      SELECT
        s.streak_len,
        CONCAT('[', p.name, '](https://www.worldcubeassociation.org/persons/', p.wca_id, ')') person_link,
        e.name event_name,
        s.start_year,
        s.end_year
      FROM streaks s
      JOIN persons p ON p.wca_id = s.person_id AND p.sub_id = 1
      JOIN events e ON e.id = s.event_id
      ORDER BY s.streak_len DESC, s.end_year DESC, p.name, e.name
      LIMIT 100
    `;
  }
}
