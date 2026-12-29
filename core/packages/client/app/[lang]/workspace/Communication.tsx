'use client';

import { loadReportHours } from './report-hours';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { parseAsString, useQueryState } from 'nuqs';
import { ArrowDown, Target, ClipboardList, Megaphone, MessageCircle, MessageSquarePlus, Pin, Plus } from '@app-foundation/icons/lucide';
import { ErrorNotice, Field, Form, ReportEditor, useResource, useWorkspace, value, type ReportDetail, type MemberDirectory, type StaffActor } from '@app-foundation/workspace-ui';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import type { AvatarSource } from '@cuberoot/shared/account-avatar';
import { useT } from '@/hooks/useT';
import { LoadMoreSentinel } from '@/components/LoadMoreSentinel';
import { Spinner } from '@/components/Spinner/Spinner';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { MoreTogglePanel } from '@/components/MoreToggle';
import { CompactSelect } from '@/components/CompactSelect';
import { Tooltip } from '@/components/Tooltip';
import { resolveAccountAvatar } from '@/lib/account-avatar';
import { copyClipboardText } from '@/lib/clipboard';
import { WorkspaceButton as Button, WorkspaceDialog } from './WorkspaceControls';
import { CommunicationImages, usePastedImages } from './CommunicationImages';
import { ReportProgressContent } from './ReportProgressContent';
import { devCommunicationCanRefresh } from './DevCommunicationSession';
import { startsChatTimeGroup } from '@cuberoot/app-ui/chat-time';
import '@cuberoot/app-ui/chat-surfaces.css';
import './communication.css';

type Template = 'goal' | 'update' | 'help' | 'feedback' | 'announcement';
type Kind = 'text' | Template;
const templates = {
  goal: { label: ['今日目标', 'Today’s goal'], Icon: Target },
  update: { label: ['今日进展', 'Today’s progress'], Icon: ClipboardList },
  help: { label: ['问题反馈', 'Issue report'], Icon: MessageSquarePlus },
  feedback: { label: ['反馈', 'Feedback'], Icon: MessageCircle },
  announcement: { label: ['公告', 'Announcement'], Icon: Megaphone },
} satisfies Record<Template, { label: [string, string]; Icon: typeof ClipboardList }>;
const templateKinds = ['goal', 'update', 'help', 'announcement'] as const;

type Author = { imageCount?: number; memberId: number; name: string; avatar?: string; avatarSource?: AvatarSource; avatarPreset?: string; createdAt: string };
type Post = Author & { id: string; revision?: string; kind: Kind; title: string; body: string; link: string; workDate?: string; startHour?: number | null; endHour?: number | null; resolved: boolean; pinned: boolean };
type Reply = Author & { id: string; body: string };
type PinnedAnnouncement = Pick<Post, 'id' | 'title'>;
type PostList = { posts: (Post & { replyCount: number })[]; hasMore: boolean; pinned: PinnedAnnouncement[] };
type PostDetail = { post: Post; replies: Reply[]; canResolve: boolean };
type ReplyTarget = { id: string; label: string; name: string };

type OutgoingMessage = {
  images: string[];
  id: string; kind: Exclude<Kind, 'update' | 'feedback'>; body: string; title: string; link: string;
  replyTo: ReplyTarget | null; createdAt: string;
};
type Delivery = { message: OutgoingMessage; state: 'sending' | 'sent' | 'failed' };

