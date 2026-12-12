'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import dynamic from 'next/dynamic';
import { useQueryState, parseAsStringEnum } from 'nuqs';
import { Camera, HelpCircle, ImagePlus, RotateCcw, SlidersHorizontal } from 'lucide-react';
import Link from '@/components/AppLink';
import HeaderToggles from '@/components/HeaderToggles';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import WcaEventSelector from '@/components/WcaEventSelector';
import { CompactSelect } from '@/components/CompactSelect';
import { VisualCube } from '@/components/VisualCube';
import { tr } from '@/i18n/tr';
import { readPhoto, type PhotoImage as Photo } from '@/lib/cube-photo/image';
import type { PhotoPuzzle } from '@/lib/cube-photo/puzzle-geometry';
import { loadAssistantAttachment } from '@/lib/site-assistant-images';
import { FACE_NAMES, faceGrid, faceQuad, homography, manualCorners, project, validQuad, type CubeCorners, type FaceName } from '@/lib/cube-photo/geometry';
import type { CubePhotoDetection } from '@/lib/cube-photo/detect';
import { PhotoWorkers, type PhotoFit } from '@/lib/cube-photo/workers';
import PhotoResults from './PhotoResults';
import PhotoModelAssist from './PhotoModelAssist';
import PhotoLoading from './PhotoLoading';
import PhotoCamera from './PhotoCamera';
import './cube-photo.css';

const PuzzlePhotoTool = dynamic(() => import('./PuzzlePhotoTool'), { loading: () => <PhotoLoading /> });
interface Result {
  version: number;
  detection?: CubePhotoDetection;
  puzzleSize: 2 | 3 | 4;
  lockedSize?: 2 | 3 | 4;
  attempted?: boolean;
  enhanced?: PhotoFit;
}
const PHOTO_EVENT_IDS = ['333', '222', '444', 'skewb', 'pyram', 'sq1'];
const PHOTO_EVENTS = new Set(PHOTO_EVENT_IDS);
const SIZE_EVENTS = { 2: '222', 3: '333', 4: '444' } as const;
const LABELS = { top: { zh: '顶面', en: 'Top' }, left: { zh: '左侧面', en: 'Left' }, right: { zh: '右侧面', en: 'Right' } };
const POINT_LABELS = [
  { zh: '顶面后角', en: 'Top back corner' }, { zh: '顶面左角', en: 'Top left corner' },
  { zh: '三面交点', en: 'Three-face junction' }, { zh: '顶面右角', en: 'Top right corner' },
  { zh: '推算左下角', en: 'Estimated bottom left' }, { zh: '推算前下角', en: 'Estimated bottom front' },
  { zh: '推算右下角', en: 'Estimated bottom right' },
];
// Fixed media annotations, intentionally independent of the page's theme.
const COLORS: Record<FaceName, string> = { top: '#facc15', left: '#22d3ee', right: '#fb7185' };

