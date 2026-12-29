import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUp, AtSign, Check, CornerUpLeft, UserRound, UsersRound, X } from 'lucide-react';
import type { Job, Member } from './contract.ts';
import { tr } from './local.ts';
import { Portrait } from './Panels.tsx';
import './floor-input.css';

export type QuestionDraft = { text: string; target?: string; quote?: string; attemptId?: string };

interface Props {
  seats: Job[];
  members: Map<string, Member>;
  draft: QuestionDraft;
  change: (d: QuestionDraft) => void;
  quoted?: Job;
  disabled: boolean;
  sending: boolean;
  extraSummary: boolean;
  focusKey: number;
  send: (d: QuestionDraft) => void;
}

const limit = 600;
const everyone = tr({ zh: '向全场发言', en: 'Ask everyone' });
const mention = tr({ zh: '选择先回答的人', en: 'Choose who answers first' });
const normalize = (s: string) => s.normalize('NFKC').toLowerCase().trim();

// Search in the original text field so composition, paste and caret position
// survive opening the picker. Remove only the query explicitly confirmed.
type Picker = { start: number; end: number; active?: string; all?: boolean };

// A pasted or typed leading mention may include spaces ("Cicero 2").
// Commit only one complete, unambiguous name followed by a separator.
function leadingMention(value: string, options: { id: string; name: string }[]) {
  const prefix = /^\s*[@＠]/.exec(value)?.[0];
  if (!prefix) return;
  const tail = value.slice(prefix.length);
  const names = options.map(({ id, name }) => ({ id, name: normalize(name) }));
  let hit: { id: string; rest: string } | undefined;
  for (const boundary of tail.matchAll(/[\s，,：:、]+/g)) {
    const name = normalize(tail.slice(0, boundary.index));
    const matches = names.filter((o) => o.name === name);
    if (matches.length === 1) hit = { id: matches[0].id, rest: tail.slice(boundary.index + boundary[0].length) };
    if (!names.some((o) => o.name.startsWith(name + ' '))) break;
  }
  if (hit && !names.some((o) => o.name.startsWith(tail.normalize('NFKC').toLowerCase()))) return hit;
}

