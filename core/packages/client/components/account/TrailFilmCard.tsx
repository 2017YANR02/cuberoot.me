'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { parseAsInteger, useQueryState } from 'nuqs';
import { ChevronRight, Download, Film } from '@app-foundation/icons/lucide';
import type { TrailFilmView } from '@cuberoot/shared/trail-film';
import AppLink from '@/components/AppLink';
import { ClearButton } from '@/components/ClearButton';
import { LessonVideoPlayer } from '@/components/video/LessonVideoPlayer';
import { useModalDismiss } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';
import { useRequireMembership } from '@/hooks/useRequireMembership';
import { authHeaders } from '@/lib/admin-api';
import { apiUrl } from '@/lib/api-base';
import { sessionFetch } from '@/lib/session-fetch';
import './trail-film.css';

type Props = { wcaId?: string | null; linkHref: string; commerceRestricted: boolean };

export default function TrailFilmCard(props: Props) {
  const t = useT();
  const [film, setFilm] = useQueryState('film', parseAsInteger);
  const close = useCallback(() => { void setFilm(null); }, [setFilm]);
  return <>
    <button type="button" className="account-card trail-film-entry" aria-haspopup="dialog" onClick={() => void setFilm(1)}>
      <Film size={22} className="account-card-icon" aria-hidden="true" />
      <span className="account-card-body account-card-title">{t('参赛轨迹影片', 'Competition film')} <span className="trail-film-pro">Pro</span></span>
      <ChevronRight size={16} className="account-entry-chevron" aria-hidden="true" />
    </button>
    {film === 1 && <TrailFilmDialog {...props} close={close} />}
  </>;
}

