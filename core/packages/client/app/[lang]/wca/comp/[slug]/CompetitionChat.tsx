'use client';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChatReactionButton } from './ChatReactionButton';
import { ClearButton } from '@/components/ClearButton';
import { ChatInput } from './ChatInput';
import { COMP_CHAT_REACTIONS, broadcastKey, type ChatBroadcast, type ChatMention, type CompChatReaction } from '@cuberoot/shared/forum';
import { changeReaction, readDraft, readSession, writeSession, type ReactionCount } from './chat-state';
import { ArrowDown, ArrowUp, ChevronLeft, Ellipsis, Flag as ReportIcon, MessageCircle, Quote, Reply, Trash2 } from '@app-foundation/icons/lucide';
import { CompactSelect, type CompactSelectItem } from '@/components/CompactSelect';
import { useT } from '@/hooks/useT';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import AppLink from '@/components/AppLink';
import PersonLink, { personHref } from '@/components/PersonLink';
import { WcaPersonIdentity } from '@/components/WcaPersonIdentity';
import { UserIdLabel } from '@/components/UserIdLabel';
import { isWcaIdFormat } from '@cuberoot/shared/account';
import { Flag } from '@/components/Flag';
import { authActions, hasAdminAccess, useAuthUser } from '@/lib/auth-store';
import { resolveAccountAvatar } from '@/lib/account-avatar';
import { authHeaders } from '@/lib/admin-api';
import { apiUrl } from '@/lib/api-base';
import { sessionFetch } from '@/lib/session-fetch';
import { setForumBan } from '@/lib/forum-api';
import { RecordBadge } from '@/components/RecordBadge';
import { countryToIso2 } from '@/lib/country-flags';
import { displayCuberName } from '@/lib/cuber-name-display';
import type { CompResultLocation } from '@/lib/comp-link';
import { formatWcaResult } from '@/lib/wca-format-result';
import { eventDisplayName } from '@/lib/wca-events';
import { chatRecords, resolveQuote, type ChatCompetition, type DraftQuote, type Observation, type ChatQuote } from './chat-results';
import './competition-chat.css';
import './chat-reactions.css';

const reactionMotion = {
  '👍': 'thumb', '❤️': 'heart', '🔥': 'fire', '😂': 'laugh', '😮': 'surprise',
} satisfies Record<CompChatReaction, string>;

export interface ReplyTarget {
  id: string;
  round: string;
  body: string;
  quote?: ChatQuote | null;
  mentions?: ChatMention[] | null;
  name: string | null;
  userId: string | null;
  wcaId?: string | null;
}

export interface ChatMessage extends ReplyTarget {
  createdAt: string;
  reply?: ReplyTarget | null;
  reactions?: ReactionCount[] | null;
  previewNumber?: number;
  avatarUrl?: string | null;
  avatarPreset?: string | null;
  banned?: boolean;
}

interface Props {
  slug: string;
  open: boolean;
  preview: boolean;
  live: boolean;
  autoOpen: boolean;
  onUnread: (unread: boolean) => void;
  onOpen: () => void;
  onClose: () => void;
  target: string | null;
  showMessage: (id: string) => void;
  clearTarget: () => void;
  round: string;
  data: ChatCompetition;
  official: boolean;
  draftQuote: DraftQuote | null;
  clearQuote: () => void;
  modalOpen: boolean;
  onRound: (key: string) => void;
  onPerson: (number: number) => void;
  onShowResult: (target: CompResultLocation) => void;
  showNumbers: boolean;
  isZh: boolean;
  label: (key: string) => string;
}

export function ChatButton({ open, unread, onClick }: { open: boolean; unread: boolean; onClick: () => void }) {
  const t = useT();
  return <button type="button" className="comp-chat-open" aria-expanded={open} aria-controls="competition-chat" onClick={onClick}>
    {!open && unread && <span className="comp-chat-dot" role="img" aria-label={t('有新消息', 'New messages')} />}
    <MessageCircle size={18} />{t('聊天', 'Chat')}
  </button>;
}

type ReactionTarget = { id: string; target?: ChatBroadcast; reactions?: ReactionCount[] | null };
type Page = { broadcasts?: (ReactionCount & { target: string })[]; messages: ChatMessage[]; more: boolean; observations?: Observation[] };
type Action = 'send' | 'delete' | 'report' | 'ban';
type MessageAction = Exclude<Action, 'send'> | 'reply';

