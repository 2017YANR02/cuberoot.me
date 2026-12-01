import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { renderUnfoldedSvg } from '@cuberoot/shared/cube-unfolded-svg';
import { ReviewCubeOrbit } from '@cuberoot/timer-ui/video/cube-orbit';
import { capturedCubeSampler } from '@cuberoot/timer-ui/video/captured-cube-replay';
import { identity } from '@cuberoot/timer-ui/video/cube-replay-motion';
import type { VideoCubeEngine } from '@cuberoot/timer-ui/video/timed-cubing-cube';
import CuberReconPlayer from '@cuberoot/timer-ui/CuberReconPlayer';
import type { ReconPlayerHandle } from '@cuberoot/timer-ui/recon/ReconPlayerBase';
import { ReconNotationToolbar, ReconSourceText, type NotationView } from '@cuberoot/timer-ui/recon/notation-toolbar';
import { SolutionView } from '@cuberoot/timer-ui/recon/SolutionView';
import { exportReconImages } from '@cuberoot/timer-ui/recon/export-image';
import type { ReviewResult } from '@cuberoot/timer-ui/video/review';
import { orientedFaceColors } from '@cuberoot/shared/timer';
import { checkReconCompletion } from '@cuberoot/shared/recon-completion';
import { formatCaptionHeader } from '@cuberoot/timer-ui/recon/caption-time';
import { stm } from '@cuberoot/shared/alg-notation';
import { useReconLineDiagrams } from '@cuberoot/timer-ui/recon/line-diagrams';
import { VisualCube, type VisualCubeProps } from '@cuberoot/timer-ui/recon/visual-cube';
import { ReviewCrossControl, ReviewEditorLink, ReviewOpeningControl, type CrossMode } from '@cuberoot/timer-ui/video/notation-controls';
import { compactVideoScramble, editTimeline, formatObservedSolve, singleLayerCross, videoNotationTimeline } from '@cuberoot/timer-ui/video/solve-notation';
import '@cuberoot/timer-ui/StageSolver.css';

const StageSolver = lazy(() => import('@cuberoot/timer-ui/StageSolver'));

export function InstalledReviewResult({ actions, result, language, origin, timeMs, onSeek, movieTime, playing, readTime, engine, onEngineChange }: {
  actions: ReactNode; engine: VideoCubeEngine; onEngineChange(engine: VideoCubeEngine): void;
  movieTime:number; playing:boolean; readTime():number;
  result: ReviewResult; language: 'zh' | 'en'; origin: string; timeMs: number; onSeek(ms: number): void;
}) {
  const tr = (labels: { zh: string; en: string }) => labels[language];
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
  const [compact, setCompact] = useState<{ original: string; text: string }>();
  const opening = variant?.scramble ?? result.scramble;
  useEffect(() => {
    if (!data?.inferred) return;
    let active = true;
    void compactVideoScramble(opening).then(text => { if (active) setCompact({original: opening, text}); }).catch(() => {});
    return () => { active = false; };
  }, [opening, data?.inferred]);
  const scramble = compact?.original === opening ? compact.text : opening;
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
      <div className="video-recon-actions">{actions}</div>
      <ReconNotationToolbar view={view} onChange={setView} tr={tr} canSolve={!!result.scramble} sourceText={source}
        formattedText={formatted} copyKey={view === 'source' ? source : formatted} onEdit={edit === undefined ? () => { setView('recon'); setEdit(text); setError(''); } : undefined}
        downloadImage={async (style, font) => {
          if (!image.current) return;
          const images = await exportReconImages(image.current, style === 'both' ? ['black', 'white'] : [style], font);
          for (const { color, blob } of images) {
            const anchor = document.createElement('a');
            anchor.href = URL.createObjectURL(blob);
            anchor.download = 'video-recon-' + color + '.png';
            anchor.click();
            setTimeout(() => URL.revokeObjectURL(anchor.href), 0);
          }
        }} /></div>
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
          <button type="button" className="recon-case-line-text recon-scramble-copy" onClick={() => void navigator.clipboard?.writeText(scramble)}>{scramble}</button>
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