function TrailFilmDialog({ wcaId, linkHref, commerceRestricted, close }: Props & { close: () => void }) {
  const t = useT();
  const dismiss = useModalDismiss(close);
  const openMembership = useRequireMembership(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<AbortController | null>(null);
  const [view, setView] = useState<TrailFilmView>();
  const [error, setError] = useState(false);
  const [sending, setSending] = useState(false);

  const load = useCallback(async (create = false) => {
    if (request.current) return;
    const current = new AbortController();
    request.current = current;
    setError(false);
    if (create) setSending(true);
    try {
      const response = await sessionFetch(apiUrl('/v1/trail-films'), {
        method: create ? 'POST' : 'GET', headers: authHeaders(false), cache: 'no-store', signal: current.signal,
      });
      if (!response.ok && response.status !== 403) throw new Error();
      const result: TrailFilmView = await response.json();
      if (!result.state) throw new Error();
      if (!current.signal.aborted) setView(result);
    } catch {
      if (!current.signal.aborted) setError(true);
    } finally {
      if (request.current === current) {
        request.current = null;
        setSending(false);
      }
    }
  }, []);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    void load();
    return () => {
      request.current?.abort();
      request.current = null;
      el.close();
    };
  }, [load]);
  useEffect(() => {
    if (!view || error) return;
    let delay: number;
    if (view.state === 'queued' || view.state === 'rendering') delay = 5000;
    else if (view.state === 'failed' && view.retryAfter) delay = view.retryAfter * 1000;
    else if (view.state === 'ready') delay = Math.max(30_000, view.expires - Date.now() - 15_000);
    else return;
    const poll = () => {
      if (document.hidden || (view.state === 'ready' && Date.now() < view.expires - 15_000)) return;
      void load();
    };
    const timer = window.setTimeout(poll, delay + 50);
    document.addEventListener('visibilitychange', poll);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', poll);
    };
  }, [view, load, error]);

  const ready = view?.state === 'ready' && !error ? view : null;
  const create = (label: string) => <button type="button" className="trail-film-action trail-film-request" disabled={sending} onClick={() => void load(true)}>
    {sending ? t('正在提交…', 'Submitting…') : label}
  </button>;
  const reload = <button type="button" className="trail-film-action" onClick={() => void load()}>{t('重新检查', 'Check again')}</button>;
  function status() {
    if (error) return <><p>{t('暂时无法读取影片状态。', 'Could not load your film status.')}</p>{reload}</>;
    if (!view) return <p>{t('正在读取…', 'Loading…')}</p>;
    switch (view.state) {
      case 'link':
        return <><p>{t('绑定本人 WCA 账号后，Pro 会员可以生成自己的影片。', 'Link your WCA account to create your own film with Pro.')}</p>
          <AppLink className="trail-film-action" href={linkHref} prefetch={false}>{t('绑定 WCA 账号', 'Link WCA account')}</AppLink></>;
      case 'subscribe':
        return <><p>{t('Pro 会员可将自己的参赛足迹、地区热力图和纪录制作成影片。', 'With Pro, turn your competitions, regional heat map and records into a personal film.')}</p>
          {!commerceRestricted && <button type="button" className="trail-film-action" onClick={() => openMembership({ requireActive: true })}>
            {t('订阅 Pro', 'Subscribe to Pro')}
          </button>}</>;
      case 'idle':
        return <><p>{t('根据你的 WCA 参赛经历、到访地区和纪录自动剪辑，完成后会收到站内消息。', 'Your film uses your WCA results, regions and records. We’ll notify you when it’s ready.')}</p>
          <div className="trail-film-actions">
            {create(t('生成我的影片', 'Create my film'))}
            <span className="trail-film-subject">{wcaId}</span>
          </div></>;
      case 'queued':
      case 'rendering':
        return <><strong>{view.state === 'rendering'
          ? t(`正在生成 ${view.progress}%`, `Rendering ${view.progress}%`)
          : view.ahead ? t(`排队中，前方还有 ${view.ahead} 人`, `In queue, ${view.ahead} ahead`) : t('已排队，等待渲染', 'Queued for rendering')}</strong>
          {view.state === 'rendering' && <progress value={view.progress} max={100} aria-label={t('影片生成进度', 'Rendering progress')} />}
          <p>{t('可以关掉这个窗口，影片完成后会收到站内消息。', 'You can close this window. We’ll notify you when your film is ready.')}</p></>;
      case 'failed':
        return <><p>{view.reason === 'no_results' ? t('暂时没有可用的 WCA 参赛成绩。', 'No WCA competition results are available yet.')
          : view.reason === 'expired' ? t('本次任务已过期。', 'This request expired.') : t('本次生成未完成。', 'Your film could not be completed.')}
          {view.retryAfter > 0 && t(' 请稍后重试。', ' Please try again later.')}</p>
          {!view.retryAfter && create(t('重新生成', 'Try again'))}</>;
      case 'full':
      case 'offline':
        return <><p>{view.state === 'full' ? t('暂时无法接收新任务，请稍后再试。', 'New requests are on hold. Try again later.') :
          t('影片服务暂时离线，请稍后重试。', 'Film service is offline. Try again later.')}</p>{reload}</>;
      case 'ready':
        return <><p>{t('影片自上次生成或检查成绩起保留 7 天，请及时下载。', 'Your film is saved for 7 days after creation or the last results check. Download a copy to keep it.')}</p>
          <div className="trail-film-actions">
            <a className="trail-film-action" href={apiUrl(view.playback + '&download=1')} download referrerPolicy="no-referrer">
              <Download size={16} aria-hidden="true" />{t('下载影片', 'Download film')}
            </a>
            {view.refreshable && create(t('检查新成绩', 'Check for new results'))}
          </div></>;
    }
  }

  return <dialog ref={dialog} className="trail-film-dialog" aria-labelledby="trail-film-title" {...dismiss}
    onCancel={event => { event.preventDefault(); close(); }}>
    <section className="trail-film-panel" data-site-surface="dialog">
      <header>
        <h2 id="trail-film-title">{t('参赛轨迹影片', 'Competition film')}</h2>
        <span className="trail-film-pro">Pro</span>
        <ClearButton variant="standalone" className="trail-film-close" ariaLabel={t('关闭', 'Close')} onClick={close} />
      </header>
      <div className="trail-film-meta">
        <span>{ready ? wcaId : t('样片', 'Sample film')}</span>
        <span>{ready ? '1080p 60 fps' : '2004GALL01'}</span>
      </div>
      <LessonVideoPlayer key={ready ? 'personal' : 'sample'} variant="film"
        ariaLabel={ready ? t('我的影片', 'My film') : t('样片', 'Sample film')}
        src={ready ? apiUrl(ready.playback) : '/videos/trail/sample-v1.mp4'}
        poster={ready ? undefined : '/videos/trail/sample-v1.jpg'}
        onError={ready ? () => setError(true) : undefined} />
      <div className="trail-film-status" aria-live="polite" aria-busy={sending}>
        {status()}
      </div>
    </section>
  </dialog>;
}
