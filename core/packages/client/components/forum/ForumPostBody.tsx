'use client';

import { ForumAiNotice } from '@/components/forum/ForumAiDisclosure';
import { forumDistributionUrl } from '@cuberoot/shared/forum';
import AppLink from '@/components/AppLink';
import { tr } from '@/i18n/tr';
import { renderArticleMarkdown } from '@/lib/article-markdown';
import type { ForumPost } from '@/lib/forum-api';
import { ForumVideoPlayer } from './ForumVideoPlayer';

/** Preserve the API's deleted / viewer-masked post placeholders in every view. */
export function forumPostPlaceholder(post: ForumPost): string | null {
  if (post.isDeleted || (post.status === 'rejected' && !post.content && !post.videos?.length)) {
    return tr({ zh: '该帖已删除', en: 'This post was deleted' });
  }
  if (post.status === 'pending' && !post.content && !post.videos?.length) {
    return tr({ zh: '该帖待审核', en: 'This post is awaiting review' });
  }
  return null;
}

export function renderForumMarkdown(content: string, declaredPostId?: number) {
  return renderArticleMarkdown(content, {
    linkComponent: ({ node: _node, href, children, ...props }) => {
      if (typeof href === 'string' && href.startsWith('/') && !href.startsWith('//')) {
        return <AppLink href={href} className={props.className} prefetch={false}>{children}</AppLink>;
      }
      return <a {...props} href={href}>{children}</a>;
    },
    imageComponent: ({ node: _node, src, alt, ...props }) => (
      <img {...props} alt={alt ?? ''} src={typeof src === 'string'
        ? forumDistributionUrl(src, declaredPostId) : src} />
    ),
  });
}

export function ForumPostBody({ post }: { post: ForumPost }) {
  const placeholder = forumPostPlaceholder(post);
  return (
    <div className="forum-post-body">
      {placeholder ? <p>{placeholder}</p> : <>
        <ForumAiNotice declared={post.aiGenerated} detected={post.aiDetected} />
        {post.status === 'rejected' && post.reviewNote && (
          <div className="forum-review-note">
            {tr({ zh: '驳回原因:', en: 'Reason: ' })}{post.reviewNote}
          </div>
        )}
        {post.content && renderForumMarkdown(post.content, post.aiGenerated ? post.id : undefined)}
        {(post.videos ?? []).map(video => <ForumVideoPlayer key={video.id} video={video} pending={post.status === 'pending'} />)}
      </>}
    </div>
  );
}