function useChatResource<T>(path: string, active = true) {
  const resource = useResource<T>(path);
  const { loading, reload } = resource;
  useEffect(() => {
    if (!active || loading) return;
    const sync = () => {
      if (!document.hidden && navigator.onLine && devCommunicationCanRefresh()) reload();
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

function DraftImages({ attachments }: { attachments: ReturnType<typeof usePastedImages> }) {
  const t = useT();
  return <>
    {attachments.error && <p role="alert">{attachments.error}</p>}
    {attachments.sources.length > 0 && <div className="staff-actions communication-image-draft">
      {attachments.pending ? <Spinner size={16} /> : <CommunicationImages count={attachments.sources.length} sources={attachments.sources} />}
      <Button variant="secondary" action="cancel" onClick={attachments.clear}>{t('移除图片', 'Remove images')}</Button>
    </div>}
  </>;
}

type EditableTemplate = 'goal' | 'help' | 'announcement';
type TemplateDraft = Pick<Post, 'id' | 'title' | 'body' | 'link'> & { kind: EditableTemplate; revision: string; images: string[] };

function TemplateEditor({ kind, draft, submit }: {
  kind: EditableTemplate; draft?: TemplateDraft;
  submit: (fields: Pick<OutgoingMessage, 'body' | 'title' | 'link' | 'images'>) => Promise<void>;
}) {
  const t = useT();
  const [body, setBody] = useState(draft?.body ?? '');
  const attachments = usePastedImages(kind, draft?.images);
  const canSend = !attachments.pending && !attachments.oversized && (!!body.trim() || attachments.sources.length > 0);
  return <Form submit={async data => {
    if (canSend) await submit({ title: value(data, 'title'), body, link: value(data, 'link'), images: attachments.sources });
  }}>
    {kind !== 'goal' && <>
      <Field label={t('标题', 'Title')}><input name="title" defaultValue={draft?.title} maxLength={120} required /></Field>
      <Field label={t('相关链接（可选）', 'Related HTTPS link (optional)')}><input name="link" defaultValue={draft?.link} type="url" maxLength={2000} placeholder="https://" /></Field>
    </>}
    <Field label={t('正文', 'Message body')}><textarea name="body" rows={5} maxLength={5000}
      value={body} onChange={event => setBody(event.target.value)} onPaste={kind === 'goal' ? undefined : attachments.paste}
      required={!attachments.sources.length} /></Field>
    <DraftImages attachments={attachments} />
    <Button type="submit" action={draft ? 'save' : 'send'} iconOnly={false} disabled={!canSend}>{draft ? t('保存修改', 'Save changes') : t('发送', 'Send')}</Button>
  </Form>;
}

function EditTemplateMessage({ post, actor, onClose, onSaved }: {
  post: Post; actor: StaffActor; onClose: () => void; onSaved: (updated?: Post) => void;
}) {
  const t = useT();
  const { api } = useWorkspace();
  const path = post.kind === 'update' ? `detail?id=${encodeURIComponent(post.id.slice('report:'.length))}` : `post-edit?id=${encodeURIComponent(post.id)}`;
  const { data, error, reload } = useResource<TemplateDraft | ReportDetail>(path);
  if (post.kind === 'text') return null;
  const label = t(...templates[post.kind].label);
  return <WorkspaceDialog key={data ? 'editor' : 'loading'} wide title={t(`编辑${label}`, `Edit ${label}`)} onClose={onClose}>
    <ErrorNotice error={error} retry={reload} />
    {!data && !error && <ClientLoadStatus />}
    {data && ('report' in data
      ? <div className="communication-progress-editor"><ReportEditor actor={actor} report={data.report} onSaved={() => onSaved()} /></div>
      : <TemplateEditor draft={data} kind={data.kind} submit={async fields => {
          const updated = await api<Post>('post-edit', { ...fields, id: data.id, kind: data.kind, revision: data.revision });
          onSaved(updated);
        }} />)}
  </WorkspaceDialog>;
}

function Composer({ administrator, actor, directory, replyTo, onCancelReply, onSend, onReportSaved }: {
  administrator: boolean;
  actor: StaffActor;
  directory: MemberDirectory;
  replyTo: ReplyTarget | null;
  onCancelReply: () => void;
  onSend: (message: OutgoingMessage) => void;
  onReportSaved: () => void;
}) {
  const t = useT();
  const [selectedTemplate, setSelectedTemplate] = useState<typeof templateKinds[number] | null>(null);
  const [text, setText] = useState('');
  const [replyDraft, setReplyDraft] = useState<{ postId: string; body: string } | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const message = replyTo ? (replyDraft?.postId === replyTo.id ? replyDraft.body : '') : text;
  const attachments = usePastedImages(replyTo?.id ?? 'text');
  const canSend = !attachments.pending && !attachments.oversized && (!!message.trim() || attachments.sources.length > 0);
  const setMessage = (body: string) => {
    if (replyTo) setReplyDraft({ postId: replyTo.id, body });
    else setText(body);
  };

  useEffect(() => {
    if (replyTo) input.current?.focus({ preventScroll: true });
  }, [replyTo]);

  return <><div className="communication-composer" data-reply={!!replyTo}>
    <form onSubmit={event => {
      event.preventDefault();
      if (!canSend) return;
      onSend({ id: crypto.randomUUID(), kind: 'text', title: '', body: message, link: '',
        images: attachments.sources, replyTo, createdAt: String(Date.now()) });
      attachments.clear();
      setMessage('');
      if (replyTo) onCancelReply();
      input.current?.focus({ preventScroll: true });
    }}>
      <fieldset className="staff-form">
        {replyTo && <div className="communication-compose-context communication-reply-context">
          <div className="communication-reply-summary" id="communication-reply-context"><strong>{t(`回复 ${replyTo.name}`, `Reply to ${replyTo.name}`)}</strong><span>{replyTo.label}</span></div>
          <Button className="communication-ghost communication-cancel-reply" action="cancel" variant="secondary" onClick={onCancelReply}>{t('取消回复', 'Cancel reply')}</Button>
        </div>}
        <DraftImages attachments={attachments} />
        <div className="chat-compose-row communication-input-row">
          {!replyTo && <CompactSelect ariaLabel={t('添加模板', 'Add a template')} side="top" keyboardListNavigation
            unstyledTrigger triggerClassName="communication-template-trigger" triggerTooltip={t('添加模板', 'Add a template')}
            label={<Plus size={20} aria-hidden="true" />}
            items={templateKinds.filter(key => key !== 'announcement' || administrator).map(key => {
              const { Icon, label } = templates[key];
              return { value: key, label: <span className="communication-template-option"><Icon size={16} aria-hidden="true" />{t(...label)}</span> };
            })}
            onChange={setSelectedTemplate} />}
          <textarea ref={input} className="chat-compose-input communication-draft" name="body" aria-label={t('消息正文', 'Message body')}
            aria-describedby={replyTo ? 'communication-reply-context' : undefined}
            rows={1} maxLength={replyTo ? 2000 : 5000} onPaste={attachments.paste} required={!attachments.sources.length} value={message} onChange={event => setMessage(event.target.value)}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing) return;
              if (replyTo && event.key === 'Escape') { event.preventDefault(); onCancelReply(); return; }
              if (event.key !== 'Enter' || event.shiftKey) return;
              event.preventDefault();
              if (canSend) event.currentTarget.form?.requestSubmit();
            }} />
          <Button type="submit" action="send" disabled={!canSend}>{t('发送', 'Send')}</Button>
        </div>
      </fieldset>
    </form>
  </div>
  {selectedTemplate && <WorkspaceDialog wide title={selectedTemplate === 'update' ? t('记录今日进展', 'Record today’s progress') : t(...templates[selectedTemplate].label)}
    onClose={() => setSelectedTemplate(null)}>
    {selectedTemplate === 'update'
      ? <div className="communication-progress-editor"><ReportEditor actor={actor} directory={directory} loadHours={administrator ? loadReportHours : undefined} onSaved={() => { setSelectedTemplate(null); onReportSaved(); }} /></div>
      : <TemplateEditor kind={selectedTemplate} submit={async fields => {
          onSend({ ...fields, id: crypto.randomUUID(), kind: selectedTemplate, replyTo: null, createdAt: String(Date.now()) });
          setSelectedTemplate(null);
        }} />}
  </WorkspaceDialog>}
  </>;
}

function MessageAction({ action, label, run }: {
  action: 'pin' | 'unpin' | 'resolve' | 'reopen'; label: string; run: () => Promise<void>;
}) {
  const t = useT();
  const [status, setStatus] = useState<'idle' | 'pending' | 'failed'>('idle');
  const running = useRef(false);
  const replay = t(`${label}失败，点击重试`, `${label} failed. Retry`);
  const busy = status === 'pending';
  const failed = status === 'failed';
  async function execute() {
    if (running.current) return;
    running.current = true;
    setStatus('pending');
    try {
      await run();
      setStatus('idle');
    } catch {
      setStatus('failed');
    } finally {
      running.current = false;
    }
  }
  return <>
    <Button className="communication-ghost communication-message-action" variant="secondary"
      action={busy || failed ? 'reload' : action} aria-disabled={busy || undefined} aria-busy={busy || undefined}
      data-failed={failed || undefined} onClick={() => void execute()}>
      {failed ? replay : label}
    </Button>
    <span className="sr-only" role="alert">{failed ? replay : ''}</span>
  </>;
}

function PinAction({ id, pinned, onChanged }: { id: string; pinned: boolean; onChanged: () => void }) {
  const t = useT();
  const { api } = useWorkspace();
  return <MessageAction action={pinned ? 'unpin' : 'pin'}
    label={pinned ? t('取消置顶', 'Unpin announcement') : t('置顶公告', 'Pin announcement')}
    run={async () => { await api('post-pin', { id, pinned: !pinned }); onChanged(); }} />;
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

type PostActionsProps = { onEdit?: (post: Post) => void; post: Post; canResolve: boolean; canPin?: boolean; onChanged: () => void; onReply: (post: Post) => void };

function PostActions({ post, onEdit, canResolve, canPin, onChanged, onReply }: PostActionsProps) {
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
    if (await copyClipboardText(url.href)) {
      setCopied(true);
    } else {
      setShareLink(url.href);
    }
  }

  return <>
    <div className="communication-thread-actions">
      {onEdit && post.kind !== 'text' && post.kind !== 'feedback' && <Button className="communication-ghost" variant="secondary" action="edit" onClick={() => onEdit(post)}>{t('编辑', 'Edit')}</Button>}
      <Button className="communication-ghost" variant="secondary" action="reply" onClick={() => onReply(post)}>{t('回复', 'Reply')}</Button>
      <Button className="communication-ghost" variant="secondary" action={copied ? 'save' : 'copy'} onClick={() => void copyLink()}>
        {copied ? t('已复制链接', 'Link copied') : t('复制链接', 'Copy link')}
      </Button>
      {canPin && typeof post.pinned === 'boolean' && <PinAction id={post.id} pinned={post.pinned} onChanged={onChanged} />}
      {canResolve && <MessageAction action={post.resolved ? 'reopen' : 'resolve'}
        label={post.resolved ? t('重新打开', 'Reopen request') : t('标记已解决', 'Mark resolved')}
        run={async () => { await api('post-resolution', { id: post.id, resolved: !post.resolved }); onChanged(); }} />}
    </div>
    {shareLink && <WorkspaceDialog title={t('复制链接', 'Copy link')} onClose={() => setShareLink('')}>
      <Field label={t('分享链接', 'Share link')}><input readOnly value={shareLink} onFocus={event => event.currentTarget.select()} /></Field>
    </WorkspaceDialog>}
    <span className="sr-only" role="status">{copied ? t('已复制链接', 'Link copied') : ''}</span>
  </>;
}

function Replies({ replies, postId }: { replies: Reply[]; postId: string }) {
  return replies.map(item => <div key={item.id} className="communication-reply">
    <Avatar {...item} />
    <div><AuthorName name={item.name} /><CommunicationImages count={item.imageCount ?? 0} id={item.id} source={postId.startsWith('report:') ? 'comment' : 'reply'} />{item.body && <p className="chat-message-text communication-body">{item.body}</p>}</div>
  </div>);
}

function ReplyCard({ children }: { children: ReactNode }) {
  return <div className="chat-message-surface communication-reply-card">{children}</div>;
}

function ChatLoadRetry({ error, retry }: { error?: Error; retry: () => void }) {
  const t = useT();
  if (!error) return null;
  return <div className="communication-load-retry">
    <Button className="communication-ghost communication-message-action" variant="secondary" action="reload"
      data-failed="true" onClick={retry}>{t('加载失败，点击重试', 'Could not load. Retry')}</Button>
    <span className="sr-only" role="alert">{error.message}</span>
  </div>;
}

function CardReplies({ id, count }: { id: string; count: number }) {
  const { data, error, reload } = useResource<PostDetail>(`post?id=${encodeURIComponent(id)}`);
  const previous = useRef(count);
  useEffect(() => {
    if (count !== previous.current) reload();
    previous.current = count;
  }, [count, reload]);
  const replies = error && error.status >= 400 && error.status < 500 ? undefined : data?.replies;
  return <><ChatLoadRetry error={error} retry={reload} />{replies && <Replies postId={id} replies={replies} />}</>;
}

type PinnedJump = { id: string };

function revealPinnedCard(card: HTMLElement) {
  const list = card.closest<HTMLElement>('.communication-scroller');
  const message = card.closest<HTMLElement>('.communication-message, .communication-linked');
  if (!list || !message) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const offset = message.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientTop;
  const top = Math.max(0, Math.min(list.scrollTop + offset, list.scrollHeight - list.clientHeight));
  let animation: Animation | undefined;
  function highlight() {
    const tint = 'color-mix(in srgb, var(--article-red) 32%, var(--muted))';
    animation = card.animate([
      { backgroundColor: tint, offset: 0 },
      { backgroundColor: tint, offset: reducedMotion ? 1 : 0.4 },
      { backgroundColor: getComputedStyle(card).backgroundColor },
    ], { duration: 1100, easing: 'ease-out' });
  }

  if (Math.abs(list.scrollTop - top) <= 1 || reducedMotion) {
    list.scrollTo({ top, behavior: 'instant' });
    highlight();
  } else {
    list.addEventListener('scrollend', highlight, { once: true });
    list.scrollTo({ top, behavior: 'smooth' });
  }
  return () => {
    list.removeEventListener('scrollend', highlight);
    animation?.cancel();
  };
}

function PostCard({ post, children, pinnedJump, ...actions }: PostActionsProps & { children?: ReactNode; pinnedJump?: PinnedJump }) {
  const t = useT();
  const card = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (pinnedJump && card.current) return revealPinnedCard(card.current);
  }, [pinnedJump]);
  if (post.kind === 'text') return null;
  const { Icon, label } = templates[post.kind];
  return <div className="communication-card-stack">
    <article ref={card} className="chat-message-surface communication-card" data-kind={post.kind}>
      <header className="communication-card-header">
        <span className="communication-card-type" role="img" aria-label={t(...label)} title={t(...label)}><Icon size={16} aria-hidden="true" /></span>
        <h3 className="communication-card-title">{post.title || t(...label)}</h3>
        {post.kind === 'help' && <RequestStatus resolved={post.resolved} />}
      </header>
      <CommunicationImages key={post.revision} count={post.imageCount ?? 0} id={post.id} />
      {post.body && (post.kind === 'update'
        ? <ReportProgressContent value={post.body} compact className="chat-message-text communication-body" />
        : <p className="chat-message-text communication-body">{post.body}</p>)}
      {post.link && <a className="communication-link" href={post.link} target="_blank" rel="noopener noreferrer">{post.link}</a>}
      {post.workDate && <div className="communication-meta">{post.workDate}
        {post.startHour != null && post.endHour != null && ` ${String(post.startHour).padStart(2, '0')}:00–${String(post.endHour).padStart(2, '0')}:00`}
      </div>}
    </article>
    <div className="communication-card-actions"><PostActions post={post} {...actions} /></div>
    {children && <ReplyCard>{children}</ReplyCard>}
  </div>;
}

