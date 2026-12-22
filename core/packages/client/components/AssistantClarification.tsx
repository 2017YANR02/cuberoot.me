'use client';

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowUp, Check, Pencil, X } from '@app-foundation/icons/lucide';
import { SITE_ASSISTANT_QUESTION_MAX_LENGTH, type AssistantAnswer } from '@cuberoot/shared/site-assistant';
import { tr } from '@/i18n/tr';

type Choices = NonNullable<AssistantAnswer['clarificationOptions']>;

interface Props {
  prompt: ReactNode;
  choices: Choices;
  disabled: boolean;
  authLabel?: string;
  onReply: (question: string) => Promise<boolean>;
}

export function AssistantClarification({ prompt, choices, disabled, authLabel, onReply }: Props) {
  const promptId = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  // Keep partially entered details when switching between a choice and a free reply.
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [sent, setSent] = useState(false);
  const choice = selected === null ? undefined : choices[selected];
  const slot = selected ?? -1;
  const prefix = choice?.placeholder ? choice.reply : '';
  const value = drafts[slot] ?? (choice && !choice.placeholder ? choice.reply : '');
  const placeholder = choice?.placeholder || choice?.label || tr({ zh: '自行输入', en: 'Type my answer' });
  const locked = disabled || sent;
  const canSend = !locked && !!value.trim() && (prefix + value).trim().length <= SITE_ASSISTANT_QUESTION_MAX_LENGTH;

  useLayoutEffect(() => {
    const input = field.current;
    const log = input?.closest('.site-assistant-messages');
    if (!input || !log || typeof ResizeObserver === 'undefined') return;
    // The mobile keyboard changes the visible conversation height after focus.
    const observer = new ResizeObserver(() => {
      if (document.activeElement === input) input.scrollIntoView({ block: 'nearest' });
    });
    observer.observe(log);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const input = field.current;
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = input.scrollHeight + 'px';
    if (document.activeElement === input) input.scrollIntoView?.({ block: 'nearest' });
  }, [value, selected]);

  const select = (index: number | null) => {
    setSelected(index);
    field.current?.focus();
  };

  const send = async (question: string) => {
    if (!locked && await onReply(question.trim())) setSent(true);
  };

  return (
    <div className="site-assistant-clarification" data-site-surface="panel" role="group"
      aria-label={tr({ zh: '补充问题', en: 'Clarify your question' })} aria-describedby={promptId}>
      <div className="site-assistant-clarification-prompt" id={promptId}>{prompt}</div>
      <div className="site-assistant-clarification-body" data-sent={sent} inert={sent}>
        <div className="site-assistant-clarification-options" onKeyDown={event => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          if (event.target === field.current && (value || event.nativeEvent.isComposing || event.keyCode === 229)) return;
          const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('.site-assistant-choice, textarea'));
          const current = items.indexOf(event.target as HTMLElement);
          if (current < 0) return;
          event.preventDefault();
          const step = event.key === 'ArrowDown' ? 1 : -1;
          items[(current + step + items.length) % items.length].focus();
        }}>
          {choices.map((option, index) => (
            <button key={index} className="site-assistant-choice" type="button" disabled={locked}
              aria-pressed={option.compose || authLabel ? selected === index : undefined}
              onClick={() => option.compose || authLabel ? select(selected === index ? null : index) : void send(option.reply)}>
              <span className="site-assistant-choice-number" aria-hidden="true">{index + 1}</span>
              <span className="site-assistant-choice-copy">
                <span className="site-assistant-choice-title">{option.label}
                  {option.recommended && <span className="site-assistant-recommended">{tr({ zh: '推荐', en: 'Recommended' })}</span>}
                </span>
                {option.description && <span className="site-assistant-choice-detail">{option.description}</span>}
              </span>
              {selected === index ? <Check size={17} aria-hidden="true"/> : option.compose || authLabel
                ? <Pencil size={15} aria-hidden="true" className="site-assistant-choice-arrow"/>
                : <ArrowRight size={17} aria-hidden="true" className="site-assistant-choice-arrow"/>}
            </button>
          ))}
          <form className="site-assistant-choice-custom" onSubmit={event => {
            event.preventDefault();
            if (canSend) void send(prefix + value.trim());
          }}>
            {choice ? <button type="button" className="site-assistant-choice-clear" disabled={locked}
              aria-label={tr({ zh: '返回自行输入', en: 'Return to free reply' })} onClick={() => select(null)}>
              <X size={16} aria-hidden="true"/>
            </button> : <label htmlFor={promptId + '-reply'}><Pencil size={16} aria-hidden="true"/></label>}
            <textarea ref={field} id={promptId + '-reply'} rows={1} autoComplete="off" className="site-assistant-draft"
              aria-label={placeholder} placeholder={placeholder} aria-describedby={promptId}
              value={value} readOnly={locked} maxLength={SITE_ASSISTANT_QUESTION_MAX_LENGTH - prefix.length}
              onChange={event => setDrafts({ ...drafts, [slot]: event.target.value })}
              onKeyDown={event => {
                if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                if (event.key === 'Escape') {
                  event.preventDefault();
                  event.stopPropagation();
                  event.currentTarget.blur();
                } else if (event.key === 'Enter' && !event.shiftKey && !window.matchMedia?.('(pointer: coarse)').matches) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}/>
            <button className={`site-assistant-action site-assistant-send${authLabel ? ' site-assistant-text-send' : ''}`} type="submit" disabled={!canSend}
              aria-label={authLabel ?? tr({ zh: '发送补充回答', en: 'Send clarification' })}>
              {authLabel ?? <ArrowUp size={19} aria-hidden="true"/>}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
