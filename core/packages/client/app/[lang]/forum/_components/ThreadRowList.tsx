'use client';

// Shared thread-row list: forum listing, search results and the index's
// latest-activity block all render the same row anatomy.
// title (+pin/lock) / starter + created / replies / views / last post.

import { FORUM_POSTS_PER_PAGE } from '@cuberoot/shared/forum';
import { ForumAiNotice } from '@/components/forum/ForumAiDisclosure';
import { Pin, Lock, MessageSquare, Eye } from '@app-foundation/icons/lucide';
import Link from '@/components/AppLink';
import { tr, useLang } from '@/i18n/tr';
import { ownerDisplayName } from '@/lib/cuber-name-display';
import type { ForumThread, LatestThread, SearchThread } from '@/lib/forum-api';
import { formatPostTime, formatCount } from '@/lib/forum-format';
import { UserContactLink } from '@/components/UserIdLabel';

export const THREAD_PAGE_SIZE = FORUM_POSTS_PER_PAGE;

function lastPostPage(t: ForumThread): number {
  // postTotal 含软删占位,楼层号按它排——replyCount 不含被删楼,算出的页会偏前
  return Math.max(1, Math.ceil(t.postTotal / THREAD_PAGE_SIZE));
}

type RowThread = ForumThread & Partial<Pick<LatestThread, 'forumSlug' | 'forumNameEn' | 'forumNameZh'>>
  & Partial<Pick<SearchThread, 'snippet' | 'snippetAiGenerated' | 'snippetAiDetected'>>;

export function ThreadRow({ thread }: { thread: RowThread }) {
  const lang = useLang();
  const zh = lang === 'zh';
  const starter = ownerDisplayName(thread.authorId, thread.authorName, zh);
  const lastBy = ownerDisplayName(thread.lastPostAuthorId, thread.lastPostAuthorName, zh);
  const forumName = tr({ zh: thread.forumNameZh, en: thread.forumNameEn }, lang);
  const lastPage = lastPostPage(thread);
  return (
    <div className={`forum-thread-row${thread.isPinned ? ' is-pinned' : ''}`}>
      <div className="forum-thread-main">
        <div className="forum-thread-title-line">
          {thread.isPinned && <Pin size={14} className="forum-thread-flag" aria-label={tr({ zh: '置顶', en: 'Pinned' })} />}
          {thread.isLocked && <Lock size={14} className="forum-thread-flag" aria-label={tr({ zh: '已锁定', en: 'Locked' })} />}
          <Link href={`/forum/t/${thread.id}`} prefetch={false} className="forum-thread-title">
            {thread.title}
          </Link>
          {forumName && thread.forumSlug && (
            <Link href={`/forum/f/${thread.forumSlug}`} prefetch={false} className="forum-thread-forum-chip">
              {forumName}
            </Link>
          )}
        </div>
        <div className="forum-thread-sub">
          <UserContactLink userId={thread.authorUserId} className="forum-thread-starter">{starter}</UserContactLink>
          <ForumAiNotice declared={thread.aiGenerated} detected={thread.aiDetected} />
          <span>{formatPostTime(thread.createdAt, lang)}</span>
        </div>
        {thread.snippet && <>
          <ForumAiNotice declared={thread.snippetAiGenerated} detected={thread.snippetAiDetected} snippet />
          <div className="forum-thread-snippet">{thread.snippet}</div>
        </>}
      </div>
      <div className="forum-thread-counts">
        <span className="forum-thread-count" title={tr({ zh: '回复', en: 'Replies' })}>
          <MessageSquare size={13} aria-hidden="true" /> {formatCount(thread.replyCount, lang)}
        </span>
        <span className="forum-thread-count" title={tr({ zh: '查看', en: 'Views' })}>
          <Eye size={13} aria-hidden="true" /> {formatCount(thread.viewCount, lang)}
        </span>
      </div>
      <div className="forum-thread-last">
        <Link
          href={`/forum/t/${thread.id}?page=${lastPage}`}
          prefetch={false}
          className="forum-thread-last-time"
        >
          {formatPostTime(thread.lastPostAt, lang)}
        </Link>
        <UserContactLink userId={thread.lastPostAuthorUserId} className="forum-thread-last-by">{lastBy}</UserContactLink>
      </div>
    </div>
  );
}

export function ThreadRowList({ threads }: { threads: RowThread[] }) {
  return (
    <div className="forum-thread-rows">
      {threads.map(t => <ThreadRow key={t.id} thread={t} />)}
    </div>
  );
}