function RequestStatus({ resolved }: { resolved: boolean }) {
  const t = useT();
  const label = resolved ? t('已解决', 'Resolved') : t('待解决', 'Unresolved');
  return <Tooltip content={label}>{tip => (
    <span {...tip} role="img" aria-label={label} tabIndex={0} className="communication-status" data-resolved={resolved} />
  )}</Tooltip>;
}

function Discussion({ id, showOriginal, actorId, onEdit, pinnedJump, onChanged, revision, onReply, active = true, administrator = false }: {
  id: string; showOriginal: boolean; actorId?: number; onEdit?: (post: Post) => void; pinnedJump?: PinnedJump; onChanged: () => void; revision: number; active?: boolean; administrator?: boolean; onReply: (post: Post) => void;
}) {
  const resource = useChatResource<PostDetail>(`post?id=${encodeURIComponent(id)}`, active);
  const { reload } = resource;
  useEffect(() => { if (revision > 0) reload(); }, [revision, reload]);
  const data = resource.error && resource.error.status >= 400 && resource.error.status < 500 ? undefined : resource.data;
  const changed = () => { reload(); onChanged(); };
  return <div className="communication-thread">
    {data ? <ChatLoadRetry error={resource.error} retry={reload} /> : <ErrorNotice error={resource.error} retry={reload} />}
    {resource.loading && !data && <ClientLoadStatus />}
    {data && <>
      {showOriginal && <AuthorName name={data.post.name} />}
      {data.post.kind !== 'text'
        ? <PostCard post={data.post} onEdit={actorId === data.post.memberId ? onEdit : undefined} pinnedJump={pinnedJump} canResolve={data.canResolve} canPin={administrator && data.post.kind === 'announcement'}
            onChanged={changed} onReply={onReply}>
            {data.replies.length > 0 && <Replies postId={id} replies={data.replies} />}
          </PostCard>
        : <>
          {showOriginal && <div className="chat-message-surface communication-bubble"><CommunicationImages count={data.post.imageCount ?? 0} id={id} />{data.post.body && <p className="chat-message-text communication-body">{data.post.body}</p>}</div>}
          <div className="communication-card-actions"><PostActions post={data.post} canResolve={false} onChanged={changed} onReply={onReply} /></div>
          {data.replies.length > 0 && <ReplyCard><Replies postId={id} replies={data.replies} /></ReplyCard>}
        </>}
    </>}
  </div>;
}

