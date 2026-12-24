'use client';

import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import type { A6cPenalty, ReportFacts } from '@cuberoot/shared/timing-review';
import { CompactSelect } from '@/components/CompactSelect';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { tr, useLang } from '@/i18n/tr';
import {
  generalIssues,
  issuePhases,
  issues,
  ruleHref,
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
  const lang = useLang();
  const [subMenu, setSubMenu] = useState<'root' | 'earlyStop'>('root');
  const table = rulesFor(value.date);
  const undecided = t('待定', 'TBD');
  const release = table.earlyStop;
  const isInconclusive = !value.issues.length && value.state === 'inconclusive';
  const isClear = !value.issues.length && !isInconclusive;

  const selectedItems = [
    ...issuePhases.flatMap(({ items }) => items),
    ...generalIssues,
  ].filter(issue => value.issues.includes(issue)).map(issue => {
    const { code, penalty } = table[issue];
    const isA6c = issue === 'earlyStop';
    const pickedPenalty = isA6c ? (value.a6cPenalty ?? release.penalty) : (penalty ?? undecided);
    const label = tr(isA6c && pickedPenalty === release.exception ? release.exceptionLabel : issues[issue]);
    return {
      issue,
      code,
      penalty: pickedPenalty,
      label,
      text: [code, pickedPenalty, label].filter(Boolean).join(' '),
    };
  });

  const hasIssues = selectedItems.length > 0;
  const triggerText = isInconclusive
    ? t('未知', 'Unknown')
    : hasIssues
      ? t('添加', 'Add')
      : t('正常', 'Normal');

  const triggerLabel = hasIssues ? (
    <Plus size={18} strokeWidth={2} aria-hidden="true" />
  ) : (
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
    <div className={`trv-penalty-picker${className ? ` ${className}` : ''}`}>
      {selectedItems.map(item => {
        const href = ruleHref(item.code, lang);
        return (
        <span key={item.issue} className="trv-penalty-chip">
          <span className="trv-penalty-chip-text">
            {item.code && (href ? (
              <a
                className="trv-penalty-chip-code trv-penalty-chip-link"
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t(`查看 WCA 规则 ${item.code}`, `Open WCA Regulation ${item.code}`)}
              >
                {item.code}
              </a>
            ) : (
              <span className="trv-penalty-chip-code">{item.code}</span>
            ))}
            <b>{item.penalty}</b>
            <span>{item.label}</span>
          </span>
          <button
            type="button"
            className="trv-penalty-chip-remove touch-target"
            disabled={disabled}
            aria-label={t('移除 ', 'Remove ') + item.text}
            onClick={() => onChange(toggleReviewIssue(value, item.issue, item.issue === 'earlyStop' ? value.a6cPenalty : undefined))}
          >
            <X size={13} strokeWidth={2.25} aria-hidden="true" />
          </button>
        </span>
        );
      })}
      <CompactSelect
        disabled={disabled}
        onOpenChange={next => { if (!next) setSubMenu('root'); }}
        className={[
          'trv-penalty-select',
          hasIssues && 'is-add',
          isClear && 'is-clear',
          isInconclusive && 'is-inconclusive',
        ].filter(Boolean).join(' ')}
        popupClassName="trv-penalty-menu"
        showArrow={!hasIssues}
        label={triggerLabel}
        valueText={hasIssues ? selectedItems.map(item => item.text).join(t('、', ', ')) : triggerText}
        ariaLabel={hasIssues ? t('添加判罚（可多选）', 'Add penalty (multi-select)') : t('判罚与结论（判罚可多选）', 'Penalties and result (multi-select)')}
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
                  role="radio"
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
                  role="radio"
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
    </div>
  );
}
