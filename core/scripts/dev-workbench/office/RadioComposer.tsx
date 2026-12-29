import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUp, Check, ChevronDown, CornerUpLeft, LockKeyhole, UsersRound, X } from 'lucide-react';
import { explain, tr } from './local.ts';
import type { RadioMessage, RadioPost, RadioRoom } from './radio-model.ts';
import './radio-composer.css';

type Props = {
  room: RadioRoom;
  quote?: RadioMessage;
  clearQuote: (previous?: RadioMessage) => void;
  send: (post: RadioPost, nonce: string) => Promise<void>;
};
type Audience = Pick<RadioPost, 'to' | 'mention'>;
type Change = { next: Audience; replacement?: RadioMessage; body: string; original: string };
type Picker = { start: number; end: number; active?: string; browse?: boolean };
const limit = 800;
const everyone = tr({ zh: '全体', en: 'Everyone' });
const visible = tr({ zh: '全员可见', en: 'Public' });
const directLabel = tr({ zh: '单独发送', en: 'Direct' });
const normalize = (value: string) => value.normalize('NFKC').trim().toLowerCase();

function audienceFor(id: string, direct: boolean): Audience {
  if (id === 'all' || direct) return { to: id };
  return { to: 'all', mention: id };
}

// The host can see every exchange. A private quote can only go back to a participant.
function canQuote(message: RadioMessage, to: string) {
  return message.to === 'all' || (to !== 'all' && (message.from === to || message.to === to));
}

export function RadioComposer(props: Props) {
  return <Composer key={props.room.id} {...props} />;
}

