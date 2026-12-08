'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { parseAsString, useQueryState } from 'nuqs';
import { ClipboardList, Megaphone, MessageCircle, MessageSquarePlus, Pin, Plus } from '@app-foundation/icons/lucide';
import { ErrorNotice, Field, Form, ReportEditor, useResource, useWorkspace, value, type MemberDirectory, type StaffActor } from '@app-foundation/workspace-ui';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import type { AvatarSource } from '@cuberoot/shared/account-avatar';
import { useT } from '@/hooks/useT';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { MoreTogglePanel } from '@/components/MoreToggle';
import { CompactSelect } from '@/components/CompactSelect';
import { Tooltip } from '@/components/Tooltip';
import { resolveAccountAvatar } from '@/lib/account-avatar';
import { WorkspaceButton as Button, WorkspaceDialog } from './WorkspaceControls';
import { startsChatTimeGroup } from '@cuberoot/app-ui/chat-time';
import '@cuberoot/app-ui/chat-surfaces.css';
import './communication.css';

type Template = 'update' | 'help' | 'feedback' | 'announcement';
type Kind = 'text' | Template;
const templates = {
  update: { label: ['今日进展', 'Today’s progress'], Icon: ClipboardList },
  help: { label: ['协助请求', 'Help request'], Icon: MessageSquarePlus },
  feedback: { label: ['反馈', 'Feedback'], Icon: MessageCircle },
  announcement: { label: ['公告', 'Announcement'], Icon: Megaphone },
} satisfies Record<Template, { label: [string, string]; Icon: typeof ClipboardList }>;
const templateKinds = Object.keys(templates) as Template[];

type Author = { memberId: number; name: string; avatar?: string; avatarSource?: AvatarSource; avatarPreset?: string; createdAt: string };
type Post = Author & { id: string; kind: Kind; title: string; body: string; link: string; workDate?: string; startHour?: number | null; endHour?: number | null; resolved: boolean; pinned: boolean };
type Reply = Author & { id: string; body: string };
type PinnedAnnouncement = Pick<Post, 'id' | 'title'>;
type PostList = { posts: (Post & { replyCount: number })[]; hasMore: boolean; pinned: PinnedAnnouncement[] };
type PostDetail = { post: Post; replies: Reply[]; canResolve: boolean };
type ReplyTarget = { id: string; label: string; name: string };

function useChatResource<T>(path: string, active = true) {
  const resource = useResource<T>(path);
  const { loading, reload } = resource;
  useEffect(() => {
    if (!active || loading) return;
    const sync = () => {
      if (!document.hidden && navigator.onLine) reload();
    };
    const timer = window.setInterval(sync, 4000);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('focus', sync);
    window.addEventListener('workbench-communication-open', sync);
    window.addEventListener('online', sync);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('focus', sync);
      window.removeEventListener('workbench-communication-open', sync);
      window.removeEventListener('online', sync);
    };
  }, [active, loading, reload]);
  return resource;
}

function AuthorName({ name }: { name: string }) {
  const { formatName = name => name } = useWorkspace();
  return <span className="communication-author">{formatName(name)}</span>;
}

function MessageGroupTime({ timestamp, previous }: { timestamp: number; previous?: number }) {
  const date = new Date(timestamp);
  const day = toLocalIsoDate(date);
  const showDate = previous === undefined || toLocalIsoDate(new Date(previous)) !== day;
  return <time className="chat-time-group communication-time-group" dateTime={date.toISOString()}>
    {showDate && `${day} `}
    {String(date.getHours()).padStart(2, '0')}:{String(date.getMinutes()).padStart(2, '0')}
  </time>;
}

function Avatar({ name, avatar, avatarSource, avatarPreset }: Author) {
  const src = avatar || avatarPreset ? resolveAccountAvatar(avatar, avatarPreset, avatarSource).src : '';
  const [failed, setFailed] = useState('');
  return <span className="communication-avatar" aria-hidden="true">
    {src && src !== failed
      ? <img src={src} width={32} height={32} alt="" decoding="async" onError={() => setFailed(src)} />
      : Array.from(name.trim()).slice(0, 1).join('')}
  </span>;
}

