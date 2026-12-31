// NOTE: Newcomer——新人统计合并页
// 两个维度:
//   1) 指标 (metric): Single / Average
//   2) 数据源 (source): 首次还原 (1st-solve) / 首场比赛 (1st-comp)
// 每种组合有 Current Ranking + History 双视图
// 三层嵌套：MetricPanel → SourcePanel → StatPanel
import { formatDate } from '../core/format_date.js';
import { currentPlan, hasBothPanels, newcomerPeople, previousSection, previousSections } from '../core/stats_event_cache.js';
import { Statistic } from '../core/statistic.js';
import { OFFICIAL_EVENTS_RECORD, headerZh, eventZh } from '../core/events.js';
import { SolveTime } from '../core/solve_time.js';
import { getPool } from '../core/database.js';
import type { StatJson, StatPanel, SourcePanel, MetricPanel, StatSection, TableHeader } from '../core/statistic.js';
import type { RowDataPacket } from 'mysql2';

// NOTE: 指标维度
const METRICS = [
  { label: 'Single', labelZh: '单次', id: 'single', type: 'single' as const },
  { label: 'Avg',    labelZh: '平均', id: 'average', type: 'average' as const },
] as const;

// NOTE: 数据源维度
const SOURCES = [
  { label: '1st Solve', labelZh: '首次还原', id: '1st-solve' },
  { label: '1st Comp',  labelZh: '首场比赛', id: '1st-comp' },
] as const;

// NOTE: Ranking 表头
const RANKING_HEADER: TableHeader = {
  '#': 'right', 'Person': 'left', 'Result': 'right',
  'Country': 'left', 'Date': 'left', 'Competition': 'left', 'Details': 'left',
};

// NOTE: History 表头
const HISTORY_HEADER: TableHeader = {
  'Result': 'right', 'Improvement': 'right', 'Days': 'right',
  'Person': 'left', 'Date': 'left', 'Competition': 'left',
};

export class WrNewcomer extends Statistic {
  constructor() {
    super();
    this.title = 'Newcomer';
    this.titleZh = '新人';
    this.note = "Shows the best results from a person's very first competition for each event.";
    this.noteZh = '展示每位选手在各项目首场比赛的最佳成绩。';
  }

  query(): string { return ''; }

  async toJson(): Promise<StatJson> {
    const plan = currentPlan();
    const cached = previousSections('wr_newcomer', plan);
    const previous = new Map(cached?.output.metricPanels?.flatMap(metric =>
      (metric.sourcePanels ?? []).map(source => [source.id, source.panels] as const)));
    const valid = METRICS.every(metric => SOURCES.every(source =>
      hasBothPanels(previous.get(metric.id + '-' + source.id))));
    const events = Object.entries(OFFICIAL_EVENTS_RECORD);
    const unchanged = valid && cached ? cached.unchanged : new Set<string>();
    const changed = events.map(([id]) => id).filter(id => !unchanged.has(id));
    console.log('[wr_newcomer] reusing ' + (events.length - changed.length) + '/' + events.length + ' events');
    const people = changed.length && plan ? newcomerPeople(plan.events, changed) : null;
    if (people) console.log('[wr_newcomer] checking ' + people.length + ' possible record holders or top-ten finishers');
    const conn = changed.length ? await getPool().getConnection() : null;
    try {
      // All four source queries join this table. Limit it to the changed events.
      if (conn) {
        await conn.query('DROP TEMPORARY TABLE IF EXISTS tmp_first_comp');
        await conn.query(`
          CREATE TEMPORARY TABLE tmp_first_comp AS
          SELECT r.person_id, r.event_id, MIN(c.start_date) AS earliest_date
          FROM results r
          JOIN competitions c ON c.id = r.competition_id
          WHERE r.event_id IN (?) ${people ? 'AND r.person_id IN (?)' : ''}
          GROUP BY r.person_id, r.event_id
        `, people ? [changed, people] : [changed]);
        await conn.query(
          'ALTER TABLE tmp_first_comp ADD INDEX idx_pid_eid_date (person_id, event_id, earliest_date)',
        );
      }

      const metricPanels: MetricPanel[] = [];

      for (const metric of METRICS) {
        const sourcePanels: SourcePanel[] = [];

        for (const source of SOURCES) {
          // NOTE: 按数据源类型查询
          const grouped = !conn ? new Map<string, RowDataPacket[]>() : source.id === '1st-solve'
            ? await this.fetchFirstRoundData(conn, metric)
            : await this.fetchFirstCompData(conn, metric);

          const old = previous.get(metric.id + '-' + source.id);
          const merge = (kind: 'history' | 'ranking', fresh: StatSection[]) =>
            events.flatMap(([id, title]) => {
              const section = unchanged.has(id) ? previousSection(old!, kind, title)
                : fresh.find(section => section.title === title);
              return section ? [section] : [];
            });
          const ranking = merge('ranking', this.buildRanking(grouped, metric));
          const history = merge('history', this.buildHistory(grouped, metric));

          const buildHeader = (header: TableHeader) =>
            Object.entries(header).map(([label, align]) => ({
              key: label.toLowerCase().replace(/\s+/g, '_'),
              label, labelZh: headerZh(label), align,
            }));

          const panels: StatPanel[] = [
            {
              id: 'ranking', labelEn: 'Ranking', labelZh: '排名',
              header: buildHeader(RANKING_HEADER),
              sections: ranking,
            },
            {
              id: 'history', labelEn: 'History', labelZh: '历史',
              header: buildHeader(HISTORY_HEADER),
              sections: history,
            },
          ];

          sourcePanels.push({
            id: `${metric.id}-${source.id}`,
            labelEn: source.label,
            labelZh: source.labelZh,
            panels,
          });
        }

        metricPanels.push({
          id: metric.id,
          labelEn: metric.label,
          labelZh: metric.labelZh,
          sourcePanels,
        });
      }

      return {
        id: this.id,
        title: this.title,
        titleZh: this.titleZh || this.title,
        ...(this.note ? { note: this.note } : {}),
        ...(this.noteZh ? { noteZh: this.noteZh } : {}),
        header: [],
        metricPanels,
      };
    } finally {
      conn?.release();
    }
  }

