'use client';

import { useRef, type ReactNode, type RefObject } from 'react';
import AlgInput, { type AlgInputProps } from '@/components/AlgInput';
import { useT } from '@/hooks/useT';
import { gripMarkNamesZh } from '@/lib/grip-mark-labels';
import { algHtmlText, sanitizeAlgHtml } from '@/lib/alg_html';
import { hasFingerMarks, sliceAlgHtml, spliceAlgHtml } from '@/lib/alg-finger-marks';
import './algorithm-input-row.css';

export type SimAlgHighlightSpan = { text: string; bad?: boolean; current?: boolean; html?: string; moveEnd?: number };

type RowProps = {
  idPrefix?: string;
  onHoverMove?: (offset: number) => void;
  alg: {
    text: string;
    html?: string;
    onMarkedChange?: (text: string, html: string) => void;
    onKeyDown?: AlgInputProps['onKeyDown'];
    elementRef: RefObject<HTMLTextAreaElement | null>;
    spans: readonly SimAlgHighlightSpan[];
    showOverlay: boolean;
    error: string;
    autoSpace: AlgInputProps['autoSpace'];
    onFocus?: () => void;
    onBlur?: () => void;
    onClick?: () => void;
    onChange: (text: string) => void;
    onCaretChange: (text: string, caretIndex: number) => void;
  };
  is3x3: boolean;
  algStm: number;
  autofill?: ReactNode;
  notationControls?: ReactNode;
  moveEditing?: boolean;
  moveEditorRef?: (element: HTMLDivElement | null) => void;
};


export function AlgorithmInputRow({ idPrefix = '', alg, is3x3, algStm, autofill, notationControls,
  moveEditing, moveEditorRef, onHoverMove }: RowProps) {
  const t = useT();
  const lastHover = useRef<number | undefined>(undefined);
  const formatted = !!alg.onMarkedChange && alg.showOverlay && hasFingerMarks(alg.html ?? '');
  return (
      <div className="sim-player-row">
        <div className={'sim-player-hlwrap' + (moveEditing ? ' sim-player-hlwrap--editing' : '')}
          onPointerLeave={() => { lastHover.current = undefined; }}
          onPointerMove={onHoverMove && (e => {
            if (e.pointerType === 'touch' || e.buttons) return;
            // Hit-test the mirror so the textarea retains native selection and caret behavior.
            const spans = e.currentTarget.querySelectorAll<HTMLElement>('[data-move-end]');
            let offset: number | undefined;
            for (const span of spans) {
              if (Array.from(span.getClientRects()).some(r => e.clientX >= r.left && e.clientX < r.right
                && e.clientY >= r.top && e.clientY < r.bottom)) {
                offset = Number(span.dataset.moveEnd);
                break;
              }
            }
            if (offset !== undefined && offset !== lastHover.current) onHoverMove(offset);
            lastHover.current = offset;
          })}
          onCopy={e => {
            const el = alg.elementRef.current;
            if (!alg.html || !el || e.target !== el || el.selectionStart === el.selectionEnd) return;
            e.preventDefault();
            e.clipboardData.setData('text/plain', el.value.slice(el.selectionStart, el.selectionEnd));
            e.clipboardData.setData('text/html', sliceAlgHtml(alg.html, el.selectionStart, el.selectionEnd));
          }}
          onPaste={e => {
            const el = alg.elementRef.current;
            const raw = e.clipboardData.getData('text/html');
            if (!raw || !el || e.target !== el || !alg.onMarkedChange) return;
            const html = sanitizeAlgHtml(raw);
            if (!/<(?:s|u|em)[ >]/.test(html)) return;
            e.preventDefault();
            const caret = el.selectionStart + algHtmlText(html).length;
            const next = spliceAlgHtml(alg.html ?? '', el.selectionStart, el.selectionEnd, html);
            el.value = algHtmlText(next);
            el.setSelectionRange(caret, caret);
            alg.onMarkedChange(el.value, next);
          }}
        >
          <div ref={moveEditorRef} hidden={!moveEditing} className="sim-move-editor-slot" />
          {alg.showOverlay && !moveEditing && (
            <div className={'sim-player-hl' + (formatted ? ' sim-player-hl--formatted' : '')} aria-hidden="true">
              {alg.spans.map((s, i) => (
                <span
                  key={i} data-move-end={s.moveEnd}
                  className={[s.bad && 'bad', s.current && 'current'].filter(Boolean).join(' ') || undefined}
                >
                  {s.html ? <span dangerouslySetInnerHTML={{ __html: s.html }} /> : s.text}
                </span>
              ))}
            </div>
          )}
          <AlgInput
            id={`${idPrefix}sim-alg`}
            inputMode="text"
            ariaInvalid={Boolean(alg.error)}
            ariaDescribedBy={alg.error ? `${idPrefix}sim-alg-error` : undefined}
            elementRef={alg.elementRef as RefObject<HTMLTextAreaElement | HTMLDivElement | null>}
            initialText={alg.text}
            rows={1}
            spellCheck={false}
            autoSpace={alg.autoSpace}
            autoResize
            className={'sim-player-input' + (alg.showOverlay ? ' sim-player-input--hl' : '') + (formatted ? ' sim-player-input--formatted' : '')}
            placeholder={t('解法', 'Solution')}
            title={is3x3 ? t(`起手记号：${Object.entries(gripMarkNamesZh).map(([mark, name]) => mark + ' ' + name).join('、')}。↑↑ 经上方转半圈（右手 R2／左手 L'2），↓↓ 经下方转半圈，落点相同。单手记号紧贴后续转动为右手，后随空格为左手。写在串尾且没有空格时，↑↑／↓↓ 为右手，↑／↓／· 为左手。竖线两边依次指定右手和左手。`, 'Grips: ↑ up, ↓ down, ↑↑ half-turn via up (right R2 / left L\'2), ↓↓ half-turn via down (same finger contacts, opposite wrist and forearm twist), · home. ↑↑/↓↓: no following space means right, whitespace means left, including at the end. ↑/↓/·: glued means right; whitespace or end means left. ↑｜↑ sets right then left hand up.') : undefined}
            onFocus={alg.onFocus}
            onBlur={alg.onBlur}
            onClick={alg.onClick}
            onChange={alg.onChange}
            onKeyDown={alg.onKeyDown}
            onCaretChange={alg.onCaretChange}
          />
          {!moveEditing && autofill}
        </div>
        {is3x3 && algStm > 0 && (
          <output
            className="sim-player-count"
            aria-label={t(`解法步数:${algStm} STM`, `Solution length: ${algStm} STM`)}
          >
            {algStm} STM
          </output>
        )}
        {notationControls}
      </div>
  );
}