export function FloorInput({
  seats,
  members,
  draft,
  change,
  quoted,
  disabled,
  sending,
  extraSummary,
  focusKey,
  send,
}: Props) {
  const input = useRef<HTMLTextAreaElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const activeRow = useRef<HTMLButtonElement>(null);
  const caret = useRef<number | null>(null);
  const [picker, pick] = useState<Picker | null>(null);
  const open = !!picker;
  const id = useId();
  const { text, target, quote } = draft;
  const options = seats.map((s) => ({
    id: s.id,
    name: s.discussion!.speaker,
    member: members.get(s.employeeId ?? s.delegate ?? s.threadId!),
  }));
  const selected = options.find((o) => o.id === target);
  const query = picker && !picker.all ? normalize(text.slice(picker.start, picker.end).replace(/^[@＠]/, '')) : '';
  const matches = options.filter((o) => normalize(o.name).includes(query));
  if (!query) matches.push({ id: '', name: everyone, member: undefined });
  const exact = matches.filter((o) => normalize(o.name) === query);
  const chosen = picker?.active ?? (exact.length === 1 ? exact[0].id : undefined);
  const active = matches.length === 1 ? 0 : matches.findIndex((o) => o.id === chosen);
  const unresolved = /^\s*[@＠]/.test(text);
  const canSend =
    !disabled &&
    !sending &&
    !open &&
    !unresolved &&
    !!text.trim() &&
    text.length <= limit &&
    (!target || !!selected) &&
    (!quote || quoted?.id === quote);

  useLayoutEffect(() => {
    if (!focusKey) return;
    pick(null);
    input.current?.focus({ preventScroll: true });
  }, [focusKey]);
  useLayoutEffect(() => {
    if (caret.current === null) return;
    input.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [draft, picker]);
  // The dialog clips overflowing children. A quote and a multiline draft
  // both change the amount of room available above this field.
  useLayoutEffect(() => {
    const list = menu.current;
    const panel = list?.closest('.panel');
    if (!list || !panel) return;
    const anchor = list.parentElement!;
    const fit = () => {
      const room = anchor.getBoundingClientRect().top - panel.getBoundingClientRect().top;
      list.style.setProperty('--floor-space', Math.max(0, room - 14) + 'px');
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(anchor);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [open]);
  useLayoutEffect(() => {
    activeRow.current?.scrollIntoView({ block: 'nearest' });
  }, [active, query]);

  function choose(next?: string) {
    const value = picker ? text.slice(0, picker.start) + text.slice(picker.end) : text;
    caret.current = picker?.start ?? input.current!.selectionStart;
    change({ text: value, target: next, quote: next && next === target ? quote : undefined });
    pick(null);
    input.current?.focus({ preventScroll: true });
  }

  function edit(field: HTMLTextAreaElement, composing = false) {
    const value = field.value;
    const end = field.selectionStart;
    const named = !composing && leadingMention(value, options);
    if (named) {
      caret.current = Math.max(0, end - (value.length - named.rest.length));
      change({ text: named.rest, target: named.id, quote: named.id === target ? quote : undefined });
      pick(null);
      return;
    }
    change({ ...draft, text: value });
    // An email address or an @ embedded in an identifier is ordinary text.
    const token = /(?:^|[^a-zA-Z0-9_.+%-])([@＠][^\s@＠]*)$/.exec(value.slice(0, end))?.[1];
    if (token && text[end - token.length] !== token[0]) {
      pick({ start: end - token.length, end });
    } else if (picker) {
      const { start } = picker;
      const sameRange =
        end > start && value.slice(0, start) === text.slice(0, start) && value.slice(end) === text.slice(picker.end);
      pick(sameRange ? { start, end } : null);
    }
  }

  function keys(e: KeyboardEvent) {
    const composing = e.nativeEvent.isComposing || e.keyCode === 229;
    if (e.key === 'Escape' && (picker || composing)) {
      e.stopPropagation();
      if (!composing) {
        e.preventDefault();
        pick(null);
      }
      return;
    }
    if (composing || e.target !== input.current) return;
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (canSend && !e.repeat) send(draft);
      return;
    }
    if (!picker || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = matches.length;
      const next = e.key === 'ArrowDown' ? active + 1 : active < 0 ? n - 1 : active - 1;
      if (n) pick({ ...picker, active: matches[(next + n) % n].id });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (matches[active] && !e.repeat) choose(matches[active].id || undefined);
    } else if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Tab'].includes(e.key)) {
      pick(null);
    }
  }

  const count = seats.length;
  const cost = extraSummary
    ? tr({ zh: `新增 ${count} 次发言和 1 次总结`, en: `Adds ${count} replies and a summary` })
    : tr({ zh: `新增 ${count} 次发言`, en: `Adds ${count} replies` });
  const audience =
    unresolved && !open
      ? tr({ zh: '请点 @ 确认姓名，或删掉开头的 @', en: 'Pick a speaker with @ or remove the leading @' })
      : target
        ? tr({ zh: '全员可见，点名先答，其他人跟进', en: 'Visible to all. Your pick replies first.' })
        : tr({ zh: '全员可见', en: 'Visible to everyone' });
  const placeholder = picker
    ? tr({ zh: '输入姓名筛选', en: 'Type a name' })
    : target
      ? tr({ zh: '继续追问…', en: 'Ask a follow-up…' })
      : tr({ zh: '向全场发言，或用 @ 点名', en: 'Ask everyone or use @' });

  return (
    <div
      className="floor-input"
      onKeyDown={keys}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) pick(null);
      }}
    >
      {picker && (
        <div
          className="floor-picker"
          ref={menu}
          data-site-surface="popover"
          role="listbox"
          id={id}
          aria-label={mention}
        >
          {matches.map((o, i) => (
            <button
              key={o.id}
              id={id + '-' + i}
              type="button"
              role="option"
              tabIndex={-1}
              ref={i === active ? activeRow : undefined}
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(o.id || undefined)}
            >
              {o.member ? <Portrait member={o.member} /> : o.id ? <UserRound size={18} /> : <UsersRound size={18} />}
              <span>{o.name}</span>
              {o.id === (target ?? '') && <Check size={15} />}
            </button>
          ))}
          {!matches.length && <p>{tr({ zh: '找不到这位参会者', en: 'No matching participant' })}</p>}
        </div>
      )}
      {(target || quote) && (
        <div className="floor-context">
          {target && (
            <button
              type="button"
              className="floor-recipient touch-target"
              disabled={sending}
              aria-label={tr({ zh: '取消点名，向全场发言', en: 'Remove mention and ask everyone' })}
              onClick={() => {
                pick(null);
                change({ text });
                input.current?.focus({ preventScroll: true });
              }}
            >
              {selected?.member && <Portrait member={selected.member} />}
              <span>@{selected?.name ?? tr({ zh: '参会者不可用', en: 'Unavailable' })}</span>
              <X size={13} />
            </button>
          )}
          {quote && (
            <button
              type="button"
              className="floor-quote touch-target"
              disabled={sending}
              aria-label={tr({ zh: '取消引用', en: 'Remove quote' })}
              onClick={() => {
                pick(null);
                change({ text, target });
                input.current?.focus({ preventScroll: true });
              }}
            >
              <CornerUpLeft size={13} />
              <span>{quoted?.answer || tr({ zh: '原发言不可用', en: 'Original reply unavailable' })}</span>
              <X size={13} />
            </button>
          )}
        </div>
      )}
      <div className="floor-compose">
        <button
          className="round touch-target"
          type="button"
          aria-label={mention}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={picker ? id : undefined}
          disabled={sending}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            const field = input.current!;
            const end = field.selectionEnd;
            const token = /^\s*[@＠][^\s，,：:、]*[\s，,：:、]*/.exec(text);
            pick(picker ? null : token ? { start: 0, end: token[0].length, all: true } : { start: end, end });
            field.focus({ preventScroll: true });
            field.setSelectionRange(end, end);
          }}
        >
          <AtSign size={18} />
        </button>
        <textarea
          rows={1}
          ref={input}
          value={text}
          maxLength={limit}
          readOnly={sending}
          aria-label={tr({ zh: '会中发言', en: 'Message the meeting' })}
          aria-describedby={id + '-note'}
          aria-autocomplete="list"
          aria-controls={picker ? id : undefined}
          aria-activedescendant={picker && active >= 0 ? id + '-' + active : undefined}
          placeholder={placeholder}
          onChange={(e) => edit(e.currentTarget, (e.nativeEvent as InputEvent).isComposing)}
          onCompositionEnd={(e) => edit(e.currentTarget)}
          onClick={() => pick(null)}
        />
        <button
          type="button"
          className="action primary"
          aria-keyshortcuts="Meta+Enter Control+Enter"
          disabled={!canSend}
          onClick={() => send(draft)}
        >
          <ArrowUp size={16} />
          {sending ? tr({ zh: '发送中', en: 'Sending' }) : tr({ zh: '发送', en: 'Send' })}
        </button>
      </div>
      <div className="floor-note" id={id + '-note'}>
        <span>{audience}</span>
        <span>{cost}</span>
        {text.length >= limit - 60 && <code>{text.length + '/' + limit}</code>}
      </div>
    </div>
  );
}
