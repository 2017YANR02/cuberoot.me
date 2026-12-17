'use client';

import { Tooltip } from '@/components/Tooltip';
import type { ReactNode, RefObject } from 'react';
import { AlgorithmInputRow, type SimAlgHighlightSpan } from '@/components/AlgorithmInputRow';
import type { ComponentProps } from 'react';
import { Play, Shuffle, Search, Loader2 } from '@app-foundation/icons/lucide';
import { ClearButton } from '@/components/ClearButton';
import { useT } from '@/hooks/useT';
export type { SimAlgHighlightSpan } from '@/components/AlgorithmInputRow';

type Props = {
  idPrefix?: string;
  setup: {
    endAnchor: boolean;
    text: string;
    elementRef: RefObject<HTMLTextAreaElement | null>;
    spans: readonly SimAlgHighlightSpan[] | null | undefined;
    error: string;
    invalid: boolean | undefined;
    onFocus: () => void;
    onInput: (element: HTMLTextAreaElement) => void;
  };
  alg: ComponentProps<typeof AlgorithmInputRow>['alg'];
  is3x3: boolean;
  algStm: number;
  scramble: {
    previewing: boolean;
    onRestore: () => void;
    onRandom: () => void;
    randomDisabled: boolean;
    onPreview: () => void;
    previewDisabled: boolean;
    onDerive?: () => void;
    busy: boolean;
    status: string | null;
    onCancel: () => void;
  };
  setupExtras: ReactNode;
  autofill: ReactNode;
  notationControls: ReactNode;
  algHelp: ReactNode;
  moveEditing?: boolean;
  moveEditorRef?: (element: HTMLDivElement | null) => void;
};

/** Input presentation only: the playback controller owns drafts, validation and
 * notation conversions. Keep its DOM refs attached for caret sync and keyboards. */
export default function SimAlgEditor({
  idPrefix = '', setup, alg, is3x3, algStm, scramble, setupExtras, autofill, notationControls, algHelp, moveEditing, moveEditorRef,
}: Props) {
  const t = useT();
  return (
    <>
      {scramble.previewing && <div className="sim-preview-notice" role="status">
        <span>{t('正在预览打乱', 'Previewing scramble')}</span>
        <Tooltip content={t('返回公式', 'Return to algorithm')}>{tip => <button {...tip} type="button" onClick={scramble.onRestore}>{t('返回公式', 'Return to algorithm')}</button>}</Tooltip>
      </div>}
      <label className="sim-field-label" htmlFor={`${idPrefix}sim-setup`}>
        {setup.endAnchor ? t('终点状态', 'End state') : t('初始状态', 'Initial state')}
      </label>
      <div className="sim-player-row sim-player-row--top">
        <div className="sim-player-hlwrap">
          {setup.spans && (
            <div className="sim-player-hl" aria-hidden="true">
              {setup.spans.map((s, i) => (
                <span key={i} className={s.bad ? 'bad' : undefined}>{s.text}</span>
              ))}
            </div>
          )}
          <textarea
            autoComplete="off"
            ref={setup.elementRef}
            id={`${idPrefix}sim-setup`}
            aria-describedby={setup.error ? `${idPrefix}sim-setup-error` : undefined}
            onFocus={setup.onFocus}
            defaultValue={setup.text}
            rows={1}
            spellCheck={false}
            className={setup.spans ? 'sim-player-input sim-player-input--hl' : 'sim-player-input'}
            aria-invalid={setup.invalid}
            placeholder={t('打乱', 'Scramble')}
            onInput={(e) => setup.onInput(e.currentTarget)}
          />
        </div>
        <Tooltip content={t('随机打乱', 'Random scramble')}>{tip => <button {...tip}
          type="button"
          className="sim-player-scramble"
          onClick={scramble.onRandom}
          disabled={scramble.randomDisabled}
          aria-label={t('随机打乱', 'Random scramble')}
        >
          <Shuffle size={14} />
          <span>{t('随机', 'Random')}</span>
        </button>}</Tooltip>
        {scramble.onDerive && (
          <Tooltip content={t('从下方解法反推最优打乱(云端，需登录)', 'Derive an optimal scramble from the solution below (cloud, sign-in required)')}>{tip => <button {...tip}
            type="button"
            className="sim-player-scramble"
            onClick={scramble.onDerive}
            disabled={scramble.busy || !alg.text.trim()}
            aria-label={t('反推最优打乱', 'Derive optimal scramble')}
          >
            {scramble.busy ? <Loader2 size={14} className="sim-spin" /> : <Search size={14} />}
          </button>}</Tooltip>
        )}
        <Tooltip content={t('动画展示打乱', 'Animate scramble')}>{tip => <button {...tip}
          type="button"
          className="sim-player-scramble sim-setup-preview"
          onClick={scramble.onPreview}
          disabled={scramble.previewDisabled}
          aria-label={t('动画展示打乱', 'Animate scramble')}
        >
          <Play size={14} />
        </button>}</Tooltip>
      </div>
      {setupExtras}
      {scramble.status && (
        <div className="sim-player-status">
          {scramble.busy && <Loader2 size={14} className="sim-spin" />}
          <span>{scramble.status}</span>
          {scramble.busy && (
            <ClearButton
              variant="standalone"
              onClick={scramble.onCancel}
              ariaLabel={t('取消', 'Cancel')}
              title={t('取消', 'Cancel')}
            />
          )}
        </div>
      )}
      {setup.error && <p id={`${idPrefix}sim-setup-error`} className="sim-input-error" role="status">{setup.error}</p>}
      <label className="sim-field-label" htmlFor={`${idPrefix}sim-alg`}>{t('公式', 'Algorithm')}</label>
      <AlgorithmInputRow {...{ idPrefix, alg, is3x3, algStm, autofill, notationControls, moveEditing, moveEditorRef }} />

      {alg.error && <p id={`${idPrefix}sim-alg-error`} className="sim-input-error" role="status">{alg.error}</p>}
      {algHelp}
    </>
  );
}
