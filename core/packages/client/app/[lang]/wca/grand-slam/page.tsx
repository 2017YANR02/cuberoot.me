'use client';
import { useWcaRetry, WcaLoadError } from '@/components/wca-stats/WcaLoadError';
import '@cuberoot/timer-ui/compact-select.css';

/**
 * 大满贯 - WC + Continental + National 领奖台 + WR(任一类型)的人.
 * /wca/grand-slam
 * Ported from packages/client-vite/src/pages/wca_stats/GrandSlamPage.tsx.
 */
import { Suspense, useEffect, useState } from 'react';
import AppLink from '@/components/AppLink';
import PersonLink from '@/components/PersonLink';
import { useQueryStates, parseAsString } from 'nuqs';
import { useTranslation } from 'react-i18next';
import { userErrorMessage } from '@/lib/user-error';
import { WcaStatsPageHeader } from '@/components/wca-stats/WcaStatsPageHeader';
import WcaEventSelector from '@/components/WcaEventSelector';
import { EventIcon } from '@/components/EventIcon';
import { RecordBadge } from '@/components/RecordBadge/RecordBadge';
import { CompCell } from '@/components/CompCell/CompCell';
import { Flag } from '@/components/Flag';
import { useFlagData } from '@/hooks/useFlagData';
import { compLinkProps } from '@/lib/comp-link';
import { eventDisplayName } from '@/lib/wca-events';
import { ResultMedia } from '@/components/wca-results/ResultMedia';
import { apiUrl } from '@/lib/api-base';
import '../_wca_stats_extra.css';
import { tr } from '@/i18n/tr';
import { ContentSkeleton } from '@/components/ContentSkeleton';

const EVENTS = [
  '333','222','444','555','666','777',
  '333bf','333fm','333oh',
  'minx','pyram','clock','skewb','sq1',
  '444bf','555bf','333mbf',
];
const EVENTS_SET = new Set(EVENTS);

interface ChampInfo { compId: string; name: string | null; pos: number | null }
interface GsRow {
  wcaId: string; name: string; eventId: string;
  single: number | null; average: number | null;
  countryId: string; iso2: string | null;
  hasWr: boolean; isOnlyFirst: boolean;
  worldChamp: ChampInfo | null;
  continentalChamp: ChampInfo | null;
  nationalChamp: ChampInfo | null;
}

