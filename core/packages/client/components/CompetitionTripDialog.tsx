'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Pencil, RefreshCw, X } from '@app-foundation/icons/lucide';
import type { TripResult, TripTimes } from '@cuberoot/shared/site-assistant';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { localizeCompName } from '@/lib/comp-localize';
import { cachedTrip, loadTrip, tripUrl } from '@/lib/competition-trip';
import { formatDateRangeIso } from '@/lib/wca-date';
import { CompetitionTripCard, TripHeader, type TripPreview } from './CompetitionTripCard';
import { CompetitionTripLoader } from './CompetitionTripLoader';

export default function CompetitionTripDialog({ compId, initialOrigin, preview, onClosed }: {
  compId: string; initialOrigin: string; preview?: TripPreview; onClosed: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const titleId = useId();
  const input = useRef<HTMLInputElement>(null);
  const { motionRef, close } = useDialogMotion(onClosed, { sheet: true });
  const backdrop = useModalDismiss(close);
  const [city, setCity] = useState(initialOrigin);
  const [request, setRequest] = useState<{ origin: string; retry: boolean; times?: TripTimes; refresh?: boolean }>({ origin: initialOrigin, retry: false });
  const url = tripUrl(compId, request.origin, lang, request.times);
  const [result, setResult] = useState<TripResult | null>(() => cachedTrip(url) ?? null);
  const [refreshing, setRefreshing] = useState(false);
  const [defaultSchedule, setDefaultSchedule] = useState(() => result?.trip.schedule);
  const pendingSchedule: TripPreview['schedule'] = request.times && preview ? {
    arriveBy: preview.startDate + ' ' + request.times.arriveBy,
    leaveAt: preview.endDate + ' ' + request.times.leaveAt,
    finish: 'manual',
  } : defaultSchedule ?? preview?.schedule;
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const loading = !!request.origin && !result && !error;
  const loaded = !!result;
  const loadingHeight = useRef<number | null>(null);
  useLayoutEffect(() => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    const previous = loadingHeight.current;
    loadingHeight.current = loading ? scroll.offsetHeight : null;
    if (!loaded || previous == null || !scroll.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Keep the sheet anchored as the illustration gives way to the longer itinerary.
    const height = scroll.offsetHeight;
    const timing = { duration: 280, easing: 'cubic-bezier(.22, 1, .36, 1)' };
    const resize = previous !== height && scroll.animate([{ height: previous + 'px' }, { height: height + 'px' }], timing);
    const reveal = scroll.querySelector('article')?.animate([
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], timing);
    return () => {
      if (resize) resize.cancel();
      reveal?.cancel();
    };
  }, [loading, loaded]);
  const sameOrigin = city.trim() === request.origin;
  const canSubmit = !!city.trim() && (!sameOrigin || (!!error && !result));
  useEffect(() => {
    if (!request.origin) return;
    const hit = !request.retry && cachedTrip(url);
    setError('');
    setRefreshing(!!request.refresh);
    if (!request.refresh) scrollRef.current?.scrollTo?.(0, 0);
    if (hit) {
      if (!request.times && hit.trip.schedule) setDefaultSchedule(hit.trip.schedule);
      setResult(hit);
      return;
    }
    if (!request.refresh) setResult(null);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 16_000);
    let active = true;
    void loadTrip(url, compId, controller.signal, request.retry).then(data => {
      if (!active) return;
      if (request.refresh && ('error' in data || data.trip.rail?.inboundUnavailable || data.trip.rail?.outboundStatus === 'unavailable')) {
        setError(t('余票刷新失败，仍显示上次查询结果。','Refresh failed. Showing the previous result.'));
      } else if (!('error' in data)) {
        if (!request.times && data.trip.schedule) setDefaultSchedule(data.trip.schedule);
        setResult(data);
      } else if (data.error === 'invalid_city') {
        setError(t('未识别出发城市，请输入城市名，例如上海。', 'Enter a recognized departure city, such as Shanghai.'));
      } else {
        setError(data.message || t('暂时查不到行程，请重试。', 'Trip unavailable. Please try again.'));
      }
    }).catch(() => {
      if (!active) return;
      if (request.refresh) setError(t('余票刷新失败，仍显示上次查询结果。','Refresh failed. Showing the previous result.'));
      else setError(t('行程查询未完成，请检查网络后重试。', 'Check your connection and try again.'));
    }).finally(() => {
      clearTimeout(timeout);
      if (active) setRefreshing(false);
    });
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [compId, request, url, t]);

  const label = t('出发城市', 'Departure city');
  const placeholder = t('出发地', 'From');
  const headerName = result
    ? localizeCompName(result.trip.id, result.trip.name, lang === 'zh', { explicitNameZh: result.trip.nameZh, date: result.trip.startDate })
    : preview?.name;
  const headerDate = result
    ? formatDateRangeIso(result.trip.startDate, result.trip.endDate)
    : preview ? formatDateRangeIso(preview.startDate, preview.endDate) : '';
  const originEditor = <form className="ct-origin" onSubmit={event => {
    event.preventDefault();
    if (!canSubmit) return;
    input.current?.blur();
    setCity(city.trim());
    setRequest({ origin: city.trim(), retry: sameOrigin, times: request.times });
  }}>
    <strong className="ct-city-field">
      <span aria-hidden="true">{city || placeholder}</span>
      <Pencil className="ct-city-edit" size={12} aria-hidden="true"/>
      <input ref={input} className="ct-city-input" type="text" aria-label={label} value={city} maxLength={64}
        autoFocus={!request.origin} enterKeyHint="go" placeholder={placeholder}
        onFocus={event => event.currentTarget.select()}
        onBlur={() => { if (!city.trim()) setCity(request.origin); }}
        onChange={event => setCity(event.target.value)}/>
    </strong>
    {canSubmit && <button data-ct-button type="submit" aria-label={sameOrigin ? t('重试', 'Retry') : t('规划', 'Plan')}>
      {sameOrigin ? <RefreshCw size={15}/> : <Check size={16}/>}
    </button>}
  </form>;

  return createPortal(<div ref={motionRef} className="ct-backdrop" {...backdrop}>
    <section className="ct-dialog" data-site-surface="panel" data-af-glass-optics="frosted"
      role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="ct-toolbar">
        <div className="ct-toolbar-main">
          {headerName ? <div className="ct-meta">
            <h2 id={titleId}>{headerName}</h2>
            {headerDate && <span>{headerDate}</span>}
          </div> : <h2 id={titleId}>{t('路线', 'Routes')}</h2>}
          {headerName && <p className="ct-subtitle">{t('路线规划', 'Route planner')}</p>}
        </div>
        <button data-ct-button type="button" autoFocus={!!initialOrigin} onClick={close} aria-label={t('关闭','Close')}><X size={18}/></button>
      </div>
      <div className="ct-scroll" ref={scrollRef} aria-busy={loading || refreshing}>
        {result && error && <p className="ct-inline-error" role="status">{error}</p>}
        {result ? <CompetitionTripCard key={url} {...result} originEditor={originEditor} refreshing={refreshing} hideMeta={!!headerName}
          onPlan={times => setRequest({ origin: request.origin, times, retry: false })}
          onRefresh={() => setRequest({ ...request, retry: true, refresh: true })}/> : <>
          <div className="ct-trip">
            {preview ? <TripHeader trip={{ ...preview, origin: request.origin, schedule: pendingSchedule }}
              name={preview.name} originEditor={originEditor} pending hideMeta={!!headerName}/> : <div className="ct-cities">{originEditor}</div>}
          </div>
          {loading ? <CompetitionTripLoader label={t('正在规划路线', 'Planning route')} />
            : <p className="ct-message" role="status">
              {error || t('输入出发城市，查看往返方案。', 'Enter a city to see round trips.')}
            </p>}
        </>}
      </div>
    </section>
  </div>, document.body);
}
