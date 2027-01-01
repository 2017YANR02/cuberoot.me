import { useEffect, useId, useMemo, useState, type RefObject } from 'react';
import { CHAT_MENTION_LIMIT, type ChatMention } from '@cuberoot/shared/forum';
import { searchFriendUsers, type FriendSearchUser } from '@/lib/friends-api';
import { displayCuberName } from '@/lib/cuber-name-display';
import { useT } from '@/hooks/useT';
import type { ChatCompetition } from './chat-results';
import type { ChatMessage } from './CompetitionChat';

type Candidate = { name: string; meta: string; key: string; target: { userId: string } | { person: string } };

interface Props {
  input: RefObject<HTMLInputElement | null>;
  draft: string;
  mentions: ChatMention[];
  change: (text: string, mentions: ChatMention[]) => void;
  pending: boolean;
  data: ChatCompetition;
  messages: ChatMessage[];
  round: string;
  preview: boolean;
  isZh: boolean;
  open: boolean;
}

// Shift intact spans across the edited range. Editing the name turns it back into plain text.
function keepMentions(old: string, text: string, mentions: ChatMention[]) {
  let from = 0, suffix = 0;
  while (from < old.length && old[from] === text[from]) from++;
  while (suffix < Math.min(old.length, text.length) - from && old.at(-1 - suffix) === text.at(-1 - suffix)) suffix++;
  return mentions.flatMap(m => {
    if (m.start + 1 + m.name.length <= from) return [m];
    if (m.start >= old.length - suffix) return [{ ...m, start: m.start + text.length - old.length }];
    return [];
  });
}

export function ChatInput({ input, draft, mentions, change, pending, data, messages, round, preview, isZh, open }: Props) {
  const t = useT();
  const list = useId();
  const [trigger, setTrigger] = useState<{ start: number; query: string }>();
  const [index, setIndex] = useState(0);
  const [remote, setRemote] = useState<FriendSearchUser[]>([]);
  const query = trigger?.query.toLowerCase() ?? '';
  useEffect(() => {
    setRemote([]);
    if (preview || (query.length < 2 && !/^\d+$/.test(query))) return;
    let active = true;
    const timer = setTimeout(() => {
      void searchFriendUsers(query).then(rows => { if (active) setRemote(rows); }).catch(() => {});
    }, 230);
    return () => { active = false; clearTimeout(timer); };
  }, [preview, query]);
  useEffect(() => { if (!open || !draft) setTrigger(undefined); }, [open, draft]);

  const options = useMemo(() => {
    if (!trigger) return [];
    const users = new Map<string, Candidate>();
    const players: Candidate[] = [];
    const matches = (name: string, id: string) => !query || name.toLowerCase().includes(query) || id.toLowerCase().includes(query);
    function addUser(id: string, name: string | null, wca?: string | null) {
      if (!name || id === 'demo' || users.has(id) || !matches(name, wca || '') && id !== query) return;
      users.set(id, { name: displayCuberName(name, isZh), key: 'u' + id, target: { userId: id },
        meta: t('用户', 'User') + (preview ? '' : '  ' + (wca || '#' + id)) });
    }
    for (const row of [...messages].reverse()) if (row.userId) addUser(row.userId, row.name, row.wcaId);
    for (const row of remote) addUser(String(row.userId), row.name, row.wcaId);
    const order = new Set([...(data.resultsByRound[round] ?? []).map(r => r.n), ...Object.values(data.users).map(p => p.number)]);
    for (const n of order) {
      const p = data.users[n];
      if (!p?.name || !matches(p.name, p.wcaid || '') && String(n) !== query.replace(/^#/, '')) continue;
      players.push({ name: displayCuberName(p.name, isZh), meta: t('选手', 'Competitor') + '  ' + (p.wcaid || '#' + n),
        key: 'p' + n, target: { person: p.wcaid || p.name } });
      if (players.length === 6) break;
    }
    const people = [...users.values()];
    return [...players.slice(0, 3), ...people, ...players.slice(3)].slice(0, 6);
  }, [trigger, query, data, messages, round, remote, t, isZh, preview]);
  const selected = Math.min(index, options.length - 1);
  const visible = !!trigger && selected >= 0 && open;
  function inspect(el: HTMLInputElement, spans: ChatMention[]) {
    const cursor = el.selectionStart ?? el.value.length;
    const match = /[@＠]([^\s@＠，。！？、]{0,40})$/u.exec(el.value.slice(0, cursor));
    setIndex(0);
    setTrigger(match && spans.length < CHAT_MENTION_LIMIT && !spans.some(m => m.start === match.index)
      && !/[\w.]/.test(el.value[match.index - 1] ?? '') ? { start: match.index, query: match[1] } : undefined);
  }
  function choose(option: Candidate) {
    const el = input.current;
    if (!el || !trigger || pending) return;
    const start = trigger.start;
    const insert = '@' + option.name + ' ';
    const text = draft.slice(0, start) + insert + draft.slice(start + trigger.query.length + 1);
    if (text.length > el.maxLength) return;
    change(text, [...keepMentions(draft, text, mentions), { start, name: option.name, ...option.target }].sort((a,b) => a.start - b.start));
    setTrigger(undefined);
    el.focus({ preventScroll: true });
    requestAnimationFrame(() => el.setSelectionRange(start + insert.length, start + insert.length));
  }
  return <>
    {visible && <div className="comp-chat-mentions" id={list} role="listbox" aria-label={t('提及选手或用户', 'Mention a competitor or user')}>
      {options.map((option, i) => <button className="comp-chat-mention" type="button" role="option" tabIndex={-1} key={option.key}
        id={list + i} aria-selected={selected === i}
        onMouseDown={e => e.preventDefault()} onClick={() => choose(option)}>
        <span>{option.name}</span><small>{option.meta}</small>
      </button>)}
    </div>}
    <input className="communication-draft" aria-label={t('消息', 'Message')} ref={input}
      role="combobox" autoComplete="off" aria-autocomplete="list" aria-expanded={visible}
      aria-controls={visible ? list : undefined} aria-activedescendant={visible ? list + selected : undefined}
      maxLength={300} value={draft} readOnly={pending} placeholder={t('聊聊这场比赛', 'Join the conversation')}
      onChange={e => {
        const spans = keepMentions(draft, e.target.value, mentions);
        change(e.target.value, spans);
        inspect(e.target, spans);
      }}
      onClick={e => inspect(e.currentTarget, mentions)}
      onBlur={e => { if (!e.relatedTarget?.closest('.comp-chat-mentions')) setTrigger(undefined); }}
      onKeyDown={e => {
        if (e.nativeEvent.isComposing || e.keyCode === 229) return;
        if (!visible) return;
        if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Tab'].includes(e.key)) { setTrigger(undefined); return; }
        if (!['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Escape') setTrigger(undefined);
        else if (e.key === 'Enter') choose(options[selected]);
        else {
          const next = (selected + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
          setIndex(next);
          document.getElementById(list + next)?.scrollIntoView({ block: 'nearest' });
        }
      }} />
  </>;
}