function GrandSlamPageInner() {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const [q, setQ] = useQueryStates(
    {
      event: parseAsString,
      onlyFirst: parseAsString,
      hasWr: parseAsString,
    },
    { history: 'replace', scroll: false },
  );
  const event = q.event ?? '';
  const onlyFirst = q.onlyFirst === '1';
  const hasWr = q.hasWr === '1';

  const setParam = (k: string, v: string) => {
    setQ({ [k]: v || null } as Parameters<typeof setQ>[0]);
  };

  const [rows, setRows] = useState<GsRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [retryRevision, retry] = useWcaRetry();
  const [error, setError] = useState<string | null>(null);
  useFlagData('competitions');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const qs = new URLSearchParams();
    if (event) qs.set('event', event);
    if (onlyFirst) qs.set('onlyFirst', '1');
    if (hasWr) qs.set('hasWr', '1');
    const url = apiUrl(`/v1/wca/grand-slam${qs.toString() ? `?${qs.toString()}` : ''}`);
    fetch(url, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((j: { rows: GsRow[] }) => { if (!controller.signal.aborted) setRows(j.rows); })
      .catch(e => {
        if (!controller.signal.aborted) {
          setError(userErrorMessage(e, { zh: '数据加载失败，请重试。', en: 'Could not load data.' }));
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [event, onlyFirst, hasWr, retryRevision]);

  return (
    <div className="wse-page">
      <WcaStatsPageHeader
        slug="grand-slam"
        title={{ zh: '大满贯', en: 'Grand Slam' }}
        subtitle={{ zh: '在同一项目上打破过世界纪录，并在世锦赛、所属洲际锦标赛和本国锦标赛都登过台，即达成大满贯。每一级别取最好名次，同名次取最早的比赛。一场比赛可能兼属多个级别。', en: 'A Grand Slam requires a world record and podium finishes at world, continental and national championships in the same event. We show the best finish at each level, using the earliest result in a tie. One competition can count at more than one level.' }}
      />

      <div className="wse-filters wse-slam-filters">
        <div className="wse-filter">
          <span className="wse-event-label">{tr({ zh: '项目', en: 'Event' })}</span>
          <WcaEventSelector
            availableEvents={EVENTS_SET}
            selectedEvent={event}
            onSelect={v => setParam('event', v)}
            isZh={isZh}
            allowAll
            allLabel={tr({ zh: '全项目', en: 'All events' })}
          />
        </div>
        <div className="wse-filter">
          <label htmlFor="slam-medals">{tr({ zh: '奖牌', en: 'Medals' })}</label>
          <select
            id="slam-medals"
            value={String(onlyFirst)}
            onChange={event => { const v = event.currentTarget.value === 'true'; setParam('onlyFirst', v ? '1' : ''); }}
            className="native-select"
          >
            <option value="false">{tr({ zh: '不限', en: 'Any medal' })}</option>
            <option value="true">{tr({ zh: '仅金牌', en: 'Gold only' })}</option>
          </select>
        </div>
        <div className="wse-filter">
          <label htmlFor="slam-wr">{tr({ zh: '世界纪录', en: 'World record' })}</label>
          <select
            id="slam-wr"
            value={String(hasWr)}
            onChange={event => { const v = event.currentTarget.value === 'true'; setParam('hasWr', v ? '1' : ''); }}
            className="native-select"
          >
            <option value="false">{tr({ zh: '不限', en: 'Any' })}</option>
            <option value="true">{tr({ zh: '曾打破', en: 'Required' })}</option>
          </select>
        </div>
      </div>

      <div className="wse-table-wrapper sticky-scroll">
        {loading && <ContentSkeleton variant="table" />}
        {error && <WcaLoadError message={error} onRetry={retry} />}
        {!loading && !error && (
          <>
            <div className="wse-result-meta">
              {tr({ zh: `共 ${rows.length} 项达成`, en: `${rows.length} achievements` })}
            </div>
            <table className="wse-table sticky-thead">
              <thead>
                <tr>
                  <th className="wse-rank-col">#</th>
                  <th className="wca-person-column">{tr({ zh: '选手', en: 'Person'
                })}</th>
                  <th>{tr({ zh: '项目', en: 'Event'
                })}</th>
                  <th className="wse-value-col">{tr({ zh: '单次', en: 'Single'
                })}</th>
                  <th className="wse-value-col">{tr({ zh: '平均', en: 'Average' })}</th>
                  <th>WR</th>
                  <th>{tr({ zh: '世锦赛', en: 'World'
                })}</th>
                  <th>{tr({ zh: '洲际赛', en: 'Continental'
                })}</th>
                  <th>{tr({ zh: '国家赛', en: 'National'
                })}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.wcaId}-${r.eventId}`}>
                    <td className="wse-rank-col">{i + 1}</td>
                    <td>
                      <PersonLink flag={<>{r.iso2 && <Flag iso2={r.iso2} spanClassName="country-flag" imgClassName="country-flag-ct" />}{' '}</>} wcaId={r.wcaId} name={r.name} isZh={isZh} />
                    </td>
                    <td><EventIcon event={r.eventId} />{' '}{eventDisplayName(r.eventId, isZh)}</td>
                    <td className="wse-value-col">{r.single != null ? <ResultMedia wcaId={r.wcaId} eventId={r.eventId} value={r.single} kind="single" /> : '—'}</td>
                    <td className="wse-value-col">{r.average != null ? <ResultMedia wcaId={r.wcaId} eventId={r.eventId} value={r.average} kind="average" /> : '—'}</td>
                    <td>{r.hasWr ? <RecordBadge record="WR" /> : ''}</td>
                    <td className="wse-detail-cell">{champCell(r.worldChamp, isZh)}</td>
                    <td className="wse-detail-cell">{champCell(r.continentalChamp, isZh)}</td>
                    <td className="wse-detail-cell">{champCell(r.nationalChamp, isZh)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </div>
  );
}

function champCell(c: { compId: string; name: string | null; pos: number | null } | null, isZh: boolean) {
  if (!c) return '';
  const medal = c.pos === 1 ? '🥇' : c.pos === 2 ? '🥈' : c.pos === 3 ? '🥉' : '';
  return (
    // 表里没有日期列,年号是这格唯一的时间信息 —— 保留(date={null})。
    <span><AppLink {...compLinkProps(c.compId)}><CompCell compId={c.compId} compName={c.name} isZh={isZh} date={null} /></AppLink> {medal}</span>
  );
}

export default function GrandSlamPage() {
  return (
    <Suspense fallback={<ContentSkeleton variant="table" />}>
      <GrandSlamPageInner />
    </Suspense>
  );
}