function scrollToChatPost(list: HTMLElement | null, id: string, align: 'start' | 'nearest') {
  const target = document.getElementById(`communication-post-${id}`);
  if (!list || !target || !list.contains(target)) return;

  const top = list.getBoundingClientRect().top + list.clientTop;
  const bottom = top + list.clientHeight;
  const rect = target.getBoundingClientRect();
  if (align === 'start') {
    list.scrollTop += rect.top - top;
  } else if (rect.top < top && rect.bottom < bottom) {
    list.scrollTop += Math.max(rect.top - top, rect.bottom - bottom);
  } else if (rect.bottom > bottom && rect.top > top) {
    list.scrollTop += Math.min(rect.top - top, rect.bottom - bottom);
  }
}

export default function Communication({ administrator, actor, directory, onReady }: {
  administrator: boolean; actor: StaffActor; directory: MemberDirectory; onReady?: () => void;
}) {
  const t = useT();
  const [id, setId] = useQueryState('post', parseAsString.withOptions({ history: 'push' }));
  const { api } = useWorkspace();
  const [editing, setEditing] = useState<Post | null>(null);
  const [outbox, setOutbox] = useState<Delivery[]>([]);
  const [history, setHistory] = useState<PostList['posts']>([]);
  const [hasOlder, setHasOlder] = useState<boolean>();
  const [historyError, setHistoryError] = useState<Error>();
  const nextPage = useRef(2);
  const loadingHistory = useRef(false);
  const scrollAnchor = useRef<{ element: HTMLElement; top: number } | null>(null);
  const [pinnedJump, setPinnedJump] = useState<PinnedJump>();
  const [expanded, setExpanded] = useState(() => new Set(id ? [id] : []));
  const [replyTo, setReplyTo] = useState<ReplyTarget | null>(null);
  const [replyRevision, setReplyRevision] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const feedEnd = useRef<HTMLDivElement>(null);
  const [showLatest, setShowLatest] = useState(false);
  const latestLabel = t('回到最新消息', 'Jump to latest message');
  useEffect(() => {
    if (!list.current || !feedEnd.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setShowLatest(!entry.isIntersecting), {
      root: list.current,
      rootMargin: '0px 0px 320px',
    });
    observer.observe(feedEnd.current);
    return () => observer.disconnect();
  }, []);

  function jumpToLatest() {
    const node = list.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  const follow = useRef(true);
  const initialLink = useRef(id);
  const resource = useChatResource<PostList>('posts?page=1');
  const loaded = Boolean(resource.data || resource.error);
  useEffect(() => {
    if (loaded) onReady?.();
  }, [loaded, onReady]);
  const data = resource.error && resource.error.status >= 400 && resource.error.status < 500 ? undefined : resource.data;
  const posts = new Map((data?.posts ?? []).map(post => [post.id, post]));
  if (data) for (const post of history) {
    if (!posts.has(post.id)) posts.set(post.id, post);
  }
  const chronological = Array.from(posts.values()).reverse();
  const retryLabel = t('发送失败，点击重试', 'Send failed. Retry');
  const deliveries = new Map(outbox.map(item => [item.message.id, item]));
  for (const { message } of outbox) {
    if (!posts.has(message.id)) chronological.push({ ...message, memberId: actor.id, name: actor.name,
      kind: message.replyTo ? 'text' : message.kind, pinned: false, resolved: false, replyCount: 0 });
  }
  const newest = chronological.at(-1)?.id;

  useEffect(() => {
    if (!data?.posts.length) return;
    const confirmed = new Set(data.posts.map(post => post.id));
    setOutbox(current => current.some(item => confirmed.has(item.message.id))
      ? current.filter(item => !confirmed.has(item.message.id)) : current);
  }, [data]);

  async function send(message: OutgoingMessage) {
    follow.current = true;
    setOutbox(current => {
      const delivery: Delivery = { message, state: 'sending' };
      return current.some(item => item.message.id === message.id)
        ? current.map(item => item.message.id === message.id ? delivery : item) : [...current, delivery];
    });
    const { id, body, kind, title, link, replyTo, images } = message;
    try {
      if (replyTo) {
        await api('post-reply', { id, body, images, postId: replyTo.id });
        expand(replyTo.id);
        setReplyRevision(value => value + 1);
        setOutbox(current => current.filter(item => item.message.id !== id));
      } else {
        await api('post', { id, body, kind, title, link, images });
        setOutbox(current => current.map(item => item.message.id === id ? { ...item, state: 'sent' } : item));
      }
      resource.reload();
    } catch {
      setOutbox(current => current.map(item => item.message.id === id ? { ...item, state: 'failed' } : item));
    }
  }
  const pinned = data?.pinned;
  const showLinkedId = id && expanded.has(id) && data && !posts.has(id) ? id : null;

  useEffect(() => {
    if (id) setExpanded(current => current.has(id) ? current : new Set([...current, id]));
  }, [id]);

  useEffect(() => {
    if (showLinkedId && pinnedJump?.id !== showLinkedId) scrollToChatPost(list.current, showLinkedId, 'start');
  }, [showLinkedId, pinnedJump]);

  // Follow new messages only while the reader is near the end of the feed.
  useEffect(() => {
    if (!newest) return;
    const frame = requestAnimationFrame(() => {
      if (!list.current) return;
      if (initialLink.current) {
        scrollToChatPost(list.current, initialLink.current, 'nearest');
        initialLink.current = null;
      } else if (follow.current) {
        list.current.scrollTop = list.current.scrollHeight;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [newest]);

  async function loadOlder() {
    const node = list.current;
    if (!node || !data || !(hasOlder ?? data.hasMore) || loadingHistory.current) return;
    loadingHistory.current = true;
    setHistoryError(undefined);
    try {
      const older = await api<PostList>(`posts?page=${nextPage.current}`);
      const first = node.querySelector<HTMLElement>('.communication-entry');
      if (first) scrollAnchor.current = { element: first, top: first.getBoundingClientRect().top };
      nextPage.current++;
      setHistory(previous => {
        const merged = new Map([...data.posts, ...previous, ...older.posts].map(post => [post.id, post]));
        return Array.from(merged.values());
      });
      setHasOlder(older.hasMore);
    } catch (error) {
      setHistoryError(error as Error);
    } finally {
      loadingHistory.current = false;
    }
  }

  useLayoutEffect(() => {
    const anchor = scrollAnchor.current;
    if (anchor && list.current && anchor.element.isConnected) {
      list.current.scrollTop += anchor.element.getBoundingClientRect().top - anchor.top;
    }
    scrollAnchor.current = null;
  }, [history]);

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
    follow.current = false;
    setPinnedJump({ id: postId });
    expand(postId);
  }

  const openReply = (post: Post) => {
    setReplyTo(current => current?.id === post.id ? current : {
      id: post.id, label: post.title || post.workDate || post.body, name: post.name,
    });
  };

  return <div className="workspace-communication">
    {!!pinned?.length && <div className="communication-toolbar">
      <PinnedAnnouncements items={pinned} administrator={administrator} onOpen={openPinned} onChanged={resource.reload} />
    </div>}
    <div className="communication-scroller" ref={list} onScroll={event => {
      const node = event.currentTarget;
      follow.current = node.scrollHeight - node.scrollTop - node.clientHeight < 80;
    }}>
      {!data && <ErrorNotice error={resource.error} retry={resource.reload} />}
      {data && (hasOlder ?? data.hasMore) && !historyError && <LoadMoreSentinel key={chronological[0]?.id} onLoadMore={loadOlder} />}
      {resource.loading && !data && <ClientLoadStatus />}
      {data && chronological.length === 0 && !id && <p className="staff-empty">{t('还没有消息。', 'There are no messages yet.')}</p>}
      {showLinkedId && <div className="communication-linked" id={`communication-post-${showLinkedId}`}>
        <Button className="communication-ghost" variant="secondary" action="collapse" onClick={() => collapse(showLinkedId)}>{t('收起会话', 'Close thread')}</Button>
        <Discussion key={showLinkedId} id={showLinkedId} showOriginal actorId={actor.id} onEdit={setEditing} pinnedJump={pinnedJump?.id === showLinkedId ? pinnedJump : undefined} administrator={administrator} onChanged={resource.reload} revision={replyRevision} onReply={openReply} />
      </div>}
      <ol className="communication-feed" aria-label={t('团队消息', 'Team messages')}>
        {chronological.map((post, index) => {
          const delivery = posts.has(post.id) ? undefined : deliveries.get(post.id);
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
                {delivery ? <div className="communication-outgoing">
                  <div className="communication-delivery-status">
                    {delivery.state === 'sending' && <span role="status" aria-label={t('发送中', 'Sending')}><Spinner size={16} /></span>}
                    {delivery.state === 'failed' && <Tooltip content={retryLabel}>{tip => (
                      <button {...tip} type="button" className="communication-retry" aria-label={retryLabel} onClick={() => void send(delivery.message)}>
                        <span aria-hidden="true">!</span>
                      </button>
                    )}</Tooltip>}
                  </div>
                  <div className="chat-message-surface communication-bubble" data-own="true">
                    {delivery.message.replyTo && <small>{t(`回复 ${delivery.message.replyTo.name}`, `Reply to ${delivery.message.replyTo.name}`)}</small>}
                    {template && <strong>{post.title || t(...template.label)}</strong>}
                    <CommunicationImages count={delivery.message.images.length} sources={delivery.message.images} />
                    {post.body && <p className="chat-message-text communication-body">{post.body}</p>}
                  </div>
                </div> : template
                  ? <PostCard post={post} onEdit={actor.id === post.memberId ? setEditing : undefined} pinnedJump={pinnedJump?.id === post.id ? pinnedJump : undefined} canResolve={post.kind === 'help' && (administrator || actor.id === post.memberId)}
                      canPin={administrator && post.kind === 'announcement'} onChanged={resource.reload} onReply={openReply}>
                      {post.replyCount > 0 && <CardReplies id={post.id} count={post.replyCount} />}
                    </PostCard>
                  : <div className="chat-message-surface communication-bubble" data-own={post.memberId === actor.id}>
                      <CommunicationImages key={post.revision} count={post.imageCount ?? 0} id={post.id} />
                      {post.body && <p className="chat-message-text communication-body">{post.body}</p>}
                    </div>}
                {!delivery && !template && <><div className="communication-message-actions">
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
      <div ref={feedEnd} aria-hidden="true" />
    </div>
    {data && <ChatLoadRetry error={historyError ?? resource.error} retry={historyError ? loadOlder : resource.reload} />}
    {showLatest && <Tooltip content={latestLabel}>{tip => (
      <button {...tip} type="button" className="communication-jump-latest" aria-label={latestLabel} onClick={jumpToLatest}>
        <ArrowDown size={19} aria-hidden="true" />
      </button>
    )}</Tooltip>}
    {editing && <EditTemplateMessage key={editing.id} post={editing} actor={actor} onClose={() => setEditing(null)} onSaved={updated => {
      setHistory(current => updated
        ? current.map(item => item.id === updated.id ? { ...item, ...updated } : item)
        : current.filter(item => item.id !== editing.id));
      setEditing(null);
      setReplyRevision(current => current + 1);
      resource.reload();
    }} />}
    <Composer administrator={administrator} actor={actor} directory={directory} replyTo={replyTo} onCancelReply={() => setReplyTo(null)} onSend={send} onReportSaved={() => {
      follow.current = true;
      resource.reload();
    }} />
  </div>;
}
