'use client';

import { useEffect, useRef, useState } from 'react';
import { parseAsInteger, parseAsStringEnum, useQueryState } from 'nuqs';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { apiUrl } from '@/lib/api-base';
import type { MultiResult } from '@/lib/video-recon/multi/types';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';

interface Solve {
  n: number;
  mode: 'given' | 'unknown';
  seconds: number;
  range: { start: number; end: number };
  result: MultiResult;
  reference?: number;
  check?: { pass: boolean; expected: number; differences: { step: number; time: number }[] };
}
interface ReviewSet {
  title: { zh: string; en: string };
  solves: Solve[];
  sha256: string;
}
interface Loaded extends ReviewSet {
  id: string;
  file: File;
}
async function loadSet(id: string, signal: AbortSignal): Promise<Loaded> {
  const read = async (name: string) => {
    const url = new URL(apiUrl('/api/local/video-recon/' + id + '/' + name), location.href);
    if (url.origin !== location.origin) throw new Error('Local review only');
    const response = await fetch(url, { signal, cache: 'no-store', mode: 'same-origin' });
    if (!response.ok) throw new Error('Unavailable replay');
    return response;
  };
  const data: ReviewSet = await (await read('review.json')).json();
  const movie = await (await read('source.mp4')).arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', movie));
  if (Array.from(hash, b => b.toString(16).padStart(2, '0')).join('') !== data.sha256)
    throw new Error('Movie does not match the analysis');
  return { ...data, id, file: new File([movie], '4x4.mp4', { type: 'video/mp4' }) };
}

/** Local links only select previously saved results. The workspace owns
 * decoding, playback, cropping, notation and the simulator as usual. */
export default function LocalReviewSet({ workspace, active, source }: {
  workspace: VideoWorkspace; active: boolean; source?: File;
}) {
  const t = useT();
  const [id, setId] = useQueryState('localReview');
  const [attempt, setAttempt] = useQueryState('attempt', parseAsInteger);
  const [input, setInput] = useQueryState('input', parseAsStringEnum(['given', 'unknown']));
  const [loaded, setLoaded] = useState<Loaded>();
  const [error, setError] = useState(false);
  const current = useRef<Solve | undefined>(undefined);
  const valid = id && /^[a-f0-9]{24}$/.test(id) ? id : undefined;
  const bundle = loaded?.id === valid ? loaded : undefined;
  const modes = [...new Set(bundle?.solves.map(s => s.mode))];
  const mode = modes.find(m => m === input) ?? modes[0];
  const choices = bundle?.solves.filter(s => s.mode === mode) ?? [];
  const row = choices.find(s => s.n === attempt) ?? choices[0];

  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    setError(false);
    void loadSet(valid, controller.signal).then(value => {
      if (!controller.signal.aborted) setLoaded(value);
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [valid]);
  useEffect(() => {
    if (!active || !row || !bundle || current.current === row) return;
    current.current = row;
    void workspace.openSavedFourReview(bundle.file, row.range, { ...row.result, officialSeconds: row.seconds })
      .catch(() => { if (current.current === row) setError(true); });
  }, [active, bundle, row, workspace]);

  if (!valid || !active || (source && bundle && source !== bundle.file)) return null;
  if (error) return <p role="alert">{t('未能打开这组本机复盘。', 'This local review could not be loaded.')}
    <button className="btn-secondary" type="button" onClick={() => void setId(null)}>{t('选择视频', 'Choose video')}</button>
  </p>;
  if (!row || !bundle) return <p role="status">{t('正在核对原片和本机复盘…', 'Checking the local movie and reconstruction…')}</p>;
  const modeText = (m: Solve['mode']) => m === 'given' ? t('有打乱', 'With scramble') : t('无打乱', 'No scramble');
  return <div className="video-four-set">
    <strong>{tr(bundle.title)}</strong>
    {modes.length > 1 ? <LiquidGlassChips items={modes.map(value => ({value, label: modeText(value)}))}
      value={mode} ariaLabel={t('打乱输入', 'Scramble input')} onChange={value => void setInput(value)} /> :
      <span className="video-recon-muted">{modeText(row.mode)}</span>}
    <LiquidGlassChips items={choices.map(({n}) => ({value: n, label: t(`第 ${n} 把`, `Solve ${n}`)}))}
      value={row.n} ariaLabel={t('选择复盘', 'Select solve')} onChange={value => void setAttempt(value)} />
    <strong>{row.seconds.toFixed(2)} {t('秒', 's')}</strong>
    {row.check && (row.check.pass
      ? <span className="video-four-verified">{t(`${row.check.expected} 转逐步吻合`, `All ${row.check.expected} turns matched`)}</span>
      : <span className="video-four-check">{t('待核对', 'Check moves')}
        {row.check.differences.map(({step,time}, i) => <button className="btn-secondary" type="button" key={i}
          onClick={() => void workspace.requestReview(time)}>{t(`第 ${step} 转`, `Turn ${step}`)}</button>)}
      </span>)}
    {row.reference && <AppLink href={`/recon/${row.reference}`} target="_blank" rel="noopener noreferrer">{t('站内复盘', 'Reference')}</AppLink>}
  </div>;
}