function Composer({ administrator, actor, directory, replyTo, onCancelReply, onSent }: {
  administrator: boolean;
  actor: StaffActor;
  directory: MemberDirectory;
  replyTo: ReplyTarget | null;
  onCancelReply: () => void;
  onSent: (replyId: string | null) => void;
}) {
  const t = useT();
  const { api } = useWorkspace();
  const [kind, setKind] = useState<Exclude<Kind, 'update'>>('text');
  const [reportOpen, setReportOpen] = useState(false);
  const [text, setText] = useState('');
  const [templateBody, setTemplateBody] = useState('');
  const [replyDraft, setReplyDraft] = useState<{ postId: string; body: string } | null>(null);
  const requestId = useRef<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const template = kind !== 'text' && !replyTo ? templates[kind] : null;
  const message = replyTo ? (replyDraft?.postId === replyTo.id ? replyDraft.body : '') : template ? templateBody : text;
  const setMessage = (body: string) => {
    if (replyTo) setReplyDraft({ postId: replyTo.id, body });
    else if (template) setTemplateBody(body);
    else setText(body);
  };

  useEffect(() => {
    requestId.current = null;
    if (replyTo) input.current?.focus({ preventScroll: true });
  }, [replyTo]);

  return <><div className="chat-compose-bar communication-composer" data-reply={!!replyTo} onInputCapture={() => { requestId.current = null; }}>
    <Form submit={async data => {
      const id = requestId.current ??= crypto.randomUUID();
      if (replyTo) {
        await api('post-reply', { id, postId: replyTo.id, body: message });
        setReplyDraft(null);
        onCancelReply();
      } else {
        await api('post', { id, kind, title: value(data, 'title'), body: message, link: value(data, 'link') });
        setMessage('');
        setKind('text');
      }
      requestId.current = null;
      onSent(replyTo?.id ?? null);
    }}>
      {replyTo && <div className="communication-compose-context communication-reply-context">
        <div className="communication-reply-summary" id="communication-reply-context"><strong>{t(`回复 ${replyTo.name}`, `Reply to ${replyTo.name}`)}</strong><span>{replyTo.label}</span></div>
        <Button className="communication-ghost communication-cancel-reply" action="cancel" variant="secondary" onClick={onCancelReply}>{t('取消回复', 'Cancel reply')}</Button>
      </div>}
      {template && <>
        <div className="communication-compose-context">
          <strong>{t(...template.label)}</strong>
          <Button action="cancel" variant="secondary" onClick={() => { setTemplateBody(''); setKind('text'); requestId.current = null; }}>
            {t('关闭模板', 'Close template')}
          </Button>
        </div>
        <Field label={t('标题', 'Title')}><input key={kind} name="title" maxLength={120} required /></Field>
        <Field label={t('相关链接（可选）', 'Related HTTPS link (optional)')}><input name="link" type="url" maxLength={2000} placeholder="https://" /></Field>
      </>}
      <div className="chat-compose-row communication-input-row">
        {!template && !replyTo && <CompactSelect ariaLabel={t('添加模板', 'Add a template')} side="top" keyboardListNavigation
          unstyledTrigger triggerClassName="communication-template-trigger" triggerTooltip={t('添加模板', 'Add a template')}
          label={<Plus size={20} aria-hidden="true" />}
          items={templateKinds.filter(key => key !== 'announcement' || administrator).map(key => {
            const { Icon, label } = templates[key];
            return { value: key, label: <span className="communication-template-option"><Icon size={16} aria-hidden="true" />{t(...label)}</span> };
          })}
          onChange={key => { if (key === 'update') setReportOpen(true); else setKind(key); requestId.current = null; }} />}
        <textarea ref={input} className="chat-compose-input communication-draft" name="body" aria-label={t('消息正文', 'Message body')}
          aria-describedby={replyTo ? 'communication-reply-context' : undefined}
          placeholder={replyTo ? t('输入回复…', 'Write a reply…') : t('输入消息…', 'Write a message…')}
          rows={template ? 3 : 1} maxLength={replyTo ? 2000 : 5000} required value={message} onChange={event => setMessage(event.target.value)}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (replyTo && event.key === 'Escape') { event.preventDefault(); onCancelReply(); return; }
            if (template || event.key !== 'Enter' || event.shiftKey) return;
            event.preventDefault();
            if (message.trim()) event.currentTarget.form?.requestSubmit();
          }} />
        <Button type="submit" action="send" disabled={!message.trim()}>{t('发送', 'Send')}</Button>
      </div>
    </Form>
  </div>
  {reportOpen && <WorkspaceDialog wide title={t('记录今日进展', 'Record today’s progress')} onClose={() => setReportOpen(false)}>
    <ReportEditor actor={actor} directory={directory} onSaved={() => { setReportOpen(false); onSent(null); }} />
  </WorkspaceDialog>}
  </>;
}