  // NOTE: 数据源 1——首次还原（首场比赛第一轮第一个 attempt / average）
  private async fetchFirstRoundData(
    conn: import('mysql2/promise').PoolConnection,
    metric: typeof METRICS[number],
  ): Promise<Map<string, RowDataPacket[]>> {
    const col = metric.type === 'single'
      ? 'ra.value' : 'r.average';
    const joinRa = metric.type === 'single'
      ? 'JOIN result_attempts ra ON ra.result_id = r.id AND ra.attempt_number = 1'
      : '';
    const filter = metric.type === 'single'
      ? 'ra.value > 0' : 'r.average > 0';

    const sql = `
      SELECT
        fr.event_id,
        fr.first_result,
        (SELECT GROUP_CONCAT(ra.value ORDER BY ra.attempt_number)
         FROM result_attempts ra WHERE ra.result_id = fr.result_id) AS attempts,
        CONCAT('[', p.name, '](https://www.worldcubeassociation.org/persons/', p.wca_id, ')') person_link,
        fr.country_id,
        CONCAT('[', c.cell_name, '](https://www.worldcubeassociation.org/competitions/', c.id, ')') competition_link,
        c.start_date
      FROM (
        SELECT r.person_id, r.country_id, r.event_id, ${col} AS first_result, r.competition_id, r.id AS result_id,
               ROW_NUMBER() OVER (PARTITION BY r.person_id, r.event_id ORDER BY
                 CASE WHEN r.round_type_id IN ('1','0','d') THEN 0 ELSE 1 END,
                 r.competition_id, r.round_type_id, r.id
               ) AS rn
        FROM results r
        ${joinRa}
        JOIN competitions c1 ON c1.id = r.competition_id
        JOIN tmp_first_comp fc ON fc.person_id = r.person_id
             AND fc.event_id = r.event_id
             AND c1.start_date = fc.earliest_date
        WHERE ${filter}
      ) fr
      JOIN persons p ON p.wca_id = fr.person_id AND p.sub_id = 1
      JOIN competitions c ON c.id = fr.competition_id
      WHERE fr.rn = 1
      ORDER BY fr.event_id, fr.first_result, fr.person_id
    `;

    const [rows] = await conn.query<RowDataPacket[]>(sql);
    return this.groupBy(rows, 'event_id');
  }

