'use client';

// /forum/t/[id] — thread view: posts + reply composer + moderation.
// Sentinel shell: real id from window.location (see page.tsx).

import { ForumAiDisclosure, ForumAiNotice } from '@/components/forum/ForumAiDisclosure';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useEntryRouter as useRouter } from '@/hooks/useEntryRouter';
import { useQueryState, parseAsInteger } from 'nuqs';
import { Pin, PinOff, Lock, LockOpen, Trash2, Pencil, Hourglass, CircleX, Check } from '@app-foundation/icons/lucide';
import { formatForumMention, forumPostAnchor, FORUM_POSTS_PER_PAGE as SIZE_DEFAULT } from '@cuberoot/shared/forum';
import Paginator from '@/components/wca-stats/Paginator';
import { tr, T, useLang } from '@/i18n/tr';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useHashHighlight } from '@/hooks/useHashHighlight';
import { useAuthUser, useIsAdmin, useOwnerKey, authActions } from '@/lib/auth-store';
import { ownerDisplayName } from '@/lib/cuber-name-display';
import { clearForumDraft, readForumDraft, writeForumDraft } from '@/lib/forum-composer-helpers';
import {
  setForumBan, fetchThread, createPost, updatePost, deletePost, deleteThread, updateThread,
  reactToPost, trackThreadView, reportPost, moderateReview,
  type ThreadPageData, type ForumPost, type ReactionKind,
} from '@/lib/forum-api';
import { ForumBreadcrumbs } from '../../_components/ForumBreadcrumbs';
import { PostCard } from '../../_components/PostCard';
import { ForumComposer, type ForumComposerHandle } from '../../_components/ForumComposer';
import { ForumMarkdownEditor, type ForumMentionCandidate } from '../../_components/ForumMarkdownEditor';
import { formatCount } from '@/lib/forum-format';
import '../../forum.css';
import './forum_thread.css';
import '@/components/hash-highlight.css';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { ForumIconButton } from '@/components/forum/ForumIconButton';
import PageBackLink from '@/components/PageBackLink';
import { platformSharedPathname } from '@/lib/platform-navigation';

export default function ThreadClient() {
  const pathname = usePathname();
  const [threadId, setThreadId] = useState(0);
  useEffect(() => {
    const m = platformSharedPathname(window.location.pathname).match(/\/forum\/t\/(\d+)/);
    setThreadId(m ? Number(m[1]) : 0);
  }, [pathname]);

  const myKey = useOwnerKey();
  return <ThreadSession key={JSON.stringify([threadId, myKey])} threadId={threadId} myKey={myKey} />;
}