function PinAction({ id, pinned, onChanged }: { id: string; pinned: boolean; onChanged: () => void }) {
  const t = useT();
  const { api } = useWorkspace();
  return <Form submit={async () => {
    await api('post-pin', { id, pinned: !pinned });
    onChanged();
  }}>
    <Button className="communication-ghost" type="submit" variant="secondary" action={pinned ? 'unpin' : 'pin'}>
      {pinned ? t('取消置顶', 'Unpin announcement') : t('置顶公告', 'Pin announcement')}
    </Button>
  </Form>;
}

function PinnedAnnouncements({ items, administrator, onOpen, onChanged }: {
  items: PinnedAnnouncement[];
  administrator: boolean;
  onOpen: (id: string) => void;
  onChanged: () => void;
}) {
  const t = useT();
  const [selected, setSelected] = useState<string | null>(null);
  const index = Math.max(0, items.findIndex(item => item.id === selected));
  const current = items[index];
  if (!current) return null;

  function select(item: PinnedAnnouncement) {
    setSelected(item.id);
    onOpen(item.id);
  }

  return <div className="communication-pinned-bar">
    <button type="button" className="communication-pinned" onClick={() => select(current)}>
      <Pin size={16} aria-hidden="true" />
      <strong>{t('置顶公告', 'Pinned announcement')}</strong>
      <span>{current.title}</span>
    </button>
    <div className="communication-pinned-controls">
      {items.length > 1 && <>
        <Button className="communication-ghost" variant="secondary" action="previous" disabled={index === 0}
          onClick={() => select(items[index - 1])}>{t('上一条置顶公告', 'Previous pinned announcement')}</Button>
        <span className="communication-pinned-position" aria-live="polite">{index + 1}/{items.length}</span>
        <Button className="communication-ghost" variant="secondary" action="next" disabled={index === items.length - 1}
          onClick={() => select(items[index + 1])}>{t('下一条置顶公告', 'Next pinned announcement')}</Button>
      </>}
      {administrator && <PinAction key={current.id} id={current.id} pinned onChanged={() => {
        setSelected(items[index + 1]?.id ?? items[index - 1]?.id ?? null);
        onChanged();
      }} />}
    </div>
  </div>;
}

type PostActionsProps = { post: Post; canResolve: boolean; canPin?: boolean; onChanged: () => void; onReply: (post: Post) => void };

