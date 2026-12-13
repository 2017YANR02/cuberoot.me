import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Play } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { loadPlatformLessonMedia, platformMediaBrowserUrl } from '@/lib/platform-gateway';

export function StudyLessonThumbnail({ lessonId, lessonPoster, progressBps }: {
  lessonId: string; lessonPoster?: string; progressBps?: number;
}) {
  const t = useT();
  const [mediaPoster, setMediaPoster] = useState<string>();
  const [failedPoster, setFailedPoster] = useState<string>();
  const poster = lessonPoster && failedPoster !== lessonPoster ? lessonPoster : mediaPoster;
  useEffect(() => {
    if (!lessonId || (lessonPoster && failedPoster !== lessonPoster)) return;
    const controller = new AbortController();
    void loadPlatformLessonMedia(lessonId, controller.signal).then(media => {
      if (!controller.signal.aborted && media.posterUrl) setMediaPoster(platformMediaBrowserUrl(media.posterUrl));
    }).catch(() => {});
    return () => controller.abort();
  }, [lessonId, lessonPoster, failedPoster]);
  return <span className="study-task-thumb">
      <Play size={19} aria-hidden />
      {poster && poster !== failedPoster && <Image src={poster} alt="" fill sizes="(max-width: 759px) 72px, 120px" unoptimized
        onError={() => { if (poster === lessonPoster) setFailedPoster(poster); else setMediaPoster(undefined); }} />}
      {progressBps !== undefined && <progress value={progressBps} max={10000} aria-label={t('课时进度', 'Lesson progress')} />}
    </span>;
}