// Changing either identity discards every editor, pending request and media state together.
function ThreadSession({ threadId, myKey }: { threadId: number; myKey: string }) {
  const router = useRouter();
  const lang = useLang();
  const zh = lang === 'zh';
  const user = useAuthUser();
  const isAdmin = useIsAdmin();

  const [page, setPage] = useQueryState(
    'page', parseAsInteger.withDefault(1).withOptions({ history: 'replace' }));
  const [size, setSize] = useQueryState('size', parseAsInteger.withDefault(SIZE_DEFAULT));
  const [editId, setEditId] = useQueryState('edit', parseAsInteger);

  const [data, setData] = useState<ThreadPageData | null>(null);
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');
  const [replyAi, setReplyAi] = useState(false);
  const [loadedDraft, setLoadedDraft] = useState('');
  const replyDraftKey = myKey && threadId ? `cuberoot:forum-draft:reply:${myKey}:${threadId}` : '';

  useEffect(() => {
    if (!replyDraftKey) return;
    const saved = readForumDraft<{ content?: string; aiGenerated?: boolean }>(replyDraftKey);
    if (saved) {
      if (typeof saved.content === 'string' && saved.content) setReply(saved.content);
      if (typeof saved.aiGenerated === 'boolean') setReplyAi(saved.aiGenerated);
    }
    setLoadedDraft(replyDraftKey);
  }, [replyDraftKey]);

  useEffect(() => {
    if (!replyDraftKey || loadedDraft !== replyDraftKey) return;
    if (!reply.trim() && !replyAi) {
      clearForumDraft(replyDraftKey);
      return;
    }
    writeForumDraft(replyDraftKey, { content: reply, aiGenerated: replyAi });
  }, [replyDraftKey, loadedDraft, reply, replyAi]);

  const mentionCandidates = useMemo<ForumMentionCandidate[]>(() => {
    if (!data) return [];
    const seen = new Set<number>();
    const list: ForumMentionCandidate[] = [];
    for (const post of data.posts) {
      const author = data.authors[post.authorId];
      const uid = author?.userId;
      if (!uid || uid === user?.uid || seen.has(uid)) continue;
      seen.add(uid);
      list.push({
        userId: uid,
        name: ownerDisplayName(post.authorId, author.name || post.authorName, zh),
        wcaId: author.wcaId,
      });
    }
    return list;
  }, [data, user?.uid, zh]);
  const [titleAi, setTitleAi] = useState(false);
  const [editingPost, setEditingPost] = useState<ForumPost | null>(null);
  const [editText, setEditText] = useState('');
  const [editingTitle, setEditingTitle] = useState<{ title: string; aiGenerated?: boolean } | null>(null);
  const [editMediaBusy, setEditMediaBusy] = useState(false);
  const [editAi, setEditAi] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const composerRef = useRef<ForumComposerHandle>(null);
  const viewedRef = useRef(0);
  // Post id to scroll to after the NEXT successful load (reply lands on a new page).
  const pendingScrollRef = useRef(0);
  // Monotonic request seq: a stale in-flight fetch must not clobber a newer page's data.
  const loadSeqRef = useRef(0);

  const load = useCallback(async (id: number, p: number, s: number) => {
    const seq = ++loadSeqRef.current;
    try {
      const d = await fetchThread(id, p, s);
      if (seq !== loadSeqRef.current) return null;
      setData(d);
      setError('');
      return d;
    } catch (e) {
      if (seq !== loadSeqRef.current) return null;
      setError((e as Error).message);
      return null;
    }
  }, []);

  useEffect(() => {
    if (!threadId) return;
    let cancelled = false;
    (async () => {
      const d = await load(threadId, page, size);
      if (cancelled || !d) return;
      if (pendingScrollRef.current) {
        // A just-posted reply landed on this page — jump to it.
        const id = pendingScrollRef.current;
        pendingScrollRef.current = 0;
        requestAnimationFrame(() => {
          document.getElementById(`post-${id}`)?.scrollIntoView({ block: 'center' });
        });
      }
    })();
    return () => { cancelled = true; };
  }, [threadId, page, size, load]);

  // #post-N 永久链接(分享 / 从列表点进):滚到该帖并闪一下。帖子随分页异步加载,故 deps:[data];
  // resolve 只认 post-*。(刚发的回复落到本页那种滚动是自己发的、非锚点导航,仍走 pendingScrollRef。)
  useHashHighlight({
    highlightClass: 'hash-flash-target',
    block: 'start',
    linger: 1800,
    deps: [data],
    resolve: (h) => {
      const id = h.replace(/^#/, '');
      return id.startsWith('post-') ? document.getElementById(id) : null;
    },
  });

  // View counter: once per thread id per mount.
  useEffect(() => {
    if (!threadId || viewedRef.current === threadId) return;
    viewedRef.current = threadId;
    trackThreadView(threadId);
  }, [threadId]);

  useDocumentTitle(data?.thread.title ?? '论坛', data?.thread.title ?? 'Forum');

  const totalPages = data ? Math.max(1, Math.ceil(data.total / size)) : 1;
  const isOwner = !!data && !!myKey && data.thread.authorId === myKey;
  const locked = !!data?.thread.isLocked;

  // Personal-feed edit links open the existing editor after the target page is loaded.
  useEffect(() => {
    if (!editId || !data || data.thread.id !== threadId || data.page !== page || data.size !== size) return;
    const post = data.posts.find(post => post.id === editId);
    if (post && !post.isDeleted && (isAdmin || (post.authorId === myKey && !locked))) {
      setEditingPost(post);
      setEditAi(!!post.aiGenerated);
      setEditText(post.content);
    }
    void setEditId(null);
  }, [editId, data, threadId, page, size, isAdmin, myKey, locked, setEditId]);

  // Canonical page under the DEFAULT size — a shared link must not embed the
  // viewer's personal ?size, or it points at the wrong page for everyone else.
  const canonicalQsFor = (post: ForumPost) => forumPostAnchor(post.id, post.postNo);
  const permalinkFor = (post: ForumPost) =>
    `${window.location.origin}${window.location.pathname}${canonicalQsFor(post)}`;

  const handleQuote = (post: ForumPost) => {
    if (!myKey) { authActions.login(); return; }
    const link = `${window.location.pathname}${canonicalQsFor(post)}`;
    const quoted = post.content.split('\n').map(l => `> ${l}`).join('\n');
    const author = data?.authors[post.authorId];
    const displayName = ownerDisplayName(post.authorId, author?.name || post.authorName, zh);
    const authorLabel = author?.userId && author.userId !== user?.uid
      ? formatForumMention(displayName, author.userId)
      : `**${displayName}**`;
    // Blank "> " line keeps the attribution its own paragraph inside the quote.
    const block = `> ${authorLabel} ([#${post.postNo}](${link}))\n> \n${quoted}\n\n`;
    if (post.aiGenerated) setReplyAi(true);
    setReply(r => (r ? `${r.replace(/\n*$/, '\n\n')}${block}` : block));
    composerRef.current?.focus();
  };

  const handleReplySubmit = async () => {
    if (!data) return;
    const res = await createPost(data.thread.id, reply.trim(), replyAi);
    if (!mounted.current) return;
    if (replyDraftKey) clearForumDraft(replyDraftKey);
    setReplyAi(false);
    setReply('');
    const lastPage = Math.max(1, Math.ceil(res.postNo / size));
    if (lastPage !== page) {
      // Page change re-runs the load effect; scroll there once it lands.
      pendingScrollRef.current = res.id;
      await setPage(lastPage);
    } else {
      await load(data.thread.id, page, size);
      requestAnimationFrame(() => {
        document.getElementById(`post-${res.id}`)?.scrollIntoView({ block: 'center' });
      });
    }
  };

  const handleEdit = (post: ForumPost) => {
    setEditingPost(post);
    setEditAi(!!post.aiGenerated);
    setEditText(post.content);
  };

  // Compare against the original draft so a refresh from the other editor
  // cannot silently undo an author disclosure.
  const editedDisclosure = editingPost && myKey && editingPost.authorId === myKey
    && editAi !== !!editingPost.aiGenerated ? editAi : undefined;
  const onlyFirstPostDisclosure = editingPost?.postNo === 1 && editedDisclosure !== undefined
    && editText === editingPost.content;

  const handleEditSave = async () => {
    if (editMediaBusy || !editingPost || !data || !data.posts.some(post => post.id === editingPost.id)) return;
    if (onlyFirstPostDisclosure) {
      await updateThread(data.thread.id, { aiGenerated: editedDisclosure });
    } else {
      await updatePost(editingPost.id, editText.trim(), editedDisclosure);
    }
    setEditingPost(null);
    await load(data.thread.id, page, size);
  };

  const handleToggleBan = async (userId: number, banned: boolean) => {
    if (!data || !isAdmin) return;
    const message = banned
      ? tr({ zh: '确定拉黑此用户？该账号将无法继续发帖、评论或编辑内容，已有帖子保留。', en: 'Ban this user? They will no longer be able to post, comment or edit content. Existing posts will remain.' })
      : tr({ zh: '确定解除拉黑此用户？', en: 'Unban this user?' });
    if (!window.confirm(message)) return;
    try {
      await setForumBan(userId, banned);
      await load(data.thread.id, page, size);
    } catch {
      alert(tr({ zh: '操作失败，请刷新页面后重试。管理员账号不能被拉黑。', en: 'Could not update the ban. Refresh and try again. Staff accounts cannot be banned.' }));
    }
  };

  const handleDeletePost = async (post: ForumPost) => {
    if (!data) return;
    if (!window.confirm(tr({ zh: '确定删除这条回复?', en: 'Delete this post?' }))) return;
    try {
      await deletePost(post.id);
      await load(data.thread.id, page, size);
    } catch (e) {
      alert((e as Error).message);
    }
  };

  const handleDeleteThread = async () => {
    if (!data) return;
    if (!window.confirm(tr({
      zh: '确定删除整个主题?所有回复将一并删除。',
      en: 'Delete the whole thread? All replies go with it.',
    }))) return;
    try {
      await deleteThread(data.thread.id);
      const prefix = lang === 'zh' ? '/zh' : '';
      router.push(`${prefix}/forum/f/${data.forum.slug}`);
    } catch (e) {
      alert((e as Error).message);
    }
  };

  const handleMod = async (patch: { isPinned?: boolean; isLocked?: boolean }) => {
    if (!data) return;
    try {
      await updateThread(data.thread.id, patch);
      await load(data.thread.id, page, size);
    } catch (e) {
      alert((e as Error).message);
    }
  };

  const handleTitleSave = async () => {
    if (!data || !editingTitle) return;
    const title = titleDraft.trim();
    const aiChanged = isOwner && titleAi !== !!editingTitle.aiGenerated;
    if (!title || (title === editingTitle.title && !aiChanged)) { setEditingTitle(null); return; }
    try {
      await updateThread(data.thread.id, {
        title: title === editingTitle.title ? undefined : title,
        aiGenerated: aiChanged ? titleAi : undefined,
      });
      setEditingTitle(null);
      await load(data.thread.id, page, size);
    } catch (e) {
      alert((e as Error).message);
    }
  };

  const handleReport = async (post: ForumPost) => {
    if (!myKey) { authActions.login(); return; }
    const reason = window.prompt(tr({
      zh: '举报原因(必填,管理员会看到):',
      en: 'Report reason (required, visible to moderators):',
    }));
    if (reason === null) return;
    const trimmed = reason.trim().slice(0, 500);
    if (!trimmed) return;
    try {
      await reportPost(post.id, trimmed);
      alert(tr({ zh: '已举报,感谢反馈。', en: 'Reported — thanks for the heads-up.' }));
    } catch (e) {
      alert((e as Error).message);
    }
  };

  // 管理员就地审核(单楼或整个主题)。驳回时 prompt 原因(会随通知发给作者)。
  const handleModerate = async (type: 'thread' | 'post', id: number, action: 'approve' | 'reject') => {
    let reason: string | undefined;
    if (action === 'reject') {
      const input = window.prompt(tr({
        zh: '驳回原因(可留空,作者会收到):',
        en: 'Rejection reason (optional, sent to the author):',
      }));
      if (input === null) return;
      reason = input.trim().slice(0, 500) || undefined;
    }
    try {
      await moderateReview(type, id, action, reason);
      if (data) await load(data.thread.id, page, size);
    } catch (e) {
      alert((e as Error).message);
    }
  };

  const handleReact = async (post: ForumPost, kind: ReactionKind | null) => {
    const res = await reactToPost(post.id, kind);
    setData(d => {
      if (!d) return d;
      const myReactions = { ...d.myReactions };
      if (kind) myReactions[String(post.id)] = kind;
      else delete myReactions[String(post.id)];
      return {
        ...d,
        posts: d.posts.map(p => (p.id === post.id ? { ...p, reactions: res.reactions } : p)),
        myReactions,
      };
    });
  };

  return (
    <div className="forum-page">
      <div className="page-back-heading forum-thread-navigation">
        <PageBackLink fallback="/forum/feed" />
        <ForumBreadcrumbs items={data ? [
          { label: tr({ zh: data.category.nameZh, en: data.category.nameEn }, lang) },
          { label: tr({ zh: data.forum.nameZh, en: data.forum.nameEn }, lang), href: `/forum/f/${data.forum.slug}` },
        ] : []} />
      </div>

      {error && <div className="forum-error">{error}</div>}
      {!data && !error && <ContentSkeleton variant="article" />}

      {data && (
        <>
          <div className="forum-thread-head">
            {editingTitle ? (
              <div className="forum-title-edit">
                <input
                  autoComplete="off"
                  className="forum-title-input"
                  value={titleDraft}
                  maxLength={200}
                  onChange={e => setTitleDraft(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) handleTitleSave(); }}
                  autoFocus
                />
                <button type="button" className="forum-btn-primary" onClick={handleTitleSave}>
                  <T zh="保存" en="Save" />
                </button>
                <button type="button" className="forum-btn-text" onClick={() => setEditingTitle(null)}>
                  <T zh="取消" en="Cancel" />
                </button>
              </div>
            ) : (
              <h1 className="forum-thread-heading">
                {data.thread.isPinned && (
                  <span className="forum-badge"><Pin size={12} aria-hidden="true" /><T zh="置顶" en="Pinned" /></span>
                )}
                {locked && (
                  <span className="forum-badge"><Lock size={12} aria-hidden="true" /><T zh="已锁定" en="Locked" /></span>
                )}
                {data.thread.title}
              </h1>
            )}
            {editingTitle && isOwner && <ForumAiDisclosure checked={titleAi} onChange={setTitleAi} />}
            <div className="forum-thread-headmeta">
              {!editingTitle && !data.posts.some(post => post.postNo === 1) && <ForumAiNotice declared={data.thread.aiGenerated} detected={data.thread.aiDetected} />}
              <span>
                {formatCount(data.thread.viewCount, lang)}{tr({ zh: ' 次查看', en: data.thread.viewCount === 1 ? ' view' : ' views' })}
              </span>
              <span className="forum-composer-spacer" />
              {(isAdmin || (isOwner && !locked)) && !editingTitle && (
                <ForumIconButton
                  icon={Pencil} label={tr({ zh: '改标题', en: 'Rename thread' })}
                  onClick={() => { setTitleDraft(data.thread.title); setTitleAi(!!data.thread.aiGenerated); setEditingTitle(data.thread); }}
                />
              )}
              {isAdmin && (
                <>
                  <ForumIconButton icon={data.thread.isPinned ? PinOff : Pin}
                    label={tr({ zh: data.thread.isPinned ? '取消置顶' : '置顶', en: data.thread.isPinned ? 'Unpin' : 'Pin' })}
                    pressed={data.thread.isPinned} onClick={() => handleMod({ isPinned: !data.thread.isPinned })} />
                  <ForumIconButton icon={locked ? LockOpen : Lock}
                    label={tr({ zh: locked ? '解锁' : '锁定', en: locked ? 'Unlock' : 'Lock' })}
                    pressed={locked} onClick={() => handleMod({ isLocked: !locked })} />
                </>
              )}
              {(isAdmin || (isOwner && !locked)) && (
                <ForumIconButton icon={Trash2} label={tr({ zh: '删除主题', en: 'Delete thread' })}
                  className="is-danger" onClick={handleDeleteThread} />
              )}
            </div>
          </div>

          {data.thread.status === 'pending' && (
            <div className="forum-review-banner is-pending">
              <Hourglass size={14} aria-hidden="true" />
              <span>
                <T
                  zh="本主题待管理员审核,目前仅你和管理员可见。"
                  en="This thread is awaiting moderator review — only you and moderators can see it."
                />
              </span>
              {isAdmin && (
                <span className="forum-review-banner-actions">
                  <button
                    type="button" className="forum-post-action is-approve"
                    onClick={() => handleModerate('thread', data.thread.id, 'approve')}
                  >
                    <Check size={13} aria-hidden="true" /> <T zh="通过" en="Approve" />
                  </button>
                  <button
                    type="button" className="forum-post-action is-danger"
                    onClick={() => handleModerate('thread', data.thread.id, 'reject')}
                  >
                    <CircleX size={13} aria-hidden="true" /> <T zh="驳回" en="Reject" />
                  </button>
                </span>
              )}
            </div>
          )}
          {data.thread.status === 'rejected' && (
            <div className="forum-review-banner is-rejected">
              <CircleX size={14} aria-hidden="true" />
              <span>
                <T zh="本主题未通过审核,不会公开显示。" en="This thread was rejected and is not publicly visible." />
                {data.thread.reviewNote && (
                  <> {tr({ zh: '原因:', en: 'Reason: ' })}{data.thread.reviewNote}</>
                )}
              </span>
            </div>
          )}

          {(totalPages > 1 || size !== SIZE_DEFAULT) && (
            <Paginator
              page={page} totalPages={totalPages} size={size}
              pageSizeOptions={[20, 50]} isZh={zh}
              className="forum-pagination"
              onPageChange={setPage}
              onSizeChange={s => { setSize(s); setPage(1); }}
            />
          )}

          <div className="forum-posts">
            {data.posts.map(post => (
              <PostCard
                key={post.id}
                post={post}
                author={data.authors[post.authorId]}
                myKind={data.myReactions[String(post.id)] ?? null}
                permalink={permalinkFor(post)}
                canEdit={!post.isDeleted && (isAdmin || (!!myKey && post.authorId === myKey && !locked))}
                canDelete={!post.isDeleted && post.postNo !== 1 && (isAdmin || (!!myKey && post.authorId === myKey && !locked))}
                canQuote={!locked || isAdmin}
                canReport={!!myKey && post.authorId !== myKey}
                onQuote={handleQuote}
                onEdit={handleEdit}
                onDelete={handleDeletePost}
                onReact={handleReact}
                onReport={handleReport}
                onToggleBan={isAdmin && post.authorId !== myKey ? handleToggleBan : undefined}
                onModerate={isAdmin && data.thread.status === 'approved' && post.postNo !== 1 ? (p, action) => handleModerate('post', p.id, action) : undefined}
                bodyOverride={editingPost?.id === post.id ? (
                  <div className="forum-post-editwrap">
                    <ForumMarkdownEditor
                      value={editText}
                      canDeclare={!!myKey && post.authorId === myKey}
                      onUploadStateChange={setEditMediaBusy}
                      onChange={setEditText}
                      mentionCandidates={mentionCandidates}
                    />
                    {!!myKey && post.authorId === myKey && <ForumAiDisclosure
                      checked={editAi} onChange={setEditAi}
                    />}
                    <div className="forum-composer-actions">
                      <span className="forum-composer-spacer" />
                      <button type="button" className="forum-btn-text" onClick={() => setEditingPost(null)}>
                        <T zh="取消" en="Cancel" />
                      </button>
                      <button
                        type="button" className="forum-btn-primary"
                        onClick={() => handleEditSave().catch(e => alert((e as Error).message))}
                        disabled={editMediaBusy || (!editText.trim() && !onlyFirstPostDisclosure)}
                      >
                        <T zh="保存" en="Save" />
                      </button>
                    </div>
                  </div>
                ) : undefined}
              />
            ))}
          </div>

          {(totalPages > 1 || size !== SIZE_DEFAULT) && (
            <Paginator
              page={page} totalPages={totalPages} size={size}
              pageSizeOptions={[20, 50]} isZh={zh}
              className="forum-pagination"
              onPageChange={setPage}
              onSizeChange={s => { setSize(s); setPage(1); }}
            />
          )}

          <div className="forum-reply-block">
            {data.thread.status !== 'approved' && !isAdmin ? (
              <div className="forum-locked-note">
                <Hourglass size={14} aria-hidden="true" />
                <T zh="主题未公开,暂不能回复。" en="This thread isn't public yet — replies are closed." />
              </div>
            ) : locked && !isAdmin ? (
              <div className="forum-locked-note">
                <Lock size={14} aria-hidden="true" />
                <T zh="主题已锁定,不能回复。" en="This thread is locked — replies are closed." />
              </div>
            ) : (
              <>
                {locked && (
                  <div className="forum-locked-note">
                    <Lock size={14} aria-hidden="true" />
                    <T zh="主题已锁定(管理员仍可回复)。" en="Thread locked (admins can still reply)." />
                  </div>
                )}
                <ForumComposer
                  ref={composerRef}
                  value={reply}
                  onChange={setReply}
                  aiGenerated={replyAi}
                  onAiChange={setReplyAi}
                  onSubmit={handleReplySubmit}
                  submitLabel={tr({ zh: '回复', en: 'Reply' })}
                  placeholder={tr({ zh: '写下你的回复…', en: 'Write your reply…' })}
                  mentionCandidates={mentionCandidates}
                />
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