export function CompetitionChat(props: Props) {
  const { slug, open, preview, autoOpen, live, onOpen, onClose, round, label, target, clearTarget } = props;
  const t = useT();
  const user = useAuthUser();
  const admin = !preview && hasAdminAccess(user);
  const [onlyRound, setOnlyRound] = useState(false);
  const [page, setPage] = useState<Page>();
  const [cursor, setCursor] = useState<ChatMessage>();
  const before = cursor?.id;
  const { data, onShowResult, official, onUnread } = props;
  const session = 'comp-chat:' + slug + ':' + (preview ? 'demo' : user?.uid ?? user?.wcaId ?? 'guest');
  const draftKey = session + ':draft';
  const [initial] = useState(() => readDraft(draftKey));
  const [restored, setRestored] = useState(initial.quote);
  const draftQuote = props.draftQuote ?? restored;
  function clearQuote() {
    setRestored(null);
    props.clearQuote();
  }
  const records = useMemo(() => chatRecords(data), [data]);
  const hasRecords = records.length > 0;
  const [firstSeen, setFirstSeen] = useState(() => new Map<string, number>());
  // If the scoreboard updates ahead of the notification observer, show it immediately.
  useEffect(() => {
    if (!live || !records.length) return;
    setFirstSeen(previous => {
      const next = new Map(previous);
      for (const r of records) if (!next.has(r.id)) next.set(r.id, Date.now());
      return next.size === previous.size ? previous : next;
    });
  }, [live, records]);
  const [refresh, setRefresh] = useState(0);
  const [mentions, setMentions] = useState<ChatMention[]>(initial.mentions ?? []);
  const [burst, setBurst] = useState<{ id: string; emoji: CompChatReaction }>();
  const [draft, setDraft] = useState(initial.text);
  const [reply, setReply] = useState<ReplyTarget | null>(initial.reply ?? null);
  useEffect(() => {
    if (!user && !preview) return;
    writeSession(draftKey, draft || reply || draftQuote
      ? JSON.stringify({ text: draft, mentions, reply: draftQuote ? null : reply, quote: draftQuote }) : null);
  }, [draftKey, draft, mentions, reply, draftQuote, user, preview]);
  const [waiting, setWaiting] = useState<Page>();
  const [reading, setReading] = useState(false);
  const [reacting, setReacting] = useState(false);
  const [pending, setPending] = useState(false);
  const [offline, setOffline] = useState(false);
  const [notice, setNotice] = useState('');
  const [menu, setMenu] = useState('');
  const [sender, setSender] = useState<ChatMessage | null>(null);
  const [senderMessages, setSenderMessages] = useState<ChatMessage[]>();
  const senderId = sender?.userId;
  const returnTo = useRef<{ trigger: HTMLElement; top: number } | null>(null);
  const panel = useRef<HTMLElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const input = useRef<HTMLInputElement>(null);
  const url = apiUrl('/v1/comp/chat/' + encodeURIComponent(slug));
  const filter = onlyRound ? round : '';
  const roster = useMemo(() => new Map(Object.values(data.users).filter(p => p.wcaid).map(p => [p.wcaid, p])), [data.users]);
  const focus = target && /^[1-9]\d{0,15}$/.test(target) ? target : '';

  const seenKey = session + ':seen:' + filter;
  const seen = useRef<string | null>(null);
  const probe = !open && autoOpen && live && typeof window !== 'undefined' && window.matchMedia('(min-width: 1120px)').matches;
  const auto = useRef(onOpen);
  useEffect(() => { auto.current = onOpen; }, [onOpen]);

  useEffect(() => {
    seen.current = readSession(seenKey);
    setWaiting(undefined);
    setReading(false);
    setCursor(undefined);
    setPage(undefined);
    setMenu('');
    setNotice('');
    follow.current = true;
  }, [seenKey, focus]);

  useEffect(() => {
    if (open) onUnread(false);
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout>;
    let fetching = false;
    async function load() {
      if (fetching || signal.aborted || document.hidden) return;
      fetching = true;
      clearTimeout(timer);
      try {
        if (!open) {
          // Check one indexed ID while folded, without downloading the conversation.
          let latest: string;
          if (process.env.NODE_ENV === 'development' && preview) {
            const demo = await import('./chat-preview');
            latest = demo.previewMessages().filter(m => !filter || m.round === filter).at(-1)?.id ?? '0';
          } else {
            const params = new URLSearchParams({ head: '1' });
            if (filter) params.set('round', filter);
            const res = await fetch(url + '?' + params, { cache: 'no-store', signal });
            if (!res.ok) throw new Error();
            latest = (await res.json()).latest;
          }
          if (signal.aborted) return;
          if (seen.current === null) {
            seen.current = latest;
            writeSession(seenKey, latest);
          }
          onUnread(Number(latest) > Number(seen.current));
          if (probe && (latest !== '0' || hasRecords)) auto.current();
          return;
        }
        let next: Page;
        if (process.env.NODE_ENV === 'development' && preview) {
          const demo = await import('./chat-preview');
          const all = demo.previewMessages();
          const rows = all.filter(m => senderId ? m.userId === senderId :
            (!filter || m.round === filter) && (!before || Number(m.id) < Number(before)) && (!focus || m.id === focus));
          next = { broadcasts: demo.previewBroadcasts(), messages: rows.slice(-50), more: rows.length > 50, observations: demo.previewObservations(all) };
        } else {
          const params = new URLSearchParams();
          if (senderId) params.set('sender', senderId);
          else {
            if (!focus) params.set('broadcasts', '1');
            if (hasRecords) params.set('records', '1');
            if (filter) params.set('round', filter);
            if (before) params.set('before', before);
            if (focus) params.set('message', focus);
          }
          const res = await fetch(url + '?' + params, { cache: 'no-store', signal, headers: authHeaders(false) });
          if (!res.ok) throw new Error();
          next = await res.json();
        }
        if (signal.aborted) return;
        setOffline(false);
        if (senderId) {
          setSenderMessages(next.messages.reverse());
          return;
        }
        const newest = next.messages.at(-1)?.id ?? '0';
        if (!before && !focus) {
          if (!follow.current && Number(newest) > Number(seen.current)) {
            setWaiting(next);
            return;
          }
          setWaiting(undefined);
          seen.current = newest;
          writeSession(seenKey, newest);
        }
        setPage(next);
      } catch {
        if (!signal.aborted && open) setOffline(true);
      } finally {
        fetching = false;
        if (!signal.aborted && (!open || (!senderId && !before && !focus))) {
          timer = setTimeout(load, open ? 4000 : live ? 15000 : 30000);
        }
      }
    }
    void load();
    document.addEventListener('visibilitychange', load);
    if (preview) window.addEventListener('storage', load);
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', load);
      window.removeEventListener('storage', load);
    };
  }, [open, probe, preview, url, before, focus, filter, refresh, hasRecords, senderId, live, onUnread, seenKey]);

  const demonstrated = useRef(new Set<string>());
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development' || !preview || senderId || before || focus) return;
    const reason = !open && !autoOpen ? 'closed' : open && reading ? 'reading' : null;
    if (!reason || demonstrated.current.has(reason)) return;
    let active = true;
    const timer = setTimeout(async () => {
      const demo = await import('./chat-preview');
      if (!active) return;
      demonstrated.current.add(reason);
      demo.previewArrival(reason, round);
      setRefresh(n => n + 1);
    }, 3500);
    return () => { active = false; clearTimeout(timer); };
  }, [preview, open, autoOpen, reading, senderId, round, before, focus]);

  // The on-screen keyboard can shrink only the visual viewport on mobile.
  useEffect(() => {
    const viewport = window.visualViewport;
    const el = panel.current;
    if (!open || !el || !viewport) return;
    const fit = () => {
      el.style.setProperty('--chat-inset', Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) + 'px');
      el.style.setProperty('--chat-visible', viewport.height + 'px');
      if (follow.current && log.current) log.current.scrollTop = log.current.scrollHeight;
    };
    fit();
    viewport.addEventListener('resize', fit);
    viewport.addEventListener('scroll', fit);
    return () => {
      viewport.removeEventListener('resize', fit);
      viewport.removeEventListener('scroll', fit);
    };
  }, [open]);

  function roundProgress(key: string) {
    const [event, id] = key.split(':');
    const rd = data.events.find(ev => ev.i === event)?.rs.find(r => r.i === id);
    if (!rd || (rd.s !== 1 && rd.s !== 2)) return null;
    const rows = data.resultsByRound[key] ?? [];
    const count = rows.filter(r => r.b || r.v.some(v => v !== 0)).length;
    const status = rd.s === 1 ? t('已结束', 'Finished') : t('进行中', 'In progress');
    return <span className="comp-chat-progress"><strong>{label(key)}</strong><span>{status}</span>
      {count > 0 && <span>{t(`${count} 人有成绩`, `${count} with results`)}</span>}</span>;
  }
  function quoteContent(key: string, quote: ChatQuote, context?: string) {
    if (quote.kind === 'progress') return roundProgress(key);
    const result = resolveQuote(data, key, quote);
    return result && resultContent(result, context);
  }
  const draftResult = draftQuote && quoteContent(draftQuote.round, draftQuote.quote, label(draftQuote.round));
  useEffect(() => { setSender(null); }, [open, draftQuote, focus, filter]);
  useLayoutEffect(() => {
    if (sender) {
      panel.current?.querySelector<HTMLElement>('.comp-chat-back')?.focus({ preventScroll: true });
    } else if (returnTo.current && log.current) {
      log.current.scrollTop = returnTo.current.top;
      returnTo.current.trigger.focus({ preventScroll: true });
      returnTo.current = null;
    }
  }, [sender]);
  useEffect(() => {
    if (!draftQuote) return;
    setReply(null);
    input.current?.focus({ preventScroll: true });
  }, [draftQuote]);
  // The selector restores focus to its trigger as it closes.
  useEffect(() => {
    if (reply) input.current?.focus({ preventScroll: true });
  }, [reply]);

  const progress = (live || preview) && page && !before && !focus && roundProgress(round);
  const showProgress = !!progress;
  // Page boundaries belong to user messages. Insert each record in just one interval.
  const [joinedAt] = useState(Date.now);
  const timeline = useMemo(() => {
    const items: ({ at: number; message: ChatMessage } | { at: number; progress: true } | { at: number; record: typeof records[number] })[] =
      page?.messages.map(message => ({ at: Date.parse(message.createdAt), message })) ?? [];
    if (!page || focus) return items;
    const start = page.more ? items[0].at : 0;
    const end = cursor ? Date.parse(cursor.createdAt) : Infinity;
    if (showProgress) {
      const sample = preview && page.messages.find(m => m.id === '9');
      items.push({ at: sample ? Date.parse(sample.createdAt) + 100 : joinedAt, progress: true });
    }
    for (const record of records) {
      if (filter && record.round !== filter) continue;
      const seen = page.observations?.find(o => o.round === record.round && o.person === record.person
        && o.kind === record.kind && o.value === record.value);
      const at = seen ? Date.parse(seen.at) : firstSeen.get(record.id) ?? 0;
      if (at >= start && at < end) items.push({ at, record });
    }
    return items.sort((a, b) => a.at - b.at);
  }, [page, cursor, focus, records, filter, firstSeen, showProgress, preview, joinedAt]);
  const last = page?.messages.at(-1)?.id;
  useLayoutEffect(() => {
    if (open && log.current && follow.current) log.current.scrollTop = log.current.scrollHeight;
  }, [open, last, before, timeline.length, draftQuote, reply, burst, round]);

  const unseen = waiting?.messages.filter(m => Number(m.id) > Number(seen.current)).length ?? 0;
  const unreadLabel = waiting?.more && unseen === waiting.messages.length ? unseen + '+' : unseen;
  function revealWaiting() {
    if (!waiting) return;
    const id = waiting.messages.at(-1)?.id ?? '0';
    seen.current = id;
    writeSession(seenKey, id);
    setPage(waiting);
    setWaiting(undefined);
  }
  function latest() {
    revealWaiting();
    setReading(false);
    follow.current = true;
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
    setCursor(undefined);
    if (focus) clearTarget();
    setRefresh(n => n + 1);
  }

  async function reactTo(m: ReactionTarget, selected: CompChatReaction) {
    if (!preview && !user) { authActions.login(); return; }
    if (reacting || pending) return;
    const reaction = m.reactions?.some(row => row.mine && row.reaction === selected) ? null : selected;
    setReacting(true);
    setNotice('');
    try {
      if (process.env.NODE_ENV === 'development' && preview) {
        (await import('./chat-preview')).previewReaction(m.id, reaction);
      } else {
        const res = await sessionFetch(url + '/' + (m.target ? 'broadcast' : m.id) + '/reaction', {
          method: 'POST', headers: authHeaders(), body: JSON.stringify({ reaction, target: m.target }),
        });
        if (res.status === 401) { authActions.login(); return; }
        if (res.status === 403) { setNotice(t('暂时无法回应这条消息', 'Cannot react to this message.')); return; }
        if (res.status === 429) { setNotice(t('操作太快，请稍后再试', 'Please slow down and try again.')); return; }
        if (!res.ok) throw new Error();
      }
      setBurst(reaction && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? { id: m.id, emoji: reaction } : undefined);
      const update = (p?: Page) => {
        if (!p) return p;
        if (!m.target) return { ...p, messages: p.messages.map(row => row.id === m.id
          ? { ...row, reactions: changeReaction(row.reactions, reaction) } : row) };
        const others = p.broadcasts?.filter(row => row.target !== m.id) ?? [];
        return { ...p, broadcasts: [...others, ...changeReaction(m.reactions, reaction).map(row => ({ ...row, target: m.id }))] };
      };
      setPage(update);
      setWaiting(update);
      setRefresh(n => n + 1);
    } catch {
      setNotice(t('操作失败，请重试', 'Please try again.'));
    } finally { setReacting(false); }
  }

  async function act(action: Action, m?: ChatMessage) {
    if (pending) return;
    if (action === 'ban' && !m?.banned && !window.confirm(t('同时禁止此账号在论坛和比赛聊天中发言？', 'Mute this account in both the forum and competition chat?'))) return;
    if (action === 'delete' && !window.confirm(t('删除这条消息？', 'Delete this message?'))) return;
    setMenu('');
    setNotice('');
    setPending(true);
    const body = draft.trim();
    const offset = draft.length - draft.trimStart().length;
    const tags = mentions.map(m => ({ ...m, start: m.start - offset }));
    const sendRound = draftQuote?.round ?? reply?.round ?? round;
    const quote = draftQuote?.quote;
    const replyTo = reply?.id;
    const missingReply = () => {
      setReply(null);
      setNotice(t('原消息已删除，草稿已保留', 'Original message removed. Your draft was kept.'));
    };
    try {
      if (process.env.NODE_ENV === 'development' && preview) {
        const ok = (await import('./chat-preview')).updatePreview(action, sendRound, m?.id ?? body, quote, replyTo, tags);
        if (!ok) return missingReply();
      } else if (action === 'ban' && m?.userId) {
        await setForumBan(Number(m.userId), !m.banned);
      } else {
        const res = await sessionFetch(url + (m ? '/' + m.id : '') + (action === 'report' ? '/report' : ''), {
          method: action === 'delete' ? 'DELETE' : 'POST', headers: authHeaders(),
          body: action === 'send' ? JSON.stringify({ round: sendRound, body, quote, replyTo, mentions: tags }) : undefined,
        });
        if (!res.ok) {
          if (res.status === 401) { authActions.login(); return; }
          if (res.status === 409 && action === 'send' && replyTo) return missingReply();
          if (res.status === 429) { setNotice(t('操作太快，请稍后再试', 'Please slow down and try again.')); return; }
          if (res.status === 403) { setNotice(t('当前账号已被禁言', 'Your account is muted.')); return; }
          if (res.status === 422) { setNotice(t('请修改消息后再发', 'Please revise your message.')); return; }
          throw new Error();
        }
      }
      if (action === 'send') {
        setDraft('');
        setMentions([]);
        setReply(null);
        if (filter && filter !== sendRound) setOnlyRound(false);
        clearQuote();
        latest();
        input.current?.focus({ preventScroll: true });
      } else if (action === 'report') {
        setNotice(preview ? t('已模拟举报', 'Report simulated') : t('已举报', 'Reported'));
      } else setRefresh(n => n + 1);
    } catch {
      setNotice(t('操作失败，请重试', 'Please try again.'));
    } finally { setPending(false); }
  }

  function resultContent(result: NonNullable<ReturnType<typeof resolveQuote>>, context?: string) {
    const { user, kind, value, target } = result;
    const type = kind === 'average' ? t('平均', 'Average') : kind === 'single' ? t('单次', 'Single') : t(`第 ${kind} 把`, `Attempt ${kind}`);
    const name = displayCuberName(user.name, props.isZh);
    const score = formatWcaResult(value, target.eventId, kind === 'average' ? 'average' : 'single');
    return <span className="comp-chat-result">
      <strong>{name} <b>{score}</b></strong>
      <span>{context && <>{context} </>}<span>{type}</span></span>
    </span>;
  }

  const unavailable = t('该成绩暂不可用', 'Result unavailable');
  function isMine(m: ReplyTarget) {
    return preview ? m.userId === 'demo' : !!user && (m.userId === String(user.uid) || (!!m.wcaId && m.wcaId === user.wcaId));
  }

  function replyContent(parent: ReplyTarget) {
    const name = isMine(parent) ? t('我', 'Me') : displayCuberName(parent.name || t('已注销', 'Deleted user'), props.isZh);
    const result = !parent.body && parent.quote && quoteContent(parent.round, parent.quote);
    return <>
      <Reply size={15} aria-label={t('回复', 'Reply')} />
      <strong>{name}</strong>
      <span>{parent.body || result || unavailable}</span>
    </>;
  }

  function locateMessage(id: string) {
    const el = log.current;
    const row = el?.querySelector<HTMLElement>(`article[data-message-id="${id}"]`);
    if (!el || !row) return props.showMessage(id);
    row.tabIndex = -1;
    row.focus({ preventScroll: true });
    row.addEventListener('blur', () => row.removeAttribute('tabindex'), { once: true });
    el.scrollTop += row.getBoundingClientRect().top - el.getBoundingClientRect().top - (el.clientHeight - row.offsetHeight) / 2;
  }

  function interactionMenu(m: ReactionTarget, actions: CompactSelectItem<MessageAction>[], select: (value: MessageAction) => void) {
    return (user || preview) && <CompactSelect
      unstyledTrigger keyboardListNavigation side="top" align="end" popupClassName="comp-chat-actions"
      ariaLabel={t('消息操作', 'Message actions')} label={<Ellipsis size={16} />}
      open={open && menu === m.id} onOpenChange={shown => setMenu(shown ? m.id : '')}
      items={[]} onChange={() => {}} panelContent={close => <>
        <div className="comp-chat-emoji" role="listbox" aria-orientation="horizontal" aria-label={t('表情回应', 'Reactions')}>
          {COMP_CHAT_REACTIONS.map(emoji => <button type="button" className="comp-chat-emoji-option" key={emoji} role="option"
            aria-selected={!!m.reactions?.some(row => row.reaction === emoji && row.mine)}
            disabled={reacting || pending} onClick={() => { close(); void reactTo(m, emoji); }}>{emoji}</button>)}
        </div>
        <div role="listbox" aria-label={t('消息操作', 'Message actions')}>
          {actions.map(({ value, label, disabled }) => <button type="button" role="option" aria-selected={false} key={value}
            className="compact-select-option" disabled={disabled} onClick={() => {
              close();
              select(value);
            }}>{label}</button>)}
        </div>
      </>}
    />;
  }

  function reactionRow(m: ReactionTarget) {
    if (!m.reactions?.length) return null;
    return <div className="comp-chat-reactions">
      {COMP_CHAT_REACTIONS.map(emoji => {
        const row = m.reactions?.find(r => r.reaction === emoji);
        if (!row) return null;
        const pop = burst?.id === m.id && burst.emoji === emoji && row.mine;
        return <ChatReactionButton key={emoji} row={row} messageId={m.id} url={url}
          preview={preview} isZh={props.isZh} active={open && !menu && !sender && !props.modalOpen}
          disabled={pending || reacting} onReact={() => void reactTo(m, emoji)}>
          {pop && <span className="comp-chat-burst" aria-hidden="true" data-motion={reactionMotion[emoji]} data-emoji={emoji} onAnimationEnd={e => {
            if (e.target === e.currentTarget) setBurst(undefined);
          }}><i /><i /><i /></span>}
        </ChatReactionButton>;
      })}
    </div>;
  }

  function broadcast(target: ChatBroadcast, content: React.ReactNode, show: () => void) {
    const id = broadcastKey(target);
    const [key, kind] = target;
    const reactions = page?.broadcasts?.filter(row => row.target === id);
    const item = { id, target, reactions };
    return <div className="comp-chat-broadcast" key={id} data-kind={kind}>
      <div className="comp-chat-broadcast-line">
        <button className={kind === 'progress' ? 'comp-chat-round' : 'comp-chat-record'} type="button" onClick={show}>
          {content}
        </button>
        {interactionMenu(item, [{ value: 'reply', label: <><Reply size={15} />{t('回复', 'Reply')}</>, disabled: pending }], () => {
          props.clearQuote();
          setRestored({ round: key, quote: kind === 'progress' ? { person: '', kind } : { person: target[2], kind } });
          setNotice('');
        })}
      </div>
      {reactionRow(item)}
    </div>;
  }

  function openSender(event: React.MouseEvent<HTMLButtonElement>, m: ChatMessage) {
    returnTo.current = { trigger: event.currentTarget, top: log.current?.scrollTop ?? 0 };
    setSenderMessages(undefined);
    setSender(m);
  }

  function messageBody(m: ChatMessage) {
    if (!m.mentions?.length) return m.body;
    let start = 0;
    const parts: React.ReactNode[] = [];
    for (const tag of m.mentions) {
      if (tag.start < start || !m.body.startsWith('@' + tag.name, tag.start)) continue;
      parts.push(m.body.slice(start, tag.start));
      const text = '@' + tag.name;
      start = tag.start + text.length;
      if (tag.userId !== undefined) {
        const author = page?.messages.find(row => row.userId === tag.userId);
        const target = author ?? { ...m, name: tag.name, userId: tag.userId, wcaId: null, avatarPreset: null, avatarUrl: null };
        parts.push(author?.wcaId && isWcaIdFormat(author.wcaId)
          ? <AppLink key={start} className="comp-chat-tag" href={personHref(author.wcaId)}>{text}</AppLink>
          : <button type="button" key={start} className="comp-chat-tag" onClick={e => openSender(e, target)}>{text}</button>);
      } else {
        const sameName = roster.has(tag.person) ? [] : Object.values(data.users).filter(p => p.name === tag.person);
        const person = roster.get(tag.person) ?? (sameName.length === 1 ? sameName[0] : null);
        parts.push(person && [true, false].some(zh => displayCuberName(person.name, zh) === tag.name)
          ? <button type="button" key={start} className="comp-chat-tag" onClick={() => props.onPerson(person.number)}>{text}</button> : text);
      }
    }
    return [...parts, m.body.slice(start)];
  }

  const canSend = !!(draftQuote ? draftResult : draft.trim());
  const title = t('实时聊天', 'Live chat');
  const profile = senderMessages?.[0] ?? sender;
  return <div className="comp-chat-frame">
    <aside id="competition-chat" inert={!open} ref={panel} className="comp-chat" aria-label={title} onKeyDown={e => {
      if (e.key === 'Escape' && !props.modalOpen && !e.nativeEvent.isComposing) {
        e.stopPropagation();
        if (menu) setMenu(''); else if (sender) setSender(null); else onClose();
      }
    }}>
      {sender && profile && <section className="comp-chat-profile">
        <header>
          <button type="button" className="comp-chat-back" onClick={() => setSender(null)}>
            <ChevronLeft size={18} />{t('返回聊天', 'Back to chat')}
          </button>
          <ClearButton variant="standalone" className="comp-chat-close" ariaLabel={t('收起聊天', 'Close chat')} onClick={onClose} />
        </header>
        <div className="comp-chat-profile-person">
          <img alt="" width={52} height={52} src={resolveAccountAvatar(profile.avatarUrl, profile.avatarPreset).src} />
          <div>
            <h2>{displayCuberName(profile.name || t('未命名用户', 'Unnamed user'), props.isZh)}</h2>
            {!preview && <UserIdLabel contact full userId={Number(profile.userId)} />}
          </div>
        </div>
        <h3>{t('本场近期发言', 'Recent messages here')}</h3>
        <div className="comp-chat-log">
          {offline ? <button className="comp-chat-retry" onClick={() => setRefresh(n => n + 1)}>{t('点击重试', 'Retry')}</button>
            : !senderMessages ? t('加载中…', 'Loading…') : !senderMessages.length ? t('还没有消息', 'No messages yet')
            : senderMessages.map(m => {
              const result = m.quote && quoteContent(m.round, m.quote);
              return <article key={m.id}>
                <div className="comp-chat-entry">
                  <div className="comp-chat-who">{label(m.round)}
                    <time dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false })}</time>
                  </div>
                  {m.body && <p>{m.body}</p>}
                  {m.quote && (result || <small>{unavailable}</small>)}
                </div>
              </article>;
            })}
        </div>
      </section>}
      <div className="comp-chat-conversation" hidden={!!sender}>
      <header>
        <h2><MessageCircle size={19} />{title}</h2>
        <ClearButton variant="standalone" className="comp-chat-close" ariaLabel={t('收起聊天', 'Close chat')} onClick={onClose} />
      </header>
      <LiquidGlassChips ariaLabel={t('聊天范围', 'Chat filter')} value={onlyRound ? 'round' : 'all'}
        items={[{ value: 'all', label: t('全场', 'All') }, { value: 'round', label: label(round) }]}
        onChange={v => { if (focus) clearTarget(); setOnlyRound(v === 'round'); }} />
      <div className="comp-chat-stream">
      <div ref={log} role="log" aria-live="polite" className="comp-chat-log" onScroll={e => {
        if (menu) setMenu('');
        const el = e.currentTarget;
        follow.current = el.scrollTop + el.clientHeight >= el.scrollHeight - 32;
        setReading(!follow.current);
        if (follow.current) revealWaiting();
      }}>
        {page?.more && <button className="comp-chat-earlier" onClick={() => {
          setWaiting(undefined);
          setCursor(page.messages[0]);
          follow.current = true;
        }}>{t('更早的消息', 'Earlier messages')}</button>}
        {timeline.map(item => {
          if ('progress' in item) return progress && broadcast([round, 'progress'], progress, () => props.onRound(round));
          if ('record' in item) {
            const r = item.record;
            return broadcast([r.round, r.kind, r.person, r.value], <>
              <span className="comp-chat-badge">
                <RecordBadge record={r.tag} iso2={countryToIso2(r.user.region || '')} />
              </span>
              {resultContent(r, eventDisplayName(r.target.eventId, props.isZh))}
              {!official && <small>{t('待官方确认', 'Provisional')}</small>}
            </>, () => onShowResult(r.target));
          }
          const m = item.message;
          const result = m.quote && resolveQuote(data, m.round, m.quote);
          const mine = isMine(m);
          const person = preview && m.previewNumber ? data.users[m.previewNumber] : m.wcaId && roster.get(m.wcaId);
          const time = new Date(m.createdAt);
          const earlier = time.toDateString() !== new Date().toDateString();
          const actions: CompactSelectItem<MessageAction>[] = [
            { value: 'reply', label: <><Reply size={15} aria-hidden />{t('回复', 'Reply')}</>, disabled: pending },
          ];
          if (!mine) actions.push({ value: 'report', label: <><ReportIcon size={15} aria-hidden />{t('举报', 'Report')}</> });
          if (mine || admin) actions.push({ value: 'delete', label: <span className="comp-chat-danger"><Trash2 size={15} aria-hidden />{t('删除', 'Delete')}</span> });
          if (admin && !mine && m.userId) actions.push({ value: 'ban', label: <span className="comp-chat-danger">
            {m.banned ? t('解除禁言', 'Unmute') : t('论坛和聊天禁言', 'Mute in forum and chat')}
          </span> });
          const parent = m.reply;
          const name = mine ? t('我', 'Me') : displayCuberName(m.name || t('已注销', 'Deleted user'), props.isZh);
          const flag = person && person.region?.length === 2 ? <Flag iso2={person.region.toLowerCase()} /> : undefined;
          const wcaId = !preview && m.wcaId && isWcaIdFormat(m.wcaId) ? m.wcaId : null;
          const avatar = <img alt="" width={32} height={32} src={resolveAccountAvatar(m.avatarUrl, m.avatarPreset).src} />;
          const openProfile = (event: React.MouseEvent<HTMLButtonElement>) => openSender(event, m);
          return <article key={m.id} data-message-id={m.id}>
            {wcaId ? <AppLink className="comp-chat-avatar" href={personHref(wcaId)} aria-label={name}>{avatar}</AppLink>
              : m.userId ? <button className="comp-chat-avatar" type="button" aria-label={name} onClick={openProfile}>{avatar}</button>
              : <span className="comp-chat-avatar">{avatar}</span>}
            <div className="comp-chat-entry">
              <div className="comp-chat-who">
                {wcaId ? <PersonLink wcaId={wcaId} flag={flag}>{name}</PersonLink>
                  : <WcaPersonIdentity flag={flag}>{m.userId
                    ? <button type="button" className="comp-chat-name" onClick={openProfile}>{name}</button>
                    : name}</WcaPersonIdentity>}
                {props.showNumbers && person && person.number > 0 && <span>#{person.number}</span>}
                {!filter && <span>{label(m.round)}</span>}
                <time dateTime={m.createdAt}>{time.toLocaleString(undefined, {
                  ...(earlier ? { month: 'numeric', day: 'numeric' } : {}), hour: '2-digit', minute: '2-digit', hour12: false,
                })}</time>
                {interactionMenu(m, actions, value => {
                  if (value !== 'reply') return void act(value, m);
                  clearQuote();
                  const { id, name, userId, wcaId, body, round, quote } = m;
                  setReply({ id, name, userId, wcaId, body, round, quote });
                  setNotice('');
                })}
              </div>
              {m.body && <p>{messageBody(m)}</p>}
              {parent && <button type="button" className="comp-chat-quote comp-chat-reply touch-target"
                onClick={() => locateMessage(parent.id)}>{replyContent(parent)}</button>}
              {m.quote?.kind === 'progress' && roundProgress(m.round)
                ? <button type="button" className="comp-chat-quote touch-target" onClick={() => props.onRound(m.round)}>
                    <Reply size={14} aria-hidden />{roundProgress(m.round)}
                  </button>
                : m.quote && (result ? <button type="button" className="comp-chat-quote touch-target" onClick={() => onShowResult(result.target)}>
                <Quote size={14} aria-hidden />
                {resultContent(result)}
              </button> : <small>{unavailable}</small>)}
              {reactionRow(m)}
            </div>
          </article>;
        })}
        {!offline && !timeline.length && <div className="comp-chat-empty">
          {!page ? t('加载中…', 'Loading…') : focus ? t('这条消息已删除', 'Message removed') :
            onlyRound ? t('本轮还没有消息', 'No messages this round') : t('还没有消息', 'No messages yet')}
        </div>}
      </div>
      {unseen > 0 && !before && !focus && <button type="button" className="comp-chat-new" onClick={latest}>
        <ArrowDown size={14} />{t(`${unreadLabel} 条新消息`, `${unreadLabel} new ${unseen === 1 ? 'message' : 'messages'}`)}
      </button>}
      </div>
      {(before || focus) && <button className="comp-chat-earlier" onClick={latest}>{t('回到最新消息', 'Back to latest')}</button>}
      {offline && <button className="comp-chat-retry" onClick={latest}>{t('聊天暂时不可用，点击重试', 'Chat unavailable. Retry')}</button>}
      {notice && <small role="status">{notice}</small>}
      {reply && !draftQuote && <div className="comp-chat-quote comp-chat-reply">
        {replyContent(reply)}
        <ClearButton variant="standalone" className="comp-chat-clear" disabled={pending} onClick={() => setReply(null)} ariaLabel={t('取消回复', 'Remove reply')} />
      </div>}
      {draftQuote && <div className="comp-chat-quote">
        <Quote size={16} />
        {draftResult || <small>{unavailable}</small>}
        <ClearButton variant="standalone" className="comp-chat-clear" disabled={pending} onClick={clearQuote} ariaLabel={t('取消引用', 'Remove quote')} />
      </div>}
      {user || preview ? <form onSubmit={e => { e.preventDefault(); if (canSend) void act('send'); }}>
        <ChatInput input={input} draft={draft} mentions={mentions} pending={pending} round={round}
          change={(text, spans) => { setDraft(text); setMentions(spans); setNotice(''); }}
          data={data} messages={page?.messages ?? []} preview={preview} isZh={props.isZh} open={open && !sender} />
        <button className="btn-primary" aria-label={t('发送', 'Send')} disabled={pending || !canSend}><ArrowUp size={19} /></button>
      </form> : <button className="btn-secondary" onClick={() => authActions.login()}>{t('登录后发言', 'Log in to chat')}</button>}
      </div>
    </aside>
  </div>;
}
