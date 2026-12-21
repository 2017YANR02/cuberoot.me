'use client';

import { memo } from 'react';
import { renderArticleMarkdown } from '@/lib/article-markdown';

export default memo(function PlatformNoteBody({ body }: { body: string }) {
  return <div className="platform-prose">{renderArticleMarkdown(body)}</div>;
});