function PostActions({ post, canResolve, canPin, onChanged, onReply }: PostActionsProps) {
  const t = useT();
  const { api } = useWorkspace();
  const [shareLink, setShareLink] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copyLink() {
    const url = new URL(window.location.pathname, window.location.origin);
    url.search = new URLSearchParams({ section: 'communication', post: post.id }).toString();
    try {
      await navigator.clipboard.writeText(url.href);
      setShareLink('');
      setCopied(true);
    } catch {
      setShareLink(url.href);
    }
  }

  return <>
    <div className="communication-thread-actions">
      <Button className="communication-ghost" variant="secondary" action="reply" onClick={() => onReply(post)}>{t('回复', 'Reply')}</Button>
      <Button className="communication-ghost" variant="secondary" action={copied ? 'save' : 'copy'} onClick={() => void copyLink()}>
        {copied ? t('已复制链接', 'Link copied') : t('复制链接', 'Copy link')}
      </Button>
      {canPin && typeof post.pinned === 'boolean' && <PinAction id={post.id} pinned={post.pinned} onChanged={onChanged} />}
      {canResolve && <Form submit={async () => {
        await api('post-resolution', { id: post.id, resolved: !post.resolved });
        onChanged();
      }}><Button className="communication-ghost" type="submit" action={post.resolved ? 'reopen' : 'resolve'} variant="secondary">
        {post.resolved ? t('重新打开', 'Reopen request') : t('标记已解决', 'Mark resolved')}
      </Button></Form>}
    </div>
    {shareLink && <Field label={t('分享链接', 'Share link')}><input readOnly value={shareLink} onFocus={event => event.currentTarget.select()} /></Field>}
    <span className="sr-only" role="status">{copied ? t('已复制链接', 'Link copied') : ''}</span>
  </>;
}

function Replies({ replies }: { replies: Reply[] }) {
  return replies.map(item => <div key={item.id} className="communication-reply">
    <Avatar {...item} />
    <div><AuthorName name={item.name} /><p className="chat-message-text communication-body">{item.body}</p></div>
  </div>);
}

function ReplyCard({ children }: { children: ReactNode }) {
  return <div className="chat-message-surface communication-reply-card">{children}</div>;
}

function CardReplies({ id, count }: { id: string; count: number }) {
  const { data, error, reload } = useResource<PostDetail>(`post?id=${encodeURIComponent(id)}`);
  const previous = useRef(count);
  useEffect(() => {
    if (count !== previous.current) reload();
    previous.current = count;
  }, [count, reload]);
  return <><ErrorNotice error={error} retry={reload} />{data && !error && <Replies replies={data.replies} />}</>;
}

function PostCard({ post, children, ...actions }: PostActionsProps & { children?: ReactNode }) {
  const t = useT();
  if (post.kind === 'text') return null;
  const { Icon, label } = templates[post.kind];
  return <div className="communication-card-stack">
    <article className="chat-message-surface communication-card" data-kind={post.kind}>
      <header className="communication-card-header">
        <span className="communication-card-type" role="img" aria-label={t(...label)} title={t(...label)}><Icon size={16} aria-hidden="true" /></span>
        <h3 className="communication-card-title">{post.title || t(...label)}</h3>
        {post.kind === 'help' && <RequestStatus resolved={post.resolved} />}
      </header>
      <p className="chat-message-text communication-body">{post.body}</p>
      {post.link && <a className="communication-link" href={post.link} target="_blank" rel="noopener noreferrer">{post.link}</a>}
      {post.workDate && <div className="communication-meta">{post.workDate}
        {post.startHour != null && post.endHour != null && ` · ${String(post.startHour).padStart(2, '0')}:00–${String(post.endHour).padStart(2, '0')}:00`}
      </div>}
    </article>
    <div className="communication-card-actions"><PostActions post={post} {...actions} /></div>
    {children && <ReplyCard>{children}</ReplyCard>}
  </div>;
}

function RequestStatus({ resolved }: { resolved: boolean }) {
  const t = useT();
  const label = resolved ? t('已解决', 'Resolved') : t('待协助', 'Needs help');
  return <Tooltip content={label}>{tip => (
    <span {...tip} role="img" aria-label={label} tabIndex={0} className="communication-status" data-resolved={resolved} />
  )}</Tooltip>;
}

