import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { browserClipboardTransport, useClipboardFeedback } from '../browser-clipboard';
import { renderUnfoldedSvg } from '@cuberoot/shared/cube-unfolded-svg';
import type { VideoReviewSnapshot } from '@cuberoot/shared/timer/video-share';
import { ReviewCubeOrbit } from './ReviewCubeOrbit';
import { capturedCubeSampler } from './captured-cube-replay';
import { identity } from './cube-replay-motion';
import type { VideoCubeEngine } from './timed-cubing-cube';
import CuberReconPlayer from '../CuberReconPlayer';
import type { ReconPlayerHandle } from '../recon/ReconPlayerBase';
import { ReconNotationToolbar, ReconSourceText, type NotationView } from '../recon/ReconNotationToolbar';
import { SolutionView } from '../recon/SolutionView';
import { exportReconImages } from '../recon/export-image';
import type { ReviewResult } from './TimerReview';
import { orientedFaceColors } from '@cuberoot/shared/timer';
import { checkReconCompletion } from '@cuberoot/shared/recon-completion';
import { formatCaptionHeader } from '../recon/caption-time';
import { stm } from '@cuberoot/shared/alg-notation';
import { useReconLineDiagrams } from '../recon/line-diagrams';
import { VisualCube, type VisualCubeProps } from '../recon/VisualCube';
import { ReviewCrossControl, ReviewEditorLink, ReviewOpeningControl, type CrossMode } from './ReviewNotationControls';
import { editTimeline, formatObservedSolve, singleLayerCross, videoNotationTimeline } from './solve-notation';
import '../StageSolver.css';

const StageSolver = lazy(() => import('../StageSolver'));