function Composer({ room, quote: requested, clearQuote, send }: Props) {
  const uid = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const caret = useRef<number | null>(null);
  const composing = useRef(false);
  const compositionEnd = useRef(-Infinity);
  const pending = useRef(false);
  const attempt = useRef<{ payload: string; nonce: string } | null>(null);
  const currentQuote = useRef(requested?.id);
  const [quote, setQuote] = useState<RadioMessage>();
  const [change, setChange] = useState<Change>();
  const cancel = useRef<HTMLButtonElement>(null);
  const [text, setText] = useState('');
  const [audience, setAudience] = useState<Audience>({ to: 'all' });
  const [picker, setPicker] = useState<Picker | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const direct = audience.to !== 'all';
  const target = audience.mention ?? audience.to;
  const people = room.seats.map(({ id, name, role, state, endedAt }) => ({
    id,
    name,
    role,
    aliases: [normalize(name), id],
    available: !endedAt && state !== 'failed',
  }));
  const options = [
    {
      id: 'all',
      name: everyone,
      role: visible,
      aliases: ['全体', '全员', '所有人', 'everyone', 'all'],
      available: people.some((o) => o.available),
    },
    ...people,
  ];
  const selected = options.find((o) => o.id === target);
  const query = picker && !picker.browse ? normalize(text.slice(picker.start + 1, picker.end)) : '';
  const matches = options.filter(
    (o) => o.available && (o.aliases.some((name) => name.includes(query)) || normalize(o.role).includes(query))
  );
  const exact = matches.find((o) => o.aliases.includes(query));
  const activeId = matches.find((o) => o.id === picker?.active)?.id ?? exact?.id ?? matches[0]?.id;
  const active = matches.findIndex((o) => o.id === activeId);
  const open = !!picker && room.status === 'live';
  const disabled = sending || !!change || room.status !== 'live';
  const unresolved = /^\s*[@＠]/.test(text);
  const canSend =
    !disabled &&
    !open &&
    !unresolved &&
    selected?.available &&
    !!text.trim() &&
    text.length <= limit &&
    (!quote || canQuote(quote, audience.to));
  const focus = () => field.current?.focus({ preventScroll: true });

  // Polling replaces message objects. Only a new quote should retarget the draft.
  useLayoutEffect(() => {
    currentQuote.current = requested?.id;
    if (sending) return;
    if (requested?.id === quote?.id) {
      if (change?.replacement) setChange(undefined);
      return;
    }
    setError('');
    if (!requested) {
      setChange(undefined);
      setQuote(undefined);
      return;
    }
    const id = requested.from === 'host' ? (requested.mention ?? requested.to) : requested.from;
    address(id, requested.to !== 'all', text, requested);
  }, [requested?.id, sending]);

  useLayoutEffect(() => {
    if (change) cancel.current?.focus();
  }, [change]);

  useLayoutEffect(() => {
    if (caret.current === null) return;
    field.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [text, picker]);

  useLayoutEffect(() => {
    const menu = list.current;
    if (!menu) return;
    const anchor = menu.parentElement!;
    const panel = anchor.closest('.panel') ?? document.documentElement;
    const fit = () => {
      const space = anchor.getBoundingClientRect().top - Math.max(0, panel.getBoundingClientRect().top);
      const height = Math.max(0, space - 12) + 'px';
      if (menu.style.getPropertyValue('--compose-space') !== height) menu.style.setProperty('--compose-space', height);
    };
    const observer = new ResizeObserver(fit);
    observer.observe(panel);
    observer.observe(anchor);
    fit();
    return () => observer.disconnect();
  }, [open]);
  useLayoutEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active, query, activeId]);

  function address(id: string, privateMessage = direct, body = text, replacement?: RadioMessage) {
    const next = audienceFor(id, privateMessage);
    setPicker(null);
    // A picker token is routing input. A pasted replacement may have overwritten
    // an existing draft, which Cancel must be able to restore.
    const original = picker ? body : text;
    const request = { next, replacement, body, original: original || body };
    const redirect = target !== id || (direct && next.to === 'all');
    if (target !== 'all' && redirect && (quote || original.trim())) {
      setText(body);
      setChange(request);
      return;
    }
    apply(request);
  }

  function apply({ next, replacement, body }: Change) {
    setChange(undefined);
    setText(body);
    if (replacement) {
      setQuote(replacement);
      setNotice('');
    } else if (quote && !canQuote(quote, next.to)) {
      setQuote(undefined);
      clearQuote();
      setNotice(tr({ zh: '收件人已更改，已移除单独消息的引用。', en: 'Recipient changed. Private quote removed.' }));
    }
    setAudience(next);
    setError('');
    focus();
  }

  function keepRecipient() {
    if (!change) return;
    if (change.replacement) clearQuote(quote);
    setText(change.original);
    setChange(undefined);
    focus();
  }

  function choose(id: string) {
    if (!picker || disabled || composing.current) return;
    caret.current = picker.start;
    address(id, direct, text.slice(0, picker.start) + text.slice(picker.end));
  }

  function edit(input: HTMLTextAreaElement, inProgress = false) {
    const value = input.value;
    const end = input.selectionStart;
    setError('');
    setText(value);
    if (inProgress || composing.current) return;
    // Match a complete leading name on space or paste, including names with spaces.
    // Ambiguous names always require a choice from the list.
    const leading = /^\s*[@＠]/.exec(value)?.[0];
    if (leading) {
      const tail = value.slice(leading.length);
      for (const split of tail.matchAll(/[\s,，:：、]+/g)) {
        const name = normalize(tail.slice(0, split.index));
        const hits = options.filter((o) => o.aliases.includes(name));
        if (options.some((o) => normalize(o.name).startsWith(name + ' '))) continue;
        if (hits.length === 1) {
          const offset = leading.length + split.index + split[0].length;
          caret.current = Math.max(0, end - offset);
          address(hits[0].id, direct, value.slice(offset));
          return;
        }
        break;
      }
    }
    const token = /(?:^|[^a-zA-Z0-9_.+%-])([@＠][^@＠\s]*)$/.exec(value.slice(0, end))?.[1];
    if (token) setPicker({ start: end - token.length, end });
    else if (leading && options.some((o) => normalize(o.name).startsWith(normalize(value.slice(leading.length, end)))))
      setPicker({ start: leading.length - 1, end });
    else setPicker(null);
  }

  async function submit() {
    if (!canSend || pending.current || composing.current) return;
    const post: RadioPost = { ...audience, text: text.trim(), ...(quote && { replyTo: quote.id }) };
    const payload = JSON.stringify(post);
    pending.current = true;
    setSending(true);
    setError('');
    try {
      if (attempt.current?.payload !== payload) attempt.current = { payload, nonce: crypto.randomUUID() };
      await send(post, attempt.current.nonce);
      attempt.current = null;
      if (!field.current) return;
      setText('');
      setNotice('');
      if (currentQuote.current === quote?.id) {
        if (quote) {
          setQuote(undefined);
          clearQuote();
        }
        // A public mention belongs to this post. Keep a direct conversation private.
        if (audience.mention) setAudience({ to: 'all' });
      }
      focus();
    } catch (err) {
      setError(explain(err));
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  function keys(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (change) return;
    const { key } = event;
    // WebKit may finish composition just before dispatching the confirming Enter.
    if (key === 'Enter' && !event.shiftKey && performance.now() - compositionEnd.current < 50) {
      event.preventDefault();
      return;
    }
    if (picker) {
      if (key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setPicker(null);
      } else if (key === 'ArrowUp' || key === 'ArrowDown') {
        event.preventDefault();
        const n = matches.length;
        if (n) {
          const next = (active + (key === 'ArrowUp' ? -1 : 1) + n) % n;
          setPicker({ ...picker, active: matches[next].id });
        }
      } else if (key === 'Enter' || (key === 'Tab' && matches[active] && !event.shiftKey)) {
        event.preventDefault();
        if (!event.repeat && matches[active]) choose(matches[active].id);
      } else if (['Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) setPicker(null);
      return;
    }
    if (key === 'Enter' && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      if (!event.repeat) void submit();
    }
  }

  const pickerLabel = tr({ zh: '选择收件人', en: 'Choose recipient' });
  const newTarget = change?.next.mention ?? change?.next.to;
  const newName = options.find((o) => o.id === newTarget)?.name ?? newTarget;
  const confirmation =
    change &&
    (change.next.to !== 'all'
      ? tr({ zh: '改为单独发给 @' + newName + '？', en: 'Switch to a direct message to @' + newName + '?' })
      : change.next.mention
        ? tr({
            zh: '改为在频道里 @' + newName + '？全员可见。',
            en: 'Mention @' + newName + ' in the channel? Everyone will see this.',
          })
        : tr({ zh: '改发给全体？', en: 'Switch to a message to everyone?' }));
  const placeholder =
    room.status !== 'live'
      ? tr({ zh: '会议进行时可发言', en: 'Messaging is available during a live meeting' })
      : direct
        ? tr({ zh: '写一条单独消息…', en: 'Write a direct message…' })
        : audience.mention
          ? tr({ zh: '在频道中发言，全员可见', en: 'Write a message everyone can see' })
          : tr({ zh: '向全体发言，输入 @ 点名', en: 'Message everyone or type @ to mention someone' });
  const author =
    quote?.from === 'host' ? tr({ zh: '你', en: 'You' }) : room.seats.find((s) => s.id === quote?.from)?.name;
  const warning =
    !selected?.available && room.status === 'live'
      ? tr({ zh: '当前收件人无法接收消息，请重新选择。', en: 'Recipient unavailable. Choose another recipient.' })
      : text.length > limit
        ? tr({ zh: '消息最多 800 字', en: 'Limit of 800 characters' })
        : unresolved && !open
          ? tr({ zh: '请先选择收件人，或删除开头的 @', en: 'Choose a recipient or remove the leading @' })
          : notice;

  return (
    <div
      className="radio-compose"
      onKeyDown={(e) => {
        if (change && e.key === 'Escape' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
          e.preventDefault();
          e.stopPropagation();
          keepRecipient();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPicker(null);
      }}
    >
      {open && (
        <div
          className="radio-compose-list"
          role="listbox"
          data-site-surface="popover"
          ref={list}
          id={uid}
          aria-label={pickerLabel}
        >
          {matches.map((option, index) => (
            <button
              key={option.id}
              type="button"
              role="option"
              id={uid + '-' + index}
              aria-selected={active === index}
              tabIndex={-1}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(option.id)}
            >
              <i aria-hidden="true">{option.id === 'all' ? <UsersRound size={16} /> : option.id.toUpperCase()}</i>
              <b>@{option.name}</b>
              <span>{option.role}</span>
              {option.id === target && <Check size={15} />}
            </button>
          ))}
          {!matches.length && <p role="status">{tr({ zh: '没有匹配的参会者', en: 'No matching participants' })}</p>}
        </div>
      )}
      {quote && (
        <div className="radio-compose-quote">
          <CornerUpLeft size={14} />
          <b>
            #{quote.id} {author}
          </b>
          <span>{quote.text}</span>
          <button
            type="button"
            className="touch-target"
            disabled={disabled}
            aria-label={tr({ zh: '取消引用', en: 'Remove quote' })}
            onClick={() => {
              setQuote(undefined);
              clearQuote();
              focus();
            }}
          >
            <X size={15} />
          </button>
        </div>
      )}
      <textarea
        ref={field}
        rows={1}
        value={text}
        placeholder={placeholder}
        aria-label={tr({ zh: '主持人发言', en: 'Host message' })}
        aria-describedby={uid + '-recipient ' + uid + '-hint ' + uid + '-status'}
        aria-invalid={text.length > limit || (unresolved && !open)}
        aria-keyshortcuts="Enter Meta+Enter Control+Enter"
        aria-autocomplete="list"
        aria-controls={open ? uid : undefined}
        aria-activedescendant={open && active >= 0 ? uid + '-' + active : undefined}
        disabled={room.status !== 'live'}
        readOnly={sending || !!change}
        onKeyDown={keys}
        onChange={(e) => edit(e.currentTarget, (e.nativeEvent as InputEvent).isComposing)}
        onCompositionStart={() => {
          composing.current = true;
        }}
        onCompositionEnd={(e) => {
          composing.current = false;
          compositionEnd.current = performance.now();
          edit(e.currentTarget);
        }}
        onClick={() => setPicker(null)}
      />
      {change && (
        <div className="radio-compose-confirm" role="alertdialog" aria-labelledby={uid + '-confirm'}>
          <p id={uid + '-confirm'}>
            {confirmation}
            {quote &&
              !change.replacement &&
              !canQuote(quote, change.next.to) &&
              tr({ zh: '原单独消息的引用将移除。', en: ' The private quote will be removed.' })}
          </p>
          <div>
            <button type="button" ref={cancel} className="plain" onClick={keepRecipient}>
              {tr({ zh: '取消', en: 'Cancel' })}
            </button>
            <button
              type="button"
              className="action secondary"
              disabled={room.status !== 'live'}
              onClick={() => apply(change)}
            >
              {tr({ zh: '确认更改', en: 'Change recipient' })}
            </button>
          </div>
        </div>
      )}
      <div className="radio-compose-tools">
        <span id={uid + '-recipient'} className="radio-compose-context" aria-live="polite">
          {direct ? directLabel : visible} @{selected?.name ?? target}
          {quote && tr({ zh: '，回复 ' + author + ' #' + quote.id, en: ', replying to ' + author + ' #' + quote.id })}
        </span>
        <button
          type="button"
          className="radio-compose-target"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? uid : undefined}
          aria-label={pickerLabel + ' @' + (selected?.name ?? target)}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            const end = field.current!.selectionEnd;
            const prefix = /^\s*[@＠][^\s,，:：、]*[\s,，:：、]*/.exec(text);
            setPicker(
              open ? null : { start: prefix ? 0 : end, end: prefix?.[0].length ?? end, browse: true, active: target }
            );
            focus();
          }}
        >
          <span>@{selected?.name ?? target}</span>
          <ChevronDown size={13} />
        </button>
        {target !== 'all' && (
          <label className="radio-compose-scope" data-direct={direct}>
            {direct ? <LockKeyhole size={13} /> : <UsersRound size={14} />}
            <select
              aria-label={tr({ zh: '消息可见范围', en: 'Message visibility' })}
              disabled={disabled}
              value={direct ? 'direct' : 'channel'}
              onChange={(e) => address(target, e.target.value === 'direct')}
            >
              <option value="channel">{visible}</option>
              <option value="direct">{directLabel}</option>
            </select>
            <ChevronDown size={12} />
          </label>
        )}
        <span id={uid + '-hint'} className="radio-compose-hint">
          {open
            ? tr({ zh: '↑↓ 选择  Enter 确认', en: '↑↓ choose  Enter select' })
            : tr({ zh: 'Enter 发送  Shift Enter 换行', en: 'Enter send  Shift Enter new line' })}
        </span>
        {text.length >= limit - 80 && (
          <span className="radio-compose-count" data-over={text.length > limit}>
            {text.length}/{limit}
          </span>
        )}
        <button className="action primary" type="button" disabled={!canSend} onClick={() => void submit()}>
          <ArrowUp size={15} />
          {sending
            ? tr({ zh: '发送中', en: 'Sending' })
            : error
              ? tr({ zh: '重试', en: 'Retry' })
              : tr({ zh: '发送', en: 'Send' })}
        </button>
      </div>
      <div className="radio-compose-status" id={uid + '-status'} aria-live="polite">
        {warning && <p>{warning}</p>}
        {error && (
          <p role="alert">
            {tr({ zh: '发送失败，草稿已保留。', en: 'Send failed. Draft kept. ' })}
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
