'use client';

/**
 * Static 2D unfolded WCA scramble preview — pure custom SVG renderers ported
 * from tnoodle-lib (clock/sq1/mega/pyra/skewb/unfolded-cube) plus a cstimer
 * port for Mirror Blocks.
 *
 * Ported from packages/client-vite/src/components/ScramblePreview2D.tsx, but with
 * the TwistyPlayer fallback removed — all currently supported events have a
 * synchronous custom SVG renderer, so no need to pull in cubing/twisty (which
 * triggers the search worker code path that conflicts with Turbopack prerender).
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { renderScramblePreviewSvg } from '@/components/scramble-preview-svg';
import { DiagramPreview } from '@/components/DiagramPreview';
import { tr } from '@/i18n/tr';
import './visual-cube.css';
import { magicSvgAspect } from '@cuberoot/puzzle-render-core/magic-svg';
// mask-core, NOT puzzle-mask: this component only parses a mask string, it never
// expands pieces — so it must not pull the derived tables (lib/puzzle-image/data)
// into the chunk of every page that shows a scramble preview.
import { toRenderMask, type MaskRenderOptions } from '@/lib/puzzle-image/mask-core';

// Minimal shape-mod helpers inline — full table lives in client/utils/shapeModScramble.ts
// (not yet ported). Only mirror_333 needs special-case handling here.
export { eventHasScramblePreview } from '@/components/scramble-preview-svg';

interface Props {
  event: string;
  scramble: string;
  size?: number;
  enlargeable?: boolean;
  clockColors?: Record<string, string>;
  sq1Colors?: Record<string, string>;
  megaColors?: Record<string, string>;
  /** Wrap the preview in an <a> that opens this very SVG full-size in a new tab.
   *  Keeps the popup pixel-identical to the thumbnail (same SVG string) instead
   *  of a different server-rendered net. */
  fullSizeLink?: boolean;
  /** Tooltip for the full-size link (caller passes the i18n'd string). */
  linkTitle?: string;
  /** Gray out stickers — canonical id DSL, e.g. `U:0,2;F:3-5`. Applied in the
   *  solved frame, so the gray travels with the piece through the scramble.
   *  Only the piece-model renderers honour it (NxN net, pyraminx, skewb, megaminx). */
  mask?: string;
  /** Reuse the shared PG net for an existing catalog puzzle. */
  puzzleDescription?: string;
}

export function ScramblePreview2D({
  event,
  scramble,
  size = 60,
  enlargeable = false,
  clockColors,
  sq1Colors,
  megaColors,
  fullSizeLink,
  linkTitle,
  mask,
  puzzleDescription,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const thumbnail = useRef<HTMLButtonElement>(null);
  const customSvg = useMemo(() => {
    const renderMask: MaskRenderOptions | undefined = (() => {
      const rm = toRenderMask(mask);
      return rm ? { mask: rm } : undefined;
    })();
    return renderScramblePreviewSvg({
      event,
      scramble,
      clockColors,
      sq1Colors,
      megaColors,
      mask: renderMask,
      puzzleDescription,
    });
  }, [event, scramble, clockColors, sq1Colors, megaColors, mask, puzzleDescription]);

  // Object URL of the exact same SVG, for the "open full-size" link. Create AND
  // revoke inside one effect so React StrictMode's mount→unmount→remount (dev)
  // can't leave a revoked URL in the DOM. Browser-only — never runs on SSR.
  const [fullSizeHref, setFullSizeHref] = useState<string | null>(null);
  useEffect(() => {
    if (!fullSizeLink || !customSvg) {
      setFullSizeHref(null);
      return;
    }
    const url = URL.createObjectURL(new Blob([customSvg], { type: 'image/svg+xml' }));
    setFullSizeHref(url);
    return () => URL.revokeObjectURL(url);
  }, [fullSizeLink, customSvg]);

  const isPortrait = event === 'sq1';
  const magicAspect = customSvg && (event === 'magic' || event === 'mmagic')
    ? magicSvgAspect(event, scramble)
    : null;
  const hostStyle: CSSProperties = {
    width: isPortrait ? size : size * 2,
    height: magicAspect ? size * 2 / magicAspect : isPortrait ? size * 2 : size * 1.5,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    margin: '0 auto',
  };

  if (!customSvg) return null;
  const inner = (
    <div
      className="puzzle-art"
      style={hostStyle}
      dangerouslySetInnerHTML={{ __html: customSvg }}
    />
  );
  if (enlargeable) {
    const title = tr({ zh: '打乱平面展开图', en: 'Scramble net' });
    const aspect = Number(hostStyle.width) / Number(hostStyle.height);
    return <>
      <button className="scramble-net-thumbnail" ref={thumbnail} type="button" aria-label={title} aria-haspopup="dialog"
        style={{ display: 'inline-flex', padding: 0, border: 0, background: 'transparent', cursor: 'zoom-in' }}
        onClick={event => { event.stopPropagation(); setExpanded(true); }}>
        {inner}
      </button>
      {expanded && thumbnail.current && <DiagramPreview source={thumbnail.current} title={title} onClose={() => setExpanded(false)}>
          <div className="puzzle-art scramble-net-zoom" role="img" aria-label={title}
            style={{ width: '100%', maxWidth: `calc((100dvh - 128px) * ${aspect})`, aspectRatio: aspect, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'auto' }}
            dangerouslySetInnerHTML={{ __html: customSvg }} />
      </DiagramPreview>}
    </>;
  }
  if (fullSizeLink && fullSizeHref) {
    return (
      <a
        href={fullSizeHref}
        target="_blank"
        rel="noopener noreferrer"
        // stopPropagation: parent row has click-to-copy
        onClick={(e) => e.stopPropagation()}
        title={linkTitle}
        style={{ display: 'inline-flex' }}
      >
        {inner}
      </a>
    );
  }
  return inner;
}
