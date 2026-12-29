'use client';

// Ported from packages/client-vite/src/pages/wca_stats/SuccessRatePage.tsx.
import { useWcaRetry, WcaLoadError } from '@/components/wca-stats/WcaLoadError';
import { Suspense, useEffect, useState } from 'react';
import PersonLink from '@/components/PersonLink';
import { useQueryStates, parseAsString } from 'nuqs';
import { useTranslation } from 'react-i18next';
import { WcaStatsPageHeader } from '@/components/wca-stats/WcaStatsPageHeader';
import Paginator from '@/components/wca-stats/Paginator';
import WcaEventSelector from '@/components/WcaEventSelector';
import { Flag } from '@/components/Flag';
import { countryName } from '@/lib/country-name';
import { apiUrl } from '@/lib/api-base';
import { userErrorMessage } from '@/lib/user-error';
import RegionCountrySelect from '@/components/wca-stats/RegionCountrySelect';
import { useCountries } from '@/components/wca-stats/useCountries';
import '../_wca_stats_extra.css';
import { WcaStatsTable, WcaStatsTableSection } from '@/components/wca-stats/WcaStatsTable';
import { tr } from '@/i18n/tr';
import { ContentSkeleton } from '@/components/ContentSkeleton';

const EVENTS = [
  '333bf','444bf','555bf','333mbf','333fm','333',
  '222','444','555','666','777','333oh',
  'minx','pyram','clock','skewb','sq1',
];
const EVENTS_SET = new Set(EVENTS);
const MIN_OPTIONS = [3, 5, 12, 50, 100, 200, 500];
const PAGE_SIZE_OPTIONS = [50, 100, 200];

interface Row {
  rank: number; wcaId: string; name: string;
  countryId: string; iso2: string | null;
  solved: number; attempted: number; percentage: number;
}

function SuccessRatePageInner() {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');
  const [q, setQ] = useQueryStates(
    {
      event: parseAsString,
      country: parseAsString,
      minAttempted: parseAsString,
      page: parseAsString,
      size: parseAsString,
    },
    { history: 'replace', scroll: false },
  );
  const event = EVENTS_SET.has(q.event ?? '') ? (q.event as string) : '333bf';
  const country = q.country ?? '';
  const parsedMin = parseInt(q.minAttempted ?? '3', 10);
  const minAttempted = Number.isFinite(parsedMin) && parsedMin >= 1 ? parsedMin : 3;
  const parsedPage = parseInt(q.page ?? '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const parsedSize = parseInt(q.size ?? '100', 10);
  const size = PAGE_SIZE_OPTIONS.includes(parsedSize) ? parsedSize : 100;

  const update = (k: string, v: string, resetPage = true) => {
    setQ({ [k]: v || null, ...(resetPage ? { page: null } : {}) } as Parameters<typeof setQ>[0]);
  };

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
    qs.set('event', event);
    qs.set('minAttempted', String(minAttempted));
    qs.set('page', String(page));
    qs.set('size', String(size));
    if (country) qs.set('country', country);
    fetch(apiUrl(`/v1/wca/success-rate?${qs.toString()}`), { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(j => { if (!controller.signal.aborted) setData(j); })
      .catch(e => { if (!controller.signal.aborted) setError(userErrorMessage(e, { zh: '数据加载失败，请重试。', en: 'Could not load data.' })); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [event, country, minAttempted, page, size, retryRevision]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / size)) : 1;

  return (
    <div className="wse-page">
      <WcaStatsPageHeader
        slug="success-rate"
        title={{ zh: '项目成功率', en: 'Event Success Rate' }}
        subtitle={{ zh: '每位选手在该项目中成功完成的轮次占比(主要看盲拧 / FMC 等失败率高的项目)', en: 'Per-cuber success rate per event (most relevant for BLD / FMC)' }}
      />

      <div className="wse-filters">
        <WcaEventSelector
          availableEvents={EVENTS_SET}
          selectedEvent={event}
          onSelect={v => update('event', v)}
          isZh={isZh}
        />
        <RegionCountrySelect countries={countries} value={country} isZh={isZh} onChange={v => update('country', v)} />
        <div className="wse-filter">
          <label>{tr({ zh: '最小尝试数', en: 'Min attempts'
        })}</label>
          <select className="wse-filter-select" value={minAttempted} onChange={e => update('minAttempted', e.target.value)}>
            {MIN_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      </div>

      <WcaStatsTableSection>
        {loading && <ContentSkeleton variant="table" />}
        {error && <WcaLoadError message={error} onRetry={retry} />}
        {data && !loading && (
          <>
            <div className="wse-result-meta">{tr({ zh: `共 ${data.total.toLocaleString()} 人`, en: `${data.total.toLocaleString()} cubers` })}</div>
            <WcaStatsTable>
              <thead>
                <tr>
                  <th className="wse-rank-col">#</th>
                  <th className="wca-person-column">{tr({ zh: '选手', en: 'Person'
                })}</th>
                  <th className="wse-value-col">{tr({ zh: '成功率', en: 'Rate' })}</th>
                  <th className="wse-value-col">{tr({ zh: '复原', en: 'Solved'
                })}</th>
                  <th className="wse-value-col">{tr({ zh: '尝试', en: 'Attempts'
                })}</th>
                  <th>{tr({ zh: '国家', en: 'Country'
                })}</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map(r => (
                  <tr key={r.wcaId}>
                    <td className="wse-rank-col">{r.rank}</td>
                    <td>
                      <PersonLink wcaId={r.wcaId} name={r.name} isZh={isZh} />
                    </td>
                    <td className="wse-value-col">{r.percentage.toFixed(2)}%</td>
                    <td className="wse-value-col">{r.solved}</td>
                    <td className="wse-value-col">{r.attempted}</td>
                    <td>
                      {r.iso2 && <Flag iso2={r.iso2} spanClassName="country-flag" imgClassName="country-flag-ct" />}{' '}
                      <span>{r.iso2 ? countryName(r.iso2, isZh) : r.countryId}</span>
                    </td>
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

export default function SuccessRatePage() {
  return (
    <Suspense fallback={<ContentSkeleton variant="table" />}>
      <SuccessRatePageInner />
    </Suspense>
  );
}
