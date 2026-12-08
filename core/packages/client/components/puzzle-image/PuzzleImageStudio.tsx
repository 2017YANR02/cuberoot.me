'use client';
import { Tooltip } from '@/components/Tooltip';
import { writeClipboardText } from '@/lib/clipboard';
import { useCopy } from '@/hooks/useCopy';
import MoreToggle from '@/components/MoreToggle';
import '@cuberoot/timer-ui/compact-select.css';

/**
 * PuzzleImageStudio — the puzzle-image control surface: preview + export row +
 * the controls that belong to the IMAGE rather than to the simulator.
 *
 * FULLY CONTROLLED. It holds no URL state (project rule: `useQueryState` only in
 * page-level hosts — see useImageSpec.ts) and no spec state; the host passes
 * `spec` and receives patches.
 *
 * 唯一宿主 = /sim 的图像面板(standalone /visualcube 页已退役)。凡是 sim 自己已经有
 * 一个入口的概念(拼图 / 阶数 / 公式 / 六面配色 / 视角旋转 / 壳体与贴纸不透明度 /
 * 投影距离 / 阶段遮罩)都不在这里重复出控件 —— SimPage 经 codec 把它们注进 spec。
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import { Code2, Copy, Check, Download, ChevronDown, MousePointerClick, RotateCcw, Plus, Trash2 } from '@app-foundation/icons/lucide';
import SimCaptureGroup, { type SimBridge } from '@/components/puzzle-image/SimCaptureGroup';
import BoolToggle from '@/components/BoolToggle';
import PuzzleImage from '@/components/puzzle-image/PuzzleImage';
import { publicApiUrl } from '@/lib/api-base';
import { appendArrow, buildArrowEntry, removeArrowByPoints } from '@/lib/puzzle-image/arrows';
import { sizeEngineSvg } from '@/lib/puzzle-image/engine-svg';
import {
  clipboardImageSupported, copyPngToClipboard, saveBlob, svgBlob, svgToPngBlob,
  svgToRasterBlob,
} from '@/lib/puzzle-image/image-export';
import type { DrawExport } from '@/components/puzzle-draw/types';
import { pzlShort } from '@/lib/puzzle-image/codec';
import { formatMask, parseMask, type StickerId } from '@/lib/puzzle-image/mask-core';
import { maskSupported, pieceOf } from '@/lib/puzzle-image/puzzle-mask';
import { DEFAULTS, snapRotationOnVariantBoundary } from '@/lib/puzzle-image/defaults';
import { renderPaintedNetSvg } from '@/lib/puzzle-image/painted-net';
import { domRenderKindOf, renderSpecSvg } from '@/lib/puzzle-image/render';
import { FACE_LIST, type FaceKey, type ImageSpec, type PuzzleType, type PuzzleVariant, type SpecialView, type PlanSideRule, type PlanUpRule } from '@/lib/puzzle-image/types';
import { useT } from '@/hooks/useT';
import { usePanelClamp } from '@/hooks/usePanelClamp';
import { usePopoverDismiss } from '@/hooks/usePopoverDismiss';
import { tr } from '@/i18n/tr';
import './puzzle-image.css';

/** Which variants a non-cube puzzle offers. Skewb alone has a separate cubing.js
 *  Net on top of the WCA-coloured one; the others' Net was renamed to WCA. */
function variantsFor(t: PuzzleType): PuzzleVariant[] {
  if (t === 'skewb') return ['iso', 'top', 'net', 'wca'];
  if (t === 'megaminx') return ['iso', 'top', 'wca'];
  return ['iso', 'wca'];
}

/** The projected views — the ones with a shell, a viewport and per-sticker paint. */
function isProjected(s: ImageSpec): boolean {
  return s.puzzleType === 'cube'
    ? s.cubeView !== 'net' && s.cubeView !== 'wca'
    : s.puzzleVariant !== 'net' && s.puzzleVariant !== 'wca';
}

// ── small primitives ────────────────────────────────────────────────────────

function ColorRow({
  label, value, onChange, onReset, allowEmpty,
}: {
  label: string; value: string; onChange: (v: string) => void;
  onReset?: () => void; allowEmpty?: boolean;
}) {
  return (
    <div className="vc-row">
      <label className="vc-label">{label}</label>
      <div className="vc-row-controls">
        <input
          type="color" className="vc-color" value={value || '#ffffff'}
          onChange={(e) => onChange(e.target.value)}
        />
        <input
          autoComplete="off"
          type="text" className="vc-color-text" value={value}
          placeholder={allowEmpty ? '(none)' : ''}
          onChange={(e) => onChange(e.target.value)}
        />
        {onReset && (
          <Tooltip content="Reset">{tip => <button {...tip} type="button" className="vc-btn-icon" onClick={onReset} aria-label="Reset">
            <RotateCcw size={14} />
          </button>}</Tooltip>
        )}
      </div>
    </div>
  );
}

function CopyButton({
  getValue, label, disabled = false,
}: { getValue: () => string; label: string; disabled?: boolean }) {
  const { copied, copy } = useCopy();
  return (
    <button
      type="button"
      className="vc-btn"
      disabled={disabled}
      onClick={() => copy(getValue())}
    >
      {copied ? <CopySuccessIcon size={14} /> : <Copy size={14} />} {label}
    </button>
  );
}

