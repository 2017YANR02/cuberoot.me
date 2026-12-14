'use client';

import { BookOpen } from '@app-foundation/icons/lucide';
import VideoPlayIcon from '@/components/VideoPlayIcon';
import Image from 'next/image';
import { useState } from 'react';
import { learningTime } from '@/lib/platform-learning';

export function PlatformLessonThumbnail({ poster, position, title, duration = 0, video = true, sizes = '(max-width: 680px) 96px, 136px' }: {
  poster?: string; position?: number; title?: string; duration?: number; video?: boolean; sizes?: string;
}) {
  const [failedPoster, setFailedPoster] = useState<string>();
  const src = failedPoster !== poster ? poster : undefined;
  const Icon = video ? VideoPlayIcon : BookOpen;
  // Some legacy titles already include the lesson number.
  const numbered = !src && position != null && !/^(?:(?:Lesson|第)\s*)?\d+(?:$|[\s\u00b7:：.、–—-]|[节课])/i.test(title ?? '');
  return <span className="platform-course-lesson-thumb" data-numbered={numbered || undefined}>
    {numbered ? <span aria-hidden>{String(position).padStart(2, '0')}</span> : <Icon size={19} aria-hidden />}
    {src && <Image key={src} src={src} alt="" fill sizes={sizes} unoptimized
      onError={() => setFailedPoster(src)} />}
    {duration > 0 && <small className="platform-course-lesson-duration">{learningTime(duration)}</small>}
  </span>;
}