export function CubePhotoTool({ topbar }: { topbar?: ReactNode }) {
  const { i18n } = useTranslation();
  const input = useRef<HTMLInputElement>(null), svg = useRef<SVGSVGElement>(null);
  const [workers] = useState(() => new PhotoWorkers());
  const generation = useRef(0);
  const [photo, setPhoto] = useState<Photo | null>(null), [result, setResult] = useState<Result | null>(null);
  const [corners, setCorners] = useState<CubeCorners | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [editing, setEditing] = useState(false), [modified, setModified] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [recognized, setRecognized] = useState(false);
  const [photoEvent, setPhotoEvent] = useQueryState('puzzle', parseAsStringEnum(PHOTO_EVENT_IDS).withDefault('333'));
  const puzzleSize: 2 | 3 | 4 = photoEvent === '444' ? 4 : photoEvent === '222' ? 2 : 3;
  // If the user selects an event before choosing the first image, honor it
  // for that image. Later uploads resume automatic size detection.
  const nextSize = useRef<2 | 3 | 4 | undefined>(puzzleSize === 3 ? undefined : puzzleSize);
  const otherPuzzle: PhotoPuzzle | null = photoEvent === 'skewb' || photoEvent === 'sq1' ? photoEvent : photoEvent === 'pyram' ? 'pyraminx' : null;
  const [pocketStage, setPocketStage] = useState<'eg' | 'last-slot'>('eg');
  const drag = useRef<{ index: number; pointer: number } | null>(null);

  useEffect(() => () => { generation.current++; workers.dispose(); }, [workers]);
  useEffect(() => {
    // A puzzle change can leave a chat attachment in the URL. Other puzzles
    // have their own local-only photo picker and must not open that image.
    if (otherPuzzle) return;
    const params = new URLSearchParams(window.location.search);
    // An explicit 333 link is distinct from the default, automatic mode.
    if (params.get('puzzle') === '333') nextSize.current = 3;
    const id = params.get('attachment');
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return;
    const controller = new AbortController();
    const version = generation.current;
    void loadAssistantAttachment(id, controller.signal).then(image => {
      if (controller.signal.aborted || version !== generation.current) return;
      void upload(undefined, { previewUrl: `data:${image.mediaType};base64,${image.data}` });
    }).catch(() => {
      if (!controller.signal.aborted && version === generation.current) setError(tr({ zh: '无法读取会话图片，请登录原账号或重新选择照片。', en: 'Could not read the chat image. Sign in to its owner account or choose a photo.' }));
    });
    return () => controller.abort();
  }, []);

  function restoreDetection(data: Result, image: Photo) {
    const found = data.enhanced?.pose ?? data.detection?.candidates[0];
    const sx = image.width / image.pixels.width, sy = image.height / image.pixels.height;
    setModified(false); setEditing(false);
    setCorners(found ? found.corners.map(p => ({ x: p.x * sx, y: p.y * sy })) as CubeCorners : null);
  }

  function detect(image: Photo, version: number, lockedSize?: 2 | 3 | 4, attempted = false) {
    const size = lockedSize ?? puzzleSize;
    setRecognized(false);
    workers.cancel(); workers.warmup(); setBusy(true); setResult(null); setCorners(null); setError(''); setModified(false);
    workers.detect({ width: image.pixels.width, height: image.pixels.height, data: image.pixels.data, puzzleSize: size, lockSize: !!lockedSize }, data => {
      if (generation.current !== version) return;
      setBusy(false);
      if ('error' in data) {
        setResult({ version, puzzleSize: size, lockedSize, attempted });
        setError(tr({ zh: '检测未完成，可以重试或手动标定。', en: 'Detection did not finish. Retry or place the grid manually.' }));
        return;
      }
      void setPhotoEvent(SIZE_EVENTS[data.puzzleSize]);
      const next = { ...data, version, lockedSize, attempted };
      setResult(next); restoreDetection(next, image);
    });
  }

  function selectEvent(value: string) {
    if (busy || !PHOTO_EVENTS.has(value)) return;
    const size = value === '444' ? 4 : value === '222' ? 2 : value === '333' ? 3 : undefined;
    if (value === photoEvent) {
      if (!size || result?.lockedSize === size) return;
      if (!photo) { nextSize.current = size; return; }
      // Confirming the inferred size must not discard a manual grid or colors.
      if (result) {
        workers.cancelEnhancement();
        setResult({ ...result, version: ++generation.current, lockedSize: size, attempted: !!result.enhanced });
      }
      return;
    }
    generation.current++; workers.cancel(); setRecognized(false); setCameraOpen(false);
    void setPhotoEvent(value);
    nextSize.current = photo ? undefined : size;
    if (size && photo) detect(photo, generation.current, size);
  }

  function selectStage(stage: 'eg' | 'last-slot') {
    if (busy || stage === pocketStage) return;
    setPocketStage(stage);
    if (!photo) { nextSize.current = 2; return; }
    // Keep the measurements and edits. Recheck them against the new bottom
    // constraint, invalidating even a pending fit on a photo with no grid.
    if (result) {
      workers.cancel();
      setResult({ ...result, version: ++generation.current, lockedSize: 2, attempted: !!result.enhanced });
    }
  }

  async function upload(file?: File, saved?: { previewUrl: string }) {
    if (!file && !saved) return;
    setRecognized(false);
    const version = ++generation.current;
    workers.beginPhoto(); setBusy(true); setError(''); setResult(null); setCorners(null); setPhoto(null); setEditing(false);
    if (file && file.size > 20 * 1024 * 1024) {
      setBusy(false); setError(tr({ zh: '请选择不超过 20 MB 的照片。', en: 'Choose a photo smaller than 20 MB.' })); return;
    }
    try {
      workers.warmup();
      const next = await readPhoto(file, saved);
      if (generation.current !== version) return;
      const selectedSize = nextSize.current;
      nextSize.current = undefined;
      setPhoto(next); detect(next, version, selectedSize);
    } catch {
      if (generation.current !== version) return;
      setBusy(false); setError(tr({ zh: '无法读取照片。支持 JPG、PNG 和 WebP；HEIC 请先转为 JPG。', en: 'Could not read the photo. Use JPG, PNG or WebP; convert HEIC to JPG first.' }));
    }
  }

  function moveCorner(index: number, x: number, y: number) {
    if (!photo) return;
    setCorners(previous => {
      if (!previous) return previous;
      const next = previous.map(p => ({ ...p })) as CubeCorners;
      next[index] = { x: Math.max(0, Math.min(photo.width, x)), y: Math.max(0, Math.min(photo.height, y)) };
      return FACE_NAMES.every(face => validQuad(faceQuad(next, face), 16)) ? next : previous;
    });
    setModified(true);
  }
  function pointerMove(event: PointerEvent<SVGCircleElement>) {
    if (!drag.current || event.pointerId !== drag.current.pointer || !svg.current) return;
    const matrix = svg.current.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    moveCorner(drag.current.index, p.x, p.y);
  }

  const selected = result?.enhanced?.pose ?? result?.detection?.candidates[0];
  function enhancement() {
    // A failed worker cannot fit the cloud observations. Only an actual
    // detection result (including an empty grid) can start the upload.
    if (!photo || !result?.detection || modified || editing || busy) return null;
    if (result.enhanced) return <div className="cube-photo-enhance cube-photo-note">
      <span>{tr({ zh: '已用云端增强', en: 'Enhanced in the cloud' })} · {result.enhanced.elapsedMs} ms</span>
      <button type="button" className="cube-photo-retry" onClick={() => {
        // A user can confirm a different size after the model fixed the
        // original guess. Re-run CV for that size without jumping back here.
        if (result.lockedSize && result.lockedSize !== result.puzzleSize) {
          detect(photo, ++generation.current, result.lockedSize, true);
          return;
        }
        const original = { ...result, enhanced: undefined };
        void setPhotoEvent(SIZE_EVENTS[original.puzzleSize]);
        setResult(original); restoreDetection(original, photo);
      }}>{tr({ zh: '返回普通识别', en: 'Back to standard recognition' })}</button>
    </div>;
    if (result.attempted) return null;
    return <PhotoModelAssist key={result.version} workers={workers} pixels={photo.pixels}
      lockedSize={result.lockedSize} pocketStage={pocketStage}
      onCancel={() => {
        workers.cancelEnhancement();
        if (generation.current === result.version) setResult({ ...result, attempted: true });
      }}
      onFit={enhanced => {
        if (generation.current !== result.version) return;
        const next = { ...result, attempted: true, enhanced };
        void setPhotoEvent(SIZE_EVENTS[enhanced.pose.puzzleSize]);
        setResult(next); restoreDetection(next, photo);
      }} />;
  }
  const hasPhotoWorkspace = busy || photo !== null;
  const failure = error || (photo && result && !selected
    ? tr({ zh: '未找到有足够线索的三面网格。可以换一张照片或手动标定。', en: 'No three-face grid with enough evidence was found. Try another photo or place it manually.' }) : null);
  const unit = photo ? Math.max(photo.width, photo.height) / 900 : 1;
  return <main className="cube-photo-page" onPaste={event => { if (otherPuzzle) return; const file = event.clipboardData.files[0]; if (file) { event.preventDefault(); void upload(file); } }}>
    {topbar}
    <header className="cube-photo-header">
      <div><Link href="/alg" prefetch={false}>{tr({ zh: '公式库', en: 'Algorithms' })}</Link><h1>{tr({ zh: '拍照查公式', en: 'Photo algorithm lookup' })}
        {!otherPuzzle && <InfoTooltip icon={HelpCircle} iconSize={19} ariaLabel={tr({ zh: '拍摄说明', en: 'Photo requirements' })}
          content={<>{puzzleSize === 4 ? tr({ zh: '中心已完成、棱已配对、下三层已复原。普通识别需拍清顶面和两个侧面的顶行。增强识别请拍全三个面。针对 PPLL，默认有 P 特。', en: 'Centers must be solved, edges paired and the lower three layers solved. Show the full top and the top row of two side faces. For enhanced recognition, show all three faces in full. For PPLL, PLL parity is assumed.' }) : puzzleSize === 2 ? tr({ zh: '二阶拍到完整顶面和两个完整侧面。底面同色选 CLL / EG。底面三格同色选 TEG / LS。存在多个可能状态时请换个角度拍摄。', en: 'For 2×2, show the full top and both full side faces. Choose CLL / EG for a monochrome bottom, or TEG / LS for three bottom stickers of one color. Take another angle if the state is ambiguous.' }) : tr({ zh: '标准配色、前两层已复原。拍到完整顶面和两个侧面的顶层，普通识别时可遮挡前两层。增强识别请拍全三个面。', en: 'Use a standard color scheme with F2L solved. Show the full top face and the top row of both side faces for standard recognition. For enhanced recognition, show all three faces in full.' })}{' '}
            {tr({ zh: '本地识别失败时，自动使用云端增强。', en: 'If on-device recognition fails, cloud enhancement runs automatically.' })}</>} />}
      </h1></div>
      {!topbar && <HeaderToggles />}
    </header>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={event => { void upload(event.target.files?.[0]); event.target.value = ''; }} />
    <div className="cube-photo-toolbar">
        <div inert={busy} aria-disabled={busy}>
        <WcaEventSelector availableEvents={PHOTO_EVENTS} selectedEvent={photoEvent}
          showTriggerLabel
          isZh={i18n.language.startsWith('zh')}
          onSelect={selectEvent} />
        </div>
        {!otherPuzzle && puzzleSize === 2 && <CompactSelect<'eg' | 'last-slot'> showArrow value={pocketStage} disabled={busy}
          ariaLabel={tr({ zh: '二阶识别阶段', en: '2×2 recognition stage' })}
          label={tr(pocketStage === 'eg' ? { zh: '底面同色', en: 'Monochrome bottom' } : { zh: '缺一角 · TEG / LS', en: 'Last corner · TEG / LS' })}
          items={[
            { value: 'eg', label: tr({ zh: '底面同色 · CLL / EG', en: 'Monochrome bottom · CLL / EG' }) },
            { value: 'last-slot', label: tr({ zh: '底面三格同色 · TEG / LS', en: 'Three bottom stickers of one color · TEG / LS' }) },
          ]} onChange={selectStage} />}
        {!otherPuzzle && hasPhotoWorkspace && <>
        <button type="button" className="cube-photo-action" disabled={busy || !photo} onClick={() => setCameraOpen(true)}><Camera size={17} />{tr(recognized ? { zh: '下一张', en: 'Next photo' } : { zh: '重新拍摄', en: 'Retake photo' })}</button>
        <button className="cube-photo-action" disabled={busy || !photo} aria-pressed={editing} onClick={() => {
          if (!photo) return;
          if (!corners) { setCorners(manualCorners(photo.width, photo.height)); setModified(true); }
          setEditing(!editing);
        }}><SlidersHorizontal size={17} />{corners || busy ? tr({ zh: '调整角点', en: 'Adjust corners' }) : tr({ zh: '手动标定', en: 'Place grid manually' })}</button>
        {modified && selected && result && photo && <button className="cube-photo-action" onClick={() => restoreDetection(result, photo)}><RotateCcw size={17} />{tr({ zh: '恢复自动结果', en: 'Restore automatic result' })}</button>}
    </>}
    </div>
    {otherPuzzle ? <PuzzlePhotoTool key={otherPuzzle} puzzle={otherPuzzle} /> : <>
    <p className="cube-photo-note">{tr({
      zh: '本地识别失败时，自动上传缩略图（最长边不超过 640 像素）辅助识别。服务器不保存图片。',
      en: 'If on-device recognition fails, a thumbnail up to 640 px on its longest side is uploaded automatically for detection. The server does not save the image.',
    })}</p>
    {puzzleSize === 4 && <p className="cube-photo-note">{tr({ zh: '针对 PPLL，默认有 P 特。', en: 'For PPLL, PLL parity is assumed.' })}</p>}
    {!hasPhotoWorkspace && error && <p className="cube-photo-error" role="alert">{error}</p>}
    <div className={`cube-photo-workspace${hasPhotoWorkspace ? ' has-photo' : ''}`}>
    {/* Photo and overlay share the same coordinate system at every display size. */}
    <div className={`cube-photo-stage${hasPhotoWorkspace ? '' : ' is-empty'}`} onDragOver={event => { if (event.dataTransfer.types.includes('Files')) event.preventDefault(); }} onDrop={event => { event.preventDefault(); void upload(event.dataTransfer.files[0]); }}>
      {photo ? <svg ref={svg} xmlns="http://www.w3.org/2000/svg" width={photo.width} height={photo.height} viewBox={`0 0 ${photo.width} ${photo.height}`} role="group" aria-label={tr({ zh: '照片与三面网格叠加', en: 'Photo with three-face grid overlay' })}>
        <image key={photo.src} className="cube-photo-image" href={photo.src} width={photo.width} height={photo.height} />
        {corners && FACE_NAMES.map(face => {
          const quad = faceQuad(corners, face), h = homography(quad), label = h ? project(h, 0.5, face === 'top' || puzzleSize === 2 ? 0.5 : 1 / (2 * puzzleSize)) : null;
          return <g key={face}>
            {faceGrid(quad, face, puzzleSize).filter(line => !line.inferred).map((line, i) => <g key={i}>
              <line x1={line.a.x} y1={line.a.y} x2={line.b.x} y2={line.b.y} stroke="#111827" strokeOpacity={0.8} strokeWidth={(line.boundary ? 4 : 3) * unit} />
              <line x1={line.a.x} y1={line.a.y} x2={line.b.x} y2={line.b.y} stroke={COLORS[face]} strokeWidth={(line.boundary ? 2.2 : 1.3) * unit} />
            </g>)}
            {label && <text x={label.x} y={label.y} textAnchor="middle" dominantBaseline="middle" fill={COLORS[face]} stroke="#111827" strokeWidth={3 * unit} paintOrder="stroke" fontFamily="sans-serif" fontSize={16 * unit} fontWeight="700">{tr(LABELS[face])}</text>}
          </g>;
        })}
        {corners && editing && corners.map((p, index) => <g key={index} data-handle="true">
          <circle cx={p.x} cy={p.y} r={6 * unit} fill="#ffffff" stroke="#111827" strokeWidth={2 * unit} pointerEvents="none" />
          <circle className="cube-photo-handle" cx={p.x} cy={p.y} r={18 * unit} fill="transparent" role="button" tabIndex={0} aria-label={tr(POINT_LABELS[index])}
            onPointerDown={event => { event.preventDefault(); drag.current = { index, pointer: event.pointerId }; event.currentTarget.setPointerCapture(event.pointerId); }}
            onPointerMove={pointerMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}
            onKeyDown={event => {
              const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
              const delta = arrows[event.key]; if (!delta) return;
              event.preventDefault(); const step = unit * (event.shiftKey ? 10 : 2); moveCorner(index, p.x + delta[0] * step, p.y + delta[1] * step);
            }} />
        </g>)}
      </svg> : busy ? <div className="cube-photo-image-placeholder" aria-hidden="true"><ImagePlus size={32} /></div> : <button
        type="button" className="cube-photo-empty" onClick={() => setCameraOpen(true)}
        aria-label={tr({ zh: '拍照或选择照片', en: 'Take or choose a photo' })}>
        <span className="cube-photo-guide">
          <VisualCube puzzleSize={puzzleSize} local view={puzzleSize === 2 ? "iso" : "pll-iso"} algorithm="R U R' U R U2 R'" size={180}
            alt={tr(puzzleSize === 2 ? { zh: '拍摄角度示意：完整顶面和两个完整侧面可见', en: 'Camera angle: show the full top and both full side faces' } : { zh: '拍摄角度示意：完整顶面和两个侧面的顶层可见', en: 'Camera angle: show the full top face and the top row of both side faces' })} />
        </span>
        <span>{tr({ zh: '拍照、选择、拖入或粘贴含有魔方 3 个面的照片', en: 'Take, choose, drop or paste a photo showing 3 faces of the cube' })}</span>
      </button>}
      {photo && !busy && !editing && <button type="button" className="cube-photo-action cube-photo-replace"
        onClick={() => setCameraOpen(true)}>{tr({ zh: '更换照片', en: 'Replace photo' })}</button>}
    </div>
    {photo && corners ? <PhotoResults key={puzzleSize} puzzleSize={puzzleSize} pocketStage={pocketStage} workers={workers} pixels={photo.pixels} corners={corners} width={photo.width} height={photo.height} onRecognized={setRecognized}
      model={modified ? undefined : result?.enhanced?.pose} enhancement={enhancement} />
      : hasPhotoWorkspace && <section className="cube-photo-results" aria-label={tr({ zh: '状态与公式', en: 'State and algorithms' })} aria-busy={busy}>
        {busy ? <PhotoLoading /> : enhancement() ?? (failure && <p className="cube-photo-error" role="alert">{failure}</p>)}
      </section>}
    </div>
    </>}
    {!otherPuzzle && cameraOpen && <PhotoCamera onClose={() => setCameraOpen(false)}
      onChoosePhoto={() => { setCameraOpen(false); input.current?.click(); }}
      onCapture={file => { setCameraOpen(false); void upload(file); }} />}
  </main>;
}

export default function CubePhotoPage() {
  return <CubePhotoTool />;
}
