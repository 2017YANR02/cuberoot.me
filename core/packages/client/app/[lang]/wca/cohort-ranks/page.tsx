'use client';

// Ported from packages/client-vite/src/pages/wca_stats/CohortRanksPage.tsx.
import { useWcaRetry, WcaLoadError } from '@/components/wca-stats/WcaLoadError';
import { Suspense, useEffect, useMemo, useState } from 'react';
import PersonLink from '@/components/PersonLink';
import { useQueryStates, parseAsString } from 'nuqs';
import { useTranslation } from 'react-i18next';
import { WcaStatsPageHeader } from '@/components/wca-stats/WcaStatsPageHeader';
import Paginator from '@/components/wca-stats/Paginator';
import WcaEventSelector from '@/components/WcaEventSelector';
import { Flag } from '@/components/Flag';
import { countryName } from '@/lib/country-name';
import { ResultMedia } from '@/components/wca-results/ResultMedia';
import { userErrorMessage } from '@/lib/user-error';
import { NO_AVERAGE } from '@cuberoot/shared/site-assistant';
import { apiUrl } from '@/lib/api-base';
import RegionCountrySelect from '@/components/wca-stats/RegionCountrySelect';
import { useCountries } from '@/components/wca-stats/useCountries';
import '../_wca_stats_extra.css';
import { WcaStatsTable, WcaStatsTableSection } from '@/components/wca-stats/WcaStatsTable';
import '@/components/wca-stats/wca-stats-controls.css';
import { tr } from '@/i18n/tr';
import { ContentSkeleton } from '@/components/ContentSkeleton';

const EVENTS = [
  '333','222','444','555','666','777',
  '333bf','333fm','333oh',
  'minx','pyram','clock','skewb','sq1',
  '444bf','555bf','333mbf',
  '333ft','magic','mmagic','333mbo',
];
const EVENTS_SET = new Set(EVENTS);
const PAGE_SIZE_OPTIONS = [50, 100, 200];

interface Row {
  rank: number; wcaId: string; name: string; value: number;
  countryId: string; iso2: string | null;
}

