'use client';

import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type { A6cPenalty, ReportFacts } from '@cuberoot/shared/timing-review';
import { CompactSelect } from '@/components/CompactSelect';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import {
  generalIssues,
  issuePhases,
  issues,
  rulesFor,
  toggleReviewIssue,
  toggleReviewOutcome,
  type ReviewSelection,
} from './judging';
import './penalty-select.css';

export interface PenaltySelectProps {
  value: ReviewSelection;
  onChange: (next: ReviewSelection) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Shared penalty & result dropdown used in both the review editor and the
 * full-screen frame-count bar. Statuses (Normal / Unknown) are mutually
 * exclusive with each other and with specific penalty issues; penalties remain
 * multi-selectable with A6c kept as a single choice.
 */
export default function PenaltySelect({
  value,
  onChange,
  disabled = false,
  className,
}: PenaltySelectProps) {
  const t = useT();
  const [subMenu, setSubMenu] = useState<'root' | 'earlyStop'>('root');
  const table = rulesFor(value.date);
  const undecided = t('待定', 'TBD');
  const release = table.earlyStop;
  const isClear = value.state === 'clear' && !value.issues.length;
  const isInconclusive = value.state === 'inconclusive' && !value.issues.length;

  const selectedSummaries = [
    ...issuePhases.flatMap(({ items }) => items),
    ...generalIssues,
  ].filter(issue => value.issues.includes(issue)).map(issue => {
    const { code, penalty } = table[issue];
    const isA6c = issue === 'earlyStop';
    const pickedPenalty = isA6c ? (value.a6cPenalty ?? release.penalty) : (penalty ?? undecided);
    const label = tr(isA6c && pickedPenalty === release.exception ? release.exceptionLabel : issues[issue]);
    return [code, pickedPenalty, label].filter(Boolean).join(' ');
  });

  const hasIssues = selectedSummaries.length > 0;
  const triggerText = isClear
    ? t('正常', 'Normal')
    : isInconclusive
      ? t('未知', 'Unknown')
      : hasIssues
        ? selectedSummaries.join(t('、', ', '))
        : t('选择判罚', 'Select penalties');

  const triggerLabel = (
    <span className="trv-penalty-trigger-label">
      {isClear && <Check size={15} strokeWidth={2.5} className="trv-penalty-clear-icon" aria-hidden="true" />}
      {isInconclusive && <span aria-hidden="true">?</span>}
      <span className="trv-penalty-trigger-text">{triggerText}</span>
    </span>
  );

  const hasEarlyStop = value.issues.includes('earlyStop');
  const earlyStopPenalty = value.a6cPenalty ?? release.penalty;

  function issueOption(issue: ReportFacts['issues'][number], choice?: A6cPenalty, role: 'checkbox' | 'radio' = 'checkbox') {
    const { code, penalty, detail } = table[issue];
    const checked = value.issues.includes(issue) && (!choice || (value.a6cPenalty ?? release.penalty) === choice);
    const exception = choice === release.exception;
    const text = tr(exception ? release.exceptionLabel : issues[issue]);
    const content = (
      <span className="trv-penalty-option-text">
        {code && role !== 'radio' && <span className="trv-penalty-code">{code}</span>}
        <b>{choice ?? penalty ?? undecided}</b>
        <span>{text}</span>
      </span>
    );
    return (
      <Tooltip key={issue + (choice ?? '')} content={tr(detail).replace(/。|\. /g, end => end.trimEnd() + '\n').trim()}>
        {tip => (
          <button
            {...tip}
            type="button"
            role={role}
            aria-checked={checked}
            className={`compact-select-option trv-penalty-option${checked ? ' active' : ''}`}
            onKeyDown={event => { if (event.key === 'Escape' && tip['aria-describedby']) event.preventDefault(); }}
            onClick={() => onChange(toggleReviewIssue(value, issue, choice))}
          >
            {content}
            {checked && <Check size={15} className="trv-penalty-check" aria-hidden="true" />}
          </button>
        )}
      </Tooltip>
    );
  }

  return (
    <CompactSelect
      disabled={disabled}
      onOpenChange={next => { if (!next) setSubMenu('root'); }}
      className={[
        'trv-penalty-select',
        hasIssues && 'has-selection',
        isClear && 'is-clear',
        isInconclusive && 'is-inconclusive',
        className,
      ].filter(Boolean).join(' ')}
      popupClassName="trv-penalty-menu"
      showArrow
      label={triggerLabel}
      valueText={triggerText}
      ariaLabel={t('判罚与结论（判罚可多选）', 'Penalties and result (multi-select)')}
      items={[]}
      onChange={() => {}}
      panelContent={subMenu === 'earlyStop' ? (
        <div className="trv-penalty-groups" role="group" aria-label={tr(issues.earlyStop)}>
          <div className="trv-penalty-subhead">
            <button
              type="button"
              className="trv-penalty-back touch-target"
              aria-label={t('返回', 'Back')}
              onClick={() => setSubMenu('root')}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <strong className="trv-penalty-subhead-title">
              <span className="trv-penalty-code">{release.code}</span>
              <span>{tr(issues.earlyStop)}</span>
            </strong>
          </div>
          <div className="compact-select-options">
            {issueOption('earlyStop', release.penalty, 'radio')}
            {issueOption('earlyStop', release.exception, 'radio')}
          </div>
          <small className="trv-penalty-hint">{tr(release.condition)}</small>
        </div>
      ) : (
        <div className="trv-penalty-groups">
          <div className="trv-penalty-group" role="group" aria-label={t('结论', 'Result')}>
            <strong className="trv-penalty-group-label">{t('结论', 'Result')}</strong>
            <div className="compact-select-options">
              <button
                type="button"
                role="checkbox"
                aria-checked={isClear}
                className={`compact-select-option trv-penalty-option is-clear${isClear ? ' active' : ''}`}
                onClick={() => onChange(toggleReviewOutcome(value, 'clear'))}
              >
                <span className="trv-penalty-option-text">
                  <Check size={15} strokeWidth={2.5} className="trv-penalty-clear-icon" aria-hidden="true" />
                  <span>{t('正常', 'Normal')}</span>
                </span>
                {isClear && <Check size={15} className="trv-penalty-check" aria-hidden="true" />}
              </button>
              <button
                type="button"
                role="checkbox"
                aria-checked={isInconclusive}
                className={`compact-select-option trv-penalty-option is-inconclusive${isInconclusive ? ' active' : ''}`}
                onClick={() => onChange(toggleReviewOutcome(value, 'inconclusive'))}
              >
                <span className="trv-penalty-option-text">
                  <span aria-hidden="true">?</span>
                  <span>{t('未知', 'Unknown')}</span>
                </span>
                {isInconclusive && <Check size={15} className="trv-penalty-check" aria-hidden="true" />}
              </button>
            </div>
          </div>
          {issuePhases.map(({ label, items }) => (
            <div className="trv-penalty-group" key={label.en} role="group" aria-label={tr(label)}>
              <strong className="trv-penalty-group-label">{tr(label)}</strong>
              <div className="compact-select-options">
                {items.map(issue => issue === 'earlyStop' ? (
                  <button
                    key={issue}
                    type="button"
                    aria-haspopup="true"
                    className={`compact-select-option trv-penalty-option${hasEarlyStop ? ' active' : ''}`}
                    onClick={() => setSubMenu('earlyStop')}
                  >
                    <span className="trv-penalty-option-text">
                      <span className="trv-penalty-code">{release.code}</span>
                      {hasEarlyStop && <b>{earlyStopPenalty}</b>}
                      <span>{tr(issues.earlyStop)}</span>
                    </span>
                    <ChevronRight size={15} className="trv-penalty-chevron" aria-hidden="true" />
                  </button>
                ) : issueOption(issue))}
              </div>
            </div>
          ))}
          <div className="trv-penalty-group" role="group" aria-label={t('其他', 'Other')}>
            <strong className="trv-penalty-group-label">{t('其他', 'Other')}</strong>
            <div className="compact-select-options">
              {generalIssues.map(issue => issueOption(issue))}
            </div>
          </div>
        </div>
      )}
    />
  );
}