export function ReviewResultView({ onEdited, shareAction, actions, copyText, onExportImage, result, inferredScramble, language, origin, timeMs, onSeek, movieTime, playing, readTime, engine, onEngineChange }: {
  onEdited?(review: ReviewResult): void;
  shareAction?(snapshot: () => Omit<VideoReviewSnapshot, 'start' | 'end'>, identity: string): ReactNode;
  actions?: ReactNode;
  copyText?: (text: string) => Promise<void>;
  onExportImage?: (images: { color: string; fileName: string; blob: Blob }[]) => Promise<void>;
  engine: VideoCubeEngine; onEngineChange(engine: VideoCubeEngine): void;
  movieTime:number; playing:boolean; readTime():number;
  result: ReviewResult; inferredScramble?: string; language: 'zh' | 'en'; origin: string; timeMs: number; onSeek(ms: number): void;
}) {
  const tr = (labels: { zh: string; en: string }) => labels[language];
  const copyValue = useCallback(async (value: string) => {
    if (copyText) {
      try { await copyText(value); return; }
      catch { /* Fall back to browser clipboard API or legacy execCommand. */ }
    }
    await browserClipboardTransport(value);
  }, [copyText]);
  const [view, setView] = useState<NotationView>('recon');
  const image = useRef<HTMLDivElement>(null);
  const cube = useRef<ReconPlayerHandle | null>(null);
  const inspection = useMemo(() => new Map(result.inspectionColors), [result]);
  const waste = useMemo(() => new Map(result.wasteBrackets), [result]);
  const raw = useMemo(() => result.rawMoves?.map(move => move.m).join(' '), [result]);
  const data = result.notation;
  type Analysis = NonNullable<Awaited<ReturnType<typeof formatObservedSolve>>>;
  const [selected, setSelected] = useState<{ analysis: Analysis; grip: string }>();
  const [mode, setMode] = useState<CrossMode>();
  const [edit, setEdit] = useState<string>();
  const [manual, setManual] = useState<string>();
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);
  const revision = useRef(0);
  useEffect(() => () => { revision.current++; }, []);
  const analysis = selected?.analysis ?? data?.analysis;
  const replay = result.cubeReplay;
  const sample = useMemo(() => replay?.rows.length ? capturedCubeSampler(replay) : undefined, [replay]);
  const openingView = replay?.views[selected?.grip ?? analysis?.cameraOpeningRotation ?? ''] ?? identity;
  const [orientation, setOrientation] = useState(openingView);
  useEffect(() => setOrientation(openingView), [openingView]);
  const cross = analysis?.crossNotation;
  const original = cross?.variants[0] ?? analysis?.result;
  const single = useMemo(() => original && singleLayerCross(original), [original]);
  const rewrite = cross?.variants[cross.preferred || 1];
  const crossMode = mode ?? (cross?.preferred ? 'rewrite' : 'original');
  const variant = (crossMode === 'single' ? single?.result : crossMode === 'rewrite' ? rewrite : original) ?? original;
  const text = manual ?? variant?.text ?? result.text;
  const recorded = useMemo(() => variant ? videoNotationTimeline(variant, result.openingMs) : result.timeline, [variant, result]);
  const timeline = useMemo(() => manual && variant ? editTimeline(variant.text, manual, recorded) : recorded, [manual, variant, recorded]);
  const scramble = inferredScramble ?? variant?.scramble ?? result.scramble;
  const { copy: copyScramble, feedback: scrambleFeedback } = useClipboardFeedback(scramble, copyValue);
  const diagram = useMemo(() => 'data:image/svg+xml,' + encodeURIComponent(renderUnfoldedSvg(3, scramble)), [scramble]);
  const diagramHost = useMemo(() => ({
    VisualCube: (props: VisualCubeProps) => <VisualCube {...props} local language={language} apiUrl={path => new URL(path, origin).href} />,
    tr: (labels: {zh: string; en: string}) => labels[language],
  }), [language, origin]);
  const decorations = useReconLineDiagrams(scramble, text, !!scramble, diagramHost);
  const next = result.rawMoves?.findIndex(move => move.ts > timeMs) ?? 0;
  const count = next < 0 ? result.rawMoves?.length ?? 0 : next;
  useEffect(() => { cube.current?.jumpToMoveCount(count); }, [count, result]);
  const source = [result.rawScramble ?? result.scramble, raw ?? result.text].join('\n');
  const header = variant ? formatCaptionHeader(stm(text), variant.seconds) : result.captionHeader;
  // Publish only committed edits. Playback, drafts and rerenders must not rewrite a solve.
  const notify = useRef(onEdited);
  notify.current = onEdited;
  useEffect(() => {
    if (selected === undefined && mode === undefined && manual === undefined) return;
    const notation = data && analysis && variant ? { ...data, analysis: { ...analysis, result: variant,
      cameraOpeningRotation: selected?.grip ?? analysis.cameraOpeningRotation } } : data;
    notify.current?.({ ...result, notation, text, scramble, timeline, captionHeader: header });
  }, [selected, mode, manual, data, analysis, variant, result, text, scramble, timeline, header]);
  const formatted = [header, scramble, text].filter(Boolean).join('\n');
  const editor = useMemo(() => {
    if (!result.editorQuery) return;
    const url = new URL('/' + language + '/recon/submit?' + result.editorQuery, origin);
    const encode = (text: string) => text.replaceAll("'", '-').replaceAll(' ', '_');
    url.searchParams.set('alg', encode(text));
    url.searchParams.set(url.searchParams.has('generic') ? 'generic' : 'scramble', encode(scramble));
    return url.href;
  }, [result.editorQuery, text, scramble, language, origin]);
  const choice = data?.options.find(item => item.grip.rotation === (selected?.grip ?? analysis?.cameraOpeningRotation));
  async function changeGrip(rotation: string) {
    if (!data) return;
    const id = ++revision.current;
    setWorking(true); setError('');
    try {
      const updated = await formatObservedSolve(data.options.map(item => item.grip), data.observation, rotation, language, data.inferred);
      if (!updated?.solved) throw Error();
      if (id === revision.current) { setSelected({analysis: updated, grip: rotation}); setMode(undefined); setManual(undefined); }
    } catch { if (id === revision.current) setError(tr({zh:'无法校验这个朝向的复盘。', en:'Could not verify this opening orientation.'})); }
    finally { if (id === revision.current) setWorking(false); }
  }
  async function saveEdit() {
    if (!edit?.trim()) return;
    const id = ++revision.current;
    setWorking(true); setError('');
    try {
      const value = edit.trim();
      const checked = await checkReconCompletion({ event: '3x3', scramble, solution: value });
      if (checked.status !== 'solved') throw Error();
      if (id === revision.current) { setManual(value); setEdit(undefined); }
    } catch { if (id === revision.current) setError(tr({zh:'这份解法无法还原当前打乱，请检查动作。', en:'Check the moves. This solution does not solve the scramble.'})); }
    finally { if (id === revision.current) setWorking(false); }
  }
  return <>
    {sample ? <ReviewCubeOrbit engine={engine} onEngineChange={onEngineChange} sourceTimestamp={movieTime} clockFps={1000}
      sample={sample} pose={sample(movieTime * 1000)} reviewPlayback={{playing, readTime}}
      orientation={orientation} setOrientation={setOrientation} openingView={openingView} t={(zh,en) => language === 'zh' ? zh : en} />
      : raw && <div className="video-recon-orbit installed-review-cube">
      <CuberReconPlayer order={3} scramble={result.rawScramble ?? result.scramble} alg={raw} playerRef={cube} backView={false} hideControls />
    </div>}
    <section className="video-recon-result-notation" aria-label={tr({zh: '复盘结果', en: 'Reconstruction'})}>
      <div className="installed-review-tools">
      {actions && <div className="video-recon-actions">{actions}</div>}
      <ReconNotationToolbar view={view} onChange={setView} tr={tr} canSolve={!!result.scramble} sourceText={source}
        formattedText={formatted} copyKey={view === 'source' ? source : formatted} copyText={copyText} onEdit={edit === undefined ? () => { setView('recon'); setEdit(text); setError(''); } : undefined}
        downloadImage={async (style, font) => {
          if (!image.current) return;
          const images = await exportReconImages(image.current, style === 'both' ? ['black', 'white'] : [style], font);
          const suffix = font === 'original' ? '' : '-roboto-condensed';
          const items = images.map(({ color, blob }) => ({ color, blob, fileName: `video-recon-${color}${suffix}.png` }));
          if (onExportImage) {
            await onExportImage(items);
            return;
          }
          const files = typeof File === 'function'
            ? items.map(({ fileName, blob }) => new File([blob], fileName, { type: blob.type || 'image/png' }))
            : [];
          const preferShare = typeof window !== 'undefined' && window.location?.protocol === 'capacitor:';
          if (files.length && typeof navigator !== 'undefined' && typeof navigator.canShare === 'function'
            && typeof navigator.share === 'function' && (preferShare || !('download' in HTMLAnchorElement.prototype))
            && navigator.canShare({ files })) {
            try {
              await navigator.share({ files });
              return;
            } catch (shareError) {
              if (shareError instanceof DOMException && shareError.name === 'AbortError') return;
            }
          }
          for (const { fileName, blob } of items) {
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = fileName;
            anchor.rel = 'noopener';
            anchor.style.display = 'none';
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            setTimeout(() => URL.revokeObjectURL(url), 10_000);
          }
        }}>
        {shareAction?.(() => ({
          text, scramble, captionHeader: header ?? '', timeline, openingMs: result.openingMs,
          rawMoves: result.rawMoves ?? [], rawScramble: result.rawScramble ?? result.scramble,
          cubeReplay: replay && { ...replay, views: { '': openingView } },
        }), JSON.stringify([text, scramble, selected?.grip, crossMode]))}
      </ReconNotationToolbar></div>
      {view === 'source' && <ReconSourceText text={source} label={tr({zh: '复盘原文', en: 'Reconstruction source'})} />}
      {view === 'solver' && <Suspense><StageSolver scramble={scramble} lang={language} compact allowProgressiveReveal inlineSolutions /></Suspense>}
      {view === 'recon' && edit !== undefined && <div className="recon-caption-editor">
        <textarea autoFocus aria-label={tr({zh:'编辑复盘', en:'Edit reconstruction'})} value={edit} rows={Math.max(4, edit.split('\n').length)}
          disabled={working} onChange={event => setEdit(event.currentTarget.value)} />
        <div className="video-recon-actions">
          <button className="btn-primary" disabled={working || !edit.trim()} onClick={() => void saveEdit()}>{tr({zh:'保存',en:'Save'})}</button>
          <button className="btn-secondary" disabled={working} onClick={() => {setEdit(undefined); setError('');}}>{tr({zh:'取消',en:'Cancel'})}</button>
        </div>
      </div>}
      {error && <p role="alert">{error}</p>}
      <div className="detail-scramble-solution" ref={image} hidden={view !== 'recon' || edit !== undefined}>
        {header && <div className="detail-caption-header">{header}</div>}
        <div className="detail-scramble-line"><span className="recon-case-line">
          <span className="recon-case-diagram"><img src={diagram} width={28} height={21} alt="" /></span>
          <button type="button" className="recon-case-line-text recon-scramble-copy"
            aria-label={scrambleFeedback?.copied ? tr({ zh: '已复制打乱', en: 'Scramble copied' }) : tr({ zh: '复制打乱', en: 'Copy scramble' })}
            title={scrambleFeedback?.copied ? tr({ zh: '已复制', en: 'Copied' }) : tr({ zh: '复制打乱', en: 'Copy scramble' })}
            onClick={() => { void copyScramble(scramble); }}>{scramble}</button>
        </span></div>
        <SolutionView text={text} scramble={scramble} event="3x3" inspectionColors={inspection} wasteBrackets={text === result.text ? waste : undefined}
          decorations={decorations} openingOrientation={manual === undefined && data?.observation.opening && choice ? colors =>
            <ReviewOpeningControl language={language} value={choice.value} colors={selected ? undefined : colors}
              onChange={value => { const next = data.options.find(item => item.value === value); if (next) void changeGrip(next.grip.rotation); }}
              onRotate={() => { const { U, F } = orientedFaceColors(choice.grip.rotation + ' y');
                const next = data.options.find(item => item.grip.top === U && item.grip.front === F); if (next) void changeGrip(next.grip.rotation); }} /> : undefined}
          crossLineIdx={!manual && (single || rewrite) ? (cross?.lineIndex ?? 0) + Number(!!variant?.inspection) : -1}
          crossControl={<ReviewCrossControl language={language} value={crossMode} rewrite={!!rewrite} single={!!single} onChange={setMode} />}
          tr={tr} renderLink={(href, children) => <a className="recon-comment-link" href={new URL(href, origin).href} target="_blank" rel="noreferrer">{children}</a>}
          playback={{ offset: timeline.filter(row => row.timestampMs <= timeMs).at(-1)?.offset ?? null,
            onSeek: offset => onSeek(timeline.filter(row => row.offset <= offset).at(-1)?.timestampMs ?? result.openingMs) }} />
      </div>
      {editor && <div className="video-recon-actions"><ReviewEditorLink language={language} href={editor} /></div>}
    </section>
  </>;
}
