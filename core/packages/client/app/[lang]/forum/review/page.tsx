'use client';
import { forumPostAnchor } from '@cuberoot/shared/forum';
import { ForumVideoPlayer } from '@/components/forum/ForumVideoPlayer';
import { ForumAiNotice } from '@/components/forum/ForumAiDisclosure';
import '@cuberoot/timer-ui/compact-select.css';

// /forum/review — 管理员审核台:待审核内容(issue #36)+ 举报处理(forum_reports)。
// 待审队列先来先审;每项就地 通过/驳回(驳回可附原因,随站内通知+邮件发给作者)。

import { useCallback, useEffect, useState } from 'react';
import { Hourglass, Check, CircleX, ExternalLink } from '@app-foundation/icons/lucide';
import Link from '@/components/AppLink';
import BoolToggle from '@/components/BoolToggle';
import { UserIdLabel } from '@/components/UserIdLabel';
import { tr, T, useLang } from '@/i18n/tr';
import { useIsAdmin } from '@/lib/auth-store';
import { renderForumMarkdown } from '@/components/forum/ForumPostBody';
import { ownerDisplayName } from '@/lib/cuber-name-display';
import {
  fetchReviewQueue, moderateReview, fetchReports, resolveReport,
  type ReviewItem, type ForumReport,
} from '@/lib/forum-api';
import { ForumBreadcrumbs } from '../_components/ForumBreadcrumbs';
import { formatRelativeTime } from '@/lib/forum-format';
import '../forum.css';
import './forum_review.css';
import { ContentSkeleton } from '@/components/ContentSkeleton';

