'use client';

import { createContext, useContext, useEffect, useState, useCallback, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Box, Video, Link2, ChevronDown, ExternalLink } from '@app-foundation/icons/lucide';
import { isWcaIdFormat } from '@cuberoot/shared/account';
import { roundLabel } from '@cuberoot/shared/wca-round';
import AppLink from '@/components/AppLink';
import { ClearButton } from '@/components/ClearButton';
import { useDialogMotion, useNativeDialogBackdrop } from '@/hooks/useModalDismiss';
import { useT } from '@/hooks/useT';
import { useAuthUser, hasAdminAccess } from '@/lib/auth-store';
import { formatWcaResult } from '@/lib/wca-format-result';
import { findMedia, loadMediaIndex, videoLinks, videoTargets, type Score, type MediaIndex, type Media } from '@/lib/wca-result-media';
import { recordAttemptVideos } from '@/lib/result-watch-api';
import './result-media.css';

const empty: MediaIndex = new Map();
const Context = createContext<{ index: MediaIndex; request?: () => void; contribute: boolean; refresh?: () => void }>({
  index: empty, contribute: false,
});

export function ResultMediaProvider({ children }: { children: ReactNode }) {
  const [index, setIndex] = useState(empty);
  const user = useAuthUser();
  const last = useRef(0);
  const request = useCallback((refresh = false) => {
    if (!refresh && Date.now() - last.current < 120000) return;
    last.current = Date.now();
    void loadMediaIndex(refresh).then(setIndex).catch(() => { last.current = 0; });
  }, []);
  const refresh = useCallback(() => request(true), [request]);
  return <Context.Provider value={{ index, request, refresh, contribute: isWcaIdFormat(user?.wcaId ?? '') }}>
    {children}
  </Context.Provider>;
}

export function ResultMedia({ children, ...score }: Score & { children?: ReactNode }) {
  const { index, request, contribute } = useContext(Context);
  const [opened, setOpened] = useState<string>();
  const key = [score.wcaId, score.compId, score.eventId, score.round, score.kind, score.attempt, score.value].join('|');
  const open = opened === key;
  const t = useT();
  const valid = score.value > 0 && isWcaIdFormat(score.wcaId ?? '');
  useEffect(() => { if (valid) request?.(); }, [request, valid]);
  const label = children ?? formatWcaResult(score.value, score.eventId, score.kind ?? 'single');
  if (!valid) return label;
  const hits = findMedia(index, score);
  if (!hits.length && !contribute) return label;
  return <>
    <button type="button" className={hits.length ? 'wca-score-link' : 'wca-score-link wca-score-empty'}
      title={hits.length ? t('复盘与视频', 'Reconstructions and videos') : t('添加视频', 'Add video')}
      aria-haspopup="dialog" aria-expanded={open} onClick={e => { e.stopPropagation(); setOpened(key); }}>{label}</button>
    {open && createPortal(<div style={{ display: 'contents' }} onClick={e => e.stopPropagation()}>
      <ResultDialog score={score} hits={hits} onClose={() => setOpened(undefined)} />
    </div>, document.body)}
  </>;
}

function platform(url: string) {
  const host = new URL(url).hostname.replace(/^www\./, '');
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(host)) return 'YouTube';
  if (/(^|\.)(bilibili\.com|b23\.tv)$/.test(host)) return 'Bilibili';
  return host;
}