function CohortRanksPageInner() {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const [q, setQ] = useQueryStates(
    {
      cohort: parseAsString,
      event: parseAsString,
      type: parseAsString,
      country: parseAsString,
      page: parseAsString,
      size: parseAsString,
    },
    { history: 'replace', scroll: false },
  );
  const currentYear = new Date().getUTCFullYear();
  const parsedCohort = parseInt(q.cohort ?? String(currentYear), 10);
  const cohort = Number.isFinite(parsedCohort) && parsedCohort >= 1982 && parsedCohort <= currentYear + 1 ? parsedCohort : currentYear;
  const event = EVENTS_SET.has(q.event ?? '') ? (q.event as string) : '333';
  const allowAvg = !NO_AVERAGE.has(event);
  const type: 'single' | 'average' = allowAvg && q.type === 'average' ? 'average' : 'single';
  const country = q.country ?? '';
  const parsedPage = parseInt(q.page ?? '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const parsedSize = parseInt(q.size ?? '100', 10);
  const size = PAGE_SIZE_OPTIONS.includes(parsedSize) ? parsedSize : 100;

  const update = (k: string, v: string, resetPage = true) => {
    setQ({ [k]: v || null, ...(resetPage ? { page: null } : {}) } as Parameters<typeof setQ>[0]);
  };

  useEffect(() => {
    if (!allowAvg && q.type === 'average') {
      void setQ({ type: 'single' });
    }
  }, [allowAvg, q.type, setQ]);

  const [data, setData] = useState<{ rows: Row[]; total: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [retryRevision, retry] = useWcaRetry();
  const [error, setError] = useState<string | null>(null);
  const countries = useCountries();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(null); setData(null);
    const qs = new URLSearchParams();
    qs.set('v', '2');
    qs.set('cohort', String(cohort));
    qs.set('event', event);
    qs.set('type', type);
    qs.set('page', String(page));
    qs.set('size', String(size));
    if (country) qs.set('country', country);
    fetch(apiUrl(`/v1/wca/cohort-ranks?${qs.toString()}`), { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(e => { if (!controller.signal.aborted) setError(userErrorMessage(e, { zh: '排名加载失败，请重试。', en: 'Could not load rankings.' })); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [cohort, event, type, country, page, size, retryRevision]);

  const years = useMemo(() => {
    const ys: number[] = [];
    for (let y = currentYear; y >= 1982; y--) ys.push(y);
    return ys;
  }, [currentYear]);
  const totalPages = data ? Math.max(1, Math.ceil(data.total / size)) : 1;

  return (
    <div className="wse-page cohort-ranks-page">
      <WcaStatsPageHeader
        slug="cohort-ranks"
        title={{ zh: '参赛届别排名', en: 'Cohort Ranks' }}
        subtitle={{ zh: '按首次参赛年份分组，按个人纪录排名', en: 'Ranked by personal record among cubers who first competed in the selected year' }}
      />

      <div className="wse-filters wca-stats-controls">
        <WcaEventSelector
          availableEvents={EVENTS_SET}
          selectedEvent={event}
          onSelect={v => setQ({ event: v || null, page: null, ...(NO_AVERAGE.has(v) ? { type: 'single' } : {}) })}
          isZh={isZh}
        />
        <div className="wse-filter">
          <select aria-label={tr({ zh: '届别(首参赛年)', en: 'Cohort year' })} className="wse-filter-select" value={cohort} onChange={e => update('cohort', e.target.value)}>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div role="group" aria-label={tr({ zh: '国家', en: 'Country' })}>
          <RegionCountrySelect countries={countries} value={country} isZh={isZh} onChange={v => update('country', v)} />
        </div>
        <div className="wse-filter">
          <select aria-label={tr({ zh: '类型', en: 'Type' })} className="wse-filter-select" value={type} onChange={e => update('type', e.target.value)}>
            <option value="single">{tr({ zh: '单次', en: 'Single'
            })}</option>
            {allowAvg && <option value="average">{tr({ zh: '平均', en: 'Average' })}</option>}
          </select>
        </div>
        {data && !loading && (
          <span className="wse-result-meta" role="status">
            {tr({ zh: `共 ${data.total.toLocaleString()} 人`, en: `${data.total.toLocaleString()} cubers` })}
          </span>
        )}
      </div>

      <WcaStatsTableSection>
        {loading && <ContentSkeleton variant="table" />}
        {error && <WcaLoadError message={error} onRetry={retry} />}
        {data && !loading && (
          <>
            <WcaStatsTable>
              <thead>
                <tr>
                  <th className="wse-rank-col">#</th>
                  <th className="wca-person-column">{tr({ zh: '选手', en: 'Person'
                })}</th>
                  <th className="wse-value-col">{type === 'single' ? tr({ zh: '单次', en: 'Single' }) : tr({ zh: '平均', en: 'Average' })}</th>
                  {(!country || country.startsWith('_')) && <th>{tr({ zh: '国家', en: 'Country'
                })}</th>}
                </tr>
              </thead>
              <tbody>
                {data.rows.map(r => (
                  <tr key={r.wcaId}>
                    <td className="wse-rank-col">{r.rank}</td>
                    <td>
                      <PersonLink wcaId={r.wcaId} name={r.name} isZh={isZh} />
                    </td>
                    <td className="wse-value-col">{<ResultMedia wcaId={r.wcaId} eventId={event} value={r.value} kind={type} />}</td>
                    {(!country || country.startsWith('_')) && (
                      <td>
                        {r.iso2 && <Flag iso2={r.iso2} spanClassName="country-flag" imgClassName="country-flag-ct" />}{' '}
                        <span>{r.iso2 ? countryName(r.iso2, isZh) : r.countryId}</span>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </WcaStatsTable>
            {data.total > size && (
              <Paginator
                page={page}
                totalPages={totalPages}
                size={size}
                pageSizeOptions={PAGE_SIZE_OPTIONS}
                isZh={isZh}
                onPageChange={(p) => update('page', String(p), false)}
                onSizeChange={(s) => update('size', String(s))}
              />
            )}
          </>
        )}
      </WcaStatsTableSection>
    </div>
  );
}

export default function CohortRanksPage() {
  return (
    <Suspense fallback={<ContentSkeleton variant="table" />}>
      <CohortRanksPageInner />
    </Suspense>
  );
}