export default function ForumReviewPage() {
  const lang = useLang();
  const zh = lang === 'zh';
  const isAdmin = useIsAdmin();

  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // on = 待审核(主项),off = 举报
  const [showQueue, setShowQueue] = useState(true);
  const [items, setItems] = useState<ReviewItem[] | null>(null);
  const [reports, setReports] = useState<ForumReport[] | null>(null);
  const [showAllReports, setShowAllReports] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    fetchReviewQueue()
      .then(d => setItems(d.items))
      .catch(() => setError(tr({zh:'审核队列加载失败，请刷新后重试。', en:'Could not load the review queue. Refresh and try again.'})));
    fetchReports(showAllReports)
      .then(d => setReports(d.reports))
      .catch(() => setError(tr({zh:'举报列表加载失败，请刷新后重试。', en:'Could not load reports. Refresh and try again.'})));
  }, [showAllReports]);

  useEffect(() => { if (mounted && isAdmin) load(); }, [mounted, isAdmin, load]);

  const handleModerate = async (item: ReviewItem, action: 'approve' | 'reject') => {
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
      await moderateReview(item.type, item.id, action, reason);
      setItems(list => (list ?? []).filter(x => !(x.type === item.type && x.id === item.id)));
    } catch {
      alert(tr({zh:'审核结果未保存，请刷新后重试。', en:'Could not save the review. Refresh and try again.'}));
    }
  };

  const handleResolve = async (report: ForumReport) => {
    try {
      await resolveReport(report.id);
      setReports(list => (list ?? []).map(r => (
        r.id === report.id ? { ...r, resolvedAt: new Date().toISOString() } : r
      )));
    } catch {
      alert(tr({zh:'举报处理结果未保存，请刷新后重试。', en:'Could not update the report. Refresh and try again.'}));
    }
  };

  if (!mounted) return null;
  if (!isAdmin) {
    return (
      <div className="forum-page">
        <ForumBreadcrumbs items={[{ label: tr({ zh: '审核', en: 'Moderation' }) }]} />
        <div className="forum-error"><T zh="需要管理员权限。" en="Admin access required." /></div>
      </div>
    );
  }

  return (
    <div className="forum-page forum-review-page">
      <ForumBreadcrumbs items={[{ label: tr({ zh: '审核', en: 'Moderation' }) }]} />
      <div className="forum-page-header">
        <div>
          <h1><T zh="论坛审核" en="Forum moderation" /></h1>
          <p className="forum-subtitle">
            <T
              zh="命中敏感词的帖子会先审后发;举报也在这里处理。"
              en="Posts containing flagged words are held for review. You can also review reports here."
            />
          </p>
        </div>
        <div className="forum-header-actions">
          <select
            value={String(showQueue)}
            onChange={event => setShowQueue(event.currentTarget.value === 'true')}
            aria-label={tr({ zh: '切换 待审核/举报', en: 'Toggle queue/reports' })}
            className="native-select"
          >
            <option value="true">{tr({ zh: '待审核', en: 'Queue' })}</option>
            <option value="false">{tr({ zh: '举报', en: 'Reports' })}</option>
          </select>
        </div>
      </div>

      {error && <div className="forum-error">{error}</div>}

      {showQueue && (
        !items ? (
          !error && <ContentSkeleton variant="feed" />
        ) : items.length === 0 ? (
          <div className="forum-empty"><T zh="队列空了,没有待审核的内容。" en="Queue is clear — nothing awaiting review." /></div>
        ) : (
          <div className="forum-review-list">
            {items.map(item => (
              <article key={`${item.type}-${item.id}`} className="forum-review-item">
                <div className="forum-review-item-head">
                  <span className="forum-badge forum-badge-pending">
                    <Hourglass size={11} aria-hidden="true" />
                    {item.type === 'thread'
                      ? tr({ zh: '新主题', en: 'New thread' })
                      : tr({ zh: '回帖', en: 'Reply' })}
                  </span>
                  <span className="forum-review-item-author">
                    {ownerDisplayName(item.authorId, item.authorName, zh)}
                    <UserIdLabel contact userId={item.authorUserId} />
                  </span>
                  <span className="forum-review-item-time">{formatRelativeTime(item.createdAt, lang)}</span>
                  {item.type === 'thread' && (item.forumNameZh || item.forumNameEn) && (
                    <span className="forum-review-item-forum">{tr({ zh: item.forumNameZh, en: item.forumNameEn }, lang)}</span>
                  )}
                </div>
                <Link href={`/forum/t/${item.threadId}`} prefetch={false} className="forum-review-item-title">
                  {item.threadTitle}
                  <ExternalLink size={12} aria-hidden="true" />
                </Link>
                <div className="forum-review-item-body forum-post-body">
                  <ForumAiNotice declared={item.aiGenerated} detected={item.aiDetected} />
                  {renderForumMarkdown(item.content)}
                  {item.videos?.map(video => <ForumVideoPlayer key={video.id} video={video} pending />)}
                </div>
                <div className="forum-review-item-actions">
                  <button
                    type="button" className="forum-post-action is-approve"
                    onClick={() => handleModerate(item, 'approve')}
                  >
                    <Check size={13} aria-hidden="true" /> <T zh="通过" en="Approve" />
                  </button>
                  <button
                    type="button" className="forum-post-action is-danger"
                    onClick={() => handleModerate(item, 'reject')}
                  >
                    <CircleX size={13} aria-hidden="true" /> <T zh="驳回" en="Reject" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {!showQueue && (
        !reports ? (
          !error && <ContentSkeleton variant="feed" />
        ) : (
          <>
            <BoolToggle
              className="forum-review-showall"
              value={showAllReports}
              onChange={setShowAllReports}
              label={tr({ zh: '含已处理', en: 'Include resolved' })}
            />
            {reports.length === 0 ? (
              <div className="forum-empty"><T zh="没有待处理的举报。" en="No open reports." /></div>
            ) : (
              <div className="forum-review-list">
                {reports.map(r => (
                  <article key={r.id} className={`forum-review-item${r.resolvedAt ? ' is-resolved' : ''}`}>
                    <div className="forum-review-item-head">
                      <span className="forum-badge forum-badge-rejected">
                        {tr({ zh: '举报', en: 'Report' })}
                      </span>
                      <span className="forum-review-item-author">
                        {ownerDisplayName(r.reporterId, r.reporterName, zh)}
                        <UserIdLabel contact userId={r.reporterUserId} />
                        {' → '}
                        {ownerDisplayName(r.postAuthorId, r.postAuthorName, zh)}
                        <UserIdLabel contact userId={r.postAuthorUserId} />
                      </span>
                      <span className="forum-review-item-time">{formatRelativeTime(r.createdAt, lang)}</span>
                      {r.resolvedAt && (
                        <span className="forum-review-item-resolved">
                          <Check size={11} aria-hidden="true" /><T zh="已处理" en="Resolved" />
                        </span>
                      )}
                    </div>
                    <Link href={`/forum/t/${r.threadId}${forumPostAnchor(r.postId, r.postNo)}`} prefetch={false} className="forum-review-item-title">
                      {r.threadTitle}
                      <ExternalLink size={12} aria-hidden="true" />
                    </Link>
                    <div className="forum-review-item-reason">
                      {tr({ zh: '理由:', en: 'Reason: ' })}{r.reason}
                    </div>
                    <ForumAiNotice declared={r.aiGenerated} detected={r.aiDetected} />
                    <div className="forum-review-item-body forum-review-item-excerpt">{r.excerpt}</div>
                    {!r.resolvedAt && (
                      <div className="forum-review-item-actions">
                        <button
                          type="button" className="forum-post-action is-approve"
                          onClick={() => handleResolve(r)}
                        >
                          <Check size={13} aria-hidden="true" /> <T zh="标记已处理" en="Mark resolved" />
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )
      )}
    </div>
  );
}