function Discussion({ id, showOriginal, onChanged, revision, onReply, active = true, administrator = false }: {
  id: string; showOriginal: boolean; onChanged: () => void; revision: number; active?: boolean; administrator?: boolean; onReply: (post: Post) => void;
}) {
  const resource = useChatResource<PostDetail>(`post?id=${encodeURIComponent(id)}`, active);
  const { reload } = resource;
  useEffect(() => { if (revision > 0) reload(); }, [revision, reload]);
  const data = resource.error && resource.error.status >= 400 && resource.error.status < 500 ? undefined : resource.data;
  const changed = () => { reload(); onChanged(); };
  return <div className="communication-thread">
    <ErrorNotice error={resource.error} retry={reload} />
    {resource.loading && !data && <ClientLoadStatus />}
    {data && <>
      {showOriginal && <AuthorName name={data.post.name} />}
      {data.post.kind !== 'text'
        ? <PostCard post={data.post} canResolve={data.canResolve} canPin={administrator && data.post.kind === 'announcement'}
            onChanged={changed} onReply={onReply}>
            {data.replies.length > 0 && <Replies replies={data.replies} />}
          </PostCard>
        : <>
          {showOriginal && <div className="chat-message-surface communication-bubble"><p className="chat-message-text communication-body">{data.post.body}</p></div>}
          <div className="communication-card-actions"><PostActions post={data.post} canResolve={false} onChanged={changed} onReply={onReply} /></div>
          {data.replies.length > 0 && <ReplyCard><Replies replies={data.replies} /></ReplyCard>}
        </>}
    </>}
  </div>;
}