/** Local format actions share the existing export functions and clipboard gesture. */
export function ImageExportMenu({ kind, formats, disabled }: {
  kind: 'copy' | 'download';
  formats: { label: string; run: () => void | Promise<void> }[];
  disabled: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [downloadState, setDownloadState] = useState<'idle' | 'done' | 'fail'>('idle');
  const { copyWith, copied, feedback, reset: resetCopy } = useCopy({ failureDurationMs: 1600 });
  const [pngSupported, setPngSupported] = useState(true);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  usePanelClamp(open, panelRef);
  usePopoverDismiss(open, () => setOpen(false), panelRef, triggerRef);
  useEffect(() => { setPngSupported(clipboardImageSupported()); }, []);
  useEffect(() => {
    if (downloadState === 'idle') return;
    const timer = setTimeout(() => setDownloadState('idle'), 1600);
    return () => clearTimeout(timer);
  }, [downloadState]);

  const label = kind === 'copy' ? t('复制', 'Copy') : t('下载', 'Download');
  const run = async (action: () => void | Promise<void>) => {
    setOpen(false);
    setBusy(true);
    setDownloadState('idle');
    triggerRef.current?.focus();
    try {
      // Start synchronously in the menu click: Safari requires ClipboardItem
      // construction during the gesture, before awaiting PNG rasterization.
      if (kind === 'copy') {
        resetCopy();
        await copyWith(async () => { await action(); });
      }
      else { await action(); setDownloadState('done'); }
    } catch {
      setDownloadState('fail');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="vc-export-menu">
      <button
        ref={triggerRef}
        type="button"
        className="vc-btn"
        disabled={disabled || busy}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(value => !value)}
      >
        {kind === 'copy'
          ? (copied ? <CopySuccessIcon /> : <Copy size={14} />)
          : (downloadState === 'done' ? <Check size={14} /> : <Download size={14} />)}
        {(kind === 'copy' ? feedback?.copied === false : downloadState === 'fail') ? t('操作失败', 'Failed') : label}
        <ChevronDown size={12} />
      </button>
      {open && (
        <div ref={panelRef} className="vc-export-formats" data-site-surface="popover" role="dialog" aria-label={label}>
          {formats.map(format => {
            const unsupported = kind === 'copy' && format.label === 'PNG' && !pngSupported;
            return (
              <Tooltip key={format.label} content={unsupported ? t('此浏览器不支持复制图片,请用下载', 'This browser cannot copy images — use download instead') : ''}>{tip => <button {...tip}
                type="button"
                className="vc-btn"
                disabled={disabled || unsupported}
                onClick={() => void run(format.run)}
              >
                {format.label}
              </button>}</Tooltip>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── studio ──────────────────────────────────────────────────────────────────

/**
 * SimBridge — the live canvas behind the panel (screenshot / recording source).
 * Optional: a host without a canvas simply gets no capture subgroup. The image's
 * puzzle / alg / colours are NOT pulled through here — the sim injects them into
 * the spec via the codec (see SimPage), so the panel always mirrors the sim
 * automatically. Type lives with the capture UI in SimCaptureGroup (re-exported
 * here for existing importers).
 */
export type { SimBridge };

export interface PuzzleImageStudioProps {
  spec: ImageSpec;
  onSpecChange: (patch: Partial<ImageSpec>) => void;
  className?: string;
  /** Present only in /sim panel mode → shows the live capture subgroup + 从模拟器取. */
  simBridge?: SimBridge;
  /** Render the preview into this host instead of inline (a React portal, so the
   *  section keeps its ref → the DOM-serialize export fallback still finds the svg).
   *  /sim passes the canvas' top-left overlay: the image sits next to the live cube
   *  rather than at the bottom of a scrolled sidebar. Null until the host mounts. */
  previewHost?: HTMLElement | null;
  /** Optional sibling section below the simulator appearance settings. */
  apiDocHost?: HTMLElement | null;
  /** /sim 引擎 BSP 矢量镜像,透传 PuzzleImage(见其 engineSvg 注释)。 */
  engineSvg?: string | null;
  /** The native 2D mirror failed or timed out; hide stale output and disable export. */
  engineSvgUnavailable?: boolean;
  /** 当前状态能否由 spec/static renderer 精确复现。每个宿主必须显式表态:
   *  false 时 engineSvg 未就绪就只显示等待态并禁用导出,绝不静默退回一张内容不同的图;
   *  服务端 API / img / Markdown 也隐藏,因为它们永远拿不到实时引擎状态。 */
  staticFallbackExact: boolean;
  /** engine-only 拼图(fto / 枫叶 / 恐龙 / 齿轮… —— spec 渲染器不认识):预览直出
   *  engineSvg,隐藏所有 spec 控件与 API 链接(服务端渲染不了这些拼图),导出栏只剩
   *  截图组 + SVG/PNG(下载的就是预览这份引擎矢量)。 */
  engineOnly?: boolean;
  /** 对照模式:预览并排显示「引擎镜像」与「spec 渲染器」(cube 即 visualcube 本体)
   *  两份图,同一个 spec、同一个状态,用来肉眼比两条渲染路线的差异。
   *  /sim 由 `?img_engine=both` 打开;engineOnly 拼图没有 spec 渲染器可比,忽略。 */
  compare?: boolean;
  /** A free-drawing document rendered in the main /sim canvas. The studio becomes
   *  an export-only toolbar and deliberately hides API/spec controls that cannot
   *  represent arbitrary per-cell colours. */
  externalImage?: DrawExport;
}

export default function PuzzleImageStudio({
  spec, onSpecChange, className, simBridge, previewHost, apiDocHost, engineSvg,
  engineSvgUnavailable = false, staticFallbackExact, engineOnly = false, compare = false, externalImage,
}: PuzzleImageStudioProps) {
  const t = useT();
  const s = spec;
  const set = useCallback(<K extends keyof ImageSpec>(key: K, value: ImageSpec[K]) => {
    onSpecChange({ [key]: value } as Partial<ImageSpec>);
  }, [onSpecChange]);

  const projected = isProjected(s);
  const isCube = s.puzzleType === 'cube';
  // net 与 wca 对 cube 输出的是同一张 tnoodle 展开十字:render.ts 两者同落
  // renderUnfoldedSvg,/sim 伴图更是都走 renderCubeNetSvg 逐字节相等 —— 两个 chip 出
  // 一模一样的图没有意义,只留 wca 这一个入口。spec 仍持有 net(旧 URL)时按 wca 高亮,
  // 不动底层 spec。
  const activeCubeView = isCube && s.cubeView === 'net' ? 'wca' : s.cubeView;

  const previewRef = useRef<HTMLDivElement | null>(null);

  // 预览当前显示的是否引擎矢量镜像(与 PuzzleImage 的 engineMirrors 同一条件):
  // 是 → SVG/PNG 导出的必须就是它(所见即所得),而不是 spec 重渲染的近似版。
  const engineShown = !engineSvgUnavailable && !!engineSvg && (engineOnly
    || (s.puzzleType === 'cube'
      ? (s.cubeView === 'normal' || s.cubeView === 'net' || s.cubeView === 'wca'
        || s.cubeView === 'plan' || s.cubeView === 'trans')
      : s.puzzleVariant === 'iso'));
  const exportReady = !engineSvgUnavailable && (!!externalImage || engineShown || staticFallbackExact);

  // ── export ─────────────────────────────────────────────────────────────
  // Always ask the PURE renderer first — the old code scraped `.vc-preview > svg`
  // and silently exported an empty blob on the 3x3 net (paint editor = HTML divs,
  // no <svg> at all). Only the genuinely DOM-only renderers fall back to
  // serializing the live DOM.
  const getCurrentSvg = useCallback((): string => {
    if (engineSvgUnavailable) return '';
    if (externalImage) return externalImage.svg;
    // 引擎镜像:所见即所得 —— 下载件也套图片尺寸(PX),否则导出的是导出器紧凑
    // 非方 viewBox 的原生像素尺寸,忽略了尺寸控件(退役对照表 §2b「图片尺寸」)。
    if (engineShown && engineSvg) return sizeEngineSvg(engineSvg, s.imageSize);
    // 能力边界必须在 fallback 之前判断。否则引擎帧到达前/隐私窗口冷启动时会
    // 瞬间导出一张“合法但语义不同”的完整魔方,而正常窗口又导出阶段图。
    if (!staticFallbackExact) return '';
    try {
      const pure = renderSpecSvg(s);
      if (pure) return pure;
    } catch { /* fall through to the DOM */ }
    if (domRenderKindOf(s) === 'net-paint-3x3') return renderPaintedNetSvg(s.paintedFacelet);
    // skewb `net` renders inside <scramble-display>'s shadow root, which
    // querySelector can't reach → export is a no-op here, same as pre-migration.
    // Not worth piercing the shadow DOM: that view intentionally shows cubing.js's
    // layout, so a tnoodle-net fallback would export a picture unlike the preview.
    const node = previewRef.current?.querySelector('svg');
    return node ? new XMLSerializer().serializeToString(node) : '';
  }, [s, engineShown, engineSvg, engineSvgUnavailable, externalImage, staticFallbackExact]);

  const exportWidth = externalImage?.width ?? s.imageSize;
  const exportHeight = externalImage?.height ?? s.imageSize;
  const exportBase = () => externalImage?.filenameBase ?? `${s.puzzleType}-${Date.now()}`;

  const downloadSvg = () => {
    const out = getCurrentSvg();
    if (!out) return;
    saveBlob(svgBlob(out), `${exportBase()}.svg`);
  };

  const downloadPng = async () => {
    const out = getCurrentSvg();
    if (!out) return;
    saveBlob(await svgToRasterBlob(out, {
      width: exportWidth, height: exportHeight, format: 'png',
    }), `${exportBase()}.png`);
  };

  const downloadJpeg = async () => {
    const out = getCurrentSvg();
    if (!out) return;
    saveBlob(await svgToRasterBlob(out, {
      width: exportWidth, height: exportHeight, format: 'jpeg',
    }), `${exportBase()}.jpg`);
  };

  // The API endpoint's own (simplified) param set — not specToParams.
  const apiSvgUrl = useMemo(() => {
    const p = new URLSearchParams();
    if (s.algorithm) p.set(s.algType, s.algorithm);
    if (s.puzzleType !== 'cube') {
      p.set('pzl', pzlShort(s.puzzleType));
      if (s.puzzleVariant !== DEFAULTS.puzzleVariant) p.set('view', s.puzzleVariant);
    } else {
      if (s.cubeView !== 'normal') p.set('view', s.cubeView);
      if (s.cubeSize !== DEFAULTS.cubeSize) p.set('pzl', String(s.cubeSize));
      // Always spell the scheme out: the endpoint's bare default is the package's
      // legacy yellow-top (kept for alg-case thumbnails), while the studio default
      // is WCA white-top — an sch-less link would silently flip the colors. Not
      // for net/wca (fixed shared palette on both sides, no scheme knob). `#`
      // stripped — the API prepends it per token.
      if (s.cubeView !== 'net' && s.cubeView !== 'wca') {
        p.set('sch', [s.faceU, s.faceR, s.faceF, s.faceD, s.faceL, s.faceB]
          .map((c) => c.replace(/^#/, '').toLowerCase()).join(','));
      }
    }
    if (s.stageMask) p.set('mask', s.stageMask);
    if (s.puzzleType === 'cube' && s.cubeView === 'plan') {
      if (s.hideGreySides) p.set('ngs', '1');
      if (s.planSideRule !== DEFAULTS.planSideRule) p.set('psr', s.planSideRule);
      if (s.planUpRule !== DEFAULTS.planUpRule) p.set('pur', s.planUpRule);
      if (s.planShowYellow !== DEFAULTS.planShowYellow) p.set('psy', s.planShowYellow ? '1' : '0');
      if (s.planForceShow) p.set('pfs', s.planForceShow);
      if (s.planForceHide) p.set('pfh', s.planForceHide);
    }
    if (s.puzzleType === 'sq1' && s.puzzleVariant === 'wca' && !s.showSq1Middle) {
      p.set('mid', '0');
    }
    if (s.puzzleType === 'sq1' && s.puzzleVariant === 'wca' && !s.sq1BlackTop) {
      p.set('blk', '0');
    }
    if (s.imageSize !== DEFAULTS.imageSize) p.set('size', String(s.imageSize));
    if (s.backgroundColor) p.set('bg', s.backgroundColor);
    if (s.cubeColor !== DEFAULTS.cubeColor) p.set('cc', s.cubeColor);
    if (s.cubeOpacity !== DEFAULTS.cubeOpacity) p.set('co', String(s.cubeOpacity));
    const qs = p.toString();
    // Copy-out snippet (API link / <img> / Markdown) → always the public API
    // origin; a dev-relative or 127.0.0.1 URL is dead the moment it's pasted
    // into an external blog or README.
    return `${publicApiUrl('/v1/visualcube.svg')}${qs ? '?' + qs : ''}`;
  }, [s]);

  // ── arrow builder ──────────────────────────────────────────────────────
  const arrowMaxIdx = s.cubeSize * s.cubeSize - 1;
  const addArrow = () => {
    const entry = buildArrowEntry({
      face: s.arrowFace, from: s.arrowFrom, to: s.arrowTo,
      pass: s.arrowPass, scale: s.arrowScale, influence: s.arrowInfluence,
      color: s.arrowColor, cubeSize: s.cubeSize,
    });
    if (!entry) return;
    set('arrows', appendArrow(s.arrows, entry));
  };

  // ── arrow click-to-draw (点选编辑) ─────────────────────────────────────────
  // Authors on the SAME solved wca net the mask editor uses: a net click yields a
  // StickerId (`U0`), which IS an arrow DSL point verbatim (mask-core header).
  // Straight = 2 clicks (起点→终点); curved = 3 clicks (起点→终点→过点) → DSL
  // `U0U8U4`, matching the numeric builder's from/to/pass field order. Cross-face
  // allowed (`U0R2`) — strictly more than the builder, which forces one face.
  // Arrows don't render on the net (only the plan/3D preview above), so the net
  // stays a clean reference; the drawn arrow appears live in the main preview.
  const [arrowEditing, setArrowEditing] = useState(false);
  const [arrowCurved, setArrowCurved] = useState(false);
  const [arrowPending, setArrowPending] = useState<StickerId[]>([]);
  const arrowNeed = arrowCurved ? 3 : 2;
  const handleArrowClick = useCallback((sid: StickerId) => {
    // Re-click the most-recent pending point → step back (undo / cancel).
    if (arrowPending.length && arrowPending[arrowPending.length - 1] === sid) {
      setArrowPending(arrowPending.slice(0, -1));
      return;
    }
    if (arrowPending.includes(sid)) return; // a point can't repeat within one arrow
    const next = [...arrowPending, sid];
    if (next.length < arrowNeed) { setArrowPending(next); return; }
    // Commit: re-drawing the identical arrow erases it (toggle), else append.
    const removed = removeArrowByPoints(s.arrows, next);
    if (removed !== null) {
      set('arrows', removed);
    } else {
      const c = s.arrowColor.startsWith('#') ? s.arrowColor.slice(1) : s.arrowColor;
      set('arrows', appendArrow(s.arrows, `${next.join('')}-${c}`));
    }
    setArrowPending([]);
  }, [arrowPending, arrowNeed, s.arrows, s.arrowColor, set]);
  const resetArrowPick = useCallback(() => setArrowPending([]), []);
  // Clean solved net for arrow authoring; every pending point is highlighted by
  // borrowing the mask channel (colored with the current arrow color).
  const arrowAuthoringSpec = useMemo<ImageSpec>(() => ({
    ...s, algorithm: '', arrows: '', stageMask: '', maskAlg: '',
    cubeView: 'wca', puzzleVariant: 'wca',
    stickerMask: formatMask(arrowPending),
    maskColor: s.arrowColor,
  }), [s, arrowPending]);
  const arrowPickHint = arrowPending.length === 0
    ? (arrowCurved
        ? t('曲线:依次点 起点 → 终点 → 过点(3 点);重复同一条可删除',
            'Curved: click source → target → waypoint (3 points); re-draw to remove')
        : t('点还原展开图:先点起点,再点终点(同/跨面);重复同一条可删除',
            'Click the solved net: source then target (any face); re-draw to remove'))
    : arrowPending.length === 1
    ? t(`起点 ${arrowPending[0]} — 再点终点${arrowCurved ? '(共 3 点)' : ''};点回它取消`,
        `Source ${arrowPending[0]} — click target${arrowCurved ? ' (3 total)' : ''}; click it again to cancel`)
    : t(`起 ${arrowPending[0]} 止 ${arrowPending[1]} — 再点「过」点定曲线;点回上点撤销`,
        `From ${arrowPending[0]} to ${arrowPending[1]} — click the waypoint; click last to undo`);

  // ── sticker-mask authoring (click-to-gray) ─────────────────────────────
  // Only where a derived piece table exists (cube 2..7, pyra, skewb, mega — sq1
  // never; see puzzle-mask.ts). Clicks land on a SOLVED unfolded render, where
  // position id == origin id — the frame the mask is authored in.
  const maskable = maskSupported(s.puzzleType, s.cubeSize);
  const [maskEditing, setMaskEditing] = useState(false);
  const [maskWholePiece, setMaskWholePiece] = useState(true);
  const maskAuthoringSpec = useMemo<ImageSpec>(() => ({
    ...s, algorithm: '', arrows: '', stageMask: '', maskAlg: '',
    cubeView: 'wca', puzzleVariant: 'wca',
  }), [s]);
  const toggleMaskSticker = useCallback((sid: StickerId) => {
    const ids = parseMask(s.stickerMask);
    let group: readonly StickerId[];
    try {
      group = maskWholePiece ? pieceOf(s.puzzleType, sid, s.cubeSize) : [sid];
    } catch {
      group = [sid]; // sid outside the table — gated by maskSupported, but stay soft
    }
    const allIn = group.every((x) => ids.has(x));
    for (const x of group) { if (allIn) ids.delete(x); else ids.add(x); }
    set('stickerMask', formatMask(ids));
  }, [s.stickerMask, s.puzzleType, s.cubeSize, maskWholePiece, set]);

  // Preview cube — the visualcube (2D vector) render of the current state: the
  // clean, zoom-crisp vector companion to the live 3D cube on the left (the 3D
  // snapshot bakes its occlusion edges at raster resolution, this one is true
  // vector). Spec-renderable puzzles land in the PuzzleImage branch; everything else
  // (gear / rex / PG 目录 / custom…) comes in with engineOnly and shows the live
  // engine/twisty vector mirror instead.
  const preview = (
    <section className="vc-preview-wrap" ref={previewRef}>
      {/* 预览是被动镜像:朝向由 sim 自己的 左右 / 上下(cube 还有 透视)驱动。
          图上不能拖 —— 要转就拖左边那个真 3D。 */}
      {engineOnly || (!staticFallbackExact && !engineShown) ? (
        // engine-only 拼图无 spec 渲染器可回退:有引擎矢量就显示(尺寸同 PuzzleImage
        // 的 engineMirrors 分支:钉成方形显示框,viewBox + meet 保比例),没有就等静止帧。
        engineShown && engineSvg ? (
          <div
            className="vc-preview"
            dangerouslySetInnerHTML={{ __html: sizeEngineSvg(engineSvg, s.imageSize) }}
          />
        ) : (
          <div className="vc-preview vc-preview-pending" role="status">
            {engineSvgUnavailable
              ? t('二维图像暂不可用，请关闭后重新打开图像。', 'The 2D image is unavailable. Close and reopen the image to retry.')
              : t('等待精确图像…', 'Waiting for the exact image…')}
          </div>
        )
      ) : compare ? (
        // 对照模式(/sim?img_engine=both):同一个 spec 渲染两遍 —— 左边喂 engineSvg
        // 走引擎镜像,右边把它掐掉、强制落回 spec 渲染器(cube = visualcube 本体)。
        // 两边同源同态,差异就是引擎与原版的真实差异。
        <div className="vc-compare">
          <figure className="vc-compare-cell">
            <PuzzleImage spec={s} engineSvg={engineSvg} />
            <figcaption>{t('引擎', 'Engine')}</figcaption>
          </figure>
          <figure className="vc-compare-cell">
            <PuzzleImage spec={s} engineSvg={null} />
            <figcaption>visualcube</figcaption>
          </figure>
        </div>
      ) : (
        <PuzzleImage spec={s} onSpecChange={onSpecChange} engineSvg={engineSvg} />
      )}
    </section>
  );

  const apiDoc = !engineOnly && staticFallbackExact && !externalImage ? (
      <details className={`vc-api-doc${apiDocHost ? ' sim-api-section' : ''}`}>
        <MoreToggle as="summary"><Code2 size={16} aria-hidden />{t('API 用法（外部嵌入）', 'API usage (embed elsewhere)')}</MoreToggle>
        <div className="vc-exports">
          <CopyButton label={t('API 链接', 'API URL')} getValue={() => apiSvgUrl} />
          <CopyButton
            label={t('<img> 标签', '<img> tag')}
            getValue={() => `<img src="${apiSvgUrl}" alt="cube" width="${s.imageSize}" height="${s.imageSize}" />`}
          />
          <CopyButton label="Markdown" getValue={() => `![cube](${apiSvgUrl})`} />
        </div>
        <p>
          {t(
            'GET /v1/visualcube.svg 返回静态 SVG，可用于 <img>、curl 和 Markdown。图片不支持拖拽，也没有交互开关。需要调整视角或手拧时，使用下方 iframe。',
            'GET /v1/visualcube.svg returns a static SVG for <img>, curl and Markdown. Images cannot be dragged and have no interaction switches. Use the iframe below for view rotation or manual turns.',
          )}
        </p>
        <pre className="vc-api-example">{`https://api.cuberoot.me/v1/visualcube.svg?alg=R+U+R'+U'+R+U2+R'&view=oll&size=128`}</pre>
        <table className="vc-api-table">
          <thead>
            <tr>
              <th>{t('参数', 'Param')}</th>
              <th>{t('取值', 'Values')}</th>
              <th>{t('默认', 'Default')}</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><code>alg</code></td><td>{t('WCA notation；alg 直接作用到 solved（forward）。和 case 互斥，case 优先', 'WCA notation; applied DIRECTLY to solved (forward). Mutually exclusive with case (case wins)')}</td><td>Sune</td></tr>
            <tr><td><code>case</code></td><td>{t('WCA notation；alg 的逆作用到 solved，即"该 alg 能还原的 case"。覆盖 alg', 'WCA notation; alg INVERTED on solved — "the case this alg solves". Overrides alg')}</td><td>—</td></tr>
            <tr><td><code>setup</code></td><td>{t('alg 的别名（forward）；语义上是 case 的预置打乱', 'Alias of alg (forward); semantic hint that the string is a case-setup scramble')}</td><td>—</td></tr>
            <tr><td><code>view</code></td><td><code>iso / plan / f2l / oll / pll / pll-iso / trans</code></td><td><code>iso</code></td></tr>
            <tr><td><code>mask</code></td><td>{t('显式 Masking 枚举值（覆盖 view 推断）', 'Explicit Masking enum, overrides view-derived')}</td><td>—</td></tr>
            <tr><td><code>size</code></td><td>{t('像素，clamped [32, 1000]', 'Pixels, clamped [32, 1000]')}</td><td>256</td></tr>
            <tr><td><code>bg</code></td><td>{t('hex（带不带 #）或 CSS 颜色名', 'Hex (with/without #) or CSS colour name')}</td><td>{t('透明', 'transparent')}</td></tr>
            <tr><td><code>cc</code></td><td>{t('壳体色（PHP cc）', 'Cube shell colour (PHP cc)')}</td><td>{t('黑（trans 时银）', 'black (silver when trans)')}</td></tr>
            <tr><td><code>co</code></td><td>{t('壳体不透明度 0-100（PHP co）', 'Cube opacity 0-100 (PHP co)')}</td><td>{t('100（trans 时 50）', '100 (50 when trans)')}</td></tr>
            <tr><td><code>mid</code></td><td>{t('Square-1 的 wca 视图：0 隐藏中层', 'Square-1 wca view: 0 hides the middle layer')}</td><td>1</td></tr>
            <tr><td><code>blk</code></td><td>{t('Square-1 的 wca 视图：0 使用黄色顶面', 'Square-1 wca view: 0 uses a yellow top')}</td><td>1</td></tr>
          </tbody>
        </table>
        <p className="vc-api-note">
          {t(
            '该端点支持 sch（六面配色）和 fc（贴纸状态），但不支持完整 PHP query API，例如 arw / ac / fd。完整外观请使用 SVG / PNG 导出。',
            'The endpoint supports sch (face colors) and fc (facelet state), but not the full PHP query API, such as arw / ac / fd. Use SVG / PNG export for the full appearance.',
          )}
        </p>
        <h3>{t('交互嵌入', 'Interactive embed')}</h3>
        <p>{t(
          '支持二至五阶，复用模拟器播放器。iframe 的尺寸由 width / height 设置；参数仅控制下表所列内容，不包含图片面板的配色、箭头等外观设置。修改 src 可更新参数。',
          'Supports 2×2 through 5×5 using the simulator player. Set the iframe size with width / height. Only the parameters below apply; image-panel colors, arrows and other appearance settings are not included. Update src to change parameters.',
        )}</p>
        <pre className="vc-api-example">{'<iframe src="https://cuberoot.me/sim/embed?puzzle=3&alg=R+U+R%27&yaw=30&pitch=30&drag=view&lockView=0" title="Cube simulator" width="320" height="320" style="border:0" loading="lazy"></iframe>'}</pre>
        <table className="vc-api-table">
          <thead><tr><th>{t('参数', 'Param')}</th><th>{t('取值', 'Values')}</th><th>{t('默认', 'Default')}</th></tr></thead>
          <tbody>
            <tr><td><code>puzzle</code></td><td>2 / 3 / 4 / 5</td><td>3</td></tr>
            <tr><td><code>alg / setup / case</code></td><td>{t('alg、setup 正向打乱；case 取逆，优先于前两者', 'alg and setup apply forward; case applies the inverse and takes precedence')}</td><td>{t('还原态', 'Solved')}</td></tr>
            <tr><td><code>yaw / pitch</code></td><td>{t('角度：yaw −180…180，pitch −90…90；0 为正前方，正值分别露出右面、顶面', 'Degrees: yaw −180…180, pitch −90…90; 0 faces front, positive values reveal the right and top faces respectively')}</td><td>33.75 / 30</td></tr>
            <tr><td><code>drag</code></td><td>{t('view：拖拽视角；turn：拖贴纸转层、拖空白转视角；0 或 none：禁用拖拽', 'view: orbit; turn: turn stickers and orbit on empty space; 0 or none: disable dragging')}</td><td>view</td></tr>
            <tr><td><code>lockView</code></td><td>{t('1：固定 yaw/pitch，drag=turn 时仍可转层；0：允许调整视角', '1: fix yaw/pitch while keeping layer turns with drag=turn; 0: allow view rotation')}</td><td>0</td></tr>
            <tr><td><code>stickering</code></td><td>full / F2L / OLL / PLL / Cross</td><td>full</td></tr>
          </tbody>
        </table>
      </details>
  ) : null;

  return (
    <div className={`vc-studio${className ? ` ${className}` : ''}`}>
      {!externalImage && (previewHost ? createPortal(preview, previewHost) : preview)}

      {/* 背景色是**导出件**的底色(默认透明),不是画布背景 —— sim 那个 BG 选择器管的是
            左边 3D 画布看着舒不舒服,两回事,所以这一行留着。其余「sim 已经有一个」的控件
            (拼图 / 阶数 / 公式 / 六面配色 / 视角旋转 / 壳体与贴纸不透明度 / 投影距离)
            随 /visualcube 页退役一并删,一个概念只留一个入口。 */}
      {!externalImage && !engineOnly && (
        <ColorRow
          label={t('背景色', 'Background Color')}
          value={s.backgroundColor}
          onChange={(v) => set('backgroundColor', v)}
          onReset={() => set('backgroundColor', '')}
          allowEmpty
        />
      )}
      {!externalImage && simBridge && (
        <section className="vc-exports"><SimCaptureGroup simBridge={simBridge} /></section>
      )}

      {!externalImage && <section className="vc-controls">
        <div className="vc-view-size-row">
        {!engineOnly && (
        <div className="vc-row">
          <label className="vc-label">{t('视图', 'View')}</label>
          <div className="vc-row-controls">
            <select
              className="vc-select"
              aria-label={t('视图', 'View')}
              value={isCube ? activeCubeView : s.puzzleVariant}
              onChange={(event) => {
                if (isCube) set('cubeView', event.target.value as SpecialView);
                else onSpecChange(snapRotationOnVariantBoundary(s, { puzzleVariant: event.target.value as PuzzleVariant }));
              }}
            >
              {isCube ? (['normal', 'plan', 'trans', 'wca'] as SpecialView[]).map((view) => (
                <option key={view} value={view}>{view}</option>
              )) : variantsFor(s.puzzleType).map((variant) => (
                <option key={variant} value={variant}>
                  {variant === 'iso' ? tr({ zh: '立体', en: 'iso' })
                    : variant === 'top' ? tr({ zh: '顶视', en: 'top' })
                    : variant === 'wca' ? 'wca'
                    : tr({ zh: '展开', en: 'net' })}
                </option>
              ))}
            </select>
            {/* 俯视图独有:侧面一圈灰格是「不关心」的占位,删掉只留彩条 = OLL 识别图。
                顶面 9 格不受影响(侧环由渲染器的独立 pass 画)。 */}
            {isCube && activeCubeView === 'plan' && (
              <BoolToggle
                value={s.hideGreySides}
                onChange={(v) => set('hideGreySides', v)}
                label={t('隐去侧面灰格', 'Hide grey sides')}
              />
            )}
            {s.puzzleType === 'sq1' && s.puzzleVariant === 'wca' && (
              <>
                <BoolToggle
                  value={s.showSq1Middle}
                  onChange={(v) => set('showSq1Middle', v)}
                  label={t('显示中层', 'Show middle layer')}
                />
                <BoolToggle
                  value={s.sq1BlackTop}
                  onChange={(v) => set('sq1BlackTop', v)}
                  label={t('黑顶', 'Black top')}
                />
              </>
            )}
          </div>
        </div>
        )}
        <div className="vc-row">
          <label className="vc-label">
            {t('图片尺寸 (px)', 'Image Size (px)')}
          </label>
          {/* 只留自由输入。以前预设下拉 + 数字框并排,两个控件绑同一个 imageSize,
              永远显示同一个数,改一个另一个跟着变 —— 看着像坏了。预设本来就是为了
              「下拉里选不到当前值」补的,值既然能直接读能直接改,预设就多余了。 */}
          <input
            type="number" className="vc-num" value={s.imageSize} min={1} max={1000}
            aria-label={t('图片尺寸 (px)', 'Image Size (px)')}
            onChange={(e) => {
              const n = parseInt(e.target.value, 10);
              if (!isNaN(n)) set('imageSize', Math.max(1, Math.min(1000, n)));
            }}
          />
        </div>
        </div>

        {/* 识别简化:只留「认图真正要看的」那几格。规则是阈值 —— 选中档位以下的图案全留,
            以上的抹掉;真要全抹光时会自动放宽一档,不会给出一张空图。侧面/顶面两条规则的
            判据是「角-棱-角」三格窗口,只对三阶成立,别的阶数不显示入口。 */}
        {!engineOnly && isCube && activeCubeView === 'plan' && (
          <div className="vc-row">
            <label className="vc-label">{t('识别简化', 'Simplify')}</label>
            <div className="vc-row-controls">
              {s.cubeSize === 3 && (
                <>
                  <Tooltip content={t('保留到哪一类图案为止 —— 越往下留得越多',
                      'Keep patterns up to this class — further down keeps more')}>{tip => <select {...tip}
                    className="vc-select" value={s.planSideRule}
                    aria-label={t('侧面简化规则', 'Side rule')}
                    onChange={(e) => set('planSideRule', e.target.value as PlanSideRule)}
                  >
                    <option value="all">{t('侧面:全留', 'Side: all')}</option>
                    <option value="bar">{t('侧面:色条', 'Side: Bar')}</option>
                    <option value="oppline">{t('侧面:+对色线', 'Side: OppLine')}</option>
                    <option value="cece">{t('侧面:+交替色', 'Side: CECE')}</option>
                    <option value="light">{t('侧面:+车灯', 'Side: Light')}</option>
                    <option value="oppbar">{t('侧面:+对色对', 'Side: OppBar')}</option>
                    <option value="ecec">{t('侧面:+棱角交替', 'Side: ECEC')}</option>
                  </select>}</Tooltip>
                  <select
                    className="vc-select" value={s.planUpRule}
                    aria-label={t('顶面简化规则', 'Up rule')}
                    onChange={(e) => set('planUpRule', e.target.value as PlanUpRule)}
                  >
                    <option value="all">{t('顶面:全留', 'Up: all')}</option>
                    <option value="bar">{t('顶面:色条', 'Up: Bar')}</option>
                    <option value="baroppbar">{t('顶面:+对色条', 'Up: Bar&OppBar')}</option>
                  </select>
                </>
              )}
              <BoolToggle
                value={s.planShowYellow}
                onChange={(v) => set('planShowYellow', v)}
                label={t('保留顶层色', 'Keep top colour')}
              />
            </div>
          </div>
        )}

        {/* 强制显示 / 强制隐藏:规则跑完之后的手动补丁,序号 1 起数 ——
            侧面沿环顺时针(左上角起),顶面按图上行序。语法与 MeiCubeTool 同:side=1,2&up=5 */}
        {!engineOnly && isCube && activeCubeView === 'plan' && (
          <div className="vc-row">
            <label className="vc-label vc-label-secondary">{t('强制显隐', 'Force')}</label>
            <div className="vc-row-controls">
              <input
                autoComplete="off"
                className="vc-text" value={s.planForceShow} placeholder="side=&up=1,3,7,9"
                aria-label={t('强制显示', 'Force show')}
                onChange={(e) => set('planForceShow', e.target.value)}
              />
              <input
                autoComplete="off"
                className="vc-text" value={s.planForceHide} placeholder="side=&up="
                aria-label={t('强制隐藏', 'Force hide')}
                onChange={(e) => set('planForceHide', e.target.value)}
              />
            </div>
          </div>
        )}



        {!engineOnly && (<>
        {isCube && projected && (
          <details className="vc-control-section">
            <MoreToggle as="summary">{t('箭头标注', 'Arrow annotations')}</MoreToggle>
            <div className="vc-row-controls vc-col">
              <div className="vc-arrow-builder">
                <span>{t('面', 'Face')}</span>
                <select value={s.arrowFace} onChange={(e) => set('arrowFace', e.target.value as FaceKey)}>
                  {FACE_LIST.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
                <span>{t('从', 'From')}</span>
                <input
                  type="number" className="vc-num-sm" value={s.arrowFrom} min={0} max={arrowMaxIdx}
                  onChange={(e) => set('arrowFrom', parseInt(e.target.value, 10) || 0)}
                />
                <span>{t('到', 'To')}</span>
                <input
                  type="number" className="vc-num-sm" value={s.arrowTo} min={0} max={arrowMaxIdx}
                  onChange={(e) => set('arrowTo', parseInt(e.target.value, 10) || 0)}
                />
                <span>{t('过', 'Pass')}</span>
                <input
                  type="number" className="vc-num-sm" value={s.arrowPass ?? ''} min={0} max={arrowMaxIdx}
                  onChange={(e) => {
                    const v = e.target.value === '' ? null : parseInt(e.target.value, 10);
                    set('arrowPass', isNaN(v as number) ? null : v);
                  }}
                />
                <span>{t('缩放', 'Scale')}</span>
                <input
                  type="number" className="vc-num-sm" value={s.arrowScale ?? ''} min={0} max={20}
                  onChange={(e) => {
                    const v = e.target.value === '' ? null : parseInt(e.target.value, 10);
                    set('arrowScale', isNaN(v as number) ? null : v);
                  }}
                />
                <span>{t('影响', 'Influence')}</span>
                <input
                  type="number" className="vc-num-sm" value={s.arrowInfluence ?? ''} min={0} max={50}
                  onChange={(e) => {
                    const v = e.target.value === '' ? null : parseInt(e.target.value, 10);
                    set('arrowInfluence', isNaN(v as number) ? null : v);
                  }}
                />
                <span>{t('颜色', 'Color')}</span>
                <input
                  type="color" className="vc-color-sm" value={s.arrowColor}
                  onChange={(e) => set('arrowColor', e.target.value)}
                />
                <button type="button" className="vc-btn vc-btn-sm" onClick={addArrow}>
                  <Plus size={14} /> {t('添加', 'Add')}
                </button>
              </div>
              <div className="vc-row-controls">
                <input
                  autoComplete="off"
                  type="text" className="vc-text" value={s.arrows} placeholder="U0U2-red,U6U8"
                  onChange={(e) => set('arrows', e.target.value)}
                />
                <Tooltip content="Clear">{tip => <button {...tip} type="button" className="vc-btn-icon" onClick={() => set('arrows', '')} aria-label="Clear">
                  <Trash2 size={14} />
                </button>}</Tooltip>
                <button
                  type="button"
                  className={`vc-btn vc-btn-sm${arrowEditing ? ' vc-btn-active' : ''}`}
                  onClick={() => { setArrowEditing((v) => !v); resetArrowPick(); }}
                >
                  <MousePointerClick size={14} /> {t('点选编辑', 'Pick')}
                </button>
              </div>
              {arrowEditing && (
                <>
                  <div className="vc-row-controls">
                    <select
                      value={String(arrowCurved)}
                      onChange={event => { const v = event.currentTarget.value === 'true'; setArrowCurved(v); resetArrowPick(); }}
                      aria-label={t('箭头形状', 'Arrow shape')}
                      className="native-select"
                    >
                      <option value="true">{t('曲线', 'Curved')}</option>
                      <option value="false">{t('直线', 'Straight')}</option>
                    </select>
                    <Tooltip content={t('箭头色', 'Arrow color')}>{tip => <label {...tip} className="vc-arrow-pick-color">
                      <input
                        type="color" className="vc-color-sm" value={s.arrowColor}
                        onChange={(e) => set('arrowColor', e.target.value)}
                      />
                    </label>}</Tooltip>
                    <span className="vc-mask-hint">{arrowPickHint}</span>
                  </div>
                  <PuzzleImage
                    spec={arrowAuthoringSpec}
                    onStickerClick={handleArrowClick}
                    className="vc-mask-editor"
                  />
                </>
              )}
              <ColorRow
                label={t('默认箭头色', 'Default Arrow Color')}
                value={s.defaultArrowColor}
                onChange={(v) => set('defaultArrowColor', v)}
                onReset={() => set('defaultArrowColor', '')}
                allowEmpty
              />
            </div>
          </details>
        )}

        {maskable && (
          <details className="vc-control-section">
            <MoreToggle as="summary">{t('贴纸遮罩', 'Sticker mask')}</MoreToggle>
            <div className="vc-row-controls vc-col">
              <div className="vc-row-controls">
                <input
                  autoComplete="off"
                  type="text" className="vc-text" value={s.stickerMask}
                  placeholder="U:0,2;F:3-5"
                  onChange={(e) => set('stickerMask', e.target.value)}
                  onKeyDown={(e) => {
                    // 空值时按 → :接受 placeholder 示例为实值(shell 式 ghost text 补全)。
                    if (e.key === 'ArrowRight' && s.stickerMask === '') {
                      e.preventDefault();
                      set('stickerMask', 'U:0,2;F:3-5');
                    }
                  }}
                />
                <Tooltip content="Clear">{tip => <button {...tip}
                  type="button" className="vc-btn-icon" aria-label="Clear"
                  onClick={() => set('stickerMask', '')}
                >
                  <Trash2 size={14} />
                </button>}</Tooltip>
                <button
                  type="button"
                  className={`vc-btn vc-btn-sm${maskEditing ? ' vc-btn-active' : ''}`}
                  onClick={() => setMaskEditing((v) => !v)}
                >
                  <MousePointerClick size={14} /> {t('点选编辑', 'Pick')}
                </button>
              </div>
              {maskEditing && (
                <>
                  <div className="vc-row-controls">
                    <select
                      value={String(maskWholePiece)}
                      onChange={event => setMaskWholePiece(event.currentTarget.value === 'true')}
                      aria-label={t('置灰粒度', 'Gray granularity')}
                      className="native-select"
                    >
                      <option value="true">{t('整块', 'Piece')}</option>
                      <option value="false">{t('单贴纸', 'Sticker')}</option>
                    </select>
                    <span className="vc-mask-hint">
                      {t('点击还原态展开图切换置灰', 'Click the solved net to toggle gray')}
                    </span>
                  </div>
                  <PuzzleImage
                    spec={maskAuthoringSpec}
                    onStickerClick={toggleMaskSticker}
                    className="vc-mask-editor"
                  />
                </>
              )}
              {s.stickerMask !== '' && (
                <ColorRow
                  label={t('遮罩色', 'Mask Color')}
                  value={s.maskColor}
                  onChange={(v) => set('maskColor', v)}
                  onReset={() => set('maskColor', DEFAULTS.maskColor)}
                />
              )}
            </div>
          </details>
        )}

        </>)}
      </section>}

      <section className="vc-exports">
        {/* 链接类按钮指向服务端 spec 渲染(/v1/visualcube.svg),engine-only 拼图服务端
            画不了 → 只留 SVG/PNG(下载预览那份引擎矢量)。没有单独的「分享链接」按钮:
            面板状态本来就写在地址栏的 img_* 里,复制地址栏即分享。 */}
        <ImageExportMenu
          kind="copy"
          disabled={!exportReady}
          formats={[
            { label: 'PNG', run: () => copyPngToClipboard(externalImage
              ? svgToRasterBlob(getCurrentSvg(), { width: exportWidth, height: exportHeight, format: 'png' })
              : svgToPngBlob(getCurrentSvg(), s.imageSize)) },
            { label: 'SVG', run: () => writeClipboardText(getCurrentSvg()) },
          ]}
        />
        <ImageExportMenu
          kind="download"
          disabled={!exportReady}
          formats={[
            { label: 'SVG', run: downloadSvg },
            { label: 'PNG', run: downloadPng },
            ...(externalImage ? [{ label: 'JPG', run: downloadJpeg }] : []),
          ]}
        />
      </section>

      {apiDoc && (apiDocHost ? createPortal(<div className="vc-studio">{apiDoc}</div>, apiDocHost) : apiDoc)}

    </div>
  );
}
