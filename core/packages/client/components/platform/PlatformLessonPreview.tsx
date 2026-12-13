'use client';

import { useEffect, useState } from 'react';
import { LessonVideoPlayer } from '@/components/video/LessonVideoPlayer';
import { useT } from '@/hooks/useT';
import { platformLessonTasks } from '@cuberoot/shared/platform';
import { PlatformTaskGoal } from './PlatformLessonTask';
import { commerceRecord } from '@/lib/platform-commerce-format';
import { platformLessonHasVideo } from '@/lib/platform-learning';
import { loadPlatformManagedLessonMedia, platformMediaBrowserUrl, type PlatformManagedLessonMedia } from '@/lib/platform-gateway';
import type { PlatformEntity } from '@/lib/platform-types';
import { PlatformLessonMarkdown } from './PlatformLessonMarkdown';

function ManagedVideo({ admin, courseId, lessonId }: { admin: boolean; courseId: string; lessonId: string }) {
  const t = useT();
  const [media, setMedia] = useState<PlatformManagedLessonMedia | null>();
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void loadPlatformManagedLessonMedia(admin ? 'admin' : 'instructor', courseId, lessonId, controller.signal)
      .then(value => { if (!controller.signal.aborted) setMedia(value); })
      .catch(() => { if (!controller.signal.aborted) setMedia(null); });
    return () => controller.abort();
  }, [admin, courseId, lessonId, retry]);
  if (media === undefined) return <p>{t('正在加载课时预览…', 'Loading lesson preview…')}</p>;
  if (!media?.accessUrl) return <p role="alert">{t('无法加载视频预览。', 'Could not load the video preview.')}
    <button className="platform-text-button" type="button" onClick={() => { setMedia(undefined); setRetry(n => n + 1); }}>
      {t('重新加载', 'Reload')}
    </button>
  </p>;
  return <div className="platform-lesson-preview-video"><LessonVideoPlayer lessonId={lessonId}
    src={platformMediaBrowserUrl(media.accessUrl)} poster={media.posterUrl ? platformMediaBrowserUrl(media.posterUrl) : undefined}
    mimeType={media.mimeType ?? undefined} onError={() => setMedia(null)} /></div>;
}

export function PlatformLessonPreview({ lesson, courseId, admin = false }: {
  lesson: PlatformEntity; courseId: string; admin?: boolean;
}) {
  const t = useT();
  const data = lesson.data ?? {};
  const copy = (body: unknown) => {
    const fields = commerceRecord(body);
    return typeof body === 'string' ? body : String(fields.markdown ?? fields.text ?? fields.content ?? '');
  };
  const zh = copy(data.bodyZh);
  const en = copy(data.bodyEn);
  const body = t(zh || en, en || zh);
  const tasks = platformLessonTasks(data);
  const video = platformLessonHasVideo(data);
  if (!video && !body && !tasks.length) return null;
  return <div className="platform-lesson-preview">
    {video && <ManagedVideo key={JSON.stringify([data.mediaId, data.coverMediaId, data.posterUrl])}
      admin={admin} courseId={courseId} lessonId={lesson.id} />}
    {body && <div className="platform-prose platform-lesson-preview-copy">
      <PlatformLessonMarkdown courseId={courseId} body={body} />
    </div>}
    {tasks.length > 0 && <div><h4>{t('计时作业', 'Timed assignments')}</h4>
      <ol className="platform-preview-tasks">{tasks.map((task, index) => <li key={task.taskKey ?? index}>
        <span className="platform-task-number">{t(`作业 ${index + 1}`, `Task ${index + 1}`)}</span>
        <PlatformTaskGoal task={task} />
      </li>)}</ol>
    </div>}
  </div>;
}
