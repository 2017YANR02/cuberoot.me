'use client';

import { BookOpen, Play } from '@app-foundation/icons/lucide';
import Image from 'next/image';
import { useState } from 'react';
import { learningTime } from '@/lib/platform-learning';

export function PlatformLessonThumbnail({ poster, cover, duration = 0, video = true, sizes = '(max-width: 680px) 96px, 158px' }: {
  poster?: string; cover?: string; duration?: number; video?: boolean; sizes?: string;
}) {
  const [failedPoster, setFailedPoster] = useState<string>();
  const src = poster && failedPoster !== poster ? poster : cover;
  const Icon = video ? Play : BookOpen;
  return <span className="platform-course-lesson-thumb">
    <Icon size={19} aria-hidden />
    {src && <Image key={src} src={src} alt="" fill sizes={sizes} unoptimized
      onError={event => { if (src === poster && cover !== poster) setFailedPoster(poster); else event.currentTarget.hidden = true; }} />}
    {duration > 0 && <small className="platform-course-lesson-duration">{learningTime(duration)}</small>}
  </span>;
}
