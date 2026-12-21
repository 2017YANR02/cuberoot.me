import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useT } from '@/hooks/useT';
import { loadPlatformLessonMedia, platformMediaBrowserUrl } from '@/lib/platform-gateway';
import { PlatformCourseArt } from '../PlatformCourseCatalog';

export function StudyLessonThumbnail({ lessonId, courseId, eventId, lessonPoster, coursePoster, progressBps, hasVideo }: {
  lessonId: string; courseId: string; eventId: string; hasVideo?: boolean; lessonPoster?: string; coursePoster?: string; progressBps?: number;
}) {
  const t = useT();
  const [mediaPoster, setMediaPoster] = useState<string>();
  const [failedPosters, setFailedPosters] = useState<string[]>([]);
  const supplied = [lessonPoster, coursePoster].find(src => src && !failedPosters.includes(src));
  const poster = supplied || (mediaPoster && !failedPosters.includes(mediaPoster) ? mediaPoster : undefined);
  useEffect(() => {
    if (!lessonId || !hasVideo || supplied) return;
    const controller = new AbortController();
    void loadPlatformLessonMedia(lessonId, controller.signal).then(media => {
      if (!controller.signal.aborted && media.posterUrl) setMediaPoster(platformMediaBrowserUrl(media.posterUrl));
    }).catch(() => {});
    return () => controller.abort();
  }, [lessonId, supplied, hasVideo]);
  return <span className="study-task-thumb">
    {poster ? <Image key={poster} src={poster} alt="" fill sizes="(max-width: 759px) 34vw, 212px" unoptimized
      onError={() => setFailedPosters(prev => [...prev, poster])} />
      : <PlatformCourseArt courseId={courseId} eventId={eventId} />}
    {progressBps !== undefined && <progress value={progressBps} max={10000} aria-label={t('课时进度', 'Lesson progress')} />}
  </span>;
}
