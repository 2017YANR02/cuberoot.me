'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { AllowElement, Components } from 'react-markdown';
import { useT } from '@/hooks/useT';
import { renderArticleMarkdown } from '@/lib/article-markdown';
import { useAuthUser } from '@/lib/auth-store';
import { loadPlatformLessonImage } from '@/lib/platform-gateway';

export const lessonImagePath = '/platform/lesson-image/';
const imageIdPattern = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const ImageScope = createContext<{ courseId: string; lessonId?: string } | null>(null);

export function platformLessonImageId(src: string | undefined): string | undefined {
  const id = src?.startsWith(lessonImagePath) ? src.slice(lessonImagePath.length) : '';
  return imageIdPattern.test(id) ? id : undefined;
}

export function PlatformLessonImage({ courseId, lessonId, imageId, alt }: {
  courseId: string;
  lessonId?: string;
  imageId: string;
  alt?: string;
}) {
  const t = useT();
  const user = useAuthUser();
  const owner = user?.uid ?? user?.wcaId ?? '';
  const request = JSON.stringify([courseId, lessonId, imageId, owner]);
  const [image, setImage] = useState<{ request: string; url: string | null }>();

  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    void loadPlatformLessonImage(courseId, imageId, lessonId, controller.signal).then(blob => {
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(blob);
      setImage({ request, url });
    }).catch(() => {
      if (!controller.signal.aborted) setImage({ request, url: null });
    });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [request, courseId, lessonId, imageId]);

  if (image?.request !== request) return <span role="status">{t('正在加载图片…', 'Loading image…')}</span>;
  if (!image.url) return <span role="status">{t('图片暂时无法加载。', 'The image is unavailable.')}</span>;
  return <img src={image.url} alt={alt ?? ''} decoding="async" />;
}

const MarkdownImage: NonNullable<Components['img']> = ({ node: _node, src, alt, ...props }) => {
  const scope = useContext(ImageScope);
  const imageId = platformLessonImageId(typeof src === 'string' ? src : undefined);
  if (scope && imageId) return <PlatformLessonImage {...scope} imageId={imageId} alt={alt} />;
  return <img {...props} src={src} alt={alt ?? ''} />;
};

export function PlatformLessonMarkdown({ body, courseId, lessonId, allowElement }: {
  body: string;
  courseId: string;
  lessonId?: string;
  allowElement?: AllowElement;
}) {
  const scope = useMemo(() => ({ courseId, lessonId }), [courseId, lessonId]);
  return <ImageScope.Provider value={scope}>
    {renderArticleMarkdown(body, { allowElement, imageComponent: MarkdownImage })}
  </ImageScope.Provider>;
}