export default function Communication({ administrator, actor, directory }: { administrator: boolean; actor: StaffActor; directory: MemberDirectory }) {
  const t = useT();
  const [id, setId] = useQueryState('post', parseAsString.withOptions({ history: 'push' }));
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState(() => new Set(id ? [id] : []));
  const [replyTo, setReplyTo] = useState<ReplyTarget | null>(null);
  const [replyRevision, setReplyRevision] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const initialLink = useRef(id);
  const resource = useChatResource<PostList>(`posts?page=${page}`);
  const data = resource.error && resource.error.status >= 400 && resource.error.status < 500 ? undefined : resource.data;
  const newest = data?.posts[0]?.id;
  const chronological = data?.posts.slice().reverse() ?? [];
  const pinned = data?.pinned;
  const showLinkedId = id && expanded.has(id) && data && !data.posts.some(post => post.id === id) ? id : null;

  useEffect(() => {
    if (id) setExpanded(current => current.has(id) ? current : new Set([...current, id]));
  }, [id]);

  useEffect(() => {
    if (showLinkedId) document.getElementById(`communication-post-${showLinkedId}`)?.scrollIntoView({ block: 'start' });
  }, [showLinkedId]);

  // Follow new messages only while the reader is near the end of the feed.
  useEffect(() => {
    if (!newest) return;
    const frame = requestAnimationFrame(() => {
      if (!list.current) return;
      if (initialLink.current) {
        document.getElementById(`communication-post-${initialLink.current}`)?.scrollIntoView({ block: 'nearest' });
        initialLink.current = null;
      } else if (follow.current) {
        list.current.scrollTop = page === 1 ? list.current.scrollHeight : 0;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [newest, page]);

  function expand(postId: string) {
    setExpanded(current => current.has(postId) ? current : new Set([...current, postId]));
    if (postId !== id) void setId(postId);
  }

  function collapse(postId: string) {
    setExpanded(current => {
      const next = new Set(current);
      next.delete(postId);
      return next;
    });
    if (postId === id) void setId(null);
  }

  function openPinned(postId: string) {
    expand(postId);
    requestAnimationFrame(() => {
      document.getElementById(`communication-post-${postId}`)?.scrollIntoView({ block: 'start' });
    });
  }

  const openReply = (post: Post) => {
    setReplyTo(current => current?.id === post.id ? current : {
      id: post.id, label: post.title || post.workDate || post.body, name: post.name,
    });
  };

  return <div className="workspace-communication">
    <div className="communication-toolbar">
      {!!pinned?.length && <PinnedAnnouncements items={pinned} administrator={administrator} onOpen={openPinned} onChanged={resource.reload} />}
      {data?.hasMore && <Button variant="secondary" disabled={resource.loading} onClick={() => { follow.current = true; setPage(page + 1); }}>{t('更早的消息', 'Older messages')}</Button>}
      {page > 1 && <Button variant="secondary" disabled={resource.loading} onClick={() => { follow.current = true; setPage(page - 1); }}>{t('较新的消息', 'Newer messages')}</Button>}
    </div>
    <div className="communication-scroller" ref={list} onScroll={event => {
      const node = event.currentTarget;
      follow.current = node.scrollHeight - node.scrollTop - node.clientHeight < 80;
    }}>
      <ErrorNotice error={resource.error} retry={resource.reload} />
      {resource.loading && !data && <ClientLoadStatus />}
      {data?.posts.length === 0 && !id && <p className="staff-empty">{t('还没有消息。', 'There are no messages yet.')}</p>}
      {showLinkedId && <div className="communication-linked" id={`communication-post-${showLinkedId}`}>
        <Button className="communication-ghost" variant="secondary" action="collapse" onClick={() => collapse(showLinkedId)}>{t('收起会话', 'Close thread')}</Button>
        <Discussion key={showLinkedId} id={showLinkedId} showOriginal administrator={administrator} onChanged={resource.reload} revision={replyRevision} onReply={openReply} />
      </div>}
      <ol className="communication-feed" aria-label={t('团队消息', 'Team messages')}>
        {chronological.map((post, index) => {
          const open = expanded.has(post.id);
          const template = post.kind === 'text' ? null : templates[post.kind];
          const timestamp = Number(post.createdAt);
          const previous = chronological[index - 1];
          const previousTime = previous ? Number(previous.createdAt) : undefined;
          return <li key={post.id} className="communication-entry">
            {startsChatTimeGroup(timestamp, previousTime) && <MessageGroupTime timestamp={timestamp} previous={previousTime} />}
            <div id={`communication-post-${post.id}`} className="communication-message" data-own={post.memberId === actor.id}>
              <Avatar {...post} />
              <div className="communication-message-content">
                <AuthorName name={post.name} />
                {template
                  ? <PostCard post={post} canResolve={post.kind === 'help' && (administrator || actor.id === post.memberId)}
                      canPin={administrator && post.kind === 'announcement'} onChanged={resource.reload} onReply={openReply}>
                      {post.replyCount > 0 && <CardReplies id={post.id} count={post.replyCount} />}
                    </PostCard>
                  : <div className="chat-message-surface communication-bubble" data-own={post.memberId === actor.id}>
                      <p className="chat-message-text communication-body">{post.body}</p>
                    </div>}
                {!template && <><div className="communication-message-actions">
                  {!open && (post.replyCount > 0
                    ? <Button className="communication-ghost communication-reply-count" variant="secondary" action="reply"
                        iconOnly={false} aria-label={t(`${post.replyCount} 条回复`, `${post.replyCount} replies`)}
                        onClick={() => expand(post.id)}>{post.replyCount}</Button>
                    : <Button className="communication-ghost" variant="secondary" action="reply" onClick={() => openReply(post)}>{t('回复', 'Reply')}</Button>)}
                  {open && <Button className="communication-ghost" variant="secondary" action="collapse"
                    onClick={() => collapse(post.id)}>{t('收起回复', 'Hide replies')}</Button>}
                </div>
                <MoreTogglePanel expanded={open} className="communication-reveal">
                  <Discussion id={post.id} active={open} showOriginal={false} onChanged={resource.reload} revision={replyRevision} onReply={openReply} />
                </MoreTogglePanel></>}
              </div>
            </div>
          </li>;
        })}
      </ol>
    </div>
    <Composer administrator={administrator} actor={actor} directory={directory} replyTo={replyTo} onCancelReply={() => setReplyTo(null)} onSent={replyId => {
      resource.reload();
      if (replyId) { expand(replyId); setReplyRevision(value => value + 1); }
      else { follow.current = true; setPage(1); }
    }} />
  </div>;
}