function ResultDialog({ score, hits, onClose }: { score: Score; hits: Media[]; onClose: () => void }) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const { contribute, refresh } = useContext(Context);
  const admin = hasAdminAccess(useAuthUser());
  const [adding, setAdding] = useState(hits.length === 0);
  const [showVideos, setShowVideos] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState<string[]>([]);
  const [targets, setTargets] = useState<ReturnType<typeof videoTargets>>();
  const [selected, setSelected] = useState(-1);
  const multipleComps = targets?.some(({ target }) => target.competitionId !== targets[0].target.competitionId);
  const { motionRef, close } = useDialogMotion(() => { dialog.current?.close(); onClose(); }, { surface: true });
  const backdrop = useNativeDialogBackdrop(close, busy);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!contribute || !adding) return;
    let active = true;
    const { wcaId, compId, eventId, round, attempt, kind, attempts, value } = score;
    if (wcaId && compId && round && (attempt || kind === 'average' || attempts?.includes(value))) {
      const target = { wcaId, competitionId: compId, eventId, roundTypeId: round };
      setTargets(kind === 'average' ? [{ target, index: undefined }] : attempt ? [{ target, index: attempt - 1 }]
        : attempts!.flatMap((v, index) => v === value ? [{ target, index }] : []));
    } else {
      void import('@/lib/wca-person-api').then(m => m.fetchWcaPersonResults(wcaId!))
        .then(rows => { if (active) setTargets(videoTargets(score, rows)); })
        .catch(() => { if (active) setTargets([]); });
    }
    return () => { active = false; };
  }, [adding, contribute, score.wcaId, score.compId, score.eventId, score.round, score.attempt, score.kind, score.value, score.attempts]);
  const urls = [...new Set(hits.flatMap(h => h.urls))];
  const recons = hits.filter((h): h is Media & { recon: string } => !!h.recon);
  const showAttempt = score.kind === 'average' || recons.length > 1;
  const showComp = recons.some(h => h.compId !== recons[0].compId);
  const submit = async () => {
    const destination = targets?.[targets.length === 1 ? 0 : selected];
    if (!contribute || !destination || busy) return;
    const links = videoLinks(input);
    if (!links.length || input.split(/[\r\n]/).some(line => line.trim() && !links.includes(line.trim()))) {
      setMessage(t('请每行填写一个有效的 HTTP 或 HTTPS 视频链接。', 'Enter one valid HTTP or HTTPS video URL per line.'));
      return;
    }
    const existing = hits.filter(h => h.compId === destination.target.competitionId &&
      (destination.index == null ? !h.attempt : h.attempt === destination.index + 1)).flatMap(h => h.urls);
    const fresh = links.filter(link => !existing.includes(link) && !sent.includes(link));
    if (!fresh.length) { setMessage(t('链接已添加', 'Link already added')); return; }
    setBusy(true);
    try {
      await recordAttemptVideos({ ...destination, videoUrl: fresh.join('\n') });
      setInput('');
      setSent(old => [...old, ...fresh]);
      setMessage(admin ? t('已添加', 'Added') : t('已提交，待审核', 'Submitted for review'));
      if (admin) refresh?.();
    } catch { setMessage(t('提交失败，请重试。', 'Could not submit. Try again.')); }
    finally { setBusy(false); }
  };
  return <dialog ref={dialog} className="wca-media-dialog" {...backdrop} aria-labelledby="wca-media-title"
    onCancel={e => { e.preventDefault(); if (!busy) close(); }}>
    <div ref={motionRef} data-site-surface="dialog">
      <header><strong id="wca-media-title">{formatWcaResult(score.value, score.eventId, score.kind ?? 'single')} {score.kind === 'average' ? t('平均', 'Average') : t('单次', 'Single')}</strong>
        <ClearButton variant="standalone" onClick={() => { if (!busy) close(); }} ariaLabel={t('关闭', 'Close')} /></header>
      {recons.map(h => <AppLink key={h.recon} href={h.recon} onClick={close}>
        <Box size={18} />{t('查看复盘', 'View reconstruction')}
        {showAttempt && <small>{showComp && h.compId} {h.round && roundLabel(h.round)} {h.attempt && '#' + h.attempt} {score.kind === 'average' && h.value && formatWcaResult(h.value, score.eventId, 'single')}</small>}
      </AppLink>)}
      {urls.length === 1 && <a href={urls[0]} target="_blank" rel="noopener noreferrer ugc">
        <Video size={18} />{t('查看视频', 'Watch video')}<small>{platform(urls[0])}</small><ExternalLink className="wca-media-trailing" size={15} />
      </a>}
      {urls.length > 1 && <>
        <button type="button" className="wca-media-action" aria-expanded={showVideos} onClick={() => setShowVideos(!showVideos)}>
          <Video size={18} />{t('查看视频', 'Watch videos')}<ChevronDown className="wca-media-trailing" size={16} />
        </button>
        {showVideos && urls.map(url => <a key={url} href={url} target="_blank" rel="noopener noreferrer ugc">
          <ExternalLink size={16} /> {platform(url)} <small dir="ltr">{url}</small>
        </a>)}
      </>}
      {contribute && <button type="button" className="wca-media-action" aria-expanded={adding} onClick={() => setAdding(!adding)}>
        <Link2 size={18} />{t('添加视频', 'Add video')}<ChevronDown className="wca-media-trailing" size={16} />
      </button>}
      {contribute && adding && <form onSubmit={e => { e.preventDefault(); void submit(); }}>
        {!targets ? t('正在核对轮次…', 'Finding the round…') : !targets.length ? t('无法确定轮次，暂时无法添加视频。', 'Could not identify the round for this video.') : <>
          {targets.length > 1 && <select aria-label={t('成绩', 'Result')} value={selected} disabled={busy}
              onChange={e => { setSelected(Number(e.target.value)); setMessage(''); setSent([]); }}>
              <option value={-1} disabled>{t('选择成绩', 'Select a result')}</option>
              {targets.map(({ target, index }, i) => <option key={i} value={i}>
                {multipleComps && target.competitionId} {roundLabel(target.roundTypeId)} {index == null ? t('平均', 'Average') : '#' + (index + 1)}
              </option>)}
          </select>}
          <textarea inputMode="url" autoComplete="off" aria-label={t('视频链接', 'Video links')} rows={3} disabled={busy}
            placeholder={t('每行一个视频链接', 'One video link per line')} value={input} maxLength={4096}
            onChange={e => { setInput(e.target.value); setMessage(''); }} />
          <footer><small role="status">{message || (!admin && t('管理员审核后公开', 'Public after admin approval'))}</small>
            <button type="submit" className="btn-primary" disabled={busy || !input.trim() || (targets.length > 1 && selected < 0)}>{busy ? '…' : t('提交', 'Submit')}</button></footer>
        </>}
      </form>}
    </div>
  </dialog>;
}