  // NOTE: 数据源 2——首场比赛（所有轮次的 MIN(best) / MIN(average)）
  private async fetchFirstCompData(
    conn: import('mysql2/promise').PoolConnection,
    metric: typeof METRICS[number],
  ): Promise<Map<string, RowDataPacket[]>> {
    const col = metric.type === 'single' ? 'best' : 'average';
    const filter = metric.type === 'single' ? 'r.best > 0' : 'r.average > 0';

    const sql = `
      SELECT
        fr.event_id,
        fr.first_result,
        (SELECT GROUP_CONCAT(ra.value ORDER BY ra.attempt_number)
         FROM result_attempts ra WHERE ra.result_id = fr.result_id) AS attempts,
        CONCAT('[', p.name, '](https://www.worldcubeassociation.org/persons/', p.wca_id, ')') person_link,
        fr.country_id,
        CONCAT('[', c.cell_name, '](https://www.worldcubeassociation.org/competitions/', c.id, ')') competition_link,
        c.start_date
      FROM (
        SELECT r.person_id, r.country_id, r.event_id, r.${col} AS first_result, r.competition_id, r.id AS result_id,
               ROW_NUMBER() OVER (PARTITION BY r.person_id, r.event_id ORDER BY r.${col}, r.competition_id, r.round_type_id, r.id) AS rn
        FROM results r
        JOIN competitions c1 ON c1.id = r.competition_id
        JOIN tmp_first_comp fc ON fc.person_id = r.person_id
             AND fc.event_id = r.event_id
             AND c1.start_date = fc.earliest_date
        WHERE ${filter}
      ) fr
      JOIN persons p ON p.wca_id = fr.person_id AND p.sub_id = 1
      JOIN competitions c ON c.id = fr.competition_id
      WHERE fr.rn = 1
      ORDER BY fr.event_id, fr.first_result, fr.person_id
    `;

    const [rows] = await conn.query<RowDataPacket[]>(sql);
    return this.groupBy(rows, 'event_id');
  }

  // NOTE: Current Ranking（每项目 Top 10）
  private buildRanking(
    grouped: Map<string, RowDataPacket[]>,
    metric: typeof METRICS[number],
  ): StatSection[] {
    return Object.entries(OFFICIAL_EVENTS_RECORD).map(([eventId, eventName]) => {
      const eventRows = (grouped.get(eventId) || []).slice(0, 10);
      const rows = eventRows.map((r, i) => {
        const resultStr = new SolveTime(eventId, metric.type, Number(r['first_result'])).clockFormat();
        const dateStr = formatDate(r['start_date']);
        const details = String(r['attempts'] || '').split(',')
          .map(v => new SolveTime(eventId, 'single', Number(v)).clockFormat())
          .filter(s => s.length > 0)
          .join(' ');
        return [i + 1, r['person_link'], resultStr, r['country_id'], dateStr, r['competition_link'], details];
      });
      return { title: eventName, titleZh: eventZh(eventName), rows };
    }).filter(s => s.rows.length > 0);
  }

  // NOTE: History（严格递减序列，最新在最上面）
  private buildHistory(
    grouped: Map<string, RowDataPacket[]>,
    metric: typeof METRICS[number],
  ): StatSection[] {
    return Object.entries(OFFICIAL_EVENTS_RECORD).map(([eventId, eventName]) => {
      const all = [...(grouped.get(eventId) || [])]
        .sort((a, b) => {
          const da = formatDate(a['start_date']);
          const db = formatDate(b['start_date']);
          const dc = da.localeCompare(db);
          return dc !== 0 ? dc : Number(a['first_result']) - Number(b['first_result']);
        });

      // NOTE: 严格递减扫描
      let minSoFar = Infinity;
      const nwr = all.filter(r => {
        const val = Number(r['first_result']);
        if (val < minSoFar) {
          minSoFar = val;
          return true;
        }
        return false;
      });

      const rows = nwr.map((r, i) => {
        const resultStr = new SolveTime(eventId, metric.type, Number(r['first_result'])).clockFormat();

        let gainStr = '';
        if (i > 0) {
          const prevVal = Number(nwr[i - 1]['first_result']);
          const currVal = Number(r['first_result']);
          gainStr = `${((prevVal - currVal) / prevVal * 100).toFixed(1)}%`;
        }

        let daysStr: string;
        if (i < nwr.length - 1) {
          const nextDate = new Date(formatDate(nwr[i + 1]['start_date']));
          const currDate = new Date(formatDate(r['start_date']));
          daysStr = String(Math.round((nextDate.getTime() - currDate.getTime()) / 86400000));
        } else {
          const currDate = new Date(formatDate(r['start_date']));
          daysStr = String(Math.round((Date.now() - currDate.getTime()) / 86400000));
        }

        const dateStr = formatDate(r['start_date']);
        return [resultStr, gainStr, daysStr, r['person_link'], dateStr, r['competition_link']];
      }).reverse();

      return { title: eventName, titleZh: eventZh(eventName), rows };
    }).filter(s => s.rows.length > 0);
  }

  private groupBy(rows: RowDataPacket[], key: string): Map<string, RowDataPacket[]> {
    const map = new Map<string, RowDataPacket[]>();
    for (const r of rows) {
      const k = String(r[key]);
      const existing = map.get(k);
      if (existing) existing.push(r);
      else map.set(k, [r]);
    }
    return map;
  }
}
