import { useEffect, useState } from 'react';
import { WCA_TIMED_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { WcaPersonPicker } from '@/components/WcaPersonPicker';
import { EventSelect } from '@/components/EventSelect';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { getPerson, WCA_ID_REGEX } from '@/lib/wca-api';
import { displayCuberName } from '@/lib/cuber-name-display';
import { localizeCompName } from '@/lib/comp-localize';
import { loadFlagData } from '@/lib/country-flags';
import { personRoundHistory } from '@/lib/person-round-history';
import { resultRoundLabel } from '@/lib/wca-round-meta';
import { wcaResultRowKey, type WcaResultRow } from '@/lib/wca-person-api';
import { formats, fromCs, parseScore, withScore, type Format, type Project } from '@/lib/video-tools/round/project';

const roundFormats: Record<string, Format> = { a: 'Ao5', m: 'Mo3', '3': 'Bo3', '2': 'Bo2', '1': 'Single' };
type History = Awaited<ReturnType<typeof personRoundHistory>>;

function roundTitle(row: WcaResultRow, name: string | undefined, zh: boolean) {
  return localizeCompName(row.competition_id, name || row.competition_id, zh);
}

// A link names a public result, never a video. Resolve it when new media is
// chosen, so opening a saved draft cannot be overwritten by a late response.
export async function linkedRound(path: string, clips: Project['clips'], zh: boolean): Promise<Partial<Project> | undefined> {
  const [id, competition, event, round, number] = path.split('/');
  const attempt = Number(number);
  if (!WCA_ID_REGEX.test(id) || !WCA_TIMED_EVENT_ORDER.some(e => e === event)
      || !Number.isInteger(attempt) || attempt < 1 || attempt > 5) return;
  const [solver, history] = await Promise.all([getPerson(id), personRoundHistory(id), loadFlagData({ persons: false }).catch(() => {})]);
  const row = history.results.find(r => r.competition_id === competition && r.event_id === event && r.round_type_id === round);
  if (!solver || !row || !row.attempts[attempt - 1]) return;
  const single = clips.length === 1;
  const format = single ? 'Single' : roundFormats[row.format_id];
  if (!format || clips.length !== formats[format]) return;
  const values = single ? [row.attempts[attempt - 1]] : row.attempts;
  return { solver, event, person: displayCuberName(solver.name, zh), iso2: solver.country_iso2,
    competition: roundTitle(row, history.comps.find(c => c.id === competition)?.name, zh), format,
    round: resultRoundLabel(row), rank: !single && !row.live && row.pos > 0 ? String(row.pos) : '',
    result: { competition, round, attempts: values, attempt: single ? attempt : undefined },
    clips: clips.map((clip, i) => ({ ...clip, score: values[i] ? fromCs(values[i], event) : '' })) };
}

export function Details({ project: p, change }: { project: Project; change: (patch: Partial<Project>) => void }) {
  const t = useT();
  const zh = useLang() === 'zh';
  const [history, setHistory] = useState<History>();
  const id = p.solver?.id;
  useEffect(() => {
    setHistory(undefined);
    if (!id) return;
    let active = true;
    void Promise.all([personRoundHistory(id), loadFlagData({ persons: false }).catch(() => {})])
      .then(([data]) => { if (active) setHistory(data); });
    return () => { active = false; };
  }, [id]);

  const comps = new Map(history?.comps.map(c => [c.id, c]));
  const scores = p.clips.map(c => parseScore(c.score)?.cs);
  const matches = (row: WcaResultRow) => scores.length > 1 && scores.length === row.attempts.length
    && scores.every((s, i) => s === row.attempts[i]);
  const rows = (history?.results ?? []).filter(r => r.event_id === p.event && roundFormats[r.format_id]
    && formats[roundFormats[r.format_id]] >= p.clips.length && r.attempts.some(Boolean))
    .sort((a, b) => Number(matches(b)) - Number(matches(a)) ||
      (comps.get(b.competition_id)?.start_date ?? '').localeCompare(comps.get(a.competition_id)?.start_date ?? ''));
  const title = (r: WcaResultRow) => roundTitle(r, comps.get(r.competition_id)?.name, zh);
  const summary = (r: WcaResultRow) => [title(r), resultRoundLabel(r), r.live ? t('直播', 'Live') : '',
    r.attempts.map(v => fromCs(v, p.event)).join('  ')].filter(Boolean).join('  ');
  function apply(row: WcaResultRow) {
    const format = roundFormats[row.format_id];
    const count = formats[format];
    const clips = p.clips.length === 1 && count > 1
      ? Array.from({ length: count }, (_, i) => i ? { ...p.clips[0], captions: undefined, replay: undefined, estimated: false, stop: undefined, from: undefined, to: undefined } : p.clips[0])
      : p.clips;
    change({ competition: title(row), round: resultRoundLabel(row), format,
      rank: !row.live && row.pos > 0 ? String(row.pos) : '',
      result: { competition: row.competition_id, round: row.round_type_id, attempts: row.attempts },
      clips: clips.map((c, i) => withScore(c, row.attempts[i] ? fromCs(row.attempts[i], p.event) : '')) });
  }
  const manual = { result: undefined, rank: '' };
  return <div className="rf-fields">
    <div className="rf-solver">
      <WcaPersonPicker value={p.solver ?? null} defaultQuery={p.person} isZh={zh} allowFreeText
        placeholder={t('搜索选手或输入姓名', 'Search or enter a name')}
        onQueryChange={person => change({ person })}
        onChange={solver => {
          setHistory(undefined);
          change({ solver: solver ?? undefined, person: displayCuberName(solver?.name ?? '', zh),
            iso2: solver?.country_iso2 ?? '', ...(p.result ? { ...manual, competition: '', round: '' } : {}) });
        }} />
    </div>
    <EventSelect events={[...WCA_TIMED_EVENT_ORDER]} value={p.event} onChange={event => change({
      event, ...manual, clips: p.clips.map(c => ({ ...c, replay: undefined, captions: undefined })),
    })} />
    {id && <div className="rf-wide">
      {!history ? <span role="status">{t('正在查找成绩', 'Finding results')}</span> : rows.length ?
        <select className="rf-field" aria-label={t('导入整轮成绩', 'Import round results')} value="" onChange={e => {
          const row = rows.find(r => wcaResultRowKey(r) === e.target.value);
          if (row) apply(row);
        }}>
          <option value="" disabled>{t('导入整轮成绩', 'Import round results')}</option>
          {rows.map(r => <option key={wcaResultRowKey(r)} value={wcaResultRowKey(r)}>{summary(r)}</option>)}
        </select> : <span>{t('未找到对应成绩，可手动填写', 'No results found. Enter times manually.')}</span>}
      {!p.result && rows[0] && matches(rows[0]) && <button type="button" className="rf-button rf-match" onClick={() => apply(rows[0])}>
        {t('使用匹配成绩', 'Use matching results')}　{title(rows[0])} {resultRoundLabel(rows[0])}</button>}
    </div>}
    <input className="rf-field" aria-label={t('比赛', 'Competition')} placeholder={t('比赛名称', 'Competition name')} maxLength={64} value={p.competition}
      onChange={e => change({ competition: e.target.value })} />
    <select className="rf-field" value={p.format} aria-label={t('赛制', 'Format')} onChange={e => change({ format: e.target.value as Format, ...manual })}>
      {Object.entries(formats).map(([format, n]) => <option key={format} disabled={p.clips.length > n} value={format}>
        {format === 'Single' ? t('单次', 'Single') : format}</option>)}
    </select>
    <input className="rf-field" placeholder={t('轮次', 'Round')} aria-label={t('轮次', 'Round')} maxLength={18} value={p.round}
      onChange={e => change({ round: e.target.value })} />
    <input className="rf-field" placeholder={t('名次', 'Place')} aria-label={t('名次', 'Place')} inputMode="numeric" maxLength={5} value={p.rank}
      onChange={e => change({ rank: e.target.value.replace(/\D/g, '') })} />
  </div>;
}
