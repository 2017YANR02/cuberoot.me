'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, MapPin, X } from '@app-foundation/icons/lucide';
import type { TripResult } from '@cuberoot/shared/site-assistant';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { cachedTrip, loadTrip, tripUrl } from '@/lib/competition-trip';
import { ClearButton } from './ClearButton';
import { CompetitionTripCard, TripHeader, type TripPreview } from './CompetitionTripCard';
import { CompetitionTripLoader } from './CompetitionTripLoader';

export default function CompetitionTripDialog({ compId, initialOrigin, preview, onClosed }: {
  compId: string; initialOrigin: string; preview?: TripPreview; onClosed: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const titleId = useId();
  const originId = useId();
  const input = useRef<HTMLInputElement>(null);
  const { motionRef, close } = useDialogMotion(onClosed, { sheet: true });
  const backdrop = useModalDismiss(close);
  const [city, setCity] = useState(initialOrigin);
  const [request, setRequest] = useState({ origin: initialOrigin, retry: false });
  const url = tripUrl(compId, request.origin, lang);
  const [result, setResult] = useState<TripResult | null>(() => cachedTrip(url) ?? null);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const loading = !!request.origin && !result && !error;
  const sameOrigin = city.trim() === request.origin;
  const canSubmit = !!city.trim() && (!sameOrigin || !!error);
  useEffect(() => {
    if (!request.origin) return;
    const hit = !request.retry && cachedTrip(url);
    setError('');
    scrollRef.current?.scrollTo?.(0, 0);
    if (hit) {
      setResult(hit);
      return;
    }
    setResult(null);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 16_000);
    let active = true;
    void loadTrip(url, compId, controller.signal, request.retry).then(data => {
      if (!active) return;
      if (!('error' in data)) setResult(data);
      else if (data.error === 'invalid_city') {
        setError(t('未识别出发城市，请输入城市名，例如上海。', 'Enter a recognized departure city, such as Shanghai.'));
      } else {
        setError(data.message || t('暂时查不到行程，请重试。', 'Trip unavailable. Please try again.'));
      }
    }).catch(() => {
      if (active) setError(t('行程查询未完成，请检查网络后重试。', 'Check your connection and try again.'));
    }).finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [compId, request, url, t]);

  return createPortal(<div ref={motionRef} className="ct-backdrop" {...backdrop}>
    <section className="ct-dialog" data-site-surface="panel" data-af-glass-optics="frosted"
      role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="ct-toolbar">
        <h2 id={titleId}>{t('路线', 'Routes')}</h2>
        <button data-ct-button type="button" autoFocus={!!initialOrigin} onClick={close} aria-label={t('关闭','Close')}><X size={19}/></button>
      </div>
      <form className="ct-origin" onSubmit={event => {
        event.preventDefault();
        if (!canSubmit) return;
        setRequest({ origin: city.trim(), retry: sameOrigin });
        input.current?.blur();
      }}>
        <div className="ct-field">
          <label htmlFor={originId}><MapPin size={17} aria-hidden="true"/>{t('出发城市','From')}</label>
          <input data-ct-input id={originId} ref={input} type="text" value={city} onChange={event => setCity(event.target.value)} maxLength={64}
            autoFocus={!initialOrigin} enterKeyHint="go" placeholder={t('例如上海', 'e.g. Shanghai')}/>
          {city && <ClearButton preserveFocus onClick={() => { setCity(''); input.current?.focus(); }}/>}
        </div>
        {canSubmit && <button data-ct-button type="submit">
          {sameOrigin ? t('重试','Retry') : t('规划','Plan')}<ArrowRight size={16}/>
        </button>}
      </form>
      <div className="ct-scroll" ref={scrollRef} aria-busy={loading}>
        {result ? <CompetitionTripCard {...result}/> : loading ? (<>
          {preview && <div className="ct-trip"><TripHeader trip={{ ...preview, origin: request.origin }} name={preview.name} pending/></div>}
          <CompetitionTripLoader label={t('正在规划路线', 'Planning route')} />
        </>) : <p className="ct-message" role="status">
          {error || t('输入出发城市，查看往返方案。', 'Enter a city to see round trips.')}
        </p>}
      </div>
    </section>
  </div>, document.body);
}
